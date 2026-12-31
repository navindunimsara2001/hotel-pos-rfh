import { paginationParamsSchema } from "@dto/paginated.dto";
import {
	BillingMode,
	Category,
	DiscountType,
	OrderItemStatus,
	OrderStatus,
	PaymentMethod,
	ServiceOrderSortBy,
} from "@types";
import { z } from "zod";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const serviceOrderIdParamDto = z.object({ id: objectId });
export const orderItemParamDto = z.object({ id: objectId, itemId: objectId });

// One line of a request: only the catalog id and quantity are sent.
// Name, code, category and price are copied from the catalog on the server.
export const orderItemRequestDto = z
	.object({
		itemId: objectId,
		quantity: z.coerce.number().int().min(1).default(1),
		discountType: z.enum(DiscountType).optional(),
		discountValue: z.coerce.number().min(0).optional(),
		discountAmount: z.coerce.number().min(0).optional(),
		notes: z.string().trim().max(255).optional(),
	})
	.superRefine((v, ctx) => {
		if (v.discountType === DiscountType.PERCENT && (v.discountValue ?? 0) > 100) {
			ctx.addIssue({ code: "custom", path: ["discountValue"], message: "Discount percentage cannot exceed 100%" });
		}
	});
export type OrderItemRequest = z.infer<typeof orderItemRequestDto>;

// Payment details collected at checkout for walk-in and customer buy orders.
const payNowPaymentInfo = z.object({
	paymentMethod: z.nativeEnum(PaymentMethod).default(PaymentMethod.CASH),
	paymentRef: z.string().trim().max(100).optional(),
});

// ---- POST /orders
export const billModeDto = z.discriminatedUnion("type", [
	z.object({ type: z.literal("walk_in") }).merge(payNowPaymentInfo),
	z.object({ type: z.literal("customer_buy"), customerId: objectId }).merge(payNowPaymentInfo),
	z.object({ type: z.literal("room_charge"), stayId: objectId }),
]);
export type BillMode = z.infer<typeof billModeDto>;

// ---- POST /orders/dining  (dining orders: no scheduling info)
export const diningOrderCreateRequestDto = z
	.object({
		category: z.literal(Category.DINING),
		billMode: billModeDto,
		serviceChargePercentage: z.coerce.number().min(0).max(100).optional(),
		notes: z.string().trim().max(500).optional(),
		items: z.array(orderItemRequestDto).min(1, "An order needs at least one item"),
	})
	.strict(); // scheduling info is not accepted for dining orders
export type DiningOrderCreateRequest = z.infer<typeof diningOrderCreateRequestDto>;

// ---- POST /orders/service  (tours, massages, etc.: scheduling required, no service charge)
export const serviceOrderCreateRequestDto = z
	.object({
		category: z.nativeEnum(Category),
		billMode: billModeDto,
		serviceChargePercentage: z.coerce.number().min(0).max(100).optional(),
		scheduledStart: z.coerce.date().optional(),
		scheduledEnd: z.coerce.date().optional(),
		guestsCount: z.coerce.number().int().min(1).optional(),
		notes: z.string().trim().max(500).optional(),
		items: z.array(orderItemRequestDto).min(1, "An order needs at least one item"),
	})
	.superRefine((v, ctx) => {
		if (v.category === Category.DINING) {
			ctx.addIssue({
				code: "custom",
				path: ["category"],
				message: "Service orders must be a tour or massage",
			});
		}
		if (!v.scheduledStart) {
			ctx.addIssue({
				code: "custom",
				path: ["scheduledStart"],
				message: "scheduledStart is required for tours and massages",
			});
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
export const updateOrderItemRequestDto = z
	.object({
		quantity: z.coerce.number().int().min(1).optional(),
		discountType: z.enum(DiscountType).optional(),
		discountValue: z.coerce.number().min(0).optional(),
		discountAmount: z.coerce.number().min(0).optional(),
		notes: z.string().trim().max(255).optional(),
		status: z
			.nativeEnum(OrderItemStatus)
			.refine((s) => s !== OrderItemStatus.CANCELLED, "Use the cancel endpoint to cancel an item")
			.optional(),
	})
	.superRefine((v, ctx) => {
		if (v.discountType === DiscountType.PERCENT && (v.discountValue ?? 0) > 100) {
			ctx.addIssue({ code: "custom", path: ["discountValue"], message: "Discount percentage cannot exceed 100%" });
		}
	});
export type UpdateOrderItemRequest = z.infer<typeof updateOrderItemRequestDto>;

// ---- PATCH /orders/:id/status   (cancelling has its own endpoint)
export const updateOrderStatusRequestDto = z.object({
	status: z
		.nativeEnum(OrderStatus)
		.refine((s) => s !== OrderStatus.CANCELLED, "Use the cancel endpoint to cancel an order"),
});
export type UpdateOrderStatusRequest = z.infer<typeof updateOrderStatusRequestDto>;

// ---- GET /orders/search-customers  (combined customer + stay search for POS)
export const searchCustomersParamsDto = z.object({
	search: z.string().trim().default(""),
	limit: z.coerce.number().int().positive().max(50).default(20),
	mode: z.enum(["checkout", "checkin"]).default("checkin"),
});
export type SearchCustomersParams = z.infer<typeof searchCustomersParamsDto>;

export interface SearchCustomerResult {
	type: "customer" | "stay";
	stayId: string | null;
	customerId: string;
	roomNumber: string;
	guestName: string;
	phone: string;
}

// ---- GET /orders   (?billed=true|false arrives as a string from the query string)
const booleanParam = z.union([z.boolean(), z.enum(["true", "false"]).transform((v) => v === "true")]);

export const listServiceOrdersParamsDto = paginationParamsSchema.extend({
	where: z
		.object({
			category: z.nativeEnum(Category).optional(),
			status: z.nativeEnum(OrderStatus).optional(),
			billingMode: z.nativeEnum(BillingMode).optional(),
			stayId: objectId.optional(),
			customerId: objectId.optional(),
			billed: booleanParam.optional(), // true = already on a bill, false = not billed yet
			createdFrom: z.coerce.date().optional(),
			createdTo: z.coerce.date().optional(),
		})
		.optional()
		.default({}),
	sortBy: z.enum(ServiceOrderSortBy).optional().default(ServiceOrderSortBy.ORDER_NO),
});
export type ListServiceOrdersParams = z.infer<typeof listServiceOrdersParamsDto>;
