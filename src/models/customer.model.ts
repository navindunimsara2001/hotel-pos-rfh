import {
  Schema,
  type Document,
  type InferSchemaType,
  type Model,
} from "mongoose";
import { defineModel, schemaOptions } from "@models/common";
import { CustomerType, enumValues } from "@models/enums";

// Reusable guest / customer record. Anonymous walk-ins do not need one:
// orders and bills simply keep customerId = null.
const customerSchema = new Schema(
  {
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    nicPassport: { type: String, required: true, trim: true },
    nationality: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    customerType: {
      type: String,
      enum: enumValues(CustomerType),
      default: CustomerType.WALK_IN,
    },
  },
  schemaOptions,
)
  .index({ phone: 1 })
  .index({ nicPassport: 1 })
  .index({ fullName: 1 });

export type CustomerDocument = Document &
  InferSchemaType<typeof customerSchema>;
export type CustomerModel = Model<CustomerDocument>;

export default defineModel<CustomerDocument>("Customer", customerSchema);
