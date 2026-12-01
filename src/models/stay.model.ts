import {
  Schema,
  type Document,
  type Model,
  type InferSchemaType,
} from "mongoose";
import {
  defineModel,
  money,
  num,
  round2,
  schemaOptions,
  subOptions,
} from "@models/common";
import { StayStatus, PaymentMethod, enumValues } from "@models/enums";

// Advance deposit taken while the guest is in-house. Copied onto the STAY bill at checkout.
const advancePaymentSchema = new Schema(
  {
    method: { type: String, enum: enumValues(PaymentMethod), required: true },
    amount: money({ required: true }),
    referenceNo: { type: String, trim: true },
    paidAt: { type: Date, default: Date.now },
  },
  schemaOptions,
);

// One entry per change of the manually entered room charge (first entry = check-in value).
const roomChargeChangeSchema = new Schema(
  {
    previousAmount: money(), // null for the initial entry
    newAmount: money({ required: true }),
    reason: { type: String, trim: true },
    changedAt: { type: Date, default: Date.now },
  },
  subOptions,
);

// A resident guest's check-in. Reservations / rooms live in another system, so only
// the room number (plain text) and an optional external reference are stored here.
const staySchema = new Schema(
  {
    externalReservationRef: { type: String, trim: true },
    customerId: {
      type: Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
    },
    roomNumber: { type: String, required: true, trim: true },
    checkInAt: { type: Date, required: true, default: Date.now },
    expectedCheckOutDate: Date,
    checkOutAt: Date,

    // TOTAL room charge, typed in by the owner/receptionist, editable during the stay.
    roomChargeTotal: money({ required: true, default: 0 }),
    status: {
      type: String,
      enum: enumValues(StayStatus),
      default: StayStatus.CHECKED_IN,
    },
    notes: { type: String, trim: true },

    roomChargeHistory: { type: [roomChargeChangeSchema], default: [] },
    advancePayments: { type: [advancePaymentSchema], default: [] },
  },
  { ...schemaOptions, optimisticConcurrency: true }, // detects two people editing the same stay
);

// First history entry is created automatically when the stay is created.
staySchema.pre("validate", function () {
  if (this.isNew && this.roomChargeHistory.length === 0) {
    this.roomChargeHistory.push({
      previousAmount: null,
      newAmount: this.roomChargeTotal,
      reason: "Entered at check-in",
    });
  }
});

staySchema.virtual("advanceTotal").get(function () {
  return round2(this.advancePayments.reduce((s, p) => s + num(p.amount), 0));
});

// Change the room charge and log it in the same save (atomic: one document).
staySchema.methods.changeRoomCharge = async function (
  newAmount: number,
  reason: string,
  saveOptions = {},
) {
  if (this.status !== StayStatus.CHECKED_IN) {
    throw new Error(
      "Room charge can only be changed while the guest is checked in",
    );
  }
  const previous = num(this.roomChargeTotal);
  if (round2(previous) === round2(newAmount)) return this;
  this.roomChargeHistory.push({ previousAmount: previous, newAmount, reason });
  this.roomChargeTotal = newAmount;
  return this.save(saveOptions);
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

export type StayDocument = InferSchemaType<typeof staySchema> & Document;
export type StayModel = Model<StayDocument>;

export default defineModel<StayDocument>("Stay", staySchema);
