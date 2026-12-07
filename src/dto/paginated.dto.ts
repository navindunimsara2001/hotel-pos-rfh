import { SortOrder } from "@types";
import { z } from "zod";

export interface Paginated<T> {
	data: T[];
	total: number;
	page: number;
	limit: number;
	totalPages: number;
}

export const paginationParamsSchema = z.object({
	page: z.coerce.number().int().positive().default(1),
	limit: z.coerce.number().int().positive().max(100).default(10),
	search: z.string().trim().default(""),
	sortBy: z.string().optional(),
	sortOrder: z.enum(SortOrder).optional().default(SortOrder.Asc),
});

export type PaginationParams = z.infer<typeof paginationParamsSchema>;
