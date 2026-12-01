import { z } from "zod";

export const customerDto = z.object({
  fullName: z.string().trim().min(1, "Full name is required"),
  phone: z.string().trim().optional().default(""),
  email: z.string().trim().toLowerCase().optional().default(""),
  nicPassport: z.string().trim().optional().default(""),
  nationality: z.string().trim().optional().default(""),
  address: z.string().trim().optional().default(""),
  customerType: z.enum(["WALK_IN", "RESIDENT"]).default("WALK_IN"),
});

export type CustomerRequest = z.infer<typeof customerDto>;

export const listCustomersParamsDto = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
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
