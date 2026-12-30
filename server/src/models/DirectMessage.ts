import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IDirectMessage extends Document {
  organizationId: Types.ObjectId;
  senderId: Types.ObjectId;
  recipientId: Types.ObjectId;
  text?: string;
  voiceUrl?: string;
  voiceDurationSec?: number;
  isRead: boolean;
  readAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const DirectMessageSchema = new Schema<IDirectMessage>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
    senderId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    recipientId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    text: { type: String, default: '', trim: true },
    voiceUrl: { type: String, default: '' },
    voiceDurationSec: { type: Number },
    isRead: { type: Boolean, default: false, index: true },
    readAt: { type: Date },
  },
  { timestamps: true }
);

DirectMessageSchema.index({ senderId: 1, recipientId: 1, createdAt: 1 });
DirectMessageSchema.index({ recipientId: 1, isRead: 1, createdAt: -1 });

export const DirectMessage = mongoose.model<IDirectMessage>('DirectMessage', DirectMessageSchema);
