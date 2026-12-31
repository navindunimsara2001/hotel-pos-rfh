import type { CatalogItemCreateRequest } from "@dto/catalog-item.dto";
import { ServiceOrder } from "@entities/service-order.entity";
import { createCatalogItem } from "@services/catalog-item.service";
import { createCustomer } from "@services/customer.service";
import {
	addOrderItems,
	cancelServiceOrder,
	cancelServiceOrderItem,
	createServiceOrder,
	getServiceOrderById,
	getServiceOrders,
	updateOrderItem,
	updateOrderStatus,
} from "@services/service-order.service";
import { createStay } from "@services/stay.service";
import { getTestRepo } from "@test/setup";
import {
	BillingMode,
	Category,
	DishType,
	OrderItemStatus,
	OrderStatus,
	PaymentMethod,
	ServiceOrderSortBy,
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

const tourInput: CatalogItemCreateRequest = {
	category: Category.TOUR,
	name: "City Walking Tour",
	description: "Guided tour of the old town",
	price: 25.0,
	active: true,
	durationHours: 3,
	maxParticipants: 15,
	pickupIncluded: false,
	meetingPoint: "Hotel lobby",
	image: "",
};

const massageInput: CatalogItemCreateRequest = {
	category: Category.MASSAGE,
	name: "Swedish Massage",
	description: "Relaxing full body massage",
	price: 60.0,
	active: true,
	durationMinutes: 60,
	therapyType: "Swedish",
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

describe("service-order service", () => {
	describe("createServiceOrder", () => {
		it("creates a PAY_NOW dining order and generates an order number", async () => {
			const customer = await createCustomer(customerInput);
			const dish = await createCatalogItem(dishInput);

			const order = await createServiceOrder({
				category: Category.DINING,
				billMode: { type: "customer_buy", paymentMethod: PaymentMethod.CASH, customerId: customer.id },
				items: [{ itemId: dish.id, quantity: 2, discountAmount: 0 }],
			});

			expect(order.id).toBeDefined();
			expect(order.orderNo).toMatch(/^ORD-\d{8}-\d{4}$/);
			expect(order.category).toBe(Category.DINING);
			expect(order.billingMode).toBe(BillingMode.PAY_NOW);
			expect(order.status).toBe(OrderStatus.PENDING);
			expect(order.items).toHaveLength(1);
			expect(order.items[0].name).toBe("Margherita Pizza");
			expect(order.items[0].unitPrice).toBe(12.5);
			expect(order.items[0].lineTotal).toBe(25);
			expect(order.items[0].status).toBe(OrderItemStatus.ORDERED);
			expect(order.createdAt).toBeInstanceOf(Date);
		});

		it("creates a CHARGE_TO_ROOM tour order linked to a stay", async () => {
			const customer = await createCustomer(customerInput);
			const stay = await createStay({ ...stayInput, customerId: customer.id });
			if (!stay) throw new Error("createStay returned null");
			const tour = await createCatalogItem(tourInput);

			const order = await createServiceOrder({
				category: Category.TOUR,
				billMode: { type: "room_charge", stayId: stay.id },
				items: [{ itemId: tour.id, quantity: 1, discountAmount: 0 }],
			});

			expect(order.orderNo).toMatch(/^ORD-\d{8}-\d{4}$/);
			expect(order.category).toBe(Category.TOUR);
			expect(order.billingMode).toBe(BillingMode.CHARGE_TO_ROOM);
			expect(order.stayId!.toString()).toBe(stay.id);
			expect(order.items[0].name).toBe("City Walking Tour");
			expect(order.items[0].unitPrice).toBe(25);
		});

		it("creates a massage order with multiple items", async () => {
			const customer = await createCustomer(customerInput);
			const massage = await createCatalogItem(massageInput);

			const order = await createServiceOrder({
				category: Category.MASSAGE,
				billMode: { type: "customer_buy", paymentMethod: PaymentMethod.CASH, customerId: customer.id },
				items: [
					{ itemId: massage.id, quantity: 2, discountAmount: 10 },
					{ itemId: massage.id, quantity: 1, discountAmount: 0 },
				],
			});

			expect(order.items).toHaveLength(2);
			expect(order.items[0].lineTotal).toBe(110); // 2 * 60 - 10
			expect(order.items[1].lineTotal).toBe(60);
		});

		it("throws when the catalog item is not found or inactive", async () => {
			const customer = await createCustomer(customerInput);

			await expect(
				createServiceOrder({
					category: Category.DINING,
					billMode: { type: "customer_buy", paymentMethod: PaymentMethod.CASH, customerId: customer.id },
					items: [{ itemId: "000000000000000000000000", quantity: 1, discountAmount: 0 }],
				}),
			).rejects.toThrow("Catalog item not found or inactive");
		});

		it("throws when the stay does not exist for CHARGE_TO_ROOM", async () => {
			const dish = await createCatalogItem(dishInput);

			await expect(
				createServiceOrder({
					category: Category.DINING,
					billMode: { type: "room_charge", stayId: "000000000000000000000000" },
					items: [{ itemId: dish.id, quantity: 1, discountAmount: 0 }],
				}),
			).rejects.toThrow("Stay not found");
		});

		it("throws when the customer does not exist", async () => {
			const dish = await createCatalogItem(dishInput);

			await expect(
				createServiceOrder({
					category: Category.DINING,
					billMode: { type: "customer_buy", paymentMethod: PaymentMethod.CASH, customerId: "000000000000000000000000" },
					items: [{ itemId: dish.id, quantity: 1, discountAmount: 0 }],
				}),
			).rejects.toThrow("Customer not found");
		});

		it("generates sequential order numbers", async () => {
			const customer = await createCustomer(customerInput);
			const dish = await createCatalogItem(dishInput);

			const first = await createServiceOrder({
				category: Category.DINING,
				billMode: { type: "customer_buy", paymentMethod: PaymentMethod.CASH, customerId: customer.id },
				items: [{ itemId: dish.id, quantity: 1, discountAmount: 0 }],
			});
			const second = await createServiceOrder({
				category: Category.DINING,
				billMode: { type: "customer_buy", paymentMethod: PaymentMethod.CASH, customerId: customer.id },
				items: [{ itemId: dish.id, quantity: 1, discountAmount: 0 }],
			});

			expect(second.orderNo).toBe(first.orderNo.replace(/\d+$/, (n) => String(Number(n) + 1).padStart(4, "0")));
		});
	});

	describe("getServiceOrderById", () => {
		it("returns the order when it exists", async () => {
			const customer = await createCustomer(customerInput);
			const dish = await createCatalogItem(dishInput);
			const created = await createServiceOrder({
				category: Category.DINING,
				billMode: { type: "customer_buy", paymentMethod: PaymentMethod.CASH, customerId: customer.id },
				items: [{ itemId: dish.id, quantity: 1, discountAmount: 0 }],
			});

			const order = await getServiceOrderById(created.id);

			expect(order).not.toBeNull();
			expect(order?.id).toBe(created.id);
			expect(order?.orderNo).toBe(created.orderNo);
			expect(order?.category).toBe(Category.DINING);
		});

		it("returns null when the order does not exist", async () => {
			const order = await getServiceOrderById("000000000000000000000000");

			expect(order).toBeNull();
		});
	});

	describe("updateOrderStatus", () => {
		it("advances a pending order to completed and sets completedAt", async () => {
			const customer = await createCustomer(customerInput);
			const dish = await createCatalogItem(dishInput);
			const created = await createServiceOrder({
				category: Category.DINING,
				billMode: { type: "customer_buy", paymentMethod: PaymentMethod.CASH, customerId: customer.id },
				items: [{ itemId: dish.id, quantity: 1, discountAmount: 0 }],
			});

			const updated = await updateOrderStatus(created.id, OrderStatus.COMPLETED);

			expect(updated).not.toBeNull();
			expect(updated?.id).toBe(created.id);
			expect(updated?.status).toBe(OrderStatus.COMPLETED);
			expect(updated?.completedAt).toBeInstanceOf(Date);
		});

		it("returns null when the order does not exist", async () => {
			const updated = await updateOrderStatus("000000000000000000000000", OrderStatus.COMPLETED);

			expect(updated).toBeNull();
		});

		it("rejects moving to cancelled", async () => {
			const customer = await createCustomer(customerInput);
			const dish = await createCatalogItem(dishInput);
			const created = await createServiceOrder({
				category: Category.DINING,
				billMode: { type: "customer_buy", paymentMethod: PaymentMethod.CASH, customerId: customer.id },
				items: [{ itemId: dish.id, quantity: 1, discountAmount: 0 }],
			});

			await expect(updateOrderStatus(created.id, OrderStatus.CANCELLED)).rejects.toThrow(
				"Use cancelServiceOrder to cancel an order",
			);
		});
	});

	describe("cancelServiceOrderItem", () => {
		it("cancels an item in an order", async () => {
			const customer = await createCustomer(customerInput);
			const dish = await createCatalogItem(dishInput);
			const created = await createServiceOrder({
				category: Category.DINING,
				billMode: { type: "customer_buy", paymentMethod: PaymentMethod.CASH, customerId: customer.id },
				items: [
					{ itemId: dish.id, quantity: 1, discountAmount: 0 },
					{ itemId: dish.id, quantity: 1, discountAmount: 0 },
				],
			});

			const itemId = created.items[0].id;
			const updated = await cancelServiceOrderItem(created.id, itemId);

			expect(updated).not.toBeNull();
			const cancelledItem = updated?.items.find((i) => i.id === itemId);
			expect(cancelledItem?.status).toBe(OrderItemStatus.CANCELLED);
			const activeItem = updated?.items.find((i) => i.id !== itemId);
			expect(activeItem?.status).toBe(OrderItemStatus.ORDERED);
		});

		it("returns null when the order does not exist", async () => {
			const updated = await cancelServiceOrderItem("000000000000000000000000", "000000000000000000000000");

			expect(updated).toBeNull();
		});

		it("returns null when the item does not exist in the order", async () => {
			const customer = await createCustomer(customerInput);
			const dish = await createCatalogItem(dishInput);
			const created = await createServiceOrder({
				category: Category.DINING,
				billMode: { type: "customer_buy", paymentMethod: PaymentMethod.CASH, customerId: customer.id },
				items: [{ itemId: dish.id, quantity: 1, discountAmount: 0 }],
			});

			const updated = await cancelServiceOrderItem(created.id, "000000000000000000000000");

			expect(updated).toBeNull();
		});
	});

	describe("cancelServiceOrder", () => {
		it("cancels an existing unbilled order", async () => {
			const customer = await createCustomer(customerInput);
			const dish = await createCatalogItem(dishInput);
			const created = await createServiceOrder({
				category: Category.DINING,
				billMode: { type: "customer_buy", paymentMethod: PaymentMethod.CASH, customerId: customer.id },
				items: [{ itemId: dish.id, quantity: 1, discountAmount: 0 }],
			});

			const cancelled = await cancelServiceOrder(created.id);

			expect(cancelled).not.toBeNull();
			expect(cancelled?.status).toBe(OrderStatus.CANCELLED);
		});

		it("returns null when the order does not exist", async () => {
			const cancelled = await cancelServiceOrder("000000000000000000000000");

			expect(cancelled).toBeNull();
		});

		it("throws when the order has already been billed", async () => {
			const customer = await createCustomer(customerInput);
			const dish = await createCatalogItem(dishInput);
			const created = await createServiceOrder({
				category: Category.DINING,
				billMode: { type: "customer_buy", paymentMethod: PaymentMethod.CASH, customerId: customer.id },
				items: [{ itemId: dish.id, quantity: 1, discountAmount: 0 }],
			});

			await getTestRepo(ServiceOrder).update({ id: created.id }, { billId: "000000000000000000000001" });

			await expect(cancelServiceOrder(created.id)).rejects.toThrow(
				"This order is already billed and can no longer be changed",
			);
		});
	});

	describe("addOrderItems", () => {
		it("adds items to an existing unbilled order", async () => {
			const customer = await createCustomer(customerInput);
			const dish = await createCatalogItem(dishInput);
			const created = await createServiceOrder({
				category: Category.DINING,
				billMode: { type: "customer_buy", paymentMethod: PaymentMethod.CASH, customerId: customer.id },
				items: [{ itemId: dish.id, quantity: 1, discountAmount: 0 }],
			});

			const updated = await addOrderItems(created.id, {
				items: [{ itemId: dish.id, quantity: 2, discountAmount: 0 }],
			});

			expect(updated).not.toBeNull();
			expect(updated?.items).toHaveLength(2);
		});

		it("returns null when the order does not exist", async () => {
			const updated = await addOrderItems("000000000000000000000000", {
				items: [{ itemId: "000000000000000000000000", quantity: 1, discountAmount: 0 }],
			});

			expect(updated).toBeNull();
		});
	});

	describe("updateOrderItem", () => {
		it("updates an existing order item quantity", async () => {
			const customer = await createCustomer(customerInput);
			const dish = await createCatalogItem(dishInput);
			const created = await createServiceOrder({
				category: Category.DINING,
				billMode: { type: "customer_buy", paymentMethod: PaymentMethod.CASH, customerId: customer.id },
				items: [{ itemId: dish.id, quantity: 1, discountAmount: 0 }],
			});

			const itemId = created.items[0].id;
			const updated = await updateOrderItem(created.id, itemId, {
				quantity: 3,
			});

			expect(updated).not.toBeNull();
			const item = updated?.items.find((i) => i.id === itemId);
			expect(item?.quantity).toBe(3);
		});

		it("returns null when the order does not exist", async () => {
			const updated = await updateOrderItem("000000000000000000000000", "000000000000000000000000", { quantity: 2 });

			expect(updated).toBeNull();
		});
	});

	describe("getServiceOrders", () => {
		beforeEach(async () => {
			const customer = await createCustomer(customerInput);
			const customerId = customer.id;
			const stay = await createStay({ ...stayInput, customerId });
			if (!stay) throw new Error("createStay returned null");
			const stayId = stay.id;
			const dish = await createCatalogItem(dishInput);
			const tour = await createCatalogItem(tourInput);
			const massage = await createCatalogItem(massageInput);

			await createServiceOrder({
				category: Category.DINING,
				billMode: { type: "customer_buy", paymentMethod: PaymentMethod.CASH, customerId: customerId },
				items: [{ itemId: dish.id, quantity: 1, discountAmount: 0 }],
			});
			await createServiceOrder({
				category: Category.TOUR,
				billMode: { type: "room_charge", stayId: stayId },
				items: [{ itemId: tour.id, quantity: 1, discountAmount: 0 }],
			});
			const third = await createServiceOrder({
				category: Category.MASSAGE,
				billMode: { type: "customer_buy", paymentMethod: PaymentMethod.CASH, customerId: customerId },
				items: [{ itemId: massage.id, quantity: 1, discountAmount: 0 }],
			});
			await updateOrderStatus(third.id, OrderStatus.COMPLETED);
		});

		it("returns all orders with pagination metadata", async () => {
			const result = await getServiceOrders();

			expect(result.data).toHaveLength(3);
			expect(result.total).toBe(3);
			expect(result.page).toBe(1);
			expect(result.limit).toBe(10);
			expect(result.totalPages).toBe(1);
		});

		it("paginates results", async () => {
			const first = await getServiceOrders({ page: 1, limit: 1 });
			expect(first.data).toHaveLength(1);
			expect(first.total).toBe(3);
			expect(first.totalPages).toBe(3);

			const second = await getServiceOrders({ page: 2, limit: 1 });
			expect(second.data).toHaveLength(1);
			expect(second.total).toBe(3);
			expect(second.totalPages).toBe(3);
		});

		it("filters by category", async () => {
			const dining = await getServiceOrders({ where: { category: Category.DINING } });
			expect(dining.data).toHaveLength(1);
			expect(dining.data[0].category).toBe(Category.DINING);

			const tours = await getServiceOrders({ where: { category: Category.TOUR } });
			expect(tours.data).toHaveLength(1);
			expect(tours.data[0].category).toBe(Category.TOUR);

			const massages = await getServiceOrders({ where: { category: Category.MASSAGE } });
			expect(massages.data).toHaveLength(1);
			expect(massages.data[0].category).toBe(Category.MASSAGE);
		});

		it("filters by status", async () => {
			const pending = await getServiceOrders({ where: { status: OrderStatus.PENDING } });
			expect(pending.data).toHaveLength(2);
			expect(pending.data.every((o) => o.status === OrderStatus.PENDING)).toBe(true);

			const completed = await getServiceOrders({ where: { status: OrderStatus.COMPLETED } });
			expect(completed.data).toHaveLength(1);
			expect(completed.data[0].status).toBe(OrderStatus.COMPLETED);
		});

		it("filters by billingMode", async () => {
			const payNow = await getServiceOrders({ where: { billingMode: BillingMode.PAY_NOW } });
			expect(payNow.data).toHaveLength(2);

			const chargeToRoom = await getServiceOrders({ where: { billingMode: BillingMode.CHARGE_TO_ROOM } });
			expect(chargeToRoom.data).toHaveLength(1);
		});

		it("filters by search term across orderNo and notes", async () => {
			const byNo = await getServiceOrders({ search: "0001" });
			expect(byNo.data).toHaveLength(1);

			const none = await getServiceOrders({ search: "zzz" });
			expect(none.data).toHaveLength(0);
		});

		it("sorts by orderNo ascending by default", async () => {
			const result = await getServiceOrders();

			expect(result.data[0].orderNo).toMatch(/-0001$/);
			expect(result.data[1].orderNo).toMatch(/-0002$/);
			expect(result.data[2].orderNo).toMatch(/-0003$/);
		});

		it("sorts by status descending when requested", async () => {
			const result = await getServiceOrders({
				sortBy: ServiceOrderSortBy.STATUS,
				sortOrder: SortOrder.Desc,
			});

			// "PENDING" > "COMPLETED" alphabetically, so descending puts PENDING first.
			expect(result.data[0].status).toBe(OrderStatus.PENDING);
			expect(result.data[result.data.length - 1].status).toBe(OrderStatus.COMPLETED);
		});
	});
});
