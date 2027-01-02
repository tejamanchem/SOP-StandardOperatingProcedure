import React from 'react';
import { LinkedTaskSummary, TaskInstance } from '../types';
import { resolveAssetUrl } from '../api';
import { useLanguage } from '../context/LanguageContext';
import { StatusBadge } from './StatusBadge';
import { GitBranch, CornerDownRight, ArrowUpLeft, Volume2, AlertTriangle, ChevronRight } from 'lucide-react';

interface Props {
  task: TaskInstance;
  onOpenTaskId?: (taskId: string) => void;
  compact?: boolean;
}

export const TaskRelationPanel: React.FC<Props> = ({ task, onOpenTaskId, compact = false }) => {
  const { t, tr } = useLanguage();

  const parentObj =
    task.parentTaskId && typeof task.parentTaskId === 'object'
      ? (task.parentTaskId as LinkedTaskSummary)
      : null;

  const children = Array.isArray(task.childTaskIds)
    ? (task.childTaskIds.filter((c) => c && typeof c === 'object') as LinkedTaskSummary[])
    : [];

  const hasFixRequest = Boolean(task.fixRequest?.remarks || task.fixRequest?.voiceUrl);

  if (!parentObj && children.length === 0 && !hasFixRequest) return null;

  return (
    <div className={`space-y-3 ${compact ? 'text-xs' : 'text-xs'}`}>
      {/* If this is a CHILD FIX TASK -> link back to Parent Task + show fix instructions */}
      {parentObj && (
        <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-900">
              <GitBranch className="w-3.5 h-3.5 text-amber-700" />
              <span>
                {t('fix.childTaskLabel', 'Child Fix Task')} #{task.fixRound || 1}
              </span>
            </span>
            <StatusBadge status={parentObj.status} subStatus={parentObj.subStatus} />
          </div>

          <button
            type="button"
            disabled={!onOpenTaskId}
            onClick={() => onOpenTaskId?.(parentObj._id)}
            className="w-full text-left flex items-center justify-between gap-2 bg-white border border-amber-200/80 rounded-xl px-3 py-2.5 hover:border-amber-400 transition-colors disabled:cursor-default"
          >
            <div className="min-w-0 flex items-center gap-2">
              <ArrowUpLeft className="w-4 h-4 text-amber-700 shrink-0" />
              <div className="min-w-0">
                <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                  {t('fix.parentTask', 'Parent Task (Unchanged)')}
                </div>
                <div className="font-bold text-slate-900 truncate">{tr(parentObj.title)}</div>
              </div>
            </div>
            {onOpenTaskId && <ChevronRight className="w-4 h-4 text-amber-700 shrink-0" />}
          </button>

          {hasFixRequest && (
            <div className="bg-white border border-amber-200 rounded-xl p-3 space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-900">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                <span>
                  {t('fix.instructions', 'Fix Instructions')}
                  {task.fixRequest?.requestedByName ? ` — ${task.fixRequest.requestedByName}` : ''}
                </span>
              </div>
              {task.fixRequest?.remarks && (
                <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">
                  {task.fixRequest.remarks}
                </p>
              )}
              {task.fixRequest?.voiceUrl && (
                <div className="p-2 rounded-lg bg-amber-50/70 border border-amber-200 space-y-1">
                  <div className="text-[10px] font-semibold text-amber-900 flex items-center gap-1">
                    <Volume2 className="w-3 h-3" />
                    <span>{t('comments.voiceMessage', 'Voice Message')}</span>
                  </div>
                  <audio
                    controls
                    preload="metadata"
                    src={resolveAssetUrl(task.fixRequest.voiceUrl)}
                    className="w-full h-9"
                  />
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* If this is a PARENT TASK -> show linked Child Fix Tasks */}
      {children.length > 0 && (
        <div className="bg-white border border-indigo-200 rounded-2xl p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-indigo-900">
              <GitBranch className="w-3.5 h-3.5 text-indigo-600" />
              <span>{t('fix.childTasksTitle', 'Attached Follow-up Fix Tasks')}</span>
            </span>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
              {children.length}
            </span>
          </div>

          <div className="space-y-1.5">
            {children.map((child) => (
              <button
                key={child._id}
                type="button"
                disabled={!onOpenTaskId}
                onClick={() => onOpenTaskId?.(child._id)}
                className="w-full text-left flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 hover:bg-indigo-50/50 hover:border-indigo-300 transition-colors disabled:cursor-default"
              >
                <div className="min-w-0 flex items-center gap-2 flex-1">
                  <CornerDownRight className="w-4 h-4 text-indigo-600 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-slate-900 truncate">{tr(child.title)}</div>
                    <div className="text-[10px] font-mono text-slate-500">
                      ID: {child._id.slice(-6).toUpperCase()}
                      {child.timestamps?.assignedAt
                        ? ` · ${new Date(child.timestamps.assignedAt).toLocaleString([], {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}`
                        : ''}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <StatusBadge status={child.status} subStatus={child.subStatus} />
                  {onOpenTaskId && <ChevronRight className="w-4 h-4 text-slate-400" />}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
