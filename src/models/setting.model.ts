import { Schema, type Document, type Model, type InferSchemaType } from 'mongoose';
import { defineModel } from '@models/common';

// Key/value configuration: SERVICE_CHARGE_PERCENT, TAX_PERCENT, CURRENCY, ...
const settingSchema = new Schema(
  {
    _id: { type: String }, // the key
    value: { type: Schema.Types.Mixed, required: true },
    description: String,
  },
  { versionKey: false, timestamps: true }
);

settingSchema.statics.getNumber = async function (key, fallback = 0) {
  const doc = await this.findById(key).lean();
  const n = Number(doc && doc.value);
  return Number.isFinite(n) ? n : fallback;
};

export type SettingDocument = InferSchemaType<typeof settingSchema> & Document;
export type SettingModel = Model<SettingDocument>;

export const Setting = defineModel<SettingDocument>('Setting', settingSchema);
