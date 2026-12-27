import mongoose, { Document, Schema, Types } from 'mongoose';

export type SOPCategory =
  | 'OPENING'
  | 'CLOSING'
  | 'DAILY_OPS'
  | 'RANDOM_AUDIT'
  | 'FACILITY'
  | 'URGENT'
  | 'ERP_TRIGGERED';

export type SOPPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface IChecklistItem {
  id: string;
  text: string;
  isRequired: boolean;
  requiresPhoto: boolean;
  guidelines?: string;
}

export interface ISOPVersionEmbedded {
  version: string;
  instructions: string;
  checklistItems: IChecklistItem[];
  minPhotos: number;
  maxPhotos: number;
  aiVerificationEnabled: boolean;
  aiCriteria: string[];
  timing: {
    ackDeadlineMinutes: number;
    completionDeadlineMinutes: number;
  };
  escalationRole: string; // Target role if overdue
  publishedAt: Date;
  publishedBy?: Types.ObjectId;
}

export interface ISOPDefinition extends Document {
  organizationId: Types.ObjectId;
  code: string;
  title: string;
  description: string;
  category: SOPCategory;
  priority: SOPPriority;
  triggerType: 'FIXED_SCHEDULE' | 'RANDOM_WINDOW' | 'EVENT_TRIGGERED' | 'MANUAL' | 'ERP_TRIGGERED';
  scheduleConfig?: {
    fixedTime?: string; // e.g. "09:30"
    randomFrequencyPerDay?: number;
    windowStart?: string; // "11:00"
    windowEnd?: string; // "19:00"
  };
  applicableDepartments: string[]; // e.g. ["ETHNIC", "WESTERN", "BILLING"] or ["*"] for all
  applicableRoles: string[]; // e.g. ["EMPLOYEE", "FLOOR_SUPERVISOR"]
  currentVersion: string;
  versions: ISOPVersionEmbedded[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ChecklistItemSchema = new Schema<IChecklistItem>(
  {
    id: { type: String, required: true },
    text: { type: String, required: true },
    isRequired: { type: Boolean, default: true },
    requiresPhoto: { type: Boolean, default: false },
    guidelines: { type: String, default: '' },
  },
  { _id: false }
);

const SOPVersionEmbeddedSchema = new Schema<ISOPVersionEmbedded>(
  {
    version: { type: String, required: true },
    instructions: { type: String, required: true },
    checklistItems: [ChecklistItemSchema],
    minPhotos: { type: Number, default: 1 },
    maxPhotos: { type: Number, default: 5 },
    aiVerificationEnabled: { type: Boolean, default: true },
    aiCriteria: [{ type: String }],
    timing: {
      ackDeadlineMinutes: { type: Number, default: 10 },
      completionDeadlineMinutes: { type: Number, default: 30 },
    },
    escalationRole: { type: String, default: 'STORE_MANAGER' },
    publishedAt: { type: Date, default: Date.now },
    publishedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { _id: false }
);

const SOPDefinitionSchema = new Schema<ISOPDefinition>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    category: {
      type: String,
      enum: ['OPENING', 'CLOSING', 'DAILY_OPS', 'RANDOM_AUDIT', 'FACILITY', 'URGENT', 'ERP_TRIGGERED'],
      required: true,
    },
    priority: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
      default: 'MEDIUM',
    },
    triggerType: {
      type: String,
      enum: ['FIXED_SCHEDULE', 'RANDOM_WINDOW', 'EVENT_TRIGGERED', 'MANUAL', 'ERP_TRIGGERED'],
      default: 'FIXED_SCHEDULE',
    },
    scheduleConfig: {
      fixedTime: { type: String },
      randomFrequencyPerDay: { type: Number },
      windowStart: { type: String },
      windowEnd: { type: String },
    },
    applicableDepartments: [{ type: String }],
    applicableRoles: [{ type: String }],
    currentVersion: { type: String, default: '1.0.0' },
    versions: [SOPVersionEmbeddedSchema],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const SOPDefinition = mongoose.model<ISOPDefinition>('SOPDefinition', SOPDefinitionSchema);
