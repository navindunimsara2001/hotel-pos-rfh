import {
  Schema,
  type Document,
  type Model,
  type InferSchemaType,
} from "mongoose";
import mongodb, { MongoError } from "mongodb";
import { defineModel } from "@models/common";
import { localDateKey } from "@lib/util";

const counterSchema = new Schema(
  { _id: { type: String }, seq: { type: Number, default: 0 } },
  { versionKey: false },
);

export type CounterDocument = InferSchemaType<typeof counterSchema> & Document;
export type CounterModel = Model<CounterDocument>;

export const Counter = defineModel<CounterDocument>("Counter", counterSchema);

export async function nextNumber(
  prefix: string,
  {
    session,
    withDate,
  }: { session?: mongodb.ClientSession; withDate?: boolean } = {},
) {
  const key = withDate ? `${prefix}-${localDateKey()}` : prefix;

  const run = () =>
    Counter.findByIdAndUpdate(
      key,
      { $inc: { seq: 1 } },
      { new: true, upsert: true, session },
    );

  let doc;
  try {
    doc = await run();
  } catch (err) {
    if ((err as MongoError).code !== 11000) throw err; // two first-of-the-day upserts raced: retry once
    doc = await run();
  }

  return `${key}-${String(doc!.seq).padStart(4, "0")}`;
}
