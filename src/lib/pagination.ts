import type { Paginated, PaginationParams } from "@dto/paginated.dto";
import type { FindOptionsOrder, FindOptionsWhere, ObjectLiteral, Repository } from "typeorm";

export async function paginate<T extends ObjectLiteral>(
	repository: Repository<T>,
	params: PaginationParams,
	filter: FindOptionsWhere<T>,
	sort: FindOptionsOrder<T>,
): Promise<Paginated<T>> {
	const page = params.page ?? 1;
	const limit = params.limit ?? 10;
	const skip = (page - 1) * limit;

	const [rawItems, total] = await Promise.all([
		repository.find({ where: filter, order: sort, skip, take: limit }),
		repository.count({ where: filter }),
	]);

	return {
		data: rawItems,
		total,
		page,
		limit,
		totalPages: Math.ceil(total / limit),
	};
}

export async function paginateQueryBuilder<T extends ObjectLiteral>(
	qb: Parameters<Repository<T>["createQueryBuilder"]>[0] extends never
		? never
		: ReturnType<Repository<T>["createQueryBuilder"]>,
	params: PaginationParams,
): Promise<Paginated<T>> {
	const page = params.page ?? 1;
	const limit = params.limit ?? 10;
	const skip = (page - 1) * limit;

	qb.skip(skip).take(limit);

	const [rawItems, total] = await qb.getManyAndCount();

	return {
		data: rawItems,
		total,
		page,
		limit,
		totalPages: Math.ceil(total / limit),
	};
}
