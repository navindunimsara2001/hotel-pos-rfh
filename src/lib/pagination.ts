import type { Paginated, PaginationParams } from "@dto/paginated.dto"
import type { Model } from "mongoose"
import type { QueryFilter } from "mongoose"

export async function paginate<T>(
  model: Model<T>,
  params: PaginationParams,
  filter: QueryFilter<T>,
  sort: Record<string, 1 | -1>,
): Promise<Paginated<T>> {
  const page = params.page ?? 1
  const limit = params.limit ?? 10
  const skip = (page - 1) * limit

  const [rawItems, total] = await Promise.all([
    model.find(filter).sort(sort).skip(skip).limit(limit),
    model.countDocuments(filter),
  ])

  return {
    data: rawItems,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  }
}
