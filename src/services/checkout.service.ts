import { Bill } from "@entities/bill.entity";
import { Customer } from "@entities/customer.entity";
import { ServiceOrder } from "@entities/service-order.entity";
import { Stay } from "@entities/stay.entity";
import { nextNumber } from "@lib/counter";
import { getRepository } from "@lib/db";
import { resolveLineDiscount } from "@lib/discount";
import { generateId, num, round2 } from "@lib/util";
import { applyCharges } from "@services/bill.service";
import { getSettings } from "@services/setting.service";
import {
	BillStatus,
	BillType,
	DiscountType,
	LineType,
	OrderItemStatus,
	OrderStatus,
	PaymentMethod,
	PaymentType,
	StayStatus,
} from "@types";
import { IsNull } from "typeorm";

export interface CheckoutResult {
	bill: Bill;
	stay: { id: string; status: string; checkOutAt: Date | null };
	orders: string[];
}

interface BillLineInput {
	id: string;
	lineType: string;
	category?: string;
	itemId?: string;
	itemName?: string;
	orderId?: string;
	orderItemId?: string;
	description: string;
	quantity: number;
	unitPrice: number;
	discountType?: DiscountType;
	discountValue?: number;
	discountAmount?: number;
	lineTotal: number;
	serviceDate: Date;
}

/**
 * Check out a stay: create a single STAY bill that bundles the room charge
 * and every unbilled service order charged to the room, carry over advance
 * payments, mark the orders as billed, and check out the stay.
 */
type CheckoutStayOptions = {
	paymentMethod?: string;
	paymentType?: string;
	roomDiscountType?: string;
	roomDiscountValue?: number;
};

export const checkoutStay = async (stayId: string, options: CheckoutStayOptions = {}): Promise<CheckoutResult> => {
	const settings = await getSettings();
	const {
		paymentMethod = PaymentMethod.CASH,
		paymentType = PaymentType.BILL_PAYMENT,
		roomDiscountType = DiscountType.AMOUNT,
		roomDiscountValue = 0,
	} = options;
	const serviceChargePercent = settings.serviceChargePercentage;
	const taxPercent = settings.taxPercentage;
	const stayRepo = await getRepository(Stay);
	const stay = await stayRepo.findOneBy({ id: stayId });
	if (!stay) throw new Error(`Stay not found: ${stayId}`);
	if (stay.status !== StayStatus.CHECKED_IN) {
		throw new Error("Only checked-in stays can be checked out");
	}

	// All unbilled orders charged to this room.
	const serviceOrderRepo = await getRepository(ServiceOrder);
	const unbilledOrders = await serviceOrderRepo.find({
		where: { stayId, billingMode: "CHARGE_TO_ROOM", billId: IsNull() },
	});

	const customerRepo = await getRepository(Customer);
	const customer = await customerRepo.findOneBy({ id: stay.customerId });

	const billNo = await nextNumber("BL", { withDate: false });

	const checkOutAt = new Date();
	const nights = Math.max(1, Math.ceil((checkOutAt.getTime() - stay.checkInAt.getTime()) / (1000 * 60 * 60 * 24)));

	const roomCharge = num(stay.roomChargeTotal);
	const roomDiscount = resolveLineDiscount(roomCharge, 1, {
		discountType: roomDiscountType,
		discountValue: roomDiscountValue,
	});

	const lines: BillLineInput[] = [
		// ROOM line: the stay's room charge, with optional amount/percentage discount.
		{
			id: generateId(),
			lineType: LineType.ROOM,
			description: "Room charge",
			quantity: 1,
			unitPrice: roomCharge,
			discountType: roomDiscount.discountType,
			discountValue: roomDiscount.discountValue,
			discountAmount: roomDiscount.discountAmount,
			lineTotal: roomDiscount.lineTotal,
			serviceDate: checkOutAt,
		},
	];

	const orderIds: string[] = [];

	// SERVICE lines: every item from every unbilled order.
	for (const order of unbilledOrders) {
		orderIds.push(String(order.id));
		for (const item of order.items) {
			if (item.status === OrderItemStatus.CANCELLED) continue;
			lines.push({
				id: generateId(),
				lineType: LineType.SERVICE,
				category: item.category,
				itemId: item.itemId,
				itemName: item.name,
				orderId: String(order.id),
				orderItemId: item.id,
				description: item.name,
				quantity: item.quantity,
				unitPrice: num(item.unitPrice),
				discountType: item.discountType ?? DiscountType.AMOUNT,
				discountValue: item.discountValue ?? num(item.discountAmount),
				discountAmount: num(item.discountAmount),
				lineTotal: num(item.lineTotal),
				serviceDate: checkOutAt,
			});
		}
	}

	const billRepo = await getRepository(Bill);
	const bill = billRepo.create({
		id: generateId(),
		billNo,
		billType: BillType.STAY,
		customerId: stay.customerId,
		customerName: customer?.fullName ?? undefined,
		stayId: stay.id,
		stayInfo: {
			roomNumber: stay.roomNumber,
			checkInAt: stay.checkInAt,
			checkOutAt,
			nights,
			roomCharge: num(stay.roomChargeTotal),
		},
		lines,
		payments: stay.advancePayments.map((p) => ({
			id: generateId(),
			paymentType: PaymentType.ADVANCE,
			method: p.method,
			amount: num(p.amount),
			referenceNo: p.referenceNo ?? undefined,
			paidAt: p.paidAt,
		})),
		status: BillStatus.OPEN,
		isActive: true,
		issuedAt: new Date(),
	});
	applyCharges(bill, { serviceChargePercent, taxPercent });
	await billRepo.save(bill);

	// Collect the remaining balance due at checkout as a bill payment so the
	// stay is settled in full. Advance payments already carried onto the bill
	// count toward the amount paid.
	const balanceDue = round2(bill.grandTotal - bill.amountPaid);
	if (balanceDue > 0) {
		bill.payments.push({
			id: generateId(),
			paymentType,
			method: paymentMethod,
			amount: balanceDue,
			paidAt: new Date(),
		});
		// Re-derive amountPaid and status from the updated payments.
		applyCharges(bill, { serviceChargePercent, taxPercent });
		await billRepo.save(bill);
	}

	// Mark every unbilled order as billed and completed.
	for (const order of unbilledOrders) {
		order.billId = bill.id;
		order.status = OrderStatus.COMPLETED;
		order.completedAt = checkOutAt;
		await serviceOrderRepo.save(order);
	}

	// Check out the stay.
	stay.status = StayStatus.CHECKED_OUT;
	stay.checkOutAt = checkOutAt;
	await stayRepo.save(stay);

	return {
		bill: bill,
		stay: {
			id: String(stay.id),
			status: stay.status,
			checkOutAt: stay.checkOutAt,
		},
		orders: orderIds,
	};
};
