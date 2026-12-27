import React, { useState } from 'react';
import { TaskInstance } from '../types';
import { api, resolveAssetUrl } from '../api';
import { usePermissions } from '../hooks/usePermissions';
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
  ImagePlus,
} from 'lucide-react';

interface Props {
  task: TaskInstance;
  onBack: () => void;
  onRefresh: () => void;
  onToast: (msg: string) => void;
}

export const MobileExecuteScreen: React.FC<Props> = ({ task, onBack, onRefresh, onToast }) => {
  const { canReview } = usePermissions();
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
  const [notes, setNotes] = useState<string>(
    draft?.notes ?? task.submission?.employeeNotes ?? ''
  );
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [status, setStatus] = useState(task.status);

  const isLocked = ['SUBMITTED', 'HUMAN_REVIEW', 'APPROVED', 'REJECTED'].includes(status);
  const meta = getStatusStyle(status, task.isOverdue);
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
      onToast('Task acknowledged — ready to execute');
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
        onToast('Photo attached');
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

  const saveDraft = () => {
    try {
      localStorage.setItem(draftKey, JSON.stringify({ answers, photos, notes }));
      onToast('Draft saved on device');
    } catch {
      onToast('Could not save draft');
    }
  };

  const handleSubmit = async () => {
    setError('');
    const missing = task.checklistSnapshot.filter((c) => c.isRequired && !answers[c.id]);
    if (missing.length > 0) {
      setError(`Complete required item: "${missing[0].text}"`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.submitTask(task._id, {
        checklistAnswers: answers,
        photoEvidenceUrls: photos,
        employeeNotes: notes,
      });
      if (res.success) {
        localStorage.removeItem(draftKey);
        setStatus('SUBMITTED');
        onToast('Submitted for Super Admin approval!');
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
      {/* Push App Bar */}
      <div
        className="sticky top-0 z-20 px-2.5 py-3 flex items-center gap-2 text-white mobile-safe-top"
        style={{ background: '#172554' }}
      >
        <button
          type="button"
          onClick={onBack}
          className="w-10 h-10 rounded-xl flex items-center justify-center active:bg-white/10 shrink-0"
          aria-label="Go back"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <div className="flex-1 min-w-0">
          <div className="text-xs text-blue-200 font-mono truncate">
            {task.category} · v{task.sopVersion}
          </div>
          <div className="text-sm font-bold truncate">{task.title}</div>
        </div>
        <span
          className="px-2.5 py-1 rounded-full text-xs font-semibold shrink-0"
          style={{ background: meta.bg, color: meta.text }}
        >
          {meta.label}
        </span>
      </div>

      {/* Progress Strip */}
      <div className="bg-white px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="font-semibold text-slate-700">Checklist progress</span>
            <span className="font-bold tabular-nums text-indigo-600">
              {done}/{total} ({pct}%)
            </span>
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all bg-indigo-600"
              style={{ width: `${pct}%` }}
            />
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

      {/* Scroll Body */}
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
              <div className="text-xs font-bold text-amber-900">Acknowledge Task</div>
              <div className="text-xs text-amber-800 mt-0.5">Confirm receipt to begin execution.</div>
            </div>
            <button
              type="button"
              onClick={handleAcknowledge}
              className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold shrink-0 active:scale-95"
            >
              Start Now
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
                ? 'Approved and locked by Super Admin.'
                : status === 'REJECTED'
                ? 'This submission was rejected by Super Admin.'
                : 'Submitted — awaiting Super Admin review & sign-off.'}
            </span>
          </div>
        )}

        {task.humanReview?.remarks && (
          <div className="p-3.5 rounded-2xl bg-white border border-amber-200 text-xs space-y-1">
            <div className="font-bold text-amber-800">Reviewer Feedback</div>
            <p className="text-slate-700 leading-relaxed">{task.humanReview.remarks}</p>
          </div>
        )}

        {/* Touch-friendly Checklist */}
        <div className="space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1">
            Checklist Items
          </div>
          {task.checklistSnapshot.map((item) => {
            const checked = !!answers[item.id];
            return (
              <button
                key={item.id}
                type="button"
                disabled={isLocked}
                onClick={() => toggleItem(item.id)}
                className="w-full text-left rounded-2xl p-3.5 border flex items-center gap-3 active:scale-[0.99] transition-all disabled:active:scale-100"
                style={{
                  borderColor: checked ? '#86EFAC' : '#E2E8F0',
                  background: checked ? '#F0FDF4' : '#FFFFFF',
                }}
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
                  <div
                    className={`text-xs font-semibold leading-snug ${
                      checked ? 'line-through text-slate-500' : 'text-slate-900'
                    }`}
                  >
                    {item.text}
                  </div>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span
                      className={`text-xs font-medium ${
                        item.isRequired ? 'text-rose-600' : 'text-slate-400'
                      }`}
                    >
                      {item.isRequired ? 'Required' : 'Optional'}
                    </span>
                    {item.requiresPhoto && (
                      <span className="text-xs font-medium text-indigo-600 inline-flex items-center gap-0.5">
                        · <Camera className="w-3 h-3" /> Photo
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Photo Evidence Grid */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Photo Evidence
            </span>
            <span className="text-xs font-semibold text-slate-500">{photos.length} attached</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {photos.map((url, idx) => (
              <div
                key={`${url}-${idx}`}
                onClick={() => setLightboxUrl(resolveAssetUrl(url))}
                className="relative h-28 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 cursor-pointer"
              >
                <img
                  src={resolveAssetUrl(url)}
                  alt={`Evidence ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
                {!isLocked && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removePhoto(idx);
                    }}
                    className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center"
                    aria-label="Remove photo"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}

            {!isLocked && (
              <>
                <label className="h-28 rounded-2xl border-2 border-dashed border-indigo-300 bg-indigo-50/70 flex flex-col items-center justify-center gap-1 text-indigo-700 cursor-pointer active:scale-95 transition-transform">
                  {uploading ? (
                    <Loader2 className="w-6 h-6 animate-spin" />
                  ) : (
                    <Camera className="w-6 h-6" />
                  )}
                  <span className="text-xs font-bold">
                    {uploading ? 'Uploading...' : 'Capture Photo'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handlePhotoUpload}
                    disabled={uploading}
                    className="hidden"
                  />
                </label>

                <label className="h-28 rounded-2xl border-2 border-dashed border-slate-300 bg-white flex flex-col items-center justify-center gap-1 text-slate-600 cursor-pointer active:scale-95 transition-transform">
                  <ImagePlus className="w-6 h-6" />
                  <span className="text-xs font-bold">From Gallery</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    disabled={uploading}
                    className="hidden"
                  />
                </label>
              </>
            )}
          </div>
        </div>

        {/* Notes */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1 block">
            Floor Notes
          </label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            disabled={isLocked}
            placeholder="Add any observations, stock notes, or maintenance remarks..."
            className="w-full bg-white border border-slate-200 rounded-2xl p-3.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-500 resize-none disabled:bg-slate-50"
          />
        </div>
      </div>

      {/* Sticky Bottom Action Bar */}
      {!isLocked && (
        <div className="fixed bottom-0 inset-x-0 z-20 bg-white border-t border-slate-200 px-4 py-3 flex items-center gap-2 shadow-lg mobile-safe-bottom">
          <button
            type="button"
            onClick={saveDraft}
            className="px-3.5 py-3 rounded-2xl border border-slate-300 text-xs font-bold text-slate-700 active:scale-95 shrink-0"
          >
            Save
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
                  onToast('Task finished & approved by Super Admin');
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
              Finish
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
            <span>{submitting ? 'Submitting...' : 'Submit Task'}</span>
          </button>
        </div>
      )}

      {/* Super Admin Finish Action when task is already submitted */}
      {canReview && ['SUBMITTED', 'HUMAN_REVIEW'].includes(status) && (
        <div className="fixed bottom-0 inset-x-0 z-20 bg-white border-t border-slate-200 px-4 py-3 flex items-center gap-2.5 shadow-lg mobile-safe-bottom">
          <button
            type="button"
            disabled={submitting}
            onClick={async () => {
              setSubmitting(true);
              try {
                await api.reviewTask(task._id, 'APPROVED', 'Approved via AVANI Mobile App');
                setStatus('APPROVED');
                onToast('Submission approved & task finished!');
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
            <span>Approve &amp; Finish Task</span>
          </button>
        </div>
      )}

      {/* Fullsize Lightbox */}
      {lightboxUrl && (
        <div
          onClick={() => setLightboxUrl(null)}
          className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-4"
        >
          <img
            src={lightboxUrl}
            alt="Evidence full view"
            className="max-w-full max-h-[80vh] rounded-2xl object-contain"
          />
          <button
            type="button"
            className="mt-4 px-5 py-2.5 rounded-full bg-white/15 text-white text-xs font-semibold"
          >
            Tap anywhere to close
          </button>
        </div>
      )}
    </div>
  );
};
