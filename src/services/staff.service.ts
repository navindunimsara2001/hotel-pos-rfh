import type { Paginated } from "@dto/paginated.dto";
import { type ListStaffParams, listStaffParamsDto, type StaffRequest } from "@dto/staff.dto";
import { Staff } from "@entities/staff.entity";
import { getRepository } from "@lib/db";
import { paginate } from "@lib/pagination";
import { hashPassword } from "@lib/password";
import { generateId } from "@lib/util";
import type { FindOptionsOrder, FindOptionsWhere } from "typeorm";
import { Like } from "typeorm";

export const getStaff = async (rawParams: Partial<ListStaffParams> = {}): Promise<Paginated<Staff>> => {
	const params = listStaffParamsDto.parse(rawParams);
	const staffRepo = await getRepository(Staff);

	const search = params.search?.trim();
	const sort: FindOptionsOrder<Staff> = { [params.sortBy]: params.sortOrder === "desc" ? "DESC" : "ASC" };

	if (search) {
		const filter: FindOptionsWhere<Staff>[] = [{ fullName: Like(`%${search}%`) }, { email: Like(`%${search}%`) }];
		return await paginate(staffRepo, params, filter as FindOptionsWhere<Staff>, sort);
	}

	return await paginate(staffRepo, params, {}, sort);
};

export const getStaffById = async (id: string): Promise<Staff | null> => {
	const staffRepo = await getRepository(Staff);
	return await staffRepo.findOneBy({ id });
};

export const createStaff = async (input: StaffRequest): Promise<Staff> => {
	const staffRepo = await getRepository(Staff);
	const email = input.email.toLowerCase();
	const existing = await staffRepo.findOneBy({ email });
	if (existing) throw new Error("A staff member with this email already exists");

	const staff = staffRepo.create({
		...input,
		email,
		password: await hashPassword(input.password),
		active: input.active ?? true,
		id: generateId(),
	});
	return await staffRepo.save(staff);
};

export const updateStaff = async (id: string, input: Partial<StaffRequest>): Promise<Staff | null> => {
	const staffRepo = await getRepository(Staff);
	const staff = await staffRepo.findOneBy({ id });
	if (!staff) return null;

	if (input.email) {
		const email = input.email.toLowerCase();
		if (email !== staff.email) {
			const existing = await staffRepo.findOneBy({ email });
			if (existing) throw new Error("A staff member with this email already exists");
		}
	}

	if (input.password) {
		input.password = await hashPassword(input.password);
	}

	staffRepo.merge(staff, input);
	return await staffRepo.save(staff);
};

export const deleteStaff = async (id: string): Promise<boolean> => {
	const staffRepo = await getRepository(Staff);
	const result = await staffRepo.delete({ id });
	return (result.affected ?? 0) === 1;
};
