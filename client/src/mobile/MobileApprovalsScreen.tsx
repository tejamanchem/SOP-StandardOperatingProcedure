import React, { useState } from 'react';
import { TaskInstance } from '../types';
import { api, resolveAssetUrl } from '../api';
import { usePermissions } from '../hooks/usePermissions';
import { useLanguage } from '../context/LanguageContext';
import { TaskCommentsPanel } from '../components/TaskCommentsPanel';
import { VoiceRecorderInput, RecordedVoice } from '../components/VoiceRecorderInput';
import { FixItemsSelector } from '../components/FixItemsSelector';
import { TaskRelationPanel } from '../components/TaskRelationPanel';
import { MobileTaskCard } from './MobileTaskCard';
import { formatRelativeTime, getInitials } from './mobileTypes';
import { Lock, Check, Loader2, Camera, Volume2 } from 'lucide-react';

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
  const { t, tr } = useLanguage();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [fixOpen, setFixOpen] = useState(false);
  const [fixReason, setFixReason] = useState('');
  const [fixVoice, setFixVoice] = useState<RecordedVoice | null>(null);
  const [fixItemIds, setFixItemIds] = useState<string[]>([]);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const queue = tasks.filter((item) => ['SUBMITTED', 'HUMAN_REVIEW'].includes(item.status));
  const current = queue.find((item) => item._id === selectedId) || queue[0];

  const handleDecision = async (
    task: TaskInstance,
    decision: 'APPROVED' | 'REJECTED' | 'CORRECTION_REQUIRED',
    remarks: string,
    voice?: RecordedVoice | null,
    selectedItemIds?: string[]
  ) => {
    setBusy(true);
    try {
      let voiceUrl: string | undefined;
      let voiceDurationSec: number | undefined;
      if (voice) {
        const upRes = await api.uploadVoiceNote(voice.blob, voice.filename);
        if (!upRes?.success || !upRes.fileUrl) {
          throw new Error('Voice upload failed');
        }
        voiceUrl = upRes.fileUrl;
        voiceDurationSec = voice.durationSec;
      }

      const res = await api.reviewTask(
        task._id,
        decision,
        remarks,
        voiceUrl,
        voiceDurationSec,
        decision === 'CORRECTION_REQUIRED' ? selectedItemIds : undefined
      );
      setRejectOpen(false);
      setRejectReason('');
      setFixOpen(false);
      setFixReason('');
      setFixVoice(null);
      setFixItemIds([]);
      setSelectedId(null);
      onToast(
        decision === 'APPROVED'
          ? t('approvals.approvedToast')
          : decision === 'REJECTED'
          ? t('approvals.rejectedToast')
          : res?.childTask?.title
          ? `Child task created: ${res.childTask.title}`
          : t('approvals.fixToast')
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
          <h2 className="text-lg font-bold text-slate-900">{t('approvals.title')}</h2>
          <div className="text-xs text-slate-500">
            {queue.length} {t('approvals.waiting')}
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
          {t('role.SUPER_ADMIN')}
        </span>
      </div>

      <div className="px-4 pt-4 space-y-4">
        {!canReview ? (
          <div className="bg-white rounded-3xl border border-amber-200 p-6 text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <div className="font-bold text-sm text-slate-900">{t('approvals.execOnlyTitle')}</div>
            <p className="text-xs text-slate-500 leading-relaxed">{t('approvals.execOnlyDesc')}</p>
          </div>
        ) : !current ? (
          <div className="bg-white rounded-3xl border border-emerald-200 p-8 text-center space-y-2 shadow-xs">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <Check className="w-7 h-7" strokeWidth={2.5} />
            </div>
            <div className="font-bold text-base text-slate-900">{t('allCaughtUp')}</div>
            <p className="text-xs text-slate-500">{t('approvals.emptyDesc')}</p>
            <button
              type="button"
              onClick={onGoHome}
              className="mt-2 px-5 py-2.5 rounded-2xl text-xs font-bold text-white"
              style={{ background: '#172554' }}
            >
              {t('approvals.backHome')}
            </button>
          </div>
        ) : (
          <>
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-mono font-semibold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full">
                      {tr(current.category)}
                    </span>
                    {current.subStatus === 'fixNeeded' && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                        {t('status.fixNeeded', 'Fix Needed')}
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-slate-500">
                    {formatRelativeTime(current.timestamps?.submittedAt)}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 leading-snug">{tr(current.title)}</h3>
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <span className="w-6 h-6 rounded-full bg-slate-900 text-amber-300 font-bold flex items-center justify-center text-[10px]">
                    {getInitials(current.assignedUserId?.fullName)}
                  </span>
                  <span className="font-semibold truncate">
                    {current.assignedUserId?.fullName?.replace(/\(.*?\)/g, '').trim()}
                  </span>
                  <span className="text-slate-400">·</span>
                  <span className="truncate">{tr(current.departmentId?.name || 'Showroom Floor')}</span>
                </div>
              </div>

              <div className="p-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-700">{t('exec.finalPhotos', 'Final Photo Evidence')}</span>
                  <span className="text-slate-500">
                    {current.submission?.photoEvidenceUrls?.length || 0} {t('photos')}
                  </span>
                </div>

                {current.submission?.photoEvidenceUrls?.length ? (
                  <div className={`grid gap-2.5 ${current.submission.photoEvidenceUrls.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                    {current.submission.photoEvidenceUrls.map((url, idx) => (
                      <div
                        key={idx}
                        onClick={() => setLightboxUrl(resolveAssetUrl(url))}
                        className="h-36 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 cursor-pointer"
                      >
                        <img src={resolveAssetUrl(url)} alt={`Evidence ${idx + 1}`} className="w-full h-full object-cover" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-400 flex flex-col items-center gap-1.5">
                    <Camera className="w-6 h-6 text-slate-300" />
                    <span>{t('approvals.noPhotos')}</span>
                  </div>
                )}
              </div>

              <div className="px-4 pb-3 space-y-1.5">
                <div className="text-xs font-bold text-slate-700">
                  {t('approvals.checklistVerify')} (
                  {current.checklistSnapshot.filter((c) => (current.submission?.checklistAnswers as any)?.[c.id]).length}
                  /{current.checklistSnapshot.length})
                </div>
                {current.checklistSnapshot.map((c) => {
                  const ok = !!(current.submission?.checklistAnswers as any)?.[c.id];
                  const itemPhotos = current.submission?.checklistPhotos?.[c.id] || [];
                  return (
                    <div key={c.id} className="bg-slate-50 rounded-xl px-3 py-2 space-y-2 border border-slate-100">
                      <div className="flex items-center gap-2 text-xs text-slate-700">
                        <span className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${ok ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                          {ok ? <Check className="w-3 h-3" strokeWidth={3} /> : '!'}
                        </span>
                        <span className="flex-1 leading-snug">{tr(c.text)}</span>
                        {itemPhotos.length > 0 && (
                          <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                            <Camera className="w-3 h-3" /> {itemPhotos.length}
                          </span>
                        )}
                      </div>
                      {itemPhotos.length > 0 && (
                        <div className="grid grid-cols-3 gap-1.5 pl-6">
                          {itemPhotos.map((url, idx) => (
                            <div
                              key={`${c.id}-${idx}`}
                              onClick={() => setLightboxUrl(resolveAssetUrl(url))}
                              className="h-16 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 cursor-pointer"
                            >
                              <img src={resolveAssetUrl(url)} alt={`Item ${idx + 1}`} className="w-full h-full object-cover" />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {current.humanReview?.voiceUrl && (
                <div className="mx-4 mb-3 p-2.5 rounded-xl bg-amber-50/70 border border-amber-200 text-xs space-y-1">
                  <div className="font-semibold text-amber-900 flex items-center gap-1">
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>{t('exec.reviewerFeedback', 'Reviewer Feedback')}</span>
                  </div>
                  <audio controls preload="metadata" src={resolveAssetUrl(current.humanReview.voiceUrl)} className="w-full h-9" />
                </div>
              )}

              {current.submission?.employeeNotes && (
                <div className="mx-4 mb-4 p-3 rounded-xl bg-amber-50/70 border border-amber-200/70 text-xs text-slate-700 italic">
                  "{current.submission.employeeNotes}"
                </div>
              )}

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
                  {t('approvals.reject')}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setFixReason('');
                    setFixVoice(null);
                    setFixItemIds([]);
                    setFixOpen(true);
                  }}
                  className="px-3.5 py-3 rounded-2xl text-xs font-bold border border-amber-300 bg-amber-50 text-amber-800 active:scale-95 disabled:opacity-50"
                >
                  {t('approvals.fix')}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDecision(current, 'APPROVED', 'Approved via AVANI Mobile App')}
                  className="flex-1 py-3 rounded-2xl text-xs font-bold text-white shadow-md active:scale-95 flex items-center justify-center gap-1.5 disabled:opacity-50"
                  style={{ background: '#16A34A' }}
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" strokeWidth={2.5} />}
                  <span>{t('approvals.approve')}</span>
                </button>
              </div>
            </div>

            {/* Linked Parent / Child Fix Tasks */}
            <TaskRelationPanel compact task={current} />

            {/* Attached Comments & Voice Messages during Verification */}
            <TaskCommentsPanel
              compact
              taskId={current._id}
              assignedToName={current.assignedUserId?.fullName}
              comments={current.comments || []}
              onCommentsUpdated={() => onRefresh()}
              onToast={onToast}
            />

            {queue.length > 1 && (
              <div className="space-y-2.5">
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wider px-1">
                  {t('approvals.upNext')}
                </div>
                {queue
                  .filter((q) => q._id !== current._id)
                  .map((q) => (
                    <MobileTaskCard key={q._id} task={q} onClick={() => setSelectedId(q._id)} />
                  ))}
              </div>
            )}
          </>
        )}
      </div>

      {rejectOpen && current && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end" onClick={() => setRejectOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full bg-white rounded-t-[28px] p-5 space-y-3.5 mobile-safe-bottom">
            <div className="w-10 h-1 rounded-full bg-slate-300 mx-auto" />
            <div className="text-base font-bold text-slate-900">{t('approvals.rejectTitle')}</div>
            <p className="text-xs text-slate-500">{t('approvals.rejectDesc')}</p>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder={t('approvals.rejectPlaceholder')}
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs text-slate-900 focus:outline-none focus:border-rose-400"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setRejectOpen(false)}
                className="flex-1 py-3 rounded-2xl border border-slate-200 text-xs font-bold text-slate-700"
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  if (!rejectReason.trim()) {
                    onToast(t('approvals.rejectReasonReq'));
                    return;
                  }
                  handleDecision(current, 'REJECTED', rejectReason.trim());
                }}
                className="flex-1 py-3 rounded-2xl text-xs font-bold text-white disabled:opacity-60"
                style={{ background: '#DC2626' }}
              >
                {t('approvals.confirmReject')}
              </button>
            </div>
          </div>
        </div>
      )}

      {fixOpen && current && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end" onClick={() => setFixOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-h-[88vh] overflow-y-auto bg-white rounded-t-[28px] p-5 space-y-3.5 mobile-safe-bottom">
            <div className="w-10 h-1 rounded-full bg-slate-300 mx-auto" />
            <div className="text-base font-bold text-slate-900">{t('approvals.fixTitle', 'Request Fix (New Child Task)')}</div>
            <p className="text-xs text-slate-500">
              {t('fix.modalDesc', 'Select the checklist item(s) that need fixing and add a comment or voice note. This creates a linked child task and keeps the original submission unchanged.')}
            </p>
            <FixItemsSelector
              items={current.checklistSnapshot}
              selectedIds={fixItemIds}
              onChange={setFixItemIds}
              disabled={busy}
            />
            <textarea
              rows={3}
              value={fixReason}
              onChange={(e) => setFixReason(e.target.value)}
              placeholder={t('approvals.fixPlaceholder', 'Describe what needs to be fixed...')}
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs text-slate-900 focus:outline-none focus:border-amber-400"
            />
            <VoiceRecorderInput value={fixVoice} onChange={setFixVoice} disabled={busy} />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setFixOpen(false);
                  setFixVoice(null);
                  setFixItemIds([]);
                }}
                className="flex-1 py-3 rounded-2xl border border-slate-200 text-xs font-bold text-slate-700"
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  if (current.checklistSnapshot.length > 0 && fixItemIds.length === 0) {
                    onToast(t('fix.selectAtLeastOne', 'Please select at least one checklist item to fix.'));
                    return;
                  }
                  if (!fixReason.trim() && !fixVoice) {
                    onToast(t('approvals.fixRequired', 'Please enter a comment or record a voice message to request a fix.'));
                    return;
                  }
                  handleDecision(current, 'CORRECTION_REQUIRED', fixReason.trim(), fixVoice, fixItemIds);
                }}
                className="flex-1 py-3 rounded-2xl text-xs font-bold text-white disabled:opacity-60 flex items-center justify-center gap-1.5"
                style={{ background: '#D97706' }}
              >
                {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{t('approvals.confirmFix', 'Create Fix Task')}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {lightboxUrl && (
        <div onClick={() => setLightboxUrl(null)} className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-4">
          <img src={lightboxUrl} alt="Fullsize evidence" className="max-w-full max-h-[80vh] rounded-2xl object-contain" />
          <button type="button" className="mt-4 px-5 py-2.5 rounded-full bg-white/15 text-white text-xs font-semibold">
            {t('tapToClose')}
          </button>
        </div>
      )}
    </div>
  );
};
