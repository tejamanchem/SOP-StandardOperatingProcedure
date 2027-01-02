import React from 'react';
import { TaskInstance } from '../types';
import { getStatusStyle, formatDueShort } from './mobileTypes';
import { useLanguage } from '../context/LanguageContext';
import { Camera, MessageSquare, GitBranch } from 'lucide-react';

interface Props {
  task: TaskInstance;
  onClick: () => void;
}

export const MobileTaskCard: React.FC<Props> = ({ task, onClick }) => {
  const { t, tr } = useLanguage();
  const meta = getStatusStyle(task.status, task.isOverdue);
  const statusKey =
    task.isOverdue && !['APPROVED', 'REJECTED', 'SUBMITTED', 'HUMAN_REVIEW', 'CANCELLED'].includes(task.status)
      ? 'OVERDUE'
      : task.status;
  const total = task.checklistSnapshot?.length || 0;
  const answers = (task.submission?.checklistAnswers || {}) as Record<string, boolean>;
  const done = task.checklistSnapshot?.filter((item) => answers[item.id]).length || 0;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  const photoCount = task.submission?.photoEvidenceUrls?.length || 0;
  const commentCount = task.comments?.length || 0;
  const dueText = formatDueShort(task.timestamps?.completionDeadline, task.status, task.isOverdue);
  const overdueHighlight =
    task.isOverdue && !['APPROVED', 'REJECTED', 'SUBMITTED', 'HUMAN_REVIEW'].includes(task.status);

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-left bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden flex active:scale-[0.985] transition-transform"
    >
      <div className="w-1.5 shrink-0" style={{ background: meta.bar }} />
      <div className="flex-1 p-3.5 space-y-2 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-mono text-slate-400 truncate flex items-center gap-1.5">
              <span>{tr(task.category)} · v{task.sopVersion}</span>
              {task.parentTaskId && (
                <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                  <GitBranch className="w-2.5 h-2.5" /> Fix #{task.fixRound || 1}
                </span>
              )}
              {task.childTaskIds && task.childTaskIds.length > 0 && (
                <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700">
                  <GitBranch className="w-2.5 h-2.5" /> {task.childTaskIds.length} child
                </span>
              )}
            </div>
            <div className="text-sm font-bold text-slate-900 leading-snug mt-0.5 line-clamp-2">
              {tr(task.title)}
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span
              className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold"
              style={{ background: meta.bg, color: meta.text }}
            >
              {t(`status.${statusKey}`, meta.label)}
            </span>
            {task.subStatus === 'fixNeeded' && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-100 text-orange-800 border border-orange-300">
                {t('status.fixNeeded', 'Fix Needed')}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <span className="truncate">
            {task.assignedUserId?.fullName?.replace(/\(.*?\)/g, '').trim() || '—'} ·{' '}
            {tr(task.departmentId?.name || 'Showroom Floor')}
          </span>
          <span
            className="font-semibold shrink-0"
            style={{ color: overdueHighlight ? '#DC2626' : '#475569' }}
          >
            {dueText}
          </span>
        </div>

        <div className="flex items-center gap-2 pt-0.5">
          <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all"
              style={{ width: `${pct}%`, background: meta.bar }}
            />
          </div>
          <span className="text-xs font-semibold text-slate-600 tabular-nums">
            {done}/{total}
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
            <Camera className="w-3 h-3" />
            {photoCount}
          </span>
          {commentCount > 0 && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full">
              <MessageSquare className="w-3 h-3" />
              {commentCount}
            </span>
          )}
        </div>
      </div>
    </button>
  );
};
