import type { StaffRequest } from "@dto/staff.dto";
import { createStaff, deleteStaff, getStaff, getStaffById, updateStaff } from "@services/staff.service";
import { SortOrder, StaffRole, StaffSortBy } from "@types";
import { describe, expect, it } from "vitest";

const adminInput: StaffRequest = {
	fullName: "Alice Admin",
	email: "alice@example.com",
	phone: "+1 555-0100",
	role: StaffRole.ADMIN,
	active: true,
};

const staffInput: StaffRequest = {
	fullName: "Bob Staff",
	email: "bob@example.com",
	phone: "+1 555-0101",
	role: StaffRole.STAFF,
	active: true,
};

describe("staff service", () => {
	describe("createStaff", () => {
		it("creates a staff member and returns the persisted entity", async () => {
			const staff = await createStaff(adminInput);

			expect(staff.id).toBeDefined();
			expect(staff.fullName).toBe("Alice Admin");
			expect(staff.email).toBe("alice@example.com");
			expect(staff.phone).toBe("+1 555-0100");
			expect(staff.role).toBe(StaffRole.ADMIN);
			expect(staff.active).toBe(true);
			expect(staff.createdAt).toBeInstanceOf(Date);
			expect(staff.updatedAt).toBeInstanceOf(Date);
		});

		it("normalizes email to lowercase and defaults role to STAFF and active to true", async () => {
			const staff = await createStaff({
				fullName: "Carol",
				email: "Carol@Example.COM",
				phone: "123",
				role: StaffRole.STAFF,
			} as StaffRequest);

			expect(staff.email).toBe("carol@example.com");
			expect(staff.role).toBe(StaffRole.STAFF);
			expect(staff.active).toBe(true);
		});

		it("rejects duplicate emails", async () => {
			await createStaff(adminInput);
			await expect(createStaff({ ...staffInput, email: "ALICE@example.com" })).rejects.toThrow(
				"A staff member with this email already exists",
			);
		});
	});

	describe("getStaffById", () => {
		it("returns the staff member when it exists", async () => {
			const created = await createStaff(adminInput);
			const found = await getStaffById(created.id);

			expect(found?.id).toBe(created.id);
			expect(found?.fullName).toBe("Alice Admin");
		});

		it("returns null when the staff member does not exist", async () => {
			expect(await getStaffById("000000000000000000000000")).toBeNull();
		});
	});

	describe("updateStaff", () => {
		it("updates an existing staff member", async () => {
			const created = await createStaff(adminInput);
			const updated = await updateStaff(created.id, {
				fullName: "Alice Updated",
				role: StaffRole.STAFF,
				active: false,
			});

			expect(updated?.id).toBe(created.id);
			expect(updated?.fullName).toBe("Alice Updated");
			expect(updated?.role).toBe(StaffRole.STAFF);
			expect(updated?.active).toBe(false);
			expect(updated?.email).toBe("alice@example.com");
		});

		it("returns null when the staff member does not exist", async () => {
			expect(await updateStaff("000000000000000000000000", { fullName: "Nobody" })).toBeNull();
		});

		it("rejects changing to an email already used by another staff member", async () => {
			await createStaff(adminInput);
			const bob = await createStaff(staffInput);

			await expect(updateStaff(bob.id, { email: "alice@example.com" })).rejects.toThrow(
				"A staff member with this email already exists",
			);
		});
	});

	describe("deleteStaff", () => {
		it("deletes an existing staff member and returns true", async () => {
			const created = await createStaff(adminInput);
			expect(await deleteStaff(created.id)).toBe(true);
			expect(await getStaffById(created.id)).toBeNull();
		});

		it("returns false when the staff member does not exist", async () => {
			expect(await deleteStaff("000000000000000000000000")).toBe(false);
		});
	});

	describe("getStaff", () => {
		it("returns paginated staff with metadata", async () => {
			await createStaff(adminInput);
			await createStaff(staffInput);

			const result = await getStaff();

			expect(result.data).toHaveLength(2);
			expect(result.total).toBe(2);
			expect(result.page).toBe(1);
			expect(result.limit).toBe(10);
			expect(result.totalPages).toBe(1);
		});

		it("paginates results", async () => {
			await createStaff(adminInput);
			await createStaff(staffInput);

			const first = await getStaff({ page: 1, limit: 1 });
			expect(first.data).toHaveLength(1);
			expect(first.total).toBe(2);
			expect(first.totalPages).toBe(2);

			const second = await getStaff({ page: 2, limit: 1 });
			expect(second.data).toHaveLength(1);
		});

		it("filters by search term across name, email, and phone", async () => {
			await createStaff(adminInput);
			await createStaff(staffInput);

			expect((await getStaff({ search: "Alice" })).data).toHaveLength(1);
			expect((await getStaff({ search: "BOB@EXAMPLE" })).data[0].fullName).toBe("Bob Staff");
			expect((await getStaff({ search: "555-0101" })).data[0].fullName).toBe("Bob Staff");
			expect((await getStaff({ search: "zzz" })).data).toHaveLength(0);
		});

		it("sorts by fullName ascending by default", async () => {
			await createStaff(adminInput);
			await createStaff(staffInput);

			const result = await getStaff();
			expect(result.data[0].fullName).toBe("Alice Admin");
			expect(result.data[1].fullName).toBe("Bob Staff");
		});

		it("sorts by requested field and order", async () => {
			await createStaff(adminInput);
			await createStaff(staffInput);

			const result = await getStaff({
				sortBy: StaffSortBy.FULL_NAME,
				sortOrder: SortOrder.Desc,
			});
			expect(result.data[0].fullName).toBe("Bob Staff");
			expect(result.data[1].fullName).toBe("Alice Admin");
		});
	});
});
