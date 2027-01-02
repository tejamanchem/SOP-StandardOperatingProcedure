import mongoose, { Document, Schema, Types } from 'mongoose';

export type TaskStatus =
  | 'CREATED'
  | 'ASSIGNED'
  | 'ACKNOWLEDGED'
  | 'IN_PROGRESS'
  | 'SUBMITTED'
  | 'AI_VERIFICATION'
  | 'AI_VERIFIED'
  | 'CORRECTION_REQUIRED'
  | 'HUMAN_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'CANCELLED';

export interface ISOPInstance extends Document {
  organizationId: Types.ObjectId;
  storeId: Types.ObjectId;
  departmentId?: Types.ObjectId;
  sopDefinitionId: Types.ObjectId;
  sopVersion: string;
  assignedUserId: Types.ObjectId;
  assignedByUserId?: Types.ObjectId;
  title: string;
  category: string;
  priority: string;
  status: TaskStatus;
  subStatus?: string | null;
  parentTaskId?: Types.ObjectId | null;
  rootTaskId?: Types.ObjectId | null;
  childTaskIds?: Types.ObjectId[];
  fixRound?: number;
  fixRequest?: {
    parentTaskId: Types.ObjectId;
    requestedByUserId: Types.ObjectId;
    requestedByName: string;
    remarks: string;
    voiceUrl?: string;
    voiceDurationSec?: number;
    selectedItemIds: string[];
    requestedAt: Date;
  };
  isOverdue: boolean;
  escalationLevel: number;
  timestamps: {
    assignedAt: Date;
    ackDeadline: Date;
    acknowledgedAt?: Date;
    completionDeadline: Date;
    startedAt?: Date;
    submittedAt?: Date;
    verifiedAt?: Date;
    closedAt?: Date;
  };
  checklistSnapshot: Array<{
    id: string;
    text: string;
    isRequired: boolean;
    requiresPhoto: boolean;
  }>;
  submission?: {
    checklistAnswers: Map<string, boolean>;
    checklistPhotos?: Map<string, string[]>;
    photoEvidenceUrls: string[];
    employeeNotes?: string;
  };
  aiResult?: {
    overallOutcome: 'AI_VERIFIED' | 'CORRECTION_REQUIRED' | 'HUMAN_REVIEW';
    confidence: number;
    observations: string;
    criteriaDetails: Array<{
      criterion: string;
      status: 'PASSED' | 'FAILED' | 'UNCERTAIN';
      notes?: string;
    }>;
    reviewedAt: Date;
  };
  humanReview?: {
    reviewerUserId: Types.ObjectId;
    decision: 'APPROVED' | 'REJECTED' | 'CORRECTION_REQUIRED';
    remarks: string;
    voiceUrl?: string;
    reviewedAt: Date;
  };
  comments?: Array<{
    _id?: Types.ObjectId;
    authorUserId: Types.ObjectId;
    authorName: string;
    authorRole: string;
    text?: string;
    voiceUrl?: string;
    voiceDurationSec?: number;
    createdAt: Date;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

const SOPInstanceSchema = new Schema<ISOPInstance>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
    storeId: { type: Schema.Types.ObjectId, ref: 'Store', required: true },
    departmentId: { type: Schema.Types.ObjectId, ref: 'Department' },
    sopDefinitionId: { type: Schema.Types.ObjectId, ref: 'SOPDefinition', required: true },
    sopVersion: { type: String, required: true },
    assignedUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    assignedByUserId: { type: Schema.Types.ObjectId, ref: 'User' },
    title: { type: String, required: true },
    category: { type: String, required: true },
    priority: { type: String, default: 'MEDIUM' },
    status: {
      type: String,
      enum: [
        'CREATED',
        'ASSIGNED',
        'ACKNOWLEDGED',
        'IN_PROGRESS',
        'SUBMITTED',
        'AI_VERIFICATION',
        'AI_VERIFIED',
        'CORRECTION_REQUIRED',
        'HUMAN_REVIEW',
        'APPROVED',
        'REJECTED',
        'CANCELLED',
      ],
      default: 'ASSIGNED',
    },
    subStatus: { type: String, default: null, index: true },
    parentTaskId: { type: Schema.Types.ObjectId, ref: 'SOPInstance', default: null, index: true },
    rootTaskId: { type: Schema.Types.ObjectId, ref: 'SOPInstance', default: null, index: true },
    childTaskIds: [{ type: Schema.Types.ObjectId, ref: 'SOPInstance' }],
    fixRound: { type: Number, default: 0 },
    fixRequest: {
      parentTaskId: { type: Schema.Types.ObjectId, ref: 'SOPInstance' },
      requestedByUserId: { type: Schema.Types.ObjectId, ref: 'User' },
      requestedByName: { type: String, default: '' },
      remarks: { type: String, default: '' },
      voiceUrl: { type: String, default: '' },
      voiceDurationSec: { type: Number },
      selectedItemIds: [{ type: String }],
      requestedAt: { type: Date },
    },
    isOverdue: { type: Boolean, default: false },
    escalationLevel: { type: Number, default: 0 },
    timestamps: {
      assignedAt: { type: Date, default: Date.now },
      ackDeadline: { type: Date, required: true },
      acknowledgedAt: { type: Date },
      completionDeadline: { type: Date, required: true },
      startedAt: { type: Date },
      submittedAt: { type: Date },
      verifiedAt: { type: Date },
      closedAt: { type: Date },
    },
    checklistSnapshot: [
      {
        id: { type: String, required: true },
        text: { type: String, required: true },
        isRequired: { type: Boolean, default: true },
        requiresPhoto: { type: Boolean, default: false },
      },
    ],
    submission: {
      checklistAnswers: { type: Map, of: Boolean },
      checklistPhotos: { type: Map, of: [String] },
      photoEvidenceUrls: [{ type: String }],
      employeeNotes: { type: String, default: '' },
    },
    aiResult: {
      overallOutcome: { type: String, enum: ['AI_VERIFIED', 'CORRECTION_REQUIRED', 'HUMAN_REVIEW'] },
      confidence: { type: Number },
      observations: { type: String },
      criteriaDetails: [
        {
          criterion: { type: String },
          status: { type: String, enum: ['PASSED', 'FAILED', 'UNCERTAIN'] },
          notes: { type: String },
        },
      ],
      reviewedAt: { type: Date },
    },
    humanReview: {
      reviewerUserId: { type: Schema.Types.ObjectId, ref: 'User' },
      decision: { type: String, enum: ['APPROVED', 'REJECTED', 'CORRECTION_REQUIRED'] },
      remarks: { type: String },
      voiceUrl: { type: String, default: '' },
      reviewedAt: { type: Date },
    },
    comments: [
      {
        authorUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        authorName: { type: String, required: true },
        authorRole: { type: String, required: true },
        text: { type: String, default: '' },
        voiceUrl: { type: String, default: '' },
        voiceDurationSec: { type: Number },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

SOPInstanceSchema.index({ storeId: 1, status: 1 });
SOPInstanceSchema.index({ assignedUserId: 1, status: 1 });
SOPInstanceSchema.index({ 'timestamps.ackDeadline': 1 });
SOPInstanceSchema.index({ 'timestamps.completionDeadline': 1 });

export const SOPInstance = mongoose.model<ISOPInstance>('SOPInstance', SOPInstanceSchema);
