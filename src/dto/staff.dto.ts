import { paginationParamsSchema } from "@dto/paginated.dto";
import { StaffSortBy } from "@types";
import { z } from "zod";

export const StaffDto = z.object({
	fullName: z.string().trim().min(1, "Full name is required"),
	email: z.string().trim().toLowerCase().pipe(z.email("Valid email is required")),
	password: z.string().min(8, "Password must be at least 8 characters"),
	active: z.boolean().default(true),
});

export type StaffRequest = z.infer<typeof StaffDto>;

export const listStaffParamsDto = paginationParamsSchema.extend({
	sortBy: z.enum(StaffSortBy).optional().default(StaffSortBy.FULL_NAME),
});

export type ListStaffParams = z.infer<typeof listStaffParamsDto>;
