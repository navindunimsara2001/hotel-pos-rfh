import { z } from "zod";
import { PaymentMethod, PaymentType } from "@types";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const checkoutStayDto = z.object({
	stayId: objectId,
	paymentMethod: z.nativeEnum(PaymentMethod).default(PaymentMethod.CASH),
	paymentType: z.nativeEnum(PaymentType).default(PaymentType.BILL_PAYMENT),
});
export type CheckoutStayRequest = z.infer<typeof checkoutStayDto>;
