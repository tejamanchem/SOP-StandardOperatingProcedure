import React, { useCallback, useEffect, useRef, useState } from 'react';
import { api, resolveAssetUrl } from '../api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  notifyIncomingCall,
  cancelCallNotification,
  notifyIncomingMessage,
} from '../mobile/nativeNotifications';
import {
  MessageCircle,
  X,
  ArrowLeft,
  Send,
  Mic,
  Square,
  Phone,
  PhoneOff,
  PhoneIncoming,
  PhoneCall,
  MicOff,
  Trash2,
  Download,
  Search,
  Check,
  CheckCheck,
  Loader2,
  Volume2,
} from 'lucide-react';

interface Props {
  mobile?: boolean;
}

interface Contact {
  _id: string;
  fullName: string;
  email: string;
  phone?: string;
  role: string;
  employeeId: string;
  avatarUrl?: string;
  department?: { name: string };
  store?: { name: string };
  isClockedIn?: boolean;
  unreadCount: number;
  lastMessage?: {
    text?: string;
    voiceUrl?: string;
    senderId: string;
    createdAt: string;
    isRead: boolean;
  };
}

interface ChatMsg {
  _id: string;
  senderId: string;
  recipientId: string;
  text?: string;
  voiceUrl?: string;
  voiceDurationSec?: number;
  isRead: boolean;
  createdAt: string;
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

function fmtDur(sec?: number): string {
  if (!sec || !Number.isFinite(sec)) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

function getInitials(name?: string): string {
  if (!name) return 'A';
  const parts = name.replace(/\(.*?\)/g, '').trim().split(/\s+/);
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || 'A';
}

function pickAudioMime(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  for (const c of ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/ogg']) {
    if (typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(c)) return c;
  }
  return '';
}

export const MessagesWidget: React.FC<Props> = ({ mobile = false }) => {
  const { user } = useAuth();
  const { t, tr } = useLanguage();
  const myId = user?.id || (user as any)?._id || '';

  // Drawer & chat state
  const [open, setOpen] = useState(false);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [unreadTotal, setUnreadTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [activePeer, setActivePeer] = useState<Contact | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [loadingThread, setLoadingThread] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState('');

  // Voice note recording inside chat
  const [recording, setRecording] = useState(false);
  const [recSec, setRecSec] = useState(0);
  const [voiceBlob, setVoiceBlob] = useState<Blob | null>(null);
  const [voicePreview, setVoicePreview] = useState('');
  const [voiceDur, setVoiceDur] = useState(0);
  const mrRef = useRef<MediaRecorder | null>(null);
  const mrStreamRef = useRef<MediaStream | null>(null);
  const mrChunksRef = useRef<Blob[]>([]);
  const mrTimerRef = useRef<number | null>(null);
  const mrStartRef = useRef(0);
  const endOfChatRef = useRef<HTMLDivElement>(null);

  // Free WebRTC voice call state
  const [callState, setCallState] = useState<'IDLE' | 'OUTGOING' | 'INCOMING' | 'CONNECTING' | 'CONNECTED'>('IDLE');
  const [callPeer, setCallPeer] = useState<{ _id: string; fullName: string; role?: string; avatarUrl?: string } | null>(null);
  const [callId, setCallId] = useState<string | null>(null);
  const [callMuted, setCallMuted] = useState(false);
  const [callElapsed, setCallElapsed] = useState(0);
  const [callNotice, setCallNotice] = useState('');
  const [incomingOffer, setIncomingOffer] = useState<RTCSessionDescriptionInit | null>(null);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const callTimerRef = useRef<number | null>(null);
  const callPollRef = useRef<number | null>(null);
  const seenRemoteCandRef = useRef<Set<string>>(new Set());
  const ringCtxRef = useRef<AudioContext | null>(null);
  const ringIntervalRef = useRef<number | null>(null);
  const prevUnreadRef = useRef<number | null>(null);
  const activeCallIdRef = useRef<string | null>(null);

  const stopRingtone = useCallback(() => {
    if (ringIntervalRef.current) {
      window.clearInterval(ringIntervalRef.current);
      ringIntervalRef.current = null;
    }
    if (ringCtxRef.current) {
      ringCtxRef.current.close().catch(() => {});
      ringCtxRef.current = null;
    }
  }, []);

  const startRingtone = useCallback(() => {
    stopRingtone();
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      ringCtxRef.current = ctx;
      const beep = () => {
        if (ctx.state === 'closed') return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 480;
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.65);
      };
      beep();
      ringIntervalRef.current = window.setInterval(beep, 1800);
    } catch {
      // Autoplay policies may block ringtone silently until user interaction
    }
  }, [stopRingtone]);

  const cleanupCall = useCallback((notice?: string) => {
    stopRingtone();
    if (activeCallIdRef.current) {
      cancelCallNotification(activeCallIdRef.current).catch(() => {});
      activeCallIdRef.current = null;
    }
    if (callPollRef.current) {
      window.clearInterval(callPollRef.current);
      callPollRef.current = null;
    }
    if (callTimerRef.current) {
      window.clearInterval(callTimerRef.current);
      callTimerRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((tr) => tr.stop());
      localStreamRef.current = null;
    }
    if (pcRef.current) {
      pcRef.current.onicecandidate = null;
      pcRef.current.ontrack = null;
      pcRef.current.onconnectionstatechange = null;
      pcRef.current.close();
      pcRef.current = null;
    }
    if (remoteAudioRef.current) {
      remoteAudioRef.current.srcObject = null;
    }
    seenRemoteCandRef.current = new Set();
    setCallState('IDLE');
    setCallId(null);
    setIncomingOffer(null);
    setCallMuted(false);
    setCallElapsed(0);
    if (notice) {
      setCallNotice(notice);
      window.setTimeout(() => setCallNotice(''), 3000);
    }
  }, [stopRingtone]);

  // --- Polling: unread badge & incoming calls ---
  const fetchUnread = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api.getUnreadMessageCount();
      if (res?.success) {
        const nextCount = res.count || 0;
        if (prevUnreadRef.current !== null && nextCount > prevUnreadRef.current && !open) {
          // Fetch latest contact preview so notification shows sender name + snippet
          try {
            const cRes = await api.getMessageContacts();
            const top = cRes?.contacts?.find((c: Contact) => c.unreadCount > 0);
            if (top) {
              const preview = top.lastMessage?.text || (top.lastMessage?.voiceUrl ? '🎤 Voice message' : 'New message');
              notifyIncomingMessage(
                `${top._id}_${Date.now()}`,
                top.fullName,
                preview
              ).catch(() => {});
            }
          } catch {}
        }
        prevUnreadRef.current = nextCount;
        setUnreadTotal(nextCount);
      }
    } catch {}
  }, [user, open]);

  const fetchContacts = useCallback(async () => {
    if (!user) return;
    setLoadingContacts((prev) => (contacts.length === 0 ? true : prev));
    try {
      const res = await api.getMessageContacts();
      if (res?.success) {
        setContacts(res.contacts || []);
        setUnreadTotal(res.totalUnread || 0);
      }
    } catch {}
    setLoadingContacts(false);
  }, [user, contacts.length]);

  const fetchThread = useCallback(async (peerId: string, showSpinner = false) => {
    if (showSpinner) setLoadingThread(true);
    try {
      const res = await api.getMessageThread(peerId);
      if (res?.success) {
        setMessages(res.messages || []);
      }
    } catch {}
    if (showSpinner) setLoadingThread(false);
  }, []);

  useEffect(() => {
    if (!user) return;
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
    fetchUnread();
    const id = window.setInterval(fetchUnread, 10000);
    return () => window.clearInterval(id);
  }, [user, fetchUnread]);

  useEffect(() => {
    if (!user || callState !== 'IDLE') return;
    const pollIncoming = async () => {
      try {
        const res = await api.getIncomingCall();
        if (res?.success && res.call && callState === 'IDLE') {
          activeCallIdRef.current = res.call._id;
          setCallId(res.call._id);
          setCallPeer(res.call.callerId);
          setIncomingOffer(res.call.offer);
          setCallState('INCOMING');
          startRingtone();
          notifyIncomingCall(
            res.call._id,
            res.call.callerId?.fullName || 'AVANI Team Member'
          ).catch(() => {});
        }
      } catch {}
    };
    const id = window.setInterval(pollIncoming, 3000);
    return () => window.clearInterval(id);
  }, [user, callState, startRingtone]);

  useEffect(() => {
    if (!open) return;
    fetchContacts();
    const id = window.setInterval(fetchContacts, 8000);
    return () => window.clearInterval(id);
  }, [open, fetchContacts]);

  useEffect(() => {
    if (!open || !activePeer) return;
    fetchThread(activePeer._id, true);
    const id = window.setInterval(() => fetchThread(activePeer._id, false), 3000);
    return () => window.clearInterval(id);
  }, [open, activePeer, fetchThread]);

  useEffect(() => {
    endOfChatRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activePeer?._id]);

  // --- Cleanup on unmount ---
  useEffect(() => {
    return () => {
      cleanupCall();
      if (mrTimerRef.current) window.clearInterval(mrTimerRef.current);
      if (mrStreamRef.current) mrStreamRef.current.getTracks().forEach((tr) => tr.stop());
    };
  }, [cleanupCall]);

  // --- Chat voice recording ---
  const stopRecStream = () => {
    if (mrTimerRef.current) {
      window.clearInterval(mrTimerRef.current);
      mrTimerRef.current = null;
    }
    if (mrStreamRef.current) {
      mrStreamRef.current.getTracks().forEach((tr) => tr.stop());
      mrStreamRef.current = null;
    }
  };

  const startVoiceRec = async () => {
    setChatError('');
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setChatError(t('comments.micUnsupported'));
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mrStreamRef.current = stream;
      const mime = pickAudioMime();
      const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      mrChunksRef.current = [];
      rec.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) mrChunksRef.current.push(ev.data);
      };
      rec.onstop = () => {
        const base = (rec.mimeType || mime || 'audio/webm').split(';')[0].trim();
        const norm = base === 'video/webm' ? 'audio/webm' : base === 'video/mp4' ? 'audio/mp4' : base;
        const blob = new Blob(mrChunksRef.current, { type: norm });
        if (blob.size > 0) {
          if (voicePreview) URL.revokeObjectURL(voicePreview);
          setVoiceBlob(blob);
          setVoiceDur(Math.max(1, Math.round((Date.now() - mrStartRef.current) / 1000)));
          setVoicePreview(URL.createObjectURL(blob));
        }
        stopRecStream();
        setRecording(false);
      };
      mrRef.current = rec;
      mrStartRef.current = Date.now();
      setRecSec(0);
      try { rec.start(250); } catch { rec.start(); }
      setRecording(true);
      mrTimerRef.current = window.setInterval(
        () => setRecSec(Math.round((Date.now() - mrStartRef.current) / 1000)),
        500
      );
    } catch {
      setChatError(t('comments.micDenied'));
      stopRecStream();
      setRecording(false);
    }
  };

  const stopVoiceRec = () => {
    if (mrRef.current && mrRef.current.state !== 'inactive') mrRef.current.stop();
  };

  const discardVoice = () => {
    if (voicePreview) URL.revokeObjectURL(voicePreview);
    setVoiceBlob(null);
    setVoicePreview('');
    setVoiceDur(0);
  };

  const handleSendMsg = async () => {
    if (!activePeer) return;
    const text = draft.trim();
    if (!text && !voiceBlob) return;
    setSending(true);
    setChatError('');
    try {
      let voiceUrl = '';
      if (voiceBlob) {
        const ext = (voiceBlob.type || '').includes('mp4') ? 'm4a' : (voiceBlob.type || '').includes('ogg') ? 'ogg' : 'webm';
        const up = await api.uploadVoiceNote(voiceBlob, `dm-voice-${Date.now()}.${ext}`);
        voiceUrl = up.fileUrl;
      }
      const res = await api.sendDirectMessage(activePeer._id, {
        text: text || undefined,
        voiceUrl: voiceUrl || undefined,
        voiceDurationSec: voiceUrl ? voiceDur : undefined,
      });
      if (res?.success && res.message) {
        setMessages((prev) => [...prev, res.message]);
        setDraft('');
        discardVoice();
        fetchContacts();
      }
    } catch (err: any) {
      setChatError(err.message || 'Could not send message');
    } finally {
      setSending(false);
    }
  };

  const handleDeleteMsg = async (msgId: string) => {
    if (!window.confirm(t('comments.deleteConfirm', 'Delete this message?'))) return;
    try {
      await api.deleteDirectMessage(msgId);
      setMessages((prev) => prev.filter((m) => m._id !== msgId));
    } catch (err: any) {
      setChatError(err.message || 'Could not delete message');
    }
  };

  const handleDownloadVoice = async (voiceUrl: string) => {
    try {
      const fullUrl = resolveAssetUrl(voiceUrl);
      const res = await fetch(`${fullUrl}${fullUrl.includes('?') ? '&' : '?'}download=1`);
      if (!res.ok) throw new Error('Download failed');
      const blob = await res.blob();
      const obj = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = obj;
      a.download = voiceUrl.split('/').pop() || 'voice-message.webm';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(obj), 2000);
    } catch {
      window.open(resolveAssetUrl(voiceUrl) + '?download=1', '_blank', 'noopener,noreferrer');
    }
  };

  // --- Free WebRTC Calling ---
  const createPeerConnection = (activeCallId: string) => {
    const pc = new RTCPeerConnection(RTC_CONFIG);
    pcRef.current = pc;

    pc.ontrack = (ev) => {
      if (remoteAudioRef.current && ev.streams[0]) {
        remoteAudioRef.current.srcObject = ev.streams[0];
        remoteAudioRef.current.play().catch(() => {});
      }
    };

    pc.onicecandidate = (ev) => {
      if (ev.candidate) {
        api.sendIceCandidate(activeCallId, ev.candidate.toJSON()).catch(() => {});
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') {
        stopRingtone();
        setCallState('CONNECTED');
        if (!callTimerRef.current) {
          callTimerRef.current = window.setInterval(() => setCallElapsed((s) => s + 1), 1000);
        }
      } else if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
        cleanupCall(t('msg.callEnded'));
      }
    };

    return pc;
  };

  const startCallPolling = (activeCallId: string, role: 'caller' | 'callee') => {
    if (callPollRef.current) window.clearInterval(callPollRef.current);
    callPollRef.current = window.setInterval(async () => {
      try {
        const res = await api.getCallStatus(activeCallId);
        if (!res?.success || !res.call) return;
        const c = res.call;
        const pc = pcRef.current;

        if (c.status === 'DECLINED') {
          cleanupCall(t('msg.callDeclined'));
          return;
        }
        if (c.status === 'ENDED' || c.status === 'MISSED') {
          cleanupCall(t('msg.callEnded'));
          return;
        }

        if (role === 'caller' && c.status === 'ACCEPTED' && c.answer && pc && !pc.currentRemoteDescription) {
          stopRingtone();
          setCallState('CONNECTING');
          await pc.setRemoteDescription(new RTCSessionDescription(c.answer));
        }

        const remoteCands = role === 'caller' ? c.calleeCandidates || [] : c.callerCandidates || [];
        if (pc && pc.remoteDescription) {
          for (const cand of remoteCands) {
            const key = JSON.stringify(cand);
            if (!seenRemoteCandRef.current.has(key)) {
              seenRemoteCandRef.current.add(key);
              await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
            }
          }
        }
      } catch {}
    }, 1200);
  };

  const initiateCall = async (peer: Contact) => {
    setChatError('');
    if (!navigator.mediaDevices?.getUserMedia || typeof RTCPeerConnection === 'undefined') {
      setChatError('Voice calling is not supported on this device/browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      localStreamRef.current = stream;
      setCallPeer({ _id: peer._id, fullName: peer.fullName, role: peer.role, avatarUrl: peer.avatarUrl });
      setCallState('OUTGOING');
      startRingtone();

      const tempPc = new RTCPeerConnection(RTC_CONFIG);
      stream.getTracks().forEach((tr) => tempPc.addTrack(tr, stream));
      const offer = await tempPc.createOffer();
      await tempPc.setLocalDescription(offer);

      const res = await api.startVoiceCall(peer._id, offer);
      const newCallId = res.call._id;
      setCallId(newCallId);

      // Attach listeners & reuse connection
      pcRef.current = tempPc;
      tempPc.ontrack = (ev) => {
        if (remoteAudioRef.current && ev.streams[0]) {
          remoteAudioRef.current.srcObject = ev.streams[0];
          remoteAudioRef.current.play().catch(() => {});
        }
      };
      tempPc.onicecandidate = (ev) => {
        if (ev.candidate) {
          api.sendIceCandidate(newCallId, ev.candidate.toJSON()).catch(() => {});
        }
      };
      tempPc.onconnectionstatechange = () => {
        if (tempPc.connectionState === 'connected') {
          stopRingtone();
          setCallState('CONNECTED');
          if (!callTimerRef.current) {
            callTimerRef.current = window.setInterval(() => setCallElapsed((s) => s + 1), 1000);
          }
        } else if (tempPc.connectionState === 'failed') {
          cleanupCall(t('msg.callEnded'));
        }
      };

      startCallPolling(newCallId, 'caller');
    } catch (err: any) {
      cleanupCall();
      setChatError(err.message || t('comments.micDenied'));
    }
  };

  const handleAnswerIncoming = async () => {
    if (!callId || !incomingOffer) return;
    stopRingtone();
    setCallState('CONNECTING');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      localStreamRef.current = stream;
      const pc = createPeerConnection(callId);
      stream.getTracks().forEach((tr) => pc.addTrack(tr, stream));
      await pc.setRemoteDescription(new RTCSessionDescription(incomingOffer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      await api.answerVoiceCall(callId, answer);
      startCallPolling(callId, 'callee');
    } catch (err: any) {
      await api.endVoiceCall(callId, 'DECLINED').catch(() => {});
      cleanupCall(err.message || t('comments.micDenied'));
    }
  };

  const handleHangup = async (reason: 'ENDED' | 'DECLINED' = 'ENDED') => {
    const idToEnd = callId;
    cleanupCall(reason === 'DECLINED' ? t('msg.callDeclined') : t('msg.callEnded'));
    if (idToEnd) {
      await api.endVoiceCall(idToEnd, reason).catch(() => {});
    }
  };

  const toggleMute = () => {
    const next = !callMuted;
    setCallMuted(next);
    localStreamRef.current?.getAudioTracks().forEach((tr) => {
      tr.enabled = !next;
    });
  };

  if (!user) return null;

  const filteredContacts = contacts.filter((c) => {
    const q = search.toLowerCase();
    return (
      c.fullName.toLowerCase().includes(q) ||
      c.role.toLowerCase().includes(q) ||
      (c.department?.name || '').toLowerCase().includes(q)
    );
  });

  return (
    <>
      {/* Hidden remote audio element for WebRTC voice call */}
      <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />

      {/* Brief call toast notice */}
      {callNotice && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-[100] px-4 py-2 rounded-full bg-slate-900 text-white text-xs font-semibold shadow-xl">
          {callNotice}
        </div>
      )}

      {/* Floating Messages Bubble — LEFT on mobile (opposite Dispatch on right), bottom-right on desktop */}
      {!(mobile && open) && (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-label={t('msg.title')}
          title={t('msg.title')}
          className={`fixed z-30 text-white shadow-xl flex items-center justify-center active:scale-95 transition-transform border-2 border-white ${
            mobile
              ? 'left-4 bottom-24 h-12 px-4 rounded-2xl gap-2 text-xs font-bold'
              : 'right-6 bottom-6 w-14 h-14 rounded-full'
          }`}
          style={{
            background: 'linear-gradient(135deg, #0D9488 0%, #0F766E 100%)',
            boxShadow: '0 10px 25px -5px rgba(13,148,136,0.5)',
          }}
        >
          {open ? (
            <X className="w-6 h-6" />
          ) : (
            <>
              <MessageCircle className={mobile ? 'w-4 h-4' : 'w-6 h-6'} strokeWidth={2.2} />
              {mobile && <span>Chat</span>}
            </>
          )}
          {!open && unreadTotal > 0 && (
            <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1.5 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center shadow border border-white">
              {unreadTotal > 99 ? '99+' : unreadTotal}
            </span>
          )}
        </button>
      )}

      {/* Messages Screen (full-screen native sheet on mobile, crisp floating card on desktop) */}
      {open && (
        <>
          {!mobile && (
            <div
              className="fixed inset-0 z-40 bg-transparent"
              onClick={() => setOpen(false)}
            />
          )}
          <div
            className={`fixed flex flex-col overflow-hidden bg-white ${
              mobile
                ? 'inset-0 z-[70] h-[100dvh] w-screen'
                : 'bottom-24 right-6 z-50 w-[390px] h-[540px] max-h-[calc(100vh-120px)] rounded-2xl border border-slate-200/90 shadow-[0_24px_60px_-15px_rgba(15,23,42,0.35)]'
            }`}
          >
            {/* Header */}
            <div
              className={`px-4 py-3.5 text-white flex items-center justify-between gap-2 shrink-0 shadow-sm ${
                mobile ? 'mobile-safe-top' : ''
              }`}
              style={{ background: 'linear-gradient(135deg, #172554 0%, #1E3A8A 100%)' }}
            >
            {activePeer ? (
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => {
                    setActivePeer(null);
                    setMessages([]);
                    setChatError('');
                    fetchContacts();
                  }}
                  className="p-1 rounded-lg hover:bg-white/10 shrink-0"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="w-8 h-8 rounded-full bg-[#0F172A] text-[#F5C451] border border-[#F5C451]/60 font-bold text-xs flex items-center justify-center shrink-0 overflow-hidden">
                  {activePeer.avatarUrl ? (
                    <img src={resolveAssetUrl(activePeer.avatarUrl)} alt="" className="w-full h-full object-cover" />
                  ) : (
                    getInitials(activePeer.fullName)
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold truncate leading-tight">{activePeer.fullName}</div>
                  <div className="text-[11px] text-blue-200 truncate">{t(`role.${activePeer.role}`, activePeer.role)}</div>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 min-w-0">
                <MessageCircle className="w-5 h-5 text-[#F5C451] shrink-0" />
                <span className="font-bold text-sm truncate">{t('msg.title')}</span>
              </div>
            )}

            <div className="flex items-center gap-1 shrink-0">
              {activePeer && (
                <>
                  <button
                    type="button"
                    onClick={() => initiateCall(activePeer)}
                    title={t('msg.call')}
                    className="p-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white active:scale-95 transition-colors"
                  >
                    <Phone className="w-4 h-4" />
                  </button>
                  {activePeer.phone && (
                    <a
                      href={`tel:${activePeer.phone}`}
                      title={t('msg.dialPhone')}
                      className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white"
                    >
                      <PhoneCall className="w-4 h-4" />
                    </a>
                  )}
                </>
              )}
              <button type="button" onClick={() => setOpen(false)} className="p-1.5 rounded-lg hover:bg-white/10">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Body */}
          {!activePeer ? (
            <div className="flex-1 flex flex-col min-h-0">
              <div className="p-3 border-b border-slate-100 shrink-0">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={t('msg.searchStaff')}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className={`flex-1 overflow-y-auto divide-y divide-slate-100 ${mobile ? 'mobile-safe-bottom' : ''}`}>
                {loadingContacts ? (
                  <div className="py-12 flex items-center justify-center text-xs text-slate-400 gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" /> {t('loading')}
                  </div>
                ) : filteredContacts.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-400">{t('msg.noEmployees')}</div>
                ) : (
                  filteredContacts.map((c) => (
                    <div
                      key={c._id}
                      onClick={() => setActivePeer(c)}
                      className="px-3.5 py-3 flex items-center gap-3 hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      <div className="relative shrink-0">
                        <div className="w-10 h-10 rounded-full bg-slate-900 text-[#F5C451] font-bold text-xs flex items-center justify-center overflow-hidden">
                          {c.avatarUrl ? (
                            <img src={resolveAssetUrl(c.avatarUrl)} alt="" className="w-full h-full object-cover" />
                          ) : (
                            getInitials(c.fullName)
                          )}
                        </div>
                        {c.isClockedIn && (
                          <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900 truncate">{c.fullName}</span>
                          {c.unreadCount > 0 && (
                            <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-indigo-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                              {c.unreadCount}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate mt-0.5">
                          {c.lastMessage
                            ? c.lastMessage.voiceUrl && !c.lastMessage.text
                              ? `🎤 ${t('comments.voiceMessage')}`
                              : c.lastMessage.text
                            : `${t(`role.${c.role}`, c.role)}${c.department?.name ? ` · ${tr(c.department.name)}` : ''}`}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          initiateCall(c);
                        }}
                        title={t('msg.call')}
                        className="p-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 shrink-0"
                      >
                        <Phone className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col min-h-0">
              {/* Chat Messages */}
              <div
                className="flex-1 overflow-y-auto p-3.5 space-y-2.5"
                style={{
                  backgroundColor: '#EEF2F6',
                  backgroundImage: 'radial-gradient(rgba(15, 23, 42, 0.045) 1px, transparent 0)',
                  backgroundSize: '18px 18px',
                }}
              >
                {loadingThread ? (
                  <div className="py-12 flex items-center justify-center text-xs text-slate-400 gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" /> {t('loading')}
                  </div>
                ) : messages.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-500">{t('msg.noMessages')}</div>
                ) : (
                  messages.map((m) => {
                    const mine = String(m.senderId) === String(myId);
                    const canDel = mine || user.role === 'SUPER_ADMIN';
                    return (
                      <div key={m._id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-xs shadow-sm space-y-1.5 ${
                            mine
                              ? 'bg-gradient-to-br from-indigo-600 to-indigo-700 text-white rounded-br-md'
                              : 'bg-white border border-slate-200/80 text-slate-900 rounded-bl-md'
                          }`}
                        >
                          {m.text && <p className="whitespace-pre-wrap leading-relaxed">{m.text}</p>}

                          {m.voiceUrl && (
                            <div className={`p-1.5 rounded-xl space-y-1 ${mine ? 'bg-indigo-700/60' : 'bg-slate-50 border border-slate-200'}`}>
                              <div className="flex items-center justify-between gap-2 text-[10px]">
                                <span className="flex items-center gap-1 font-semibold">
                                  <Volume2 className="w-3 h-3" /> {fmtDur(m.voiceDurationSec)}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleDownloadVoice(m.voiceUrl!)}
                                  className="underline font-semibold inline-flex items-center gap-0.5"
                                >
                                  <Download className="w-3 h-3" /> {t('comments.downloadVoice')}
                                </button>
                              </div>
                              <audio controls preload="metadata" src={resolveAssetUrl(m.voiceUrl)} className="w-48 max-w-full h-8" />
                            </div>
                          )}

                          <div className={`flex items-center justify-end gap-1.5 text-[10px] ${mine ? 'text-indigo-200' : 'text-slate-400'}`}>
                            <span>
                              {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            {mine && (m.isRead ? <CheckCheck className="w-3 h-3 text-sky-300" /> : <Check className="w-3 h-3" />)}
                            {canDel && (
                              <button
                                type="button"
                                onClick={() => handleDeleteMsg(m._id)}
                                title={t('delete')}
                                className={`ml-0.5 opacity-75 hover:opacity-100 ${mine ? 'text-rose-200' : 'text-rose-500'}`}
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={endOfChatRef} />
              </div>

              {chatError && (
                <div className="px-3 py-1.5 bg-rose-50 border-t border-rose-200 text-rose-700 text-[11px] shrink-0">
                  {chatError}
                </div>
              )}

              {voicePreview && !recording && (
                <div className="px-3 py-2 bg-indigo-50 border-t border-indigo-200 flex items-center gap-2 shrink-0">
                  <audio controls src={voicePreview} className="flex-1 h-8" />
                  <button type="button" onClick={discardVoice} className="p-1.5 text-rose-600">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}

              {recording && (
                <div className="px-3 py-2 bg-rose-50 border-t border-rose-200 flex items-center justify-between text-xs font-bold text-rose-700 shrink-0">
                  <span className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-rose-600 animate-pulse" />
                    {t('comments.recording')}... {fmtDur(recSec)}
                  </span>
                  <button
                    type="button"
                    onClick={stopVoiceRec}
                    className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] flex items-center gap-1"
                  >
                    <Square className="w-3 h-3 fill-white" /> {t('comments.stopRecording')}
                  </button>
                </div>
              )}

              {/* Composer */}
              <div
                className={`px-3 py-2.5 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0 ${
                  mobile ? 'mobile-safe-bottom' : ''
                }`}
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMsg();
                    }
                  }}
                  placeholder={t('msg.placeholder')}
                  className="flex-1 bg-slate-100 border border-slate-200/80 rounded-full px-4 py-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
                />
                {!recording && (
                  <button
                    type="button"
                    onClick={startVoiceRec}
                    title={t('comments.recordVoice')}
                    className="w-10 h-10 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center justify-center shrink-0 active:scale-95"
                  >
                    <Mic className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  disabled={sending || recording || (!draft.trim() && !voiceBlob)}
                  onClick={handleSendMsg}
                  className="w-10 h-10 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center shrink-0 shadow-sm active:scale-95 disabled:opacity-50"
                >
                  {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}
          </div>
        </>
      )}

      {/* Global Incoming / Active Free WebRTC Voice Call Overlay */}
      {callState !== 'IDLE' && callPeer && (
        <div className="fixed inset-0 z-[90] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xs rounded-3xl p-6 text-white text-center shadow-2xl space-y-5" style={{ background: 'linear-gradient(160deg, #172554, #0F172A)' }}>
            <div className="flex flex-col items-center gap-3">
              <div className={`w-20 h-20 rounded-full bg-[#0F172A] border-4 border-[#F5C451] text-[#F5C451] text-2xl font-bold flex items-center justify-center overflow-hidden ${callState === 'INCOMING' || callState === 'OUTGOING' ? 'animate-pulse' : ''}`}>
                {callPeer.avatarUrl ? (
                  <img src={resolveAssetUrl(callPeer.avatarUrl)} alt="" className="w-full h-full object-cover" />
                ) : (
                  getInitials(callPeer.fullName)
                )}
              </div>
              <div>
                <h3 className="text-lg font-bold">{callPeer.fullName}</h3>
                {callPeer.role && (
                  <p className="text-xs text-blue-200">{t(`role.${callPeer.role}`, callPeer.role)}</p>
                )}
              </div>
              <div className="text-xs font-semibold px-3 py-1 rounded-full bg-white/10 inline-flex items-center gap-1.5">
                {callState === 'INCOMING' && (
                  <>
                    <PhoneIncoming className="w-3.5 h-3.5 text-emerald-400" /> {t('msg.incomingCall')}
                  </>
                )}
                {callState === 'OUTGOING' && t('msg.calling')}
                {callState === 'CONNECTING' && t('msg.connecting')}
                {callState === 'CONNECTED' && `${t('msg.connected')} · ${fmtDur(callElapsed)}`}
              </div>
            </div>

            {callState === 'INCOMING' ? (
              <div className="flex items-center justify-center gap-5 pt-2">
                <button
                  type="button"
                  onClick={() => handleHangup('DECLINED')}
                  className="w-14 h-14 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shadow-lg active:scale-95"
                  title={t('msg.decline')}
                >
                  <PhoneOff className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  onClick={handleAnswerIncoming}
                  className="w-14 h-14 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white flex items-center justify-center shadow-lg active:scale-95"
                  title={t('msg.answer')}
                >
                  <Phone className="w-6 h-6" />
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-5 pt-2">
                <button
                  type="button"
                  onClick={toggleMute}
                  className={`w-12 h-12 rounded-full flex items-center justify-center border transition-colors ${
                    callMuted ? 'bg-amber-500 border-amber-400 text-slate-900' : 'bg-white/10 border-white/20 text-white'
                  }`}
                  title={callMuted ? t('msg.unmute') : t('msg.mute')}
                >
                  {callMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                </button>
                <button
                  type="button"
                  onClick={() => handleHangup('ENDED')}
                  className="w-14 h-14 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shadow-lg active:scale-95"
                  title={t('msg.endCall')}
                >
                  <PhoneOff className="w-6 h-6" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
