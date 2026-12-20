import { defineAction } from "astro:actions";
import type { Paginated } from "@dto/paginated.dto";
import type { SearchCustomerResult } from "@dto/service-order.dto";
import {
	addOrderItemsRequestDto,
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
import type { ServiceOrderDocument } from "@models/service_order.model";
import type { StayBalance, StayCheckoutSummary } from "@services/service-order.service";
import {
	addOrderItems,
	cancelServiceOrder,
	cancelServiceOrderItem,
	createServiceOrder,
	getServiceOrderById,
	getServiceOrders,
	getStayBalance,
	getStayCheckoutSummary,
	searchCustomers,
	updateOrderItem,
	updateOrderStatus,
} from "@services/service-order.service";

const server = {
	// GET /orders
	getServiceOrders: defineAction({
		accept: "json",
		input: listServiceOrdersParamsDto,
		handler: async (input) => {
			return await getServiceOrders(input);
		},
	}),

	// GET /orders/:id
	getServiceOrderById: defineAction({
		accept: "json",
		input: serviceOrderIdParamDto,
		handler: async (input) => {
			return await getServiceOrderById(input.id);
		},
	}),

	// POST /orders
	createServiceOrder: defineAction({
		accept: "json",
		input: serviceOrderCreateRequestDto,
		handler: async (input) => {
			return await createServiceOrder(input);
		},
	}),

	// POST /orders/:id/items
	addOrderItems: defineAction({
		accept: "json",
		input: serviceOrderIdParamDto.extend(addOrderItemsRequestDto.shape),
		handler: async (input) => {
			const { id, ...data } = input;
			return await addOrderItems(id, data);
		},
	}),

	// PATCH /orders/:id/items/:itemId
	updateOrderItem: defineAction({
		accept: "json",
		input: orderItemParamDto.extend(updateOrderItemRequestDto.shape),
		handler: async (input) => {
			const { id, itemId, ...data } = input;
			return await updateOrderItem(id, itemId, data);
		},
	}),

	// PATCH /orders/:id/items/:itemId/cancel
	cancelServiceOrderItem: defineAction({
		accept: "json",
		input: orderItemParamDto,
		handler: async (input) => {
			return await cancelServiceOrderItem(input.id, input.itemId);
		},
	}),

	// PATCH /orders/:id/status
	updateOrderStatus: defineAction({
		accept: "json",
		input: serviceOrderIdParamDto.extend(updateOrderStatusRequestDto.shape),
		handler: async (input) => {
			return await updateOrderStatus(input.id, input.status);
		},
	}),

	// PATCH /orders/:id/cancel
	cancelServiceOrder: defineAction({
		accept: "json",
		input: serviceOrderIdParamDto,
		handler: async (input) => {
			return await cancelServiceOrder(input.id);
		},
	}),

	// GET /stays/:id/balance
	getStayBalance: defineAction({
		accept: "json",
		input: serviceOrderIdParamDto,
		handler: async (input) => {
			return await getStayBalance(input.id);
		},
	}),

	// GET /stays/:id/checkout-summary
	getStayCheckoutSummary: defineAction({
		accept: "json",
		input: serviceOrderIdParamDto,
		handler: async (input) => {
			return await getStayCheckoutSummary(input.id);
		},
	}),

	// GET /orders/search-customers  (combined customer + stay search for POS)
	searchCustomers: defineAction({
		accept: "json",
		input: searchCustomersParamsDto,
		handler: async (input) => {
			return await searchCustomers(input);
		},
	}),
};

export default server;

export type {
	ListServiceOrdersParams,
	Paginated,
	SearchCustomerResult,
	SearchCustomersParams,
	ServiceOrderDocument,
	StayBalance,
	StayCheckoutSummary,
};
