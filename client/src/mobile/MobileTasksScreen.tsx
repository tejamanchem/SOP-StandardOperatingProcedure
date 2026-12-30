import React, { useState, useMemo } from 'react';
import { TaskInstance } from '../types';
import { usePermissions } from '../hooks/usePermissions';
import { useLanguage } from '../context/LanguageContext';
import { MobileTaskCard } from './MobileTaskCard';
import { Search, RefreshCw } from 'lucide-react';

interface Props {
  tasks: TaskInstance[];
  loading: boolean;
  onRefresh: () => void;
  onOpenTask: (task: TaskInstance) => void;
}

const FILTERS = [
  { key: 'ALL', labelKey: 'tasks.filterAll' },
  { key: 'PENDING', labelKey: 'tasks.filterPending' },
  { key: 'ACTIVE', labelKey: 'tasks.filterActive' },
  { key: 'SUBMITTED', labelKey: 'tasks.filterSubmitted' },
  { key: 'OVERDUE', labelKey: 'tasks.filterOverdue' },
  { key: 'APPROVED', labelKey: 'tasks.filterDone' },
  { key: 'REJECTED', labelKey: 'tasks.filterRejected' },
];

export const MobileTasksScreen: React.FC<Props> = ({ tasks, loading, onRefresh, onOpenTask }) => {
  const { isEmployee } = usePermissions();
  const { t } = useLanguage();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('ALL');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((item) => {
      if (filter === 'PENDING' && item.status !== 'ASSIGNED') return false;
      if (filter === 'ACTIVE' && !['ACKNOWLEDGED', 'IN_PROGRESS', 'CORRECTION_REQUIRED'].includes(item.status))
        return false;
      if (filter === 'SUBMITTED' && !['SUBMITTED', 'HUMAN_REVIEW'].includes(item.status)) return false;
      if (
        filter === 'OVERDUE' &&
        !(item.isOverdue && !['APPROVED', 'REJECTED', 'SUBMITTED', 'HUMAN_REVIEW'].includes(item.status))
      )
        return false;
      if (filter === 'APPROVED' && item.status !== 'APPROVED') return false;
      if (filter === 'REJECTED' && item.status !== 'REJECTED') return false;

      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.assignedUserId?.fullName || '').toLowerCase().includes(q) ||
        (item.departmentId?.name || '').toLowerCase().includes(q)
      );
    });
  }, [tasks, search, filter]);

  return (
    <div className="pb-28">
      <div className="sticky top-0 z-10 px-4 pt-4 pb-3 space-y-3 border-b border-slate-200/80 bg-[#F4F6FA] mobile-safe-top">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-slate-900">
            {isEmployee ? t('tasks.myTitle') : t('tasks.title')}
          </h2>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 bg-white border border-slate-200 px-2.5 py-1 rounded-full">
              {filtered.length}
            </span>
            <button
              type="button"
              onClick={onRefresh}
              className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-600 active:scale-95"
              aria-label={t('refresh')}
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
            placeholder={t('tasks.searchPlaceholder')}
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
                {t(f.labelKey)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="px-4 pt-3 space-y-2.5">
        {loading && tasks.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">{t('tasks.loading')}</div>
        ) : filtered.length > 0 ? (
          filtered.map((item) => (
            <MobileTaskCard key={item._id} task={item} onClick={() => onOpenTask(item)} />
          ))
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500 space-y-1">
            <div className="font-bold text-slate-700 text-sm">{t('tasks.emptyTitle')}</div>
            <div>{t('tasks.emptySubtitle')}</div>
          </div>
        )}
      </div>
    </div>
  );
};
