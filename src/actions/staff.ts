import { defineAction } from "astro:actions";
import type { Paginated } from "@dto/paginated.dto";
import { type ListStaffParams, listStaffParamsDto, StaffDto } from "@dto/staff.dto";
import type { Staff } from "@entities/staff.entity";
import { createStaff, deleteStaff, getStaff, updateStaff } from "@services/staff.service";
import { toPOJO } from "@utils/server";
import { z } from "astro/zod";

const stripPassword = (staff: Staff): Omit<Staff, "password"> => {
	const { password, ...rest } = staff;
	return rest;
};

const server = {
	getStaff: defineAction({
		accept: "json",
		input: listStaffParamsDto,
		handler: async (input) => {
			const result = toPOJO(await getStaff(input));
			return {
				...result,
				data: result.data.map(stripPassword),
			} as Paginated<Staff>;
		},
	}),

	createStaff: defineAction({
		accept: "json",
		input: StaffDto,
		handler: async (input) => {
			return stripPassword(toPOJO(await createStaff(input))) as Staff;
		},
	}),

	updateStaff: defineAction({
		accept: "json",
		input: StaffDto.extend({ id: z.string() }),
		handler: async (input) => {
			const { id, ...data } = input;
			const updated = await updateStaff(id, data);
			if (!updated) return null;
			return stripPassword(toPOJO(updated)) as Staff;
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
