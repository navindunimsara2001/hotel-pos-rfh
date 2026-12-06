import { CustomerType } from "@models";
import { z } from "zod";
import { paginationParamsSchema } from "@dto/paginated.dto";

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

export const listCustomersParamsDto = paginationParamsSchema.extend({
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
});

export type ListCustomersParams = z.infer<typeof listCustomersParamsDto>;
