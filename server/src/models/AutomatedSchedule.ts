import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IAutomatedSchedule extends Document {
  organizationId: Types.ObjectId;
  storeId: Types.ObjectId;
  departmentId?: Types.ObjectId;
  sopDefinitionId: Types.ObjectId;
  name: string;
  assignedUserIds: Types.ObjectId[];
  runTime: string; // "HH:mm" 24-hour format in schedule timezone
  timezone: string; // Default "Asia/Kolkata"
  daysOfWeek: number[]; // 0 = Sun ... 6 = Sat
  ackDeadlineMinutes: number;
  completionDeadlineMinutes: number;
  priority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  isActive: boolean;
  lastRunDate?: string; // "YYYY-MM-DD" in schedule timezone
  lastRunAt?: Date;
  lastRunCreatedCount?: number;
  createdByUserId: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const AutomatedScheduleSchema = new Schema<IAutomatedSchedule>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
    storeId: { type: Schema.Types.ObjectId, ref: 'Store', required: true },
    departmentId: { type: Schema.Types.ObjectId, ref: 'Department' },
    sopDefinitionId: { type: Schema.Types.ObjectId, ref: 'SOPDefinition', required: true },
    name: { type: String, required: true, trim: true },
    assignedUserIds: [{ type: Schema.Types.ObjectId, ref: 'User', required: true }],
    runTime: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
    timezone: { type: String, default: 'Asia/Kolkata' },
    daysOfWeek: {
      type: [Number],
      default: [0, 1, 2, 3, 4, 5, 6],
    },
    ackDeadlineMinutes: { type: Number, default: 15, min: 1 },
    completionDeadlineMinutes: { type: Number, default: 60, min: 1 },
    priority: {
      type: String,
      enum: ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'],
      default: 'HIGH',
    },
    isActive: { type: Boolean, default: true },
    lastRunDate: { type: String },
    lastRunAt: { type: Date },
    lastRunCreatedCount: { type: Number, default: 0 },
    createdByUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

AutomatedScheduleSchema.index({ isActive: 1, runTime: 1 });
AutomatedScheduleSchema.index({ storeId: 1 });

export const AutomatedSchedule = mongoose.model<IAutomatedSchedule>(
  'AutomatedSchedule',
  AutomatedScheduleSchema
);
