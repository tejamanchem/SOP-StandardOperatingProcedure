import React, { useState, useEffect } from 'react';
import { TaskInstance, Store } from '../types';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { StatusBadge } from '../components/StatusBadge';
import { SubmissionDetailView } from './SubmissionDetailView';
import {
  ClipboardCheck,
  Search,
  Filter,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Eye,
  Calendar,
  Building,
  Check,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
} from 'lucide-react';

interface Props {
  initialSubmissionId?: string | null;
}

export const SubmissionsView: React.FC<Props> = ({ initialSubmissionId }) => {
  const { user } = useAuth();
  const { t: tx, tr } = useLanguage();
  const [tasks, setTasks] = useState<TaskInstance[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [selectedSubmissionId, setSelectedSubmissionId] = useState<string | null>(initialSubmissionId || null);
  const [categoryTab, setCategoryTab] = useState<string>('AWAITING_REVIEW');
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState<string>('ALL');
  const [selectedStore, setSelectedStore] = useState<string>('ALL');
  const [selectedEmployee, setSelectedEmployee] = useState<string>('ALL');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  const [loading, setLoading] = useState(true);

  // Pagination
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 10;

  const canReview =
    user?.role === 'SUPER_ADMIN' ||
    user?.role === 'OWNER_COO' ||
    user?.role === 'STORE_MANAGER';

  const loadSubmissions = async () => {
    setLoading(true);
    try {
      const [tasksRes, storesRes] = await Promise.all([
        api.getStoreTasks(),
        api.getStores(),
      ]);
      if (tasksRes.success) {
        // Filter tasks that have submission data
        const submitted = tasksRes.tasks.filter((t: TaskInstance) =>
          ['SUBMITTED', 'HUMAN_REVIEW', 'APPROVED', 'REJECTED', 'CORRECTION_REQUIRED'].includes(t.status)
        );
        setTasks(submitted);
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
    loadSubmissions();
  }, []);

  const handleQuickApprove = async (taskId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Approve and sign off on this submission?')) return;
    try {
      await api.reviewTask(taskId, 'APPROVED', `Executive sign-off by ${user?.fullName} (${user?.role})`);
      await loadSubmissions();
    } catch (err: any) {
      alert(err.message || 'Approval failed');
    }
  };

  // Extract filter options
  const departments = Array.from(
    new Set(tasks.map((t) => t.departmentId?.name).filter((d): d is string => Boolean(d)))
  );
  const employees = Array.from(
    new Set(tasks.map((t) => t.assignedUserId?.fullName).filter((e): e is string => Boolean(e)))
  );

  // Summary counts
  const countAll = tasks.length;
  const countAwaiting = tasks.filter((t) =>
    ['SUBMITTED', 'HUMAN_REVIEW'].includes(t.status)
  ).length;
  const countApproved = tasks.filter((t) => t.status === 'APPROVED').length;
  const countCorrection = tasks.filter(
    (t) => t.status === 'CORRECTION_REQUIRED' || t.subStatus === 'fixNeeded'
  ).length;
  const countRejected = tasks.filter((t) => t.status === 'REJECTED').length;

  // Filter tasks
  const filteredTasks = tasks.filter((t) => {
    const matchesSearch =
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t._id.toLowerCase().includes(search.toLowerCase()) ||
      (t.assignedUserId?.fullName || '').toLowerCase().includes(search.toLowerCase());

    if (!matchesSearch) return false;

    if (categoryTab === 'AWAITING_REVIEW' && !['SUBMITTED', 'HUMAN_REVIEW'].includes(t.status))
      return false;
    if (categoryTab === 'APPROVED' && t.status !== 'APPROVED') return false;
    if (
      categoryTab === 'CORRECTION_REQUIRED' &&
      t.status !== 'CORRECTION_REQUIRED' &&
      t.subStatus !== 'fixNeeded'
    )
      return false;
    if (categoryTab === 'REJECTED' && t.status !== 'REJECTED') return false;

    if (selectedDept !== 'ALL' && t.departmentId?.name !== selectedDept) return false;
    if (selectedEmployee !== 'ALL' && t.assignedUserId?.fullName !== selectedEmployee) return false;

    if (selectedStore !== 'ALL') {
      const storeId = typeof t.storeId === 'object' ? t.storeId?._id : t.storeId;
      if (storeId !== selectedStore) return false;
    }

    if (fromDate || toDate) {
      const rawDate = t.timestamps?.submittedAt || t.timestamps?.assignedAt;
      const d = rawDate ? new Date(rawDate) : null;
      if (!d || Number.isNaN(d.getTime())) return false;
      if (fromDate && d < new Date(`${fromDate}T00:00:00`)) return false;
      if (toDate && d > new Date(`${toDate}T23:59:59.999`)) return false;
    }

    return true;
  });

  const clearFilters = () => {
    setSearch('');
    setSelectedDept('ALL');
    setSelectedStore('ALL');
    setSelectedEmployee('ALL');
    setFromDate('');
    setToDate('');
    setCategoryTab('ALL');
    setCurrentPage(1);
  };

  const hasActiveFilters =
    search ||
    selectedDept !== 'ALL' ||
    selectedStore !== 'ALL' ||
    selectedEmployee !== 'ALL' ||
    fromDate ||
    toDate ||
    categoryTab !== 'ALL';

  const totalPages = Math.ceil(filteredTasks.length / pageSize) || 1;
  const paginatedTasks = filteredTasks.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  // If a submission is selected, render full-page SubmissionDetailView
  if (selectedSubmissionId) {
    return (
      <SubmissionDetailView
        submissionId={selectedSubmissionId}
        onBack={() => setSelectedSubmissionId(null)}
        onRefreshList={loadSubmissions}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* 6.1 Page Title */}
      <div>
        <h2 className="text-xl font-bold text-slate-900">Submissions & Evidence Review Desk</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Inspect completed retail checklists, showroom photo evidence, and authorize management sign-offs.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
        <div
          onClick={() => setCategoryTab('ALL')}
          className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
            categoryTab === 'ALL'
              ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
              : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300'
          }`}
        >
          <span className="text-[11px] font-semibold block opacity-80">Total Submissions</span>
          <span className="text-xl font-bold mt-1 block">{countAll}</span>
        </div>

        <div
          onClick={() => setCategoryTab('AWAITING_REVIEW')}
          className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
            categoryTab === 'AWAITING_REVIEW'
              ? 'bg-purple-700 text-white border-purple-700 shadow-sm'
              : 'bg-white border-purple-200 text-purple-800 hover:border-purple-300'
          }`}
        >
          <span className="text-[11px] font-semibold block opacity-80">Awaiting Review</span>
          <span className="text-xl font-bold mt-1 block">{countAwaiting}</span>
        </div>

        <div
          onClick={() => setCategoryTab('APPROVED')}
          className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
            categoryTab === 'APPROVED'
              ? 'bg-emerald-700 text-white border-emerald-700 shadow-sm'
              : 'bg-white border-emerald-200 text-emerald-800 hover:border-emerald-300'
          }`}
        >
          <span className="text-[11px] font-semibold block opacity-80">Approved</span>
          <span className="text-xl font-bold mt-1 block">{countApproved}</span>
        </div>

        <div
          onClick={() => setCategoryTab('CORRECTION_REQUIRED')}
          className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
            categoryTab === 'CORRECTION_REQUIRED'
              ? 'bg-amber-700 text-white border-amber-700 shadow-sm'
              : 'bg-white border-amber-200 text-amber-800 hover:border-amber-300'
          }`}
        >
          <span className="text-[11px] font-semibold block opacity-80">Correction Needed</span>
          <span className="text-xl font-bold mt-1 block">{countCorrection}</span>
        </div>

        <div
          onClick={() => setCategoryTab('REJECTED')}
          className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
            categoryTab === 'REJECTED'
              ? 'bg-rose-700 text-white border-rose-700 shadow-sm'
              : 'bg-white border-rose-200 text-rose-800 hover:border-rose-300'
          }`}
        >
          <span className="text-[11px] font-semibold block opacity-80">Rejected</span>
          <span className="text-xl font-bold mt-1 block">{countRejected}</span>
        </div>
      </div>

      {/* 6.2 Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
            <input
              type="text"
              placeholder="Search by submission ID, task name, or associate..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-indigo-500 transition-all"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={selectedDept}
              onChange={(e) => {
                setSelectedDept(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 font-medium focus:bg-white focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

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

            <select
              value={selectedEmployee}
              onChange={(e) => {
                setSelectedEmployee(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 font-medium focus:bg-white focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Employees</option>
              {employees.map((e) => (
                <option key={e} value={e}>
                  {e}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1.5 flex-wrap">
              <label className="text-[11px] font-semibold text-slate-500">{tx('filter.from', 'From')}:</label>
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
              <label className="text-[11px] font-semibold text-slate-500 ml-1">{tx('filter.to', 'To')}:</label>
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

            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:text-rose-800 px-2 py-1 transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 6.1 Submissions Responsive Table (Full width, no side panel!) */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50/80 text-slate-600 font-semibold border-b border-slate-200">
                <th className="py-3 px-4">Submission ID</th>
                <th className="py-3 px-4">Task / SOP Name</th>
                <th className="py-3 px-4">Associate</th>
                <th className="py-3 px-4">Showroom Store</th>
                <th className="py-3 px-4">Submitted At</th>
                <th className="py-3 px-4">Review Status</th>
                <th className="py-3 px-4">Reviewer</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    Loading submissions...
                  </td>
                </tr>
              ) : paginatedTasks.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <div className="flex flex-col items-center gap-2">
                      <ClipboardCheck className="w-8 h-8 text-slate-300" />
                      <span className="font-semibold text-slate-600">No submissions found</span>
                      <span className="text-xs">Adjust filters or search parameters.</span>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedTasks.map((t) => {
                  const isAwaiting = ['SUBMITTED', 'HUMAN_REVIEW'].includes(t.status);
                  return (
                    <tr
                      key={t._id}
                      onClick={() => setSelectedSubmissionId(t._id)}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                    >
                      {/* Submission ID */}
                      <td className="py-3.5 px-4 font-mono font-bold text-indigo-700">
                        SUB-{t._id.slice(-6).toUpperCase()}
                      </td>

                      {/* Task / SOP Name */}
                      <td className="py-3.5 px-4 max-w-xs">
                        <span className="font-bold text-slate-900 group-hover:text-indigo-600 transition-colors block truncate">
                          {tr(t.title)}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono block">
                          {tr(t.category)} • {tx('common.department')}: {tr(t.departmentId?.name || 'Showroom Floor')}
                        </span>
                      </td>

                      {/* Employee */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-purple-100 text-purple-700 font-bold flex items-center justify-center text-[10px] shrink-0">
                            {t.assignedUserId?.fullName?.charAt(0) || 'E'}
                          </div>
                          <div>
                            <span className="font-semibold text-slate-800 block">
                              {t.assignedUserId?.fullName || 'Associate'}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono block">
                              {t.assignedUserId?.employeeId}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Store */}
                      <td className="py-3.5 px-4 text-slate-600">
                        {typeof t.storeId === 'object' ? tr(t.storeId?.name || '—') : '—'}
                      </td>

                      {/* Submitted At */}
                      <td className="py-3.5 px-4 font-mono text-slate-600">
                        {t.timestamps.submittedAt
                          ? new Date(t.timestamps.submittedAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : 'Pending'}
                      </td>

                      {/* Review Status */}
                      <td className="py-3.5 px-4">
                        <StatusBadge status={t.status} isOverdue={t.isOverdue} subStatus={t.subStatus} />
                      </td>

                      {/* Reviewer */}
                      <td className="py-3.5 px-4 text-slate-600">
                        {t.humanReview?.reviewerUserId ? 'Executive Sign-off' : 'Pending Review'}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
                          {canReview && isAwaiting && (
                            <button
                              onClick={(e) => handleQuickApprove(t._id, e)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[11px] shadow-xs flex items-center gap-1 transition-colors"
                            >
                              <Check className="w-3 h-3" />
                              <span>Approve</span>
                            </button>
                          )}

                          <button
                            onClick={() => setSelectedSubmissionId(t._id)}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 font-medium text-[11px] flex items-center gap-1 transition-colors"
                          >
                            <Eye className="w-3 h-3 text-slate-400" />
                            <span>Inspect</span>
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

        {/* Pagination */}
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
