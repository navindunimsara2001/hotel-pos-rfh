import { defineAction } from "astro:actions";
import {
  getServiceOrders,
  getServiceOrderById,
  createServiceOrder,
  updateServiceOrder,
  deleteServiceOrder,
  completeServiceOrder,
  cancelServiceOrderItem,
} from "@services/service-order.service";
import {
  createServiceOrderDto,
  listServiceOrdersParamsDto,
  type ListServiceOrdersParams,
  serviceOrderIdParamDto,
  updateServiceOrderDto,
  cancelOrderItemDto,
} from "@dto/service-order.dto";
import type { Paginated } from "@dto/paginated.dto";
import type { ServiceOrderDocument } from "@models/service_order.model";

const server = {
  getServiceOrders: defineAction({
    accept: "json",
    input: listServiceOrdersParamsDto,
    handler: async (input) => {
      return await getServiceOrders(input);
    },
  }),

  getServiceOrderById: defineAction({
    accept: "json",
    input: serviceOrderIdParamDto,
    handler: async (input) => {
      return await getServiceOrderById(input.id);
    },
  }),

  createServiceOrder: defineAction({
    accept: "json",
    input: createServiceOrderDto,
    handler: async (input) => {
      return await createServiceOrder(input);
    },
  }),

  updateServiceOrder: defineAction({
    accept: "json",
    input: serviceOrderIdParamDto.and(updateServiceOrderDto),
    handler: async (input) => {
      const { id, ...data } = input;
      return await updateServiceOrder(id, data);
    },
  }),

  deleteServiceOrder: defineAction({
    accept: "json",
    input: serviceOrderIdParamDto,
    handler: async (input) => {
      return await deleteServiceOrder(input.id);
    },
  }),

  completeServiceOrder: defineAction({
    accept: "json",
    input: serviceOrderIdParamDto,
    handler: async (input) => {
      return await completeServiceOrder(input.id);
    },
  }),

  cancelServiceOrderItem: defineAction({
    accept: "json",
    input: cancelOrderItemDto,
    handler: async (input) => {
      return await cancelServiceOrderItem(input.orderId, input.itemId);
    },
  }),
};

export default server;

export type {
  Paginated,
  ServiceOrderDocument,
  ListServiceOrdersParams,
};
