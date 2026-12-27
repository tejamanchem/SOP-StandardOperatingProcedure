import React, { useState, useEffect } from 'react';
import { TaskInstance } from '../types';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from './StatusBadge';
import { CountdownTimer } from './CountdownTimer';
import { CheckCircle2, Play, RefreshCw, Send, CheckSquare } from 'lucide-react';

interface Props {
  onOpenTask: (task: TaskInstance) => void;
}

export const MyTasksView: React.FC<Props> = ({ onOpenTask }) => {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<TaskInstance[]>([]);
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

  const activeTasks = tasks.filter((t) =>
    ['ASSIGNED', 'ACKNOWLEDGED', 'IN_PROGRESS', 'CORRECTION_REQUIRED'].includes(t.status)
  );
  const submittedTasks = tasks.filter((t) =>
    ['SUBMITTED', 'HUMAN_REVIEW', 'AI_VERIFICATION'].includes(t.status)
  );
  const completedTasks = tasks.filter((t) =>
    ['APPROVED', 'REJECTED'].includes(t.status)
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Associate Hero Header */}
      <div className="bg-gradient-to-r from-[#0B1715] to-[#122421] border border-[#1B3630] p-6 rounded-2xl shadow-xl flex items-center justify-between">
        <div className="flex items-center gap-4">
          <img
            src="/avani-logo.jpg"
            alt="AVANI Emblem"
            className="w-12 h-12 rounded-full border-2 border-[#D4AF37] object-cover shadow-[0_0_12px_rgba(212,175,55,0.3)] shrink-0 hidden sm:block"
          />
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37] font-mono">
              Operational Workspace
            </span>
            <h1 className="text-xl sm:text-2xl font-serif font-bold text-white mt-0.5">{user?.fullName}</h1>
            <p className="text-xs text-slate-400 mt-0.5">
              {user?.role} • Department: <strong className="text-slate-300">{user?.department?.name || 'Showroom Floor'}</strong> • ID: {user?.employeeId}
            </p>
          </div>
        </div>
        <button
          onClick={loadMyTasks}
          className="p-2.5 rounded-xl bg-[#07110F] border border-[#1B3630] text-slate-300 hover:text-white hover:border-[#D4AF37]/50 transition-colors"
          title="Refresh tasks"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#D4AF37]' : ''}`} />
        </button>
      </div>

      {/* Active Tasks Feed */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-[#D4AF37]" />
            <span>Assigned Tasks ({activeTasks.length})</span>
          </h2>
          <span className="text-xs text-amber-300 font-medium">To be completed & submitted</span>
        </div>

        {activeTasks.length === 0 ? (
          <div className="p-10 text-center bg-[#0B1715] border border-[#1B3630] rounded-2xl text-slate-400">
            <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-400 mb-2 opacity-80" />
            <p className="text-sm font-semibold text-slate-200">You are all caught up!</p>
            <p className="text-xs text-slate-500 mt-1">No pending SOP assignments requiring your attention.</p>
          </div>
        ) : (
          activeTasks.map((task) => (
            <div
              key={task._id}
              onClick={() => onOpenTask(task)}
              className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-md hover:scale-[1.005] ${
                task.isOverdue
                  ? 'bg-rose-950/20 border-rose-800/80 hover:border-rose-700'
                  : task.status === 'ASSIGNED'
                  ? 'bg-amber-500/5 border-[#D4AF37]/50 hover:border-[#D4AF37]'
                  : 'bg-[#0B1715] border-[#1B3630] hover:border-[#2A4D45]'
              }`}
            >
              <div className="space-y-1.5 flex-1 pr-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#07110F] text-[#D4AF37] border border-[#1B3630]">
                    {task.category}
                  </span>
                  <StatusBadge status={task.status} isOverdue={task.isOverdue} />
                  <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 font-mono text-slate-300 border border-slate-700">
                    {task.checklistSnapshot.length} Checklist items
                  </span>
                </div>

                <h3 className="font-bold text-white text-base hover:text-[#F3E5AB] transition-colors">{task.title}</h3>

                <div className="flex items-center gap-3 text-xs text-slate-400">
                  <CountdownTimer targetDate={task.timestamps.completionDeadline} label="Target Deadline" />
                </div>
              </div>

              <button className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#B8860B] hover:from-[#E6C275] hover:to-[#9E7D3B] text-black font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-[#D4AF37]/20 shrink-0">
                <Play className="w-3.5 h-3.5 fill-black" />
                <span>{task.status === 'ASSIGNED' ? 'Start Task' : 'Open & Submit'}</span>
              </button>
            </div>
          ))
        )}
      </div>

      {/* Submitted Tasks Awaiting Approval Feed */}
      {submittedTasks.length > 0 && (
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
              <Send className="w-4 h-4 text-amber-400" />
              <span>Submitted & Awaiting Management Approval ({submittedTasks.length})</span>
            </h2>
          </div>
          <div className="space-y-2">
            {submittedTasks.map((task) => (
              <div
                key={task._id}
                onClick={() => onOpenTask(task)}
                className="p-3.5 rounded-xl bg-[#0B1715] border border-amber-500/30 hover:border-amber-400/50 transition-all cursor-pointer flex items-center justify-between text-xs"
              >
                <div>
                  <div className="font-semibold text-slate-200">{task.title}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {task.submission?.photoEvidenceUrls?.length || 0} photo evidence • Submitted on{' '}
                    {task.timestamps.submittedAt
                      ? new Date(task.timestamps.submittedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                      : 'recently'}
                  </div>
                </div>
                <StatusBadge status={task.status} isOverdue={task.isOverdue} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Historical Completed Feed */}
      {completedTasks.length > 0 && (
        <div className="space-y-3 pt-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Approved & Closed ({completedTasks.length})
          </h2>
          <div className="space-y-2">
            {completedTasks.map((task) => (
              <div
                key={task._id}
                onClick={() => onOpenTask(task)}
                className="p-3.5 rounded-xl bg-[#0B1715] border border-[#1B3630] hover:border-[#2A4D45] transition-all cursor-pointer flex items-center justify-between text-xs"
              >
                <div>
                  <div className="font-semibold text-slate-200">{task.title}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {task.category} • Signed off by {task.humanReview?.reviewerUserId ? 'Management' : 'System'}
                  </div>
                </div>
                <StatusBadge status={task.status} isOverdue={task.isOverdue} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
