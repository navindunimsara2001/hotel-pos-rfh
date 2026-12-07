import { defineAction } from "astro:actions";
import { checkoutStay } from "@services/checkout.service";
import { checkoutStayDto } from "@dto/checkout.dto";
import type { CheckoutStayRequest } from "@dto/checkout.dto";

const server = {
  checkoutStay: defineAction({
    accept: "json",
    input: checkoutStayDto,
    handler: async (input) => {
      return await checkoutStay(input.stayId, {
        serviceChargePercent: input.serviceChargePercent,
        taxPercent: input.taxPercent,
      });
    },
  }),
};

export default server;

export type { CheckoutStayRequest };
