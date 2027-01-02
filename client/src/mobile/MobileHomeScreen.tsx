import React from 'react';
import { useAuth } from '../context/AuthContext';
import { usePermissions } from '../hooks/usePermissions';
import { useLanguage } from '../context/LanguageContext';
import { resolveAssetUrl } from '../api';
import { TaskInstance } from '../types';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { MobileTaskCard } from './MobileTaskCard';
import { MobileTab, formatDueShort, getInitials } from './mobileTypes';
import { Bell, Clock, ChevronRight } from 'lucide-react';

interface Props {
  tasks: TaskInstance[];
  unreadCount: number;
  onOpenTab: (tab: MobileTab) => void;
  onOpenTask: (task: TaskInstance) => void;
  onToast: (msg: string) => void;
}

export const MobileHomeScreen: React.FC<Props> = ({
  tasks,
  unreadCount,
  onOpenTab,
  onOpenTask,
  onToast,
}) => {
  const { user, toggleShift } = useAuth();
  const { canReview } = usePermissions();
  const { t, tr } = useLanguage();

  const shortName = user?.fullName?.replace(/\(.*?\)/g, '').trim().split(/\s+/)[0] || 'Team';
  const roleLabel = user?.role ? t(`role.${user.role}`, user.role) : '';
  const storeName = user?.store?.name ? tr(user.store.name) : t('home.allStores');
  const deptName = user?.department?.name ? tr(user.department.name) : t('home.showroomOps');

  const submittedTasks = tasks.filter((item) => ['SUBMITTED', 'HUMAN_REVIEW'].includes(item.status));
  const overdueTasks = tasks.filter(
    (item) => item.isOverdue && !['APPROVED', 'REJECTED', 'SUBMITTED', 'HUMAN_REVIEW'].includes(item.status)
  );
  const activeTasks = tasks.filter(
    (item) =>
      ['ASSIGNED', 'ACKNOWLEDGED', 'IN_PROGRESS', 'CORRECTION_REQUIRED'].includes(item.status) ||
      item.subStatus === 'fixNeeded'
  );
  const approvedTasks = tasks.filter((item) => item.status === 'APPROVED');
  const compliance = tasks.length > 0 ? Math.round((approvedTasks.length / tasks.length) * 100) : 0;

  const stats = canReview
    ? [
        { label: t('home.totalTasks'), value: tasks.length, sub: `${activeTasks.length} ${t('home.activeCount')}`, color: '#4F46E5', tab: 'tasks' as MobileTab },
        { label: t('home.toApprove'), value: submittedTasks.length, sub: t('home.needsReview'), color: '#D97706', tab: 'approvals' as MobileTab },
        { label: t('home.overdue'), value: overdueTasks.length, sub: t('home.slaAlert'), color: '#DC2626', tab: 'tasks' as MobileTab },
        { label: t('home.compliance'), value: `${compliance}%`, sub: `${approvedTasks.length} ${t('home.approved').toLowerCase()}`, color: '#16A34A', tab: 'tasks' as MobileTab },
      ]
    : [
        { label: t('home.activeQueue'), value: activeTasks.length, sub: t('home.toComplete'), color: '#4F46E5', tab: 'tasks' as MobileTab },
        { label: t('home.overdue'), value: overdueTasks.length, sub: t('home.needsAction'), color: '#DC2626', tab: 'tasks' as MobileTab },
        { label: t('home.submitted'), value: submittedTasks.length, sub: t('home.underReview'), color: '#7C3AED', tab: 'tasks' as MobileTab },
        { label: t('home.completed'), value: approvedTasks.length, sub: t('home.approved'), color: '#16A34A', tab: 'tasks' as MobileTab },
      ];

  const heroTask = overdueTasks[0] || (canReview ? submittedTasks[0] : activeTasks[0]) || tasks[0];
  const feedTasks = canReview && submittedTasks.length > 0 ? submittedTasks.slice(0, 4) : activeTasks.slice(0, 4);
  const feedTitle = canReview && submittedTasks.length > 0 ? t('home.awaitingSignOff') : t('home.priorityTasks');

  const handleClockToggle = async () => {
    const wasIn = user?.currentShift?.isClockedIn;
    await toggleShift();
    onToast(wasIn ? t('home.clockedOutToast') : t('home.clockedInToast'));
  };

  return (
    <div className="pb-28">
      <div
        className="px-5 pt-4 pb-8 rounded-b-[30px] text-white mobile-safe-top"
        style={{ background: 'linear-gradient(155deg, #172554 0%, #1E3A8A 100%)' }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onOpenTab('profile')}
              className="w-11 h-11 rounded-2xl overflow-hidden flex items-center justify-center font-bold text-sm border-2 border-[#F5C451] bg-[#0F172A] text-[#F5C451] shrink-0 shadow-sm"
            >
              {user?.avatarUrl ? (
                <img
                  src={resolveAssetUrl(user.avatarUrl)}
                  alt={user.fullName}
                  className="w-full h-full object-cover"
                />
              ) : (
                getInitials(user?.fullName)
              )}
            </button>
            <div className="min-w-0">
              <div className="text-xs text-blue-200">{t('hello')}, {shortName}</div>
              <div className="text-sm font-bold leading-tight truncate">{storeName}</div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenTab('alerts')}
              className="relative w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center active:scale-95"
              aria-label={t('alerts.title')}
            >
              <Bell className="w-5 h-5 text-white" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-[10px] font-bold flex items-center justify-center text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Inline Language Switcher Bar */}
        <div className="mt-3 flex justify-end">
          <LanguageSwitcher variant="dark" />
        </div>

        {/* Shift Clock-In Pill */}
        <div className="mt-3 p-3 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                user?.currentShift?.isClockedIn ? 'bg-emerald-400' : 'bg-slate-400'
              }`}
            />
            <div className="min-w-0">
              <div className="text-xs font-semibold truncate">
                {user?.currentShift?.isClockedIn ? t('home.shiftActive') : t('home.offShift')}
                {user?.currentShift?.clockInTime && user.currentShift.isClockedIn
                  ? ` · ${new Date(user.currentShift.clockInTime).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}`
                  : ''}
              </div>
              <div className="text-xs text-blue-200 truncate">
                {roleLabel} · {deptName}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClockToggle}
            className="px-3 py-1.5 rounded-xl text-xs font-bold active:scale-95 transition-transform shrink-0"
            style={{
              background: user?.currentShift?.isClockedIn ? 'rgba(255,255,255,0.18)' : '#F5C451',
              color: user?.currentShift?.isClockedIn ? '#FFFFFF' : '#0F172A',
            }}
          >
            {user?.currentShift?.isClockedIn ? t('home.clockOut') : t('home.clockIn')}
          </button>
        </div>
      </div>

      <div className="px-4 -mt-5 space-y-4">
        <div className="grid grid-cols-2 gap-2.5">
          {stats.map((s) => (
            <button
              key={s.label}
              type="button"
              onClick={() => onOpenTab(s.tab)}
              className="text-left bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-xs active:scale-[0.98] transition-transform"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{s.label}</span>
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: s.color }} />
              </div>
              <div className="text-2xl font-bold mt-1 tracking-tight text-slate-900">
                {s.value}
              </div>
              <div className="text-xs font-medium mt-0.5" style={{ color: s.color }}>
                {s.sub}
              </div>
            </button>
          ))}
        </div>

        {heroTask && (
          <button
            type="button"
            onClick={() => {
              if (canReview && ['SUBMITTED', 'HUMAN_REVIEW'].includes(heroTask.status)) {
                onOpenTab('approvals');
              } else {
                onOpenTask(heroTask);
              }
            }}
            className="w-full text-left rounded-3xl p-4 text-white active:scale-[0.99] transition-transform shadow-md"
            style={{
              background:
                heroTask.isOverdue && !['APPROVED', 'REJECTED', 'SUBMITTED'].includes(heroTask.status)
                  ? 'linear-gradient(135deg, #DC2626, #991B1B)'
                  : 'linear-gradient(135deg, #4F46E5, #312E81)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-white/20">
                {heroTask.isOverdue && !['APPROVED', 'SUBMITTED'].includes(heroTask.status)
                  ? t('home.slaAlert')
                  : canReview && ['SUBMITTED', 'HUMAN_REVIEW'].includes(heroTask.status)
                  ? t('home.readyForSignOff')
                  : t('home.nextUp')}
              </span>
              <span className="text-xs font-medium opacity-90 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {formatDueShort(heroTask.timestamps?.completionDeadline, heroTask.status, heroTask.isOverdue)}
              </span>
            </div>
            <div className="text-base font-bold mt-2.5 leading-snug">{tr(heroTask.title)}</div>
            <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-white/15 text-xs">
              <span className="opacity-90 truncate pr-2">
                {heroTask.departmentId?.name ? tr(heroTask.departmentId.name) : t('home.showroomOps')} ·{' '}
                {heroTask.assignedUserId?.fullName?.replace(/\(.*?\)/g, '').trim() || ''}
              </span>
              <span className="font-bold flex items-center gap-0.5 shrink-0">
                {t('home.open')} <ChevronRight className="w-4 h-4" />
              </span>
            </div>
          </button>
        )}

        <div className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-sm font-bold text-slate-900">{feedTitle}</h3>
            <button
              type="button"
              onClick={() => onOpenTab(canReview && submittedTasks.length > 0 ? 'approvals' : 'tasks')}
              className="text-xs font-semibold text-indigo-600"
            >
              {t('seeAll')}
            </button>
          </div>
          {feedTasks.length > 0 ? (
            feedTasks.map((item) => (
              <MobileTaskCard
                key={item._id}
                task={item}
                onClick={() => {
                  if (canReview && ['SUBMITTED', 'HUMAN_REVIEW'].includes(item.status)) {
                    onOpenTab('approvals');
                  } else {
                    onOpenTask(item);
                  }
                }}
              />
            ))
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-500">
              {t('home.noPendingTasks')}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
