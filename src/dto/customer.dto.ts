import { CustomerType } from "@models";
import { z } from "zod";

export const CustomerDto = z.object({
  fullName: z.string().trim().min(1, "Full name is required"),
  phone: z.string().trim().optional().default(""),
  email: z.string().trim().toLowerCase().optional().default(""),
  nicPassport: z.string().trim().optional().default(""),
  nationality: z.string().trim().optional().default(""),
  address: z.string().trim().optional().default(""),
  customerType: z.enum([CustomerType.WALK_IN, CustomerType.RESIDENT]).default(CustomerType.WALK_IN),
});

export type CustomerRequest = z.infer<typeof CustomerDto>;

export const listCustomersParamsDto = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10).catch(100),
  search: z.string().trim().optional(),
  sortBy: z
    .enum([
      "fullName",
      "phone",
      "email",
      "customerType",
      "createdAt",
      "updatedAt",
    ])
    .optional()
    .default("fullName"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("asc"),
});

export type ListCustomersParams = z.infer<typeof listCustomersParamsDto>;
