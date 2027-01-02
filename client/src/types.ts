export type UserRole =
  | 'SUPER_ADMIN'
  | 'OWNER_COO'
  | 'REGIONAL_MANAGER'
  | 'STORE_MANAGER'
  | 'FLOOR_ASSOCIATE'
  | 'FLOOR_SUPERVISOR'
  | 'EMPLOYEE';

export interface User {
  id: string;
  fullName: string;
  employeeId: string;
  email: string;
  phone?: string;
  avatarUrl?: string;
  jobTitle?: string;
  role: UserRole;
  store?: {
    _id: string;
    name: string;
    storeCode: string;
    operatingHours?: { openTime: string; closeTime: string };
  };
  department?: {
    _id: string;
    name: string;
    code: string;
    floorNumber: number;
  };
  currentShift?: {
    isClockedIn: boolean;
    clockInTime?: string;
    clockOutTime?: string;
  };
  notificationPreferences?: {
    taskAssigned?: boolean;
    taskDueSoon?: boolean;
    taskOverdue?: boolean;
    submissionReviews?: boolean;
    emailAlerts?: boolean;
  };
}

export interface Department {
  _id: string;
  name: string;
  code: string;
  floorNumber: number;
  supervisorId?: {
    _id: string;
    fullName: string;
    email: string;
  };
}

export interface Store {
  _id: string;
  name: string;
  storeCode: string;
  address: {
    street: string;
    city: string;
    state: string;
    zip: string;
  };
  operatingHours: {
    openTime: string;
    closeTime: string;
  };
}

export interface ChecklistItem {
  id: string;
  text: string;
  isRequired: boolean;
  requiresPhoto: boolean;
  guidelines?: string;
}

export interface SOPVersion {
  version: string;
  instructions: string;
  checklistItems: ChecklistItem[];
  minPhotos: number;
  maxPhotos: number;
  aiVerificationEnabled: boolean;
  aiCriteria: string[];
  timing: {
    ackDeadlineMinutes: number;
    completionDeadlineMinutes: number;
  };
  escalationRole: string;
  publishedAt: string;
}

export interface SOPDefinition {
  _id: string;
  code: string;
  title: string;
  description: string;
  category: 'OPENING' | 'CLOSING' | 'DAILY_OPS' | 'RANDOM_AUDIT' | 'FACILITY' | 'URGENT' | 'ERP_TRIGGERED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  triggerType: 'FIXED_SCHEDULE' | 'RANDOM_WINDOW' | 'EVENT_TRIGGERED' | 'MANUAL' | 'ERP_TRIGGERED';
  applicableDepartments: string[];
  applicableRoles: string[];
  currentVersion: string;
  versions: SOPVersion[];
}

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

export interface LinkedTaskSummary {
  _id: string;
  title: string;
  status: TaskStatus;
  subStatus?: string | null;
  category: string;
  fixRound?: number;
  timestamps?: {
    assignedAt?: string;
    completionDeadline?: string;
    submittedAt?: string;
  };
}

export interface TaskInstance {
  _id: string;
  title: string;
  category: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: TaskStatus;
  subStatus?: string | null;
  parentTaskId?: LinkedTaskSummary | string | null;
  rootTaskId?: string | null;
  childTaskIds?: LinkedTaskSummary[];
  fixRound?: number;
  fixRequest?: {
    parentTaskId: string;
    requestedByUserId: string;
    requestedByName: string;
    remarks: string;
    voiceUrl?: string;
    voiceDurationSec?: number;
    selectedItemIds: string[];
    requestedAt: string;
  };
  isOverdue: boolean;
  escalationLevel: number;
  sopVersion: string;
  storeId?: { _id: string; name: string; storeCode: string };
  departmentId?: { _id: string; name: string; code: string; floorNumber: number };
  assignedUserId?: { _id: string; fullName: string; employeeId: string; role: string; email: string };
  assignedByUserId?: { _id: string; fullName: string; role: string };
  timestamps: {
    assignedAt: string;
    ackDeadline: string;
    acknowledgedAt?: string;
    completionDeadline: string;
    startedAt?: string;
    submittedAt?: string;
    verifiedAt?: string;
    closedAt?: string;
  };
  checklistSnapshot: ChecklistItem[];
  submission?: {
    checklistAnswers: Record<string, boolean>;
    checklistPhotos?: Record<string, string[]>;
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
    reviewedAt: string;
  };
  humanReview?: {
    reviewerUserId?: any;
    decision: 'APPROVED' | 'REJECTED' | 'CORRECTION_REQUIRED';
    remarks: string;
    voiceUrl?: string;
    reviewedAt: string;
  };
  comments?: TaskComment[];
}

export interface TaskComment {
  _id?: string;
  authorUserId: string;
  authorName: string;
  authorRole: string;
  text?: string;
  voiceUrl?: string;
  voiceDurationSec?: number;
  createdAt: string;
}

export interface DashboardMetrics {
  totalTasks: number;
  approvedTasks: number;
  overdueTasks: number;
  pendingReview: number;
  inProgress: number;
  complianceRate: number;
}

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

export interface NotificationItem {
  _id: string;
  recipientUserId: string;
  type: NotificationType;
  title: string;
  message: string;
  relatedEntityType?: 'TASK' | 'SUBMISSION' | 'SOP' | 'MESSAGE';
  relatedEntityId?: string;
  actionUrl?: string;
  isRead: boolean;
  readAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationListResponse {
  success: boolean;
  total: number;
  unreadCount: number;
  page: number;
  totalPages: number;
  notifications: NotificationItem[];
}
