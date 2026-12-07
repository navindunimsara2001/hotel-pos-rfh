import { paginationParamsSchema } from "@dto/paginated.dto";
import { BillSortBy, BillStatus, BillType, PaymentMethod, PaymentType } from "@types";
import { z } from "zod";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const createServiceBillDto = z.object({
	orderId: objectId,
});
export type CreateServiceBillRequest = z.infer<typeof createServiceBillDto>;

export const checkoutBillDto = z.object({
	serviceChargePercent: z.coerce.number().min(0).max(100).default(0),
	taxPercent: z.coerce.number().min(0).max(100).default(0),
});
export type CheckoutBillRequest = z.infer<typeof checkoutBillDto>;

export const createStayBillDto = checkoutBillDto.extend({
	stayId: objectId,
	discountAmount: z.coerce.number().min(0).default(0),
});
export type CreateStayBillRequest = z.infer<typeof createStayBillDto>;

export const addPaymentDto = z.object({
	billId: objectId,
	paymentType: z.enum(PaymentType).default(PaymentType.BILL_PAYMENT),
	method: z.enum(PaymentMethod),
	amount: z.coerce.number().positive("Amount must be greater than zero"),
	referenceNo: z.string().trim().max(60).optional(),
	paidAt: z.coerce.date().optional(),
});
export type AddPaymentRequest = z.infer<typeof addPaymentDto>;

export const voidBillDto = z.object({
	billId: objectId,
});
export type VoidBillRequest = z.infer<typeof voidBillDto>;

export const billIdParamDto = z.object({ id: objectId });
export type BillIdParam = z.infer<typeof billIdParamDto>;

export const listBillsParamsDto = paginationParamsSchema.extend({
	where: z
		.object({
			billType: z.enum(BillType).optional(),
			status: z.enum(BillStatus).optional(),
			customerId: objectId.optional(),
			stayId: objectId.optional(),
		})
		.optional()
		.default({}),
	sortBy: z.enum(BillSortBy).optional().default(BillSortBy.ISSUED_AT),
});
export type ListBillsParams = z.infer<typeof listBillsParamsDto>;
