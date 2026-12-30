import React, { useState, useEffect } from 'react';
import { SOPDefinition, Store, TaskInstance } from '../types';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { StatusBadge } from '../components/StatusBadge';
import { canAssignTo } from '../auth/access-control';
import {
  Send,
  UserCheck,
  Building,
  CheckCircle2,
  Clock,
  Layers,
  Search,
  CheckSquare,
  ArrowRight,
  RotateCcw,
  AlertCircle,
} from 'lucide-react';

export const DispatchTasksView: React.FC = () => {
  const { user } = useAuth();
  const { t, tr } = useLanguage();
  const [sops, setSops] = useState<SOPDefinition[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [historyTasks, setHistoryTasks] = useState<TaskInstance[]>([]);

  const filterStaff = (list: any[]) => {
    // CRITICAL: Super Admin accounts must NEVER be listed as assignable
    return (list || []).filter((s) => s.role !== 'SUPER_ADMIN' && s.role !== 'OWNER_COO');
  };
  const [loading, setLoading] = useState(true);

  // Guided Workflow States (Steps 1 to 4)
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [selectedSopId, setSelectedSopId] = useState<string>('');
  const [selectedStoreId, setSelectedStoreId] = useState<string>('');
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [customDeadline, setCustomDeadline] = useState<number>(30);
  const [priority, setPriority] = useState<string>('HIGH');
  const [submitting, setSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [sopRes, storeRes, taskRes] = await Promise.all([
        api.getSOPs(),
        api.getStores(),
        api.getStoreTasks(),
      ]);

      if (sopRes.success) setSops(sopRes.sops);
      if (storeRes.success && storeRes.stores.length > 0) {
        setStores(storeRes.stores);
        const initialStore = user?.store?._id || storeRes.stores[0]._id;
        setSelectedStoreId(initialStore);
        const staffRes = await api.getAssignableStaff(initialStore);
        if (staffRes.success) setStaff(filterStaff(staffRes.staff));
      }
      if (taskRes.success) {
        setHistoryTasks(taskRes.tasks);
      }
    } catch (e: any) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const handleStoreChange = async (storeId: string) => {
    setSelectedStoreId(storeId);
    setSelectedUserId('');
    try {
      const staffRes = await api.getAssignableStaff(storeId);
      if (staffRes.success) setStaff(filterStaff(staffRes.staff));
    } catch (e: any) {
      console.error(e);
    }
  };

  const handleDispatch = async () => {
    if (!selectedSopId || !selectedUserId) {
      setFeedbackMsg({ type: 'error', text: 'Please complete all steps before confirming dispatch.' });
      return;
    }

    const selectedStaffObj = staff.find((u) => u._id === selectedUserId);
    const check = canAssignTo(user, selectedStaffObj);
    if (!check.allowed) {
      setFeedbackMsg({ type: 'error', text: check.reason || 'Assignment not authorized.' });
      return;
    }

    setSubmitting(true);
    setFeedbackMsg(null);

    try {
      const storeToSend = selectedStoreId || selectedStaffObj?.storeId?._id || user?.store?._id;

      await api.assignTask({
        sopDefinitionId: selectedSopId,
        assignedUserId: selectedUserId,
        storeId: storeToSend,
        departmentId: selectedStaffObj?.departmentId?._id,
        customCompletionMinutes: customDeadline,
      });

      setFeedbackMsg({
        type: 'success',
        text: `Task successfully dispatched to ${selectedStaffObj?.fullName}!`,
      });

      // Reset wizard to Step 1
      setCurrentStep(1);
      setSelectedSopId('');
      setSelectedUserId('');
      await loadData();
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.message || 'Dispatch failed' });
    } finally {
      setSubmitting(false);
    }
  };

  const selectedSopObj = sops.find((s) => s._id === selectedSopId);
  const selectedStaffObj = staff.find((u) => u._id === selectedUserId);

  // Top summary figures
  const totalDispatched = historyTasks.length;
  const awaitingCompletion = historyTasks.filter((t) =>
    ['ASSIGNED', 'ACKNOWLEDGED', 'IN_PROGRESS'].includes(t.status)
  ).length;
  const submittedAwaitingReview = historyTasks.filter((t) =>
    ['SUBMITTED', 'HUMAN_REVIEW'].includes(t.status)
  ).length;
  const completedCount = historyTasks.filter((t) => t.status === 'APPROVED').length;

  return (
    <div className="space-y-6">
      {/* Top Stats Banner */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
            <span>Total Dispatched</span>
            <Layers className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-bold text-slate-900 font-mono">{totalDispatched}</div>
          <span className="text-[11px] text-slate-500">Across all retail floors</span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
            <span>Awaiting Floor Completion</span>
            <Clock className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 font-mono">{awaitingCompletion}</div>
          <span className="text-[11px] text-blue-600 font-medium">Currently in execution</span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
            <span>Awaiting Review</span>
            <Send className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-2xl font-bold text-purple-700 font-mono">{submittedAwaitingReview}</div>
          <span className="text-[11px] text-purple-600 font-medium">Ready for manager sign-off</span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
            <span>Fully Closed</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-emerald-700 font-mono">{completedCount}</div>
          <span className="text-[11px] text-emerald-600 font-medium">Approved & compliant</span>
        </div>
      </div>

      {/* Guided 4-Step Dispatch Wizard Card */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs p-6 space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <h3 className="font-bold text-slate-900 text-base">Guided Task Dispatch Engine</h3>
            <p className="text-xs text-slate-500">Follow the 4-step wizard to assign standard operating tasks to store staff.</p>
          </div>

          {/* Stepper Tabs */}
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4].map((step) => (
              <button
                key={step}
                onClick={() => setCurrentStep(step)}
                className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center transition-all ${
                  currentStep === step
                    ? 'bg-slate-900 text-white shadow-xs'
                    : currentStep > step
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-slate-100 text-slate-400'
                }`}
              >
                {step}
              </button>
            ))}
          </div>
        </div>

        {feedbackMsg && (
          <div
            className={`p-3.5 rounded-xl text-xs flex items-center gap-2 ${
              feedbackMsg.type === 'success'
                ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border border-rose-200 text-rose-800'
            }`}
          >
            {feedbackMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600" />
            )}
            <span>{feedbackMsg.text}</span>
          </div>
        )}

        {/* STEP 1: Select SOP Definition */}
        {currentStep === 1 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                {t('dispatch.step1Web')}
              </span>
              <span className="text-xs text-slate-500">{t('dispatch.step1Sub')}</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {sops.map((sop) => {
                const isSelected = selectedSopId === sop._id;
                return (
                  <div
                    key={sop._id}
                    onClick={() => setSelectedSopId(sop._id)}
                    className={`p-4 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'border-slate-900 bg-slate-900 text-white shadow-md'
                        : 'border-slate-200 bg-white hover:border-slate-300 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
                          isSelected ? 'bg-white/10 text-amber-300' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {sop.code}
                      </span>
                      <span className="text-[10px] opacity-75">{tr(sop.category)}</span>
                    </div>
                    <div className="font-bold text-xs line-clamp-1">{tr(sop.title)}</div>
                    <div className="text-[11px] opacity-70 line-clamp-1 mt-0.5">{tr(sop.description)}</div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end pt-2">
              <button
                disabled={!selectedSopId}
                onClick={() => setCurrentStep(2)}
                className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs flex items-center gap-2 disabled:opacity-40 transition-all shadow-sm"
              >
                <span>Continue to Target Selection</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Select Target Store & Staff Member */}
        {currentStep === 2 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Step 2: Select Target Showroom & Assignee
              </span>
              <span className="text-xs text-slate-500">Choose qualified floor associate</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Store */}
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 text-xs">Target Showroom Branch</label>
                <select
                  value={selectedStoreId}
                  onChange={(e) => handleStoreChange(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 focus:bg-white focus:outline-none focus:border-slate-400"
                >
                  {stores.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name} ({s.storeCode})
                    </option>
                  ))}
                </select>
              </div>

              {/* Staff Member */}
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 text-xs">Floor Staff Assignee</label>
                <select
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 focus:bg-white focus:outline-none focus:border-slate-400"
                >
                  <option value="">-- Choose Staff Associate / Supervisor --</option>
                  {staff.map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.fullName} ({u.employeeId}) • {u.role}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <button
                onClick={() => setCurrentStep(1)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-medium"
              >
                Back
              </button>
              <button
                disabled={!selectedUserId}
                onClick={() => setCurrentStep(3)}
                className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs flex items-center gap-2 disabled:opacity-40 transition-all shadow-sm"
              >
                <span>Continue to Timing Configuration</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Configure Deadline and Priority */}
        {currentStep === 3 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Step 3: Configure Deadline & Priority SLA
              </span>
              <span className="text-xs text-slate-500">Timing window for completion</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 text-xs">Priority Level</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 focus:bg-white focus:outline-none focus:border-slate-400"
                >
                  <option value="CRITICAL">Critical (Immediate Showroom Action)</option>
                  <option value="HIGH">High (Store Opening / Closing Readiness)</option>
                  <option value="MEDIUM">Medium (Daily Floor Maintenance)</option>
                  <option value="LOW">Low (Weekly Facility Check)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 text-xs">Completion SLA (Minutes from dispatch)</label>
                <input
                  type="number"
                  min={5}
                  max={240}
                  value={customDeadline}
                  onChange={(e) => setCustomDeadline(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 font-mono focus:bg-white focus:outline-none focus:border-slate-400"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <button
                onClick={() => setCurrentStep(2)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-medium"
              >
                Back
              </button>
              <button
                onClick={() => setCurrentStep(4)}
                className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs flex items-center gap-2 transition-all shadow-sm"
              >
                <span>Review & Confirm</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: Summary & Confirm Dispatch */}
        {currentStep === 4 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Step 4: Dispatch Summary & Authorization
              </span>
              <span className="text-xs text-slate-500">Verify details prior to issuing task</span>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Selected SOP</span>
                <span className="font-bold text-slate-900">
                  [{selectedSopObj?.code}] {tr(selectedSopObj?.title)}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">{t('dispatch.assignedTo')}</span>
                <span className="font-bold text-slate-900">
                  {selectedStaffObj?.fullName} ({t(`role.${selectedStaffObj?.role}`, selectedStaffObj?.role)})
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">{t('common.store')}</span>
                <span className="font-bold text-slate-900">{tr(stores.find((s) => s._id === selectedStoreId)?.name || '—')}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Completion Window</span>
                <span className="font-bold font-mono text-slate-900">{customDeadline} Minutes</span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <button
                onClick={() => setCurrentStep(3)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-medium"
              >
                Back
              </button>
              <button
                disabled={submitting}
                onClick={handleDispatch}
                className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-2 shadow-sm transition-all disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>{submitting ? 'Dispatching Task...' : 'Confirm & Dispatch Task'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Dispatch History Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
            Recent Task Dispatches ({historyTasks.length})
          </span>
          <span className="text-xs text-slate-500">Live operational assignment history</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50/80 text-slate-500 font-semibold border-b border-slate-100">
                <th className="py-3 px-4">Task</th>
                <th className="py-3 px-4">Assignee</th>
                <th className="py-3 px-4">Store</th>
                <th className="py-3 px-4">Dispatched At</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Priority</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {historyTasks.slice(0, 8).map((task) => (
                <tr key={task._id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 px-4 font-semibold text-slate-900">
                    <div>{tr(task.title)}</div>
                    <span className="text-[10px] text-slate-400 font-mono">{tr(task.category)}</span>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-medium text-slate-900">{task.assignedUserId?.fullName}</div>
                    <span className="text-[10px] text-slate-500">{t(`role.${task.assignedUserId?.role}`, task.assignedUserId?.role || '')}</span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-600">{tr(task.storeId?.name || '—')}</td>
                  <td className="py-3.5 px-4 text-slate-500 font-mono">
                    {new Date(task.timestamps.assignedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}{' '}
                    {new Date(task.timestamps.assignedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusBadge status={task.status} isOverdue={task.isOverdue} />
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        task.priority === 'CRITICAL'
                          ? 'bg-rose-50 text-rose-700'
                          : task.priority === 'HIGH'
                          ? 'bg-amber-50 text-amber-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {task.priority}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
