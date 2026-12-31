import { defineAction } from "astro:actions";
import type { Paginated } from "@dto/paginated.dto";
import type { SearchCustomerResult } from "@dto/service-order.dto";
import {
	addOrderItemsRequestDto,
	diningOrderCreateRequestDto,
	type ListServiceOrdersParams,
	listServiceOrdersParamsDto,
	orderItemParamDto,
	type SearchCustomersParams,
	searchCustomersParamsDto,
	serviceOrderCreateRequestDto,
	serviceOrderIdParamDto,
	updateOrderItemRequestDto,
	updateOrderStatusRequestDto,
} from "@dto/service-order.dto";
import type { ServiceOrder } from "@entities/service-order.entity";
import type { StayBalance } from "@services/service-order.service";
import {
	addOrderItems,
	cancelServiceOrder,
	cancelServiceOrderItem,
	createServiceOrder,
	getServiceOrderById,
	getServiceOrders,
	getStayBalance,
	searchCustomers,
	updateOrderItem,
	updateOrderStatus,
} from "@services/service-order.service";
import { toPOJO } from "@utils/server";

const server = {
	// GET /orders
	getServiceOrders: defineAction({
		accept: "json",
		input: listServiceOrdersParamsDto,
		handler: async (input) => {
			return toPOJO(await getServiceOrders(input));
		},
	}),

	// GET /orders/:id
	getServiceOrderById: defineAction({
		accept: "json",
		input: serviceOrderIdParamDto,
		handler: async (input) => {
			return toPOJO(await getServiceOrderById(input.id));
		},
	}),

	// POST /orders/dining  (dining orders: no scheduling info)
	createDiningOrder: defineAction({
		accept: "json",
		input: diningOrderCreateRequestDto,
		handler: async (input) => {
			return toPOJO(await  createServiceOrder(input));
		},
	}),

	// POST /orders/service  (tours, massages, etc.: scheduling required, no service charge)
	createServiceOrder: defineAction({
		accept: "json",
		input: serviceOrderCreateRequestDto,
		handler: async (input) => {
			return toPOJO(await createServiceOrder(input));
		},
	}),

	// POST /orders/:id/items
	addOrderItems: defineAction({
		accept: "json",
		input: serviceOrderIdParamDto.extend(addOrderItemsRequestDto.shape),
		handler: async (input) => {
			const { id, ...data } = input;
			return toPOJO(await addOrderItems(id, data));
		},
	}),

	// PATCH /orders/:id/items/:itemId
	updateOrderItem: defineAction({
		accept: "json",
		input: orderItemParamDto.extend(updateOrderItemRequestDto.shape),
		handler: async (input) => {
			const { id, itemId, ...data } = input;
			return toPOJO(await updateOrderItem(id, itemId, data));
		},
	}),

	// PATCH /orders/:id/items/:itemId/cancel
	cancelServiceOrderItem: defineAction({
		accept: "json",
		input: orderItemParamDto,
		handler: async (input) => {
			return toPOJO(await cancelServiceOrderItem(input.id, input.itemId));
		},
	}),

	// PATCH /orders/:id/status
	updateOrderStatus: defineAction({
		accept: "json",
		input: serviceOrderIdParamDto.extend(updateOrderStatusRequestDto.shape),
		handler: async (input) => {
			return toPOJO(await updateOrderStatus(input.id, input.status));
		},
	}),

	// PATCH /orders/:id/cancel
	cancelServiceOrder: defineAction({
		accept: "json",
		input: serviceOrderIdParamDto,
		handler: async (input) => {
			return toPOJO(await cancelServiceOrder(input.id));
		},
	}),

	// GET /stays/:id/balance
	getStayBalance: defineAction({
		accept: "json",
		input: serviceOrderIdParamDto,
		handler: async (input) => {
			return toPOJO(await getStayBalance(input.id));
		},
	}),

	// GET /orders/search-customers  (combined customer + stay search for POS)
	searchCustomers: defineAction({
		accept: "json",
		input: searchCustomersParamsDto,
		handler: async (input) => {
			return toPOJO(await searchCustomers(input));
		},
	}),
};

export default server;

export type {
	ListServiceOrdersParams,
	Paginated,
	SearchCustomerResult,
	SearchCustomersParams,
	ServiceOrder,
	StayBalance,
};
