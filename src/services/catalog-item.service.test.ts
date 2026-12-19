import type { CatalogItemCreateRequest } from "@dto/catalog-item.dto";
import {
	createCatalogItem,
	deleteCatalogItem,
	getCatalogItemById,
	getCatalogItems,
	updateCatalogItem,
} from "@services/catalog-item.service";
import { CatalogItemSortBy, Category, DishType, SortOrder } from "@types";
import { beforeEach, describe, expect, it } from "vitest";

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

const categoryOf = (item: unknown): string => (item as { category: string }).category;

describe("catalog-item service", () => {
	describe("createCatalogItem", () => {
		it("creates a dish and generates a code", async () => {
			const item = await createCatalogItem(dishInput);

			expect(item._id).toBeDefined();
			expect(item.code).toMatch(/^D-\d{4}$/);
			expect(item.name).toBe("Margherita Pizza");
			expect(item.description).toBe("Classic Italian pizza");
			expect(item.price).toBe(12.5);
			expect(item.active).toBe(true);
			expect(categoryOf(item)).toBe(Category.DINING);
			expect(item.createdAt).toBeInstanceOf(Date);
			expect(item.updatedAt).toBeInstanceOf(Date);
		});

		it("creates a tour with a tour-specific code", async () => {
			const item = await createCatalogItem(tourInput);

			expect(item.code).toMatch(/^T-\d{4}$/);
			expect(categoryOf(item)).toBe(Category.TOUR);
			expect(item.name).toBe("City Walking Tour");
		});

		it("creates a massage with a massage-specific code", async () => {
			const item = await createCatalogItem(massageInput);

			expect(item.code).toMatch(/^M-\d{4}$/);
			expect(categoryOf(item)).toBe(Category.MASSAGE);
			expect(item.name).toBe("Swedish Massage");
		});

		it("generates sequential codes within a category", async () => {
			const first = await createCatalogItem(dishInput);
			const second = await createCatalogItem({ ...dishInput, name: "Pepperoni Pizza" });

			expect(second.code).toBe(first.code.replace(/\d+$/, (n) => String(Number(n) + 1).padStart(4, "0")));
		});

		it("defaults active to true", async () => {
			const { active, ...input } = dishInput;
			const item = await createCatalogItem(input as CatalogItemCreateRequest);

			expect(item.active).toBe(true);
		});
	});

	describe("getCatalogItemById", () => {
		it("returns the item when it exists", async () => {
			const created = await createCatalogItem(dishInput);
			const item = await getCatalogItemById(created._id.toString());

			expect(item).not.toBeNull();
			expect(item?._id.toString()).toBe(created._id.toString());
			expect(item?.name).toBe("Margherita Pizza");
		});

		it("returns null when the item does not exist", async () => {
			const item = await getCatalogItemById("000000000000000000000000");

			expect(item).toBeNull();
		});
	});

	describe("updateCatalogItem", () => {
		it("updates an existing item and returns the updated document", async () => {
			const created = await createCatalogItem(dishInput);
			const updated = await updateCatalogItem(created._id.toString(), {
				...dishInput,
				name: "Margherita Pizza Updated",
				price: 14.0,
			});

			expect(updated).not.toBeNull();
			expect(updated?._id.toString()).toBe(created._id.toString());
			expect(updated?.name).toBe("Margherita Pizza Updated");
			expect(updated?.price).toBe(14.0);
			expect(updated?.code).toBe(created.code);
		});

		it("returns null when the item does not exist", async () => {
			const updated = await updateCatalogItem("000000000000000000000000", {
				...dishInput,
				name: "Nobody",
			});

			expect(updated).toBeNull();
		});
	});

	describe("deleteCatalogItem", () => {
		it("deletes an existing item and returns true", async () => {
			const created = await createCatalogItem(dishInput);
			const deleted = await deleteCatalogItem(created._id.toString());

			expect(deleted).toBe(true);
			expect(await getCatalogItemById(created._id.toString())).toBeNull();
		});

		it("returns false when the item does not exist", async () => {
			const deleted = await deleteCatalogItem("000000000000000000000000");

			expect(deleted).toBe(false);
		});
	});

	describe("getCatalogItems", () => {
		beforeEach(async () => {
			await createCatalogItem(dishInput);
			await createCatalogItem(tourInput);
			await createCatalogItem(massageInput);
		});

		it("returns all items with pagination metadata", async () => {
			const result = await getCatalogItems();

			expect(result.data).toHaveLength(3);
			expect(result.total).toBe(3);
			expect(result.page).toBe(1);
			expect(result.limit).toBe(10);
			expect(result.totalPages).toBe(1);
		});

		it("paginates results", async () => {
			const first = await getCatalogItems({ page: 1, limit: 1 });
			expect(first.data).toHaveLength(1);
			expect(first.total).toBe(3);
			expect(first.totalPages).toBe(3);

			const second = await getCatalogItems({ page: 2, limit: 1 });
			expect(second.data).toHaveLength(1);
			expect(second.total).toBe(3);
			expect(second.totalPages).toBe(3);
		});

		it("filters by category", async () => {
			const dishes = await getCatalogItems({ where: { category: Category.DINING } });
			expect(dishes.data).toHaveLength(1);
			expect(categoryOf(dishes.data[0])).toBe(Category.DINING);

			const tours = await getCatalogItems({ where: { category: Category.TOUR } });
			expect(tours.data).toHaveLength(1);
			expect(categoryOf(tours.data[0])).toBe(Category.TOUR);

			const massages = await getCatalogItems({ where: { category: Category.MASSAGE } });
			expect(massages.data).toHaveLength(1);
			expect(categoryOf(massages.data[0])).toBe(Category.MASSAGE);
		});

		it("filters by search term across code, name, and description", async () => {
			const byName = await getCatalogItems({ search: "Pizza" });
			expect(byName.data).toHaveLength(1);
			expect(byName.data[0].name).toBe("Margherita Pizza");

			const byCode = await getCatalogItems({ search: "T-0001" });
			expect(byCode.data).toHaveLength(1);

			const byDescription = await getCatalogItems({ search: "massage" });
			expect(byDescription.data).toHaveLength(1);
			expect(byDescription.data[0].name).toBe("Swedish Massage");

			const none = await getCatalogItems({ search: "zzz" });
			expect(none.data).toHaveLength(0);
		});

		it("sorts by code ascending by default", async () => {
			const result = await getCatalogItems();

			expect(result.data[0].code).toBe("D-0001");
			expect(result.data[1].code).toBe("M-0001");
			expect(result.data[2].code).toBe("T-0001");
		});

		it("sorts by name descending when requested", async () => {
			const result = await getCatalogItems({
				sortBy: CatalogItemSortBy.NAME,
				sortOrder: SortOrder.Desc,
			});

			expect(result.data[0].name).toBe("Swedish Massage");
			expect(result.data[1].name).toBe("Margherita Pizza");
			expect(result.data[2].name).toBe("City Walking Tour");
		});
	});
});
