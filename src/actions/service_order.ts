
import { defineAction } from "astro:actions";
import { z } from "astro/zod";

import {
    getServiceOrders,
    getServiceOrderById,
    createServiceOrder,
    addOrderItems,
    updateOrderItem,
    cancelOrderItem,
    updateOrderStatus,
    cancelServiceOrder,
    getStayBalance,
} from "@services/service_order.service";

import {
    serviceOrderCreateRequestDto,
    serviceOrderIdParamDto,
    orderItemParamDto,
    addOrderItemsRequestDto,
    updateOrderItemRequestDto,
    updateOrderStatusRequestDto,
    listServiceOrdersParamsDto,
    type ListServiceOrdersParams,
} from "@dto/service_order.dto";

import type { Paginated } from "@dto/paginated.dto";
import type { ServiceOrderDocument } from "@models/service_order.model";
import type { StayBalance } from "@services/service_order.service";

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
    cancelOrderItem: defineAction({
        accept: "json",
        input: orderItemParamDto,
        handler: async (input) => {
            return await cancelOrderItem(input.id, input.itemId);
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
};

export default server;

export type {
    Paginated,
    ServiceOrderDocument,
    ListServiceOrdersParams,
    StayBalance,
};
