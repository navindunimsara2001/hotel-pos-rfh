import { paginationParamsSchema } from "@dto/paginated.dto";
import { CustomerSortBy, CustomerType } from "@types";
import { z } from "zod";

export const CustomerDto = z.object({
	fullName: z.string().trim().min(1, "Full name is required"),
	phone: z.string().trim(),
	email: z.string().trim().toLowerCase(),
	nicPassport: z.string().trim(),
	nationality: z.string().trim(),
	address: z.string().trim(),
	customerType: z.enum(CustomerType),
});

export type CustomerRequest = z.infer<typeof CustomerDto>;

export const listCustomersParamsDto = paginationParamsSchema.extend({
	sortBy: z.enum(CustomerSortBy).optional().default(CustomerSortBy.FULL_NAME),
});

export type ListCustomersParams = z.infer<typeof listCustomersParamsDto>;
