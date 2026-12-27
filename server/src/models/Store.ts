import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IStore extends Document {
  organizationId: Types.ObjectId;
  storeCode: string;
  name: string;
  address: {
    street: string;
    city: string;
    state: string;
    zip: string;
  };
  operatingHours: {
    openTime: string; // "09:30"
    closeTime: string; // "21:30"
    handoverShiftTime: string; // "15:00"
  };
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const StoreSchema = new Schema<IStore>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
    storeCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    address: {
      street: { type: String, default: '' },
      city: { type: String, required: true },
      state: { type: String, required: true },
      zip: { type: String, default: '' },
    },
    operatingHours: {
      openTime: { type: String, default: '09:30' },
      closeTime: { type: String, default: '21:30' },
      handoverShiftTime: { type: String, default: '15:00' },
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Store = mongoose.model<IStore>('Store', StoreSchema);
