import type { Paginated, PaginationParams } from "@dto/paginated.dto";
import type { SortOrder } from "@types";
import type { Document, Model, QueryFilter } from "mongoose";
import { toJSON } from "./util";

export async function paginate<T, D extends Document<T>>(
	model: Model<T>,
	params: PaginationParams,
	filter: QueryFilter<T>,
	sort: Record<string, SortOrder>,
): Promise<Paginated<T>> {
	const page = params.page ?? 1;
	const limit = params.limit ?? 10;
	const skip = (page - 1) * limit;

	const [rawItems, total] = await Promise.all([
		model.find(filter).sort(sort).skip(skip).limit(limit),
		model.countDocuments(filter),
	]);

	return {
		data: toJSON<T>(rawItems as D[]),
		total,
		page,
		limit,
		totalPages: Math.ceil(total / limit),
	};
}
