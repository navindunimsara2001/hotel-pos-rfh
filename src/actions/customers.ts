import { defineAction } from "astro:actions";
import { z } from "astro/zod";
import { createCustomer, updateCustomer, deleteCustomer } from "@services/customer.service";

const customerSchema = z.object({
  fullName: z.string().min(1, "Full name is required"),
  phone: z.string().optional().default(""),
  email: z.string().email().optional().default(""),
  nicPassport: z.string().optional().default(""),
  nationality: z.string().optional().default(""),
  address: z.string().optional().default(""),
  customerType: z.enum(["WALK_IN", "RESIDENT"]).default("WALK_IN"),
});

 const server = {
  createCustomer: defineAction({
    accept: "form",
    input: customerSchema,
    handler: async (input) => {
      return await createCustomer(input);
    },
  }),

  updateCustomer: defineAction({
    accept: "form",
    input: z.object({
      id: z.string(),
      fullName: z.string().min(1, "Full name is required").optional(),
      phone: z.string().optional().default(""),
      email: z.string().email().optional().default(""),
      nicPassport: z.string().optional().default(""),
      nationality: z.string().optional().default(""),
      address: z.string().optional().default(""),
      customerType: z.enum(["WALK_IN", "RESIDENT"]).optional(),
    }),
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
