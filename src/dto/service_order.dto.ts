import { z } from "zod";
import { BillingMode, Category, OrderItemStatus, OrderStatus } from "@models/enums";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const serviceOrderIdParamDto = z.object({ id: objectId });
export const orderItemParamDto = z.object({ id: objectId, itemId: objectId });

// One line of a request: only the catalog id and quantity are sent.
// Name, code, category and price are copied from the catalog on the server.
export const orderItemRequestDto = z.object({
  itemId: objectId,
  quantity: z.coerce.number().int().min(1).default(1),
  discountAmount: z.coerce.number().min(0).default(0),
  notes: z.string().trim().max(255).optional(),
});
export type OrderItemRequest = z.infer<typeof orderItemRequestDto>;

// ---- POST /orders
export const serviceOrderCreateRequestDto = z
  .object({
    category: z.nativeEnum(Category),
    billingMode: z.nativeEnum(BillingMode),
    customerId: objectId.optional(), // walk-ins only (a stay already knows its guest)
    stayId: objectId.optional(), // required for CHARGE_TO_ROOM
    scheduledStart: z.coerce.date().optional(),
    scheduledEnd: z.coerce.date().optional(),
    guestsCount: z.coerce.number().int().min(1).optional(),
    notes: z.string().trim().max(500).optional(),
    items: z.array(orderItemRequestDto).min(1, "An order needs at least one item"),
  })
  .superRefine((v, ctx) => {
    if (v.billingMode === BillingMode.CHARGE_TO_ROOM && !v.stayId) {
      ctx.addIssue({ code: "custom", path: ["stayId"], message: "stayId is required for CHARGE_TO_ROOM orders" });
    }
    if (v.billingMode === BillingMode.PAY_NOW && v.stayId) {
      ctx.addIssue({ code: "custom", path: ["stayId"], message: "PAY_NOW orders cannot be linked to a stay" });
    }
    if (v.category !== Category.DINING && !v.scheduledStart) {
      ctx.addIssue({ code: "custom", path: ["scheduledStart"], message: "scheduledStart is required for tours and massages" });
    }
    if (v.scheduledStart && v.scheduledEnd && v.scheduledEnd < v.scheduledStart) {
      ctx.addIssue({ code: "custom", path: ["scheduledEnd"], message: "scheduledEnd cannot be before scheduledStart" });
    }
  });
export type ServiceOrderCreateRequest = z.infer<typeof serviceOrderCreateRequestDto>;

// ---- POST /orders/:id/items
export const addOrderItemsRequestDto = z.object({
  items: z.array(orderItemRequestDto).min(1, "Send at least one item"),
});
export type AddOrderItemsRequest = z.infer<typeof addOrderItemsRequestDto>;

// ---- PATCH /orders/:id/items/:itemId   (cancelling has its own endpoint)
export const updateOrderItemRequestDto = z.object({
  quantity: z.coerce.number().int().min(1).optional(),
  discountAmount: z.coerce.number().min(0).optional(),
  notes: z.string().trim().max(255).optional(),
  status: z
    .nativeEnum(OrderItemStatus)
    .refine((s) => s !== OrderItemStatus.CANCELLED, "Use the cancel endpoint to cancel an item")
    .optional(),
});
export type UpdateOrderItemRequest = z.infer<typeof updateOrderItemRequestDto>;

// ---- PATCH /orders/:id/status   (cancelling has its own endpoint)
export const updateOrderStatusRequestDto = z.object({
  status: z
    .nativeEnum(OrderStatus)
    .refine((s) => s !== OrderStatus.CANCELLED, "Use the cancel endpoint to cancel an order"),
});
export type UpdateOrderStatusRequest = z.infer<typeof updateOrderStatusRequestDto>;

// ---- GET /orders   (?billed=true|false arrives as a string from the query string)
const booleanParam = z.union([z.boolean(), z.enum(["true", "false"]).transform((v) => v === "true")]);

export const listServiceOrdersParamsDto = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().default(""), // order number
  category: z.nativeEnum(Category).optional(),
  status: z.nativeEnum(OrderStatus).optional(),
  billingMode: z.nativeEnum(BillingMode).optional(),
  stayId: objectId.optional(),
  customerId: objectId.optional(),
  billed: booleanParam.optional(), // true = already on a bill, false = not billed yet
  createdFrom: z.coerce.date().optional(),
  createdTo: z.coerce.date().optional(),
  sortBy: z.enum(["createdAt", "orderNo", "status", "category"]).default("createdAt"), // "total" is a virtual, not stored
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});
export type ListServiceOrdersParams = z.infer<typeof listServiceOrdersParamsDto>;