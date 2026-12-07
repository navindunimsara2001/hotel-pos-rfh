import currency from "currency.js";
import mongoose, { type Model, model, Schema, Types } from "mongoose";

type Decimal128 = Types.Decimal128;

export const num = (v?: Decimal128 | null) => (v === null || v === undefined ? 0 : currency(v.toString()).value);
export const round2 = (n: number) => currency(n).value;

// Money is stored as Decimal128 (exact decimal arithmetic in MongoDB).
// Reading a field from a document gives a plain JS number through the getter.
export const money = (opts = {}) => ({
	type: Schema.Types.Decimal128,
	get: (v: Decimal128) => (v === null || v === undefined ? v : currency(v.toString()).value),
	validate: {
		validator: (v: Decimal128) => v === null || v === undefined || currency(v.toString()).value >= 0,
		message: "Amount cannot be negative",
	},
	...opts,
});

export const schemaOptions = Object.freeze({
	timestamps: true,
	toJSON: Object.freeze({ getters: true, versionKey: false }),
	toObject: Object.freeze({ getters: true }),
});

// Options for embedded sub-documents that do not need their own _id / timestamps
export const subOptions = Object.freeze({
	...schemaOptions,
	_id: false,
	timestamps: false,
});

export const defineModel = <TDocument = unknown, T extends Schema = Schema>(name: string, schema: T) => {
	return (mongoose.models[name] ? model(name) : model(name, schema)) as Model<TDocument>;
};
