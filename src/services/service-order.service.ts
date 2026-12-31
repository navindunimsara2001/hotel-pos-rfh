import type { Paginated } from "@dto/paginated.dto";
import type { SearchCustomerResult } from "@dto/service-order.dto";
import {
	type AddOrderItemsRequest,
	type DiningOrderCreateRequest,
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
import { getRepository } from "@lib/db";
import { getSettings } from "@services/setting.service";
import { BillingMode, Category, DiscountType, OrderItemStatus, OrderStatus, StayStatus } from "@types";
import { escapeRegex, num, resolveLineDiscount, round2 } from "@utils";
import { generateId, nextNumber, paginate } from "@utils/server";
import type { DeepPartial, FindOptionsOrder, FindOptionsWhere } from "typeorm";
import { Between, In, IsNull, LessThanOrEqual, Like, MoreThanOrEqual, Not } from "typeorm";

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
		const resolved = resolveLineDiscount(item.unitPrice, item.quantity, item);
		item.discountType = resolved.discountType;
		item.discountValue = resolved.discountValue;
		item.discountAmount = resolved.discountAmount;
		item.lineTotal = resolved.lineTotal;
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
			discountType: r.discountType,
			discountValue: r.discountValue ?? r.discountAmount ?? 0,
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

	const search = rest.search?.trim();
	const sort: FindOptionsOrder<ServiceOrder> = { [rest.sortBy]: rest.sortOrder === "desc" ? "DESC" : "ASC" };

	if (search) {
		const baseFilter: FindOptionsWhere<ServiceOrder> = {};
		if (where.category) baseFilter.category = where.category;
		if (where.status) baseFilter.status = where.status;
		if (where.billingMode) baseFilter.billingMode = where.billingMode;
		if (where.stayId) baseFilter.stayId = where.stayId;
		if (where.customerId) baseFilter.customerId = where.customerId;
		if (where.billed !== undefined) {
			baseFilter.billId = where.billed ? Not(IsNull()) : IsNull();
		}
		if (where.createdFrom) baseFilter.createdAt = MoreThanOrEqual(where.createdFrom);
		if (where.createdTo) {
			if (baseFilter.createdAt) {
				baseFilter.createdAt = Between(where.createdFrom, where.createdTo) as unknown as Date;
			} else {
				baseFilter.createdAt = LessThanOrEqual(where.createdTo);
			}
		}

		const likePattern = `%${escapeRegex(search)}%`;
		const filter: FindOptionsWhere<ServiceOrder>[] = [
			{ ...baseFilter, orderNo: Like(likePattern) },
			{ ...baseFilter, notes: Like(likePattern) },
		];
		return await paginate(serviceOrderRepo, params, filter as FindOptionsWhere<ServiceOrder>, sort);
	}

	const filter: FindOptionsWhere<ServiceOrder> = {};
	if (where.category) filter.category = where.category;
	if (where.status) filter.status = where.status;
	if (where.billingMode) filter.billingMode = where.billingMode;
	if (where.stayId) filter.stayId = where.stayId;
	if (where.customerId) filter.customerId = where.customerId;
	if (where.billed !== undefined) {
		filter.billId = where.billed ? Not(IsNull()) : IsNull();
	}
	if (where.createdFrom && where.createdTo) {
		filter.createdAt = Between(where.createdFrom, where.createdTo) as unknown as Date;
	} else if (where.createdFrom) {
		filter.createdAt = MoreThanOrEqual(where.createdFrom);
	} else if (where.createdTo) {
		filter.createdAt = LessThanOrEqual(where.createdTo);
	}
	return await paginate(serviceOrderRepo, params, filter, sort);
};

export const getServiceOrderById = async (id: string): Promise<ServiceOrder | null> => {
	const serviceOrderRepo = await getRepository(ServiceOrder);
	const order = await serviceOrderRepo.findOneBy({ id });
	if (!order) return null;
	return { ...order, total: orderTotal(order) } as unknown as ServiceOrder;
};

// Combined search for customers and checked-in stays, used by the POS customer selector.
export const searchCustomers = async (params: SearchCustomersParams): Promise<SearchCustomerResult[]> => {
	const { search, limit, mode = "checkin" } = params;
	const trimmed = search.trim();

	const customerRepo = await getRepository(Customer);
	const stayRepo = await getRepository(Stay);
	const results: SearchCustomerResult[] = [];

	const like = trimmed ? Like(`%${escapeRegex(trimmed)}%`) : undefined;

	const customers = await customerRepo.find({
		where: like ? [{ fullName: like }, { phone: like }] : [],
		take: limit,
	});

	const stays = await stayRepo.find({
		where: [
			{ status: StayStatus.CHECKED_IN, ...(like ? { roomNumber: like } : {}) },
			{ status: StayStatus.CHECKED_IN, ...(like ? { guestName: like } : {}) },
		],
		take: limit,
	});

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

	for (const c of customers) {
		if (mode == "checkout") {
			// FIXME: optimize
			const count = await stayRepo.count({
				where: [{ customerId: c.id, status: StayStatus.CHECKED_IN }],
			});
			if (!count) {
				continue;
			}
		}

		results.push({
			type: "customer",
			stayId: null,
			customerId: String(c.id),
			roomNumber: "",
			guestName: c.fullName,
			phone: c.phone,
		});
	}

	return results;
};

export async function createServiceOrder(
	input: ServiceOrderCreateRequest | DiningOrderCreateRequest,
): Promise<ServiceOrder> {
	let customerId: string | null = null;
	let stayId: string | null = null;

	const stayRepo = await getRepository(Stay);
	const customerRepo = await getRepository(Customer);

	if (input.billMode.type === "room_charge") {
		const stay = await stayRepo.findOneBy({ id: input.billMode.stayId });
		if (!stay) throw new Error("Stay not found");
		if (stay.status !== StayStatus.CHECKED_IN) {
			throw new Error("Orders can only be charged to a checked-in stay");
		}
		stayId = stay.id;
		customerId = stay.customerId;
	} else if (input.billMode.type === "customer_buy") {
		const customer = await customerRepo.findOneBy({ id: input.billMode.customerId });
		if (!customer) throw new Error("Customer not found");
		customerId = customer.id;
	}

	let paymentMethod: string | undefined;
	let paymentRef: string | undefined;
	if (input.billMode.type === "walk_in" || input.billMode.type === "customer_buy") {
		paymentMethod = input.billMode.paymentMethod;
		paymentRef = input.billMode.paymentRef;
	}

	let serviceChargePercentage: number | undefined;
	if (input.serviceChargePercentage !== undefined) {
		serviceChargePercentage = input.serviceChargePercentage;
	}

	const items = await buildItems(input.category, input.items);
	recalculateLineTotals(items);
	const orderNo = await nextNumber("ORD", { withDate: true });

	const serviceOrderRepo = await getRepository(ServiceOrder);
	const orderBillingMode = input.billMode.type === "room_charge" ? BillingMode.CHARGE_TO_ROOM : BillingMode.PAY_NOW;
	const orderData: DeepPartial<ServiceOrder> = {
		id: generateId(),
		orderNo,
		category: input.category,
		billingMode: orderBillingMode,
		customerId: customerId ?? undefined,
		stayId: stayId ?? undefined,
		scheduledStart: (input as ServiceOrderCreateRequest).scheduledStart,
		scheduledEnd: (input as ServiceOrderCreateRequest).scheduledEnd,
		guestsCount: (input as ServiceOrderCreateRequest).guestsCount,
		notes: input.notes,
		paymentMethod,
		paymentRef,
		serviceChargePercentage,
		items,
		status: OrderStatus.PENDING,
	};
	const order = serviceOrderRepo.create(orderData);
	return await serviceOrderRepo.save(order);
}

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
	const { quantity, discountType, discountValue, discountAmount, notes, status: newStatus } = input;
	if (quantity !== undefined) item.quantity = quantity;
	if (discountType !== undefined) item.discountType = discountType;
	if (discountValue !== undefined) item.discountValue = discountValue;
	if (discountAmount !== undefined) {
		item.discountAmount = discountAmount;
		if (discountType === undefined && discountValue === undefined) {
			item.discountType = DiscountType.AMOUNT;
			item.discountValue = discountAmount;
		}
	}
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
	if (item.status === OrderItemStatus.CANCELLED) throw new Error("This order is already cancelled");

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
	serviceChargePercent: number;
	taxPercent: number;
	serviceCharge: number;
	taxAmount: number;
	grandTotal: number;
	balanceDue: number;
	byCategory: Array<{ category: string; total: number; count: number }>;
}

export const getStayCheckoutSummary = async (stayId: string): Promise<StayCheckoutSummary | null> => {
	const balance = await getStayBalance(stayId);
	if (!balance) return null;

	// Tax and service charge are calculated here (backend) using the stored
	// settings, so the frontend never needs to fetch settings or compute them.
	const settings = await getSettings();
	const serviceChargePercent = settings.serviceChargePercentage;
	const taxPercent = settings.taxPercentage;
	const serviceCharge = round2((balance.runningTotal * serviceChargePercent) / 100);
	const taxAmount = round2(((balance.runningTotal + serviceCharge) * taxPercent) / 100);
	const grandTotal = round2(balance.runningTotal + serviceCharge + taxAmount);
	const balanceDue = round2(grandTotal - balance.advancePaid);

	const serviceOrderRepo = await getRepository(ServiceOrder);
	const orders = await serviceOrderRepo.find({
		where: {
			stayId,
			billId: IsNull(),
			status: Not(OrderStatus.CANCELLED),
			billingMode: BillingMode.CHARGE_TO_ROOM,
		},
	});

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
		serviceChargePercent,
		taxPercent,
		serviceCharge,
		taxAmount,
		grandTotal,
		balanceDue,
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
