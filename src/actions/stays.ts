import { defineAction } from "astro:actions";

import {
    getStays,
    getStayById,
    createStay,
    updateStay,
    changeRoomCharge,
    getRoomChargeHistory,
    addAdvancePayment,
} from "@services/stay.service";

import {
    stayIdParamDto,
    stayRequestDto,
    changeRoomChargeRequestDto,
    advancePaymentRequestDto,
    listStaysParamsDto,
    updateStayRequestDto,
} from "@dto/stay.dto";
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
};

export default server;
