import { Stay } from "@entities/stay.entity";
import { createCustomer, updateCustomer } from "@services/customer.service";
import { createStay, updateStayCustomer } from "@services/stay.service";
import { getTestRepo } from "@test/setup";
import { StayStatus } from "@types";
import { describe, expect, it } from "vitest";

const customerInput = {
	fullName: "Anura Jayawardena",
	phone: "+94 77 456 1122",
	email: "anura@example.com",
	nicPassport: "198512345678",
	nationality: "Sri Lankan",
	address: "Colombo 03",
};

describe("editing an in-house guest", () => {
	it("updates customer profile and stay details together, keeping guestName in sync", async () => {
		const customer = await createCustomer(customerInput);
		const stay = await createStay({ customerId: customer.id, roomNumber: "101", roomChargeTotal: 42000 });
		if (!stay) throw new Error("createStay returned null");

		const result = await updateStayCustomer(stay.id, {
			stayId: stay.id,
			fullName: "Anura P. Jayawardena",
			phone: "+94 77 000 1111",
			email: "anura.p@example.com",
			nicPassport: "198512345678",
			nationality: "Sri Lankan",
			address: "Galle Road",
			roomNumber: "105",
			notes: "Late checkout",
		});

		expect(result?.customer.fullName).toBe("Anura P. Jayawardena");
		expect(result?.customer.phone).toBe("+94 77 000 1111");
		expect(result?.stay.guestName).toBe("Anura P. Jayawardena");
		expect(result?.stay.roomNumber).toBe("105");
		expect(result?.stay.notes).toBe("Late checkout");
	});

	it("throws when changing to an already occupied room", async () => {
		const a = await createCustomer({ ...customerInput, email: "a@example.com" });
		const b = await createCustomer({ ...customerInput, email: "b@example.com" });
		const stayA = await createStay({ customerId: a.id, roomNumber: "101", roomChargeTotal: 10000 });
		await createStay({ customerId: b.id, roomNumber: "102", roomChargeTotal: 10000 });
		if (!stayA) throw new Error("createStay returned null");

		await expect(
			updateStayCustomer(stayA.id, {
				stayId: stayA.id,
				fullName: a.fullName,
				phone: a.phone,
				email: a.email,
				nicPassport: a.nicPassport,
				nationality: a.nationality,
				address: a.address,
				roomNumber: "102",
			}),
		).rejects.toThrow("Room 102 is already occupied");
	});

	it("rejects editing a checked-out stay", async () => {
		const customer = await createCustomer(customerInput);
		const stay = await createStay({ customerId: customer.id, roomNumber: "101", roomChargeTotal: 10000 });
		if (!stay) throw new Error("createStay returned null");
		await getTestRepo(Stay).update({ id: stay.id }, { status: StayStatus.CHECKED_OUT });

		await expect(
			updateStayCustomer(stay.id, {
				stayId: stay.id,
				fullName: "Changed Name",
				phone: customer.phone,
				email: customer.email,
				nicPassport: customer.nicPassport,
				nationality: customer.nationality,
				address: customer.address,
			}),
		).rejects.toThrow("Only checked-in stays can be edited");
	});

	it("syncs active stay guestName when customer name is edited from Customers page", async () => {
		const customer = await createCustomer(customerInput);
		const stay = await createStay({ customerId: customer.id, roomNumber: "101", roomChargeTotal: 10000 });
		if (!stay) throw new Error("createStay returned null");

		await updateCustomer(customer.id, { fullName: "Renamed Guest" });
		const updated = await getTestRepo(Stay).findOneBy({ id: stay.id });
		expect(updated?.guestName).toBe("Renamed Guest");
	});
});
