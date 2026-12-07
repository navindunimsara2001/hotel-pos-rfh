import { CustomerType } from "@models/enums";
import { z } from "zod";
import { paginationParamsSchema } from "@dto/paginated.dto";

export const CustomerDto = z.object({
  fullName: z.string().trim().min(1, "Full name is required"),
  phone: z.string().trim(),
  email: z.string().trim().toLowerCase(),
  nicPassport: z.string().trim(),
  nationality: z.string().trim(),
  address: z.string().trim(),
  customerType: z.enum([CustomerType.WALK_IN, CustomerType.RESIDENT]),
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
