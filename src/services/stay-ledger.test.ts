import { ServiceOrder } from "@entities/service-order.entity";
import { Stay } from "@entities/stay.entity";
import { voidBill } from "@services/bill.service";
import { createCatalogItem } from "@services/catalog-item.service";
import { checkoutStay } from "@services/checkout.service";
import { createCustomer } from "@services/customer.service";
import { cancelServiceOrderItem, updateOrderItem } from "@services/service-order.service";
import { createStay } from "@services/stay.service";
import { getStayLedger } from "@services/stay-ledger.service";
import { getTestRepo } from "@test/setup";
import { BillingMode, Category, DishType, LineType, OrderItemStatus, OrderStatus, StayStatus } from "@types";
import { IsNull } from "typeorm";
import { describe, expect, it } from "vitest";

const customerInput = {
	fullName: "Kasun Perera",
	phone: "+94 77 111 2222",
	email: "kasun@example.com",
	nicPassport: "199011223344",
	nationality: "Sri Lankan",
	address: "Colombo",
};

const dishInput = {
	category: Category.DINING as const,
	name: "Fried Rice",
	description: "Fried rice",
	price: 1000,
	active: true,
	dishType: DishType.MAIN,
	isVegetarian: false,
	spiceLevel: 2,
	image: "",
};

describe("stay ledger and bill corrections", () => {
	it("shows live spending and lets staff remove or edit a wrong dish while the guest is in-house", async () => {
		const customer = await createCustomer(customerInput);
		const dish = await createCatalogItem(dishInput);
		const stay = await createStay({ customerId: customer.id, roomNumber: "201", roomChargeTotal: 20000 });
		if (!stay) throw new Error("createStay returned null");

		const orderRepo = getTestRepo(ServiceOrder);
		const order = await orderRepo.save(
			orderRepo.create({
				id: "a".repeat(24),
				orderNo: "ORD-TEST-1",
				category: Category.DINING,
				billingMode: BillingMode.CHARGE_TO_ROOM,
				customerId: customer.id,
				stayId: stay.id,
				status: OrderStatus.COMPLETED,
				items: [
					{
						id: "b".repeat(24),
						itemId: dish.id,
						code: dish.code,
						name: dish.name,
						category: dish.category,
						quantity: 2,
						unitPrice: dish.price,
						discountAmount: 0,
						lineTotal: 2000,
						status: OrderItemStatus.SERVED,
					},
				],
			}),
		);

		const ledger = await getStayLedger(stay.id);
		expect(ledger?.canEdit).toBe(true);
		expect(ledger?.lines).toHaveLength(2);
		expect(ledger?.lines[1]).toMatchObject({ description: "Fried Rice", editable: true, lineTotal: 2000 });
		expect(ledger?.subtotal).toBe(22000);

		await updateOrderItem(order.id, order.items[0].id, { quantity: 1 });
		const afterEdit = await getStayLedger(stay.id);
		expect(afterEdit?.subtotal).toBe(21000);

		await cancelServiceOrderItem(order.id, order.items[0].id);
		const afterRemove = await getStayLedger(stay.id);
		expect(afterRemove?.lines).toHaveLength(1);
		expect(afterRemove?.subtotal).toBe(20000);
	});

	it("shows finalized bill lines for a checked-out guest and supports void/reopen/re-issue", async () => {
		const customer = await createCustomer(customerInput);
		const dish = await createCatalogItem(dishInput);
		const stay = await createStay({ customerId: customer.id, roomNumber: "202", roomChargeTotal: 30000 });
		if (!stay) throw new Error("createStay returned null");

		const orderRepo = getTestRepo(ServiceOrder);
		await orderRepo.save(
			orderRepo.create({
				id: "c".repeat(24),
				orderNo: "ORD-TEST-2",
				category: Category.DINING,
				billingMode: BillingMode.CHARGE_TO_ROOM,
				customerId: customer.id,
				stayId: stay.id,
				status: OrderStatus.COMPLETED,
				items: [
					{
						id: "d".repeat(24),
						itemId: dish.id,
						code: dish.code,
						name: dish.name,
						category: dish.category,
						quantity: 1,
						unitPrice: dish.price,
						discountAmount: 0,
						lineTotal: 1000,
						status: OrderItemStatus.SERVED,
					},
				],
			}),
		);

		const checkout = await checkoutStay(stay.id);
		const finalized = await getStayLedger(stay.id);
		expect(finalized?.canEdit).toBe(false);
		expect(finalized?.activeBillId).toBe(checkout.bill.id);
		expect(finalized?.lines.find((l) => l.category === LineType.ROOM)?.lineTotal).toBe(30000);
		expect(finalized?.subtotal).toBe(31000);

		const voided = await voidBill(checkout.bill.id);
		expect(voided?.status).toBe("VOID");

		const reopenedStay = await getTestRepo(Stay).findOneBy({ id: stay.id });
		expect(reopenedStay?.status).toBe(StayStatus.CHECKED_IN);
		expect(reopenedStay?.checkOutAt).toBeNull();

		// Unlinked orders must be discoverable by IsNull() so re-checkout includes them.
		const unlinked = await orderRepo.find({ where: { stayId: stay.id, billId: IsNull() } });
		expect(unlinked).toHaveLength(1);

		const reopenedLedger = await getStayLedger(stay.id);
		expect(reopenedLedger?.canEdit).toBe(true);
		expect(reopenedLedger?.lines[1].editable).toBe(true);

		// Remove the wrong dish and re-issue the stay bill.
		await cancelServiceOrderItem(unlinked[0].id, unlinked[0].items[0].id);
		const reissued = await checkoutStay(stay.id);
		expect(reissued.bill.id).not.toBe(checkout.bill.id);
		expect(reissued.bill.subtotal).toBe(30000);
	});
});
