import { defineAction } from "astro:actions";
import { z } from "astro/zod";
import {
  getCustomers,
  createCustomer,
  updateCustomer,
  deleteCustomer,
} from "@services/customer.service";
import {
  CustomerDto,
  listCustomersParamsDto,
  type ListCustomersParams,
} from "@dto/customer.dto";
import type { Paginated } from "@dto/paginated.dto";
import type { CustomerDocument } from "@models/customer.model";

const server = {
  getCustomers: defineAction({
    accept: "json",
    input: listCustomersParamsDto,
    handler: async (input) => {
      return await getCustomers(input)
    },
  }),

  createCustomer: defineAction({
    accept: "form",
    input: CustomerDto,
    handler: async (input) => {
      return await createCustomer(input);
    },
  }),

  updateCustomer: defineAction({
    accept: "form",
    input: CustomerDto.extend({ id: z.string() }),
    handler: async (input) => {
      const { id, ...data } = input;
      return await updateCustomer(id, data);
    },
  }),

  deleteCustomer: defineAction({
    accept: "form",
    input: z.object({
      id: z.string(),
    }),
    handler: async (input) => {
      return await deleteCustomer(input.id);
    },
  }),
};

export default server;

export type { Paginated, CustomerDocument, ListCustomersParams };
