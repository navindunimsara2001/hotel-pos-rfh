import { randomBytes } from "node:crypto";
import { type CustomerRequest, type ListCustomersParams, listCustomersParamsDto } from "@dto/customer.dto";
import type { Paginated } from "@dto/paginated.dto";
import { Customer } from "@entities/customer.entity";
import { Stay } from "@entities/stay.entity";
import { getRepository } from "@lib/db";
import { paginate } from "@lib/pagination";
import { StayStatus } from "@types";
import type { FindOptionsOrder, FindOptionsWhere } from "typeorm";
import { Like } from "typeorm";

export const getCustomers = async (rawParams: Partial<ListCustomersParams> = {}): Promise<Paginated<Customer>> => {
	const params = listCustomersParamsDto.parse(rawParams);
	const customerRepo = await getRepository(Customer);

	const search = params.search?.trim();
	const sort: FindOptionsOrder<Customer> = { [params.sortBy]: params.sortOrder === "desc" ? "DESC" : "ASC" };

	if (search) {
		const filter: FindOptionsWhere<Customer>[] = [
			{ fullName: Like(`%${search}%`) },
			{ phone: Like(`%${search}%`) },
			{ email: Like(`%${search}%`) },
		];
		return await paginate(customerRepo, params, filter as FindOptionsWhere<Customer>, sort);
	}

	return await paginate(customerRepo, params, {}, sort);
};

export const getCustomerById = async (id: string): Promise<Customer | null> => {
	const customerRepo = await getRepository(Customer);
	return await customerRepo.findOneBy({ id });
};

export const createCustomer = async (input: CustomerRequest): Promise<Customer> => {
	const customerRepo = await getRepository(Customer);
	const now = new Date();
	const customer = customerRepo.create({
		...input,
		email: input.email.toLowerCase(),
		id: randomBytes(12).toString("hex"),
		createdAt: now,
		updatedAt: now,
	});
	return await customerRepo.save(customer);
};

export const updateCustomer = async (id: string, input: Partial<CustomerRequest>): Promise<Customer | null> => {
	const customerRepo = await getRepository(Customer);
	const customer = await customerRepo.findOneBy({ id });
	if (!customer) return null;

	const previousName = customer.fullName;
	customerRepo.merge(customer, input);
	const saved = await customerRepo.save(customer);

	// Keep the denormalized guest name on any active stay in sync with the customer profile.
	if (input.fullName !== undefined && saved.fullName !== previousName) {
		const stayRepo = await getRepository(Stay);
		await stayRepo.update({ customerId: saved.id, status: StayStatus.CHECKED_IN }, { guestName: saved.fullName });
	}

	return saved;
};

export const deleteCustomer = async (id: string): Promise<boolean> => {
	const customerRepo = await getRepository(Customer);
	const result = await customerRepo.delete({ id });
	return (result.affected ?? 0) === 1;
};
