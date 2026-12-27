import { randomBytes } from "node:crypto";
import {
	type AddPaymentRequest,
	type CreateServiceBillRequest,
	type ListBillsParams,
	listBillsParamsDto,
} from "@dto/bill.dto";
import type { Paginated } from "@dto/paginated.dto";
import { Bill } from "@entities/bill.entity";
import { Customer } from "@entities/customer.entity";
import { ServiceOrder } from "@entities/service-order.entity";
import { Stay } from "@entities/stay.entity";
import { nextNumber } from "@lib/counter";
import { getRepository } from "@lib/db";
import { paginate } from "@lib/pagination";
import { generateId, num, round2 } from "@lib/util";
import { BillStatus, BillType, DiscountType, LineType, OrderStatus, PaymentType, StayStatus } from "@types";
import type { DeepPartial, FindOptionsOrder, FindOptionsWhere } from "typeorm";
import { Like } from "typeorm";

const escapeRegex = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Recalculate totals from the lines. Service charge and tax are applied to everything
// (room + services). Derives amountPaid / status from the embedded payments.
// (was BillSchema.methods.applyCharges + BillSchema.pre("validate"))
export const applyCharges = (bill: Bill, { serviceChargePercent = 0, taxPercent = 0 } = {}): Bill => {
	const subtotal = round2(bill.lines.reduce((s, l) => s + num(l.lineTotal), 0));
	const base = Math.max(subtotal - num(bill.discountAmount), 0);
	const serviceCharge = round2((base * serviceChargePercent) / 100);
	const tax = round2(((base + serviceCharge) * taxPercent) / 100);
	bill.subtotal = subtotal;
	bill.serviceCharge = serviceCharge;
	bill.taxAmount = tax;
	bill.grandTotal = round2(base + serviceCharge + tax);

	// Derive amountPaid / status from the embedded payments.
	const paid = round2(
		bill.payments.reduce((s, p) => s + (p.paymentType === PaymentType.REFUND ? -num(p.amount) : num(p.amount)), 0),
	);
	bill.amountPaid = paid;
	const total = num(bill.grandTotal);
	if (paid >= total) {
		bill.status = BillStatus.PAID;
		if (!bill.paidAt) bill.paidAt = new Date();
	} else {
		bill.status = paid > 0 ? BillStatus.PARTIALLY_PAID : BillStatus.OPEN;
		bill.paidAt = undefined;
	}
	bill.isActive = bill.status !== BillStatus.VOID;
	return bill;
};

// balanceDue (was BillSchema.virtual("balanceDue"))
export const balanceDue = (bill: Bill): number => round2(Math.max(num(bill.grandTotal) - num(bill.amountPaid), 0));

export const getBills = async (rawParams: Partial<ListBillsParams> = {}): Promise<Paginated<Bill>> => {
	const params = listBillsParamsDto.parse(rawParams);

	const billRepo = await getRepository(Bill);
	const { where, ...rest } = params;

	const search = rest.search?.trim();
	const sort: FindOptionsOrder<Bill> = { [rest.sortBy]: rest.sortOrder === "desc" ? "DESC" : "ASC" };

	if (search) {
		const baseFilter: FindOptionsWhere<Bill> = {};
		if (where.billType) baseFilter.billType = where.billType;
		if (where.status) baseFilter.status = where.status;
		if (where.customerId) baseFilter.customerId = where.customerId;
		if (where.stayId) baseFilter.stayId = where.stayId;

		const filter: FindOptionsWhere<Bill>[] = [
			{ ...baseFilter, billNo: Like(`%${escapeRegex(search)}%`) },
			{ ...baseFilter, customerName: Like(`%${escapeRegex(search)}%`) },
			{ ...baseFilter, notes: Like(`%${escapeRegex(search)}%`) },
		];
		return await paginate(billRepo, params, filter as FindOptionsWhere<Bill>, sort);
	}

	const filter: FindOptionsWhere<Bill> = {};
	if (where.billType) filter.billType = where.billType;
	if (where.status) filter.status = where.status;
	if (where.customerId) filter.customerId = where.customerId;
	if (where.stayId) filter.stayId = where.stayId;
	return await paginate(billRepo, params, filter, sort);
};

export const getBillById = async (id: string): Promise<Bill | null> => {
	const billRepo = await getRepository(Bill);
	return await billRepo.findOneBy({ id });
};

export const createServiceBill = async (input: CreateServiceBillRequest): Promise<Bill> => {
	const serviceOrderRepo = await getRepository(ServiceOrder);
	const order = await serviceOrderRepo.findOneBy({ id: input.orderId });
	if (!order) throw new Error(`Service order not found: ${input.orderId}`);
	if (order.billingMode !== "PAY_NOW") {
		throw new Error("Only PAY_NOW orders can be billed as a SERVICE bill");
	}
	if (order.billId) {
		throw new Error("This order has already been billed");
	}

	const customerRepo = await getRepository(Customer);
	const customer = order.customerId ? await customerRepo.findOneBy({ id: order.customerId }) : null;

	const billNo = await nextNumber("INV", { withDate: false });

	const lines = order.items.map((item) => ({
		id: randomBytes(12).toString("hex"),
		lineType: LineType.SERVICE,
		category: item.category,
		itemId: item.itemId,
		itemName: item.name,
		orderId: order.id,
		orderItemId: item.id,
		description: item.name,
		quantity: item.quantity,
		unitPrice: num(item.unitPrice),
		discountType: item.discountType ?? DiscountType.AMOUNT,
		discountValue: item.discountValue ?? num(item.discountAmount),
		discountAmount: num(item.discountAmount),
		lineTotal: num(item.lineTotal),
		serviceDate: new Date(),
	}));

	const billRepo = await getRepository(Bill);
	const bill = billRepo.create({
		id: generateId(),
		billNo,
		billType: BillType.SERVICE,
		customerId: order.customerId ?? undefined,
		customerName: customer?.fullName ?? undefined,
		lines,
		payments: [],
		status: BillStatus.OPEN,
		isActive: true,
		issuedAt: new Date(),
	} as unknown as DeepPartial<Bill>);
	applyCharges(bill);
	order.billId = bill.id;
	order.status = OrderStatus.COMPLETED;
	order.completedAt = new Date();
	await serviceOrderRepo.save(order);
	return (await billRepo.save(bill)) as unknown as Bill;
};

export const addPayment = async (input: AddPaymentRequest): Promise<Bill> => {
	const billRepo = await getRepository(Bill);
	const bill = await billRepo.findOneBy({ id: input.billId });
	if (!bill) throw new Error(`Bill not found: ${input.billId}`);
	if (bill.status === BillStatus.VOID) {
		throw new Error("Cannot add a payment to a voided bill");
	}

	bill.payments.push({
		id: randomBytes(12).toString("hex"),
		paymentType: input.paymentType,
		method: input.method,
		amount: num(input.amount),
		referenceNo: input.referenceNo ?? undefined,
		paidAt: input.paidAt ?? new Date(),
	});
	applyCharges(bill);
	return (await billRepo.save(bill)) as unknown as Bill;
};

export const voidBill = async (billId: string): Promise<Bill | null> => {
	const billRepo = await getRepository(Bill);
	const serviceOrderRepo = await getRepository(ServiceOrder);

	const bill = await billRepo.findOneBy({ id: billId });
	if (!bill) return null;
	if (bill.status === BillStatus.VOID) return bill;

	// Unlink any orders from this bill so they can be edited and re-billed later.
	// Use null (not an empty string) so IsNull() queries find them again.
	if (bill.billType === BillType.STAY) {
		await serviceOrderRepo.update(
			{ billId: bill.id },
			{
				billId: null as unknown as string,
				status: OrderStatus.PENDING,
				completedAt: null as unknown as Date,
			},
		);
		if (bill.stayId) {
			const stayRepo = await getRepository(Stay);
			await stayRepo.update(
				{ id: bill.stayId },
				{ status: StayStatus.CHECKED_IN, checkOutAt: null as unknown as Date },
			);
		}
	}

	bill.status = BillStatus.VOID;
	bill.isActive = false;
	return (await billRepo.save(bill)) as unknown as Bill;
};
