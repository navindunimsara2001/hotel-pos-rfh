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
import { paginate } from "@lib/pagination";
import type { FindOptionsOrder, FindOptionsWhere } from "typeorm";
import { Like } from "typeorm";

export const getCatalogItems = async (
	rawParams: Partial<ListCatalogItemsParams> = {},
): Promise<Paginated<CatalogItem>> => {
	const params = listCatalogItemsParamsDto.parse(rawParams);

	const search = params.search?.trim();
	const catalogRepo = await getRepository(CatalogItem);
	const sort: FindOptionsOrder<CatalogItem> = { [params.sortBy]: params.sortOrder === "desc" ? "DESC" : "ASC" };

	if (search) {
		const baseFilter: FindOptionsWhere<CatalogItem> = {};
		if (params.where.category) baseFilter.category = params.where.category;

		const filter: FindOptionsWhere<CatalogItem>[] = [
			{ ...baseFilter, code: Like(`%${search}%`) },
			{ ...baseFilter, name: Like(`%${search}%`) },
			{ ...baseFilter, description: Like(`%${search}%`) },
		];
		return await paginate(catalogRepo, params, filter as FindOptionsWhere<CatalogItem>, sort);
	}

	const filter: FindOptionsWhere<CatalogItem> = {};
	if (params.where.category) filter.category = params.where.category;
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
