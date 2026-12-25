import { defineAction } from "astro:actions";
import type { Paginated } from "@dto/paginated.dto";
import { type ListStaffParams, listStaffParamsDto, StaffDto } from "@dto/staff.dto";
import type { Staff } from "@entities/staff.entity";
import { toPOJO } from "@lib/util";
import { createStaff, deleteStaff, getStaff, updateStaff } from "@services/staff.service";
import { z } from "astro/zod";

const server = {
	getStaff: defineAction({
		accept: "json",
		input: listStaffParamsDto,
		handler: async (input) => {
			return toPOJO(await getStaff(input));
		},
	}),

	createStaff: defineAction({
		accept: "json",
		input: StaffDto,
		handler: async (input) => {
			return toPOJO(await createStaff(input));
		},
	}),

	updateStaff: defineAction({
		accept: "json",
		input: StaffDto.extend({ id: z.string() }),
		handler: async (input) => {
			const { id, ...data } = input;
			return toPOJO(await updateStaff(id, data));
		},
	}),

	deleteStaff: defineAction({
		accept: "json",
		input: z.object({
			id: z.string(),
		}),
		handler: async (input) => {
			return await deleteStaff(input.id);
		},
	}),
};

export default server;

export type { ListStaffParams, Paginated, Staff };
