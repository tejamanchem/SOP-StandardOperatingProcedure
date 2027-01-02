import React, { useState, useEffect } from 'react';
import { TaskInstance, User } from '../types';
import { api, resolveAssetUrl } from '../api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { StatusBadge } from '../components/StatusBadge';
import { TaskCommentsPanel } from '../components/TaskCommentsPanel';
import { VoiceRecorderInput, RecordedVoice } from '../components/VoiceRecorderInput';
import { FixItemsSelector } from '../components/FixItemsSelector';
import { TaskRelationPanel } from '../components/TaskRelationPanel';
import { CountdownTimer } from '../components/CountdownTimer';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Building,
  User as UserIcon,
  CheckSquare,
  Camera,
  MessageSquare,
  ShieldAlert,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Send,
  UserCheck,
  RefreshCw,
  ExternalLink,
  ChevronRight,
  History,
  Volume2,
} from 'lucide-react';

interface Props {
  taskId: string;
  onBack: () => void;
  onRefreshList?: () => void;
  onOpenExecuteModal?: (task: TaskInstance) => void;
}

export const TaskDetailView: React.FC<Props> = ({
  taskId,
  onBack,
  onRefreshList,
  onOpenExecuteModal,
}) => {
  const { user } = useAuth();
  const { t, tr } = useLanguage();
  const [activeId, setActiveId] = useState(taskId);
  const [task, setTask] = useState<TaskInstance | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Reassign state
  const [showReassignModal, setShowReassignModal] = useState(false);
  const [staffList, setStaffList] = useState<any[]>([]);
  const [selectedNewUser, setSelectedNewUser] = useState('');

  // Review modal state
  const [reviewDecision, setReviewDecision] = useState<'APPROVED' | 'REJECTED' | 'CORRECTION_REQUIRED' | null>(null);
  const [reviewRemarks, setReviewRemarks] = useState('');
  const [reviewVoice, setReviewVoice] = useState<RecordedVoice | null>(null);
  const [fixItemIds, setFixItemIds] = useState<string[]>([]);

  // Full-size image modal state
  const [fullImageUrl, setFullImageUrl] = useState<string | null>(null);

  useEffect(() => {
    setActiveId(taskId);
  }, [taskId]);

  const loadTask = async (targetId: string = activeId) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getTaskById(targetId);
      if (res.success) {
        setTask(res.task);
      } else {
        setError(res.message || 'Task not found');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load task details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTask(activeId);
  }, [activeId]);

  const loadStaff = async () => {
    try {
      const storeId = typeof task?.storeId === 'object' ? task.storeId?._id : undefined;
      const res = await api.getAssignableStaff(storeId);
      if (res.success) {
        setStaffList(res.staff.filter((s: any) => !['SUPER_ADMIN', 'OWNER_COO'].includes(s.role)));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const canApprove = isSuperAdmin;
  const canReassign = ['SUPER_ADMIN', 'OWNER_COO', 'REGIONAL_MANAGER', 'STORE_MANAGER'].includes(user?.role || '');
  const isAssignee = task?.assignedUserId?._id === user?.id || (task?.assignedUserId as any) === user?.id;

  const handleManualApprove = async () => {
    if (!window.confirm(`Approve task as ${user?.role}?`)) return;
    setActionLoading(true);
    try {
      await api.manualApproveTask(activeId, `Manual executive approval by ${user?.fullName} (${user?.role})`);
      setSuccessMsg('Task approved and completed successfully.');
      await loadTask(activeId);
      if (onRefreshList) onRefreshList();
    } catch (err: any) {
      setError(err.message || 'Approval failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReviewSubmit = async () => {
    if (!reviewDecision) return;
    if (reviewDecision === 'REJECTED' && !reviewRemarks.trim()) {
      setError('Please provide a mandatory reason for rejecting this submission.');
      return;
    }
    if (reviewDecision === 'CORRECTION_REQUIRED') {
      if ((task?.checklistSnapshot?.length || 0) > 0 && fixItemIds.length === 0) {
        setError(t('fix.selectAtLeastOne', 'Please select at least one checklist item to fix.'));
        return;
      }
      if (!reviewRemarks.trim() && !reviewVoice) {
        setError(t('approvals.fixRequired', 'Please enter a comment or record a voice message to request a fix.'));
        return;
      }
    }
    setActionLoading(true);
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
        reviewDecision,
        reviewRemarks.trim(),
        voiceUrl,
        voiceDurationSec,
        reviewDecision === 'CORRECTION_REQUIRED' ? fixItemIds : undefined
      );
      setSuccessMsg(
        reviewDecision === 'CORRECTION_REQUIRED'
          ? res?.childTask?.title
            ? `Child fix task "${res.childTask.title}" created and attached. Original task remains unchanged.`
            : 'Fix task created and attached.'
          : `Task successfully marked as ${reviewDecision.toLowerCase()}.`
      );
      setReviewDecision(null);
      setReviewRemarks('');
      setReviewVoice(null);
      setFixItemIds([]);
      await loadTask(activeId);
      if (onRefreshList) onRefreshList();
    } catch (err: any) {
      setError(err.message || 'Review action failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReassign = async () => {
    if (!selectedNewUser) return;
    setActionLoading(true);
    try {
      await api.reassignTask(activeId, selectedNewUser);
      setSuccessMsg('Task reassigned successfully.');
      setShowReassignModal(false);
      await loadTask(activeId);
      if (onRefreshList) onRefreshList();
    } catch (err: any) {
      setError(err.message || 'Reassignment failed');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-xs text-slate-500 shadow-xs flex flex-col items-center gap-3">
        <RefreshCw className="w-6 h-6 animate-spin text-indigo-600" />
        <span>Loading task details...</span>
      </div>
    );
  }

  if (error && !task) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4 shadow-xs">
        <div className="p-3 rounded-full bg-rose-50 text-rose-600 inline-block">
          <AlertTriangle className="w-8 h-8 mx-auto" />
        </div>
        <h3 className="font-bold text-slate-900 text-sm">Unable to Load Task</h3>
        <p className="text-xs text-slate-500 max-w-sm mx-auto">{error}</p>
        <button
          onClick={onBack}
          className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800 transition-colors"
        >
          Return to Task Monitoring
        </button>
      </div>
    );
  }

  if (!task) return null;

  const totalChecklist = task.checklistSnapshot.length;
  const answeredChecklist = task.submission?.checklistAnswers
    ? Object.values(task.submission.checklistAnswers).filter(Boolean).length
    : 0;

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
            <span>Back to Tasks</span>
          </button>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-mono px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 font-semibold">
              ID: {task._id.slice(-8).toUpperCase()}
            </span>
            <StatusBadge status={task.status} isOverdue={task.isOverdue} subStatus={task.subStatus} />
            {task.status !== 'APPROVED' && (
              <CountdownTimer targetDate={task.timestamps.completionDeadline} label="Due in" />
            )}
          </div>
        </div>

        <div className="pt-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
              <span className="font-semibold text-indigo-600 uppercase tracking-wider text-[10px]">
                {task.category}
              </span>
              <span>•</span>
              <span>SOP v{task.sopVersion}</span>
              <span>•</span>
              <span
                className={`font-semibold px-2 py-0.5 rounded text-[10px] ${
                  task.priority === 'CRITICAL'
                    ? 'bg-rose-100 text-rose-800'
                    : task.priority === 'HIGH'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {tr(task.priority)} {t('common.priorityLabel')}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">{tr(task.title)}</h1>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            {canReassign && (
              <button
                onClick={() => {
                  loadStaff();
                  setShowReassignModal(true);
                }}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <UserCheck className="w-3.5 h-3.5 text-slate-500" />
                <span>Reassign</span>
              </button>
            )}

            {canApprove && (
              <>
                {task.status !== 'APPROVED' && (
                  <button
                    onClick={handleManualApprove}
                    disabled={actionLoading}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs flex items-center gap-1.5 transition-all disabled:opacity-50"
                  >
                    <CheckCircle className="w-4 h-4" />
                    <span>Approve Task</span>
                  </button>
                )}

                {['SUBMITTED', 'HUMAN_REVIEW', 'CORRECTION_REQUIRED'].includes(task.status) && (
                  <>
                    <button
                      onClick={() => {
                        setReviewRemarks('');
                        setReviewVoice(null);
                        setFixItemIds([]);
                        setReviewDecision('CORRECTION_REQUIRED');
                      }}
                      className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                    >
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                      <span>{t('approvals.fix', 'Request Fix')}</span>
                    </button>
                    <button
                      onClick={() => {
                        setReviewRemarks('');
                        setReviewVoice(null);
                        setReviewDecision('REJECTED');
                      }}
                      className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                    >
                      <XCircle className="w-3.5 h-3.5 text-rose-600" />
                      <span>Reject</span>
                    </button>
                  </>
                )}
              </>
            )}

            {isAssignee && !['APPROVED', 'REJECTED'].includes(task.status) && onOpenExecuteModal && (
              <button
                onClick={() => onOpenExecuteModal(task)}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs flex items-center gap-1.5 transition-all"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Execute & Submit</span>
              </button>
            )}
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
        {/* Left 2 Columns: Overview, Checklist, Evidence */}
        <div className="lg:col-span-2 space-y-6">
          {/* Linked Parent / Child Fix Tasks */}
          <TaskRelationPanel task={task} onOpenTaskId={(id) => setActiveId(id)} />

          {/* 5.6.1 Task Instructions & Checklist */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <CheckSquare className="w-4 h-4 text-indigo-600" />
                <span>{t('common.stdChecklist')}</span>
              </h3>
              <span className="text-xs font-mono text-slate-500">
                {answeredChecklist} of {totalChecklist} completed
              </span>
            </div>

            <div className="space-y-2">
              {task.checklistSnapshot.map((item, idx) => {
                const isChecked = (task.submission?.checklistAnswers as any)?.[item.id];
                const itemPhotos = task.submission?.checklistPhotos?.[item.id] || [];
                return (
                  <div
                    key={item.id || idx}
                    className={`p-3 rounded-xl border text-xs transition-colors space-y-2 ${
                      isChecked
                        ? 'bg-emerald-50/40 border-emerald-200 text-slate-900'
                        : 'bg-slate-50/60 border-slate-200 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border ${
                            isChecked
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'border-slate-300 bg-white text-transparent'
                          }`}
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                        </div>
                        <span className="font-medium">{tr(item.text)}</span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {item.isRequired && (
                          <span className="text-[10px] font-semibold text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                            Mandatory
                          </span>
                        )}
                        {item.requiresPhoto && (
                          <span className="text-[10px] font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200 flex items-center gap-1">
                            <Camera className="w-3 h-3" />
                            <span>Photo{itemPhotos.length > 0 ? ` (${itemPhotos.length})` : ''}</span>
                          </span>
                        )}
                        <span
                          className={`text-[10px] font-bold font-mono px-2 py-0.5 rounded-full ${
                            isChecked
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {isChecked ? 'Verified' : 'Pending'}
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

          {/* 5.6.2 Evidence Photos & Employee Notes */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Camera className="w-4 h-4 text-purple-600" />
                <span>{t('exec.finalPhotos', 'Final Photo Evidence')}</span>
              </h3>
              <span className="text-xs font-mono text-slate-500">
                {task.submission?.photoEvidenceUrls?.length || 0} attached
              </span>
            </div>

            {(!task.submission?.photoEvidenceUrls || task.submission.photoEvidenceUrls.length === 0) ? (
              <div className="py-8 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-slate-200 flex flex-col items-center gap-2">
                <Camera className="w-6 h-6 text-slate-300" />
                <span>No photographs uploaded for this task.</span>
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
                      <span>Full View</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Employee Submission Notes */}
            {task.submission?.employeeNotes && (
              <div className="pt-2">
                <h4 className="text-xs font-semibold text-slate-700 flex items-center gap-1.5 mb-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-slate-400" />
                  <span>Associate Submission Comments</span>
                </h4>
                <p className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 leading-relaxed italic">
                  "{task.submission.employeeNotes}"
                </p>
              </div>
            )}

            {/* Manager Human Review Remarks */}
            {(task.humanReview?.remarks || task.humanReview?.voiceUrl) && (
              <div className="pt-2">
                <h4 className="text-xs font-semibold text-slate-700 flex items-center gap-1.5 mb-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
                  <span>Executive Review Remarks</span>
                </h4>
                <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-200 text-xs text-amber-900 leading-relaxed space-y-2">
                  <p className="font-semibold">Decision: {task.humanReview.decision}</p>
                  {task.humanReview.remarks && <p>"{task.humanReview.remarks}"</p>}
                  {task.humanReview.voiceUrl && (
                    <div className="p-2 rounded-lg bg-white border border-amber-200 space-y-1">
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
          </div>

          {/* Comments & Voice Messages */}
          <TaskCommentsPanel
            taskId={task._id}
            assignedToName={task.assignedUserId?.fullName}
            comments={task.comments || []}
            onCommentsUpdated={(next) => setTask({ ...task, comments: next })}
          />
        </div>

        {/* Right 1 Column: Assignment, Timing, & Activity History */}
        <div className="space-y-6">
          {/* Assignment Information Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2 pb-3 border-b border-slate-100">
              <UserIcon className="w-4 h-4 text-indigo-600" />
              <span>Assignment Information</span>
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-[11px] text-slate-400 block font-medium">Assigned Associate</span>
                <div className="flex items-center gap-2.5 mt-1">
                  <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-xs">
                    {task.assignedUserId?.fullName?.charAt(0) || 'A'}
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900">{task.assignedUserId?.fullName || 'Unassigned'}</h4>
                    <p className="text-[11px] text-slate-500 font-mono">
                      {task.assignedUserId?.employeeId} • {task.assignedUserId?.role}
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <span className="text-[11px] text-slate-400 block font-medium">Showroom Branch</span>
                <p className="font-semibold text-slate-800 mt-0.5">
                  {typeof task.storeId === 'object' ? tr(task.storeId?.name || '—') : '—'}
                </p>
              </div>

              <div>
                <span className="text-[11px] text-slate-400 block font-medium">{t('common.department')}</span>
                <p className="font-semibold text-slate-800 mt-0.5">
                  {tr(task.departmentId?.name || 'Showroom Operations')}
                </p>
              </div>

              {task.assignedByUserId && (
                <div>
                  <span className="text-[11px] text-slate-400 block font-medium">Dispatched By</span>
                  <p className="font-semibold text-slate-800 mt-0.5">
                    {task.assignedByUserId.fullName} ({task.assignedByUserId.role})
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Timestamps & SLA Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2 pb-3 border-b border-slate-100">
              <Clock className="w-4 h-4 text-slate-600" />
              <span>SLA Schedule & Timestamps</span>
            </h3>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between items-center py-1 border-b border-slate-50">
                <span className="text-slate-500">Dispatched At:</span>
                <span className="font-mono text-slate-800">
                  {new Date(task.timestamps.assignedAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                </span>
              </div>

              <div className="flex justify-between items-center py-1 border-b border-slate-50">
                <span className="text-slate-500">Target Deadline:</span>
                <span className="font-mono text-slate-900 font-bold">
                  {new Date(task.timestamps.completionDeadline).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                </span>
              </div>

              {task.timestamps.startedAt && (
                <div className="flex justify-between items-center py-1 border-b border-slate-50">
                  <span className="text-slate-500">Started At:</span>
                  <span className="font-mono text-slate-800">
                    {new Date(task.timestamps.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              )}

              {task.timestamps.submittedAt && (
                <div className="flex justify-between items-center py-1 border-b border-slate-50">
                  <span className="text-slate-500">Submitted At:</span>
                  <span className="font-mono text-purple-700 font-semibold">
                    {new Date(task.timestamps.submittedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              )}

              {task.timestamps.closedAt && (
                <div className="flex justify-between items-center py-1">
                  <span className="text-slate-500">Closed At:</span>
                  <span className="font-mono text-emerald-700 font-semibold">
                    {new Date(task.timestamps.closedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Review Verdict Modal (for Rejection with mandatory reason or correction) */}
      {reviewDecision && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl p-5 space-y-4 text-xs">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              <span>
                {reviewDecision === 'REJECTED'
                  ? 'Reject Task Submission'
                  : t('approvals.fixTitle', 'Request Fix (New Child Task)')}
              </span>
            </h3>

            <p className="text-slate-500">
              {reviewDecision === 'CORRECTION_REQUIRED'
                ? t('fix.modalDesc', 'Select the checklist item(s) that need fixing and add a comment or voice note. This creates a linked child task and keeps the original submission unchanged.')
                : 'Please enter detailed feedback for the floor associate explaining what needs to be corrected.'}
            </p>

            {reviewDecision === 'CORRECTION_REQUIRED' && (
              <FixItemsSelector
                items={task.checklistSnapshot}
                selectedIds={fixItemIds}
                onChange={setFixItemIds}
                disabled={actionLoading}
              />
            )}

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">
                {reviewDecision === 'CORRECTION_REQUIRED'
                  ? 'Review Comment (required if no voice note)'
                  : 'Manager Review Remarks *'}
              </label>
              <textarea
                rows={3}
                value={reviewRemarks}
                onChange={(e) => setReviewRemarks(e.target.value)}
                placeholder={t('approvals.fixPlaceholder', 'e.g. Please re-take photos of counter B with proper showroom lighting...')}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-indigo-500 transition-all resize-none"
              />
            </div>

            {reviewDecision === 'CORRECTION_REQUIRED' && (
              <VoiceRecorderInput
                value={reviewVoice}
                onChange={setReviewVoice}
                disabled={actionLoading}
                label="Or record a voice instruction"
              />
            )}

            <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setReviewDecision(null);
                  setReviewVoice(null);
                }}
                className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={handleReviewSubmit}
                className={`px-4 py-2 text-white rounded-xl font-bold shadow-xs transition-colors ${
                  reviewDecision === 'CORRECTION_REQUIRED'
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {reviewDecision === 'REJECTED' ? 'Confirm Rejection' : t('approvals.confirmFix', 'Send Fix Request')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reassign Modal */}
      {showReassignModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md shadow-2xl p-5 space-y-4 text-xs">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-indigo-600" />
              <span>Reassign Task to Staff Member</span>
            </h3>

            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700">Choose Floor Associate / Supervisor</label>
              <select
                value={selectedNewUser}
                onChange={(e) => setSelectedNewUser(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-800 focus:bg-white focus:outline-none focus:border-indigo-500"
              >
                <option value="">-- Select New Assignee --</option>
                {staffList.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.fullName} ({s.employeeId}) • {s.role}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowReassignModal(false)}
                className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!selectedNewUser || actionLoading}
                onClick={handleReassign}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-xs transition-colors disabled:opacity-50"
              >
                Reassign Task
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
