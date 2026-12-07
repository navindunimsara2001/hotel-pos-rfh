import {
  Bill,
  type BillDocument,
} from "@models/bill.model";
import { ServiceOrder } from "@models/service_order.model";
import Customer from "@models/customer.model";
import type { QueryFilter } from "mongoose";
import {
  BillType,
  BillStatus,
  LineType,
  OrderStatus,
} from "@models/enums";
import { nextNumber } from "@models/counter.model";
import {
  type CreateServiceBillRequest,
  type AddPaymentRequest,
  listBillsParamsDto,
  type ListBillsParams,
} from "@dto/bill.dto";
import type { Paginated } from "@dto/paginated.dto";
import { paginate } from "@lib/pagination";
import { toJSON } from "@lib/util";

type BillConstructorArgs = ConstructorParameters<typeof Bill>[0];

export const getBills = async (
  rawParams: Partial<ListBillsParams> = {},
): Promise<Paginated<BillDocument>> => {
  const params = listBillsParamsDto.parse(rawParams);

  const filter: QueryFilter<BillDocument> = {};
  if (params.billType) filter.billType = params.billType;
  if (params.status) filter.status = params.status;
  if (params.customerId) filter.customerId = params.customerId;
  if (params.stayId) filter.stayId = params.stayId;

  const search = params.search?.trim();
  if (search) {
    const regex = { $regex: new RegExp(search, "i") };
    filter.$or = [{ billNo: regex }, { customerName: regex }, { notes: regex }];
  }

  const sortOrder = params.sortOrder === "desc" ? -1 : 1;
  const sort: Record<string, 1 | -1> = { [params.sortBy]: sortOrder };

  const paginated = await paginate(Bill, params, filter, sort);

  return {
    ...paginated,
    data: toJSON(paginated.data),
  };
};

export const getBillById = async (id: string): Promise<BillDocument | null> => {
  const bill = await Bill.findById(id);
  return toJSON(bill) ?? null;
};

export const createServiceBill = async (
  input: CreateServiceBillRequest,
): Promise<BillDocument> => {
  const order = await ServiceOrder.findById(input.orderId);
  if (!order) throw new Error(`Service order not found: ${input.orderId}`);
  if (order.billingMode !== "PAY_NOW") {
    throw new Error("Only PAY_NOW orders can be billed as a SERVICE bill");
  }
  if (order.billId) {
    throw new Error("This order has already been billed");
  }

  const customer = order.customerId
    ? await Customer.findById(order.customerId).lean()
    : null;

  const billNo = await nextNumber("INV", { withDate: false });

  const lines = order.items.map((item) => ({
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
    serviceDate: new Date(),
  }));

  const bill = new Bill({
    billNo,
    billType: BillType.SERVICE,
    customerId: order.customerId ?? null,
    customerName: customer?.fullName ?? null,
    lines,
  } as unknown as BillConstructorArgs);
  (bill as unknown as { applyCharges: () => void }).applyCharges();
  await bill.save();

  // Link the order to the bill and mark it completed.
  order.billId = bill._id;
  order.status = OrderStatus.COMPLETED;
  order.completedAt = new Date();
  await order.save();

  return toJSON(bill);
};

export const addPayment = async (
  input: AddPaymentRequest,
): Promise<BillDocument> => {
  const bill = await Bill.findById(input.billId);
  if (!bill) throw new Error(`Bill not found: ${input.billId}`);
  if (bill.status === BillStatus.VOID) {
    throw new Error("Cannot add a payment to a voided bill");
  }

  (bill as unknown as { payments: unknown[] }).payments.push({
    paymentType: input.paymentType,
    method: input.method,
    amount: input.amount,
    referenceNo: input.referenceNo,
    paidAt: input.paidAt ?? new Date(),
  });
  await bill.save();

  return toJSON(bill);
};

export const voidBill = async (billId: string): Promise<BillDocument | null> => {
  const bill = await Bill.findById(billId);
  if (!bill) return null;
  if (bill.status === BillStatus.VOID) return toJSON(bill);

  // Unlink any orders from this bill so they can be re-billed later.
  if (bill.billType === BillType.STAY) {
    await ServiceOrder.updateMany(
      { billId: bill._id },
      { $set: { billId: null, status: OrderStatus.PENDING } },
    );
  }

  bill.status = BillStatus.VOID;
  await bill.save();

  return toJSON(bill);
};
