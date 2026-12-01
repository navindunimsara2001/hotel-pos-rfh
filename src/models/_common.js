'use strict';
const { Schema } = require('mongoose');

const num = (v) => (v === null || v === undefined ? 0 : parseFloat(v.toString()));
const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

// Money is stored as Decimal128 (exact decimal arithmetic in MongoDB).
// Reading a field from a document gives a plain JS number through the getter.
const money = (opts = {}) => ({
  type: Schema.Types.Decimal128,
  get: (v) => (v === null || v === undefined ? v : parseFloat(v.toString())),
  validate: {
    validator: (v) => v === null || v === undefined || parseFloat(v.toString()) >= 0,
    message: 'Amount cannot be negative',
  },
  ...opts,
});

const schemaOptions = (extra = {}) => ({
  timestamps: true,
  toJSON: { getters: true, versionKey: false },
  toObject: { getters: true },
  ...extra,
});

// Options for embedded sub-documents that do not need their own _id / timestamps
const subOptions = (extra = {}) => schemaOptions({ _id: false, timestamps: false, ...extra });

module.exports = { num, round2, money, schemaOptions, subOptions };
