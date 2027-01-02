import React, { useState, useEffect } from 'react';
import { TaskInstance } from '../types';
import { api, resolveAssetUrl } from '../api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { StatusBadge } from '../components/StatusBadge';
import { TaskCommentsPanel } from '../components/TaskCommentsPanel';
import { VoiceRecorderInput, RecordedVoice } from '../components/VoiceRecorderInput';
import { FixItemsSelector } from '../components/FixItemsSelector';
import { TaskRelationPanel } from '../components/TaskRelationPanel';
import {
  ArrowLeft,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Camera,
  CheckSquare,
  MessageSquare,
  Building,
  User as UserIcon,
  Clock,
  ShieldCheck,
  Send,
  ExternalLink,
  RefreshCw,
  Volume2,
} from 'lucide-react';

interface Props {
  submissionId: string;
  onBack: () => void;
  onRefreshList?: () => void;
}

export const SubmissionDetailView: React.FC<Props> = ({
  submissionId,
  onBack,
  onRefreshList,
}) => {
  const { user } = useAuth();
  const { t, tr } = useLanguage();
  const [activeId, setActiveId] = useState(submissionId);
  const [task, setTask] = useState<TaskInstance | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [remarks, setRemarks] = useState('');
  const [reviewVoice, setReviewVoice] = useState<RecordedVoice | null>(null);
  const [fixModalOpen, setFixModalOpen] = useState(false);
  const [fixItemIds, setFixItemIds] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [fullImageUrl, setFullImageUrl] = useState<string | null>(null);

  // Exclusive Approval Authority: Only Super Admin can approve, reject, or request resubmission
  const canReview = user?.role === 'SUPER_ADMIN';

  useEffect(() => {
    setActiveId(submissionId);
  }, [submissionId]);

  const loadSubmission = async (targetId: string = activeId) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getTaskById(targetId);
      if (res.success) {
        setTask(res.task);
      } else {
        setError(res.message || 'Submission not found');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load submission');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSubmission(activeId);
  }, [activeId]);

  const handleDecision = async (decision: 'APPROVED' | 'REJECTED' | 'CORRECTION_REQUIRED') => {
    if (decision === 'REJECTED' && !remarks.trim()) {
      setError('A detailed rejection reason is mandatory when rejecting a submission.');
      return;
    }
    if (decision === 'CORRECTION_REQUIRED') {
      if ((task?.checklistSnapshot?.length || 0) > 0 && fixItemIds.length === 0) {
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

      const res = await api.reviewTask(
        activeId,
        decision,
        remarks.trim(),
        voiceUrl,
        voiceDurationSec,
        decision === 'CORRECTION_REQUIRED' ? fixItemIds : undefined
      );
      setSuccessMsg(
        decision === 'CORRECTION_REQUIRED'
          ? res?.childTask?.title
            ? `Child fix task "${res.childTask.title}" created and attached. Previous submission remains unchanged.`
            : 'Fix task created and linked to this task.'
          : `Submission marked as ${decision.toLowerCase()} successfully.`
      );
      setRemarks('');
      setReviewVoice(null);
      setFixItemIds([]);
      setFixModalOpen(false);
      await loadSubmission(activeId);
      if (onRefreshList) onRefreshList();
    } catch (err: any) {
      setError(err.message || 'Review action failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-xs text-slate-500 shadow-xs flex flex-col items-center gap-3">
        <RefreshCw className="w-6 h-6 animate-spin text-indigo-600" />
        <span>Loading submission details...</span>
      </div>
    );
  }

  if (error && !task) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4 shadow-xs">
        <div className="p-3 rounded-full bg-rose-50 text-rose-600 inline-block">
          <AlertTriangle className="w-8 h-8 mx-auto" />
        </div>
        <h3 className="font-bold text-slate-900 text-sm">Unable to Load Submission</h3>
        <p className="text-xs text-slate-500 max-w-sm mx-auto">{error}</p>
        <button
          onClick={onBack}
          className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800 transition-colors"
        >
          Back to Submissions
        </button>
      </div>
    );
  }

  if (!task) return null;

  return (
    <div className="space-y-6">
      {/* Top Navigation & Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors self-start"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Submissions</span>
          </button>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-mono px-2.5 py-1 rounded-md bg-purple-50 text-purple-700 font-semibold border border-purple-200">
              SUBMISSION ID: SUB-{task._id.slice(-6).toUpperCase()}
            </span>
            <StatusBadge status={task.status} isOverdue={task.isOverdue} subStatus={task.subStatus} />
          </div>
        </div>

        <div className="pt-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
              <span className="font-semibold text-indigo-600 uppercase tracking-wider text-[10px]">
                {task.category}
              </span>
              <span>•</span>
              <span>Submitted by <strong className="text-slate-800">{task.assignedUserId?.fullName}</strong></span>
              <span>•</span>
              <span>{t('common.department')}: <strong className="text-slate-800">{tr(task.departmentId?.name || 'Showroom Floor')}</strong></span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">{tr(task.title)}</h1>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span>
              Submitted:{' '}
              {task.timestamps.submittedAt
                ? new Date(task.timestamps.submittedAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })
                : 'Pending'}
            </span>
          </div>
        </div>

        {successMsg && (
          <div className="mt-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between">
            <span>{successMsg}</span>
            <button onClick={() => setSuccessMsg('')} className="text-emerald-600 hover:text-emerald-900 font-bold">
              ✕
            </button>
          </div>
        )}

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between">
            <span>{error}</span>
            <button onClick={() => setError('')} className="text-rose-600 hover:text-rose-900 font-bold">
              ✕
            </button>
          </div>
        )}
      </div>

      {/* Main Grid: 2 Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Evidence & Checklist Responses */}
        <div className="lg:col-span-2 space-y-6">
          {/* Linked Parent / Child Fix Tasks */}
          <TaskRelationPanel task={task} onOpenTaskId={(id) => setActiveId(id)} />

          {/* Photo Evidence Gallery */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Camera className="w-4 h-4 text-purple-600" />
                <span>{t('exec.finalPhotos', 'Final Photo Evidence')}</span>
              </h3>
              <span className="text-xs font-mono text-slate-500">
                {task.submission?.photoEvidenceUrls?.length || 0} photo(s) submitted
              </span>
            </div>

            {(!task.submission?.photoEvidenceUrls || task.submission.photoEvidenceUrls.length === 0) ? (
              <div className="py-8 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-slate-200 flex flex-col items-center gap-2">
                <Camera className="w-6 h-6 text-slate-300" />
                <span>No photographs attached to this submission.</span>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {task.submission.photoEvidenceUrls.map((url, i) => (
                  <div
                    key={i}
                    onClick={() => setFullImageUrl(resolveAssetUrl(url))}
                    className="group relative rounded-xl overflow-hidden border border-slate-200 aspect-video bg-slate-100 cursor-pointer shadow-xs hover:shadow-md transition-all"
                  >
                    <img
                      src={resolveAssetUrl(url)}
                      alt={`Evidence ${i + 1}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-medium gap-1">
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>View Fullsize</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Checklist Verification Snapshot */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <CheckSquare className="w-4 h-4 text-indigo-600" />
                <span>Checklist Verification Snapshot</span>
              </h3>
            </div>

            <div className="space-y-2">
              {task.checklistSnapshot.map((item, idx) => {
                const checked = (task.submission?.checklistAnswers as any)?.[item.id];
                const itemPhotos = task.submission?.checklistPhotos?.[item.id] || [];
                return (
                  <div
                    key={item.id || idx}
                    className="p-3 rounded-xl bg-slate-50/80 border border-slate-200 text-xs space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border ${
                            checked
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'bg-rose-50 border-rose-300 text-rose-600'
                          }`}
                        >
                          {checked ? <CheckCircle className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                        </div>
                        <span className="text-slate-800 font-medium">{tr(item.text)}</span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {itemPhotos.length > 0 && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center gap-1">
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
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 pl-7">
                        {itemPhotos.map((url, pIdx) => (
                          <div
                            key={`${item.id}-${pIdx}`}
                            onClick={() => setFullImageUrl(resolveAssetUrl(url))}
                            className="group relative rounded-lg overflow-hidden border border-slate-200 aspect-video bg-slate-100 cursor-pointer"
                          >
                            <img src={resolveAssetUrl(url)} alt={`Item ${pIdx + 1}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Associate Notes */}
          {task.submission?.employeeNotes && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-2">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-slate-500" />
                <span>Floor Associate Submission Notes</span>
              </h3>
              <p className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed italic">
                "{task.submission.employeeNotes}"
              </p>
            </div>
          )}

          {/* Comments & Voice Messages */}
          <TaskCommentsPanel
            taskId={task._id}
            assignedToName={task.assignedUserId?.fullName}
            comments={task.comments || []}
            onCommentsUpdated={(next) => setTask({ ...task, comments: next })}
          />
        </div>

        {/* Right 1 Column: Review Actions & Summary */}
        <div className="space-y-6">
          {/* Review Decision Actions Card */}
          {canReview && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2 pb-3 border-b border-slate-100">
                <ShieldCheck className="w-4 h-4 text-indigo-600" />
                <span>Executive Review Desk</span>
              </h3>

              <div className="space-y-2">
                <label className="font-semibold text-slate-800 text-xs">
                  Manager Review Remarks / Reason {task.status === 'REJECTED' && '*'}
                </label>
                <textarea
                  rows={3}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder={t('approvals.fixPlaceholder', 'Add feedback, verification notes, or reason for rejection/fix...')}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-indigo-500 transition-all resize-none"
                />
                <VoiceRecorderInput
                  value={reviewVoice}
                  onChange={setReviewVoice}
                  disabled={submitting}
                  label="Voice Feedback (required if requesting fix without text)"
                />
              </div>

              <div className="flex flex-col gap-2 pt-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDecision('APPROVED')}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>Approve Submission</span>
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      setFixItemIds([]);
                      setFixModalOpen(true);
                    }}
                    className="py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                  >
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                    <span>{t('approvals.fix', 'Request Fix')}</span>
                  </button>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleDecision('REJECTED')}
                    className="py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                  >
                    <XCircle className="w-3.5 h-3.5 text-rose-600" />
                    <span>Reject</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {!canReview && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2 pb-3 border-b border-slate-100">
                <ShieldCheck className="w-4 h-4 text-slate-400" />
                <span>Executive Sign-Off Governance</span>
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Approval and rejection decisions are strictly reserved for <strong className="text-slate-900">Super Admin</strong>.
              </p>
              {task.humanReview?.reviewedAt ? (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <div className="text-[11px] font-semibold text-slate-500">Sign-Off Verdict:</div>
                  <div className="text-xs font-bold text-slate-800">{task.humanReview.decision}</div>
                  {task.humanReview.remarks && (
                    <div className="text-xs text-slate-600 italic">"{task.humanReview.remarks}"</div>
                  )}
                  {task.humanReview.voiceUrl && (
                    <audio controls preload="metadata" src={resolveAssetUrl(task.humanReview.voiceUrl)} className="w-full h-9 mt-1" />
                  )}
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Awaiting Super Admin verification and review.</span>
                </div>
              )}
            </div>
          )}

          {/* Existing Review Verdict (if previously reviewed) */}
          {(task.humanReview?.remarks || task.humanReview?.voiceUrl) && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
              <h3 className="font-bold text-slate-900 text-sm pb-2 border-b border-slate-100">
                Latest Review Record
              </h3>
              <div className="text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Verdict:</span>
                  <span className="font-bold font-mono text-slate-900">{task.humanReview.decision}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Reviewed At:</span>
                  <span className="font-mono text-slate-700">
                    {new Date(task.humanReview.reviewedAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                  </span>
                </div>
                {task.humanReview.remarks && (
                  <div>
                    <span className="text-slate-500 block mb-1">Remarks:</span>
                    <p className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 italic">
                      "{task.humanReview.remarks}"
                    </p>
                  </div>
                )}
                {task.humanReview.voiceUrl && (
                  <div className="p-2.5 rounded-lg bg-amber-50/70 border border-amber-200 space-y-1">
                    <span className="text-[11px] font-semibold text-amber-900 flex items-center gap-1">
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>{t('comments.voiceMessage', 'Voice Message')}</span>
                    </span>
                    <audio controls preload="metadata" src={resolveAssetUrl(task.humanReview.voiceUrl)} className="w-full h-9" />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Submission Metadata Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
            <h3 className="font-bold text-slate-900 text-sm pb-2 border-b border-slate-100">
              Staff & Branch Details
            </h3>
            <div className="text-xs space-y-2.5">
              <div>
                <span className="text-slate-400 text-[11px] block">Submitting Employee</span>
                <span className="font-bold text-slate-900">{task.assignedUserId?.fullName}</span>
                <span className="text-slate-500 text-[11px] font-mono block">
                  {task.assignedUserId?.employeeId} • {task.assignedUserId?.role}
                </span>
              </div>
              <div>
                <span className="text-slate-400 text-[11px] block">Showroom Branch</span>
                <span className="font-medium text-slate-800">
                  {typeof task.storeId === 'object' ? tr(task.storeId?.name || '—') : '—'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 text-[11px] block">{t('common.department')}</span>
                <span className="font-medium text-slate-800">
                  {tr(task.departmentId?.name || 'Showroom Operations')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Request Fix Modal (Select items + comment/voice -> creates child task) */}
      {fixModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          onClick={() => setFixModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl p-5 space-y-4 text-xs"
          >
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              <span>{t('approvals.fixTitle', 'Request Fix (New Child Task)')}</span>
            </h3>
            <p className="text-slate-500">
              {t('fix.modalDesc', 'Select the checklist item(s) that need fixing and add a comment or voice note. This creates a linked child task and keeps the original submission unchanged.')}
            </p>
            <FixItemsSelector
              items={task.checklistSnapshot}
              selectedIds={fixItemIds}
              onChange={setFixItemIds}
              disabled={submitting}
            />
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Review Comment (required if no voice note)</label>
              <textarea
                rows={3}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder={t('approvals.fixPlaceholder', 'Describe what needs to be fixed...')}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-amber-500 resize-none"
              />
            </div>
            <VoiceRecorderInput
              value={reviewVoice}
              onChange={setReviewVoice}
              disabled={submitting}
              label="Or record a voice instruction"
            />
            <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setFixModalOpen(false)}
                className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold"
              >
                {t('cancel', 'Cancel')}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDecision('CORRECTION_REQUIRED')}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold shadow-xs disabled:opacity-60"
              >
                {submitting ? 'Creating...' : t('approvals.confirmFix', 'Create Fix Task')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full-size Image Zoom Modal */}
      {fullImageUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm cursor-pointer"
          onClick={() => setFullImageUrl(null)}
        >
          <div className="max-w-4xl max-h-[90vh] relative" onClick={(e) => e.stopPropagation()}>
            <img src={fullImageUrl} alt="Fullsize Evidence" className="max-w-full max-h-[85vh] rounded-2xl object-contain shadow-2xl" />
            <button
              onClick={() => setFullImageUrl(null)}
              className="absolute top-3 right-3 p-2 bg-black/70 hover:bg-black text-white rounded-full text-xs font-bold transition-colors"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
