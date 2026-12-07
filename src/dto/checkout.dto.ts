import { z } from "zod";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const checkoutStayDto = z.object({
  stayId: objectId,
  serviceChargePercent: z.coerce.number().min(0).max(100).default(0),
  taxPercent: z.coerce.number().min(0).max(100).default(0),
});
export type CheckoutStayRequest = z.infer<typeof checkoutStayDto>;
