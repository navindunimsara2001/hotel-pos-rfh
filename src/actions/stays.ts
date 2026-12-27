import { defineAction } from "astro:actions";
import {
	advancePaymentRequestDto,
	changeRoomChargeRequestDto,
	listStaysParamsDto,
	stayIdParamDto,
	stayRequestDto,
	type UpdateStayCustomerRequest,
	updateStayCustomerDto,
	updateStayRequestDto,
} from "@dto/stay.dto";
import {
	addAdvancePayment,
	changeRoomCharge,
	createStay,
	getCustomerActiveStay,
	getRoomChargeHistory,
	getStayById,
	getStays,
	updateStay,
	updateStayCustomer,
} from "@services/stay.service";
import { getStayLedger } from "@services/stay-ledger.service";
import { toPOJO } from "@utils/server";
import { z } from "astro/zod";

const server = {
	getStays: defineAction({
		accept: "json",
		input: listStaysParamsDto,
		handler: async (input) => {
			return toPOJO(await getStays(input));
		},
	}),

	getStayById: defineAction({
		accept: "json",
		input: stayIdParamDto,
		handler: async (input) => {
			return toPOJO(await getStayById(input.id));
		},
	}),

	getCustomerActiveStay: defineAction({
		accept: "json",
		input: z.object({ customerId: z.string() }),
		handler: async (input) => {
			return toPOJO(await getCustomerActiveStay(input.customerId));
		},
	}),

	createStay: defineAction({
		accept: "json",
		input: stayRequestDto,
		handler: async (input) => {
			return toPOJO(await createStay(input));
		},
	}),

	updateStay: defineAction({
		accept: "json",
		input: updateStayRequestDto.extend({ id: z.string() }),
		handler: async (input) => {
			const { id, ...data } = input;
			return toPOJO(await updateStay(id, data));
		},
	}),

	changeRoomCharge: defineAction({
		accept: "json",
		input: changeRoomChargeRequestDto.extend({ id: z.string() }),
		handler: async (input) => {
			const { id, ...data } = input;
			return toPOJO(await changeRoomCharge(id, data));
		},
	}),

	getRoomChargeHistory: defineAction({
		accept: "json",
		input: stayIdParamDto,
		handler: async (input) => {
			return toPOJO(await getRoomChargeHistory(input.id));
		},
	}),

	addAdvancePayment: defineAction({
		accept: "json",
		input: advancePaymentRequestDto.extend({ id: z.string() }),
		handler: async (input) => {
			const { id, ...data } = input;
			return toPOJO(await addAdvancePayment(id, data));
		},
	}),

	getStayLedger: defineAction({
		accept: "json",
		input: stayIdParamDto,
		handler: async (input) => {
			return toPOJO(await getStayLedger(input.id));
		},
	}),

	updateStayCustomer: defineAction({
		accept: "json",
		input: updateStayCustomerDto,
		handler: async (input) => {
			return toPOJO(await updateStayCustomer(input.stayId, input));
		},
	}),
};

export default server;

export type { UpdateStayCustomerRequest };
