import {
  CatalogItem,
  Dish,
  Tour,
  Massage,
  type CatalogItemDocument,
  type DishDocument,
  type MassageDocument,
  type TourDocument,
} from "@models/catalog_item.model"
import { Category } from "@models/enums"
import { nextNumber } from "@models/counter.model"
import type { QueryFilter } from "mongoose"
import {
  type CatalogItemCreateRequest,
  listCatalogItemsParamsDto,
  type ListCatalogItemsParams,
} from "@dto/catalog-item.dto"
import type { Paginated } from "@dto/paginated.dto"
import { paginate } from "@lib/pagination"
import { toJSON } from "@lib/util"

export const getCatalogItems = async (
  rawParams: Partial<ListCatalogItemsParams> = {},
): Promise<Paginated<CatalogItemDocument>> => {
  const params = listCatalogItemsParamsDto.parse(rawParams)

  const search = params.search?.trim()
  const filter: QueryFilter<CatalogItemDocument> = {}
  if (search) {
    const regex = { $regex: new RegExp(search, "i") }
    filter.$or = [{ code: regex }, { name: regex }, { description: regex }]
  }
  if (params.category) {
    filter.category = params.category
  }

  const sortOrder = params.sortOrder === "desc" ? -1 : 1
  const sort: Record<string, 1 | -1> = { [params.sortBy]: sortOrder }

  const paginated = await paginate(CatalogItem, params, filter, sort)

  return {
    ...paginated,
    data: toJSON(paginated.data)
  }
}

export const getCatalogItemById = async (
  id: string,
): Promise<CatalogItemDocument | null> => {
  const docs = await CatalogItem.find({ _id: id }).limit(1).lean()
  return docs[0]
}

export const createCatalogItem = async (
  input: CatalogItemCreateRequest,
): Promise<CatalogItemDocument> => {
  const code = await nextNumber(input.category.charAt(0), {withDate: false})
  const payload = { ...input, code }

  let doc: CatalogItemDocument
  switch (input.category) {
    case Category.DINING:
      doc = await Dish.create(payload as Partial<DishDocument>)
      break
    case Category.TOUR:
      doc = await Tour.create(payload as Partial<TourDocument>)
      break
    case Category.MASSAGE:
      doc = await Massage.create(payload as Partial<MassageDocument>)
      break
    default:
      throw new Error(
        `Unknown catalog item category: ${(input as { category: string }).category}`,
      )
  }
  return toJSON(doc)
}

export const updateCatalogItem = async (
  id: string,
  input: CatalogItemCreateRequest,
): Promise<CatalogItemDocument | null | undefined> => {
  let doc: CatalogItemDocument | null
  switch (input.category) {
    case Category.DINING:
      doc = await Dish.findByIdAndUpdate(
        id,
        input as Partial<DishDocument>,
        { returnDocument: "after" },
      )
      break
    case Category.TOUR:
      doc = await Tour.findByIdAndUpdate(
        id,
        input as Partial<TourDocument>,
        { returnDocument: "after" },
      )
      break
    case Category.MASSAGE:
      doc = await Massage.findByIdAndUpdate(
        id,
        input as Partial<MassageDocument>,
        { returnDocument: "after" },
      )
      break
    default:
      throw new Error(
        `Unknown catalog item category: ${(input as { category: string }).category}`,
      )
  }
  return toJSON(doc)
}

export const deleteCatalogItem = async (id: string): Promise<boolean> => {
  const result = await CatalogItem.deleteOne({ _id: id })
  return result.deletedCount === 1
}
