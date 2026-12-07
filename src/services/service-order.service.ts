import {
  ServiceOrder,
  type ServiceOrderDocument,
} from "@models/service_order.model";
import Stay from "@models/stay.model";
import Customer from "@models/customer.model";
import type { QueryFilter } from "mongoose";
import {
  OrderStatus,
  OrderItemStatus,
} from "@models/enums";
import { nextNumber } from "@models/counter.model";
import {
  type CreateServiceOrderRequest,
  type UpdateServiceOrderRequest,
  listServiceOrdersParamsDto,
  type ListServiceOrdersParams,
} from "@dto/service-order.dto";
import type { Paginated } from "@dto/paginated.dto";
import { paginate } from "@lib/pagination";
import { toJSON } from "@lib/util";

interface ServiceOrderModelWithStatics {
  snapshotItems(rawItems: {
    itemId: string;
    quantity: number;
    discountAmount?: number;
    notes?: string;
  }[]): Promise<Array<{
    itemId: unknown;
    code: string;
    name: string;
    category: string;
    quantity: number;
    unitPrice: number;
    discountAmount: number;
    notes?: string;
  }>>;
}

export const getServiceOrders = async (
  rawParams: Partial<ListServiceOrdersParams> = {},
): Promise<Paginated<ServiceOrderDocument>> => {
  const params = listServiceOrdersParamsDto.parse(rawParams);

  const filter: QueryFilter<ServiceOrderDocument> = {};
  if (params.category) filter.category = params.category;
  if (params.status) filter.status = params.status;
  if (params.customerId) filter.customerId = params.customerId;
  if (params.stayId) filter.stayId = params.stayId;

  const search = params.search?.trim();
  if (search) {
    const regex = { $regex: new RegExp(search, "i") };
    filter.$or = [{ orderNo: regex }, { notes: regex }];
  }

  const sortOrder = params.sortOrder === "desc" ? -1 : 1;
  const sort: Record<string, 1 | -1> = { [params.sortBy]: sortOrder };

  const paginated = await paginate(ServiceOrder, params, filter, sort);

  return {
    ...paginated,
    data: toJSON(paginated.data),
  };
};

export const getServiceOrderById = async (
  id: string,
): Promise<ServiceOrderDocument | null> => {
  const order = await ServiceOrder.findById(id);
  return toJSON(order) ?? null;
};

export const createServiceOrder = async (
  input: CreateServiceOrderRequest,
): Promise<ServiceOrderDocument> => {
  // Validate the stay exists when charging to a room.
  if (input.stayId) {
    const stay = await Stay.findById(input.stayId).lean();
    if (!stay) {
      throw new Error(`Stay not found: ${input.stayId}`);
    }
  }

  // Validate the customer exists when provided.
  if (input.customerId) {
    const customer = await Customer.findById(input.customerId).lean();
    if (!customer) {
      throw new Error(`Customer not found: ${input.customerId}`);
    }
  }

  // Snapshot item details (name, price, category) from the catalog so later
  // menu edits never change this order.
  const items = await (ServiceOrder as unknown as ServiceOrderModelWithStatics).snapshotItems(input.items);
  const orderNo = await nextNumber("SO", { withDate: false });

  const order = await ServiceOrder.create({
    ...input,
    orderNo,
    items,
  });
  return toJSON(order);
};

export const updateServiceOrder = async (
  id: string,
  input: UpdateServiceOrderRequest,
): Promise<ServiceOrderDocument | null> => {
  const order = await ServiceOrder.findById(id);
  if (!order) return null;

  // Whitelist updatable fields.
  if (input.status !== undefined) order.status = input.status;
  if (input.scheduledStart !== undefined) order.scheduledStart = input.scheduledStart;
  if (input.scheduledEnd !== undefined) order.scheduledEnd = input.scheduledEnd;
  if (input.guestsCount !== undefined) order.guestsCount = input.guestsCount;
  if (input.notes !== undefined) order.notes = input.notes;

  if (input.status === OrderStatus.COMPLETED && !order.completedAt) {
    order.completedAt = new Date();
  }

  await order.save();
  return toJSON(order);
};

export const deleteServiceOrder = async (id: string): Promise<boolean> => {
  const order = await ServiceOrder.findById(id);
  if (!order) return false;
  if (order.billId) {
    throw new Error("Cannot delete an order that has already been billed");
  }
  const result = await ServiceOrder.deleteOne({ _id: id });
  return result.deletedCount === 1;
};

export const completeServiceOrder = async (
  id: string,
): Promise<ServiceOrderDocument | null> => {
  return await updateServiceOrder(id, { status: OrderStatus.COMPLETED });
};

export const cancelServiceOrderItem = async (
  orderId: string,
  itemId: string,
): Promise<ServiceOrderDocument | null> => {
  const order = await ServiceOrder.findById(orderId);
  if (!order) return null;

  const item = order.items.id(itemId);
  if (!item) return null;
  item.status = OrderItemStatus.CANCELLED;

  await order.save();
  return toJSON(order);
};
