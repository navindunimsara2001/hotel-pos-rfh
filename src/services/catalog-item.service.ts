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

export const getCatalogItems = async (
  rawParams: Partial<ListCatalogItemsParams> = {},
): Promise<Paginated<CatalogItemDocument>> => {
  const params = listCatalogItemsParamsDto.parse(rawParams)

  const page = params.page
  const limit = params.limit
  const skip = (page - 1) * limit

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

  const [rawItems, total] = await Promise.all([
    CatalogItem.find(filter).sort(sort).skip(skip).limit(limit),
    CatalogItem.countDocuments(filter),
  ])

  return {
    data: rawItems.map((v) =>
      v.toJSON({ flattenObjectIds: true, flattenMaps: true }),
    ),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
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
  // Generate the item code server-side using the Counter model.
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
  return doc.toJSON({ flattenObjectIds: true, flattenMaps: true })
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
  return doc?.toJSON({ flattenObjectIds: true, flattenMaps: true })
}

export const deleteCatalogItem = async (id: string): Promise<boolean> => {
  const result = await CatalogItem.deleteOne({ _id: id })
  return result.deletedCount === 1
}
