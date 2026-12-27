import React, { useState } from 'react';
import { TaskInstance } from '../types';
import { api, resolveAssetUrl } from '../api';
import { usePermissions } from '../hooks/usePermissions';
import { MobileTaskCard } from './MobileTaskCard';
import { formatRelativeTime, getInitials } from './mobileTypes';
import { Lock, Check, Loader2, Camera } from 'lucide-react';

interface Props {
  tasks: TaskInstance[];
  onRefresh: () => void;
  onToast: (msg: string) => void;
  onGoHome: () => void;
}

export const MobileApprovalsScreen: React.FC<Props> = ({
  tasks,
  onRefresh,
  onToast,
  onGoHome,
}) => {
  const { canReview } = usePermissions();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const queue = tasks.filter((t) => ['SUBMITTED', 'HUMAN_REVIEW'].includes(t.status));
  const current = queue.find((t) => t._id === selectedId) || queue[0];

  const handleDecision = async (
    task: TaskInstance,
    decision: 'APPROVED' | 'REJECTED' | 'CORRECTION_REQUIRED',
    remarks: string
  ) => {
    setBusy(true);
    try {
      await api.reviewTask(task._id, decision, remarks);
      setRejectOpen(false);
      setRejectReason('');
      setSelectedId(null);
      onToast(
        decision === 'APPROVED'
          ? 'Submission approved!'
          : decision === 'REJECTED'
          ? 'Submission rejected — staff notified'
          : 'Resubmission requested'
      );
      onRefresh();
    } catch (err: any) {
      onToast(err.message || 'Review action failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="pb-28">
      <div className="sticky top-0 z-10 px-4 pt-4 pb-3 flex items-center justify-between border-b border-slate-200/80 bg-[#F4F6FA] mobile-safe-top">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Approval Queue</h2>
          <div className="text-xs text-slate-500">
            {queue.length} submission{queue.length === 1 ? '' : 's'} waiting for sign-off
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
          Super Admin
        </span>
      </div>

      <div className="px-4 pt-4 space-y-4">
        {!canReview ? (
          <div className="bg-white rounded-3xl border border-amber-200 p-6 text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <div className="font-bold text-sm text-slate-900">Executive Authority Only</div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Only Super Admin can approve, reject, or request resubmission for task evidence.
            </p>
          </div>
        ) : !current ? (
          <div className="bg-white rounded-3xl border border-emerald-200 p-8 text-center space-y-2 shadow-xs">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <Check className="w-7 h-7" strokeWidth={2.5} />
            </div>
            <div className="font-bold text-base text-slate-900">All Caught Up!</div>
            <p className="text-xs text-slate-500">
              Every submitted SOP task has been reviewed and signed off.
            </p>
            <button
              type="button"
              onClick={onGoHome}
              className="mt-2 px-5 py-2.5 rounded-2xl text-xs font-bold text-white"
              style={{ background: '#172554' }}
            >
              Back to Home
            </button>
          </div>
        ) : (
          <>
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-semibold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full">
                    {current.category}
                  </span>
                  <span className="text-xs text-slate-500">
                    {formatRelativeTime(current.timestamps?.submittedAt)}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 leading-snug">
                  {current.title}
                </h3>
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <span className="w-6 h-6 rounded-full bg-slate-900 text-amber-300 font-bold flex items-center justify-center text-[10px]">
                    {getInitials(current.assignedUserId?.fullName)}
                  </span>
                  <span className="font-semibold truncate">
                    {current.assignedUserId?.fullName?.replace(/\(.*?\)/g, '').trim()}
                  </span>
                  <span className="text-slate-400">·</span>
                  <span className="truncate">{current.departmentId?.name || 'Floor'}</span>
                </div>
              </div>

              {/* Photo Gallery */}
              <div className="p-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-700">Photo Evidence</span>
                  <span className="text-slate-500">
                    {current.submission?.photoEvidenceUrls?.length || 0} photo(s)
                  </span>
                </div>

                {current.submission?.photoEvidenceUrls?.length ? (
                  <div
                    className={`grid gap-2.5 ${
                      current.submission.photoEvidenceUrls.length > 1 ? 'grid-cols-2' : 'grid-cols-1'
                    }`}
                  >
                    {current.submission.photoEvidenceUrls.map((url, idx) => (
                      <div
                        key={idx}
                        onClick={() => setLightboxUrl(resolveAssetUrl(url))}
                        className="h-36 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 cursor-pointer"
                      >
                        <img
                          src={resolveAssetUrl(url)}
                          alt={`Evidence ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-400 flex flex-col items-center gap-1.5">
                    <Camera className="w-6 h-6 text-slate-300" />
                    <span>No photos attached to this submission.</span>
                  </div>
                )}
              </div>

              {/* Checklist Snapshot */}
              <div className="px-4 pb-3 space-y-1.5">
                <div className="text-xs font-bold text-slate-700">
                  Checklist Verification (
                  {
                    current.checklistSnapshot.filter(
                      (c) => (current.submission?.checklistAnswers as any)?.[c.id]
                    ).length
                  }
                  /{current.checklistSnapshot.length})
                </div>
                {current.checklistSnapshot.map((c) => {
                  const ok = !!(current.submission?.checklistAnswers as any)?.[c.id];
                  return (
                    <div
                      key={c.id}
                      className="flex items-center gap-2 text-xs text-slate-700 bg-slate-50 rounded-xl px-3 py-2"
                    >
                      <span
                        className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                          ok ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {ok ? <Check className="w-3 h-3" strokeWidth={3} /> : '!'}
                      </span>
                      <span className="flex-1 leading-snug">{c.text}</span>
                    </div>
                  );
                })}
              </div>

              {current.submission?.employeeNotes && (
                <div className="mx-4 mb-4 p-3 rounded-xl bg-amber-50/70 border border-amber-200/70 text-xs text-slate-700 italic">
                  "{current.submission.employeeNotes}"
                </div>
              )}

              {/* Decision Action Bar */}
              <div className="p-3.5 bg-slate-50 border-t border-slate-200 flex items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setRejectReason('');
                    setRejectOpen(true);
                  }}
                  className="px-3.5 py-3 rounded-2xl text-xs font-bold border border-rose-300 bg-rose-50 text-rose-700 active:scale-95 disabled:opacity-50"
                >
                  Reject
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    handleDecision(
                      current,
                      'CORRECTION_REQUIRED',
                      'Please re-check items and re-upload clear photo evidence.'
                    )
                  }
                  className="px-3.5 py-3 rounded-2xl text-xs font-bold border border-amber-300 bg-amber-50 text-amber-800 active:scale-95 disabled:opacity-50"
                >
                  Fix
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    handleDecision(current, 'APPROVED', 'Approved via AVANI Mobile App')
                  }
                  className="flex-1 py-3 rounded-2xl text-xs font-bold text-white shadow-md active:scale-95 flex items-center justify-center gap-1.5 disabled:opacity-50"
                  style={{ background: '#16A34A' }}
                >
                  {busy ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" strokeWidth={2.5} />
                  )}
                  <span>Approve</span>
                </button>
              </div>
            </div>

            {queue.length > 1 && (
              <div className="space-y-2.5">
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wider px-1">
                  Up Next in Queue
                </div>
                {queue
                  .filter((q) => q._id !== current._id)
                  .map((q) => (
                    <MobileTaskCard
                      key={q._id}
                      task={q}
                      onClick={() => setSelectedId(q._id)}
                    />
                  ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Mandatory Reject Reason Bottom Sheet */}
      {rejectOpen && current && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-end"
          onClick={() => setRejectOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full bg-white rounded-t-[28px] p-5 space-y-3.5 mobile-safe-bottom"
          >
            <div className="w-10 h-1 rounded-full bg-slate-300 mx-auto" />
            <div className="text-base font-bold text-slate-900">Reject Submission</div>
            <p className="text-xs text-slate-500">
              A rejection reason is mandatory and will be sent back to the employee.
            </p>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Explain what needs to be fixed or re-photographed..."
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs text-slate-900 focus:outline-none focus:border-rose-400"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setRejectOpen(false)}
                className="flex-1 py-3 rounded-2xl border border-slate-200 text-xs font-bold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  if (!rejectReason.trim()) {
                    onToast('Please enter a rejection reason');
                    return;
                  }
                  handleDecision(current, 'REJECTED', rejectReason.trim());
                }}
                className="flex-1 py-3 rounded-2xl text-xs font-bold text-white disabled:opacity-60"
                style={{ background: '#DC2626' }}
              >
                Confirm Reject
              </button>
            </div>
          </div>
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
            alt="Fullsize evidence"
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
