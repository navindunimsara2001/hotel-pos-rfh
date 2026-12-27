import { DiscountType, PaymentMethod, PaymentType } from "@types";
import { z } from "zod";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const checkoutStayDto = z
	.object({
		stayId: objectId,
		paymentMethod: z.nativeEnum(PaymentMethod).default(PaymentMethod.CASH),
		paymentType: z.nativeEnum(PaymentType).default(PaymentType.BILL_PAYMENT),
		roomDiscountType: z.enum(DiscountType).default(DiscountType.AMOUNT),
		roomDiscountValue: z.coerce.number().min(0).default(0),
	})
	.superRefine((v, ctx) => {
		if (v.roomDiscountType === DiscountType.PERCENT && v.roomDiscountValue > 100) {
			ctx.addIssue({
				code: "custom",
				path: ["roomDiscountValue"],
				message: "Room discount percentage cannot exceed 100%",
			});
		}
	});
export type CheckoutStayRequest = z.infer<typeof checkoutStayDto>;
