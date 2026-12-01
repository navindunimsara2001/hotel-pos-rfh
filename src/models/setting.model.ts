import {Schema} from 'mongoose';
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

export const Setting = defineModel('Setting', settingSchema);
