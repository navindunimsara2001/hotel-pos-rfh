import Stay from "@models/stay.model";
import { ServiceOrder } from "@models/service_order.model";
import Customer from "@models/customer.model";
import {
  Bill,
  type BillDocument,
} from "@models/bill.model";
import {
  BillType,
  LineType,
  OrderStatus,
  OrderItemStatus,
  StayStatus,
  PaymentType,
} from "@models/enums";
import { nextNumber } from "@models/counter.model";
import { toJSON } from "@lib/util";

export interface CheckoutResult {
  bill: BillDocument;
  stay: { id: string; status: string; checkOutAt: Date | null };
  orders: string[];
}

type BillConstructorArgs = ConstructorParameters<typeof Bill>[0];

interface BillLineInput {
  lineType: string;
  category?: string;
  itemId?: unknown;
  itemName?: string;
  orderId?: unknown;
  orderItemId?: unknown;
  description: string;
  quantity: number;
  unitPrice: number;
  discountAmount?: number;
  lineTotal: number;
  serviceDate: Date;
}

/**
 * Check out a stay: create a single STAY bill that bundles the room charge
 * and every unbilled service order charged to the room, carry over advance
 * payments, mark the orders as billed, and check out the stay.
 */
export const checkoutStay = async (
  stayId: string,
  { serviceChargePercent = 0, taxPercent = 0 }: { serviceChargePercent?: number; taxPercent?: number } = {},
): Promise<CheckoutResult> => {
  const stay = await Stay.findById(stayId);
  if (!stay) throw new Error(`Stay not found: ${stayId}`);
  if (stay.status !== StayStatus.CHECKED_IN) {
    throw new Error("Only checked-in stays can be checked out");
  }

  // All unbilled orders charged to this room.
  const unbilledOrders = await ServiceOrder.find({
    stayId,
    billingMode: "CHARGE_TO_ROOM",
    billId: null,
  });

  const customer = await Customer.findById(stay.customerId).lean();

  const billNo = await nextNumber("BL", { withDate: false });

  const checkOutAt = new Date();
  const nights = Math.max(
    1,
    Math.ceil((checkOutAt.getTime() - stay.checkInAt.getTime()) / (1000 * 60 * 60 * 24)),
  );

  const lines: BillLineInput[] = [
    // ROOM line: the stay's room charge.
    {
      lineType: LineType.ROOM,
      description: "Room charge",
      quantity: 1,
      unitPrice: Number(stay.roomChargeTotal),
      lineTotal: Number(stay.roomChargeTotal),
      serviceDate: checkOutAt,
    },
  ];

  const orderIds: string[] = [];

  // SERVICE lines: every item from every unbilled order.
  for (const order of unbilledOrders) {
    orderIds.push(String(order._id));
    for (const item of order.items) {
      if (item.status === OrderItemStatus.CANCELLED) continue;
      lines.push({
        lineType: LineType.SERVICE,
        category: item.category,
        itemId: item.itemId,
        itemName: item.name,
        orderId: order._id,
        orderItemId: item._id,
        description: item.name,
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
        discountAmount: Number(item.discountAmount),
        lineTotal: Number(item.lineTotal),
        serviceDate: checkOutAt,
      });
    }
  }

  const bill = new Bill({
    billNo,
    billType: BillType.STAY,
    customerId: stay.customerId,
    customerName: customer?.fullName ?? null,
    stayId: stay._id,
    stayInfo: {
      roomNumber: stay.roomNumber,
      checkInAt: stay.checkInAt,
      checkOutAt,
      nights,
      roomCharge: Number(stay.roomChargeTotal),
    },
    lines,
    payments: stay.advancePayments.map((p) => ({
      paymentType: PaymentType.ADVANCE,
      method: p.method,
      amount: p.amount,
      referenceNo: p.referenceNo,
      paidAt: p.paidAt,
    })),
  } as unknown as BillConstructorArgs);
  (bill as unknown as { applyCharges: (opts: { serviceChargePercent: number; taxPercent: number }) => void }).applyCharges({
    serviceChargePercent,
    taxPercent,
  });
  await bill.save();

  // Mark every unbilled order as billed and completed.
  for (const order of unbilledOrders) {
    order.billId = bill._id;
    order.status = OrderStatus.COMPLETED;
    order.completedAt = checkOutAt;
    await order.save();
  }

  // Check out the stay.
  stay.status = StayStatus.CHECKED_OUT;
  stay.checkOutAt = checkOutAt;
  await stay.save();

  return {
    bill: toJSON(bill),
    stay: {
      id: String(stay._id),
      status: stay.status,
      checkOutAt: stay.checkOutAt,
    },
    orders: orderIds,
  };
};
