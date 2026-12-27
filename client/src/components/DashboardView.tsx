import React, { useState, useEffect } from 'react';
import { TaskInstance, DashboardMetrics } from '../types';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from './StatusBadge';
import { CountdownTimer } from './CountdownTimer';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  UserCheck,
  Plus,
  RefreshCw,
  Search,
  Layers,
  History,
  TrendingUp,
  Building,
  ShieldCheck,
  Send,
  Eye,
  Check,
} from 'lucide-react';

interface Props {
  onOpenTask: (task: TaskInstance) => void;
  onOpenReview: (task: TaskInstance) => void;
  onOpenAssign: () => void;
}

export const DashboardView: React.FC<Props> = ({ onOpenTask, onOpenReview, onOpenAssign }) => {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [departmentStats, setDepartmentStats] = useState<any[]>([]);
  const [recentAudit, setRecentAudit] = useState<any[]>([]);
  const [tasks, setTasks] = useState<TaskInstance[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');
  const [approvingId, setApprovingId] = useState<string | null>(null);

  const isExecutive = user?.role === 'SUPER_ADMIN' || user?.role === 'OWNER_COO';
  const canApprove = isExecutive || user?.role === 'STORE_MANAGER';

  const handleQuickManualApprove = async (taskId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Confirm approval and verification for this SOP task?')) return;
    setApprovingId(taskId);
    try {
      await api.manualApproveTask(taskId, `Approved by ${user?.fullName} (${user?.role})`);
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Approval failed');
    } finally {
      setApprovingId(null);
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [dashRes, taskRes] = await Promise.all([
        api.getDashboardMetrics(),
        api.getStoreTasks(),
      ]);

      if (dashRes.success) {
        setMetrics(dashRes.metrics);
        setDepartmentStats(dashRes.departmentStats);
        setRecentAudit(dashRes.recentAudit);
      }
      if (taskRes.success) {
        setTasks(taskRes.tasks);
      }
    } catch (err) {
      console.error('Failed to load dashboard data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 20000); // 20s auto-refresh
    return () => clearInterval(interval);
  }, []);

  const pendingApprovalTasks = tasks.filter(
    (t) => t.status === 'SUBMITTED' || t.status === 'HUMAN_REVIEW'
  );

  const filteredTasks = tasks.filter((t) => {
    const matchesSearch =
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.category.toLowerCase().includes(search.toLowerCase()) ||
      (t.assignedUserId?.fullName || '').toLowerCase().includes(search.toLowerCase());

    if (!matchesSearch) return false;

    if (statusFilter === 'AWAITING_APPROVAL') {
      return t.status === 'SUBMITTED' || t.status === 'HUMAN_REVIEW';
    }
    if (statusFilter === 'OVERDUE') return t.isOverdue;
    if (statusFilter === 'IN_PROGRESS') {
      return ['ASSIGNED', 'ACKNOWLEDGED', 'IN_PROGRESS'].includes(t.status);
    }
    if (statusFilter === 'APPROVED') return t.status === 'APPROVED';
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[#0B1715] border border-[#1B3630] p-6 rounded-2xl shadow-xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#D4AF37] animate-pulse" />
            <span className="text-xs font-semibold text-[#D4AF37] uppercase tracking-wider font-mono">
              Live Operations Dashboard
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-serif font-bold text-white">Showroom Operations Command</h1>
          <p className="text-xs text-slate-400">
            Real-time management of AVANI retail standard procedures, task submissions, and management sign-offs.
          </p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button
            onClick={loadData}
            disabled={loading}
            className="p-2.5 rounded-xl bg-[#07110F] border border-[#1B3630] hover:border-[#D4AF37]/50 text-slate-300 hover:text-white text-xs flex items-center gap-2 transition-all"
            title="Refresh Live Data"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#D4AF37]' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            onClick={onOpenAssign}
            className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#F3E5AB] to-[#C59B27] hover:from-[#E6C275] hover:to-[#B8860B] text-black font-bold text-xs shadow-lg shadow-[#D4AF37]/20 flex items-center justify-center gap-2 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Dispatch SOP Task</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
        <div className="bg-[#0B1715] border border-[#1B3630] p-4 rounded-xl shadow-md">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>Compliance Rate</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-extrabold text-white font-mono">
            {metrics?.complianceRate ?? 100}%
          </div>
          <span className="text-[10px] text-emerald-400 font-medium">Standard &gt;95%</span>
        </div>

        {/* Highlighted Awaiting Approval Card */}
        <div
          onClick={() => setStatusFilter('AWAITING_APPROVAL')}
          className={`p-4 rounded-xl shadow-md cursor-pointer transition-all border ${
            pendingApprovalTasks.length > 0
              ? 'bg-amber-500/10 border-amber-500/40 hover:border-amber-400'
              : 'bg-[#0B1715] border-[#1B3630] hover:border-[#D4AF37]/40'
          }`}
        >
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>Awaiting Approval</span>
            <Send className="w-4 h-4 text-[#D4AF37]" />
          </div>
          <div className="text-2xl font-extrabold text-[#F3E5AB] font-mono">
            {pendingApprovalTasks.length}
          </div>
          <span className="text-[10px] text-amber-300 font-medium">
            {pendingApprovalTasks.length > 0 ? 'Requires Super Admin Sign-off' : 'All caught up'}
          </span>
        </div>

        <div className="bg-[#0B1715] border border-[#1B3630] p-4 rounded-xl shadow-md">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>In Progress</span>
            <Layers className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-extrabold text-white font-mono">
            {metrics?.inProgress ?? 0}
          </div>
          <span className="text-[10px] text-slate-400 font-medium">On showroom floor</span>
        </div>

        <div className="bg-[#0B1715] border border-[#1B3630] p-4 rounded-xl shadow-md">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>Overdue Alerts</span>
            <AlertTriangle className="w-4 h-4 text-rose-400" />
          </div>
          <div className={`text-2xl font-extrabold font-mono ${(metrics?.overdueTasks ?? 0) > 0 ? 'text-rose-400' : 'text-white'}`}>
            {metrics?.overdueTasks ?? 0}
          </div>
          <span className="text-[10px] text-rose-400 font-medium">
            {(metrics?.overdueTasks ?? 0) > 0 ? 'Escalated to Manager' : 'Zero breaches'}
          </span>
        </div>

        <div className="bg-[#0B1715] border border-[#1B3630] p-4 rounded-xl shadow-md col-span-2 md:col-span-1">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>Approved & Signed</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-400 font-mono">
            {metrics?.approvedTasks ?? 0}
          </div>
          <span className="text-[10px] text-emerald-300 font-medium">Verified by management</span>
        </div>
      </div>

      {/* Prominent Super Admin Approval Alert Banner */}
      {pendingApprovalTasks.length > 0 && canApprove && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/15 via-[#122421] to-[#0B1715] border border-amber-500/40 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-[#D4AF37] flex items-center justify-center shrink-0">
              <Send className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-[#F3E5AB] text-sm">
                {pendingApprovalTasks.length} Task{pendingApprovalTasks.length === 1 ? '' : 's'} Submitted & Waiting for Approval
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">
                Staff have completed checklist items and submitted evidence. Click "Review" or "Approve" below to sign off.
              </p>
            </div>
          </div>
          <button
            onClick={() => setStatusFilter('AWAITING_APPROVAL')}
            className="px-4 py-2 rounded-xl bg-[#D4AF37] hover:bg-[#F3E5AB] text-black font-bold text-xs shadow-md transition-all self-end md:self-center"
          >
            View Submissions ({pendingApprovalTasks.length})
          </button>
        </div>
      )}

      {/* Main Task List & Live Audit Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Task List (2 Columns on Large Screens) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-[#0B1715] p-3 rounded-xl border border-[#1B3630]">
            {/* Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              {[
                { id: 'ALL', label: 'All Tasks' },
                { id: 'AWAITING_APPROVAL', label: `Pending Approval ${pendingApprovalTasks.length > 0 ? `(${pendingApprovalTasks.length})` : ''}` },
                { id: 'IN_PROGRESS', label: 'In Progress' },
                { id: 'OVERDUE', label: 'Overdue' },
                { id: 'APPROVED', label: 'Approved' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                    statusFilter === tab.id
                      ? 'bg-gradient-to-r from-[#D4AF37] to-[#B8860B] text-black font-bold shadow-md shadow-[#D4AF37]/20'
                      : 'text-slate-400 hover:text-white hover:bg-[#122421]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Search Box */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search tasks, staff..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full sm:w-48 bg-[#07110F] border border-[#1B3630] rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-[#D4AF37]"
              />
            </div>
          </div>

          {/* Tasks Container */}
          <div className="space-y-3">
            {filteredTasks.length === 0 ? (
              <div className="p-12 text-center bg-[#0B1715] border border-[#1B3630] rounded-2xl text-slate-400">
                <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-400 mb-2 opacity-80" />
                <p className="text-sm font-semibold text-slate-200">No tasks in this category</p>
                <p className="text-xs text-slate-500 mt-1">Select a different tab or dispatch a new SOP task.</p>
              </div>
            ) : (
              filteredTasks.map((task) => {
                const isAwaitingApproval = task.status === 'SUBMITTED' || task.status === 'HUMAN_REVIEW';
                return (
                  <div
                    key={task._id}
                    className={`p-4 rounded-xl border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-md ${
                      task.isOverdue
                        ? 'bg-rose-950/20 border-rose-800/60 hover:border-rose-700'
                        : isAwaitingApproval
                        ? 'bg-gradient-to-r from-amber-500/10 to-[#0B1715] border-[#D4AF37]/50 hover:border-[#D4AF37]'
                        : 'bg-[#0B1715] border-[#1B3630] hover:border-[#2A4D45]'
                    }`}
                  >
                    <div className="space-y-1.5 flex-1 pr-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#07110F] text-[#D4AF37] border border-[#1B3630]">
                          {task.category}
                        </span>
                        <StatusBadge status={task.status} isOverdue={task.isOverdue} />
                        <span className={`text-[10px] px-2 py-0.5 rounded font-mono ${
                          task.priority === 'CRITICAL' ? 'bg-rose-500/15 text-rose-300 font-bold border border-rose-500/30' :
                          task.priority === 'HIGH' ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30' : 'bg-slate-800 text-slate-300 border border-slate-700'
                        }`}>
                          {task.priority}
                        </span>
                      </div>

                      <h3
                        className="font-bold text-slate-100 text-sm hover:text-[#F3E5AB] transition-colors cursor-pointer"
                        onClick={() => onOpenTask(task)}
                      >
                        {task.title}
                      </h3>

                      <div className="flex items-center gap-3 text-xs text-slate-400 flex-wrap">
                        <span>Staff: <strong className="text-slate-200">{task.assignedUserId?.fullName}</strong></span>
                        <span>•</span>
                        <span>Dept: <strong className="text-slate-200">{task.departmentId?.name || 'All'}</strong></span>
                        {task.status !== 'APPROVED' && (
                          <>
                            <span>•</span>
                            <CountdownTimer targetDate={task.timestamps.completionDeadline} label="Deadline" />
                          </>
                        )}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-2 self-end sm:self-center shrink-0 flex-wrap justify-end">
                      {/* Prominent Direct Approval for Super Admin / Store Manager */}
                      {canApprove && isAwaitingApproval && (
                        <button
                          onClick={(e) => handleQuickManualApprove(task._id, e)}
                          disabled={approvingId === task._id}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-950/40 border border-emerald-500/40 transition-all disabled:opacity-50"
                          title="Quick Approve Task"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{approvingId === task._id ? 'Approving...' : 'Approve'}</span>
                        </button>
                      )}

                      {/* Review Modal Button */}
                      {isAwaitingApproval && (
                        <button
                          onClick={() => onOpenReview(task)}
                          className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#B8860B] hover:from-[#E6C275] hover:to-[#9E7D3B] text-black font-bold text-xs flex items-center gap-1.5 shadow-md shadow-[#D4AF37]/20"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Review</span>
                        </button>
                      )}

                      {/* Standard Inspect Task Button */}
                      <button
                        onClick={() => onOpenTask(task)}
                        className="px-3 py-2 rounded-xl bg-[#07110F] hover:bg-[#122421] border border-[#1B3630] hover:border-[#D4AF37]/50 text-slate-300 hover:text-white text-xs font-medium transition-colors"
                      >
                        Inspect
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Live Operational Audit Feed & Department Breakdown */}
        <div className="space-y-6">
          {/* Department Readiness Cards */}
          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
              <Building className="w-4 h-4 text-[#D4AF37]" />
              <span>Showroom Department Status</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
              {departmentStats.map((dept) => (
                <div key={dept.id} className="p-3 rounded-xl bg-[#0B1715] border border-[#1B3630] hover:border-[#D4AF37]/40 transition-all flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-xs text-slate-200">{dept.name}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {dept.total} task{dept.total === 1 ? '' : 's'} {dept.overdue > 0 && <span className="text-rose-400 font-medium">({dept.overdue} overdue)</span>}
                    </div>
                  </div>
                  <span className={`text-xs font-bold font-mono px-2 py-1 rounded bg-[#07110F] border border-[#1B3630] ${
                    dept.complianceRate >= 80 ? 'text-emerald-400' : 'text-amber-400'
                  }`}>
                    {dept.complianceRate}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Audit Trail */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <History className="w-4 h-4 text-[#D4AF37]" />
                <span>Operational Audit Trail</span>
              </h2>
              <span className="text-[10px] font-mono text-[#D4AF37]">Live</span>
            </div>

            <div className="bg-[#0B1715] border border-[#1B3630] rounded-2xl p-4 divide-y divide-[#1B3630] shadow-lg">
              {recentAudit.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">No audit logs recorded yet.</p>
              ) : (
                recentAudit.map((log) => (
                  <div key={log._id} className="py-2.5 first:pt-0 last:pb-0 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-200">{log.action.replace(/_/g, ' ')}</span>
                      <span className="text-[10px] font-mono text-slate-500">
                        {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                      <span className="px-1.5 py-0.5 rounded bg-[#07110F] text-[#D4AF37] font-mono text-[10px] border border-[#1B3630]">
                        {log.actorRole}
                      </span>
                      <span>by {log.actorName}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
