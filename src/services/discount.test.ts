import { Stay } from "@entities/stay.entity";
import { addPayment, createServiceBill, getBillById } from "@services/bill.service";
import { createCatalogItem } from "@services/catalog-item.service";
import { checkoutStay } from "@services/checkout.service";
import { createCustomer } from "@services/customer.service";
import { getMonthlyReport } from "@services/report.service";
import { createServiceOrder, updateOrderItem } from "@services/service-order.service";
import { createStay } from "@services/stay.service";
import { getTestRepo } from "@test/setup";
import { Category, DiscountType, DishType, LineType, PaymentMethod, PaymentType } from "@types";
import { resolveLineDiscount } from "@utils";
import { describe, expect, it } from "vitest";

const customerInput = {
	fullName: "Jane Roe",
	phone: "+1 555-0199",
	email: "jane@example.com",
	nicPassport: "CD1234567",
	nationality: "American",
	address: "1 Main St",
};

const dishInput = {
	category: Category.DINING as const,
	name: "Pasta",
	description: "Pasta",
	price: 1000,
	active: true,
	dishType: DishType.MAIN,
	isVegetarian: true,
	spiceLevel: 1,
	image: "",
};

describe("line discounts", () => {
	describe("resolveLineDiscount", () => {
		it("resolves amount and percent discounts", () => {
			expect(resolveLineDiscount(1000, 2, { discountType: DiscountType.AMOUNT, discountValue: 250 })).toMatchObject({
				discountAmount: 250,
				lineTotal: 1750,
			});
			expect(resolveLineDiscount(1000, 2, { discountType: DiscountType.PERCENT, discountValue: 15 })).toMatchObject({
				discountAmount: 300,
				lineTotal: 1700,
			});
		});

		it("caps discounts at the gross amount and rejects invalid values", () => {
			expect(resolveLineDiscount(1000, 1, { discountType: DiscountType.AMOUNT, discountValue: 5000 })).toMatchObject({
				discountAmount: 1000,
				lineTotal: 0,
			});
			expect(() => resolveLineDiscount(1000, 1, { discountType: DiscountType.PERCENT, discountValue: 150 })).toThrow(
				"Discount percentage cannot exceed 100%",
			);
			expect(() => resolveLineDiscount(1000, 1, { discountType: DiscountType.AMOUNT, discountValue: -5 })).toThrow(
				"Discount cannot be negative",
			);
		});
	});

	it("applies a percent discount from order item through service bill to reports", async () => {
		const customer = await createCustomer(customerInput);
		const dish = await createCatalogItem(dishInput);

		const order = await createServiceOrder({
			category: Category.DINING,
			billMode: { type: "customer_buy", paymentMethod: PaymentMethod.CASH, customerId: customer.id },
			items: [{ itemId: dish.id, quantity: 2, discountType: DiscountType.PERCENT, discountValue: 20 }],
		});
		expect(order.items[0]).toMatchObject({
			discountType: DiscountType.PERCENT,
			discountValue: 20,
			discountAmount: 400,
			lineTotal: 1600,
		});

		const bill = await createServiceBill({ orderId: order.id });
		expect(bill.lines[0]).toMatchObject({
			discountType: DiscountType.PERCENT,
			discountValue: 20,
			discountAmount: 400,
			lineTotal: 1600,
		});
		expect(bill.grandTotal).toBe(1600);

		await addPayment({
			billId: bill.id,
			paymentType: PaymentType.BILL_PAYMENT,
			method: PaymentMethod.CASH,
			amount: 1600,
		});

		const now = new Date();
		const report = await getMonthlyReport({ year: now.getFullYear(), month: now.getMonth() + 1 });
		expect(report.totalEarnings).toBe(1600);
		expect(report.revenueByCategory.find((c) => c.category === Category.DINING)?.revenue).toBe(1600);
		expect(report.mostDemandedItems.dining[0]).toMatchObject({ quantity: 2, revenue: 1600 });
	});

	it("recalculates percent discount when order item quantity changes", async () => {
		const dish = await createCatalogItem(dishInput);
		const order = await createServiceOrder({
			category: Category.DINING,
			billMode: { type: "walk_in", paymentMethod: PaymentMethod.CASH },
			items: [{ itemId: dish.id, quantity: 1, discountType: DiscountType.PERCENT, discountValue: 10 }],
		});
		const updated = await updateOrderItem(order.id, order.items[0].id, { quantity: 3 });
		expect(updated?.items[0]).toMatchObject({ discountAmount: 300, lineTotal: 2700 });
	});

	it("applies a room discount on checkout without changing Stay.roomChargeTotal", async () => {
		const customer = await createCustomer(customerInput);
		const stay = await createStay({
			customerId: customer.id,
			roomNumber: "101",
			roomChargeTotal: 10000,
		});
		if (!stay) throw new Error("createStay returned null");

		const result = await checkoutStay(stay.id, {
			roomDiscountType: DiscountType.PERCENT,
			roomDiscountValue: 15,
		});
		const roomLine = result.bill.lines.find((line) => line.lineType === LineType.ROOM);
		expect(roomLine).toMatchObject({
			discountType: DiscountType.PERCENT,
			discountValue: 15,
			discountAmount: 1500,
			lineTotal: 8500,
		});
		expect(result.bill.grandTotal).toBe(8500);

		const persistedStay = await getTestRepo(Stay).findOneBy({ id: stay.id });
		expect(persistedStay?.roomChargeTotal).toBe(10000);

		const persistedBill = await getBillById(result.bill.id);
		expect(persistedBill?.lines[0].discountAmount).toBe(1500);
	});

	it("resolves DTO validation errors for percent discounts above 100", async () => {
		const { serviceOrderCreateRequestDto } = await import("@dto/service-order.dto");
		const parsed = serviceOrderCreateRequestDto.safeParse({
			category: Category.DINING,
			billMode: { type: "walk_in", paymentMethod: PaymentMethod.CASH },
			items: [{ itemId: "000000000000000000000000", discountType: DiscountType.PERCENT, discountValue: 120 }],
		});
		expect(parsed.success).toBe(false);
	});
});
