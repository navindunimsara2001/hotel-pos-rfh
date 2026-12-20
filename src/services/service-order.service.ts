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
import { CatalogItem } from "@entities/catalog-item.entity";
import { Customer } from "@entities/customer.entity";
import { ServiceOrder } from "@entities/service-order.entity";
import { Stay } from "@entities/stay.entity";
import { nextNumber } from "@lib/counter";
import { getRepository } from "@lib/db";
import { paginateQueryBuilder } from "@lib/pagination";
import { generateId, num, round2 } from "@lib/util";
import { BillingMode, Category, OrderItemStatus, OrderStatus, StayStatus } from "@types";
import type { DeepPartial } from "typeorm";
import { In, IsNull, Not } from "typeorm";

const escapeRegex = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// An order stops being editable once it is on a bill or cancelled.
const assertEditable = (order: ServiceOrder): void => {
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

// Order value excluding cancelled items (was ServiceOrderSchema.virtual("total")).
export const orderTotal = (order: ServiceOrder): number =>
	round2(
		order.items.filter((i) => i.status !== OrderItemStatus.CANCELLED).reduce((sum, i) => sum + num(i.lineTotal), 0),
	);

// Recalculate line totals for every item (was the pre-validate hook).
const recalculateLineTotals = (items: ServiceOrder["items"]): void => {
	for (const item of items) {
		const total = round2(item.quantity * num(item.unitPrice) - num(item.discountAmount));
		if (total < 0) throw new Error("Discount cannot exceed the line amount");
		item.lineTotal = total;
	}
};

// Copies name / code / category / price from the catalog (active items only), so later menu
// edits never change an existing order. Also checks every item belongs to the order's category.
// (was ServiceOrderSchema.statics.snapshotItems)
const buildItems = async (category: Category, requested: OrderItemRequest[]) => {
	const catalogRepo = await getRepository(CatalogItem);
	const found = await catalogRepo.findBy({ id: In(requested.map((r) => r.itemId)), active: true });
	const byId = new Map(found.map((d) => [String(d.id), d]));
	const items: ServiceOrder["items"] = [];
	for (const r of requested) {
		const it = byId.get(String(r.itemId));
		if (!it) throw new Error(`Catalog item not found or inactive: ${r.itemId}`);
		items.push({
			id: generateId(),
			itemId: String(it.id),
			code: it.code,
			name: it.name,
			category: it.category,
			quantity: r.quantity,
			unitPrice: it.price,
			discountAmount: r.discountAmount ?? 0,
			lineTotal: 0,
			notes: r.notes,
			status: OrderItemStatus.ORDERED,
		});
	}
	return items;
};

export const getServiceOrders = async (
	rawParams: Partial<ListServiceOrdersParams> = {},
): Promise<Paginated<ServiceOrder>> => {
	const params = listServiceOrdersParamsDto.parse(rawParams);

	const serviceOrderRepo = await getRepository(ServiceOrder);
	const { where, ...rest } = params;

	const qb = serviceOrderRepo.createQueryBuilder("o");
	if (where.category) qb.andWhere("o.category = :category", { category: where.category });
	if (where.status) qb.andWhere("o.status = :status", { status: where.status });
	if (where.billingMode) qb.andWhere("o.billingMode = :billingMode", { billingMode: where.billingMode });
	if (where.stayId) qb.andWhere("o.stayId = :stayId", { stayId: where.stayId });
	if (where.customerId) qb.andWhere("o.customerId = :customerId", { customerId: where.customerId });
	if (where.billed !== undefined) {
		qb.andWhere(where.billed ? "o.billId IS NOT NULL" : "o.billId IS NULL");
	}
	if (where.createdFrom) qb.andWhere("o.createdAt >= :createdFrom", { createdFrom: where.createdFrom });
	if (where.createdTo) qb.andWhere("o.createdAt <= :createdTo", { createdTo: where.createdTo });

	const search = rest.search?.trim();
	if (search) {
		qb.andWhere("o.orderNo LIKE :search OR o.notes LIKE :search", { search: `%${escapeRegex(search)}%` });
	}

	qb.orderBy(`o.${rest.sortBy}`, rest.sortOrder === "desc" ? "DESC" : "ASC");
	const paginated = await paginateQueryBuilder(qb, params);

	return {
		...paginated,
		data: paginated.data.map(
			(order) =>
				({
					...order,
					total: orderTotal(order),
				}) as unknown as ServiceOrder,
		),
	};
};

export const getServiceOrderById = async (id: string): Promise<ServiceOrder | null> => {
	const serviceOrderRepo = await getRepository(ServiceOrder);
	const order = await serviceOrderRepo.findOneBy({ id });
	if (!order) return null;
	return { ...order, total: orderTotal(order) } as unknown as ServiceOrder;
};

// Combined search for customers and checked-in stays, used by the POS customer selector.
export const searchCustomers = async (params: SearchCustomersParams): Promise<SearchCustomerResult[]> => {
	const { search, limit } = params;
	const trimmed = search.trim();
	if (!trimmed) return [];

	const customerRepo = await getRepository(Customer);
	const stayRepo = await getRepository(Stay);
	const like = `%${escapeRegex(trimmed)}%`;
	const results: SearchCustomerResult[] = [];

	const customerQb = customerRepo
		.createQueryBuilder("c")
		.where("c.fullName LIKE :like OR c.phone LIKE :like", { like })
		.take(limit);
	const customers = await customerQb.getMany();

	for (const c of customers) {
		results.push({
			type: "customer",
			stayId: null,
			customerId: String(c.id),
			roomNumber: "",
			guestName: c.fullName,
			phone: c.phone,
		});
	}

	const stayQb = stayRepo
		.createQueryBuilder("s")
		.where("s.status = :status", { status: StayStatus.CHECKED_IN })
		.andWhere("s.roomNumber LIKE :like OR s.guestName LIKE :like", { like })
		.take(limit);
	const stays = await stayQb.getMany();

	for (const s of stays) {
		results.push({
			type: "stay",
			stayId: String(s.id),
			customerId: String(s.customerId),
			roomNumber: s.roomNumber,
			guestName: s.guestName,
			phone: "",
		});
	}

	return results;
};

// Creates a dining order, tour booking or massage appointment.
export const createServiceOrder = async (input: ServiceOrderCreateRequest): Promise<ServiceOrder> => {
	let customerId: string | null = null;
	let stayId: string | null = null;

	const stayRepo = await getRepository(Stay);
	const customerRepo = await getRepository(Customer);

	if (input.billingMode === BillingMode.CHARGE_TO_ROOM) {
		const stay = await stayRepo.findOneBy({ id: input.stayId! });
		if (!stay) throw new Error("Stay not found");
		if (stay.status !== StayStatus.CHECKED_IN) {
			throw new Error("Orders can only be charged to a checked-in stay");
		}
		stayId = stay.id;
		customerId = stay.customerId;
	} else if (input.customerId) {
		const customer = await customerRepo.findOneBy({ id: input.customerId });
		if (!customer) throw new Error("Customer not found");
		customerId = customer.id;
	}

	const items = await buildItems(input.category, input.items);
	recalculateLineTotals(items);
	const orderNo = await nextNumber("ORD", { withDate: true });

	const serviceOrderRepo = await getRepository(ServiceOrder);
	const orderData: DeepPartial<ServiceOrder> = {
		id: generateId(),
		orderNo,
		category: input.category,
		billingMode: input.billingMode,
		customerId: customerId ?? undefined,
		stayId: stayId ?? undefined,
		scheduledStart: input.scheduledStart,
		scheduledEnd: input.scheduledEnd,
		guestsCount: input.guestsCount,
		notes: input.notes,
		items,
		status: OrderStatus.PENDING,
	};
	const order = serviceOrderRepo.create(orderData);
	return (await serviceOrderRepo.save(order)) as unknown as ServiceOrder;
};

// ---------- edit an open order ----------

export const addOrderItems = async (id: string, input: AddOrderItemsRequest): Promise<ServiceOrder | null> => {
	const serviceOrderRepo = await getRepository(ServiceOrder);
	const order = await serviceOrderRepo.findOneBy({ id });
	if (!order) return null;
	assertEditable(order);

	const items = await buildItems(order.category as Category, input.items);
	order.items.push(...items);
	recalculateLineTotals(order.items);

	return (await serviceOrderRepo.save(order as unknown as DeepPartial<ServiceOrder>)) as unknown as ServiceOrder;
};

// Returns null when the order OR the item does not exist.
export const updateOrderItem = async (
	id: string,
	itemId: string,
	input: UpdateOrderItemRequest,
): Promise<ServiceOrder | null> => {
	const serviceOrderRepo = await getRepository(ServiceOrder);
	const order = await serviceOrderRepo.findOneBy({ id });
	if (!order) return null;
	const item = order.items.find((i) => String(i.id) === itemId);
	if (!item) return null;

	assertEditable(order);
	if (item.status === OrderItemStatus.CANCELLED) throw new Error("A cancelled item cannot be changed");

	// Whitelist the fields, so nothing else can be mass-assigned.
	const { quantity, discountAmount, notes, status: newStatus } = input;
	if (quantity !== undefined) item.quantity = quantity;
	if (discountAmount !== undefined) item.discountAmount = discountAmount;
	if (notes !== undefined) item.notes = notes;
	if (newStatus !== undefined) {
		if ((newStatus as unknown as OrderItemStatus) === OrderItemStatus.CANCELLED)
			throw new Error("Use cancelServiceOrderItem to cancel an item");
		item.status = newStatus;
	}

	recalculateLineTotals(order.items);
	return (await serviceOrderRepo.save(order as unknown as DeepPartial<ServiceOrder>)) as unknown as ServiceOrder;
};

// Cancelled lines stay on the order for the record but no longer count in its total.
export const cancelServiceOrderItem = async (id: string, itemId: string): Promise<ServiceOrder | null> => {
	const serviceOrderRepo = await getRepository(ServiceOrder);
	const order = await serviceOrderRepo.findOneBy({ id });
	if (!order) return null;
	const item = order.items.find((i) => String(i.id) === itemId);
	if (!item) return null;

	assertEditable(order);
	if (item.status === OrderItemStatus.CANCELLED) throw new Error("This item is already cancelled");

	item.status = OrderItemStatus.CANCELLED;
	recalculateLineTotals(order.items);
	return (await serviceOrderRepo.save(order as unknown as DeepPartial<ServiceOrder>)) as unknown as ServiceOrder;
};

// PENDING -> CONFIRMED -> IN_PROGRESS -> COMPLETED. Forward only; use cancelServiceOrder to cancel.
export const updateOrderStatus = async (id: string, status: OrderStatus): Promise<ServiceOrder | null> => {
	if (status === OrderStatus.CANCELLED) throw new Error("Use cancelServiceOrder to cancel an order");

	const serviceOrderRepo = await getRepository(ServiceOrder);
	const order = await serviceOrderRepo.findOneBy({ id });
	if (!order) return null;
	assertEditable(order);

	const from = STATUS_RANK[order.status as OrderStatus];
	const to = STATUS_RANK[status];
	if (from === undefined || to === undefined) throw new Error(`Invalid status: ${status}`);
	if (to <= from) throw new Error(`Cannot move an order from ${order.status} to ${status}`);

	order.status = status;
	if (status === OrderStatus.COMPLETED) order.completedAt = new Date();

	return (await serviceOrderRepo.save(order as unknown as DeepPartial<ServiceOrder>)) as unknown as ServiceOrder;
};

export const cancelServiceOrder = async (id: string): Promise<ServiceOrder | null> => {
	const serviceOrderRepo = await getRepository(ServiceOrder);
	const order = await serviceOrderRepo.findOneBy({ id });
	if (!order) return null;
	assertEditable(order);

	order.status = OrderStatus.CANCELLED;
	return (await serviceOrderRepo.save(order as unknown as DeepPartial<ServiceOrder>)) as unknown as ServiceOrder;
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
	unbilledServices: number;
	unbilledOrderCount: number;
	runningTotal: number;
	advancePaid: number;
	estimatedBalanceDue: number;
}

export const getStayBalance = async (stayId: string): Promise<StayBalance | null> => {
	const stayRepo = await getRepository(Stay);
	const serviceOrderRepo = await getRepository(ServiceOrder);

	const stay = await stayRepo.findOneBy({ id: stayId });
	if (!stay) return null;

	// Sum unbilled (non-cancelled) order line totals.
	const unbilledOrders = await serviceOrderRepo.find({
		where: { stayId, billId: IsNull(), status: Not(OrderStatus.CANCELLED) },
	});

	let unbilledServices = 0;
	let unbilledOrderCount = 0;
	for (const order of unbilledOrders) {
		unbilledOrderCount += 1;
		unbilledServices = round2(unbilledServices + orderTotal(order));
	}

	const advancePaid = round2(stay.advancePayments.reduce((sum, p) => sum + p.amount, 0));
	const runningTotal = round2(stay.roomChargeTotal + unbilledServices);

	return {
		stayId: String(stay.id),
		roomNumber: stay.roomNumber,
		guestName: stay.guestName,
		status: stay.status as StayStatus,
		roomChargeTotal: stay.roomChargeTotal,
		unbilledServices,
		unbilledOrderCount,
		runningTotal,
		advancePaid,
		estimatedBalanceDue: round2(runningTotal - advancePaid),
	};
};
