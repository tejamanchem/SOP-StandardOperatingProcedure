import React, { useEffect, useRef, useState } from 'react';
import { TaskComment } from '../types';
import { api, resolveAssetUrl } from '../api';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { Mic, Square, Send, Trash2, Download, MessageSquare, Loader2, Volume2, AlertCircle } from 'lucide-react';

interface Props {
  taskId: string;
  assignedToName?: string;
  comments: TaskComment[];
  onCommentsUpdated: (comments: TaskComment[]) => void;
  onToast?: (msg: string) => void;
  compact?: boolean;
}

function formatDuration(sec?: number): string {
  if (!sec || !Number.isFinite(sec)) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

function pickAudioMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  for (const c of candidates) {
    if (typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(c)) {
      return c;
    }
  }
  return '';
}

function extFromMime(mime: string): string {
  if (mime.includes('mp4')) return 'm4a';
  if (mime.includes('ogg')) return 'ogg';
  if (mime.includes('wav')) return 'wav';
  return 'webm';
}

export const TaskCommentsPanel: React.FC<Props> = ({
  taskId,
  assignedToName,
  comments,
  onCommentsUpdated,
  onToast,
  compact = false,
}) => {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [text, setText] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [voiceBlob, setVoiceBlob] = useState<Blob | null>(null);
  const [voicePreviewUrl, setVoicePreviewUrl] = useState<string>('');
  const [voiceDuration, setVoiceDuration] = useState<number>(0);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);

  const cleanupStream = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      cleanupStream();
      if (voicePreviewUrl) URL.revokeObjectURL(voicePreviewUrl);
    };
  }, [voicePreviewUrl]);

  const startRecording = async () => {
    setError('');
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError(t('comments.micUnsupported'));
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mimeType = pickAudioMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        const rawMime = recorder.mimeType || mimeType || 'audio/webm';
        const baseMime = rawMime.split(';')[0].trim() || 'audio/webm';
        const normalizedMime =
          baseMime === 'video/webm' ? 'audio/webm' : baseMime === 'video/mp4' ? 'audio/mp4' : baseMime;
        const blob = new Blob(chunksRef.current, { type: normalizedMime });
        if (blob.size === 0) {
          setError(t('comments.emptyRecording', 'Recording was empty. Please speak and try again.'));
          cleanupStream();
          setRecording(false);
          return;
        }
        const dur = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
        if (voicePreviewUrl) URL.revokeObjectURL(voicePreviewUrl);
        setVoiceBlob(blob);
        setVoiceDuration(dur);
        setVoicePreviewUrl(URL.createObjectURL(blob));
        cleanupStream();
        setRecording(false);
      };

      mediaRecorderRef.current = recorder;
      startTimeRef.current = Date.now();
      setRecordSeconds(0);
      try {
        recorder.start(250);
      } catch {
        recorder.start();
      }
      setRecording(true);
      timerRef.current = window.setInterval(() => {
        setRecordSeconds(Math.round((Date.now() - startTimeRef.current) / 1000));
      }, 500);
    } catch {
      setError(t('comments.micDenied'));
      cleanupStream();
      setRecording(false);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const discardVoice = () => {
    if (voicePreviewUrl) URL.revokeObjectURL(voicePreviewUrl);
    setVoiceBlob(null);
    setVoicePreviewUrl('');
    setVoiceDuration(0);
  };

  const handleSend = async () => {
    setError('');
    const trimmed = text.trim();
    if (!trimmed && !voiceBlob) {
      setError(t('comments.emptyError'));
      return;
    }

    setSending(true);
    try {
      let uploadedVoiceUrl = '';
      if (voiceBlob) {
        const ext = extFromMime(voiceBlob.type || 'audio/webm');
        const upRes = await api.uploadVoiceNote(voiceBlob, `voice-${Date.now()}.${ext}`);
        if (!upRes?.success || !upRes.fileUrl) {
          throw new Error('Voice upload failed');
        }
        uploadedVoiceUrl = upRes.fileUrl;
      }

      const res = await api.addTaskComment(taskId, {
        text: trimmed || undefined,
        voiceUrl: uploadedVoiceUrl || undefined,
        voiceDurationSec: uploadedVoiceUrl ? voiceDuration : undefined,
      });

      if (res?.success) {
        onCommentsUpdated(res.comments || [...comments, res.comment]);
        setText('');
        discardVoice();
        onToast?.(t('comments.addedToast'));
      }
    } catch (err: any) {
      setError(err.message || 'Could not post comment.');
    } finally {
      setSending(false);
    }
  };

  const handleDownloadVoice = async (voiceUrl: string) => {
    try {
      const fullUrl = resolveAssetUrl(voiceUrl);
      const downloadUrl = `${fullUrl}${fullUrl.includes('?') ? '&' : '?'}download=1`;
      const filename = voiceUrl.split('/').pop() || `voice-message-${Date.now()}.webm`;
      const res = await fetch(downloadUrl);
      if (!res.ok) throw new Error('Download failed');
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(objUrl), 2000);
    } catch {
      const fallback = resolveAssetUrl(voiceUrl);
      window.open(`${fallback}${fallback.includes('?') ? '&' : '?'}download=1`, '_blank', 'noopener,noreferrer');
    }
  };

  const handleDeleteComment = async (comment: TaskComment) => {
    if (!comment._id) return;
    const confirmed = window.confirm(
      t('comments.deleteConfirm', 'Delete this comment / voice message permanently?')
    );
    if (!confirmed) return;

    setDeletingId(comment._id);
    setError('');
    try {
      const res = await api.deleteTaskComment(taskId, comment._id);
      if (res?.success) {
        onCommentsUpdated(res.comments || comments.filter((c) => c._id !== comment._id));
        onToast?.(t('comments.deletedToast', 'Deleted!'));
      }
    } catch (err: any) {
      setError(err.message || 'Could not delete comment.');
    } finally {
      setDeletingId(null);
    }
  };

  const cleanAssignee = assignedToName?.replace(/\(.*?\)/g, '').trim();

  return (
    <div className={`bg-white border border-slate-200 rounded-2xl shadow-xs space-y-3 ${compact ? 'p-3.5' : 'p-5'}`}>
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
        <h3 className="font-bold text-slate-900 text-xs sm:text-sm flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-indigo-600 shrink-0" />
          <span>{t('comments.title')}</span>
        </h3>
        <span className="text-xs font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
          {comments.length}
        </span>
      </div>

      {cleanAssignee && (
        <div className="text-xs text-slate-500 bg-indigo-50/70 border border-indigo-100 rounded-xl px-3 py-1.5">
          {t('comments.assignedContext')}{' '}
          <strong className="text-indigo-900">{cleanAssignee}</strong>
        </div>
      )}

      {/* Existing comments list */}
      <div className="space-y-2.5 max-h-72 overflow-y-auto pr-0.5">
        {comments.length === 0 ? (
          <div className="text-xs text-slate-400 text-center py-4 bg-slate-50 rounded-xl border border-dashed border-slate-200 px-3">
            {t('comments.empty')}
          </div>
        ) : (
          comments.map((c, idx) => {
            const currentUserId = user?.id || (user as any)?._id;
            const canDelete =
              Boolean(c._id) &&
              (user?.role === 'SUPER_ADMIN' ||
                (currentUserId && String(c.authorUserId) === String(currentUserId)));
            const isDeleting = deletingId === c._id;

            return (
            <div
              key={c._id || idx}
              className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-6 h-6 rounded-full bg-slate-900 text-[#F5C451] font-bold flex items-center justify-center text-[10px] shrink-0">
                    {(c.authorName || 'U').charAt(0)}
                  </span>
                  <div className="min-w-0">
                    <span className="font-bold text-slate-900 truncate block">
                      {c.authorName?.replace(/\(.*?\)/g, '').trim()}
                    </span>
                    <span className="text-[10px] font-medium text-indigo-700">
                      {t(`role.${c.authorRole}`, c.authorRole)}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[10px] text-slate-400 font-mono">
                    {c.createdAt
                      ? new Date(c.createdAt).toLocaleString([], {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : ''}
                  </span>
                  {canDelete && (
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() => handleDeleteComment(c)}
                      title={t('comments.deleteVoice', 'Delete')}
                      aria-label={t('comments.deleteVoice', 'Delete')}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors disabled:opacity-50"
                    >
                      {isDeleting ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-rose-600" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>
              </div>

              {c.text && (
                <p className="text-slate-800 leading-relaxed whitespace-pre-wrap">{c.text}</p>
              )}

              {c.voiceUrl && (
                <div className="p-2 rounded-xl bg-white border border-indigo-200 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-indigo-700 px-1">
                    <span className="flex items-center gap-1 min-w-0 truncate">
                      <Volume2 className="w-3.5 h-3.5 shrink-0" />
                      {t('comments.voiceMessage')}
                      {c.voiceDurationSec !== undefined && (
                        <span className="font-mono text-slate-500 ml-1">
                          ({formatDuration(c.voiceDurationSec)})
                        </span>
                      )}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDownloadVoice(c.voiceUrl!)}
                        title={t('comments.downloadVoice', 'Download')}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[10px] font-bold transition-colors"
                      >
                        <Download className="w-3 h-3" />
                        <span>{t('comments.downloadVoice', 'Download')}</span>
                      </button>
                      {canDelete && (
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => handleDeleteComment(c)}
                          title={t('comments.deleteVoice', 'Delete')}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[10px] font-bold transition-colors disabled:opacity-50"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>{t('comments.deleteVoice', 'Delete')}</span>
                        </button>
                      )}
                    </div>
                  </div>
                  <audio
                    controls
                    preload="metadata"
                    src={resolveAssetUrl(c.voiceUrl)}
                    className="w-full h-9"
                  />
                </div>
              )}
            </div>
            );
          })
        )}
      </div>

      {error && (
        <div className="flex items-start gap-1.5 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Recorded Voice Preview */}
      {voicePreviewUrl && !recording && (
        <div className="p-2.5 rounded-2xl bg-indigo-50 border border-indigo-200 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-indigo-900">
            <span className="flex items-center gap-1.5">
              <Volume2 className="w-4 h-4 text-indigo-600" />
              {t('comments.voiceReady')} ({formatDuration(voiceDuration)})
            </span>
            <button
              type="button"
              onClick={discardVoice}
              className="text-rose-600 flex items-center gap-1 text-xs font-bold"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {t('comments.discardVoice')}
            </button>
          </div>
          <audio controls src={voicePreviewUrl} className="w-full h-9" />
        </div>
      )}

      {/* Recording Live Banner */}
      {recording && (
        <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-rose-700">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-pulse" />
            <span>
              {t('comments.recording')}... {formatDuration(recordSeconds)}
            </span>
          </div>
          <button
            type="button"
            onClick={stopRecording}
            className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold flex items-center gap-1 active:scale-95"
          >
            <Square className="w-3 h-3 fill-white" />
            {t('comments.stopRecording')}
          </button>
        </div>
      )}

      {/* Composer */}
      <div className="flex items-end gap-2">
        <textarea
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t('comments.placeholder')}
          className="flex-1 bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-indigo-500 resize-none"
        />

        {!recording && (
          <button
            type="button"
            disabled={sending}
            onClick={startRecording}
            title={t('comments.recordVoice')}
            aria-label={t('comments.recordVoice')}
            className="w-10 h-10 rounded-2xl border border-indigo-200 bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0 active:scale-95 disabled:opacity-50"
          >
            <Mic className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          disabled={sending || recording || (!text.trim() && !voiceBlob)}
          onClick={handleSend}
          title={t('comments.send')}
          aria-label={t('comments.send')}
          className="h-10 px-3.5 rounded-2xl text-white text-xs font-bold flex items-center gap-1.5 shrink-0 active:scale-95 disabled:opacity-50"
          style={{ background: '#4F46E5' }}
        >
          {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          <span className="hidden sm:inline">{t('comments.send')}</span>
        </button>
      </div>
    </div>
  );
};
