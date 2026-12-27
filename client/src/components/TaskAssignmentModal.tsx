import React, { useState, useEffect } from 'react';
import { SOPDefinition, Store } from '../types';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { X, Send, UserCheck, Building, Clock, BookOpen } from 'lucide-react';

import { canAssignTo } from '../auth/access-control';

interface Props {
  onClose: () => void;
  onAssigned: () => void;
}

export const TaskAssignmentModal: React.FC<Props> = ({ onClose, onAssigned }) => {
  const { user } = useAuth();
  const [sops, setSops] = useState<SOPDefinition[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [selectedStoreId, setSelectedStoreId] = useState<string>('');
  const [selectedSopId, setSelectedSopId] = useState('');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [customDeadline, setCustomDeadline] = useState(25);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const filterStaff = (list: any[]) => {
    // CRITICAL: Filter out Super Admin accounts
    return (list || []).filter((s) => s.role !== 'SUPER_ADMIN' && s.role !== 'OWNER_COO');
  };

  useEffect(() => {
    async function loadData() {
      try {
        const [sopRes, storeRes] = await Promise.all([
          api.getSOPs(),
          api.getStores(),
        ]);
        if (sopRes.success) setSops(sopRes.sops);
        if (storeRes.success && storeRes.stores.length > 0) {
          setStores(storeRes.stores);
          const initialStore = user?.store?._id || storeRes.stores[0]._id;
          setSelectedStoreId(initialStore);
          const staffRes = await api.getAssignableStaff(initialStore);
          if (staffRes.success) setStaff(filterStaff(staffRes.staff));
        } else {
          const staffRes = await api.getAssignableStaff();
          if (staffRes.success) setStaff(filterStaff(staffRes.staff));
        }
      } catch (e: any) {
        setError(e.message);
      }
    }
    loadData();
  }, [user]);

  const handleStoreChange = async (storeId: string) => {
    setSelectedStoreId(storeId);
    setSelectedUserId('');
    try {
      const staffRes = await api.getAssignableStaff(storeId);
      if (staffRes.success) setStaff(filterStaff(staffRes.staff));
    } catch (e: any) {
      setError(e.message);
    }
  };

  const handleUserChange = (userId: string) => {
    setSelectedUserId(userId);
    const selected = staff.find((u) => u._id === userId);
    if (selected?.storeId?._id) {
      setSelectedStoreId(selected.storeId._id);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSopId || !selectedUserId) {
      setError('Please select both an SOP template and a retail employee.');
      return;
    }

    const selectedUserObj = staff.find((u) => u._id === selectedUserId);
    const assignCheck = canAssignTo(user, selectedUserObj);
    if (!assignCheck.allowed) {
      setError(assignCheck.reason || 'Assignment not allowed.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const storeIdToSend = selectedStoreId || selectedUserObj?.storeId?._id || user?.store?._id || (stores[0] ? stores[0]._id : undefined);

      await api.assignTask({
        sopDefinitionId: selectedSopId,
        assignedUserId: selectedUserId,
        storeId: storeIdToSend,
        departmentId: selectedUserObj?.departmentId?._id,
        customCompletionMinutes: customDeadline,
      });
      onAssigned();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Assignment failed');
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-50 text-amber-700 border border-amber-200">
              <UserCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">Dispatch Operational SOP</h3>
              <p className="text-[11px] text-slate-500">Assign a standardized procedure to showroom floor staff</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 text-xs">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800">
              {error}
            </div>
          )}

          {/* Target Store Selection */}
          {stores.length > 1 && (
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 flex items-center gap-1.5">
                <Building className="w-3.5 h-3.5 text-amber-600" />
                <span>Showroom Branch Store</span>
              </label>
              <select
                value={selectedStoreId}
                onChange={(e) => handleStoreChange(e.target.value)}
                className="w-full bg-slate-50/70 border border-slate-200 rounded-xl p-3 text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 transition-all"
                required
              >
                {stores.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name} ({s.storeCode})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* SOP Template Selection */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-amber-600" />
              <span>Standard Operating Procedure (SOP)</span>
            </label>
            <select
              value={selectedSopId}
              onChange={(e) => setSelectedSopId(e.target.value)}
              className="w-full bg-slate-50/70 border border-slate-200 rounded-xl p-3 text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 transition-all"
              required
            >
              <option value="">-- Choose Standard Operating Procedure --</option>
              {sops.map((sop) => (
                <option key={sop._id} value={sop._id}>
                  [{sop.category}] {sop.title} ({sop.priority})
                </option>
              ))}
            </select>
          </div>

          {/* Assignee Selection */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="font-semibold text-slate-700 flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-amber-600" />
                <span>Assign to Staff Member</span>
              </label>
              <span className="text-[10px] text-amber-700 font-semibold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                Floor Staff Only
              </span>
            </div>
            <select
              value={selectedUserId}
              onChange={(e) => handleUserChange(e.target.value)}
              className="w-full bg-slate-50/70 border border-slate-200 rounded-xl p-3 text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 transition-all"
              required
            >
              <option value="">-- Choose Floor Associate / Supervisor / Store Manager --</option>
              {staff
                .filter((u) => !['SUPER_ADMIN', 'OWNER_COO'].includes(u.role))
                .map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.fullName} ({u.employeeId}) • {u.role}
                  </option>
                ))}
            </select>
            <span className="text-[11px] text-slate-500 block">
              * Super Admin & Owner/COO roles manage and approve tasks, and are not assigned floor tasks.
            </span>
          </div>

          {/* Target Deadline */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-600" />
              <span>Target Completion Deadline (Minutes from now)</span>
            </label>
            <input
              type="number"
              min={5}
              max={180}
              value={customDeadline}
              onChange={(e) => setCustomDeadline(Number(e.target.value))}
              className="w-full bg-slate-50/70 border border-slate-200 rounded-xl p-3 text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-mono text-sm transition-all"
            />
            <span className="text-[11px] text-slate-500">
              Escalation notification is sent if task is not completed within this timeframe.
            </span>
          </div>

          {/* Actions */}
          <div className="pt-4 border-t border-slate-100 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:text-slate-900 hover:bg-slate-100 text-xs font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20 flex items-center gap-2 transition-all disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submitting ? 'Dispatching...' : 'Dispatch Task'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
