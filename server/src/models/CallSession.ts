import mongoose, { Document, Schema, Types } from 'mongoose';

export type CallStatus = 'RINGING' | 'ACCEPTED' | 'DECLINED' | 'ENDED' | 'MISSED';

export interface ICallSession extends Document {
  organizationId: Types.ObjectId;
  callerId: Types.ObjectId;
  calleeId: Types.ObjectId;
  status: CallStatus;
  offer: Record<string, any>;
  answer?: Record<string, any>;
  callerCandidates: Record<string, any>[];
  calleeCandidates: Record<string, any>[];
  startedAt: Date;
  answeredAt?: Date;
  endedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const CallSessionSchema = new Schema<ICallSession>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
    callerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    calleeId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: {
      type: String,
      enum: ['RINGING', 'ACCEPTED', 'DECLINED', 'ENDED', 'MISSED'],
      default: 'RINGING',
      index: true,
    },
    offer: { type: Schema.Types.Mixed, required: true },
    answer: { type: Schema.Types.Mixed },
    callerCandidates: { type: [Schema.Types.Mixed] as any, default: [] },
    calleeCandidates: { type: [Schema.Types.Mixed] as any, default: [] },
    startedAt: { type: Date, default: Date.now },
    answeredAt: { type: Date },
    endedAt: { type: Date },
  },
  { timestamps: true }
);

CallSessionSchema.index({ calleeId: 1, status: 1, startedAt: -1 });

export const CallSession = mongoose.model<ICallSession>('CallSession', CallSessionSchema);
