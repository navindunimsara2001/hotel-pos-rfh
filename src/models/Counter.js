'use strict';
const mongoose = require('mongoose');
const { Schema } = mongoose;
const { localDateKey } = require('../utils/time');

// MongoDB has no auto-increment, so human-readable numbers (INV-20261129-0001,
// ORD-..., ) come from one counter document per prefix per day.
const counterSchema = new Schema(
  { _id: { type: String }, seq: { type: Number, default: 0 } },
  { versionKey: false }
);

const Counter = mongoose.model('Counter', counterSchema);

async function nextNumber(prefix, { session } = {}) {
  const key = `${prefix}-${localDateKey()}`;
  const run = () =>
    Counter.findOneAndUpdate({ _id: key }, { $inc: { seq: 1 } }, { new: true, upsert: true, session });
  let doc;
  try {
    doc = await run();
  } catch (err) {
    if (err.code !== 11000) throw err; // two first-of-the-day upserts raced: retry once
    doc = await run();
  }
  return `${key}-${String(doc.seq).padStart(4, '0')}`;
}

module.exports = { Counter, nextNumber };
