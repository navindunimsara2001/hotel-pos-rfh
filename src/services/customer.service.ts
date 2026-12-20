import { randomBytes } from "node:crypto";
import { type CustomerRequest, type ListCustomersParams, listCustomersParamsDto } from "@dto/customer.dto";
import type { Paginated } from "@dto/paginated.dto";
import { Customer } from "@entities/customer.entity";
import { getRepository } from "@lib/db";
import { paginateQueryBuilder } from "@lib/pagination";

export const getCustomers = async (rawParams: Partial<ListCustomersParams> = {}): Promise<Paginated<Customer>> => {
	const params = listCustomersParamsDto.parse(rawParams);
	const customerRepo = await getRepository(Customer);

	const qb = customerRepo.createQueryBuilder("c");

	const search = params.search?.trim();
	if (search) {
		qb.where("c.fullName LIKE :search OR c.phone LIKE :search OR c.email LIKE :search", {
			search: `%${search}%`,
		});
	}

	const direction = params.sortOrder === "desc" ? "DESC" : "ASC";
	qb.orderBy(`c.${params.sortBy}`, direction);

	return await paginateQueryBuilder(qb, params);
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

	customerRepo.merge(customer, input);
	return await customerRepo.save(customer);
};

export const deleteCustomer = async (id: string): Promise<boolean> => {
	const customerRepo = await getRepository(Customer);
	const result = await customerRepo.delete({ id });
	return (result.affected ?? 0) === 1;
};
