import React from 'react';
import { useAuth } from '../context/AuthContext';
import { usePermissions } from '../hooks/usePermissions';
import { ROLE_LABELS } from '../auth/roles';
import { useLanguage } from '../context/LanguageContext';
import { resolveAssetUrl } from '../api';
import {
  BarChart3,
  BookOpen,
  Send,
  CheckSquare,
  ClipboardCheck,
  UserCheck,
  Building2,
  Cpu,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Bell,
  Sparkles,
  User,
  CalendarClock,
} from 'lucide-react';

export type NavigationPage =
  | 'analytics'
  | 'sop-management'
  | 'automated-schedules'
  | 'dispatch'
  | 'task-monitoring'
  | 'submissions'
  | 'my-tasks'
  | 'stores-teams'
  | 'integrations'
  | 'notifications'
  | 'settings';

interface Props {
  activePage: NavigationPage;
  setActivePage: (page: NavigationPage) => void;
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  pendingReviewCount?: number;
  myActiveTasksCount?: number;
  unreadNotificationCount?: number;
}

export const Sidebar: React.FC<Props> = ({
  activePage,
  setActivePage,
  collapsed,
  setCollapsed,
  pendingReviewCount = 0,
  myActiveTasksCount = 0,
  unreadNotificationCount = 0,
}) => {
  const { user, logout } = useAuth();
  const { isSuperAdmin, isStoreManager, isFloorAssociate, isEmployee } = usePermissions();
  const { t } = useLanguage();

  const isExecutive = isSuperAdmin || user?.role === 'OWNER_COO' || user?.role === 'REGIONAL_MANAGER';

  // Role-based navigation items
  const navigationSections = [
    {
      title: t('sidebar.operations'),
      items: [
        {
          id: 'analytics' as NavigationPage,
          label: t('nav.analytics'),
          icon: BarChart3,
          visible: isExecutive || isStoreManager,
        },
        {
          id: 'task-monitoring' as NavigationPage,
          label: t('nav.taskMonitoring'),
          icon: CheckSquare,
          visible: isExecutive || isStoreManager || isFloorAssociate,
        },
        {
          id: 'submissions' as NavigationPage,
          label: t('nav.submissions'),
          icon: ClipboardCheck,
          badge: isExecutive && pendingReviewCount > 0 ? pendingReviewCount : undefined,
          badgeColor: 'bg-purple-500/20 text-purple-300 border border-purple-500/30',
          visible: true,
        },
        {
          id: 'my-tasks' as NavigationPage,
          label: t('nav.myTasks'),
          icon: UserCheck,
          badge: myActiveTasksCount > 0 ? myActiveTasksCount : undefined,
          badgeColor: 'bg-amber-500/20 text-amber-300 border border-amber-500/30',
          visible: true,
        },
      ],
    },
    {
      title: t('sidebar.management'),
      items: [
        {
          id: 'dispatch' as NavigationPage,
          label: t('nav.dispatch'),
          icon: Send,
          visible: isExecutive || isStoreManager || isFloorAssociate,
        },
        {
          id: 'automated-schedules' as NavigationPage,
          label: t('nav.automatedSchedules', 'Automated Schedules'),
          icon: CalendarClock,
          visible: isExecutive || isStoreManager,
        },
        {
          id: 'sop-management' as NavigationPage,
          label: t('nav.sopManagement'),
          icon: BookOpen,
          visible: isExecutive || isStoreManager,
        },
        {
          id: 'stores-teams' as NavigationPage,
          label: t('nav.storesTeams'),
          icon: Building2,
          visible: isExecutive || isStoreManager,
        },
      ],
    },
    {
      title: t('sidebar.system'),
      items: [
        {
          id: 'notifications' as NavigationPage,
          label: t('nav.notifications'),
          icon: Bell,
          badge: unreadNotificationCount > 0 ? unreadNotificationCount : undefined,
          badgeColor: 'bg-rose-500 text-white font-bold',
          visible: true,
        },
        {
          id: 'integrations' as NavigationPage,
          label: t('nav.integrations'),
          icon: Cpu,
          visible: isExecutive,
        },
        {
          id: 'settings' as NavigationPage,
          label: t('nav.settings'),
          icon: Settings,
          visible: true,
        },
      ],
    },
  ];

  return (
    <aside
      className={`fixed top-0 left-0 z-30 h-screen bg-[#0F172A] border-r border-slate-800 text-slate-300 flex flex-col justify-between transition-all duration-300 shadow-xl ${
        collapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Brand Header */}
      <div>
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-800 bg-[#0B132B]">
          <div className="flex items-center gap-3 overflow-hidden">
            <img
              src="/avani-logo.jpg"
              alt="AVANI Logo"
              className="w-9 h-9 rounded-full object-cover border-2 border-[#D4AF37] shadow-sm shrink-0"
            />
            {!collapsed && (
              <div className="truncate">
                <div className="flex items-center gap-1.5">
                  <span className="font-serif tracking-widest text-white font-bold text-base">AVANI</span>
                  <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.2 rounded font-bold bg-[#D4AF37]/20 text-[#F3E5AB] border border-[#D4AF37]/40">
                    RETAIL
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 font-medium truncate">{t('sidebar.platformSub')}</p>
              </div>
            )}
          </div>

          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Navigation Sections */}
        <div className="p-3 space-y-6 overflow-y-auto max-h-[calc(100vh-140px)]">
          {navigationSections.map((section, idx) => {
            const visibleItems = section.items.filter((item) => item.visible);
            if (visibleItems.length === 0) return null;

            return (
              <div key={idx} className="space-y-1">
                {!collapsed && (
                  <div className="px-3 text-[10px] font-bold text-slate-500 tracking-wider uppercase mb-1.5">
                    {section.title}
                  </div>
                )}
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activePage === item.id;

                  return (
                    <button
                      key={item.id}
                      onClick={() => setActivePage(item.id)}
                      title={collapsed ? item.label : undefined}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                        isActive
                          ? 'bg-indigo-600 text-white font-semibold shadow-md shadow-indigo-600/30'
                          : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Icon
                          className={`w-4 h-4 shrink-0 transition-colors ${
                            isActive ? 'text-[#F3E5AB]' : 'text-slate-400'
                          }`}
                        />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                      </div>

                      {!collapsed && item.badge !== undefined && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            isActive ? 'bg-white/20 text-white' : item.badgeColor || 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom User Profile Section */}
      <div className="p-3 border-t border-slate-800 bg-[#0B132B]">
        <div
          className={`flex items-center justify-between p-2 rounded-xl bg-slate-800/60 border border-slate-700/60 shadow-xs ${
            collapsed ? 'flex-col gap-2' : ''
          }`}
        >
          <div
            onClick={() => setActivePage('settings')}
            className="flex items-center gap-2.5 overflow-hidden cursor-pointer group flex-1"
            title="Open Profile Settings"
          >
            {user?.avatarUrl ? (
              <img
                src={resolveAssetUrl(user.avatarUrl)}
                alt={user.fullName}
                className="w-8 h-8 rounded-full object-cover border border-[#D4AF37] shrink-0"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-slate-900 text-[#D4AF37] font-bold flex items-center justify-center text-xs shrink-0 border border-amber-400/40">
                {user?.fullName?.charAt(0) || 'A'}
              </div>
            )}

            {!collapsed && (
              <div className="truncate text-left">
                <div className="font-semibold text-xs text-white group-hover:text-[#F3E5AB] transition-colors truncate">
                  {user?.fullName}
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                  <span className="font-mono text-[#D4AF37] font-semibold">
                    {user?.role ? t(`role.${user.role}`, ROLE_LABELS[user.role] || user.role) : ''}
                  </span>
                </div>
              </div>
            )}
          </div>

          <button
            onClick={logout}
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors shrink-0"
            title="Log out of platform"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};
