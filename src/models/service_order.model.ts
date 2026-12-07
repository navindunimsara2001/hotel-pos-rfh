import { CatalogItem } from "@models";
import { defineModel, money, num, round2, schemaOptions, subOptions } from "@models/common";
import { BillingMode, Category, enumValues, OrderItemStatus, OrderStatus } from "@models/enums";
import { type Document, type InferSchemaType, type Model, Schema, Types } from "mongoose";

// Embedded: items are always read and written together with their order.
// name / category / unitPrice are SNAPSHOTS so later menu edits never change old orders.
const orderItemSchema = new Schema(
	{
		itemId: { type: Schema.Types.ObjectId, ref: "CatalogItem", required: true },
		code: String,
		name: { type: String, required: true },
		category: { type: String, enum: enumValues(Category), required: true },
		quantity: {
			type: Number,
			required: true,
			min: 1,
			validate: Number.isInteger,
		},
		unitPrice: money({ required: true }),
		discountAmount: money({ default: 0 }),
		lineTotal: money({ required: true }), // quantity * unitPrice - discountAmount (set automatically)
		notes: { type: String, trim: true },
		status: {
			type: String,
			enum: enumValues(OrderItemStatus),
			default: OrderItemStatus.ORDERED,
		},
	},
	{ ...subOptions, _id: true },
);

// A dining order, a tour booking or a massage appointment. One order = one category.
//   billingMode PAY_NOW        -> walk-in; gets its own SERVICE bill
//   billingMode CHARGE_TO_ROOM -> resident; billId stays null until the stay is checked out
const serviceOrderSchema = new Schema(
	{
		orderNo: { type: String, required: true, unique: true },
		category: { type: String, enum: enumValues(Category), required: true },
		customerId: { type: Schema.Types.ObjectId, ref: "Customer", default: null },
		stayId: { type: Schema.Types.ObjectId, ref: "Stay", default: null },
		billingMode: {
			type: String,
			enum: enumValues(BillingMode),
			required: true,
		},
		status: {
			type: String,
			enum: enumValues(OrderStatus),
			default: OrderStatus.PENDING,
		},

		scheduledStart: Date, // tour / massage appointments
		scheduledEnd: Date,
		guestsCount: { type: Number, min: 1 }, // covers / tour participants
		notes: { type: String, trim: true },

		billId: { type: Schema.Types.ObjectId, ref: "Bill", default: null },
		completedAt: Date,

		items: {
			type: [orderItemSchema],
			validate: {
				validator: (v: InferSchemaType<typeof orderItemSchema>[]) => v.length > 0,
				message: "An order needs at least one item",
			},
		},
	},
	schemaOptions,
);

serviceOrderSchema.pre("validate", function (this: ServiceOrderDocument) {
	if (this.billingMode === BillingMode.CHARGE_TO_ROOM && !this.stayId) {
		this.invalidate("stayId", "stayId is required when billingMode is CHARGE_TO_ROOM");
	}
	this.items.forEach((item: InferSchemaType<typeof orderItemSchema>, i: number) => {
		if (item.category !== this.category) {
			this.invalidate(
				`items.${i}.category`,
				`Item category ${item.category} does not match order category ${this.category}`,
			);
		}
		const total = round2(item.quantity * num(item.unitPrice) - num(item.discountAmount));
		if (total < 0) this.invalidate(`items.${i}.discountAmount`, "Discount cannot exceed the line amount");
		item.lineTotal = Types.Decimal128.fromString(total.toString());
	});
});

// Order value excluding cancelled items
serviceOrderSchema.virtual("total").get(function (this: ServiceOrderDocument) {
	return round2(
		this.items
			.filter((i: InferSchemaType<typeof orderItemSchema>) => i.status !== OrderItemStatus.CANCELLED)
			.reduce((s: number, i: InferSchemaType<typeof orderItemSchema>) => s + num(i.lineTotal), 0),
	);
});

// Build order items from catalog ids, snapshotting the current name / price.
//   const items = await ServiceOrder.snapshotItems([{ itemId, quantity: 2 }]);
serviceOrderSchema.statics.snapshotItems = async function (
	rawItems: {
		itemId: string;
		quantity: number;
		discountAmount?: number;
		notes?: string;
	}[],
) {
	const found = await CatalogItem.find({
		_id: { $in: rawItems.map((r) => r.itemId) },
		active: true,
	});
	const byId = new Map(found.map((d) => [String(d._id), d]));
	return rawItems.map((r) => {
		const it = byId.get(String(r.itemId));
		if (!it) throw new Error(`Catalog item not found or inactive: ${r.itemId}`);
		return {
			itemId: it._id,
			code: it.code,
			name: it.name,
			category: (it as unknown as { category: string }).category,
			quantity: r.quantity,
			unitPrice: it.price,
			discountAmount: r.discountAmount ?? 0,
			notes: r.notes,
		};
	});
};

serviceOrderSchema.index({ stayId: 1, billId: 1 }); // "unbilled orders of this stay"
serviceOrderSchema.index({ createdAt: -1 });
serviceOrderSchema.index({ category: 1, status: 1 });
serviceOrderSchema.index({ status: 1 });

export type ServiceOrderDocument = InferSchemaType<typeof serviceOrderSchema> & Document;
export type ServiceOrderModel = Model<ServiceOrderDocument>;

export const ServiceOrder = defineModel<ServiceOrderDocument>("ServiceOrder", serviceOrderSchema);
