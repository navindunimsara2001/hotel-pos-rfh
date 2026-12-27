import type { CatalogItemCreateRequest } from "@dto/catalog-item.dto";
import { Stay } from "@entities/stay.entity";
import { createCatalogItem } from "@services/catalog-item.service";
import { checkoutStay } from "@services/checkout.service";
import { createCustomer } from "@services/customer.service";
import { createServiceOrder } from "@services/service-order.service";
import { updateSettings } from "@services/setting.service";
import { addAdvancePayment, createStay } from "@services/stay.service";
import { getTestRepo } from "@test/setup";
import {
	BillingMode,
	BillType,
	Category,
	DishType,
	LineType,
	OrderStatus,
	PaymentMethod,
	PaymentType,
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
	image: "",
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
		const stay = await createStay({ ...stayInput, customerId: customer.id });
		if (!stay) throw new Error("createStay returned null");

		const result = await checkoutStay(stay.id);

		expect(result.bill.id).toBeDefined();
		expect(result.bill.billNo).toMatch(/^BL-\d{4}$/);
		expect(result.bill.billType).toBe(BillType.STAY);
		expect(result.bill.customerId!.toString()).toBe(customer.id);
		expect(result.bill.customerName).toBe("John Doe");
		expect(result.bill.stayId!.toString()).toBe(stay.id);
		expect(result.bill.lines).toHaveLength(1);
		expect(result.bill.lines[0].lineType).toBe(LineType.ROOM);
		expect(result.bill.lines[0].description).toBe("Room charge");
		expect(result.bill.lines[0].quantity).toBe(1);
		expect(result.bill.lines[0].unitPrice).toBe(150);
		expect(result.bill.lines[0].lineTotal).toBe(150);
		expect(result.bill.subtotal).toBe(150);
		expect(result.bill.grandTotal).toBe(150);
		// Balance is paid in full at checkout, so the bill is settled.
		expect(result.bill.status).toBe("PAID");
		expect(result.bill.amountPaid).toBe(150);
		expect((result.bill as unknown as { balanceDue: number }).balanceDue).toBe(0);

		expect(result.stay.id).toBe(stay.id);
		expect(result.stay.status).toBe(StayStatus.CHECKED_OUT);
		expect(result.stay.checkOutAt).toBeInstanceOf(Date);

		expect(result.orders).toHaveLength(0);
	});

	it("checks out a stay with unbilled CHARGE_TO_ROOM orders", async () => {
		const customer = await createCustomer(customerInput);
		const stay = await createStay({ ...stayInput, customerId: customer.id });
		if (!stay) throw new Error("createStay returned null");
		const dish = await createCatalogItem(dishInput);

		const order = await createServiceOrder({
			category: Category.DINING,
			customerId: customer.id,
			stayId: stay.id,
			billingMode: BillingMode.CHARGE_TO_ROOM,
			items: [{ itemId: dish.id, quantity: 2, discountAmount: 0 }],
		});

		const result = await checkoutStay(stay.id);

		expect(result.bill.lines).toHaveLength(2);
		expect(result.bill.lines[0].lineType).toBe(LineType.ROOM);
		expect(result.bill.lines[1].lineType).toBe(LineType.SERVICE);
		expect(result.bill.lines[1].itemName).toBe("Margherita Pizza");
		expect(result.bill.lines[1].quantity).toBe(2);
		expect(result.bill.lines[1].lineTotal).toBe(25);
		expect(result.bill.subtotal).toBe(175); // 150 + 25
		expect(result.bill.grandTotal).toBe(175);

		expect(result.orders).toHaveLength(1);
		expect(result.orders[0]).toBe(order.id);

		// Verify the order was marked as billed and completed
		const { getServiceOrderById } = await import("@services/service-order.service");
		const updatedOrder = await getServiceOrderById(order.id);
		expect(updatedOrder).not.toBeNull();
		expect(updatedOrder!.billId!.toString()).toBe(result.bill.id);
		expect(updatedOrder?.status).toBe(OrderStatus.COMPLETED);
	});

	it("applies service charge and tax", async () => {
		const customer = await createCustomer(customerInput);
		const stay = await createStay({ ...stayInput, customerId: customer.id });
		if (!stay) throw new Error("createStay returned null");

		await updateSettings({ serviceChargePercentage: 10, taxPercentage: 5 });

		const result = await checkoutStay(stay.id);

		// subtotal = 150, serviceCharge = 15, tax = (150 + 15) * 5% = 8.25, grandTotal = 173.25
		expect(result.bill.subtotal).toBe(150);
		expect(result.bill.serviceCharge).toBe(15);
		expect(result.bill.taxAmount).toBe(8.25);
		expect(result.bill.grandTotal).toBe(173.25);
	});

	it("carries over advance payments to the bill", async () => {
		const customer = await createCustomer(customerInput);
		const stay = await createStay({ ...stayInput, customerId: customer.id });
		if (!stay) throw new Error("createStay returned null");

		await addAdvancePayment(stay.id, {
			method: PaymentMethod.CASH,
			amount: 50,
			referenceNo: "RCPT-001",
		});

		const result = await checkoutStay(stay.id);

		expect(result.bill.payments).toHaveLength(2);
		// Advance payment carried over + balance due collected at checkout.
		expect(result.bill.payments[0]).toMatchObject({
			paymentType: "ADVANCE",
			method: PaymentMethod.CASH,
			amount: 50,
			referenceNo: "RCPT-001",
		});
		expect(result.bill.payments[1]).toMatchObject({
			paymentType: PaymentType.BILL_PAYMENT,
			method: PaymentMethod.CASH,
			amount: 100,
		});
		expect(result.bill.amountPaid).toBe(150);
		expect((result.bill as unknown as { balanceDue: number }).balanceDue).toBe(0);
		expect(result.bill.status).toBe("PAID");
	});

	it("throws when the stay does not exist", async () => {
		await expect(checkoutStay("000000000000000000000000")).rejects.toThrow("Stay not found");
	});

	it("throws when the stay is not checked in", async () => {
		const customer = await createCustomer(customerInput);
		const stay = await createStay({ ...stayInput, customerId: customer.id });
		if (!stay) throw new Error("createStay returned null");
		await getTestRepo(Stay).update({ id: stay.id }, { status: StayStatus.CHECKED_OUT });

		await expect(checkoutStay(stay.id)).rejects.toThrow("Only checked-in stays can be checked out");
	});

	it("skips cancelled items in service orders", async () => {
		const customer = await createCustomer(customerInput);
		const stay = await createStay({ ...stayInput, customerId: customer.id });
		if (!stay) throw new Error("createStay returned null");
		const dish = await createCatalogItem(dishInput);

		const order = await createServiceOrder({
			category: Category.DINING,
			customerId: customer.id,
			stayId: stay.id,
			billingMode: BillingMode.CHARGE_TO_ROOM,
			items: [
				{ itemId: dish.id, quantity: 1, discountAmount: 0 },
				{ itemId: dish.id, quantity: 1, discountAmount: 0 },
			],
		});

		// Cancel the first item
		const { cancelServiceOrderItem } = await import("@services/service-order.service");
		await cancelServiceOrderItem(order.id, order.items[0].id);

		const result = await checkoutStay(stay.id);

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
		const stay1 = await createStay({ ...stayInput, customerId: customer.id, roomNumber: "101" });
		if (!stay1) throw new Error("createStay returned null");
		const stay2 = await createStay({ ...stayInput, customerId: customer.id, roomNumber: "102" });
		if (!stay2) throw new Error("createStay returned null");

		const result1 = await checkoutStay(stay1.id);
		const result2 = await checkoutStay(stay2.id);

		expect(result2.bill.billNo).toBe(
			result1.bill.billNo.replace(/\d+$/, (n) => String(Number(n) + 1).padStart(4, "0")),
		);
	});
});
