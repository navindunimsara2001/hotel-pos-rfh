import { Schema, type Document, type Model, type InferSchemaType } from 'mongoose';
import mongodb from "mongodb"
import { defineModel } from '@models/common';

const localDateKey = () => {
  const date = new Date();
  var d = date.getDate();
  var m = date.getMonth() + 1; //Month from 0 to 11
  var y = date.getFullYear();
  return '' + y + (m<=9 ? '0' + m : m) +  (d <= 9 ? '0' + d : d);
}

// MongoDB has no auto-increment, so human-readable numbers (INV-20261129-0001,
// ORD-..., ) come from one counter document per prefix per day.
const counterSchema = new Schema(
  { _id: { type: String }, seq: { type: Number, default: 0 } },
  { versionKey: false }
);

export type CounterDocument = InferSchemaType<typeof counterSchema> & Document;
export type CounterModel = Model<CounterDocument>;

export const Counter = defineModel<CounterDocument>('Counter', counterSchema);

export async function nextNumber(prefix: string, { session }: { session?: mongodb.ClientSession } = {}) {
  const key = `${prefix}-${localDateKey()}`;
  const run = () =>
    Counter.findOneAndUpdate({ _id: key } as any, { $inc: { seq: 1 } }, { new: true, upsert: true, session });
  let doc;
  try {
    doc = await run();
  } catch (err) {
    if ((err as any).code !== 11000) throw err; // two first-of-the-day upserts raced: retry once
    doc = await run();
  }
  return `${key}-${String(doc!.seq).padStart(4, '0')}`;
}
