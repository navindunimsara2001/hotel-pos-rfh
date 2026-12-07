import type { CatalogItemCreateRequest } from "@dto/catalog-item.dto";
import { Stay } from "@models/stay.model";
import { createCatalogItem } from "@services/catalog-item.service";
import { checkoutStay } from "@services/checkout.service";
import { createCustomer } from "@services/customer.service";
import { createServiceOrder } from "@services/service-order.service";
import { addAdvancePayment, createStay } from "@services/stay.service";
import {
	BillingMode,
	BillType,
	Category,
	CustomerType,
	DishType,
	LineType,
	OrderStatus,
	PaymentMethod,
	StayStatus,
} from "@types";
import { describe, expect, it } from "vitest";

const customerInput = {
	fullName: "John Doe",
	phone: "+1 555-0100",
	email: "john.doe@example.com",
	nicPassport: "AB1234567",
	nationality: "American",
	address: "123 Main Street",
	customerType: CustomerType.RESIDENT,
};

const dishInput: CatalogItemCreateRequest = {
	category: Category.DINING,
	name: "Margherita Pizza",
	description: "Classic Italian pizza",
	price: 12.5,
	active: true,
	dishType: DishType.MAIN,
	isVegetarian: true,
	spiceLevel: 1,
	prepTimeMinutes: 20,
};

const stayInput = {
	roomNumber: "101",
	roomChargeTotal: 150,
	checkInAt: new Date("2024-01-10T14:00:00.000Z"),
	expectedCheckOutDate: new Date("2024-01-12T11:00:00.000Z"),
	externalReservationRef: "EXT-1001",
	notes: "VIP guest",
};

describe("checkout service", () => {
	it("checks out a stay with no unbilled orders - room charge only", async () => {
		const customer = await createCustomer(customerInput);
		const stay = await createStay({ ...stayInput, customerId: customer._id.toString() });
		if (!stay) throw new Error("createStay returned null");

		const result = await checkoutStay(stay._id.toString());

		expect(result.bill._id).toBeDefined();
		expect(result.bill.billNo).toMatch(/^BL-\d{4}$/);
		expect(result.bill.billType).toBe(BillType.STAY);
		expect(result.bill.customerId!.toString()).toBe(customer._id.toString());
		expect(result.bill.customerName).toBe("John Doe");
		expect(result.bill.stayId!.toString()).toBe(stay._id.toString());
		expect(result.bill.lines).toHaveLength(1);
		expect(result.bill.lines[0].lineType).toBe(LineType.ROOM);
		expect(result.bill.lines[0].description).toBe("Room charge");
		expect(result.bill.lines[0].quantity).toBe(1);
		expect(result.bill.lines[0].unitPrice).toBe(150);
		expect(result.bill.lines[0].lineTotal).toBe(150);
		expect(result.bill.subtotal).toBe(150);
		expect(result.bill.grandTotal).toBe(150);
		expect(result.bill.status).toBe("OPEN");

		expect(result.stay.id).toBe(stay._id.toString());
		expect(result.stay.status).toBe(StayStatus.CHECKED_OUT);
		expect(result.stay.checkOutAt).toBeInstanceOf(Date);

		expect(result.orders).toHaveLength(0);
	});

	it("checks out a stay with unbilled CHARGE_TO_ROOM orders", async () => {
		const customer = await createCustomer(customerInput);
		const stay = await createStay({ ...stayInput, customerId: customer._id.toString() });
		if (!stay) throw new Error("createStay returned null");
		const dish = await createCatalogItem(dishInput);

		const order = await createServiceOrder({
			category: Category.DINING,
			customerId: customer._id.toString(),
			stayId: stay._id.toString(),
			billingMode: BillingMode.CHARGE_TO_ROOM,
			items: [{ itemId: dish._id.toString(), quantity: 2, discountAmount: 0 }],
		});

		const result = await checkoutStay(stay._id.toString());

		expect(result.bill.lines).toHaveLength(2);
		expect(result.bill.lines[0].lineType).toBe(LineType.ROOM);
		expect(result.bill.lines[1].lineType).toBe(LineType.SERVICE);
		expect(result.bill.lines[1].itemName).toBe("Margherita Pizza");
		expect(result.bill.lines[1].quantity).toBe(2);
		expect(result.bill.lines[1].lineTotal).toBe(25);
		expect(result.bill.subtotal).toBe(175); // 150 + 25
		expect(result.bill.grandTotal).toBe(175);

		expect(result.orders).toHaveLength(1);
		expect(result.orders[0]).toBe(order._id.toString());

		// Verify the order was marked as billed and completed
		const { getServiceOrderById } = await import("@services/service-order.service");
		const updatedOrder = await getServiceOrderById(order._id.toString());
		expect(updatedOrder).not.toBeNull();
		expect(updatedOrder!.billId!.toString()).toBe(result.bill._id.toString());
		expect(updatedOrder?.status).toBe(OrderStatus.COMPLETED);
	});

	it("applies service charge and tax", async () => {
		const customer = await createCustomer(customerInput);
		const stay = await createStay({ ...stayInput, customerId: customer._id.toString() });
		if (!stay) throw new Error("createStay returned null");

		const result = await checkoutStay(stay._id.toString(), {
			serviceChargePercent: 10,
			taxPercent: 5,
		});

		// subtotal = 150, serviceCharge = 15, tax = (150 + 15) * 5% = 8.25, grandTotal = 173.25
		expect(result.bill.subtotal).toBe(150);
		expect(result.bill.serviceCharge).toBe(15);
		expect(result.bill.taxAmount).toBe(8.25);
		expect(result.bill.grandTotal).toBe(173.25);
	});

	it("carries over advance payments to the bill", async () => {
		const customer = await createCustomer(customerInput);
		const stay = await createStay({ ...stayInput, customerId: customer._id.toString() });
		if (!stay) throw new Error("createStay returned null");

		await addAdvancePayment(stay._id.toString(), {
			method: PaymentMethod.CASH,
			amount: 50,
			referenceNo: "RCPT-001",
		});

		const result = await checkoutStay(stay._id.toString());

		expect(result.bill.payments).toHaveLength(1);
		expect(result.bill.payments[0]).toMatchObject({
			paymentType: "ADVANCE",
			method: PaymentMethod.CASH,
			amount: 50,
			referenceNo: "RCPT-001",
		});
		expect(result.bill.amountPaid).toBe(50);
		expect((result.bill as unknown as { balanceDue: number }).balanceDue).toBe(100); // 150 - 50
		expect(result.bill.status).toBe("PARTIALLY_PAID");
	});

	it("throws when the stay does not exist", async () => {
		await expect(checkoutStay("000000000000000000000000")).rejects.toThrow("Stay not found");
	});

	it("throws when the stay is not checked in", async () => {
		const customer = await createCustomer(customerInput);
		const stay = await createStay({ ...stayInput, customerId: customer._id.toString() });
		if (!stay) throw new Error("createStay returned null");
		await Stay.findByIdAndUpdate(stay._id, { status: StayStatus.CHECKED_OUT });

		await expect(checkoutStay(stay._id.toString())).rejects.toThrow("Only checked-in stays can be checked out");
	});

	it("skips cancelled items in service orders", async () => {
		const customer = await createCustomer(customerInput);
		const stay = await createStay({ ...stayInput, customerId: customer._id.toString() });
		if (!stay) throw new Error("createStay returned null");
		const dish = await createCatalogItem(dishInput);

		const order = await createServiceOrder({
			category: Category.DINING,
			customerId: customer._id.toString(),
			stayId: stay._id.toString(),
			billingMode: BillingMode.CHARGE_TO_ROOM,
			items: [
				{ itemId: dish._id.toString(), quantity: 1, discountAmount: 0 },
				{ itemId: dish._id.toString(), quantity: 1, discountAmount: 0 },
			],
		});

		// Cancel the first item
		const { cancelServiceOrderItem } = await import("@services/service-order.service");
		await cancelServiceOrderItem(order._id.toString(), order.items[0]._id.toString());

		const result = await checkoutStay(stay._id.toString());

		// Only 1 service line (the non-cancelled item) + 1 room line
		expect(result.bill.lines).toHaveLength(2);
		const serviceLines = result.bill.lines.filter((l) => l.lineType === LineType.SERVICE);
		expect(serviceLines).toHaveLength(1);
		expect(serviceLines[0].quantity).toBe(1);
		expect(serviceLines[0].lineTotal).toBe(12.5);
		expect(result.bill.subtotal).toBe(162.5); // 150 + 12.5
	});

	it("generates sequential bill numbers", async () => {
		const customer = await createCustomer(customerInput);
		const stay1 = await createStay({ ...stayInput, customerId: customer._id.toString(), roomNumber: "101" });
		if (!stay1) throw new Error("createStay returned null");
		const stay2 = await createStay({ ...stayInput, customerId: customer._id.toString(), roomNumber: "102" });
		if (!stay2) throw new Error("createStay returned null");

		const result1 = await checkoutStay(stay1._id.toString());
		const result2 = await checkoutStay(stay2._id.toString());

		expect(result2.bill.billNo).toBe(
			result1.bill.billNo.replace(/\d+$/, (n) => String(Number(n) + 1).padStart(4, "0")),
		);
	});
});
