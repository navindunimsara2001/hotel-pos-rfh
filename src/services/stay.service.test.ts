import type { CustomerRequest } from "@dto/customer.dto";
import type { StayRequest } from "@dto/stay.dto";
import { Stay } from "@models/stay.model";
import { createCustomer } from "@services/customer.service";
import {
	addAdvancePayment,
	changeRoomCharge,
	createStay,
	getRoomChargeHistory,
	getStayById,
	getStays,
	updateStay,
} from "@services/stay.service";
import { CustomerType, PaymentMethod, SortOrder, StaySortBy, StayStatus } from "@types";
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

const stayInput: Omit<StayRequest, "customerId"> = {
	roomNumber: "101",
	roomChargeTotal: 150,
	checkInAt: new Date("2024-01-10T14:00:00.000Z"),
	expectedCheckOutDate: new Date("2024-01-12T11:00:00.000Z"),
	externalReservationRef: "EXT-1001",
	notes: "VIP guest",
};

describe("stay service", () => {
	describe("createStay", () => {
		it("creates a stay and returns the persisted document", async () => {
			const customer = await createCustomer(customerInput);
			const stay = await createStay({ ...stayInput, customerId: customer._id.toString() });

			expect(stay).not.toBeNull();
			expect(stay?._id).toBeDefined();
			expect(stay?.guestName).toBe("John Doe");
			expect(stay?.roomNumber).toBe("101");
			expect(stay?.roomChargeTotal).toBe(150);
			expect(stay?.status).toBe(StayStatus.CHECKED_IN);
			expect(stay?.checkInAt).toBeInstanceOf(Date);
			expect(stay?.expectedCheckOutDate).toBeInstanceOf(Date);
			expect(stay?.externalReservationRef).toBe("EXT-1001");
			expect(stay?.notes).toBe("VIP guest");
			expect(stay?.createdAt).toBeInstanceOf(Date);
			expect(stay?.updatedAt).toBeInstanceOf(Date);
		});

		it("sets guestName from the customer", async () => {
			const customer = await createCustomer(customerInput);
			const stay = await createStay({ ...stayInput, customerId: customer._id.toString() });

			expect(stay).not.toBeNull();
			expect(stay?.guestName).toBe(customer.fullName);
		});

		it("returns null when the customer does not exist", async () => {
			const stay = await createStay({ ...stayInput, customerId: "000000000000000000000000" });

			expect(stay).toBeNull();
		});

		it("creates the initial room charge history entry at check-in", async () => {
			const customer = await createCustomer(customerInput);
			const stay = await createStay({ ...stayInput, customerId: customer._id.toString() });

			expect(stay).not.toBeNull();
			expect(stay?.roomChargeHistory).toHaveLength(1);
			expect(stay?.roomChargeHistory[0]).toMatchObject({
				previousAmount: null,
				newAmount: 150,
				reason: "Entered at check-in",
			});
		});
	});

	describe("getStayById", () => {
		it("returns the stay when it exists", async () => {
			const customer = await createCustomer(customerInput);
			const created = await createStay({ ...stayInput, customerId: customer._id.toString() });
			if (!created) throw new Error("createStay returned null");
			const stay = await getStayById(created._id.toString());

			expect(stay).not.toBeNull();
			expect(stay?._id.toString()).toBe(created._id.toString());
			expect(stay?.roomNumber).toBe("101");
			expect(stay?.guestName).toBe("John Doe");
		});

		it("returns null when the stay does not exist", async () => {
			const stay = await getStayById("000000000000000000000000");

			expect(stay).toBeNull();
		});
	});

	describe("updateStay", () => {
		it("updates an existing checked-in stay and returns the updated document", async () => {
			const customer = await createCustomer(customerInput);
			const created = await createStay({ ...stayInput, customerId: customer._id.toString() });
			if (!created) throw new Error("createStay returned null");
			const updated = await updateStay(created._id.toString(), {
				roomNumber: "102",
				notes: "Updated notes",
			});

			expect(updated).not.toBeNull();
			expect(updated?._id.toString()).toBe(created._id.toString());
			expect(updated?.roomNumber).toBe("102");
			expect(updated?.notes).toBe("Updated notes");
			expect(updated?.roomChargeTotal).toBe(150); // unchanged
		});

		it("returns null when the stay does not exist", async () => {
			const updated = await updateStay("000000000000000000000000", {
				roomNumber: "102",
			});

			expect(updated).toBeNull();
		});

		it("throws when the stay is not checked in", async () => {
			const customer = await createCustomer(customerInput);
			const created = await createStay({ ...stayInput, customerId: customer._id.toString() });
			if (!created) throw new Error("createStay returned null");
			await Stay.findByIdAndUpdate(created._id, { status: StayStatus.CHECKED_OUT });

			await expect(updateStay(created._id.toString(), { roomNumber: "102" })).rejects.toThrow(
				"Only checked-in stays can be edited",
			);
		});
	});

	describe("changeRoomCharge", () => {
		it("changes the room charge and logs the history entry", async () => {
			const customer = await createCustomer(customerInput);
			const created = await createStay({ ...stayInput, customerId: customer._id.toString() });
			if (!created) throw new Error("createStay returned null");
			const updated = await changeRoomCharge(created._id.toString(), {
				amount: 200,
				reason: "Extended stay",
			});

			expect(updated).not.toBeNull();
			expect(updated?.roomChargeTotal).toBe(200);
			expect(updated?.roomChargeHistory).toHaveLength(2);
			expect(updated?.roomChargeHistory[1]).toMatchObject({
				previousAmount: 150,
				newAmount: 200,
				reason: "Extended stay",
			});
		});

		it("returns null when the stay does not exist", async () => {
			const updated = await changeRoomCharge("000000000000000000000000", {
				amount: 200,
			});

			expect(updated).toBeNull();
		});

		it("throws when the stay is not checked in", async () => {
			const customer = await createCustomer(customerInput);
			const created = await createStay({ ...stayInput, customerId: customer._id.toString() });
			if (!created) throw new Error("createStay returned null");
			await Stay.findByIdAndUpdate(created._id, { status: StayStatus.CANCELLED });

			await expect(changeRoomCharge(created._id.toString(), { amount: 200 })).rejects.toThrow();
		});
	});

	describe("getRoomChargeHistory", () => {
		it("returns the room charge history when the stay exists", async () => {
			const customer = await createCustomer(customerInput);
			const created = await createStay({ ...stayInput, customerId: customer._id.toString() });
			if (!created) throw new Error("createStay returned null");
			const history = await getRoomChargeHistory(created._id.toString());

			expect(history).not.toBeNull();
			expect(history).toHaveLength(1);
			expect(history?.[0].newAmount).toBe(150);
			expect(history?.[0].reason).toBe("Entered at check-in");
		});

		it("returns null when the stay does not exist", async () => {
			const history = await getRoomChargeHistory("000000000000000000000000");

			expect(history).toBeNull();
		});
	});

	describe("addAdvancePayment", () => {
		it("adds an advance payment to a checked-in stay", async () => {
			const customer = await createCustomer(customerInput);
			const created = await createStay({ ...stayInput, customerId: customer._id.toString() });
			if (!created) throw new Error("createStay returned null");
			const updated = await addAdvancePayment(created._id.toString(), {
				method: PaymentMethod.CASH,
				amount: 50,
				referenceNo: "RCPT-001",
			});

			expect(updated).not.toBeNull();
			expect(updated?.advancePayments).toHaveLength(1);
			expect(updated?.advancePayments[0]).toMatchObject({
				method: PaymentMethod.CASH,
				amount: 50,
				referenceNo: "RCPT-001",
			});
		});

		it("returns null when the stay does not exist", async () => {
			const updated = await addAdvancePayment("000000000000000000000000", {
				method: PaymentMethod.CASH,
				amount: 50,
			});

			expect(updated).toBeNull();
		});

		it("throws when the stay is not checked in", async () => {
			const customer = await createCustomer(customerInput);
			const created = await createStay({ ...stayInput, customerId: customer._id.toString() });
			if (!created) throw new Error("createStay returned null");
			await Stay.findByIdAndUpdate(created._id, { status: StayStatus.CHECKED_OUT });

			await expect(
				addAdvancePayment(created._id.toString(), {
					method: PaymentMethod.CASH,
					amount: 50,
				}),
			).rejects.toThrow("Advance payments can only be added to checked-in stays");
		});
	});

	describe("getStays", () => {
		beforeEach(async () => {
			const customer = await createCustomer(customerInput);
			const customerId = customer._id.toString();

			// Create stays with distinct checkInAt dates so the default sort is deterministic.
			await createStay({
				...stayInput,
				customerId,
				roomNumber: "101",
				checkInAt: new Date("2024-01-10T14:00:00.000Z"),
			});
			await createStay({
				...stayInput,
				customerId,
				roomNumber: "102",
				checkInAt: new Date("2024-01-11T14:00:00.000Z"),
			});
			const third = await createStay({
				...stayInput,
				customerId,
				roomNumber: "103",
				checkInAt: new Date("2024-01-12T14:00:00.000Z"),
			});
			if (!third) throw new Error("createStay returned null");
			await Stay.findByIdAndUpdate(third._id, { status: StayStatus.CHECKED_OUT });
		});

		it("returns all stays with pagination metadata", async () => {
			const result = await getStays();

			expect(result.data).toHaveLength(3);
			expect(result.total).toBe(3);
			expect(result.page).toBe(1);
			expect(result.limit).toBe(10);
			expect(result.totalPages).toBe(1);
		});

		it("paginates results", async () => {
			const first = await getStays({ page: 1, limit: 1 });
			expect(first.data).toHaveLength(1);
			expect(first.total).toBe(3);
			expect(first.totalPages).toBe(3);

			const second = await getStays({ page: 2, limit: 1 });
			expect(second.data).toHaveLength(1);
			expect(second.total).toBe(3);
			expect(second.totalPages).toBe(3);
		});

		it("filters by status", async () => {
			const checkedIn = await getStays({ where: { status: StayStatus.CHECKED_IN } });
			expect(checkedIn.data).toHaveLength(2);
			expect(checkedIn.data.every((s) => s.status === StayStatus.CHECKED_IN)).toBe(true);

			const checkedOut = await getStays({ where: { status: StayStatus.CHECKED_OUT } });
			expect(checkedOut.data).toHaveLength(1);
			expect(checkedOut.data[0].status).toBe(StayStatus.CHECKED_OUT);
		});

		it("filters by roomNumber", async () => {
			const result = await getStays({ where: { roomNumber: "101" } });

			expect(result.data).toHaveLength(1);
			expect(result.data[0].roomNumber).toBe("101");
		});

		it("filters by customerId", async () => {
			const customer = await createCustomer(customerInput);
			const stay = await createStay({
				...stayInput,
				customerId: customer._id.toString(),
				roomNumber: "201",
			});
			if (!stay) throw new Error("createStay returned null");

			const result = await getStays({ where: { customerId: customer._id.toString() } });

			expect(result.data).toHaveLength(1);
			expect(result.data[0]._id.toString()).toBe(stay._id.toString());
		});

		it("filters by checkIn date range", async () => {
			const result = await getStays({
				where: {
					checkInFrom: new Date("2024-01-11T00:00:00.000Z"),
					checkInTo: new Date("2024-01-11T23:59:59.999Z"),
				},
			});

			expect(result.data).toHaveLength(1);
			expect(result.data[0].roomNumber).toBe("102");
		});

		it("filters by search term across guestName, roomNumber, and externalReservationRef", async () => {
			const byName = await getStays({ search: "John" });
			expect(byName.data).toHaveLength(3);

			const byRoom = await getStays({ search: "102" });
			expect(byRoom.data).toHaveLength(1);
			expect(byRoom.data[0].roomNumber).toBe("102");

			const byRef = await getStays({ search: "EXT-1001" });
			expect(byRef.data).toHaveLength(3);

			const none = await getStays({ search: "zzz" });
			expect(none.data).toHaveLength(0);
		});

		it("sorts by checkInAt ascending by default", async () => {
			const result = await getStays();

			expect(result.data[0].roomNumber).toBe("101");
			expect(result.data[1].roomNumber).toBe("102");
			expect(result.data[2].roomNumber).toBe("103");
		});

		it("sorts by roomNumber descending when requested", async () => {
			const result = await getStays({
				sortBy: StaySortBy.ROOM_NUMBER,
				sortOrder: SortOrder.Desc,
			});

			expect(result.data[0].roomNumber).toBe("103");
			expect(result.data[1].roomNumber).toBe("102");
			expect(result.data[2].roomNumber).toBe("101");
		});
	});
});
