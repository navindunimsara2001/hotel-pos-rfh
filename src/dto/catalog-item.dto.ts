import { z } from "zod"
import { Category, DishType } from "@models/enums"

export const baseCatalogItemInputSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  description: z.string().trim().optional().default(""),
  price: z.coerce.number().positive("Price must be greater than zero"),
  active: z.boolean().default(true),
})

export const baseCatalogItemSchema = baseCatalogItemInputSchema.extend({
  code: z.string().trim().uppercase(),
})

export const dishInputSchema = baseCatalogItemInputSchema.extend({
  category: z.literal(Category.DINING),
  dishType: z.nativeEnum(DishType),
  isVegetarian: z.boolean().default(false),
  spiceLevel: z.coerce.number().min(0).max(5).optional().default(0),
  prepTimeMinutes: z.coerce.number().min(0).optional().default(0),
})

export const tourInputSchema = baseCatalogItemInputSchema.extend({
  category: z.literal(Category.TOUR),
  durationHours: z.coerce.number().positive("Duration must be greater than zero"),
  maxParticipants: z.coerce.number().int().positive().optional(),
  pickupIncluded: z.boolean().default(false),
  meetingPoint: z.string().trim().optional().default(""),
})

export const massageInputSchema = baseCatalogItemInputSchema.extend({
  category: z.literal(Category.MASSAGE),
  durationMinutes: z.coerce.number().positive("Duration must be greater than zero"),
  therapyType: z.string().trim().optional().default(""),
})

export const CatalogItemCreateDto = z.discriminatedUnion("category", [
  dishInputSchema,
  tourInputSchema,
  massageInputSchema,
])

export const dishSchema = baseCatalogItemSchema.extend({
  category: z.literal(Category.DINING),
  dishType: z.nativeEnum(DishType),
  isVegetarian: z.boolean().default(false),
  spiceLevel: z.coerce.number().min(0).max(5).optional().default(0),
  prepTimeMinutes: z.coerce.number().min(0).optional().default(0),
})

export const tourSchema = baseCatalogItemSchema.extend({
  category: z.literal(Category.TOUR),
  durationHours: z.coerce.number().positive("Duration must be greater than zero"),
  maxParticipants: z.coerce.number().int().positive().optional(),
  pickupIncluded: z.boolean().default(false),
  meetingPoint: z.string().trim().optional().default(""),
})

export const massageSchema = baseCatalogItemSchema.extend({
  category: z.literal(Category.MASSAGE),
  durationMinutes: z.coerce.number().positive("Duration must be greater than zero"),
  therapyType: z.string().trim().optional().default(""),
})

export const CatalogItemDto = z.discriminatedUnion("category", [
  dishSchema,
  tourSchema,
  massageSchema,
])

export type CatalogItemRequest = z.infer<typeof CatalogItemDto>
export type CatalogItemCreateRequest = z.infer<typeof CatalogItemCreateDto>
export type DishRequest = z.infer<typeof dishSchema>
export type TourRequest = z.infer<typeof tourSchema>
export type MassageRequest = z.infer<typeof massageSchema>
export type DishCreateRequest = z.infer<typeof dishInputSchema>
export type TourCreateRequest = z.infer<typeof tourInputSchema>
export type MassageCreateRequest = z.infer<typeof massageInputSchema>

export const listCatalogItemsParamsDto = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10).catch(100),
  search: z.string().trim().optional(),
  category: z.nativeEnum(Category).optional(),
  sortBy: z
    .enum(["code", "name", "category", "price", "active", "createdAt", "updatedAt"])
    .optional()
    .default("code"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("asc"),
})

export type ListCatalogItemsParams = z.infer<typeof listCatalogItemsParamsDto>
