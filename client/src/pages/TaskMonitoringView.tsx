import React, { useState, useEffect } from 'react';
import { TaskInstance, Department, Store } from '../types';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { StatusBadge } from '../components/StatusBadge';
import { CountdownTimer } from '../components/CountdownTimer';
import { TaskDetailView } from './TaskDetailView';
import {
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Eye,
  Check,
  Send,
  Building,
  UserCheck,
  X,
  Layers,
  FileCheck,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Plus,
  ArrowUpDown,
} from 'lucide-react';

interface Props {
  onOpenTaskModal?: (task: TaskInstance) => void;
  onOpenReviewModal?: (task: TaskInstance) => void;
  onOpenDispatchModal?: () => void;
  initialTaskId?: string | null;
}

export const TaskMonitoringView: React.FC<Props> = ({
  onOpenTaskModal,
  onOpenReviewModal,
  onOpenDispatchModal,
  initialTaskId,
}) => {
  const { user } = useAuth();
  const { t, tr } = useLanguage();
  const [tasks, setTasks] = useState<TaskInstance[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(initialTaskId || null);

  // Status Tabs
  const [activeTab, setActiveTab] = useState<string>('ALL');

  // Filters
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState<string>('ALL');
  const [selectedStore, setSelectedStore] = useState<string>('ALL');
  const [selectedPriority, setSelectedPriority] = useState<string>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedAssignee, setSelectedAssignee] = useState<string>('ALL');
  const [overdueOnly, setOverdueOnly] = useState<boolean>(false);
  const [dueDateFilter, setDueDateFilter] = useState<string>('ALL'); // 'ALL' | 'TODAY' | 'OVERDUE'
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  const [sortBy, setSortBy] = useState<'NEWEST' | 'OLDEST' | 'DUE_SOON' | 'DUE_LATEST' | 'PRIORITY'>('NEWEST');

  // Pagination
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 10;

  const canApprove =
    user?.role === 'SUPER_ADMIN' ||
    user?.role === 'OWNER_COO' ||
    user?.role === 'STORE_MANAGER';

  const loadTasks = async () => {
    setLoading(true);
    try {
      const [tasksRes, storesRes] = await Promise.all([
        api.getStoreTasks(),
        api.getStores(),
      ]);
      if (tasksRes.success) {
        setTasks(tasksRes.tasks);
      }
      if (storesRes.success) {
        setStores(storesRes.stores);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, []);

  const handleQuickApprove = async (taskId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Confirm approval and sign-off for this SOP task?')) return;
    try {
      await api.manualApproveTask(taskId, `Approved by ${user?.fullName} (${user?.role})`);
      await loadTasks();
    } catch (err: any) {
      alert(err.message || 'Approval failed');
    }
  };

  // Derive unique filter options from actual data
  const departments = Array.from(
    new Set(
      tasks
        .map((t) => t.departmentId?.name)
        .filter((d): d is string => Boolean(d))
    )
  );

  const assignees = Array.from(
    new Set(
      tasks
        .map((t) => t.assignedUserId?.fullName)
        .filter((a): a is string => Boolean(a))
    )
  );

  const categories = Array.from(
    new Set(tasks.map((t) => t.category).filter(Boolean))
  );

  // Status counts for cards and tabs
  const countAll = tasks.length;
  const countPending = tasks.filter((t) => t.status === 'ASSIGNED').length;
  const countInProgress = tasks.filter((t) =>
    ['ACKNOWLEDGED', 'IN_PROGRESS'].includes(t.status)
  ).length;
  const countSubmitted = tasks.filter((t) =>
    ['SUBMITTED', 'HUMAN_REVIEW'].includes(t.status)
  ).length;
  const countOverdue = tasks.filter((t) => t.isOverdue).length;
  const countCompleted = tasks.filter((t) => t.status === 'APPROVED').length;
  const countRejected = tasks.filter((t) => t.status === 'REJECTED').length;

  // Filter application
  const filteredTasks = tasks.filter((task) => {
    // Search
    const matchesSearch =
      task.title.toLowerCase().includes(search.toLowerCase()) ||
      task.category.toLowerCase().includes(search.toLowerCase()) ||
      task._id.toLowerCase().includes(search.toLowerCase()) ||
      (task.assignedUserId?.fullName || '').toLowerCase().includes(search.toLowerCase());

    if (!matchesSearch) return false;

    // Status Tab
    if (activeTab === 'PENDING' && task.status !== 'ASSIGNED') return false;
    if (activeTab === 'IN_PROGRESS' && !['ACKNOWLEDGED', 'IN_PROGRESS'].includes(task.status))
      return false;
    if (activeTab === 'SUBMITTED' && !['SUBMITTED', 'HUMAN_REVIEW'].includes(task.status))
      return false;
    if (activeTab === 'OVERDUE' && !task.isOverdue) return false;
    if (activeTab === 'COMPLETED' && task.status !== 'APPROVED') return false;
    if (activeTab === 'REJECTED' && task.status !== 'REJECTED') return false;

    // Dropdown filters
    if (selectedDept !== 'ALL' && task.departmentId?.name !== selectedDept) return false;

    if (selectedStore !== 'ALL') {
      const storeId = typeof task.storeId === 'object' ? task.storeId?._id : task.storeId;
      if (storeId !== selectedStore) return false;
    }

    if (selectedPriority !== 'ALL' && task.priority !== selectedPriority) return false;
    if (selectedCategory !== 'ALL' && task.category !== selectedCategory) return false;
    if (selectedAssignee !== 'ALL' && task.assignedUserId?.fullName !== selectedAssignee)
      return false;

    // Overdue toggle
    if (overdueOnly && !task.isOverdue) return false;

    // Due Date filter
    if (dueDateFilter === 'TODAY') {
      const today = new Date().toDateString();
      const taskDue = new Date(task.timestamps.completionDeadline).toDateString();
      if (today !== taskDue) return false;
    } else if (dueDateFilter === 'OVERDUE' && !task.isOverdue) {
      return false;
    }

    // Custom Date Range filter (checks task assignedAt / createdAt)
    if (fromDate || toDate) {
      const rawDate = task.timestamps?.assignedAt || task.timestamps?.completionDeadline;
      const taskDate = rawDate ? new Date(rawDate) : null;
      if (!taskDate || Number.isNaN(taskDate.getTime())) return false;
      if (fromDate) {
        const start = new Date(`${fromDate}T00:00:00`);
        if (taskDate < start) return false;
      }
      if (toDate) {
        const end = new Date(`${toDate}T23:59:59.999`);
        if (taskDate > end) return false;
      }
    }

    return true;
  });

  const clearFilters = () => {
    setSearch('');
    setSelectedDept('ALL');
    setSelectedStore('ALL');
    setSelectedPriority('ALL');
    setSelectedCategory('ALL');
    setSelectedAssignee('ALL');
    setOverdueOnly(false);
    setDueDateFilter('ALL');
    setFromDate('');
    setToDate('');
    setSortBy('NEWEST');
    setActiveTab('ALL');
    setCurrentPage(1);
  };

  const hasActiveFilters =
    search ||
    selectedDept !== 'ALL' ||
    selectedStore !== 'ALL' ||
    selectedPriority !== 'ALL' ||
    selectedCategory !== 'ALL' ||
    selectedAssignee !== 'ALL' ||
    overdueOnly ||
    dueDateFilter !== 'ALL' ||
    fromDate ||
    toDate ||
    sortBy !== 'NEWEST' ||
    activeTab !== 'ALL';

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
    // NEWEST (default)
    return bAssigned - aAssigned;
  });

  // Pagination calculation
  const totalPages = Math.ceil(sortedTasks.length / pageSize) || 1;
  const paginatedTasks = sortedTasks.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  // If a task is selected, show full-page TaskDetailView
  if (selectedTaskId) {
    return (
      <TaskDetailView
        taskId={selectedTaskId}
        onBack={() => setSelectedTaskId(null)}
        onRefreshList={loadTasks}
        onOpenExecuteModal={onOpenTaskModal}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* 5.1 Page Title & Contextual Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Task Monitoring Desk</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Centralized operational task tracking across all showroom departments, branches, and floor associates.
          </p>
        </div>

        {canApprove && onOpenDispatchModal && (
          <button
            onClick={onOpenDispatchModal}
            className="flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>Dispatch New SOP</span>
          </button>
        )}
      </div>

      {/* 5.2 Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div
          onClick={() => setActiveTab('ALL')}
          className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
            activeTab === 'ALL'
              ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
              : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300'
          }`}
        >
          <span className="text-[11px] font-semibold block opacity-80">Total Tasks</span>
          <span className="text-xl font-bold mt-1 block">{countAll}</span>
        </div>

        <div
          onClick={() => setActiveTab('PENDING')}
          className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
            activeTab === 'PENDING'
              ? 'bg-slate-800 text-white border-slate-800 shadow-sm'
              : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300'
          }`}
        >
          <span className="text-[11px] font-semibold block opacity-80">Pending Start</span>
          <span className="text-xl font-bold mt-1 block">{countPending}</span>
        </div>

        <div
          onClick={() => setActiveTab('IN_PROGRESS')}
          className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
            activeTab === 'IN_PROGRESS'
              ? 'bg-sky-700 text-white border-sky-700 shadow-sm'
              : 'bg-white border-sky-200 text-sky-800 hover:border-sky-300'
          }`}
        >
          <span className="text-[11px] font-semibold block opacity-80">In Progress</span>
          <span className="text-xl font-bold mt-1 block">{countInProgress}</span>
        </div>

        <div
          onClick={() => setActiveTab('SUBMITTED')}
          className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
            activeTab === 'SUBMITTED'
              ? 'bg-purple-700 text-white border-purple-700 shadow-sm'
              : 'bg-white border-purple-200 text-purple-800 hover:border-purple-300'
          }`}
        >
          <span className="text-[11px] font-semibold block opacity-80">Submitted</span>
          <span className="text-xl font-bold mt-1 block">{countSubmitted}</span>
        </div>

        <div
          onClick={() => setActiveTab('COMPLETED')}
          className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
            activeTab === 'COMPLETED'
              ? 'bg-emerald-700 text-white border-emerald-700 shadow-sm'
              : 'bg-white border-emerald-200 text-emerald-800 hover:border-emerald-300'
          }`}
        >
          <span className="text-[11px] font-semibold block opacity-80">Completed</span>
          <span className="text-xl font-bold mt-1 block">{countCompleted}</span>
        </div>

        <div
          onClick={() => setActiveTab('OVERDUE')}
          className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
            activeTab === 'OVERDUE'
              ? 'bg-rose-700 text-white border-rose-700 shadow-sm'
              : 'bg-white border-rose-200 text-rose-800 hover:border-rose-300'
          }`}
        >
          <span className="text-[11px] font-semibold block opacity-80">Overdue SLA</span>
          <span className="text-xl font-bold mt-1 block">{countOverdue}</span>
        </div>
      </div>

      {/* 5.3 Comprehensive Multi-Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3">
        {/* Row 1: Search & Quick Dropdowns */}
        <div className="flex flex-col lg:flex-row gap-3">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
            <input
              type="text"
              placeholder="Search by task title, category, ID, or employee name..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-indigo-500 transition-all"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Department Filter */}
            <select
              value={selectedDept}
              onChange={(e) => {
                setSelectedDept(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 font-medium focus:bg-white focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Departments</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>

            {/* Store Filter */}
            <select
              value={selectedStore}
              onChange={(e) => {
                setSelectedStore(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 font-medium focus:bg-white focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Stores</option>
              {stores.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name}
                </option>
              ))}
            </select>

            {/* Priority Filter */}
            <select
              value={selectedPriority}
              onChange={(e) => {
                setSelectedPriority(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 font-medium focus:bg-white focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Priorities</option>
              <option value="CRITICAL">Critical</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>

            {/* Assignee Filter */}
            <select
              value={selectedAssignee}
              onChange={(e) => {
                setSelectedAssignee(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 font-medium focus:bg-white focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Staff</option>
              {assignees.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Row 2: Secondary Filters & Overdue Toggle */}
        <div className="flex items-center justify-between flex-wrap gap-3 pt-2 border-t border-slate-100 text-xs">
          <div className="flex items-center gap-3 flex-wrap">
            {/* Category Filter */}
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-700 cursor-pointer"
            >
              <option value="ALL">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            {/* Due Date Filter */}
            <select
              value={dueDateFilter}
              onChange={(e) => {
                setDueDateFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-700 cursor-pointer"
            >
              <option value="ALL">Any Due Date</option>
              <option value="TODAY">Due Today</option>
              <option value="OVERDUE">Overdue Only</option>
            </select>

            {/* From Date / To Date Range Filter */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <label className="text-[11px] font-semibold text-slate-500">{t('filter.from', 'From')}:</label>
              <input
                type="date"
                value={fromDate}
                max={toDate || undefined}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setCurrentPage(1);
                }}
                className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-700 focus:bg-white focus:outline-none focus:border-indigo-500"
              />
              <label className="text-[11px] font-semibold text-slate-500 ml-1">{t('filter.to', 'To')}:</label>
              <input
                type="date"
                value={toDate}
                min={fromDate || undefined}
                onChange={(e) => {
                  setToDate(e.target.value);
                  setCurrentPage(1);
                }}
                className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-700 focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* Sort Option */}
            <div className="flex items-center gap-1.5">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value as any);
                  setCurrentPage(1);
                }}
                aria-label={t('sort.label', 'Sort')}
                className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-700 font-semibold cursor-pointer focus:bg-white focus:outline-none focus:border-indigo-500"
              >
                <option value="NEWEST">{t('sort.newest', 'Newest First')}</option>
                <option value="OLDEST">{t('sort.oldest', 'Oldest First')}</option>
                <option value="DUE_SOON">{t('sort.dueSoon', 'Due Soonest')}</option>
                <option value="DUE_LATEST">{t('sort.dueLatest', 'Due Latest')}</option>
                <option value="PRIORITY">{t('sort.priority', 'Highest Priority')}</option>
              </select>
            </div>

            {/* Overdue Checkbox Toggle */}
            <label className="flex items-center gap-2 cursor-pointer select-none font-medium text-slate-700">
              <input
                type="checkbox"
                checked={overdueOnly}
                onChange={(e) => {
                  setOverdueOnly(e.target.checked);
                  setCurrentPage(1);
                }}
                className="w-4 h-4 rounded text-rose-600 focus:ring-rose-500 border-slate-300 cursor-pointer"
              />
              <span className={overdueOnly ? 'text-rose-600 font-bold' : ''}>Show Overdue Only</span>
            </label>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-slate-500 font-mono text-[11px]">
              Showing <strong>{filteredTasks.length}</strong> matching task{filteredTasks.length !== 1 ? 's' : ''}
            </span>

            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:text-rose-800 transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Filters</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 5.4 Full-Width Responsive Task Table (No cramped side drawer!) */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50/80 text-slate-600 font-semibold border-b border-slate-200">
                <th className="py-3 px-4">Task / SOP</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Store</th>
                <th className="py-3 px-4">Assignee</th>
                <th className="py-3 px-4">Due Date</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    Loading task monitor records...
                  </td>
                </tr>
              ) : paginatedTasks.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <div className="flex flex-col items-center gap-2">
                      <Layers className="w-8 h-8 text-slate-300" />
                      <span className="font-semibold text-slate-600">No operational tasks found</span>
                      <span className="text-xs">Try clearing filters or adjusting your search query.</span>
                      {hasActiveFilters && (
                        <button
                          onClick={clearFilters}
                          className="mt-2 px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold text-xs transition-colors"
                        >
                          Clear Filters
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedTasks.map((task) => {
                  const isAwaitingReview =
                    task.status === 'SUBMITTED' || task.status === 'HUMAN_REVIEW';

                  return (
                    <tr
                      key={task._id}
                      onClick={() => setSelectedTaskId(task._id)}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                    >
                      {/* Task / SOP */}
                      <td className="py-3.5 px-4 font-semibold text-slate-900 max-w-xs">
                        <div className="truncate font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                          {tr(task.title)}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono mt-0.5 flex items-center gap-1.5 flex-wrap">
                          <span>{tr(task.category)}</span>
                          <span>•</span>
                          <span>ID: {task._id.slice(-6).toUpperCase()}</span>
                          {task.parentTaskId && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-bold">
                              Child Fix #{task.fixRound || 1}
                            </span>
                          )}
                          {task.childTaskIds && task.childTaskIds.length > 0 && (
                            <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold">
                              {task.childTaskIds.length} Fix Child{task.childTaskIds.length > 1 ? 'ren' : ''}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Department */}
                      <td className="py-3.5 px-4">
                        <span className="font-medium text-slate-700">
                          {tr(task.departmentId?.name || 'Showroom Floor')}
                        </span>
                      </td>

                      {/* Store */}
                      <td className="py-3.5 px-4 text-slate-600">
                        {typeof task.storeId === 'object' ? tr(task.storeId?.name || '—') : '—'}
                      </td>

                      {/* Assignee */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-[10px] shrink-0">
                            {task.assignedUserId?.fullName?.charAt(0) || 'U'}
                          </div>
                          <div className="truncate">
                            <span className="font-semibold text-slate-800 block truncate">
                              {task.assignedUserId?.fullName || 'Unassigned'}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono block">
                              {task.assignedUserId?.role ? t(`role.${task.assignedUserId.role}`, task.assignedUserId.role) : ''}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Due Date & Countdown */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-mono text-slate-800 font-medium">
                          {new Date(task.timestamps.completionDeadline).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                        <div className="mt-0.5">
                          {task.status !== 'APPROVED' && (
                            <CountdownTimer targetDate={task.timestamps.completionDeadline} compact />
                          )}
                        </div>
                      </td>

                      {/* Priority */}
                      <td className="py-3.5 px-4">
                        <span
                          className={`font-semibold px-2 py-0.5 rounded text-[10px] ${
                            task.priority === 'CRITICAL'
                              ? 'bg-rose-100 text-rose-800'
                              : task.priority === 'HIGH'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {tr(task.priority)}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        <StatusBadge status={task.status} isOverdue={task.isOverdue} subStatus={task.subStatus} />
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
                          {canApprove && isAwaitingReview && (
                            <button
                              onClick={(e) => handleQuickApprove(task._id, e)}
                              title="1-Click Approve"
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[11px] shadow-xs flex items-center gap-1 transition-colors"
                            >
                              <Check className="w-3 h-3" />
                              <span>Approve</span>
                            </button>
                          )}

                          <button
                            onClick={() => setSelectedTaskId(task._id)}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 font-medium text-[11px] flex items-center gap-1 transition-colors"
                          >
                            <Eye className="w-3 h-3 text-slate-400" />
                            <span>Details</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 5.4 Pagination Controls */}
        <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>
            Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong>
          </span>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
