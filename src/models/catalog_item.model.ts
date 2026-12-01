import { Schema, type Document, type Model, type InferSchemaType } from 'mongoose';
import { defineModel, money, schemaOptions } from '@models/common';
import { Category, DishType, enumValues } from '@models/enums';

// One collection for everything that can be sold. `category` is the discriminator key:
//   DINING  -> Dish      TOUR -> Tour      MASSAGE -> Massage
// Always create items through Dish / Tour / Massage so `category` is set.
const catalogItemSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    price: money({ required: true }),
    imageUrl: { type: String, trim: true },
    active: { type: Boolean, default: true },
  },
  {...schemaOptions, discriminatorKey: 'category' }
);

catalogItemSchema.index({ category: 1, active: 1 });

export type CatalogItemDocument = InferSchemaType<typeof catalogItemSchema> & Document;
export type CatalogItemModel = Model<CatalogItemDocument>;
export const CatalogItem = defineModel<CatalogItemDocument>('CatalogItem', catalogItemSchema);

const jsonOpts = { toJSON: { getters: true, versionKey: false }, toObject: { getters: true } };

const dishSchema = new Schema(
  {
    dishType: { type: String, enum: enumValues(DishType), required: true },
    isVegetarian: { type: Boolean, default: false },
    spiceLevel: { type: Number, min: 0, max: 5 },
    prepTimeMinutes: { type: Number, min: 0 },
  },
  jsonOpts
);

export const Dish = CatalogItem.discriminator('Dish', dishSchema, { value: Category.DINING });

export type DishDocument = InferSchemaType<typeof dishSchema> & CatalogItemDocument;
export type DishModel = Model<DishDocument>;

const tourSchema = new Schema(
  {
    durationHours: { type: Number, required: true, min: 0 },
    maxParticipants: { type: Number, min: 1 },
    pickupIncluded: { type: Boolean, default: false },
    meetingPoint: { type: String, trim: true },
  },
  jsonOpts
);

export const Tour = CatalogItem.discriminator('Tour', tourSchema, { value: Category.TOUR });

export type TourDocument = InferSchemaType<typeof tourSchema> & CatalogItemDocument;
export type TourModel = Model<TourDocument>;

const massageSchema = new Schema(
  {
    durationMinutes: { type: Number, required: true, min: 1 },
    therapyType: { type: String, trim: true },
  },
  jsonOpts
);

export const Massage = CatalogItem.discriminator('Massage', massageSchema, { value: Category.MASSAGE });

export type MassageDocument = InferSchemaType<typeof massageSchema> & CatalogItemDocument;
export type MassageModel = Model<MassageDocument>;
