import { Schema} from 'mongoose';
import { defineModel, money, schemaOptions } from '@models/common';
import { DISH_TYPE, enumValues } from '@models/enums';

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
  schemaOptions({ discriminatorKey: 'category' })
);

catalogItemSchema.index({ category: 1, active: 1 });

export const CatalogItem = defineModel('CatalogItem', catalogItemSchema);

const jsonOpts = { toJSON: { getters: true, versionKey: false }, toObject: { getters: true } };

export const Dish = CatalogItem.discriminator(
  'Dish',
  new Schema(
    {
      dishType: { type: String, enum: enumValues(DISH_TYPE), required: true },
      isVegetarian: { type: Boolean, default: false },
      spiceLevel: { type: Number, min: 0, max: 5 },
      prepTimeMinutes: { type: Number, min: 0 },
    },
    jsonOpts
  ),
  { value: 'DINING' }
);

export const Tour = CatalogItem.discriminator(
  'Tour',
  new Schema(
    {
      durationHours: { type: Number, required: true, min: 0 },
      maxParticipants: { type: Number, min: 1 },
      pickupIncluded: { type: Boolean, default: false },
      meetingPoint: { type: String, trim: true },
    },
    jsonOpts
  ),
  { value: 'TOUR' }
);

export const Massage = CatalogItem.discriminator(
  'Massage',
  new Schema(
    {
      durationMinutes: { type: Number, required: true, min: 1 },
      therapyType: { type: String, trim: true },
    },
    jsonOpts
  ),
  { value: 'MASSAGE' }
);
