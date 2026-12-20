import { defineAction } from "astro:actions";
import {
	advancePaymentRequestDto,
	changeRoomChargeRequestDto,
	listStaysParamsDto,
	stayIdParamDto,
	stayRequestDto,
	updateStayRequestDto,
} from "@dto/stay.dto";
import { toJSON } from "@lib/util";
import { Stay } from "@models/stay.model";
import {
	addAdvancePayment,
	changeRoomCharge,
	createStay,
	getRoomChargeHistory,
	getStayById,
	getStays,
	updateStay,
} from "@services/stay.service";
import { StayStatus } from "@types";
import { z } from "astro/zod";

const server = {
	getStays: defineAction({
		accept: "json",
		input: listStaysParamsDto,
		handler: async (input) => {
			return await getStays(input);
		},
	}),

	getStayById: defineAction({
		accept: "json",
		input: stayIdParamDto,
		handler: async (input) => {
			return await getStayById(input.id);
		},
	}),

	createStay: defineAction({
		accept: "json",
		input: stayRequestDto,
		handler: async (input) => {
			return await createStay(input);
		},
	}),

	updateStay: defineAction({
		accept: "json",
		input: updateStayRequestDto.extend({ id: z.string() }),
		handler: async (input) => {
			const { id, ...data } = input;
			return await updateStay(id, data);
		},
	}),

	changeRoomCharge: defineAction({
		accept: "json",
		input: changeRoomChargeRequestDto.extend({ id: z.string() }),
		handler: async (input) => {
			const { id, ...data } = input;
			return await changeRoomCharge(id, data);
		},
	}),

	getRoomChargeHistory: defineAction({
		accept: "json",
		input: stayIdParamDto,
		handler: async (input) => {
			return await getRoomChargeHistory(input.id);
		},
	}),

	addAdvancePayment: defineAction({
		accept: "json",
		input: advancePaymentRequestDto.extend({ id: z.string() }),
		handler: async (input) => {
			const { id, ...data } = input;
			return await addAdvancePayment(id, data);
		},
	}),

	getCustomerActiveStay: defineAction({
		accept: "json",
		input: z.object({ customerId: z.string() }),
		handler: async (input) => {
			const stay = await Stay.findOne({ customerId: input.customerId, status: StayStatus.CHECKED_IN });
			return stay ? toJSON(stay) : null;
		},
	}),
};

export default server;
