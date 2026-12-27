import { defineAction } from "astro:actions";
import {
	addPaymentDto,
	billIdParamDto,
	createServiceBillDto,
	type ListBillsParams,
	listBillsParamsDto,
	voidBillDto,
} from "@dto/bill.dto";
import type { Paginated } from "@dto/paginated.dto";
import type { Bill } from "@entities/bill.entity";
import { addPayment, createServiceBill, getBillById, getBills, voidBill } from "@services/bill.service";
import { toPOJO } from "@utils/server";

const server = {
	getBills: defineAction({
		accept: "json",
		input: listBillsParamsDto,
		handler: async (input) => {
			return toPOJO(await getBills(input));
		},
	}),

	getBillById: defineAction({
		accept: "json",
		input: billIdParamDto,
		handler: async (input) => {
			return toPOJO(await getBillById(input.id));
		},
	}),

	createServiceBill: defineAction({
		accept: "json",
		input: createServiceBillDto,
		handler: async (input) => {
			return toPOJO(await createServiceBill(input));
		},
	}),

	addPayment: defineAction({
		accept: "json",
		input: addPaymentDto,
		handler: async (input) => {
			return toPOJO(await addPayment(input));
		},
	}),

	voidBill: defineAction({
		accept: "json",
		input: voidBillDto,
		handler: async (input) => {
			return toPOJO(await voidBill(input.billId));
		},
	}),
};

export default server;

export type { Bill, ListBillsParams, Paginated };
