import { defineAction } from "astro:actions";
import type { CheckoutStayRequest } from "@dto/checkout.dto";
import { checkoutStayDto } from "@dto/checkout.dto";
import { toPOJO } from "@lib/util";
import { checkoutStay } from "@services/checkout.service";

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
};

export default server;

export type { CheckoutStayRequest };
