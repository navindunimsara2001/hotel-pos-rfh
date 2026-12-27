import { defineAction } from "astro:actions";
import { z } from "astro:schema";
import type { CheckoutStayRequest } from "@dto/checkout.dto";
import { checkoutStayDto } from "@dto/checkout.dto";
import { checkoutStay } from "@services/checkout.service";
import { getStayCheckoutSummary } from "@services/service-order.service";
import { toPOJO } from "@utils/server";

const server = {
	checkoutStay: defineAction({
		accept: "json",
		input: checkoutStayDto,
		handler: async (input) => {
			return toPOJO(
				await checkoutStay(input.stayId, {
					paymentMethod: input.paymentMethod,
					paymentType: input.paymentType,
					roomDiscountType: input.roomDiscountType,
					roomDiscountValue: input.roomDiscountValue,
				}),
			);
		},
	}),
	getStayCheckoutSummary: defineAction({
		accept: "json",
		input: z.object({ id: z.string() }),
		handler: async (input) => {
			return toPOJO(await getStayCheckoutSummary(input.id));
		},
	}),
};

export default server;

export type { CheckoutStayRequest };
