import { Bill, type BillLine } from "@entities/bill.entity";
import { Customer } from "@entities/customer.entity";
import { ServiceOrder } from "@entities/service-order.entity";
import { Stay } from "@entities/stay.entity";
import { getRepository } from "@lib/db";
import { num, round2 } from "@lib/util";
import { getSettings } from "@services/setting.service";
import { BillStatus, BillType, DiscountType, LineType, OrderItemStatus, OrderStatus, StayStatus } from "@types";

export interface StayLedgerLine {
	id: string;
	source: "ROOM" | "ORDER_ITEM" | "BILL_LINE";
	orderId?: string;
	orderItemId?: string;
	itemId?: string;
	category: string;
	description: string;
	quantity: number;
	unitPrice: number;
	discountType?: DiscountType;
	discountValue?: number;
	discountAmount: number;
	lineTotal: number;
	status?: string;
	editable: boolean;
}

export interface StayLedger {
	stayId: string;
	customerId: string;
	guestName: string;
	roomNumber: string;
	status: StayStatus;
	checkInAt: Date;
	checkOutAt?: Date;
	expectedCheckOutDate?: Date;
	roomChargeTotal: number;
	roomChargeHistory: Stay["roomChargeHistory"];
	advancePaid: number;
	lines: StayLedgerLine[];
	byCategory: Array<{ category: string; total: number; count: number }>;
	subtotal: number;
	serviceChargePercent: number;
	taxPercent: number;
	serviceCharge: number;
	taxAmount: number;
	grandTotal: number;
	amountPaid: number;
	balanceDue: number;
	bills: Array<{
		id: string;
		billNo: string;
		status: string;
		grandTotal: number;
		issuedAt: Date;
		paidAt?: Date;
	}>;
	canEdit: boolean;
	activeBillId?: string;
}

const billLineToLedgerLine = (line: BillLine): StayLedgerLine => ({
	id: line.id,
	source: "BILL_LINE",
	orderId: line.orderId,
	orderItemId: line.orderItemId,
	itemId: line.itemId,
	category: line.lineType === LineType.ROOM ? LineType.ROOM : (line.category ?? "SERVICE"),
	description: line.description || line.itemName || "Service",
	quantity: num(line.quantity),
	unitPrice: num(line.unitPrice),
	discountType: line.discountType ?? DiscountType.AMOUNT,
	discountValue: line.discountValue ?? num(line.discountAmount),
	discountAmount: num(line.discountAmount),
	lineTotal: num(line.lineTotal),
	editable: false,
});

/**
 * Full spending breakdown for a stay: live room charge + unbilled orders while
 * checked in, or the finalized STAY bill lines once checked out.
 */
export const getStayLedger = async (stayId: string): Promise<StayLedger | null> => {
	const stayRepo = await getRepository(Stay);
	const customerRepo = await getRepository(Customer);
	const orderRepo = await getRepository(ServiceOrder);
	const billRepo = await getRepository(Bill);

	const stay = await stayRepo.findOneBy({ id: stayId });
	if (!stay) return null;

	const customer = await customerRepo.findOneBy({ id: stay.customerId });
	const [orders, bills, settings] = await Promise.all([
		orderRepo.find({ where: { stayId }, order: { createdAt: "ASC" } }),
		billRepo.find({ where: { stayId, billType: BillType.STAY }, order: { issuedAt: "DESC" } }),
		getSettings(),
	]);

	const activeBill = bills.find((bill) => bill.status !== BillStatus.VOID);
	const canEdit = stay.status === StayStatus.CHECKED_IN;

	let lines: StayLedgerLine[];
	if (activeBill) {
		lines = activeBill.lines.map(billLineToLedgerLine);
	} else {
		lines = [
			{
				id: `room-${stay.id}`,
				source: "ROOM",
				category: LineType.ROOM,
				description: "Room charge",
				quantity: 1,
				unitPrice: num(stay.roomChargeTotal),
				discountType: DiscountType.AMOUNT,
				discountValue: 0,
				discountAmount: 0,
				lineTotal: num(stay.roomChargeTotal),
				editable: false,
			},
		];
		for (const order of orders) {
			if (order.billId || order.status === OrderStatus.CANCELLED) continue;
			for (const item of order.items) {
				if (item.status === OrderItemStatus.CANCELLED) continue;
				lines.push({
					id: item.id,
					source: "ORDER_ITEM",
					orderId: String(order.id),
					orderItemId: item.id,
					itemId: item.itemId,
					category: item.category,
					description: item.name,
					quantity: num(item.quantity),
					unitPrice: num(item.unitPrice),
					discountType: item.discountType ?? DiscountType.AMOUNT,
					discountValue: item.discountValue ?? num(item.discountAmount),
					discountAmount: num(item.discountAmount),
					lineTotal: num(item.lineTotal),
					status: item.status,
					editable: canEdit,
				});
			}
		}
	}

	const categoryMap = new Map<string, { total: number; count: number }>();
	for (const line of lines) {
		if (line.category === LineType.ROOM) continue;
		const entry = categoryMap.get(line.category) ?? { total: 0, count: 0 };
		entry.total = round2(entry.total + line.lineTotal);
		entry.count += 1;
		categoryMap.set(line.category, entry);
	}

	const subtotal = round2(lines.reduce((sum, line) => sum + line.lineTotal, 0));
	const serviceCharge = round2((subtotal * settings.serviceChargePercentage) / 100);
	const taxAmount = round2(((subtotal + serviceCharge) * settings.taxPercentage) / 100);
	const grandTotal = round2(subtotal + serviceCharge + taxAmount);
	const advancePaid = round2(stay.advancePayments.reduce((sum, p) => sum + num(p.amount), 0));
	const amountPaid = activeBill ? num(activeBill.amountPaid) : advancePaid;
	const balanceDue = round2(Math.max(grandTotal - amountPaid, 0));

	return {
		stayId: String(stay.id),
		customerId: stay.customerId,
		guestName: customer?.fullName ?? stay.guestName,
		roomNumber: stay.roomNumber,
		status: stay.status as StayStatus,
		checkInAt: stay.checkInAt,
		checkOutAt: stay.checkOutAt,
		expectedCheckOutDate: stay.expectedCheckOutDate,
		roomChargeTotal: num(stay.roomChargeTotal),
		roomChargeHistory: stay.roomChargeHistory,
		advancePaid,
		lines,
		byCategory: Array.from(categoryMap.entries()).map(([category, data]) => ({
			category,
			total: data.total,
			count: data.count,
		})),
		subtotal,
		serviceChargePercent: settings.serviceChargePercentage,
		taxPercent: settings.taxPercentage,
		serviceCharge,
		taxAmount,
		grandTotal,
		amountPaid,
		balanceDue,
		bills: bills.map((bill) => ({
			id: String(bill.id),
			billNo: bill.billNo,
			status: bill.status,
			grandTotal: num(bill.grandTotal),
			issuedAt: bill.issuedAt,
			paidAt: bill.paidAt,
		})),
		canEdit,
		activeBillId: activeBill ? String(activeBill.id) : undefined,
	};
};
