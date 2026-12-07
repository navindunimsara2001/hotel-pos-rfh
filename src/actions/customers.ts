import { defineAction } from "astro:actions";
import { CustomerDto, type ListCustomersParams, listCustomersParamsDto } from "@dto/customer.dto";
import type { Paginated } from "@dto/paginated.dto";
import type { CustomerDocument } from "@models/customer.model";
import { createCustomer, deleteCustomer, getCustomers, updateCustomer } from "@services/customer.service";
import { z } from "astro/zod";

const server = {
	getCustomers: defineAction({
		accept: "json",
		input: listCustomersParamsDto,
		handler: async (input) => {
			return await getCustomers(input);
		},
	}),

	createCustomer: defineAction({
		accept: "json",
		input: CustomerDto,
		handler: async (input) => {
			return await createCustomer(input);
		},
	}),

	updateCustomer: defineAction({
		accept: "json",
		input: CustomerDto.extend({ id: z.string() }),
		handler: async (input) => {
			const { id, ...data } = input;
			return await updateCustomer(id, data);
		},
	}),

	deleteCustomer: defineAction({
		accept: "json",
		input: z.object({
			id: z.string(),
		}),
		handler: async (input) => {
			return await deleteCustomer(input.id);
		},
	}),
};

export default server;

export type { CustomerDocument, ListCustomersParams, Paginated };
