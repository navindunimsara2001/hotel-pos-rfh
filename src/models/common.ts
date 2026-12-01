import mongoose, { model, Schema, type Document, type Model, Types } from "mongoose";
import currency from "currency.js";

type Decimal128 = Types.Decimal128;

export const num = (v?: Decimal128 | null) =>
  v === null || v === undefined ? 0 : currency(v.toString()).value;
export const round2 = (n: number) =>
  currency(n).value;

// Money is stored as Decimal128 (exact decimal arithmetic in MongoDB).
// Reading a field from a document gives a plain JS number through the getter.
export const money = (opts = {}) => ({
  type: Schema.Types.Decimal128,
  get: (v: Decimal128) =>
    v === null || v === undefined ? v : currency(v.toString()).value,
  validate: {
    validator: (v: Decimal128) =>
      v === null || v === undefined || currency(v.toString()).value >= 0,
    message: "Amount cannot be negative",
  },
  ...opts,
});

export const schemaOptions = (extra = {}) => ({
  timestamps: true,
  toJSON: { getters: true, versionKey: false },
  toObject: { getters: true },
  ...extra,
});

// Options for embedded sub-documents that do not need their own _id / timestamps
export const subOptions = (extra = {}) =>
  schemaOptions({ _id: false, timestamps: false, ...extra });

export const defineModel = <TDocument = any, T extends Schema = any>(
  name: string,
  schema: T,
) => {
  return (mongoose.models[name] ? model(name) : model(name, schema)) as Model<TDocument>;
};
