import {  Schema} from 'mongoose';
import { defineModel, schemaOptions } from '@models/common';
import { CUSTOMER_TYPE, enumValues } from '@models/enums';

// Reusable guest / customer record. Anonymous walk-ins do not need one:
// orders and bills simply keep customerId = null.
const customerSchema = new Schema(
  {
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },
    nicPassport: { type: String, trim: true },
    nationality: { type: String, trim: true },
    address: { type: String, trim: true },
    customerType: { type: String, enum: enumValues(CUSTOMER_TYPE), default: 'WALK_IN' },
  },
  schemaOptions()
);

customerSchema.index({ phone: 1 });
customerSchema.index({ nicPassport: 1 });
customerSchema.index({ fullName: 1 });

export const Customer = defineModel('Customer', customerSchema);
