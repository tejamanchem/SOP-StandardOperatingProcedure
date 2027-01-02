import React, { useState } from 'react';
import { TaskInstance } from '../types';
import { api, resolveAssetUrl } from '../api';
import { StatusBadge } from './StatusBadge';
import { TaskCommentsPanel } from './TaskCommentsPanel';
import { VoiceRecorderInput, RecordedVoice } from './VoiceRecorderInput';
import { FixItemsSelector } from './FixItemsSelector';
import { TaskRelationPanel } from './TaskRelationPanel';
import { usePermissions } from '../hooks/usePermissions';
import { useLanguage } from '../context/LanguageContext';
import { X, CheckCircle, XCircle, AlertTriangle, Camera, CheckSquare, MessageSquare, ShieldAlert } from 'lucide-react';

interface Props {
  task: TaskInstance;
  onClose: () => void;
  onRefresh: () => void;
}

export const ReviewModal: React.FC<Props> = ({ task, onClose, onRefresh }) => {
  const { isSuperAdmin } = usePermissions();
  const { t, tr } = useLanguage();
  const [remarks, setRemarks] = useState('');
  const [reviewVoice, setReviewVoice] = useState<RecordedVoice | null>(null);
  const [fixMode, setFixMode] = useState(false);
  const [fixItemIds, setFixItemIds] = useState<string[]>([]);
  const [comments, setComments] = useState(task.comments || []);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleDecision = async (decision: 'APPROVED' | 'REJECTED' | 'CORRECTION_REQUIRED') => {
    if (decision === 'REJECTED' && !remarks.trim()) {
      setError('A rejection reason is mandatory when rejecting a submission.');
      return;
    }
    if (decision === 'CORRECTION_REQUIRED') {
      if (!fixMode) {
        setFixMode(true);
        setError('');
        return;
      }
      if ((task.checklistSnapshot?.length || 0) > 0 && fixItemIds.length === 0) {
        setError(t('fix.selectAtLeastOne', 'Please select at least one checklist item to fix.'));
        return;
      }
      if (!remarks.trim() && !reviewVoice) {
        setError(t('approvals.fixRequired', 'Please enter a comment or record a voice message to request a fix.'));
        return;
      }
    }
    setSubmitting(true);
    setError('');
    try {
      let voiceUrl: string | undefined;
      let voiceDurationSec: number | undefined;
      if (reviewVoice) {
        const upRes = await api.uploadVoiceNote(reviewVoice.blob, reviewVoice.filename);
        if (!upRes?.success || !upRes.fileUrl) {
          throw new Error('Voice upload failed');
        }
        voiceUrl = upRes.fileUrl;
        voiceDurationSec = reviewVoice.durationSec;
      }

      await api.reviewTask(
        task._id,
        decision,
        remarks.trim(),
        voiceUrl,
        voiceDurationSec,
        decision === 'CORRECTION_REQUIRED' ? fixItemIds : undefined
      );
      onRefresh();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Action failed');
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-start justify-between bg-slate-50/50">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-mono">
                Executive Approval Desk
              </span>
              <StatusBadge status={task.status} isOverdue={task.isOverdue} subStatus={task.subStatus} />
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 mt-1">{tr(task.title)}</h2>
            <div className="text-xs text-slate-500">
              {task.assignedUserId?.fullName} ({t(`role.${task.assignedUserId?.role}`, task.assignedUserId?.role || '')}) • {t('common.department')}: <strong className="text-slate-800">{tr(task.departmentId?.name || 'Showroom Floor')}</strong>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 text-sm flex-1">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
              {error}
            </div>
          )}

          {/* Linked Parent / Child Fix Tasks */}
          <TaskRelationPanel compact task={task} />

          {/* Checklist Verification Snapshot */}
          <div className="space-y-2.5">
            <h4 className="font-semibold text-slate-700 text-xs uppercase tracking-wider flex items-center gap-1.5">
              <CheckSquare className="w-4 h-4 text-amber-600" />
              <span>Completed Checklist Items</span>
            </h4>
            <div className="space-y-1.5">
              {task.checklistSnapshot.map((item) => {
                const checked = (task.submission?.checklistAnswers as any)?.[item.id];
                const itemPhotos = task.submission?.checklistPhotos?.[item.id] || [];
                return (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl bg-slate-50/80 border border-slate-200 text-xs space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-800 font-medium">{tr(item.text)}</span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {itemPhotos.length > 0 && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 inline-flex items-center gap-1">
                            <Camera className="w-3 h-3" /> {itemPhotos.length}
                          </span>
                        )}
                        <span
                          className={`font-semibold px-2.5 py-0.5 rounded-full text-[11px] ${
                            checked
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          {checked ? t('common.verified') : t('common.missed')}
                        </span>
                      </div>
                    </div>
                    {itemPhotos.length > 0 && (
                      <div className="grid grid-cols-3 gap-2">
                        {itemPhotos.map((url, pIdx) => (
                          <a
                            key={`${item.id}-${pIdx}`}
                            href={resolveAssetUrl(url)}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-lg overflow-hidden border border-slate-200 aspect-video block bg-slate-100"
                          >
                            <img src={resolveAssetUrl(url)} alt={`Item ${pIdx + 1}`} className="w-full h-full object-cover" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Final Photo Evidence */}
          <div className="space-y-2.5">
            <h4 className="font-semibold text-slate-700 text-xs uppercase tracking-wider flex items-center gap-1.5">
              <Camera className="w-4 h-4 text-amber-600" />
              <span>{t('exec.finalPhotos', 'Final Photo Evidence')} ({task.submission?.photoEvidenceUrls?.length || 0})</span>
            </h4>
            {(!task.submission?.photoEvidenceUrls || task.submission.photoEvidenceUrls.length === 0) ? (
              <p className="text-xs text-slate-500 italic p-3 bg-slate-50 rounded-xl border border-slate-200">
                No photographs were attached to this submission.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {task.submission.photoEvidenceUrls.map((url, i) => (
                  <a
                    key={i}
                    href={resolveAssetUrl(url)}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-xl overflow-hidden border border-slate-200 aspect-video block group relative bg-slate-100"
                  >
                    <img src={resolveAssetUrl(url)} alt={`Evidence ${i + 1}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                    <div className="absolute bottom-2 left-2 bg-slate-900/80 px-2.5 py-1 rounded-lg text-[10px] text-white font-mono backdrop-blur-sm">
                      View Fullsize ↗
                    </div>
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Employee Notes */}
          {task.submission?.employeeNotes && (
            <div className="space-y-1.5">
              <h4 className="font-semibold text-slate-700 text-xs uppercase tracking-wider flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 text-amber-600" />
                <span>Employee Notes</span>
              </h4>
              <p className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
                "{task.submission.employeeNotes}"
              </p>
            </div>
          )}

          {/* Comments & Voice Messages */}
          <TaskCommentsPanel
            compact
            taskId={task._id}
            assignedToName={task.assignedUserId?.fullName}
            comments={comments}
            onCommentsUpdated={(next) => {
              setComments(next);
              onRefresh();
            }}
          />

          {/* Fix Item Selector (shown when requesting a fix child task) */}
          {fixMode && (
            <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-900">
                  {t('approvals.fixTitle', 'Request Fix (New Child Task)')}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setFixMode(false);
                    setFixItemIds([]);
                  }}
                  className="text-[11px] font-semibold text-slate-500 hover:text-slate-800"
                >
                  {t('cancel', 'Cancel')}
                </button>
              </div>
              <FixItemsSelector
                items={task.checklistSnapshot}
                selectedIds={fixItemIds}
                onChange={setFixItemIds}
                disabled={submitting}
              />
            </div>
          )}

          {/* Manager Remarks Input */}
          <div className="space-y-2">
            <label className="font-semibold text-slate-800 text-xs">Approval / Fix Request Notes</label>
            <textarea
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder={t('approvals.fixPlaceholder', 'Add any feedback, verification comments, or instructions for the associate...')}
              className="w-full bg-slate-50/70 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-amber-500 transition-all resize-none"
            />
            <VoiceRecorderInput
              value={reviewVoice}
              onChange={setReviewVoice}
              disabled={submitting}
              label="Voice Feedback (required if requesting fix without text)"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between gap-3 flex-wrap">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:text-slate-900 hover:bg-slate-100 text-xs font-semibold transition-colors"
          >
            Cancel
          </button>
          {isSuperAdmin ? (
            <div className="flex gap-2.5 flex-wrap">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDecision('CORRECTION_REQUIRED')}
                className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                <span>{fixMode ? t('approvals.confirmFix', 'Create Fix Task') : t('approvals.fix', 'Request Fix')}</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDecision('REJECTED')}
                className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <XCircle className="w-3.5 h-3.5 text-rose-600" />
                <span>Reject</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDecision('APPROVED')}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 flex items-center gap-2 transition-all disabled:opacity-50"
              >
                <CheckCircle className="w-4 h-4" />
                <span>Approve Task</span>
              </button>
            </div>
          ) : (
            <div className="text-xs text-slate-500 italic flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0" />
              <span>Sign-off and approval decisions are reserved for Super Admin accounts.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
