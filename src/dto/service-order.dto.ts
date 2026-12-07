import { z } from "zod";
import { Category, OrderStatus, BillingMode } from "@models/enums";
import { paginationParamsSchema } from "@dto/paginated.dto";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const serviceOrderItemInputSchema = z.object({
  itemId: objectId,
  quantity: z.coerce.number().int().min(1, "Quantity must be at least 1"),
  discountAmount: z.coerce.number().min(0).default(0),
  notes: z.string().trim().optional(),
});
export type ServiceOrderItemInput = z.infer<typeof serviceOrderItemInputSchema>;

export const createServiceOrderDto = z
  .object({
    category: z.nativeEnum(Category),
    customerId: objectId.optional(),
    stayId: objectId.optional(),
    billingMode: z.nativeEnum(BillingMode),
    scheduledStart: z.coerce.date().optional(),
    scheduledEnd: z.coerce.date().optional(),
    guestsCount: z.coerce.number().int().min(1).optional(),
    notes: z.string().trim().max(500).optional(),
    items: z
      .array(serviceOrderItemInputSchema)
      .min(1, "An order needs at least one item"),
  })
  .refine(
    (data) => data.billingMode !== BillingMode.CHARGE_TO_ROOM || !!data.stayId,
    {
      message: "stayId is required when billingMode is CHARGE_TO_ROOM",
      path: ["stayId"],
    }
  );
export type CreateServiceOrderRequest = z.infer<typeof createServiceOrderDto>;

export const updateServiceOrderDto = z.object({
  status: z.nativeEnum(OrderStatus).optional(),
  scheduledStart: z.coerce.date().optional(),
  scheduledEnd: z.coerce.date().optional(),
  guestsCount: z.coerce.number().int().min(1).optional(),
  notes: z.string().trim().max(500).optional(),
});
export type UpdateServiceOrderRequest = z.infer<typeof updateServiceOrderDto>;

export const serviceOrderIdParamDto = z.object({ id: objectId });
export type ServiceOrderIdParam = z.infer<typeof serviceOrderIdParamDto>;

export const cancelOrderItemDto = z.object({
  orderId: objectId,
  itemId: objectId,
});
export type CancelOrderItemRequest = z.infer<typeof cancelOrderItemDto>;

export const listServiceOrdersParamsDto = paginationParamsSchema.extend({
  category: z.nativeEnum(Category).optional(),
  status: z.nativeEnum(OrderStatus).optional(),
  billingMode: z.nativeEnum(BillingMode).optional(),
  customerId: objectId.optional(),
  stayId: objectId.optional(),
  sortBy: z
    .enum([
      "orderNo",
      "category",
      "status",
      "billingMode",
      "createdAt",
      "updatedAt",
    ])
    .optional()
    .default("createdAt"),
});
export type ListServiceOrdersParams = z.infer<typeof listServiceOrdersParamsDto>;
