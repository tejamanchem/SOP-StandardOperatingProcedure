import mongoose, { Document, Schema, Types } from 'mongoose';
import bcrypt from 'bcryptjs';

export type UserRole =
  | 'SUPER_ADMIN'
  | 'OWNER_COO'
  | 'REGIONAL_MANAGER'
  | 'STORE_MANAGER'
  | 'FLOOR_ASSOCIATE'
  | 'FLOOR_SUPERVISOR'
  | 'EMPLOYEE';

export interface IUser extends Document {
  organizationId: Types.ObjectId;
  storeId?: Types.ObjectId;
  departmentId?: Types.ObjectId;
  employeeId: string;
  fullName: string;
  email: string;
  phone?: string;
  avatarUrl?: string;
  jobTitle?: string;
  notificationPreferences?: {
    taskAssigned?: boolean;
    taskDueSoon?: boolean;
    taskOverdue?: boolean;
    submissionReviews?: boolean;
    emailAlerts?: boolean;
  };
  passwordHash: string;
  role: UserRole;
  isActive: boolean;
  maxConcurrentTasks: number;
  pushTokens?: string[];
  currentShift?: {
    isClockedIn: boolean;
    clockInTime?: Date;
    clockOutTime?: Date;
  };
  comparePassword(candidatePassword: string): Promise<boolean>;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
    storeId: { type: Schema.Types.ObjectId, ref: 'Store' },
    departmentId: { type: Schema.Types.ObjectId, ref: 'Department' },
    employeeId: { type: String, required: true, unique: true, uppercase: true, trim: true },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, default: '' },
    avatarUrl: { type: String, default: '' },
    jobTitle: { type: String, default: '' },
    notificationPreferences: {
      taskAssigned: { type: Boolean, default: true },
      taskDueSoon: { type: Boolean, default: true },
      taskOverdue: { type: Boolean, default: true },
      submissionReviews: { type: Boolean, default: true },
      emailAlerts: { type: Boolean, default: false },
    },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ['SUPER_ADMIN', 'OWNER_COO', 'REGIONAL_MANAGER', 'STORE_MANAGER', 'FLOOR_ASSOCIATE', 'FLOOR_SUPERVISOR', 'EMPLOYEE'],
      default: 'EMPLOYEE',
    },
    isActive: { type: Boolean, default: true },
    maxConcurrentTasks: { type: Number, default: 3 },
    pushTokens: [{ type: String }],
    currentShift: {
      isClockedIn: { type: Boolean, default: false },
      clockInTime: { type: Date },
      clockOutTime: { type: Date },
    },
  },
  { timestamps: true }
);

UserSchema.methods.comparePassword = async function (candidatePassword: string): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

export const User = mongoose.model<IUser>('User', UserSchema);
