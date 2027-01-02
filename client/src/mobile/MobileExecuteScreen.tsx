import React, { useState } from 'react';
import { TaskComment, TaskInstance } from '../types';
import { api, resolveAssetUrl } from '../api';
import { usePermissions } from '../hooks/usePermissions';
import { useLanguage } from '../context/LanguageContext';
import { TaskCommentsPanel } from '../components/TaskCommentsPanel';
import { TaskRelationPanel } from '../components/TaskRelationPanel';
import { getStatusStyle, formatDueShort } from './mobileTypes';
import {
  ChevronLeft,
  Camera,
  Check,
  Clock,
  ShieldCheck,
  X,
  Loader2,
  AlertCircle,
  AlertTriangle,
  ImagePlus,
  Volume2,
} from 'lucide-react';

interface Props {
  task: TaskInstance;
  onBack: () => void;
  onRefresh: () => void;
  onToast: (msg: string) => void;
}

export const MobileExecuteScreen: React.FC<Props> = ({ task, onBack, onRefresh, onToast }) => {
  const { canReview } = usePermissions();
  const { t, tr } = useLanguage();
  const draftKey = `avani_draft_${task._id}`;
  const loadDraft = () => {
    try {
      const raw = localStorage.getItem(draftKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  };
  const draft = loadDraft();

  const [answers, setAnswers] = useState<Record<string, boolean>>(() => {
    if (draft?.answers) return draft.answers;
    const init: Record<string, boolean> = {};
    task.checklistSnapshot.forEach((item) => {
      init[item.id] = (task.submission?.checklistAnswers as any)?.[item.id] || false;
    });
    return init;
  });

  const [photos, setPhotos] = useState<string[]>(
    draft?.photos?.length ? draft.photos : task.submission?.photoEvidenceUrls || []
  );
  const [checklistPhotos, setChecklistPhotos] = useState<Record<string, string[]>>(() => {
    if (draft?.checklistPhotos && typeof draft.checklistPhotos === 'object') {
      return draft.checklistPhotos;
    }
    return task.submission?.checklistPhotos ? { ...task.submission.checklistPhotos } : {};
  });
  const [notes, setNotes] = useState<string>(
    draft?.notes ?? task.submission?.employeeNotes ?? ''
  );
  const [comments, setComments] = useState<TaskComment[]>(task.comments || []);
  const [uploading, setUploading] = useState(false);
  const [uploadingItemId, setUploadingItemId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [status, setStatus] = useState(task.status);
  const [subStatus, setSubStatus] = useState<string | null>(task.subStatus || null);

  const isFixNeeded = subStatus === 'fixNeeded';
  // Submitted parent tasks remain locked & unchanged — fixes happen in the linked child task
  const isLocked = ['SUBMITTED', 'HUMAN_REVIEW', 'APPROVED', 'REJECTED'].includes(status);
  const meta = getStatusStyle(status, task.isOverdue);
  const statusKey =
    task.isOverdue && !['APPROVED', 'REJECTED', 'SUBMITTED', 'HUMAN_REVIEW', 'CANCELLED'].includes(status)
      ? 'OVERDUE'
      : status;
  const total = task.checklistSnapshot.length;
  const done = task.checklistSnapshot.filter((c) => answers[c.id]).length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  const toggleItem = (id: string) => {
    if (isLocked) return;
    setAnswers((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleAcknowledge = async () => {
    setError('');
    try {
      await api.acknowledgeTask(task._id);
      setStatus('IN_PROGRESS');
      onToast(t('exec.startNow'));
      onRefresh();
    } catch (err: any) {
      setError(err.message || 'Could not acknowledge task');
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const res = await api.uploadPhoto(file);
      if (res.success && res.fileUrl) {
        setPhotos((prev) => [...prev, res.fileUrl]);
        onToast(t('exec.photoAttached'));
      }
    } catch (err: any) {
      setError(err.message || 'Photo upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const removePhoto = (idx: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleItemPhotoUpload = async (itemId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingItemId(itemId);
    setError('');
    try {
      const res = await api.uploadPhoto(file);
      if (res.success && res.fileUrl) {
        setChecklistPhotos((prev) => ({
          ...prev,
          [itemId]: [...(prev[itemId] || []), res.fileUrl],
        }));
        onToast(t('exec.photoAttached'));
      }
    } catch (err: any) {
      setError(err.message || 'Photo upload failed');
    } finally {
      setUploadingItemId(null);
      e.target.value = '';
    }
  };

  const removeItemPhoto = (itemId: string, idx: number) => {
    setChecklistPhotos((prev) => {
      const next = (prev[itemId] || []).filter((_, i) => i !== idx);
      return { ...prev, [itemId]: next };
    });
  };

  const saveDraft = () => {
    try {
      localStorage.setItem(draftKey, JSON.stringify({ answers, photos, checklistPhotos, notes }));
      onToast(t('exec.draftSaved'));
    } catch {
      onToast('Could not save draft');
    }
  };

  const handleSubmit = async () => {
    setError('');
    const missing = task.checklistSnapshot.filter((c) => c.isRequired && !answers[c.id]);
    if (missing.length > 0) {
      setError(`${t('exec.completeRequired')} "${tr(missing[0].text)}"`);
      return;
    }

    const missingPhotoItem = task.checklistSnapshot.find(
      (c) => c.requiresPhoto && (c.isRequired || answers[c.id]) && !(checklistPhotos[c.id]?.length > 0)
    );
    if (missingPhotoItem) {
      setError(`${t('exec.itemPhotoRequired', 'Please attach a photo for:')} "${tr(missingPhotoItem.text)}"`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.submitTask(task._id, {
        checklistAnswers: answers,
        checklistPhotos,
        photoEvidenceUrls: photos,
        employeeNotes: notes,
      });
      if (res.success) {
        localStorage.removeItem(draftKey);
        setStatus('SUBMITTED');
        setSubStatus(null);
        onToast(t('exec.submittedToast'));
        onRefresh();
      }
    } catch (err: any) {
      setError(err.message || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6FA]">
      <div
        className="sticky top-0 z-20 px-2.5 py-3 flex items-center gap-2 text-white mobile-safe-top"
        style={{ background: '#172554' }}
      >
        <button
          type="button"
          onClick={onBack}
          className="w-10 h-10 rounded-xl flex items-center justify-center active:bg-white/10 shrink-0"
          aria-label={t('back')}
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <div className="flex-1 min-w-0">
          <div className="text-xs text-blue-200 font-mono truncate">
            {tr(task.category)} · v{task.sopVersion}
          </div>
          <div className="text-sm font-bold truncate">{tr(task.title)}</div>
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          <span
            className="px-2.5 py-1 rounded-full text-xs font-semibold"
            style={{ background: meta.bg, color: meta.text }}
          >
            {t(`status.${statusKey}`, meta.label)}
          </span>
          {isFixNeeded && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
              {t('status.fixNeeded', 'Fix Needed')}
            </span>
          )}
        </div>
      </div>

      <div className="bg-white px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="font-semibold text-slate-700">{t('exec.checklistProgress')}</span>
            <span className="font-bold tabular-nums text-indigo-600">
              {done}/{total} ({pct}%)
            </span>
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full rounded-full transition-all bg-indigo-600" style={{ width: `${pct}%` }} />
          </div>
        </div>
        <div
          className="text-xs font-semibold px-2.5 py-1.5 rounded-xl shrink-0 flex items-center gap-1"
          style={{
            background: task.isOverdue && !isLocked ? '#FEE2E2' : '#EFF6FF',
            color: task.isOverdue && !isLocked ? '#991B1B' : '#1E40AF',
          }}
        >
          <Clock className="w-3.5 h-3.5" />
          {formatDueShort(task.timestamps?.completionDeadline, status, task.isOverdue)}
        </div>
      </div>

      <div className="flex-1 px-4 py-4 space-y-4 pb-28">
        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {status === 'ASSIGNED' && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-bold text-amber-900">{t('exec.ackTitle')}</div>
              <div className="text-xs text-amber-800 mt-0.5">{t('exec.ackDesc')}</div>
            </div>
            <button
              type="button"
              onClick={handleAcknowledge}
              className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold shrink-0 active:scale-95"
            >
              {t('exec.startNow')}
            </button>
          </div>
        )}

        {isLocked && (
          <div
            className="p-3.5 rounded-2xl text-xs flex items-center gap-2.5 border"
            style={{
              background: status === 'APPROVED' ? '#F0FDF4' : '#F5F3FF',
              borderColor: status === 'APPROVED' ? '#BBF7D0' : '#DDD6FE',
              color: status === 'APPROVED' ? '#166534' : '#5B21B6',
            }}
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>
              {status === 'APPROVED'
                ? t('exec.lockedApproved')
                : status === 'REJECTED'
                ? t('exec.lockedRejected')
                : t('exec.lockedSubmitted')}
            </span>
          </div>
        )}

        <TaskRelationPanel compact task={{ ...task, status, subStatus }} />

        {isFixNeeded && !task.parentTaskId && (
          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 text-xs flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
            <div className="space-y-1">
              <div className="font-bold">{t('status.fixNeeded', 'Fix Needed')}</div>
              <div className="text-amber-800 leading-relaxed">
                {t('fix.parentReadOnlyNote', 'A follow-up child fix task has been assigned. Complete the requested fix in the child task; this original submission stays unchanged.')}
              </div>
            </div>
          </div>
        )}

        {(task.humanReview?.remarks || task.humanReview?.voiceUrl) && (
          <div className="p-3.5 rounded-2xl bg-white border border-amber-200 text-xs space-y-2">
            <div className="font-bold text-amber-800">{t('exec.reviewerFeedback')}</div>
            {task.humanReview?.remarks && (
              <p className="text-slate-700 leading-relaxed">{task.humanReview.remarks}</p>
            )}
            {task.humanReview?.voiceUrl && (
              <div className="p-2 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1">
                <div className="text-[11px] font-semibold text-amber-900 flex items-center gap-1">
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>{t('comments.voiceMessage', 'Voice Message')}</span>
                </div>
                <audio controls preload="metadata" src={resolveAssetUrl(task.humanReview.voiceUrl)} className="w-full h-9" />
              </div>
            )}
          </div>
        )}

        <div className="space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1">
            {t('exec.checklistItems')}
          </div>
          {task.checklistSnapshot.map((item) => {
            const checked = !!answers[item.id];
            const itemPhotos = checklistPhotos[item.id] || [];
            const isUploadingThis = uploadingItemId === item.id;
            const showPhotoSlot = item.requiresPhoto && (!isLocked ? checked || itemPhotos.length > 0 : itemPhotos.length > 0);
            return (
              <div
                key={item.id}
                className="w-full rounded-2xl border overflow-hidden transition-all"
                style={{
                  borderColor: checked ? '#86EFAC' : '#E2E8F0',
                  background: checked ? '#F0FDF4' : '#FFFFFF',
                }}
              >
                <button
                  type="button"
                  disabled={isLocked}
                  onClick={() => toggleItem(item.id)}
                  className="w-full text-left p-3.5 flex items-center gap-3 active:scale-[0.99] transition-all disabled:active:scale-100"
                >
                  <div
                    className="w-7 h-7 rounded-xl flex items-center justify-center shrink-0 border-2 transition-colors"
                    style={{
                      background: checked ? '#16A34A' : '#FFFFFF',
                      borderColor: checked ? '#16A34A' : '#CBD5E1',
                      color: '#FFFFFF',
                    }}
                  >
                    {checked && <Check className="w-4 h-4" strokeWidth={3} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className={`text-xs font-semibold leading-snug ${checked ? 'line-through text-slate-500' : 'text-slate-900'}`}>
                      {tr(item.text)}
                    </div>
                    <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                      <span className={`text-xs font-medium ${item.isRequired ? 'text-rose-600' : 'text-slate-400'}`}>
                        {item.isRequired ? t('required') : t('optional')}
                      </span>
                      {item.requiresPhoto && (
                        <span className={`text-xs font-medium inline-flex items-center gap-0.5 ${itemPhotos.length > 0 ? 'text-emerald-700' : 'text-indigo-600'}`}>
                          · <Camera className="w-3 h-3" /> {t('photo')}
                          {itemPhotos.length > 0 ? ` (${itemPhotos.length})` : ''}
                        </span>
                      )}
                    </div>
                  </div>
                </button>

                {showPhotoSlot && (
                  <div className="px-3.5 pb-3.5 pt-2 border-t border-slate-200/70 space-y-2 bg-white/80">
                    {itemPhotos.length > 0 && (
                      <div className="grid grid-cols-3 gap-2">
                        {itemPhotos.map((url, idx) => (
                          <div
                            key={`${item.id}-${idx}`}
                            onClick={() => setLightboxUrl(resolveAssetUrl(url))}
                            className="relative h-20 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 cursor-pointer"
                          >
                            <img src={resolveAssetUrl(url)} alt={`Item evidence ${idx + 1}`} className="w-full h-full object-cover" />
                            {!isLocked && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  removeItemPhoto(item.id, idx);
                                }}
                                className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/65 text-white flex items-center justify-center"
                                aria-label={t('remove')}
                              >
                                <X className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                    {!isLocked && (
                      <div className="flex items-center gap-2">
                        <label className="flex-1 py-2 px-2.5 rounded-xl border border-dashed border-indigo-300 bg-indigo-50/70 text-indigo-700 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer active:scale-95">
                          {isUploadingThis ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
                          <span>{isUploadingThis ? t('exec.uploading') : t('exec.addItemPhoto', 'Add Photo')}</span>
                          <input
                            type="file"
                            accept="image/*"
                            capture="environment"
                            onChange={(e) => handleItemPhotoUpload(item.id, e)}
                            disabled={isUploadingThis}
                            className="hidden"
                          />
                        </label>
                        <label className="py-2 px-3 rounded-xl border border-dashed border-slate-300 bg-white text-slate-600 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer active:scale-95">
                          <ImagePlus className="w-3.5 h-3.5" />
                          <span>{t('exec.fromGallery')}</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleItemPhotoUpload(item.id, e)}
                            disabled={isUploadingThis}
                            className="hidden"
                          />
                        </label>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {t('exec.finalPhotos', 'Final Photo Evidence')}
            </span>
            <span className="text-xs font-semibold text-slate-500">
              {photos.length} {t('attached')}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {photos.map((url, idx) => (
              <div
                key={`${url}-${idx}`}
                onClick={() => setLightboxUrl(resolveAssetUrl(url))}
                className="relative h-28 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 cursor-pointer"
              >
                <img src={resolveAssetUrl(url)} alt={`Evidence ${idx + 1}`} className="w-full h-full object-cover" />
                {!isLocked && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removePhoto(idx);
                    }}
                    className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center"
                    aria-label={t('remove')}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}

            {!isLocked && (
              <>
                <label className="h-28 rounded-2xl border-2 border-dashed border-indigo-300 bg-indigo-50/70 flex flex-col items-center justify-center gap-1 text-indigo-700 cursor-pointer active:scale-95 transition-transform">
                  {uploading ? <Loader2 className="w-6 h-6 animate-spin" /> : <Camera className="w-6 h-6" />}
                  <span className="text-xs font-bold">
                    {uploading ? t('exec.uploading') : t('exec.capturePhoto')}
                  </span>
                  <input type="file" accept="image/*" capture="environment" onChange={handlePhotoUpload} disabled={uploading} className="hidden" />
                </label>

                <label className="h-28 rounded-2xl border-2 border-dashed border-slate-300 bg-white flex flex-col items-center justify-center gap-1 text-slate-600 cursor-pointer active:scale-95 transition-transform">
                  <ImagePlus className="w-6 h-6" />
                  <span className="text-xs font-bold">{t('exec.fromGallery')}</span>
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} disabled={uploading} className="hidden" />
                </label>
              </>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1 block">
            {t('exec.floorNotes')}
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            disabled={isLocked}
            placeholder={t('exec.notesPlaceholder')}
            className="w-full bg-white border border-slate-200 rounded-2xl p-3.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-500 resize-none disabled:bg-slate-50"
          />
        </div>

        {/* Comments & Voice Messages Panel */}
        <TaskCommentsPanel
          compact
          taskId={task._id}
          assignedToName={task.assignedUserId?.fullName}
          comments={comments}
          onCommentsUpdated={(next) => {
            setComments(next);
            onRefresh();
          }}
          onToast={onToast}
        />
      </div>

      {!isLocked && (
        <div className="fixed bottom-0 inset-x-0 z-20 bg-white border-t border-slate-200 px-4 py-3 flex items-center gap-2 shadow-lg mobile-safe-bottom">
          <button
            type="button"
            onClick={saveDraft}
            className="px-3.5 py-3 rounded-2xl border border-slate-300 text-xs font-bold text-slate-700 active:scale-95 shrink-0"
          >
            {t('save')}
          </button>
          {canReview && (
            <button
              type="button"
              disabled={submitting || uploading}
              onClick={async () => {
                setSubmitting(true);
                setError('');
                try {
                  await api.manualApproveTask(task._id, 'Completed and approved by Super Admin');
                  localStorage.removeItem(draftKey);
                  setStatus('APPROVED');
                  onToast(t('exec.finishedToast'));
                  onRefresh();
                } catch (err: any) {
                  setError(err.message || 'Approval failed');
                } finally {
                  setSubmitting(false);
                }
              }}
              className="px-3.5 py-3 rounded-2xl text-xs font-bold text-white shadow-md active:scale-95 shrink-0 disabled:opacity-60"
              style={{ background: '#16A34A' }}
            >
              {t('exec.finish')}
            </button>
          )}
          <button
            type="button"
            disabled={submitting || uploading}
            onClick={handleSubmit}
            className="flex-1 py-3 rounded-2xl text-xs font-bold text-white shadow-md active:scale-95 transition-transform disabled:opacity-60 flex items-center justify-center gap-2"
            style={{ background: '#4F46E5' }}
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{submitting ? t('submitting') : t('exec.submitTask')}</span>
          </button>
        </div>
      )}

      {canReview && ['SUBMITTED', 'HUMAN_REVIEW'].includes(status) && !isFixNeeded && (
        <div className="fixed bottom-0 inset-x-0 z-20 bg-white border-t border-slate-200 px-4 py-3 flex items-center gap-2.5 shadow-lg mobile-safe-bottom">
          <button
            type="button"
            disabled={submitting}
            onClick={async () => {
              setSubmitting(true);
              try {
                await api.reviewTask(task._id, 'APPROVED', 'Approved via AVANI Mobile App');
                setStatus('APPROVED');
                onToast(t('approvals.approvedToast'));
                onRefresh();
              } catch (err: any) {
                setError(err.message || 'Approval failed');
              } finally {
                setSubmitting(false);
              }
            }}
            className="flex-1 py-3 rounded-2xl text-xs font-bold text-white shadow-md active:scale-95 flex items-center justify-center gap-2 disabled:opacity-60"
            style={{ background: '#16A34A' }}
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <Check className="w-4 h-4" strokeWidth={2.5} />
            <span>{t('exec.approveAndFinish')}</span>
          </button>
        </div>
      )}

      {lightboxUrl && (
        <div onClick={() => setLightboxUrl(null)} className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-4">
          <img src={lightboxUrl} alt="Evidence full view" className="max-w-full max-h-[80vh] rounded-2xl object-contain" />
          <button type="button" className="mt-4 px-5 py-2.5 rounded-full bg-white/15 text-white text-xs font-semibold">
            {t('tapToClose')}
          </button>
        </div>
      )}
    </div>
  );
};
