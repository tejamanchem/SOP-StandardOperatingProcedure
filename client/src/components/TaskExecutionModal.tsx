import React, { useState } from 'react';
import { TaskInstance } from '../types';
import { api, resolveAssetUrl } from '../api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { StatusBadge } from './StatusBadge';
import { TaskCommentsPanel } from './TaskCommentsPanel';
import { CountdownTimer } from './CountdownTimer';
import {
  X,
  Camera,
  CheckSquare,
  AlertCircle,
  UploadCloud,
  CheckCircle2,
  ShieldCheck,
  Send,
  Trash2,
  FileText,
  Clock,
} from 'lucide-react';

interface Props {
  task: TaskInstance;
  onClose: () => void;
  onRefresh: () => void;
}

export const TaskExecutionModal: React.FC<Props> = ({ task, onClose, onRefresh }) => {
  const { user } = useAuth();
  const { t, tr } = useLanguage();
  const [checklistAnswers, setChecklistAnswers] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    task.checklistSnapshot.forEach((item) => {
      initial[item.id] = (task.submission?.checklistAnswers as any)?.[item.id] || false;
    });
    return initial;
  });

  const [photos, setPhotos] = useState<string[]>(task.submission?.photoEvidenceUrls || []);
  const [employeeNotes, setEmployeeNotes] = useState<string>(task.submission?.employeeNotes || '');
  const [comments, setComments] = useState(task.comments || []);
  const [uploading, setUploading] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [submittedTask, setSubmittedTask] = useState<TaskInstance | null>(null);

  const toggleCheck = (id: string) => {
    setChecklistAnswers((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    setUploading(true);
    setError('');
    try {
      const file = e.target.files[0];
      const res = await api.uploadPhoto(file);
      if (res.success) {
        setPhotos((prev) => [...prev, res.fileUrl]);
      }
    } catch (err: any) {
      setError(err.message || 'Photo upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleRemovePhoto = (indexToRemove: number) => {
    setPhotos((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleAcknowledge = async () => {
    try {
      await api.acknowledgeTask(task._id);
      onRefresh();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleSubmit = async () => {
    setError('');
    const uncompletedRequired = task.checklistSnapshot.filter(
      (item) => item.isRequired && !checklistAnswers[item.id]
    );

    if (uncompletedRequired.length > 0) {
      setError(`Please complete all mandatory items: "${uncompletedRequired[0].text}"`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.submitTask(task._id, {
        checklistAnswers,
        photoEvidenceUrls: photos,
        employeeNotes,
      });

      if (res.success) {
        setSubmittedTask(res.task);
        onRefresh();
      }
    } catch (err: any) {
      setError(err.message || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  const isExecutiveOrManager = ['SUPER_ADMIN', 'OWNER_COO', 'STORE_MANAGER'].includes(user?.role || '');

  const handleExecutiveManualApprove = async () => {
    if (!window.confirm(`Approve and mark this SOP task completed as ${user?.role}?`)) return;
    setSubmitting(true);
    try {
      await api.manualApproveTask(activeTask._id, `Executive manual sign-off by ${user?.fullName} (${user?.role})`);
      onRefresh();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Approval failed');
      setSubmitting(false);
    }
  };

  const activeTask = submittedTask || task;
  const isReadOnly = ['APPROVED', 'REJECTED', 'SUBMITTED', 'HUMAN_REVIEW'].includes(activeTask.status);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-start justify-between bg-slate-50/50">
          <div className="space-y-1.5 flex-1 pr-4">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono">
                {tr(activeTask.category)}
              </span>
              <StatusBadge status={activeTask.status} isOverdue={activeTask.isOverdue} />
              {activeTask.status !== 'APPROVED' && (
                <CountdownTimer targetDate={activeTask.timestamps.completionDeadline} label={t('common.due')} />
              )}
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">{tr(activeTask.title)}</h2>
            <div className="text-xs text-slate-500 flex items-center gap-2 flex-wrap">
              <span>{t('common.department')}: <strong className="text-slate-800">{tr(activeTask.departmentId?.name || 'Showroom Floor')}</strong></span>
              <span>•</span>
              <span>SOP v{activeTask.sopVersion}</span>
              <span>•</span>
              <span>Assigned: <strong className="text-slate-800">{activeTask.assignedUserId?.fullName}</strong></span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 text-xs flex-1">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {/* Submission Success Banner */}
          {submittedTask && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <div>
                <h4 className="font-bold text-emerald-900 text-sm">Task Submitted Successfully!</h4>
                <p className="text-xs text-emerald-700 mt-0.5">
                  Your submission is now awaiting review and sign-off by the Super Admin or Store Manager.
                </p>
              </div>
            </div>
          )}

          {/* Awaiting Approval State Banner */}
          {(activeTask.status === 'SUBMITTED' || activeTask.status === 'HUMAN_REVIEW') && !submittedTask && (
            <div className="p-4 rounded-xl bg-purple-50 border border-purple-200 flex items-center gap-3">
              <Clock className="w-5 h-5 text-purple-600 shrink-0" />
              <div>
                <h4 className="font-bold text-purple-900 text-sm">Submission Under Review</h4>
                <p className="text-xs text-purple-700 mt-0.5">
                  This task was completed by {activeTask.assignedUserId?.fullName} and is awaiting management review.
                </p>
              </div>
            </div>
          )}

          {/* Pending Acknowledgment Banner */}
          {activeTask.status === 'ASSIGNED' && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div>
                <h4 className="font-bold text-amber-900 text-sm">Acknowledge Task Assignment</h4>
                <p className="text-xs text-amber-700 mt-0.5">Confirm receipt of this standard procedure to begin execution.</p>
              </div>
              <button
                onClick={handleAcknowledge}
                className="w-full sm:w-auto px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-xs"
              >
                Acknowledge & Start
              </button>
            </div>
          )}

          {/* Checklist Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 flex items-center gap-2 text-xs uppercase tracking-wider">
                <CheckSquare className="w-4 h-4 text-slate-500" />
                <span>Operating Checklist</span>
              </h3>
              <span className="text-xs text-slate-400">
                {Object.values(checklistAnswers).filter(Boolean).length} of {activeTask.checklistSnapshot.length} completed
              </span>
            </div>

            <div className="space-y-2">
              {activeTask.checklistSnapshot.map((item) => (
                <label
                  key={item.id}
                  className={`flex items-start gap-3 p-3.5 rounded-xl border transition-all ${
                    isReadOnly ? 'cursor-default' : 'cursor-pointer'
                  } ${
                    checklistAnswers[item.id]
                      ? 'bg-slate-50 border-slate-200 text-slate-800'
                      : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checklistAnswers[item.id] || false}
                    onChange={() => !isReadOnly && toggleCheck(item.id)}
                    disabled={isReadOnly}
                    className="mt-0.5 w-4 h-4 rounded text-slate-900 border-slate-300 focus:ring-slate-900"
                  />
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-xs sm:text-sm font-medium ${checklistAnswers[item.id] ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                        {tr(item.text)}
                      </span>
                      {item.isRequired && (
                        <span className="text-[10px] text-amber-800 font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-50 border border-amber-200 shrink-0">
                          {t('required')}
                        </span>
                      )}
                    </div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Photo Evidence Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 flex items-center gap-2 text-xs uppercase tracking-wider">
                <Camera className="w-4 h-4 text-slate-500" />
                <span>Showroom Photo Evidence</span>
              </h3>
              <span className="text-xs text-slate-400">
                {photos.length} photo{photos.length === 1 ? '' : 's'} attached
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {photos.map((url, idx) => (
                <div key={idx} className="relative group rounded-xl overflow-hidden border border-slate-200 aspect-video bg-slate-100">
                  <img src={resolveAssetUrl(url)} alt={`Evidence ${idx + 1}`} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <a
                      href={resolveAssetUrl(url)}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 rounded-lg bg-white text-slate-900 text-[11px] font-semibold"
                      title="View full image"
                    >
                      View
                    </a>
                    {!isReadOnly && (
                      <button
                        type="button"
                        onClick={() => handleRemovePhoto(idx)}
                        className="p-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white"
                        title="Remove photo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {/* Upload Dropzone */}
              {!isReadOnly && (
                <label className="border-2 border-dashed border-slate-200 hover:border-slate-400 rounded-xl flex flex-col items-center justify-center p-4 text-center cursor-pointer bg-slate-50 hover:bg-slate-100 transition-all aspect-video">
                  <UploadCloud className="w-6 h-6 text-slate-400 mb-1" />
                  <span className="text-xs font-semibold text-slate-700">
                    {uploading ? 'Uploading...' : 'Attach Photo Proof'}
                  </span>
                  <span className="text-[10px] text-slate-400 mt-0.5">Camera / Device gallery</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handlePhotoUpload}
                    disabled={uploading}
                    className="hidden"
                  />
                </label>
              )}
            </div>
          </div>

          {/* Notes Section */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 text-xs flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-slate-400" />
              <span>Employee Observations / Notes</span>
            </label>
            <textarea
              rows={3}
              value={employeeNotes}
              onChange={(e) => setEmployeeNotes(e.target.value)}
              placeholder="Enter any notes, stock counts, maintenance issues, or customer remarks..."
              disabled={isReadOnly}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-slate-400 transition-all resize-none"
            />
          </div>

          {/* Comments & Voice Messages */}
          <TaskCommentsPanel
            compact
            taskId={activeTask._id}
            assignedToName={activeTask.assignedUserId?.fullName}
            comments={comments}
            onCommentsUpdated={(next) => {
              setComments(next);
              onRefresh();
            }}
          />
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between gap-3 flex-wrap">
          <div className="text-xs text-slate-500">
            {activeTask.status === 'APPROVED' ? (
              <span className="text-emerald-700 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Approved & Signed Off
              </span>
            ) : (activeTask.status === 'SUBMITTED' || activeTask.status === 'HUMAN_REVIEW') ? (
              <span className="text-purple-700 font-medium flex items-center gap-1">
                <Clock className="w-4 h-4 text-purple-600" /> Awaiting Management Approval
              </span>
            ) : (
              <span>Verify checklist items before submitting</span>
            )}
          </div>

          <div className="flex gap-2.5 flex-wrap justify-end">
            {activeTask.status !== 'APPROVED' && isExecutiveOrManager && (
              <button
                type="button"
                onClick={handleExecutiveManualApprove}
                disabled={submitting}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-all disabled:opacity-50"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Approve Task</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-semibold transition-colors"
            >
              Close
            </button>

            {!['APPROVED', 'REJECTED', 'SUBMITTED', 'HUMAN_REVIEW'].includes(activeTask.status) && (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting || uploading}
                className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-xs flex items-center gap-2 transition-all disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>{submitting ? 'Submitting...' : 'Submit Task'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
