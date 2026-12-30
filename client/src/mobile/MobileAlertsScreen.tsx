import React from 'react';
import { NotificationItem } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { formatRelativeTime } from './mobileTypes';
import { ShieldCheck, Clock, ClipboardCheck, CheckCircle2, XCircle, Bell, MessageSquare } from 'lucide-react';

interface Props {
  notifications: NotificationItem[];
  loading: boolean;
  onMarkAllRead: () => void;
  onOpenNotification: (n: NotificationItem) => void;
}

const NOTIF_META: Record<string, { bg: string; fg: string; Icon: any }> = {
  TASK_SUBMITTED: { bg: '#EDE9FE', fg: '#6D28D9', Icon: ShieldCheck },
  TASK_OVERDUE: { bg: '#FEE2E2', fg: '#B91C1C', Icon: Clock },
  TASK_DUE_SOON: { bg: '#FEF3C7', fg: '#B45309', Icon: Clock },
  TASK_ASSIGNED: { bg: '#DBEAFE', fg: '#1D4ED8', Icon: ClipboardCheck },
  TASK_REASSIGNED: { bg: '#DBEAFE', fg: '#1D4ED8', Icon: ClipboardCheck },
  SUBMISSION_APPROVED: { bg: '#DCFCE7', fg: '#15803D', Icon: CheckCircle2 },
  SUBMISSION_REJECTED: { bg: '#FEE2E2', fg: '#B91C1C', Icon: XCircle },
  RESUBMISSION_REQUESTED: { bg: '#FFEDD5', fg: '#C2410C', Icon: Clock },
  TASK_ESCALATED: { bg: '#FEE2E2', fg: '#B91C1C', Icon: Clock },
  TASK_COMMENT: { bg: '#E0E7FF', fg: '#4338CA', Icon: MessageSquare },
};

export const MobileAlertsScreen: React.FC<Props> = ({
  notifications,
  loading,
  onMarkAllRead,
  onOpenNotification,
}) => {
  const { t, tr } = useLanguage();
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const todayItems = notifications.filter((n) => new Date(n.createdAt) >= startOfToday);
  const earlierItems = notifications.filter((n) => new Date(n.createdAt) < startOfToday);
  const hasUnread = notifications.some((n) => !n.isRead);

  const renderGroup = (title: string, items: NotificationItem[]) => {
    if (items.length === 0) return null;
    return (
      <div className="space-y-2">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1">{title}</div>
        {items.map((n) => {
          const style = NOTIF_META[n.type] || { bg: '#F1F5F9', fg: '#475569', Icon: Bell };
          const IconComp = style.Icon;
          return (
            <button
              key={n._id}
              type="button"
              onClick={() => onOpenNotification(n)}
              className="w-full text-left bg-white rounded-2xl p-3.5 border flex items-start gap-3 active:scale-[0.99] transition-transform"
              style={{ borderColor: n.isRead ? '#E2E8F0' : '#C7D2FE' }}
            >
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                style={{ background: style.bg, color: style.fg }}
              >
                <IconComp className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 leading-snug line-clamp-2">
                    {tr(n.title)}
                  </span>
                  <span className="text-xs text-slate-400 shrink-0">
                    {formatRelativeTime(n.createdAt)}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5 leading-snug line-clamp-2">
                  {tr(n.message)}
                </p>
              </div>
              {!n.isRead && (
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 shrink-0 mt-1" />
              )}
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div className="pb-28">
      <div className="sticky top-0 z-10 px-4 pt-4 pb-3 flex items-center justify-between border-b border-slate-200/80 bg-[#F4F6FA] mobile-safe-top">
        <h2 className="text-lg font-bold text-slate-900">{t('alerts.title')}</h2>
        {hasUnread && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="text-xs font-bold text-indigo-600 active:opacity-70"
          >
            {t('alerts.markAllRead')}
          </button>
        )}
      </div>

      <div className="px-4 py-3 space-y-4">
        {loading && notifications.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">{t('alerts.loading')}</div>
        ) : notifications.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500 space-y-1">
            <Bell className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <div className="font-bold text-slate-700 text-sm">{t('alerts.emptyTitle')}</div>
            <div>{t('alerts.emptyDesc')}</div>
          </div>
        ) : (
          <>
            {renderGroup(t('alerts.today'), todayItems)}
            {renderGroup(t('alerts.earlier'), earlierItems)}
          </>
        )}
      </div>
    </div>
  );
};
