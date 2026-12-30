import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { NavigationPage } from './Sidebar';
import { NotificationPopover } from './NotificationPopover';
import { LanguageSwitcher } from './LanguageSwitcher';
import { useLanguage } from '../context/LanguageContext';
import { resolveAssetUrl } from '../api';
import {
  Search,
  Clock,
  CheckCircle,
  Plus,
  Store as StoreIcon,
  ChevronDown,
  User as UserIcon,
  Settings as SettingsIcon,
  LogOut,
  Bell,
} from 'lucide-react';

interface Props {
  activePage: NavigationPage;
  onOpenDispatchModal?: () => void;
  collapsed: boolean;
  unreadNotificationCount?: number;
  onRefreshNotifications?: () => void;
  onNavigateToPage?: (page: NavigationPage) => void;
  onNavigateToTask?: (taskId: string) => void;
  onNavigateToSubmission?: (submissionId: string) => void;
}

const pageTitles: Record<NavigationPage, { title: string; category: string; description: string }> = {
  analytics: {
    category: 'Operations',
    title: 'Analytics Dashboard',
    description: 'Store compliance metrics, completion trends, and performance distribution.',
  },
  'task-monitoring': {
    category: 'Operations',
    title: 'Task Monitoring Desk',
    description: 'Track all assigned SOP tasks across departments, roles, and stores.',
  },
  submissions: {
    category: 'Operations',
    title: 'Submissions & Evidence Review',
    description: 'Inspect completed tasks, photographic evidence, and manage sign-offs.',
  },
  'my-tasks': {
    category: 'Operations',
    title: 'My Tasks Queue',
    description: 'Personal standard operating tasks assigned to your shift.',
  },
  dispatch: {
    category: 'Management',
    title: 'Dispatch SOP Tasks',
    description: 'Configure and assign operational tasks to floor staff and teams.',
  },
  'automated-schedules': {
    category: 'Management',
    title: 'Automated Daily SOPs',
    description: 'Schedule daily recurring SOP tasks assigned automatically at a set time.',
  },
  'sop-management': {
    category: 'Management',
    title: 'SOP Management',
    description: 'Create, edit, categorize, and govern standard operating procedures.',
  },
  'stores-teams': {
    category: 'Management',
    title: 'Stores & Teams',
    description: 'Manage showroom branches, departments, floor supervisors, and staff roster.',
  },
  notifications: {
    category: 'System',
    title: 'Notification Center',
    description: 'Operational alerts, assignment notifications, and deadline reminders.',
  },
  integrations: {
    category: 'System',
    title: 'Cloud ERP Integrations',
    description: 'Configure automated event-driven SOP workflows and webhook endpoints.',
  },
  settings: {
    category: 'System',
    title: 'Settings & Profile Governance',
    description: 'Personal profile settings, credentials, and institutional role governance.',
  },
};

export const Header: React.FC<Props> = ({
  activePage,
  onOpenDispatchModal,
  collapsed,
  unreadNotificationCount = 0,
  onRefreshNotifications = () => {},
  onNavigateToPage,
  onNavigateToTask,
  onNavigateToSubmission,
}) => {
  const { user, toggleShift, logout } = useAuth();
  const { t, tr } = useLanguage();
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  const navKeyMap: Record<NavigationPage, string> = {
    analytics: 'nav.analytics',
    'task-monitoring': 'nav.taskMonitoring',
    submissions: 'nav.submissions',
    'my-tasks': 'nav.myTasks',
    dispatch: 'nav.dispatch',
    'automated-schedules': 'nav.automatedSchedules',
    'sop-management': 'nav.sopManagement',
    'stores-teams': 'nav.storesTeams',
    notifications: 'nav.notifications',
    integrations: 'nav.integrations',
    settings: 'nav.settings',
  };

  const pageInfo = pageTitles[activePage] || {
    category: 'Dashboard',
    title: 'Operations',
    description: 'AVANI Retail SOP Management Platform',
  };
  const localizedTitle = t(navKeyMap[activePage], pageInfo.title);

  const isExecutive = user?.role === 'SUPER_ADMIN' || user?.role === 'OWNER_COO';
  const isManager = user?.role === 'STORE_MANAGER';

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setShowAccountMenu(false);
      }
    };
    if (showAccountMenu) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutside);
    };
  }, [showAccountMenu]);

  return (
    <header className="h-16 bg-white border-b border-slate-200 sticky top-0 z-20 px-6 flex items-center justify-between transition-all shadow-xs">
      {/* Page Title & Breadcrumb */}
      <div>
        <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
          <span className="font-serif tracking-widest text-slate-800 font-bold">AVANI</span>
          <span>/</span>
          <span>{t(`header.cat.${pageInfo.category.toLowerCase()}`, pageInfo.category)}</span>
          <span>/</span>
          <span className="text-slate-900 font-semibold">{localizedTitle}</span>
        </div>
        <h1 className="text-base sm:text-lg font-bold text-slate-900 leading-tight">
          {localizedTitle}
        </h1>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-3">
        {/* Global Search Bar */}
        <div className="hidden lg:flex items-center relative w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            placeholder={t('header.searchPlaceholder')}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-8 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white transition-all"
          />
          <kbd className="absolute right-2.5 top-2 text-[10px] font-mono text-slate-400 bg-slate-200/60 px-1.5 py-0.2 rounded">
            ⌘K
          </kbd>
        </div>

        {/* Language Toggle (EN / తెలుగు / हिन्दी) */}
        <LanguageSwitcher variant="light" className="hidden sm:inline-flex" />
        <LanguageSwitcher variant="compact" className="sm:hidden" />

        {/* Store Branch Badge */}
        <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 font-medium">
          <StoreIcon className="w-3.5 h-3.5 text-[#D4AF37]" />
          <span>{user?.store?.name ? tr(user.store.name) : t('home.allStores')}</span>
        </div>

        {/* Shift Clock-in Button */}
        <button
          onClick={toggleShift}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
            user?.currentShift?.isClockedIn
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 shadow-xs'
              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
          }`}
          title="Toggle Shift Attendance"
        >
          {user?.currentShift?.isClockedIn ? (
            <>
              <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
              <span>{t('home.shiftActive')}</span>
            </>
          ) : (
            <>
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>{t('home.clockIn')}</span>
            </>
          )}
        </button>

        {/* Quick Dispatch SOP Task Button */}
        {(isExecutive || isManager) && onOpenDispatchModal && (
          <button
            onClick={onOpenDispatchModal}
            className="hidden md:flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs shadow-xs transition-all"
          >
            <Plus className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>{t('dispatch.button')}</span>
          </button>
        )}

        {/* Functional In-App Notification Bell & Popover */}
        <NotificationPopover
          unreadCount={unreadNotificationCount}
          onRefreshCount={onRefreshNotifications}
          onNavigateToTask={onNavigateToTask}
          onNavigateToSubmission={onNavigateToSubmission}
          onOpenNotificationCenter={() => onNavigateToPage && onNavigateToPage('notifications')}
        />

        {/* User Profile Avatar & Account Menu */}
        <div className="relative" ref={accountMenuRef}>
          <button
            onClick={() => setShowAccountMenu(!showAccountMenu)}
            className="flex items-center gap-2 p-1 pl-1.5 rounded-xl hover:bg-slate-100 transition-colors"
          >
            {user?.avatarUrl ? (
              <img
                src={resolveAssetUrl(user.avatarUrl)}
                alt={user.fullName}
                className="w-8 h-8 rounded-full object-cover border border-[#D4AF37] shadow-xs"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-slate-900 text-[#D4AF37] font-bold flex items-center justify-center text-xs border border-amber-300">
                {user?.fullName?.charAt(0) || 'U'}
              </div>
            )}
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {showAccountMenu && (
            <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden py-1.5 text-xs animate-in fade-in duration-100">
              <div className="px-4 py-2.5 border-b border-slate-100 bg-slate-50/50">
                <span className="font-bold text-slate-900 block truncate">{user?.fullName}</span>
                <span className="text-[11px] text-slate-500 font-mono block truncate">{user?.email}</span>
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-indigo-50 text-indigo-700 font-bold inline-block mt-1">
                  {user?.role}
                </span>
              </div>

              <div className="py-1">
                <button
                  onClick={() => {
                    setShowAccountMenu(false);
                    if (onNavigateToPage) onNavigateToPage('settings');
                  }}
                  className="w-full text-left px-4 py-2 hover:bg-slate-50 text-slate-700 flex items-center gap-2.5 transition-colors"
                >
                  <UserIcon className="w-4 h-4 text-slate-400" />
                  <span>My Profile</span>
                </button>

                <button
                  onClick={() => {
                    setShowAccountMenu(false);
                    if (onNavigateToPage) onNavigateToPage('notifications');
                  }}
                  className="w-full text-left px-4 py-2 hover:bg-slate-50 text-slate-700 flex items-center gap-2.5 transition-colors"
                >
                  <Bell className="w-4 h-4 text-slate-400" />
                  <span>Notification Center</span>
                </button>

                <button
                  onClick={() => {
                    setShowAccountMenu(false);
                    if (onNavigateToPage) onNavigateToPage('settings');
                  }}
                  className="w-full text-left px-4 py-2 hover:bg-slate-50 text-slate-700 flex items-center gap-2.5 transition-colors"
                >
                  <SettingsIcon className="w-4 h-4 text-slate-400" />
                  <span>Settings & Rules</span>
                </button>
              </div>

              <div className="pt-1 border-t border-slate-100">
                <button
                  onClick={() => {
                    setShowAccountMenu(false);
                    logout();
                  }}
                  className="w-full text-left px-4 py-2 hover:bg-rose-50 text-rose-600 flex items-center gap-2.5 transition-colors font-semibold"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
