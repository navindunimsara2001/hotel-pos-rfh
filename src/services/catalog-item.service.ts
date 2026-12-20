import { randomBytes } from "node:crypto";
import {
	type CatalogItemCreateRequest,
	type ListCatalogItemsParams,
	listCatalogItemsParamsDto,
} from "@dto/catalog-item.dto";
import type { Paginated } from "@dto/paginated.dto";
import { CatalogItem } from "@entities/catalog-item.entity";
import { nextNumber } from "@lib/counter";
import { getRepository } from "@lib/db";
import { paginate, paginateQueryBuilder } from "@lib/pagination";

export const getCatalogItems = async (
	rawParams: Partial<ListCatalogItemsParams> = {},
): Promise<Paginated<CatalogItem>> => {
	const params = listCatalogItemsParamsDto.parse(rawParams);

	const search = params.search?.trim();
	const catalogRepo = await getRepository(CatalogItem);

	if (search) {
		const qb = catalogRepo
			.createQueryBuilder("c")
			.where("c.code LIKE :search OR c.name LIKE :search OR c.description LIKE :search", { search: `%${search}%` });
		if (params.where.category) qb.andWhere("c.category = :category", { category: params.where.category });
		qb.orderBy(`c.${params.sortBy}`, params.sortOrder === "desc" ? "DESC" : "ASC");
		return await paginateQueryBuilder(qb, params);
	}

	const filter: Record<string, unknown> = {};
	if (params.where.category) filter.category = params.where.category;
	const sort = { [params.sortBy]: params.sortOrder === "desc" ? "DESC" : "ASC" };
	return await paginate(catalogRepo, params, filter, sort);
};

export const getCatalogItemById = async (id: string): Promise<CatalogItem | null> => {
	const catalogRepo = await getRepository(CatalogItem);
	return await catalogRepo.findOneBy({ id });
};

export const createCatalogItem = async (input: CatalogItemCreateRequest): Promise<CatalogItem> => {
	const code = await nextNumber(input.category.charAt(0), { withDate: false });
	const catalogRepo = await getRepository(CatalogItem);
	const doc = catalogRepo.create({
		...input,
		code,
		id: randomBytes(12).toString("hex"),
	});
	return await catalogRepo.save(doc);
};

export const updateCatalogItem = async (id: string, input: CatalogItemCreateRequest): Promise<CatalogItem | null> => {
	const catalogRepo = await getRepository(CatalogItem);
	const doc = await catalogRepo.findOneBy({ id });
	if (!doc) return null;

	catalogRepo.merge(doc, input);
	return await catalogRepo.save(doc);
};

export const deleteCatalogItem = async (id: string): Promise<boolean> => {
	const catalogRepo = await getRepository(CatalogItem);
	const result = await catalogRepo.delete({ id });
	return (result.affected ?? 0) === 1;
};
