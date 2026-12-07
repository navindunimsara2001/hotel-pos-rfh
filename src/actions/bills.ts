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
import type { BillDocument } from "@models/bill.model";
import { addPayment, createServiceBill, getBillById, getBills, voidBill } from "@services/bill.service";

const server = {
	getBills: defineAction({
		accept: "json",
		input: listBillsParamsDto,
		handler: async (input) => {
			return await getBills(input);
		},
	}),

	getBillById: defineAction({
		accept: "json",
		input: billIdParamDto,
		handler: async (input) => {
			return await getBillById(input.id);
		},
	}),

	createServiceBill: defineAction({
		accept: "json",
		input: createServiceBillDto,
		handler: async (input) => {
			return await createServiceBill(input);
		},
	}),

	addPayment: defineAction({
		accept: "json",
		input: addPaymentDto,
		handler: async (input) => {
			return await addPayment(input);
		},
	}),

	voidBill: defineAction({
		accept: "json",
		input: voidBillDto,
		handler: async (input) => {
			return await voidBill(input.billId);
		},
	}),
};

export default server;

export type { BillDocument, ListBillsParams, Paginated };
