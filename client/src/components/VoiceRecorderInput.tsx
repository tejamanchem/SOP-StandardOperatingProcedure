import React, { useEffect, useRef, useState } from 'react';
import { Mic, Square, Trash2, Volume2, AlertCircle } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export interface RecordedVoice {
  blob: Blob;
  durationSec: number;
  filename: string;
}

interface Props {
  value: RecordedVoice | null;
  onChange: (voice: RecordedVoice | null) => void;
  disabled?: boolean;
  label?: string;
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

export const VoiceRecorderInput: React.FC<Props> = ({ value, onChange, disabled = false, label }) => {
  const { t } = useLanguage();
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [previewUrl, setPreviewUrl] = useState('');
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
    if (!value) {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        setPreviewUrl('');
      }
      return;
    }
    const url = URL.createObjectURL(value.blob);
    setPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [value]);

  useEffect(() => {
    return () => {
      cleanupStream();
    };
  }, []);

  const startRecording = async () => {
    setError('');
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setError(t('comments.micUnsupported', 'Voice recording is not supported on this device/browser.'));
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mimeType = pickAudioMimeType();
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);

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
        const durationSec = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
        const ext = extFromMime(normalizedMime);
        onChange({ blob, durationSec, filename: `fix-voice-${Date.now()}.${ext}` });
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
      setError(t('comments.micDenied', 'Microphone access was denied. Please allow mic permission.'));
      cleanupStream();
      setRecording(false);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  return (
    <div className="space-y-2">
      {label && <div className="text-xs font-semibold text-slate-700">{label}</div>}

      {error && (
        <div className="flex items-start gap-1.5 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {recording ? (
        <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-rose-700">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-pulse" />
            <span>
              {t('comments.recording', 'Recording')}... {formatDuration(recordSeconds)}
            </span>
          </div>
          <button
            type="button"
            onClick={stopRecording}
            className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold flex items-center gap-1 active:scale-95"
          >
            <Square className="w-3 h-3 fill-white" />
            {t('comments.stopRecording', 'Stop')}
          </button>
        </div>
      ) : previewUrl && value ? (
        <div className="p-2.5 rounded-2xl bg-amber-50 border border-amber-200 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-amber-900">
            <span className="flex items-center gap-1.5">
              <Volume2 className="w-4 h-4 text-amber-600" />
              {t('comments.voiceReady', 'Voice note ready')} ({formatDuration(value.durationSec)})
            </span>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onChange(null)}
              className="text-rose-600 flex items-center gap-1 text-xs font-bold disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {t('comments.discardVoice', 'Remove')}
            </button>
          </div>
          <audio controls src={previewUrl} className="w-full h-9" />
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={startRecording}
          className="w-full py-2.5 px-3 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
        >
          <Mic className="w-4 h-4" />
          <span>{t('comments.recordVoice', 'Record Voice Note')}</span>
        </button>
      )}
    </div>
  );
};
