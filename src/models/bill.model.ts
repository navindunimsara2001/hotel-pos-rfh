import { Schema, type Document, type Model, type InferSchemaType } from "mongoose";
import { defineModel, money, num, round2, schemaOptions, subOptions } from '@models/common';
import { CATEGORY, BILL_TYPE, BILL_STATUS, LINE_TYPE, PAYMENT_TYPE, PAYMENT_METHOD, enumValues } from '@models/enums';


// Immutable snapshot of what was billed. Category / item name are stored on every
// SERVICE line so monthly analytics only ever needs to read the bills collection.
const billLineSchema = new Schema(
  {
    lineType: { type: String, enum: enumValues(LINE_TYPE), required: true },
    category: {
      type: String,
      enum: enumValues(CATEGORY),
      required: function(): boolean { return this.lineType === 'SERVICE'; },
    },
    itemId: {
      type: Schema.Types.ObjectId,
      ref: 'CatalogItem',
      required: function () { return this.lineType === 'SERVICE'; },
    },
    itemName: String,
    orderId: { type: Schema.Types.ObjectId, ref: 'ServiceOrder' },
    orderItemId: Schema.Types.ObjectId,
    description: { type: String, required: true },
    quantity: { type: Number, default: 1, min: 0 },
    unitPrice: money({ required: true }),
    discountAmount: money({ default: 0 }),
    lineTotal: money({ required: true }),
    serviceDate: Date,
  },
  subOptions()
);

const paymentSchema = new Schema(
  {
    paymentType: { type: String, enum: enumValues(PAYMENT_TYPE), default: 'BILL_PAYMENT' },
    method: { type: String, enum: enumValues(PAYMENT_METHOD), required: true },
    amount: money({ required: true }),
    referenceNo: { type: String, trim: true },
    paidAt: { type: Date, default: Date.now },
  },
  subOptions({ _id: true })
);

// Stay details frozen on the bill (STAY bills only)
const stayInfoSchema = new Schema(
  {
    roomNumber: String,
    checkInAt: Date,
    checkOutAt: Date,
    nights: Number,
    roomCharge: money(),
  },
  subOptions()
);

//   SERVICE : walk-in, one bill per order
//   STAY    : resident, ONE bill at checkout = room charge + every unbilled order
const billSchema = new Schema(
  {
    billNo: { type: String, required: true, unique: true },
    billType: { type: String, enum: enumValues(BILL_TYPE), required: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'Customer', default: null },
    customerName: { type: String, trim: true }, // snapshot for printing
    stayId: { type: Schema.Types.ObjectId, ref: 'Stay', default: null },
    stayInfo: stayInfoSchema,

    subtotal: money({ default: 0 }),
    discountAmount: money({ default: 0 }), // bill-level discount
    serviceCharge: money({ default: 0 }),
    taxAmount: money({ default: 0 }),
    grandTotal: money({ default: 0 }),
    amountPaid: money({ default: 0 }),

    status: { type: String, enum: enumValues(BILL_STATUS), default: 'OPEN' },
    isActive: { type: Boolean, default: true }, // false when VOID (lets the unique index ignore voided bills)
    issuedAt: { type: Date, default: Date.now },
    paidAt: Date,
    notes: { type: String, trim: true },

    lines: {
      type: [billLineSchema],
      validate: { validator: (v: any[]) => v.length > 0, message: 'A bill needs at least one line' },
    },
    payments: { type: [paymentSchema], default: [] },
  },
  schemaOptions()
);

billSchema.pre('validate', function () {
  if (this.billType === 'STAY' && !this.stayId) {
    this.invalidate('stayId', 'stayId is required for STAY bills');
  }
  if (this.billType === 'SERVICE' && this.lines.some((l) => l.lineType === 'ROOM')) {
    this.invalidate('lines', 'SERVICE bills cannot contain ROOM lines');
  }

  this.isActive = this.status !== 'VOID';
  if (this.status === 'VOID') return;

  // Derive amountPaid / status from the embedded payments.
  const paid = round2(
    this.payments.reduce((s, p) => s + (p.paymentType === 'REFUND' ? -num(p.amount) : num(p.amount)), 0)
  );
  this.amountPaid = paid;
  const total = num(this.grandTotal);
  if (paid >= total) {
    this.status = 'PAID';
    if (!this.paidAt) this.paidAt = new Date();
  } else {
    this.status = paid > 0 ? 'PARTIALLY_PAID' : 'OPEN';
    this.paidAt = undefined;
  }
});

// Recalculate totals from the lines. Service charge and tax are applied to everything
// (room + services); adjust here if the service charge should only apply to services.
billSchema.methods.applyCharges = function ({ serviceChargePercent = 0, taxPercent = 0 } = {}) {
  const subtotal = round2(this.lines.reduce((s, l) => s + num(l.lineTotal), 0));
  const base = Math.max(subtotal - num(this.discountAmount), 0);
  const serviceCharge = round2((base * serviceChargePercent) / 100);
  const tax = round2(((base + serviceCharge) * taxPercent) / 100);
  this.subtotal = subtotal;
  this.serviceCharge = serviceCharge;
  this.taxAmount = tax;
  this.grandTotal = round2(base + serviceCharge + tax);
  return this;
};

billSchema.virtual('balanceDue').get(function () {
  return round2(Math.max(num(this.grandTotal) - num(this.amountPaid), 0));
});

// A stay can have only ONE non-void STAY bill (a voided bill may be re-issued).
billSchema.index(
  { stayId: 1 },
  {
    unique: true,
    partialFilterExpression: { billType: 'STAY', isActive: true },
    name: 'uq_one_active_bill_per_stay',
  }
);
billSchema.index({ status: 1, issuedAt: -1 }); // monthly reports
billSchema.index({ billType: 1, issuedAt: -1 });
billSchema.index({ customerId: 1 });

export type BillDocument = InferSchemaType<typeof billSchema> & Document;
export type BillModel = Model<BillDocument>;

export const Bill = defineModel<BillDocument>('Bill', billSchema);
