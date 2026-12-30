import React, { useState, useEffect, useRef } from 'react';
import { api } from '../api';
import { NotificationItem } from '../types';
import { useLanguage } from '../context/LanguageContext';
import {
  Bell,
  Check,
  CheckCheck,
  Clock,
  AlertTriangle,
  FileCheck,
  XCircle,
  ExternalLink,
  ChevronRight,
} from 'lucide-react';

interface Props {
  onNavigateToTask?: (taskId: string) => void;
  onNavigateToSubmission?: (submissionId: string) => void;
  onOpenNotificationCenter?: () => void;
  unreadCount: number;
  onRefreshCount: () => void;
}

export const NotificationPopover: React.FC<Props> = ({
  onNavigateToTask,
  onNavigateToSubmission,
  onOpenNotificationCenter,
  unreadCount,
  onRefreshCount,
}) => {
  const { t, tr } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  const fetchRecent = async () => {
    setLoading(true);
    try {
      const res = await api.getNotifications({ limit: 5 });
      if (res.success) {
        setNotifications(res.notifications);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchRecent();
    }
  }, [isOpen]);

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleMarkAsRead = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await api.markNotificationAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      onRefreshCount();
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      onRefreshCount();
    } catch (err) {
      console.error(err);
    }
  };

  const handleClickItem = (item: NotificationItem) => {
    if (!item.isRead) {
      api.markNotificationAsRead(item._id).catch(() => {});
      onRefreshCount();
    }
    setIsOpen(false);

    if (item.relatedEntityType === 'TASK' && item.relatedEntityId && onNavigateToTask) {
      onNavigateToTask(item.relatedEntityId);
    } else if (item.relatedEntityType === 'SUBMISSION' && item.relatedEntityId && onNavigateToSubmission) {
      onNavigateToSubmission(item.relatedEntityId);
    } else if (onOpenNotificationCenter) {
      onOpenNotificationCenter();
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'TASK_ASSIGNED':
      case 'TASK_REASSIGNED':
        return <Clock className="w-4 h-4 text-indigo-600" />;
      case 'TASK_DUE_SOON':
        return <Clock className="w-4 h-4 text-amber-500" />;
      case 'TASK_OVERDUE':
        return <AlertTriangle className="w-4 h-4 text-rose-600" />;
      case 'TASK_SUBMITTED':
        return <FileCheck className="w-4 h-4 text-purple-600" />;
      case 'SUBMISSION_APPROVED':
        return <Check className="w-4 h-4 text-emerald-600" />;
      case 'SUBMISSION_REJECTED':
      case 'RESUBMISSION_REQUESTED':
        return <XCircle className="w-4 h-4 text-rose-500" />;
      default:
        return <Bell className="w-4 h-4 text-slate-500" />;
    }
  };

  const formatTimeAgo = (dateStr: string) => {
    const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  };

  return (
    <div className="relative" ref={popoverRef}>
      {/* Bell Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors relative"
        title="Notifications"
        aria-label="Open notifications menu"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="min-w-4 h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center absolute -top-0.5 -right-0.5 shadow-xs">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Popover Dropdown */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150">
          {/* Header */}
          <div className="p-3.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900 text-xs">{t('nav.notifications')}</span>
              {unreadCount > 0 && (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                  {unreadCount} {t('notif.unread').toLowerCase()}
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="text-[11px] font-medium text-indigo-600 hover:text-indigo-800 flex items-center gap-1 transition-colors"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>{t('alerts.markAllRead')}</span>
              </button>
            )}
          </div>

          {/* List */}
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {loading ? (
              <div className="py-8 text-center text-xs text-slate-400">Loading notifications...</div>
            ) : notifications.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400 flex flex-col items-center gap-2">
                <Bell className="w-6 h-6 text-slate-300" />
                <span>No notifications yet</span>
              </div>
            ) : (
              notifications.map((item) => (
                <div
                  key={item._id}
                  onClick={() => handleClickItem(item)}
                  className={`p-3 text-xs cursor-pointer transition-colors flex items-start gap-2.5 hover:bg-slate-50 ${
                    !item.isRead ? 'bg-indigo-50/40' : ''
                  }`}
                >
                  <div className="p-1.5 rounded-lg bg-white border border-slate-200 shrink-0 mt-0.5">
                    {getIcon(item.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <h4
                        className={`text-xs truncate ${
                          !item.isRead ? 'font-bold text-slate-900' : 'font-medium text-slate-700'
                        }`}
                      >
                        {tr(item.title)}
                      </h4>
                      <span className="text-[10px] text-slate-400 shrink-0 font-mono">
                        {formatTimeAgo(item.createdAt)}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5 leading-snug">
                      {tr(item.message)}
                    </p>
                  </div>
                  {!item.isRead && (
                    <button
                      onClick={(e) => handleMarkAsRead(item._id, e)}
                      title="Mark as read"
                      className="p-1 rounded-md text-slate-400 hover:text-indigo-600 hover:bg-indigo-100/50 transition-colors shrink-0"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          <div className="p-2.5 border-t border-slate-100 bg-slate-50/50 text-center">
            <button
              onClick={() => {
                setIsOpen(false);
                if (onOpenNotificationCenter) onOpenNotificationCenter();
              }}
              className="w-full py-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center justify-center gap-1 transition-colors"
            >
              <span>{t('notif.viewAll')}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
