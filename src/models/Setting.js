'use strict';
const mongoose = require('mongoose');
const { Schema } = mongoose;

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

module.exports = mongoose.model('Setting', settingSchema);
