import { defineAction } from "astro:actions";
import { CustomerDto, type ListCustomersParams, listCustomersParamsDto } from "@dto/customer.dto";
import type { Paginated } from "@dto/paginated.dto";
import type { Customer } from "@entities/customer.entity";
import {
	createCustomer,
	deleteCustomer,
	getCustomerById,
	getCustomers,
	updateCustomer,
} from "@services/customer.service";
import { toPOJO } from "@utils/server";
import { z } from "astro/zod";

const server = {
	getCustomers: defineAction({
		accept: "json",
		input: listCustomersParamsDto,
		handler: async (input) => {
			return toPOJO(await getCustomers(input));
		},
	}),

	getCustomerById: defineAction({
		accept: "json",
		input: z.object({ id: z.string() }),
		handler: async (input) => {
			return toPOJO(await getCustomerById(input.id));
		},
	}),

	createCustomer: defineAction({
		accept: "json",
		input: CustomerDto,
		handler: async (input) => {
			return toPOJO(await createCustomer(input));
		},
	}),

	updateCustomer: defineAction({
		accept: "json",
		input: CustomerDto.extend({ id: z.string() }),
		handler: async (input) => {
			const { id, ...data } = input;
			return toPOJO(await updateCustomer(id, data));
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

export type { Customer, ListCustomersParams, Paginated };
