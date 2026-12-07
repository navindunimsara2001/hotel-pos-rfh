import type { CustomerRequest } from "@dto/customer.dto";
import {
	createCustomer,
	deleteCustomer,
	getCustomerById,
	getCustomers,
	updateCustomer,
} from "@services/customer.service";
import { CustomerSortBy, CustomerType, SortOrder } from "@types";
import { beforeEach, describe, expect, it } from "vitest";

const customerInput: CustomerRequest = {
	fullName: "John Doe",
	phone: "+1 555-0100",
	email: "john.doe@example.com",
	nicPassport: "AB1234567",
	nationality: "American",
	address: "123 Main Street",
	customerType: CustomerType.WALK_IN,
};

const residentInput: CustomerRequest = {
	...customerInput,
	fullName: "Jane Smith",
	email: "jane.smith@example.com",
	phone: "+1 555-0101",
	customerType: CustomerType.RESIDENT,
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe("customer service", () => {
	describe("createCustomer", () => {
		it("creates a customer and returns the persisted document", async () => {
			const customer = await createCustomer(customerInput);

			expect(customer._id).toBeDefined();
			expect(customer.fullName).toBe("John Doe");
			expect(customer.phone).toBe("+1 555-0100");
			expect(customer.email).toBe("john.doe@example.com");
			expect(customer.nicPassport).toBe("AB1234567");
			expect(customer.nationality).toBe("American");
			expect(customer.address).toBe("123 Main Street");
			expect(customer.customerType).toBe(CustomerType.WALK_IN);
			expect(customer.createdAt).toBeInstanceOf(Date);
			expect(customer.updatedAt).toBeInstanceOf(Date);
		});

		it("normalizes email to lowercase", async () => {
			const customer = await createCustomer({
				...customerInput,
				email: "John.Doe@Example.COM",
			});

			expect(customer.email).toBe("john.doe@example.com");
		});

		it("defaults customer type to WALK_IN", async () => {
			const { customerType, ...input } = customerInput;
			const customer = await createCustomer(input as CustomerRequest);

			expect(customer.customerType).toBe(CustomerType.WALK_IN);
		});
	});

	describe("getCustomerById", () => {
		it("returns the customer when it exists", async () => {
			const created = await createCustomer(customerInput);
			const customer = await getCustomerById(created._id.toString());

			expect(customer).not.toBeNull();
			expect(customer?._id.toString()).toBe(created._id.toString());
			expect(customer?.fullName).toBe("John Doe");
		});

		it("returns null when the customer does not exist", async () => {
			const customer = await getCustomerById("000000000000000000000000");

			expect(customer).toBeNull();
		});
	});

	describe("updateCustomer", () => {
		it("updates an existing customer and returns the updated document", async () => {
			const created = await createCustomer(customerInput);
			const updated = await updateCustomer(created._id.toString(), {
				fullName: "John Updated",
				phone: "+1 555-0200",
			});

			expect(updated).not.toBeNull();
			expect(updated?._id.toString()).toBe(created._id.toString());
			expect(updated?.fullName).toBe("John Updated");
			expect(updated?.phone).toBe("+1 555-0200");
			expect(updated?.email).toBe("john.doe@example.com");
		});

		it("returns null when the customer does not exist", async () => {
			const updated = await updateCustomer("000000000000000000000000", {
				fullName: "Nobody",
			});

			expect(updated).toBeNull();
		});
	});

	describe("deleteCustomer", () => {
		it("deletes an existing customer and returns true", async () => {
			const created = await createCustomer(customerInput);
			const deleted = await deleteCustomer(created._id.toString());

			expect(deleted).toBe(true);
			expect(await getCustomerById(created._id.toString())).toBeNull();
		});

		it("returns false when the customer does not exist", async () => {
			const deleted = await deleteCustomer("000000000000000000000000");

			expect(deleted).toBe(false);
		});
	});

	describe("getCustomers", () => {
		beforeEach(async () => {
			await createCustomer(customerInput);
			// Ensure the two customers are created at different milliseconds
			// so the createdAt descending sort is deterministic. Documents
			// created within the same millisecond tie and are returned in an
			// unspecified order, which made this test flaky.
			await sleep(15);
			await createCustomer(residentInput);
		});

		it("returns all customers with pagination metadata", async () => {
			const result = await getCustomers();

			expect(result.data).toHaveLength(2);
			expect(result.total).toBe(2);
			expect(result.page).toBe(1);
			expect(result.limit).toBe(10);
			expect(result.totalPages).toBe(1);
		});

		it("paginates results", async () => {
			const first = await getCustomers({ page: 1, limit: 1 });
			expect(first.data).toHaveLength(1);
			expect(first.total).toBe(2);
			expect(first.totalPages).toBe(2);

			const second = await getCustomers({ page: 2, limit: 1 });
			expect(second.data).toHaveLength(1);
			expect(second.total).toBe(2);
			expect(second.totalPages).toBe(2);
		});

		it("filters by search term across name, phone, and email", async () => {
			const byName = await getCustomers({ search: "John" });
			expect(byName.data).toHaveLength(1);
			expect(byName.data[0].fullName).toBe("John Doe");

			const byPhone = await getCustomers({ search: "555-0101" });
			expect(byPhone.data).toHaveLength(1);
			expect(byPhone.data[0].fullName).toBe("Jane Smith");

			const byEmail = await getCustomers({ search: "EXAMPLE.COM" });
			expect(byEmail.data).toHaveLength(2);

			const none = await getCustomers({ search: "zzz" });
			expect(none.data).toHaveLength(0);
		});

		it("sorts by fullName ascending by default", async () => {
			const result = await getCustomers();

			expect(result.data[0].fullName).toBe("Jane Smith");
			expect(result.data[1].fullName).toBe("John Doe");
		});

		it("sorts by createdAt descending when requested", async () => {
			const result = await getCustomers({
				sortBy: CustomerSortBy.CREATED_AT,
				sortOrder: SortOrder.Desc,
			});

			expect(result.data[0].fullName).toBe("Jane Smith");
			expect(result.data[1].fullName).toBe("John Doe");
		});
	});
});
