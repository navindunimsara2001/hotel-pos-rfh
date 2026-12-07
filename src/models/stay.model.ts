import { Schema, model, type Document, type HydratedDocument, type Model, type Types } from "mongoose";
import { enumValues, PaymentMethod, StayStatus } from "@models/enums";

// toPrecision(15) strips float noise first (2500.555 * 100 = 250055.49999999997) so half-cents round up.
const round2 = (n: number): number => Math.round(Number((n * 100).toPrecision(15))) / 100;

// Money is stored as a Number rounded to 2 decimals. (Decimal128 would come out of
// .lean() + toJSON() as { "$numberDecimal": "30000" }, so plain numbers fit the service pattern.)
const moneyField = {
  type: Number,
  min: [0, "Amount cannot be negative"] as [number, string],
  set: (v: number | null) => (typeof v === "number" ? round2(v) : v),
};

export interface IAdvancePayment {
  _id: Types.ObjectId;
  method: PaymentMethod;
  amount: number;
  referenceNo?: string;
  paidAt: Date;
}

export interface IRoomChargeChange {
  previousAmount: number | null; // null for the first entry (check-in)
  newAmount: number;
  reason?: string;
  changedAt: Date;
}

export interface IStay extends Document {
  externalReservationRef?: string; // optional ID from the other reservation system
  customerId: Types.ObjectId;
  guestName: string; // snapshot of the customer's name at check-in
  roomNumber: string; // plain text - rooms are managed elsewhere
  checkInAt: Date;
  expectedCheckOutDate?: Date;
  checkOutAt?: Date;
  roomChargeTotal: number; // TOTAL room charge, typed in manually, editable during the stay
  status: StayStatus;
  notes?: string;
  roomChargeHistory: IRoomChargeChange[];
  advancePayments: IAdvancePayment[];
  createdAt: Date;
  updatedAt: Date;
}

export interface StayMethods {
  changeRoomCharge(newAmount: number, reason?: string): Promise<StayDocument>;
}

export type StayDocument = HydratedDocument<IStay, StayMethods>;
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
type StayModel = Model<IStay, {}, StayMethods>;

const advancePaymentSchema = new Schema<IAdvancePayment>({
  method: { type: String, enum: enumValues(PaymentMethod), required: true },
  amount: { ...moneyField, required: true },
  referenceNo: { type: String, trim: true },
  paidAt: { type: Date, default: Date.now },
});

const roomChargeChangeSchema = new Schema<IRoomChargeChange>(
  {
    previousAmount: { ...moneyField, default: null },
    newAmount: { ...moneyField, required: true },
    reason: { type: String, trim: true, maxlength: 255 },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const staySchema = new Schema<IStay, StayModel, StayMethods>(
  {
    externalReservationRef: { type: String, trim: true },
    customerId: { type: Schema.Types.ObjectId, ref: "Customer", required: true },
    guestName: { type: String, required: true, trim: true },
    roomNumber: { type: String, required: true, trim: true },
    checkInAt: { type: Date, required: true, default: Date.now },
    expectedCheckOutDate: Date,
    checkOutAt: Date,
    roomChargeTotal: { ...moneyField, required: true, default: 0 },
    status: { type: String, enum: enumValues(StayStatus), default: StayStatus.CHECKED_IN },
    notes: { type: String, trim: true, maxlength: 500 },
    roomChargeHistory: { type: [roomChargeChangeSchema], default: [] },
    advancePayments: { type: [advancePaymentSchema], default: [] },
  },
  {
    timestamps: true,
    optimisticConcurrency: true, // two people editing the same stay -> VersionError instead of silent overwrite
  },
);

// First history entry is created automatically at check-in.
staySchema.pre("validate", function () {
  if (this.isNew && this.roomChargeHistory.length === 0) {
    this.roomChargeHistory.push({
      previousAmount: null,
      newAmount: this.roomChargeTotal,
      reason: "Entered at check-in",
      changedAt: new Date(),
    });
  }
});

// Changes the room charge AND logs it in the same save (one document = atomic).
staySchema.methods.changeRoomCharge = async function (
  this: StayDocument,
  newAmount: number,
  reason?: string,
): Promise<StayDocument> {
  if (this.status !== StayStatus.CHECKED_IN) {
    throw new Error("Room charge can only be changed while the guest is checked in");
  }
  const next = round2(newAmount);
  if (next === this.roomChargeTotal) return this;

  this.roomChargeHistory.push({
    previousAmount: this.roomChargeTotal,
    newAmount: next,
    reason,
    changedAt: new Date(),
  });
  this.roomChargeTotal = next;
  return this.save();
};

// Only ONE active stay per room number at any time.
staySchema.index(
  { roomNumber: 1 },
  {
    unique: true,
    partialFilterExpression: { status: StayStatus.CHECKED_IN },
    name: "uq_one_active_stay_per_room",
  },
);
staySchema.index({ status: 1, checkInAt: -1 });
staySchema.index({ customerId: 1 });
staySchema.index({ externalReservationRef: 1 }, { sparse: true });

export default model<IStay, StayModel>("Stay", staySchema);