import React, { useState, useMemo } from 'react';
import { TaskInstance } from '../types';
import { usePermissions } from '../hooks/usePermissions';
import { MobileTaskCard } from './MobileTaskCard';
import { Search, RefreshCw } from 'lucide-react';

interface Props {
  tasks: TaskInstance[];
  loading: boolean;
  onRefresh: () => void;
  onOpenTask: (task: TaskInstance) => void;
}

const FILTERS = [
  { key: 'ALL', label: 'All' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'ACTIVE', label: 'Active' },
  { key: 'SUBMITTED', label: 'Submitted' },
  { key: 'OVERDUE', label: 'Overdue' },
  { key: 'APPROVED', label: 'Done' },
  { key: 'REJECTED', label: 'Rejected' },
];

export const MobileTasksScreen: React.FC<Props> = ({ tasks, loading, onRefresh, onOpenTask }) => {
  const { isEmployee } = usePermissions();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('ALL');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (filter === 'PENDING' && t.status !== 'ASSIGNED') return false;
      if (filter === 'ACTIVE' && !['ACKNOWLEDGED', 'IN_PROGRESS', 'CORRECTION_REQUIRED'].includes(t.status))
        return false;
      if (filter === 'SUBMITTED' && !['SUBMITTED', 'HUMAN_REVIEW'].includes(t.status)) return false;
      if (
        filter === 'OVERDUE' &&
        !(t.isOverdue && !['APPROVED', 'REJECTED', 'SUBMITTED', 'HUMAN_REVIEW'].includes(t.status))
      )
        return false;
      if (filter === 'APPROVED' && t.status !== 'APPROVED') return false;
      if (filter === 'REJECTED' && t.status !== 'REJECTED') return false;

      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        (t.assignedUserId?.fullName || '').toLowerCase().includes(q) ||
        (t.departmentId?.name || '').toLowerCase().includes(q)
      );
    });
  }, [tasks, search, filter]);

  return (
    <div className="pb-28">
      {/* Sticky Mobile App Bar */}
      <div className="sticky top-0 z-10 px-4 pt-4 pb-3 space-y-3 border-b border-slate-200/80 bg-[#F4F6FA] mobile-safe-top">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-slate-900">
            {isEmployee ? 'My Tasks' : 'Task Queue'}
          </h2>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 bg-white border border-slate-200 px-2.5 py-1 rounded-full">
              {filtered.length} task{filtered.length === 1 ? '' : 's'}
            </span>
            <button
              type="button"
              onClick={onRefresh}
              className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-600 active:scale-95"
              aria-label="Refresh tasks"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-2xl px-3.5 py-2.5">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search SOP, staff, department..."
            className="w-full text-xs text-slate-800 placeholder-slate-400 bg-transparent focus:outline-none"
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {FILTERS.map((f) => {
            const active = filter === f.key;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                className="px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 transition-colors border"
                style={{
                  background: active ? '#172554' : '#FFFFFF',
                  color: active ? '#FFFFFF' : '#475569',
                  borderColor: active ? '#172554' : '#E2E8F0',
                }}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="px-4 pt-3 space-y-2.5">
        {loading && tasks.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">Loading tasks...</div>
        ) : filtered.length > 0 ? (
          filtered.map((t) => <MobileTaskCard key={t._id} task={t} onClick={() => onOpenTask(t)} />)
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500 space-y-1">
            <div className="font-bold text-slate-700 text-sm">All clear!</div>
            <div>No tasks match this filter right now.</div>
          </div>
        )}
      </div>
    </div>
  );
};
