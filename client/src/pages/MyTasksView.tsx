import React, { useState, useEffect } from 'react';
import { TaskInstance } from '../types';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { StatusBadge } from '../components/StatusBadge';
import { CountdownTimer } from '../components/CountdownTimer';
import {
  UserCheck,
  CheckCircle2,
  Clock,
  Play,
  RefreshCw,
  Search,
  Filter,
  CheckSquare,
  Camera,
  AlertTriangle,
  ArrowRight,
  LayoutGrid,
  Table as TableIcon,
  Calendar,
  Layers,
  Sparkles,
  Send,
  ArrowUpDown,
} from 'lucide-react';

interface Props {
  onOpenTask: (task: TaskInstance) => void;
}

export const MyTasksView: React.FC<Props> = ({ onOpenTask }) => {
  const { user } = useAuth();
  const { t, tr } = useLanguage();
  const [tasks, setTasks] = useState<TaskInstance[]>([]);
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [statusFilter, setStatusFilter] = useState<string>('ACTIVE');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [dueDateFilter, setDueDateFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'NEWEST' | 'OLDEST' | 'DUE_SOON' | 'DUE_LATEST' | 'PRIORITY'>('NEWEST');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadMyTasks = async () => {
    setLoading(true);
    try {
      const res = await api.getMyTasks();
      if (res.success) {
        setTasks(res.tasks);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMyTasks();
  }, [user]);

  // Derived counts
  const todayStr = new Date().toDateString();
  const countDueToday = tasks.filter((t) => {
    const dueStr = new Date(t.timestamps.completionDeadline).toDateString();
    return dueStr === todayStr && !['APPROVED', 'REJECTED'].includes(t.status);
  }).length;

  const countPending = tasks.filter((t) => t.status === 'ASSIGNED').length;
  const countInProgress = tasks.filter(
    (t) =>
      ['ACKNOWLEDGED', 'IN_PROGRESS', 'CORRECTION_REQUIRED'].includes(t.status) ||
      t.subStatus === 'fixNeeded'
  ).length;
  const countOverdue = tasks.filter((t) => t.isOverdue && !['APPROVED', 'REJECTED'].includes(t.status)).length;
  const countCompleted = tasks.filter((t) => t.status === 'APPROVED').length;

  const categories = Array.from(new Set(tasks.map((t) => t.category).filter(Boolean)));

  const filteredTasks = tasks.filter((task) => {
    const matchesSearch =
      task.title.toLowerCase().includes(search.toLowerCase()) ||
      task.category.toLowerCase().includes(search.toLowerCase());

    if (!matchesSearch) return false;

    // Status Tab Filter
    if (statusFilter === 'ACTIVE') {
      if (
        !['ASSIGNED', 'ACKNOWLEDGED', 'IN_PROGRESS', 'CORRECTION_REQUIRED'].includes(task.status) &&
        task.subStatus !== 'fixNeeded'
      )
        return false;
    } else if (statusFilter === 'SUBMITTED') {
      if (!['SUBMITTED', 'HUMAN_REVIEW'].includes(task.status)) return false;
    } else if (statusFilter === 'OVERDUE') {
      if (!task.isOverdue) return false;
    } else if (statusFilter === 'COMPLETED') {
      if (task.status !== 'APPROVED') return false;
    }

    // Category
    if (categoryFilter !== 'ALL' && task.category !== categoryFilter) return false;

    // Priority
    if (priorityFilter !== 'ALL' && task.priority !== priorityFilter) return false;

    // Due Date
    if (dueDateFilter === 'TODAY') {
      const dueStr = new Date(task.timestamps.completionDeadline).toDateString();
      if (dueStr !== todayStr) return false;
    }

    return true;
  });

  const priorityRank: Record<string, number> = {
    CRITICAL: 4,
    HIGH: 3,
    MEDIUM: 2,
    LOW: 1,
  };

  const sortedTasks = [...filteredTasks].sort((a, b) => {
    const aAssigned = new Date(a.timestamps?.assignedAt || 0).getTime();
    const bAssigned = new Date(b.timestamps?.assignedAt || 0).getTime();
    const aDue = new Date(a.timestamps?.completionDeadline || 0).getTime();
    const bDue = new Date(b.timestamps?.completionDeadline || 0).getTime();

    if (sortBy === 'OLDEST') return aAssigned - bAssigned;
    if (sortBy === 'DUE_SOON') return aDue - bDue;
    if (sortBy === 'DUE_LATEST') return bDue - aDue;
    if (sortBy === 'PRIORITY') {
      const diff = (priorityRank[b.priority] || 0) - (priorityRank[a.priority] || 0);
      return diff !== 0 ? diff : bAssigned - aAssigned;
    }
    return bAssigned - aAssigned;
  });

  return (
    <div className="space-y-6">
      {/* Associate Welcome & Shift Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-600 to-indigo-800 text-white font-bold text-lg flex items-center justify-center border-2 border-indigo-200 shadow-xs shrink-0">
            {user?.fullName?.charAt(0) || 'U'}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded font-mono">
                Floor Operations Desk
              </span>
              {user?.currentShift?.isClockedIn ? (
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                  Shift Active
                </span>
              ) : (
                <span className="text-[10px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                  Not Clocked In
                </span>
              )}
            </div>
            <h2 className="text-xl font-bold text-slate-900 mt-1">{user?.fullName}</h2>
            <p className="text-xs text-slate-500">
              {user?.role} • Department: <strong className="text-slate-700">{user?.department?.name || 'Showroom Floor'}</strong> • ID: {user?.employeeId}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadMyTasks}
            className="p-2 border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-600 transition-colors"
            title="Refresh my tasks"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-indigo-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* 7.2 Summary Cards (Due Today, Pending, In Progress, Overdue, Completed) */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
        <div
          onClick={() => {
            setDueDateFilter('TODAY');
            setStatusFilter('ALL');
          }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            dueDateFilter === 'TODAY'
              ? 'bg-amber-50 border-amber-300 text-amber-900 shadow-xs'
              : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-amber-700 mb-1">
            <span className="text-xs font-semibold">{t('common.dueToday')}</span>
            <Calendar className="w-4 h-4" />
          </div>
          <span className="text-2xl font-bold text-amber-800">{countDueToday}</span>
        </div>

        <div
          onClick={() => {
            setStatusFilter('ACTIVE');
            setDueDateFilter('ALL');
          }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === 'ACTIVE'
              ? 'bg-indigo-50 border-indigo-300 text-indigo-900 shadow-xs'
              : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-indigo-700 mb-1">
            <span className="text-xs font-semibold">{t('common.activePending')}</span>
            <Clock className="w-4 h-4" />
          </div>
          <span className="text-2xl font-bold text-indigo-800">{countPending + countInProgress}</span>
        </div>

        <div
          onClick={() => {
            setStatusFilter('SUBMITTED');
            setDueDateFilter('ALL');
          }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === 'SUBMITTED'
              ? 'bg-purple-50 border-purple-300 text-purple-900 shadow-xs'
              : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-purple-700 mb-1">
            <span className="text-xs font-semibold">{t('common.underReview')}</span>
            <Sparkles className="w-4 h-4" />
          </div>
          <span className="text-2xl font-bold text-purple-800">
            {tasks.filter((t) => ['SUBMITTED', 'HUMAN_REVIEW'].includes(t.status)).length}
          </span>
        </div>

        <div
          onClick={() => {
            setStatusFilter('OVERDUE');
            setDueDateFilter('ALL');
          }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === 'OVERDUE'
              ? 'bg-rose-50 border-rose-300 text-rose-900 shadow-xs'
              : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-rose-700 mb-1">
            <span className="text-xs font-semibold">{t('common.overdueSla')}</span>
            <AlertTriangle className="w-4 h-4" />
          </div>
          <span className="text-2xl font-bold text-rose-800">{countOverdue}</span>
        </div>

        <div
          onClick={() => {
            setStatusFilter('COMPLETED');
            setDueDateFilter('ALL');
          }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === 'COMPLETED'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900 shadow-xs'
              : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-emerald-700 mb-1">
            <span className="text-xs font-semibold">{t('common.completed')}</span>
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <span className="text-2xl font-bold text-emerald-800">{countCompleted}</span>
        </div>
      </div>

      {/* 7.3 Filter Bar & View Toggle */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-wrap w-full md:w-auto">
          {/* Search */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              placeholder={t('common.searchMyTasks')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-indigo-500 transition-all"
            />
          </div>

          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-700 cursor-pointer"
          >
            <option value="ALL">{t('common.allCategories')}</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {tr(c)}
              </option>
            ))}
          </select>

          {/* Priority Filter */}
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-700 cursor-pointer"
          >
            <option value="ALL">{t('common.allPriorities')}</option>
            <option value="CRITICAL">{tr('CRITICAL')}</option>
            <option value="HIGH">{tr('HIGH')}</option>
            <option value="MEDIUM">{tr('MEDIUM')}</option>
            <option value="LOW">{tr('LOW')}</option>
          </select>

          {/* Sort Option */}
          <div className="flex items-center gap-1.5">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              aria-label={t('sort.label', 'Sort')}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-700 font-semibold cursor-pointer"
            >
              <option value="NEWEST">{t('sort.newest', 'Newest First')}</option>
              <option value="OLDEST">{t('sort.oldest', 'Oldest First')}</option>
              <option value="DUE_SOON">{t('sort.dueSoon', 'Due Soonest')}</option>
              <option value="DUE_LATEST">{t('sort.dueLatest', 'Due Latest')}</option>
              <option value="PRIORITY">{t('sort.priority', 'Highest Priority')}</option>
            </select>
          </div>
        </div>

        {/* View Toggle: Cards vs Table */}
        <div className="flex items-center gap-2 self-end md:self-auto">
          <span className="text-[11px] text-slate-400 font-mono">
            {filteredTasks.length} task{filteredTasks.length !== 1 ? 's' : ''}
          </span>

          <div className="flex items-center bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setViewMode('cards')}
              className={`p-1.5 rounded-lg text-xs transition-colors ${
                viewMode === 'cards'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Card Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg text-xs transition-colors ${
                viewMode === 'table'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Compact Table View"
            >
              <TableIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Task Presentation */}
      {loading ? (
        <div className="py-16 text-center text-xs text-slate-400 bg-white rounded-2xl border border-slate-200">
          Loading assigned SOP tasks...
        </div>
      ) : filteredTasks.length === 0 ? (
        <div className="py-16 text-center text-xs text-slate-400 bg-white rounded-2xl border border-slate-200 flex flex-col items-center gap-2">
          <Layers className="w-8 h-8 text-slate-300" />
          <span className="font-semibold text-slate-600">{t('common.noTasksView')}</span>
          <span className="text-xs">You're all caught up on your scheduled floor procedures!</span>
        </div>
      ) : viewMode === 'cards' ? (
        /* Card Grid View */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {sortedTasks.map((task) => {
            const totalItems = task.checklistSnapshot.length;
            const completedItems = task.submission?.checklistAnswers
              ? Object.values(task.submission.checklistAnswers).filter(Boolean).length
              : 0;
            const progress = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;
            const isCompleted = ['APPROVED', 'REJECTED'].includes(task.status);
            const isChildFix = Boolean(task.parentTaskId);
            const isSubmitted = ['SUBMITTED', 'HUMAN_REVIEW'].includes(task.status);
            const isOpenFixChild = isChildFix && !isCompleted && !isSubmitted;

            return (
              <div
                key={task._id}
                className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-mono">
                      {isChildFix ? `Fix #${task.fixRound || 1}` : tr(task.category)}
                    </span>
                    <StatusBadge status={task.status} isOverdue={task.isOverdue} subStatus={task.subStatus} />
                  </div>

                  <h3 className="font-bold text-slate-900 text-sm line-clamp-2 leading-snug">
                    {tr(task.title)}
                  </h3>

                  <div className="text-[11px] text-slate-500 mt-2 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>{t('common.due')}: {new Date(task.timestamps.completionDeadline).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      {!isCompleted && (
                        <span className="ml-auto font-mono">
                          <CountdownTimer targetDate={task.timestamps.completionDeadline} compact />
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Checklist & Evidence Indicator */}
                  <div className="pt-3 border-t border-slate-100 mt-3 space-y-2">
                    <div className="flex items-center justify-between text-xs font-medium">
                      <span className="text-slate-600 flex items-center gap-1">
                        <CheckSquare className="w-3.5 h-3.5 text-indigo-600" />
                        <span>{t('common.checklist')}</span>
                      </span>
                      <span className="font-mono text-slate-900 font-bold">
                        {completedItems} / {totalItems}
                      </span>
                    </div>

                    <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-indigo-600 h-full rounded-full transition-all"
                        style={{ width: `${progress}%` }}
                      />
                    </div>

                    <div className="flex items-center gap-3 text-[11px] text-slate-500 pt-1">
                      <span className="flex items-center gap-1">
                        <Camera className="w-3.5 h-3.5 text-purple-600" />
                        <span>{task.submission?.photoEvidenceUrls?.length || 0} {t('photos')}</span>
                      </span>
                      <span className="font-mono text-[10px] text-slate-400 ml-auto">
                        {tr(task.priority)} {t('common.priorityLabel')}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Primary Action Button */}
                <button
                  onClick={() => onOpenTask(task)}
                  className={`w-full py-2.5 rounded-xl text-xs font-bold shadow-xs flex items-center justify-center gap-2 transition-all ${
                    isCompleted
                      ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      : isOpenFixChild
                      ? 'bg-amber-600 hover:bg-amber-700 text-white'
                      : isSubmitted
                      ? 'bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200'
                      : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                  }`}
                >
                  {isCompleted ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{t('common.viewCompleted')}</span>
                    </>
                  ) : isOpenFixChild ? (
                    <>
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>{t('status.fixNeeded', 'Fix Needed')} — Complete & Submit</span>
                      <ArrowRight className="w-3.5 h-3.5 ml-1" />
                    </>
                  ) : isSubmitted ? (
                    <>
                      <Clock className="w-3.5 h-3.5 text-purple-600" />
                      <span>Review In Progress</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      <span>{task.status === 'ASSIGNED' ? 'Start Task' : 'Continue & Submit'}</span>
                      <ArrowRight className="w-3.5 h-3.5 ml-1" />
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        /* Compact Responsive Table View */
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50/80 text-slate-600 font-semibold border-b border-slate-200">
                  <th className="py-3 px-4">Task Name</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4">Checklist</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {sortedTasks.map((task) => (
                  <tr
                    key={task._id}
                    onClick={() => onOpenTask(task)}
                    className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-4 font-bold text-slate-900 max-w-xs truncate">
                      {task.title}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-500">{task.category}</td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-slate-700">{task.priority}</span>
                    </td>
                    <td className="py-3.5 px-4 font-mono">
                      {new Date(task.timestamps.completionDeadline).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-3.5 px-4 font-mono">
                      {task.checklistSnapshot.length} items
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={task.status} isOverdue={task.isOverdue} subStatus={task.subStatus} />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenTask(task);
                        }}
                        className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-[11px] transition-colors"
                      >
                        Open
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
