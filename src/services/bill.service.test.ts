import type { CatalogItemCreateRequest } from "@dto/catalog-item.dto";
import { num } from "@models/common";
import { addPayment, createServiceBill, getBillById, getBills, voidBill } from "@services/bill.service";
import { createCatalogItem } from "@services/catalog-item.service";
import { createCustomer } from "@services/customer.service";
import { createServiceOrder } from "@services/service-order.service";
import { createStay } from "@services/stay.service";
import {
	BillingMode,
	BillSortBy,
	BillStatus,
	BillType,
	Category,
	CustomerType,
	DishType,
	OrderStatus,
	PaymentMethod,
	PaymentType,
	SortOrder,
} from "@types";
import { beforeEach, describe, expect, it } from "vitest";

const customerInput = {
	fullName: "John Doe",
	phone: "+1 555-0100",
	email: "john.doe@example.com",
	nicPassport: "AB1234567",
	nationality: "American",
	address: "123 Main Street",
	customerType: CustomerType.WALK_IN,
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

describe("bill service", () => {
	describe("createServiceBill", () => {
		it("creates a SERVICE bill from a PAY_NOW order and marks it completed", async () => {
			const customer = await createCustomer(customerInput);
			const dish = await createCatalogItem(dishInput);

			const order = await createServiceOrder({
				category: Category.DINING,
				customerId: customer._id.toString(),
				billingMode: BillingMode.PAY_NOW,
				items: [{ itemId: dish._id.toString(), quantity: 2, discountAmount: 0 }],
			});

			const bill = await createServiceBill({ orderId: order._id.toString() });

			expect(bill._id).toBeDefined();
			expect(bill.billNo).toMatch(/^INV-\d{4}$/);
			expect(bill.billType).toBe(BillType.SERVICE);
			expect(bill.customerId!.toString()).toBe(customer._id.toString());
			expect(bill.customerName).toBe("John Doe");
			expect(bill.status).toBe(BillStatus.OPEN);
			expect(bill.lines).toHaveLength(1);
			expect(bill.lines[0].lineType).toBe("SERVICE");
			expect(bill.lines[0].itemName).toBe("Margherita Pizza");
			expect(bill.lines[0].quantity).toBe(2);
			expect(bill.lines[0].unitPrice).toBe(12.5);
			expect(bill.lines[0].lineTotal).toBe(25);
			expect(bill.subtotal).toBe(25);
			expect(bill.grandTotal).toBe(25);
			expect(bill.issuedAt).toBeInstanceOf(Date);
		});

		it("links the bill to the order and marks the order completed", async () => {
			const customer = await createCustomer(customerInput);
			const dish = await createCatalogItem(dishInput);

			const order = await createServiceOrder({
				category: Category.DINING,
				customerId: customer._id.toString(),
				billingMode: BillingMode.PAY_NOW,
				items: [{ itemId: dish._id.toString(), quantity: 1, discountAmount: 0 }],
			});

			await createServiceBill({ orderId: order._id.toString() });

			// Re-fetch the order to verify it was updated
			const { getServiceOrderById } = await import("@services/service-order.service");
			const updatedOrder = await getServiceOrderById(order._id.toString());
			expect(updatedOrder).not.toBeNull();
			expect(updatedOrder!.billId!.toString()).toBeDefined();
			expect(updatedOrder?.status).toBe(OrderStatus.COMPLETED);
			expect(updatedOrder?.completedAt).toBeInstanceOf(Date);
		});

		it("throws when the order does not exist", async () => {
			await expect(createServiceBill({ orderId: "000000000000000000000000" })).rejects.toThrow(
				"Service order not found",
			);
		});

		it("throws when the order is not PAY_NOW", async () => {
			const customer = await createCustomer(customerInput);
			const stay = await createStay({ ...stayInput, customerId: customer._id.toString() });
			if (!stay) throw new Error("createStay returned null");
			const dish = await createCatalogItem(dishInput);

			const order = await createServiceOrder({
				category: Category.DINING,
				customerId: customer._id.toString(),
				stayId: stay._id.toString(),
				billingMode: BillingMode.CHARGE_TO_ROOM,
				items: [{ itemId: dish._id.toString(), quantity: 1, discountAmount: 0 }],
			});

			await expect(createServiceBill({ orderId: order._id.toString() })).rejects.toThrow(
				"Only PAY_NOW orders can be billed as a SERVICE bill",
			);
		});

		it("throws when the order has already been billed", async () => {
			const customer = await createCustomer(customerInput);
			const dish = await createCatalogItem(dishInput);

			const order = await createServiceOrder({
				category: Category.DINING,
				customerId: customer._id.toString(),
				billingMode: BillingMode.PAY_NOW,
				items: [{ itemId: dish._id.toString(), quantity: 1, discountAmount: 0 }],
			});

			await createServiceBill({ orderId: order._id.toString() });

			await expect(createServiceBill({ orderId: order._id.toString() })).rejects.toThrow(
				"This order has already been billed",
			);
		});

		it("generates sequential bill numbers", async () => {
			const customer = await createCustomer(customerInput);
			const dish = await createCatalogItem(dishInput);

			const order1 = await createServiceOrder({
				category: Category.DINING,
				customerId: customer._id.toString(),
				billingMode: BillingMode.PAY_NOW,
				items: [{ itemId: dish._id.toString(), quantity: 1, discountAmount: 0 }],
			});
			const bill1 = await createServiceBill({ orderId: order1._id.toString() });

			const order2 = await createServiceOrder({
				category: Category.DINING,
				customerId: customer._id.toString(),
				billingMode: BillingMode.PAY_NOW,
				items: [{ itemId: dish._id.toString(), quantity: 1, discountAmount: 0 }],
			});
			const bill2 = await createServiceBill({ orderId: order2._id.toString() });

			expect(bill2.billNo).toBe(bill1.billNo.replace(/\d+$/, (n) => String(Number(n) + 1).padStart(4, "0")));
		});
	});

	describe("getBillById", () => {
		it("returns the bill when it exists", async () => {
			const customer = await createCustomer(customerInput);
			const dish = await createCatalogItem(dishInput);
			const order = await createServiceOrder({
				category: Category.DINING,
				customerId: customer._id.toString(),
				billingMode: BillingMode.PAY_NOW,
				items: [{ itemId: dish._id.toString(), quantity: 1, discountAmount: 0 }],
			});
			const created = await createServiceBill({ orderId: order._id.toString() });

			const bill = await getBillById(created._id.toString());

			expect(bill).not.toBeNull();
			expect(bill?._id.toString()).toBe(created._id.toString());
			expect(bill?.billNo).toBe(created.billNo);
		});

		it("returns null when the bill does not exist", async () => {
			const bill = await getBillById("000000000000000000000000");

			expect(bill).toBeNull();
		});
	});

	describe("addPayment", () => {
		it("adds a payment to an OPEN bill and updates status", async () => {
			const customer = await createCustomer(customerInput);
			const dish = await createCatalogItem(dishInput);
			const order = await createServiceOrder({
				category: Category.DINING,
				customerId: customer._id.toString(),
				billingMode: BillingMode.PAY_NOW,
				items: [{ itemId: dish._id.toString(), quantity: 1, discountAmount: 0 }],
			});
			const bill = await createServiceBill({ orderId: order._id.toString() });

			const updated = await addPayment({
				billId: bill._id.toString(),
				paymentType: PaymentType.BILL_PAYMENT,
				method: PaymentMethod.CASH,
				amount: 25,
				referenceNo: "RCPT-001",
			});

			expect(updated).not.toBeNull();
			expect(updated.payments).toHaveLength(1);
			expect(updated.payments[0]).toMatchObject({
				paymentType: PaymentType.BILL_PAYMENT,
				method: PaymentMethod.CASH,
				amount: 25,
				referenceNo: "RCPT-001",
			});
			expect(updated.status).toBe(BillStatus.PAID);
			expect(updated.amountPaid).toBe(25);
			expect((updated as unknown as { balanceDue: number }).balanceDue).toBe(0);
		});

		it("partially pays a bill", async () => {
			const customer = await createCustomer(customerInput);
			const dish = await createCatalogItem(dishInput);
			const order = await createServiceOrder({
				category: Category.DINING,
				customerId: customer._id.toString(),
				billingMode: BillingMode.PAY_NOW,
				items: [{ itemId: dish._id.toString(), quantity: 2, discountAmount: 0 }],
			});
			const bill = await createServiceBill({ orderId: order._id.toString() }); // grandTotal = 25

			await addPayment({
				billId: bill._id.toString(),
				paymentType: PaymentType.BILL_PAYMENT,
				method: PaymentMethod.CASH,
				amount: 10,
			});

			const updated = await getBillById(bill._id.toString());
			expect(updated?.status).toBe(BillStatus.PARTIALLY_PAID);
			expect(num(updated?.amountPaid)).toBe(10);
			expect((updated as unknown as { balanceDue: number }).balanceDue).toBe(15);
		});

		it("throws when the bill does not exist", async () => {
			await expect(
				addPayment({
					billId: "000000000000000000000000",
					paymentType: PaymentType.BILL_PAYMENT,
					method: PaymentMethod.CASH,
					amount: 10,
				}),
			).rejects.toThrow("Bill not found");
		});

		it("throws when the bill is voided", async () => {
			const customer = await createCustomer(customerInput);
			const dish = await createCatalogItem(dishInput);
			const order = await createServiceOrder({
				category: Category.DINING,
				customerId: customer._id.toString(),
				billingMode: BillingMode.PAY_NOW,
				items: [{ itemId: dish._id.toString(), quantity: 1, discountAmount: 0 }],
			});
			const bill = await createServiceBill({ orderId: order._id.toString() });
			await voidBill(bill._id.toString());

			await expect(
				addPayment({
					billId: bill._id.toString(),
					paymentType: PaymentType.BILL_PAYMENT,
					method: PaymentMethod.CASH,
					amount: 10,
				}),
			).rejects.toThrow("Cannot add a payment to a voided bill");
		});
	});

	describe("voidBill", () => {
		it("voids an OPEN bill", async () => {
			const customer = await createCustomer(customerInput);
			const dish = await createCatalogItem(dishInput);
			const order = await createServiceOrder({
				category: Category.DINING,
				customerId: customer._id.toString(),
				billingMode: BillingMode.PAY_NOW,
				items: [{ itemId: dish._id.toString(), quantity: 1, discountAmount: 0 }],
			});
			const bill = await createServiceBill({ orderId: order._id.toString() });

			const voided = await voidBill(bill._id.toString());

			expect(voided).not.toBeNull();
			expect(voided?.status).toBe(BillStatus.VOID);
		});

		it("returns null when the bill does not exist", async () => {
			const voided = await voidBill("000000000000000000000000");

			expect(voided).toBeNull();
		});

		it("is idempotent - voiding an already voided bill returns it", async () => {
			const customer = await createCustomer(customerInput);
			const dish = await createCatalogItem(dishInput);
			const order = await createServiceOrder({
				category: Category.DINING,
				customerId: customer._id.toString(),
				billingMode: BillingMode.PAY_NOW,
				items: [{ itemId: dish._id.toString(), quantity: 1, discountAmount: 0 }],
			});
			const bill = await createServiceBill({ orderId: order._id.toString() });

			await voidBill(bill._id.toString());
			const voidedAgain = await voidBill(bill._id.toString());

			expect(voidedAgain).not.toBeNull();
			expect(voidedAgain?.status).toBe(BillStatus.VOID);
		});
	});

	describe("getBills", () => {
		beforeEach(async () => {
			const customer = await createCustomer(customerInput);
			const customerId = customer._id.toString();
			const stay = await createStay({ ...stayInput, customerId });
			if (!stay) throw new Error("createStay returned null");
			const stayId = stay._id.toString();
			const dish = await createCatalogItem(dishInput);

			// SERVICE bill from PAY_NOW order
			const order1 = await createServiceOrder({
				category: Category.DINING,
				customerId,
				billingMode: BillingMode.PAY_NOW,
				items: [{ itemId: dish._id.toString(), quantity: 1, discountAmount: 0 }],
			});
			await createServiceBill({ orderId: order1._id.toString() });

			// CHARGE_TO_ROOM order (not yet billed - no STAY bill yet)
			await createServiceOrder({
				category: Category.DINING,
				customerId,
				stayId,
				billingMode: BillingMode.CHARGE_TO_ROOM,
				items: [{ itemId: dish._id.toString(), quantity: 1, discountAmount: 0 }],
			});
		});

		it("returns all bills with pagination metadata", async () => {
			const result = await getBills();

			expect(result.data).toHaveLength(1);
			expect(result.total).toBe(1);
			expect(result.page).toBe(1);
			expect(result.limit).toBe(10);
			expect(result.totalPages).toBe(1);
		});

		it("paginates results", async () => {
			const customer = await createCustomer(customerInput);
			const dish = await createCatalogItem(dishInput);

			// Create a second bill
			const order2 = await createServiceOrder({
				category: Category.DINING,
				customerId: customer._id.toString(),
				billingMode: BillingMode.PAY_NOW,
				items: [{ itemId: dish._id.toString(), quantity: 1, discountAmount: 0 }],
			});
			await createServiceBill({ orderId: order2._id.toString() });

			const first = await getBills({ page: 1, limit: 1 });
			expect(first.data).toHaveLength(1);
			expect(first.total).toBe(2);
			expect(first.totalPages).toBe(2);

			const second = await getBills({ page: 2, limit: 1 });
			expect(second.data).toHaveLength(1);
			expect(second.total).toBe(2);
			expect(second.totalPages).toBe(2);
		});

		it("filters by billType", async () => {
			const service = await getBills({ where: { billType: BillType.SERVICE } });
			expect(service.data).toHaveLength(1);
			expect(service.data[0].billType).toBe(BillType.SERVICE);

			const stay = await getBills({ where: { billType: BillType.STAY } });
			expect(stay.data).toHaveLength(0);
		});

		it("filters by status", async () => {
			const open = await getBills({ where: { status: BillStatus.OPEN } });
			expect(open.data).toHaveLength(1);
			expect(open.data[0].status).toBe(BillStatus.OPEN);
		});

		it("filters by customerId", async () => {
			const customer = await createCustomer(customerInput);
			const dish = await createCatalogItem(dishInput);
			const order = await createServiceOrder({
				category: Category.DINING,
				customerId: customer._id.toString(),
				billingMode: BillingMode.PAY_NOW,
				items: [{ itemId: dish._id.toString(), quantity: 1, discountAmount: 0 }],
			});
			await createServiceBill({ orderId: order._id.toString() });

			const result = await getBills({ where: { customerId: customer._id.toString() } });

			expect(result.data).toHaveLength(1);
			expect(result.data[0].customerId!.toString()).toBe(customer._id.toString());
		});

		it("filters by search term across billNo, customerName, and notes", async () => {
			const byNo = await getBills({ search: "INV-0001" });
			expect(byNo.data).toHaveLength(1);

			const byName = await getBills({ search: "John" });
			expect(byName.data).toHaveLength(1);

			const none = await getBills({ search: "zzz" });
			expect(none.data).toHaveLength(0);
		});

		it("sorts by issuedAt descending when requested", async () => {
			const customer = await createCustomer(customerInput);
			const dish = await createCatalogItem(dishInput);

			const order2 = await createServiceOrder({
				category: Category.DINING,
				customerId: customer._id.toString(),
				billingMode: BillingMode.PAY_NOW,
				items: [{ itemId: dish._id.toString(), quantity: 1, discountAmount: 0 }],
			});
			await createServiceBill({ orderId: order2._id.toString() });

			const result = await getBills({
				sortBy: BillSortBy.ISSUED_AT,
				sortOrder: SortOrder.Desc,
			});

			expect(result.data[0].billNo).toBe("INV-0002");
			expect(result.data[1].billNo).toBe("INV-0001");
		});

		it("sorts by grandTotal ascending when requested", async () => {
			const customer = await createCustomer(customerInput);
			const dish = await createCatalogItem(dishInput);

			const order1 = await createServiceOrder({
				category: Category.DINING,
				customerId: customer._id.toString(),
				billingMode: BillingMode.PAY_NOW,
				items: [{ itemId: dish._id.toString(), quantity: 1, discountAmount: 0 }],
			});
			await createServiceBill({ orderId: order1._id.toString() }); // grandTotal = 12.5

			const order2 = await createServiceOrder({
				category: Category.DINING,
				customerId: customer._id.toString(),
				billingMode: BillingMode.PAY_NOW,
				items: [{ itemId: dish._id.toString(), quantity: 2, discountAmount: 0 }],
			});
			await createServiceBill({ orderId: order2._id.toString() }); // grandTotal = 25

			const result = await getBills({
				sortBy: BillSortBy.GRAND_TOTAL,
				sortOrder: SortOrder.Asc,
			});

			expect(result.data).toHaveLength(3);
			expect(num(result.data[0].grandTotal)).toBeLessThanOrEqual(num(result.data[1].grandTotal));
			expect(num(result.data[1].grandTotal)).toBeLessThanOrEqual(num(result.data[2].grandTotal));
			expect(num(result.data[0].grandTotal)).toBe(12.5);
			expect(num(result.data[2].grandTotal)).toBe(25);
		});
	});
});
