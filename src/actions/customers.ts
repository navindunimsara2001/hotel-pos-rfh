import { defineAction } from "astro:actions";
import { z } from "astro/zod";
import { createCustomer, updateCustomer, deleteCustomer } from "@services/customer.service";
import { CustomerDto } from "@dto/customer.dto";

 const server = {
  createCustomer: defineAction({
    accept: "form",
    input: CustomerDto,
    handler: async (input) => {
      return await createCustomer(input);
    },
  }),

  updateCustomer: defineAction({
    accept: "form",
    input: CustomerDto.extend({id: z.string()}),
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
