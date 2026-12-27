import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IMediaFile extends Document {
  filename: string;
  mimeType: string;
  size: number;
  data: Buffer;
  uploadedBy?: Types.ObjectId;
  createdAt: Date;
}

const MediaFileSchema = new Schema<IMediaFile>(
  {
    filename: { type: String, required: true, unique: true, index: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    data: { type: Buffer, required: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const MediaFile = mongoose.model<IMediaFile>('MediaFile', MediaFileSchema);
