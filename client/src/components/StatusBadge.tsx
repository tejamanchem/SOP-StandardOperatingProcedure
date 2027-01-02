import React from 'react';
import { TaskStatus } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { CheckCircle2, Clock, AlertTriangle, XCircle, Send, PlayCircle } from 'lucide-react';

interface Props {
  status: TaskStatus;
  subStatus?: string | null;
  isOverdue?: boolean;
}

export const StatusBadge: React.FC<Props> = ({ status, subStatus, isOverdue }) => {
  const { t } = useLanguage();
  const fixChip =
    subStatus === 'fixNeeded' ? (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-orange-100 text-orange-800 border border-orange-300">
        <AlertTriangle className="w-3 h-3 text-orange-600" />
        {t('status.fixNeeded', 'Fix Needed')}
      </span>
    ) : null;

  const wrap = (badge: React.ReactNode) =>
    fixChip ? (
      <span className="inline-flex items-center gap-1.5 flex-wrap">
        {badge}
        {fixChip}
      </span>
    ) : (
      <>{badge}</>
    );

  if (isOverdue) {
    return wrap(
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 shadow-sm animate-pulse">
        <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
        {t('status.OVERDUE')}
      </span>
    );
  }

  switch (status) {
    case 'ASSIGNED':
      return wrap(
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200">
          <Clock className="w-3 h-3 text-amber-600" />
          {t('status.ASSIGNED')}
        </span>
      );
    case 'ACKNOWLEDGED':
    case 'IN_PROGRESS':
      return wrap(
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
          <PlayCircle className="w-3 h-3 text-blue-600" />
          {t('status.IN_PROGRESS')}
        </span>
      );
    case 'SUBMITTED':
    case 'HUMAN_REVIEW':
    case 'AI_VERIFICATION':
      return wrap(
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200 shadow-sm">
          <Send className="w-3 h-3 text-purple-600" />
          {t('status.SUBMITTED')}
        </span>
      );
    case 'CORRECTION_REQUIRED':
      return wrap(
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-orange-50 text-orange-700 border border-orange-200">
          <AlertTriangle className="w-3 h-3 text-orange-600" />
          {t('status.CORRECTION_REQUIRED')}
        </span>
      );
    case 'APPROVED':
    case 'AI_VERIFIED':
      return wrap(
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
          {t('status.APPROVED')}
        </span>
      );
    case 'REJECTED':
      return wrap(
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
          <XCircle className="w-3 h-3 text-slate-500" />
          {t('status.REJECTED')}
        </span>
      );
    default:
      return wrap(
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200">
          {t(`status.${status}`, status)}
        </span>
      );
  }
};
