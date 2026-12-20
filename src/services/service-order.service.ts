import type { Paginated } from "@dto/paginated.dto";
import type { SearchCustomerResult } from "@dto/service-order.dto";
import {
	type AddOrderItemsRequest,
	type ListServiceOrdersParams,
	listServiceOrdersParamsDto,
	type OrderItemRequest,
	type SearchCustomersParams,
	type ServiceOrderCreateRequest,
	type UpdateOrderItemRequest,
} from "@dto/service-order.dto";
import { paginate } from "@lib/pagination";
import { toJSON } from "@lib/util";
import { num, round2 } from "@models/common";
import { nextNumber } from "@models/counter.model";
import Customer from "@models/customer.model";
import { ServiceOrder, type ServiceOrderDocument } from "@models/service_order.model";
import { Stay } from "@models/stay.model";
import { BillingMode, Category, OrderItemStatus, OrderStatus, StayStatus } from "@types";
import { type QueryFilter, Types } from "mongoose";

// ---------- small helpers (kept local, same as stay.service.ts) ----------

// Escape user input before building a RegExp (otherwise "(" or "[" would throw).
const escapeRegex = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const isDuplicateKey = (err: unknown): boolean =>
	typeof err === "object" && err !== null && (err as { code?: number }).code === 11000;

const isVersionError = (err: unknown): boolean => err instanceof Error && err.name === "VersionError";

// Turns low-level save errors into readable messages.
const rethrowSaveError = (err: unknown): never => {
	if (isVersionError(err)) {
		throw new Error("This order was modified by someone else. Reload and try again.");
	}
	if (isDuplicateKey(err)) {
		throw new Error("Duplicate order number, please try again");
	}
	throw err;
};

// An order stops being editable once it is on a bill or cancelled.
const assertEditable = (order: ServiceOrderDocument): void => {
	if (order.billId) throw new Error("This order is already billed and can no longer be changed");
	if (order.status === OrderStatus.CANCELLED) throw new Error("A cancelled order cannot be changed");
};

// Forward-only life cycle. (Cancelling has its own function.)
const STATUS_RANK: Partial<Record<OrderStatus, number>> = {
	[OrderStatus.PENDING]: 0,
	[OrderStatus.CONFIRMED]: 1,
	[OrderStatus.IN_PROGRESS]: 2,
	[OrderStatus.COMPLETED]: 3,
};

// ---------- order total ----------
// In the model `total` is a VIRTUAL, so it is missing from lean() results and cannot be used in
// queries. Compute it from the lines (cancelled lines excluded) and add it to every response.
type WithItems = {
	items?: Array<{ status?: string; lineTotal?: Types.Decimal128 | null }>;
};

const orderTotal = (order: WithItems): number =>
	round2(
		(order.items ?? [])
			.filter((i) => i.status !== OrderItemStatus.CANCELLED)
			.reduce((sum, i) => sum + num(i.lineTotal), 0),
	);

// Compute from the raw document BEFORE toJSON (money fields may still be Decimal128 there).
const serialize = (order: unknown): ServiceOrderDocument => ({
	...toJSON(order as ServiceOrderDocument),
	total: orderTotal(order as WithItems),
});

// ---------- order lines ----------

interface NewOrderItem {
	itemId: unknown;
	code?: string;
	name: string;
	category: string;
	quantity: number;
	unitPrice: unknown;
	discountAmount: number;
	notes?: string;
}

// snapshotItems is a static defined on the schema, but the Model type does not declare it.
type OrdersWithStatics = typeof ServiceOrder & {
	snapshotItems(raw: OrderItemRequest[]): Promise<NewOrderItem[]>;
};

// Copies name / code / category / price from the catalog (active items only), so later menu
// edits never change an existing order. Also checks every item belongs to the order's category.
const buildItems = async (category: Category, requested: OrderItemRequest[]) => {
	const items = await (ServiceOrder as OrdersWithStatics).snapshotItems(requested);
	for (const item of items) {
		if (item.category !== category) {
			throw new Error(`"${item.name}" is a ${item.category} item and cannot be added to a ${category} order`);
		}
	}
	return items;
};

// ---------- queries ----------

export const getServiceOrders = async (
	rawParams: Partial<ListServiceOrdersParams> = {},
): Promise<Paginated<ServiceOrderDocument>> => {
	const params = listServiceOrdersParamsDto.parse(rawParams);

	const filter: QueryFilter<ServiceOrderDocument> = {};
	if (params.where.category) filter.category = params.where.category;
	if (params.where.status) filter.status = params.where.status;
	if (params.where.billingMode) filter.billingMode = params.where.billingMode;
	if (params.where.stayId) filter.stayId = params.where.stayId;
	if (params.where.customerId) filter.customerId = params.where.customerId;
	if (params.where.billed !== undefined) {
		filter.billId = params.where.billed ? { $ne: null } : null;
	}
	if (params.where.createdFrom || params.where.createdTo) {
		filter.createdAt = {
			...(params.where.createdFrom && { $gte: params.where.createdFrom }),
			...(params.where.createdTo && { $lte: params.where.createdTo }),
		};
	}

	const search = params.search?.trim();
	if (search) {
		const regex = { $regex: new RegExp(escapeRegex(search), "i") };
		filter.$or = [{ orderNo: regex }, { notes: regex }];
	}

	const sort = { [params.sortBy]: params.sortOrder };
	const paginated = await paginate(ServiceOrder, params, filter, sort);

	return {
		...paginated,
		data: paginated.data.map((order) => ({
			...order,
			total: orderTotal(order),
		})) as unknown as ServiceOrderDocument[],
	};
};

export const getServiceOrderById = async (id: string): Promise<ServiceOrderDocument | null> => {
	const docs = await ServiceOrder.find({ _id: id }).limit(1);
	return docs[0] ? serialize(docs[0]) : null;
};

// Combined search for customers and checked-in stays, used by the POS customer selector.
// Searches customers by name/phone and stays by room number/guest name.
export const searchCustomers = async (params: SearchCustomersParams): Promise<SearchCustomerResult[]> => {
	const { search, limit } = params;
	const trimmed = search.trim();
	if (!trimmed) return [];

	const regex = { $regex: new RegExp(escapeRegex(trimmed), "i") };
	const results: SearchCustomerResult[] = [];

	// Search customers by name or phone
	const customers = await Customer.find({
		$or: [{ fullName: regex }, { phone: regex }],
	})
		.limit(limit)
		.lean();

	for (const c of customers) {
		results.push({
			type: "customer",
			stayId: null,
			customerId: String(c._id),
			roomNumber: "",
			guestName: c.fullName,
			phone: c.phone,
		});
	}

	// Search checked-in stays by room number or guest name
	const stays = await Stay.find({
		status: StayStatus.CHECKED_IN,
		$or: [{ roomNumber: regex }, { guestName: regex }],
	})
		.limit(limit)
		.lean();

	for (const s of stays) {
		results.push({
			type: "stay",
			stayId: String(s._id),
			customerId: String(s.customerId),
			roomNumber: s.roomNumber,
			guestName: s.guestName,
			phone: "",
		});
	}

	return results;
};

// ---------- create ----------

// Creates a dining order, tour booking or massage appointment.
//   PAY_NOW        -> walk-in, optional customer, billed on its own later
//   CHARGE_TO_ROOM -> needs a checked-in stay; the guest is taken from the stay
export const createServiceOrder = async (input: ServiceOrderCreateRequest): Promise<ServiceOrderDocument> => {
	let customerId: Types.ObjectId | null = null;
	let stayId: Types.ObjectId | null = null;

	if (input.billingMode === BillingMode.CHARGE_TO_ROOM) {
		const stay = await Stay.findById(input.stayId).lean();
		if (!stay) throw new Error("Stay not found");
		if (stay.status !== StayStatus.CHECKED_IN) {
			throw new Error("Orders can only be charged to a checked-in stay");
		}
		stayId = stay._id as Types.ObjectId;
		customerId = stay.customerId;
	} else if (input.customerId) {
		const customer = await Customer.findById(input.customerId).lean();
		if (!customer) throw new Error("Customer not found");
		customerId = customer._id as Types.ObjectId;
	}

	const items = await buildItems(input.category, input.items);
	const orderNo = await nextNumber("ORD", { withDate: true });

	try {
		const order = await ServiceOrder.create({
			orderNo,
			category: input.category,
			billingMode: input.billingMode,
			customerId,
			stayId,
			scheduledStart: input.scheduledStart,
			scheduledEnd: input.scheduledEnd,
			guestsCount: input.guestsCount,
			notes: input.notes,
			items, // lineTotal is calculated by the model before validation
		} as unknown as Partial<ServiceOrderDocument>);
		return serialize(order);
	} catch (err) {
		return rethrowSaveError(err);
	}
};

// ---------- edit an open order ----------

export const addOrderItems = async (id: string, input: AddOrderItemsRequest): Promise<ServiceOrderDocument | null> => {
	const order = await ServiceOrder.findById(id);
	if (!order) return null;
	assertEditable(order);

	const items = await buildItems(order.category as Category, input.items);
	order.items.push(...(items as never[]));

	try {
		await order.save();
	} catch (err) {
		return rethrowSaveError(err);
	}
	return serialize(order);
};

// Returns null when the order OR the item does not exist.
export const updateOrderItem = async (
	id: string,
	itemId: string,
	input: UpdateOrderItemRequest,
): Promise<ServiceOrderDocument | null> => {
	const order = await ServiceOrder.findById(id);
	if (!order) return null;
	const item = order.items.find((i) => String(i._id) === itemId);
	if (!item) return null;

	assertEditable(order);
	if (item.status === OrderItemStatus.CANCELLED) throw new Error("A cancelled item cannot be changed");

	// Whitelist the fields, so nothing else can be mass-assigned.
	const { quantity, discountAmount, notes, status } = input;
	if (quantity !== undefined) item.set("quantity", quantity);
	if (discountAmount !== undefined) item.set("discountAmount", discountAmount);
	if (notes !== undefined) item.set("notes", notes);
	if (status !== undefined) {
		const next = status as OrderItemStatus; // the DTO already rejects CANCELLED, internal callers might not
		if (next === OrderItemStatus.CANCELLED) throw new Error("Use cancelServiceOrderItem to cancel an item");
		item.set("status", next);
	}

	try {
		await order.save(); // the model recalculates the line totals
	} catch (err) {
		return rethrowSaveError(err);
	}
	return serialize(order);
};

// Cancelled lines stay on the order for the record but no longer count in its total.
export const cancelServiceOrderItem = async (id: string, itemId: string): Promise<ServiceOrderDocument | null> => {
	const order = await ServiceOrder.findById(id);
	if (!order) return null;
	const item = order.items.find((i) => String(i._id) === itemId);
	if (!item) return null;

	assertEditable(order);
	if (item.status === OrderItemStatus.CANCELLED) throw new Error("This item is already cancelled");

	item.set("status", OrderItemStatus.CANCELLED);

	try {
		await order.save();
	} catch (err) {
		return rethrowSaveError(err);
	}
	return serialize(order);
};

// PENDING -> CONFIRMED -> IN_PROGRESS -> COMPLETED. Forward only; use cancelServiceOrder to cancel.
export const updateOrderStatus = async (id: string, status: OrderStatus): Promise<ServiceOrderDocument | null> => {
	if (status === OrderStatus.CANCELLED) throw new Error("Use cancelServiceOrder to cancel an order");

	const order = await ServiceOrder.findById(id);
	if (!order) return null;
	assertEditable(order);

	const from = STATUS_RANK[order.status as OrderStatus];
	const to = STATUS_RANK[status];
	if (from === undefined || to === undefined) throw new Error(`Invalid status: ${status}`);
	if (to <= from) throw new Error(`Cannot move an order from ${order.status} to ${status}`);

	order.status = status;
	if (status === OrderStatus.COMPLETED) order.completedAt = new Date();

	try {
		await order.save();
	} catch (err) {
		return rethrowSaveError(err);
	}
	return serialize(order);
};

export const cancelServiceOrder = async (id: string): Promise<ServiceOrderDocument | null> => {
	const order = await ServiceOrder.findById(id);
	if (!order) return null;
	assertEditable(order); // billed or already cancelled orders cannot be cancelled

	order.status = OrderStatus.CANCELLED;

	try {
		await order.save();
	} catch (err) {
		return rethrowSaveError(err);
	}
	return serialize(order);
};

// ---------- stay checkout summary ----------

export interface StayCheckoutSummary {
	stayId: string;
	roomNumber: string;
	guestName: string;
	status: StayStatus;
	roomChargeTotal: number;
	unbilledServices: number;
	unbilledOrderCount: number;
	runningTotal: number;
	advancePaid: number;
	estimatedBalanceDue: number;
	byCategory: Array<{ category: string; total: number; count: number }>;
}

export const getStayCheckoutSummary = async (stayId: string): Promise<StayCheckoutSummary | null> => {
	const balance = await getStayBalance(stayId);
	if (!balance) return null;

	const orders = await ServiceOrder.find({
		stayId: new Types.ObjectId(stayId),
		billId: null,
		status: { $ne: OrderStatus.CANCELLED },
		billingMode: BillingMode.CHARGE_TO_ROOM,
	}).lean();

	const byCategoryMap = new Map<string, { total: number; count: number }>();
	for (const order of orders) {
		for (const item of order.items) {
			if (item.status === OrderItemStatus.CANCELLED) continue;
			const cat = item.category;
			const existing = byCategoryMap.get(cat) || { total: 0, count: 0 };
			existing.total += Number(item.lineTotal);
			existing.count += 1;
			byCategoryMap.set(cat, existing);
		}
	}

	const byCategory = Array.from(byCategoryMap.entries()).map(([category, data]) => ({
		category,
		total: round2(data.total),
		count: data.count,
	}));

	return {
		...balance,
		byCategory,
	};
};

// ---------- stay balance (GET /stays/:id/balance) ----------

export interface StayBalance {
	stayId: string;
	roomNumber: string;
	guestName: string;
	status: StayStatus;
	roomChargeTotal: number;
	unbilledServices: number; // active orders charged to this stay that are not on a bill yet
	unbilledOrderCount: number;
	runningTotal: number; // room charge + unbilled services
	advancePaid: number;
	estimatedBalanceDue: number; // runningTotal - advancePaid (service charge / tax are added on the bill)
}

export const getStayBalance = async (stayId: string): Promise<StayBalance | null> => {
	const stays = await Stay.find({ _id: stayId }).limit(1).lean();
	const stay = stays[0];
	if (!stay) return null;

	// `total` is a virtual, so it is summed from the lines inside MongoDB (cancelled lines skipped).
	// aggregate() does not cast ids, so the stay id is converted explicitly.
	const [unbilled] = await ServiceOrder.aggregate<{ total: number; orders: number }>([
		{
			$match: {
				stayId: new Types.ObjectId(stayId),
				billId: null,
				status: { $ne: OrderStatus.CANCELLED },
			},
		},
		{
			$project: {
				total: {
					$sum: {
						$map: {
							input: {
								$filter: {
									input: "$items",
									as: "line",
									cond: { $ne: ["$$line.status", OrderItemStatus.CANCELLED] },
								},
							},
							as: "line",
							in: "$$line.lineTotal",
						},
					},
				},
			},
		},
		{ $group: { _id: null, total: { $sum: "$total" }, orders: { $sum: 1 } } },
		{ $project: { _id: 0, total: { $toDouble: "$total" }, orders: 1 } },
	]);

	const unbilledServices = round2(unbilled?.total ?? 0);
	const advancePaid = round2(stay.advancePayments.reduce((sum, p) => sum + p.amount, 0));
	const runningTotal = round2(stay.roomChargeTotal + unbilledServices);

	return {
		stayId: String(stay._id),
		roomNumber: stay.roomNumber,
		guestName: stay.guestName,
		status: stay.status,
		roomChargeTotal: stay.roomChargeTotal,
		unbilledServices,
		unbilledOrderCount: unbilled?.orders ?? 0,
		runningTotal,
		advancePaid,
		estimatedBalanceDue: round2(runningTotal - advancePaid),
	};
};
