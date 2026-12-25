import { defineAction } from "astro:actions";
import type { CheckoutStayRequest } from "@dto/checkout.dto";
import { checkoutStayDto } from "@dto/checkout.dto";
import { toPOJO } from "@lib/util";
import { checkoutStay } from "@services/checkout.service";
import { getStayCheckoutSummary } from "@services/service-order.service";
import { z } from "astro:schema";

const server = {
	checkoutStay: defineAction({
		accept: "json",
		input: checkoutStayDto,
		handler: async (input) => {
			return toPOJO(
				await checkoutStay(input.stayId, {
					serviceChargePercent: input.serviceChargePercent,
					taxPercent: input.taxPercent,
				}),
			);
		},
	}),
	getStayCheckoutSummary: defineAction({
		accept: "json",
		input: z.object({id: z.string()}),
		handler: async (input) => {
			return toPOJO(await getStayCheckoutSummary(input.id));
		},
	}),
};

export default server;

export type { CheckoutStayRequest };
