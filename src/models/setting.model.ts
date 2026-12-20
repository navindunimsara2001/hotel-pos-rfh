import { defineModel } from "@models/common";
import { type Document, type InferSchemaType, type Model, Schema } from "mongoose";

// Known configuration keys: serviceChargePercentage, taxPercentage
const settingSchema = new Schema(
	{
		serviceChargePercentage: { type: Number, required: true, min: 0, default: 0 },
		taxPercentage: { type: Number, required: true, min: 0, default: 0 },
	},
	{ versionKey: false, timestamps: true },
);

export type SettingDocument = InferSchemaType<typeof settingSchema> & Document;
export type SettingModel = Model<SettingDocument>;

export const Setting = defineModel<SettingDocument>("Setting", settingSchema);
