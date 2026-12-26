import {
	type CategoryRevenue,
	type DailyMethodTotal,
	type DailyReport,
	type DailyReportParams,
	dailyReportParamsDto,
	type MonthlyReport,
	type MonthlyReportParams,
	monthlyReportParamsDto,
	type ResidentStayStats,
	type TopItem,
} from "@dto/report.dto";
import { Bill, type BillLine } from "@entities/bill.entity";
import { Stay } from "@entities/stay.entity";
import { getRepository } from "@lib/db";
import { num, round2 } from "@lib/util";
import { BillStatus, BillType, Category, LineType, PaymentMethod, PaymentType, StayStatus } from "@types";
import { Between, In, IsNull } from "typeorm";

const REPORT_CATEGORIES: string[] = [LineType.ROOM, Category.DINING, Category.TOUR, Category.MASSAGE];
const SERVICE_CATEGORIES: string[] = [Category.DINING, Category.TOUR, Category.MASSAGE];

const pad2 = (n: number): string => String(n).padStart(2, "0");
const formatLocalDate = (date: Date): string =>
	`${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;

const localMonthRange = (year: number, month: number) => ({
	start: new Date(year, month - 1, 1, 0, 0, 0, 0),
	end: new Date(year, month, 1, 0, 0, 0, 0), // exclusive
});

const localDayRange = (dateStr: string) => {
	const [year, month, day] = dateStr.split("-").map(Number);
	return {
		start: new Date(year, month - 1, day, 0, 0, 0, 0),
		end: new Date(year, month - 1, day + 1, 0, 0, 0, 0), // exclusive
	};
};

const asDate = (value: Date | string | undefined): Date | undefined => (value ? new Date(value) : undefined);

/**
 * Distribute bill-level discount, service charge and tax across the bill's lines
 * proportionally to their line totals so the category breakdown adds up exactly
 * to the bill's grandTotal. Any rounding drift is applied to the largest line.
 */
const allocateLineRevenue = (lines: BillLine[], grandTotal: number): Array<{ line: BillLine; revenue: number }> => {
	const usable = lines.filter((line) => num(line.quantity) > 0 && num(line.lineTotal) > 0);
	const rawSubtotal = round2(usable.reduce((sum, line) => sum + num(line.lineTotal), 0));
	if (rawSubtotal <= 0 || grandTotal <= 0) {
		return usable.map((line) => ({ line, revenue: 0 }));
	}

	const allocated = usable.map((line) => ({
		line,
		revenue: round2((num(line.lineTotal) * grandTotal) / rawSubtotal),
	}));
	const drift = round2(grandTotal - allocated.reduce((sum, item) => sum + item.revenue, 0));
	if (drift !== 0 && allocated.length > 0) {
		let largest = 0;
		for (let i = 1; i < allocated.length; i++) {
			if (num(allocated[i].line.lineTotal) > num(allocated[largest].line.lineTotal)) largest = i;
		}
		allocated[largest].revenue = round2(allocated[largest].revenue + drift);
	}
	return allocated;
};

const lineCategory = (line: BillLine): string => {
	if (line.lineType === LineType.ROOM || !line.category) return LineType.ROOM;
	return line.category;
};

interface DemandEntry {
	itemId: string;
	itemName: string;
	category: string;
	quantity: number;
	revenue: number;
}

const topItemsForCategory = (entries: Map<string, DemandEntry>, category: Category, topN: number): TopItem[] =>
	Array.from(entries.values())
		.filter((entry) => entry.category === category)
		.sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue || a.itemName.localeCompare(b.itemName))
		.slice(0, topN)
		.map(({ itemId, itemName, category: cat, quantity, revenue }) => ({
			itemId,
			itemName,
			category: cat,
			quantity,
			revenue,
		}));

/**
 * Owner's monthly analytics. Only PAID, non-void bills whose paidAt falls in the
 * selected local-calendar month are counted (falling back to issuedAt if paidAt is missing).
 */
export const getMonthlyReport = async (rawParams: Partial<MonthlyReportParams> = {}): Promise<MonthlyReport> => {
	const params = monthlyReportParamsDto.parse(rawParams);
	const now = new Date();
	const year = params.year ?? now.getFullYear();
	const month = params.month ?? now.getMonth() + 1;
	const topN = params.topN;
	const { start, end } = localMonthRange(year, month);

	const billRepo = await getRepository(Bill);
	const bills = await billRepo.find({
		where: [
			{ status: BillStatus.PAID, isActive: true, paidAt: Between(start, end) },
			{ status: BillStatus.PAID, isActive: true, paidAt: IsNull(), issuedAt: Between(start, end) },
		],
	});

	const qualifying = bills.filter((bill) => {
		const paidAt = asDate(bill.paidAt) ?? asDate(bill.issuedAt);
		return paidAt !== undefined && paidAt >= start && paidAt < end;
	});

	const categoryTotals = new Map<string, number>(REPORT_CATEGORIES.map((category) => [category, 0]));
	const demand = new Map<string, DemandEntry>();
	const missingStayInfoBills = new Map<string, string>(); // bill.id -> stayId
	let totalEarnings = 0;
	let walkInEarnings = 0;
	let residentEarnings = 0;
	let staysCount = 0;
	let roomNights = 0;
	let roomChargeSum = 0;

	for (const bill of qualifying) {
		const grandTotal = round2(num(bill.grandTotal));
		totalEarnings = round2(totalEarnings + grandTotal);
		if (bill.billType === BillType.STAY) {
			residentEarnings = round2(residentEarnings + grandTotal);
			staysCount += 1;
			const info = bill.stayInfo;
			if (info) {
				roomNights += num(info.nights);
				roomChargeSum = round2(roomChargeSum + num(info.roomCharge));
			} else if (bill.stayId) {
				missingStayInfoBills.set(bill.id, bill.stayId);
			}
		} else {
			walkInEarnings = round2(walkInEarnings + grandTotal);
		}

		for (const { line, revenue } of allocateLineRevenue(bill.lines ?? [], grandTotal)) {
			const category = lineCategory(line);
			categoryTotals.set(category, round2((categoryTotals.get(category) ?? 0) + revenue));

			if (line.lineType !== LineType.ROOM && SERVICE_CATEGORIES.includes(category)) {
				const itemName = line.itemName ?? line.description;
				const key = `${category}\0${line.itemId ?? ""}\0${itemName}`;
				const existing = demand.get(key) ?? {
					itemId: line.itemId ?? "",
					itemName,
					category,
					quantity: 0,
					revenue: 0,
				};
				existing.quantity += num(line.quantity);
				existing.revenue = round2(existing.revenue + revenue);
				demand.set(key, existing);
			}
		}
	}

	// Fallback for older STAY bills without an embedded stayInfo snapshot.
	if (missingStayInfoBills.size > 0) {
		const stayIds = [...new Set(missingStayInfoBills.values())];
		const stayRepo = await getRepository(Stay);
		const stays = await stayRepo.find({ where: { id: In(stayIds) } });
		const byId = new Map(stays.map((stay) => [String(stay.id), stay]));
		for (const stayId of stayIds) {
			const stay = byId.get(stayId);
			if (!stay) continue;
			const checkOutAt = asDate(stay.checkOutAt) ?? new Date();
			const checkInAt = asDate(stay.checkInAt) ?? new Date(checkOutAt.getTime() - 86_400_000);
			roomNights += Math.max(1, Math.ceil((checkOutAt.getTime() - checkInAt.getTime()) / 86_400_000));
			roomChargeSum = round2(roomChargeSum + num(stay.roomChargeTotal));
		}
	}

	const categoryOrder = (category: string) => {
		const index = REPORT_CATEGORIES.indexOf(category);
		return index === -1 ? REPORT_CATEGORIES.length : index;
	};
	const revenueByCategory: CategoryRevenue[] = Array.from(categoryTotals.entries())
		.sort((a, b) => categoryOrder(a[0]) - categoryOrder(b[0]))
		.map(([category, revenue]) => ({
			category,
			revenue,
			sharePercent: totalEarnings > 0 ? round2((revenue * 100) / totalEarnings) : 0,
		}));

	const highest = (items: CategoryRevenue[]) =>
		items.reduce<CategoryRevenue | null>((best, item) => (item.revenue > (best?.revenue ?? 0) ? item : best), null);
	const topAll = highest(revenueByCategory);
	const topService = highest(revenueByCategory.filter((item) => SERVICE_CATEGORIES.includes(item.category)));

	const residentStayStats: ResidentStayStats = {
		staysCount,
		roomNights,
		roomRevenue: categoryTotals.get(LineType.ROOM) ?? 0,
		averageRoomChargePerStay: staysCount > 0 ? round2(roomChargeSum / staysCount) : 0,
	};

	return {
		period: { year, month, from: start.toISOString(), to: end.toISOString() },
		billsCount: qualifying.length,
		totalEarnings,
		walkInEarnings,
		residentEarnings,
		revenueByCategory,
		topCategory: topAll && topAll.revenue > 0 ? { category: topAll.category, revenue: topAll.revenue } : null,
		topServiceCategory:
			topService && topService.revenue > 0 ? { category: topService.category, revenue: topService.revenue } : null,
		mostDemandedItems: {
			dining: topItemsForCategory(demand, Category.DINING, topN),
			tours: topItemsForCategory(demand, Category.TOUR, topN),
			massages: topItemsForCategory(demand, Category.MASSAGE, topN),
		},
		residentStayStats,
	};
};

/**
 * End-of-day cash summary. Counts all non-void bill payments recorded on the
 * selected local day (refunds subtracted), plus advance deposits still held on
 * checked-in stays. Deposits carried onto a STAY bill at checkout are excluded
 * from the stay side to avoid double counting.
 */
export const getDailyReport = async (rawParams: Partial<DailyReportParams> = {}): Promise<DailyReport> => {
	const params = dailyReportParamsDto.parse(rawParams);
	const date = params.date ?? formatLocalDate(new Date());
	const { start, end } = localDayRange(date);

	const billRepo = await getRepository(Bill);
	const stayRepo = await getRepository(Stay);
	const [bills, checkedInStays] = await Promise.all([
		billRepo.find({ where: { isActive: true } }),
		stayRepo.find({ where: { status: StayStatus.CHECKED_IN } }),
	]);

	const methodTotals = new Map<string, DailyMethodTotal>();
	const billTypeTotals = new Map<string, number>([
		[BillType.SERVICE, 0],
		[BillType.STAY, 0],
	]);
	let totalCashIn = 0;
	let totalRefunds = 0;
	let paymentCount = 0;
	let billCount = 0;
	let unbilledAdvanceDeposits = 0;
	let unbilledAdvanceCount = 0;

	const addMethod = (method: string, amount: number) => {
		const entry = methodTotals.get(method) ?? { method, amount: 0, count: 0 };
		entry.amount = round2(entry.amount + amount);
		entry.count += 1;
		methodTotals.set(method, entry);
	};

	for (const bill of bills) {
		if (bill.status === BillStatus.VOID) continue;
		let matched = false;
		let netForBill = 0;
		for (const payment of bill.payments ?? []) {
			const paidAt = asDate(payment.paidAt);
			if (!paidAt || paidAt < start || paidAt >= end) continue;
			const amount = round2(num(payment.amount));
			const isRefund = payment.paymentType === PaymentType.REFUND;
			const signed = isRefund ? -amount : amount;
			if (isRefund) {
				totalRefunds = round2(totalRefunds + amount);
			} else {
				totalCashIn = round2(totalCashIn + amount);
			}
			netForBill = round2(netForBill + signed);
			addMethod(payment.method ?? PaymentMethod.OTHER, signed);
			paymentCount += 1;
			matched = true;
		}
		if (matched) {
			billCount += 1;
			billTypeTotals.set(bill.billType, round2((billTypeTotals.get(bill.billType) ?? 0) + netForBill));
		}
	}

	for (const stay of checkedInStays) {
		for (const advance of stay.advancePayments ?? []) {
			const paidAt = asDate(advance.paidAt);
			if (!paidAt || paidAt < start || paidAt >= end) continue;
			const amount = round2(num(advance.amount));
			unbilledAdvanceDeposits = round2(unbilledAdvanceDeposits + amount);
			addMethod(advance.method ?? PaymentMethod.OTHER, amount);
			unbilledAdvanceCount += 1;
		}
	}

	return {
		date,
		from: start.toISOString(),
		to: end.toISOString(),
		totalCashIn,
		totalRefunds,
		netCash: round2(totalCashIn - totalRefunds + unbilledAdvanceDeposits),
		paymentCount,
		billCount,
		byMethod: Array.from(methodTotals.values()).sort((a, b) => b.amount - a.amount || a.method.localeCompare(b.method)),
		byBillType: Array.from(billTypeTotals.entries()).map(([billType, amount]) => ({ billType, amount })),
		unbilledAdvanceDeposits,
		unbilledAdvanceCount,
	};
};
