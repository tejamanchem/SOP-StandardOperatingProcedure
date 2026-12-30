import mongoose, { Document, Schema, Types } from 'mongoose';

export type NotificationType =
  | 'TASK_ASSIGNED'
  | 'TASK_DUE_SOON'
  | 'TASK_OVERDUE'
  | 'TASK_SUBMITTED'
  | 'SUBMISSION_APPROVED'
  | 'SUBMISSION_REJECTED'
  | 'RESUBMISSION_REQUESTED'
  | 'TASK_REASSIGNED'
  | 'TASK_ESCALATED'
  | 'TASK_COMMENT'
  | 'DIRECT_MESSAGE'
  | 'INCOMING_CALL';

export interface INotification extends Document {
  recipientUserId: Types.ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  relatedEntityType: 'TASK' | 'SUBMISSION' | 'SOP' | 'MESSAGE';
  relatedEntityId?: Types.ObjectId;
  actionUrl?: string;
  isRead: boolean;
  readAt?: Date;
  deduplicationKey?: string;
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    recipientUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: {
      type: String,
      enum: [
        'TASK_ASSIGNED',
        'TASK_DUE_SOON',
        'TASK_OVERDUE',
        'TASK_SUBMITTED',
        'SUBMISSION_APPROVED',
        'SUBMISSION_REJECTED',
        'RESUBMISSION_REQUESTED',
        'TASK_REASSIGNED',
        'TASK_ESCALATED',
        'TASK_COMMENT',
        'DIRECT_MESSAGE',
        'INCOMING_CALL',
      ],
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    relatedEntityType: { type: String, enum: ['TASK', 'SUBMISSION', 'SOP', 'MESSAGE'], default: 'TASK' },
    relatedEntityId: { type: Schema.Types.ObjectId, index: true },
    actionUrl: { type: String, trim: true },
    isRead: { type: Boolean, default: false, index: true },
    readAt: { type: Date },
    deduplicationKey: { type: String, index: true },
  },
  { timestamps: true }
);

NotificationSchema.index({ recipientUserId: 1, isRead: 1, createdAt: -1 });

export const Notification = mongoose.model<INotification>('Notification', NotificationSchema);
