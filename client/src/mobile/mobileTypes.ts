import { TaskStatus } from '../types';

export type MobileTab = 'home' | 'tasks' | 'approvals' | 'alerts' | 'profile';
export type MobileScreen = MobileTab | 'execute';

export interface StatusStyle {
  label: string;
  bg: string;
  text: string;
  bar: string;
}

export const MOBILE_STATUS_META: Record<string, StatusStyle> = {
  CREATED: { label: 'New', bg: '#E0E7FF', text: '#3730A3', bar: '#6366F1' },
  ASSIGNED: { label: 'Pending', bg: '#FEF3C7', text: '#92400E', bar: '#F59E0B' },
  ACKNOWLEDGED: { label: 'Started', bg: '#DBEAFE', text: '#1E40AF', bar: '#3B82F6' },
  IN_PROGRESS: { label: 'In Progress', bg: '#DBEAFE', text: '#1E40AF', bar: '#2563EB' },
  SUBMITTED: { label: 'Submitted', bg: '#EDE9FE', text: '#5B21B6', bar: '#7C3AED' },
  HUMAN_REVIEW: { label: 'Review', bg: '#EDE9FE', text: '#5B21B6', bar: '#7C3AED' },
  CORRECTION_REQUIRED: { label: 'Needs Fix', bg: '#FFEDD5', text: '#9A3412', bar: '#EA580C' },
  APPROVED: { label: 'Approved', bg: '#DCFCE7', text: '#166534', bar: '#16A34A' },
  REJECTED: { label: 'Rejected', bg: '#FEE2E2', text: '#991B1B', bar: '#DC2626' },
  CANCELLED: { label: 'Cancelled', bg: '#F1F5F9', text: '#475569', bar: '#94A3B8' },
  OVERDUE: { label: 'Overdue', bg: '#FEE2E2', text: '#991B1B', bar: '#DC2626' },
};

export function getStatusStyle(status: TaskStatus, isOverdue?: boolean): StatusStyle {
  if (isOverdue && !['APPROVED', 'REJECTED', 'SUBMITTED', 'HUMAN_REVIEW', 'CANCELLED'].includes(status)) {
    return MOBILE_STATUS_META.OVERDUE;
  }
  return MOBILE_STATUS_META[status] || MOBILE_STATUS_META.ASSIGNED;
}

export function formatDueShort(deadline?: string, status?: TaskStatus, isOverdue?: boolean): string {
  if (status === 'APPROVED') return 'Approved';
  if (status === 'REJECTED') return 'Rejected';
  if (!deadline) return 'No due date';
  const diffMs = new Date(deadline).getTime() - Date.now();
  const diffMin = Math.round(diffMs / 60000);
  if (diffMin < 0 || isOverdue) {
    const abs = Math.abs(diffMin);
    if (abs < 60) return `${abs}m overdue`;
    if (abs < 1440) return `${Math.round(abs / 60)}h overdue`;
    return `${Math.round(abs / 1440)}d overdue`;
  }
  if (diffMin < 60) return `${diffMin}m left`;
  if (diffMin < 1440) return `${Math.round(diffMin / 60)}h left`;
  return new Date(deadline).toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function formatRelativeTime(iso?: string): string {
  if (!iso) return '';
  const diffMin = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffMin < 1440) return `${Math.round(diffMin / 60)}h ago`;
  return new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function getInitials(name?: string): string {
  if (!name) return 'U';
  const clean = name.replace(/\(.*?\)/g, '').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
