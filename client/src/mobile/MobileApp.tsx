import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { usePermissions } from '../hooks/usePermissions';
import { useLanguage } from '../context/LanguageContext';
import { api } from '../api';
import { NotificationItem, TaskInstance } from '../types';
import { MobileTab } from './mobileTypes';
import { initNativeNotifications, notifyNewAlerts, syncFcmTokenForSession } from './nativeNotifications';
import { MobileLoginScreen } from './MobileLoginScreen';
import { MobileHomeScreen } from './MobileHomeScreen';
import { MobileTasksScreen } from './MobileTasksScreen';
import { MobileExecuteScreen } from './MobileExecuteScreen';
import { MobileApprovalsScreen } from './MobileApprovalsScreen';
import { MobileAlertsScreen } from './MobileAlertsScreen';
import { MobileProfileScreen } from './MobileProfileScreen';
import { MobileDispatchSheet } from './MobileDispatchSheet';
import { MessagesWidget } from '../components/MessagesWidget';
import { Home, ClipboardList, ShieldCheck, Bell, User, Plus } from 'lucide-react';

export const MobileApp: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const { canReview, canDispatch, isEmployee } = usePermissions();
  const { t } = useLanguage();

  const [tab, setTab] = useState<MobileTab>('home');
  const [executingTask, setExecutingTask] = useState<TaskInstance | null>(null);
  const [dispatchOpen, setDispatchOpen] = useState(false);

  const [tasks, setTasks] = useState<TaskInstance[]>([]);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const [toast, setToast] = useState('');
  const initialNotifSyncRef = useRef(true);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout((window as any).__avaniToast);
    (window as any).__avaniToast = window.setTimeout(() => setToast(''), 2400);
  }, []);

  const loadTasks = useCallback(async () => {
    if (!user) return;
    setTasksLoading(true);
    try {
      const res = isEmployee ? await api.getMyTasks() : await api.getStoreTasks();
      if (res?.success) {
        setTasks(res.tasks || []);
      }
    } catch {
      // ignore transient poll errors
    } finally {
      setTasksLoading(false);
    }
  }, [user, isEmployee]);

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    setNotifLoading(true);
    try {
      const res = await api.getNotifications({ limit: 50 });
      if (res?.success) {
        const list: NotificationItem[] = res.notifications || [];
        setNotifications(list);
        await notifyNewAlerts(user.id, list, initialNotifSyncRef.current);
        initialNotifSyncRef.current = false;
      }
    } catch {
      // ignore transient poll errors
    } finally {
      setNotifLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    initialNotifSyncRef.current = true;
    initNativeNotifications(async (taskId) => {
      try {
        const res = await api.getTaskById(taskId);
        if (res?.success && res.task) {
          if (canReview && ['SUBMITTED', 'HUMAN_REVIEW'].includes(res.task.status)) {
            setTab('approvals');
            loadTasks();
          } else {
            setExecutingTask(res.task);
          }
        }
      } catch {
        setTab('alerts');
      }
    });
    syncFcmTokenForSession();
    loadTasks();
    loadNotifications();
    const id = setInterval(() => {
      loadNotifications();
      loadTasks();
    }, 10000);
    return () => clearInterval(id);
  }, [user, canReview, loadTasks, loadNotifications]);

  if (authLoading) {
    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center gap-3 text-white"
        style={{ background: 'linear-gradient(165deg, #172554 0%, #0B1228 100%)' }}
      >
        <div className="w-12 h-12 rounded-2xl overflow-hidden border-2 border-[#F5C451] shadow-lg">
          <img src="/avani-logo.jpg" alt="AVANI" className="w-full h-full object-cover" />
        </div>
        <div className="w-6 h-6 border-2 border-white/30 border-t-[#F5C451] rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <MobileLoginScreen />;
  }

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const pendingApprovalCount = tasks.filter((t) =>
    ['SUBMITTED', 'HUMAN_REVIEW'].includes(t.status)
  ).length;

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      showToast('All alerts marked read');
    } catch {
      showToast('Could not mark alerts read');
    }
  };

  const handleOpenNotification = async (n: NotificationItem) => {
    if (!n.isRead) {
      api.markNotificationAsRead(n._id).catch(() => {});
      setNotifications((prev) =>
        prev.map((item) => (item._id === n._id ? { ...item, isRead: true } : item))
      );
    }
    if (n.relatedEntityId) {
      const existing = tasks.find((t) => t._id === n.relatedEntityId);
      if (existing) {
        if (canReview && ['SUBMITTED', 'HUMAN_REVIEW'].includes(existing.status)) {
          setTab('approvals');
        } else {
          setExecutingTask(existing);
        }
        return;
      }
      try {
        const res = await api.getTaskById(n.relatedEntityId);
        if (res?.success && res.task) {
          if (canReview && ['SUBMITTED', 'HUMAN_REVIEW'].includes(res.task.status)) {
            setTab('approvals');
          } else {
            setExecutingTask(res.task);
          }
          return;
        }
      } catch {
        // fallback to tasks tab
      }
    }
    setTab('tasks');
  };

  // Full-screen push flow for executing a task
  if (executingTask) {
    return (
      <>
        <MobileExecuteScreen
          task={executingTask}
          onBack={() => setExecutingTask(null)}
          onRefresh={loadTasks}
          onToast={showToast}
        />
        {toast && (
          <div className="fixed left-4 right-4 bottom-24 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-medium text-center shadow-lg">
            {toast}
          </div>
        )}
      </>
    );
  }

  const navItems: Array<{ key: MobileTab; label: string; Icon: any; badge?: number }> = [
    { key: 'home', label: t('nav.home'), Icon: Home },
    { key: 'tasks', label: t('nav.tasks'), Icon: ClipboardList },
    ...(canReview
      ? [{ key: 'approvals' as MobileTab, label: t('nav.approve'), Icon: ShieldCheck, badge: pendingApprovalCount }]
      : []),
    { key: 'alerts', label: t('nav.alerts'), Icon: Bell, badge: unreadCount },
    { key: 'profile', label: t('nav.profile'), Icon: User },
  ];

  const showFab = canDispatch && (tab === 'home' || tab === 'tasks');

  return (
    <div className="min-h-screen bg-[#F4F6FA] text-slate-900 relative">
      {tab === 'home' && (
        <MobileHomeScreen
          tasks={tasks}
          unreadCount={unreadCount}
          onOpenTab={setTab}
          onOpenTask={setExecutingTask}
          onToast={showToast}
        />
      )}
      {tab === 'tasks' && (
        <MobileTasksScreen
          tasks={tasks}
          loading={tasksLoading}
          onRefresh={loadTasks}
          onOpenTask={setExecutingTask}
        />
      )}
      {tab === 'approvals' && (
        <MobileApprovalsScreen
          tasks={tasks}
          onRefresh={() => {
            loadTasks();
            loadNotifications();
          }}
          onToast={showToast}
          onGoHome={() => setTab('home')}
        />
      )}
      {tab === 'alerts' && (
        <MobileAlertsScreen
          notifications={notifications}
          loading={notifLoading}
          onMarkAllRead={handleMarkAllRead}
          onOpenNotification={handleOpenNotification}
        />
      )}
      {tab === 'profile' && <MobileProfileScreen onToast={showToast} />}

      {/* Floating Dispatch Action Button */}
      {showFab && (
        <button
          type="button"
          onClick={() => setDispatchOpen(true)}
          className="fixed right-4 bottom-24 z-30 h-12 px-4 rounded-2xl text-white font-bold text-xs flex items-center gap-1.5 shadow-xl active:scale-95 transition-transform"
          style={{
            background: 'linear-gradient(135deg, #4F46E5 0%, #3730A3 100%)',
            boxShadow: '0 10px 25px -5px rgba(79,70,229,0.55)',
          }}
        >
          <Plus className="w-4 h-4" strokeWidth={2.5} />
          <span>{t('dispatch.button')}</span>
        </button>
      )}

      {/* Material 3 Bottom Navigation Bar */}
      <nav className="fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 px-1 pt-2 pb-2 flex items-center justify-around mobile-safe-bottom">
        {navItems.map(({ key, label, Icon, badge }) => {
          const active = tab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => {
                setTab(key);
                window.scrollTo({ top: 0 });
              }}
              className="flex-1 flex flex-col items-center gap-0.5 py-0.5 active:scale-95 transition-transform"
            >
              <div
                className="relative px-3.5 py-1 rounded-full transition-colors"
                style={{
                  background: active ? '#EEF2FF' : 'transparent',
                  color: active ? '#4F46E5' : '#64748B',
                }}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} />
                {badge && badge > 0 ? (
                  <span className="absolute -top-0.5 right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {badge > 9 ? '9+' : badge}
                  </span>
                ) : null}
              </div>
              <span
                className={`text-xs ${active ? 'font-bold' : 'font-medium'}`}
                style={{ color: active ? '#172554' : '#64748B' }}
              >
                {label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Dispatch Bottom Sheet */}
      {dispatchOpen && (
        <MobileDispatchSheet
          onClose={() => setDispatchOpen(false)}
          onDispatched={() => {
            loadTasks();
            loadNotifications();
            setTab('tasks');
          }}
          onToast={showToast}
        />
      )}

      {/* Floating Internal Messages & Free Voice Call Bubble */}
      <MessagesWidget mobile />

      {/* Toast */}
      {toast && (
        <div className="fixed left-4 right-4 bottom-24 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-medium text-center shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
};
