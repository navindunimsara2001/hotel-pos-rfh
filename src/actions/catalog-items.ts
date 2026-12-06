import { defineAction } from "astro:actions"
import { z } from "astro/zod"
import {
  getCatalogItems,
  createCatalogItem,
  updateCatalogItem,
  deleteCatalogItem,
} from "@services/catalog-item.service"
import {
  CatalogItemCreateDto,
  listCatalogItemsParamsDto,
  type ListCatalogItemsParams,
} from "@dto/catalog-item.dto"
import type { Paginated } from "@dto/paginated.dto"
import type { CatalogItemDocument } from "@models/catalog_item.model"

const server = {
  getCatalogItems: defineAction({
    accept: "json",
    input: listCatalogItemsParamsDto,
    handler: async (input) => {
      return await getCatalogItems(input)
    },
  }),

  createCatalogItem: defineAction({
    accept: "json",
    input: CatalogItemCreateDto,
    handler: async (input) => {
      return await createCatalogItem(input)
    },
  }),

  updateCatalogItem: defineAction({
    accept: "json",
    input: z.object({ id: z.string() }).and(CatalogItemCreateDto),
    handler: async (input) => {
      const { id, ...data } = input
      return await updateCatalogItem(
        id,
        data as z.infer<typeof CatalogItemCreateDto>,
      )
    },
  }),

  deleteCatalogItem: defineAction({
    accept: "json",
    input: z.object({
      id: z.string(),
    }),
    handler: async (input) => {
      return await deleteCatalogItem(input.id)
    },
  }),
}

export default server

export type {
  Paginated,
  CatalogItemDocument,
  ListCatalogItemsParams,
}
