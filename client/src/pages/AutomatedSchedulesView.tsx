import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { SOPDefinition, Store } from '../types';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  CalendarClock,
  Plus,
  Play,
  Pause,
  Trash2,
  Pencil,
  Users,
  Clock,
  CheckCircle2,
  AlertCircle,
  X,
  RefreshCw,
  Timer,
  Building,
  Search,
  ShieldCheck,
  Loader2,
} from 'lucide-react';

interface AutomatedScheduleItem {
  _id: string;
  name: string;
  sopDefinitionId: {
    _id: string;
    code: string;
    title: string;
    category: string;
    priority: string;
  };
  storeId: {
    _id: string;
    name: string;
    storeCode: string;
  };
  assignedUserIds: Array<{
    _id: string;
    fullName: string;
    email: string;
    role: string;
    employeeId: string;
  }>;
  runTime: string;
  timezone: string;
  daysOfWeek: number[];
  ackDeadlineMinutes: number;
  completionDeadlineMinutes: number;
  priority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  isActive: boolean;
  lastRunDate?: string;
  lastRunAt?: string;
  lastRunCreatedCount?: number;
}

const DAY_LABELS = [
  { id: 0, short: 'Sun' },
  { id: 1, short: 'Mon' },
  { id: 2, short: 'Tue' },
  { id: 3, short: 'Wed' },
  { id: 4, short: 'Thu' },
  { id: 5, short: 'Fri' },
  { id: 6, short: 'Sat' },
];

export const AutomatedSchedulesView: React.FC = () => {
  const { user } = useAuth();
  const { t, tr } = useLanguage();

  const [schedules, setSchedules] = useState<AutomatedScheduleItem[]>([]);
  const [sops, setSops] = useState<SOPDefinition[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Create / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [sopId, setSopId] = useState('');
  const [storeId, setStoreId] = useState('');
  const [customName, setCustomName] = useState('');
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [staffSearch, setStaffSearch] = useState('');
  const [runTime, setRunTime] = useState('09:00');
  const [durationMins, setDurationMins] = useState(60);
  const [ackMins, setAckMins] = useState(15);
  const [priority, setPriority] = useState<'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'>('HIGH');
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const filterAssignable = (list: any[]) =>
    (list || []).filter((u) => u.role !== 'SUPER_ADMIN' && u.role !== 'OWNER_COO');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [schedRes, sopRes, storeRes] = await Promise.all([
        api.getSchedules(),
        api.getSOPs(),
        api.getStores(),
      ]);
      if (schedRes.success) setSchedules(schedRes.schedules || []);
      if (sopRes.success) setSops(sopRes.sops || []);
      if (storeRes.success && storeRes.stores?.length > 0) {
        setStores(storeRes.stores);
        const defaultStore = user?.store?._id || storeRes.stores[0]._id;
        setStoreId((prev) => prev || defaultStore);
        const staffRes = await api.getAssignableStaff(defaultStore);
        if (staffRes.success) setStaff(filterAssignable(staffRes.staff));
      }
    } catch (e: any) {
      setFeedback({ type: 'error', text: e.message || 'Failed to load schedules' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [user]);

  const handleStoreChange = async (nextStoreId: string) => {
    setStoreId(nextStoreId);
    setSelectedUserIds([]);
    try {
      const res = await api.getAssignableStaff(nextStoreId);
      if (res.success) setStaff(filterAssignable(res.staff));
    } catch (e) {
      console.error(e);
    }
  };

  const openCreateModal = async () => {
    setEditingId(null);
    setSopId(sops[0]?._id || '');
    const defaultStore = user?.store?._id || stores[0]?._id || '';
    setStoreId(defaultStore);
    setCustomName('');
    setSelectedUserIds([]);
    setStaffSearch('');
    setRunTime('09:00');
    setDurationMins(60);
    setAckMins(15);
    setPriority('HIGH');
    setDaysOfWeek([0, 1, 2, 3, 4, 5, 6]);
    setIsActive(true);
    setFeedback(null);
    if (defaultStore) {
      try {
        const res = await api.getAssignableStaff(defaultStore);
        if (res.success) setStaff(filterAssignable(res.staff));
      } catch {}
    }
    setModalOpen(true);
  };

  const openEditModal = async (item: AutomatedScheduleItem) => {
    setEditingId(item._id);
    setSopId(item.sopDefinitionId?._id || '');
    setStoreId(item.storeId?._id || '');
    setCustomName(item.name || '');
    setSelectedUserIds((item.assignedUserIds || []).map((u) => u._id));
    setStaffSearch('');
    setRunTime(item.runTime || '09:00');
    setDurationMins(item.completionDeadlineMinutes || 60);
    setAckMins(item.ackDeadlineMinutes || 15);
    setPriority(item.priority || 'HIGH');
    setDaysOfWeek(item.daysOfWeek?.length ? item.daysOfWeek : [0, 1, 2, 3, 4, 5, 6]);
    setIsActive(item.isActive);
    setFeedback(null);
    if (item.storeId?._id) {
      try {
        const res = await api.getAssignableStaff(item.storeId._id);
        if (res.success) setStaff(filterAssignable(res.staff));
      } catch {}
    }
    setModalOpen(true);
  };

  const toggleUserSelection = (uid: string) => {
    setSelectedUserIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const toggleDay = (day: number) => {
    setDaysOfWeek((prev) => {
      if (prev.includes(day)) {
        return prev.length > 1 ? prev.filter((d) => d !== day) : prev;
      }
      return [...prev, day].sort((a, b) => a - b);
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sopId || !storeId) {
      setFeedback({ type: 'error', text: 'Please select an SOP and store.' });
      return;
    }
    if (selectedUserIds.length === 0) {
      setFeedback({ type: 'error', text: 'Please select at least one employee.' });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      const payload = {
        sopDefinitionId: sopId,
        storeId,
        name: customName.trim() || undefined,
        assignedUserIds: selectedUserIds,
        runTime,
        daysOfWeek,
        completionDeadlineMinutes: durationMins,
        ackDeadlineMinutes: ackMins,
        priority,
        isActive,
      };
      if (editingId) {
        await api.updateSchedule(editingId, payload);
        setFeedback({ type: 'success', text: t('sched.updatedToast', 'Automated schedule updated!') });
      } else {
        await api.createSchedule(payload);
        setFeedback({ type: 'success', text: t('sched.createdToast', 'Daily automated SOP schedule created!') });
      }
      setModalOpen(false);
      await loadAll();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Could not save schedule' });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item: AutomatedScheduleItem) => {
    setBusyId(item._id);
    try {
      await api.toggleSchedule(item._id);
      setSchedules((prev) =>
        prev.map((s) => (s._id === item._id ? { ...s, isActive: !s.isActive } : s))
      );
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Failed to update schedule' });
    } finally {
      setBusyId(null);
    }
  };

  const handleRunNow = async (item: AutomatedScheduleItem) => {
    if (!window.confirm(`Run "${item.name}" now and assign tasks to ${item.assignedUserIds.length} employee(s)?`)) {
      return;
    }
    setBusyId(item._id);
    setFeedback(null);
    try {
      const res = await api.runScheduleNow(item._id);
      setFeedback({ type: 'success', text: res.message || 'Dispatched successfully!' });
      await loadAll();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Failed to run schedule' });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: AutomatedScheduleItem) => {
    if (!window.confirm(`Delete automated schedule "${item.name}"?`)) return;
    setBusyId(item._id);
    setFeedback(null);
    try {
      await api.deleteSchedule(item._id);
      setSchedules((prev) => prev.filter((s) => s._id !== item._id));
      setFeedback({ type: 'success', text: t('sched.deletedToast', 'Schedule deleted.') });
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Failed to delete schedule' });
    } finally {
      setBusyId(null);
    }
  };

  const formatDays = (days: number[]) => {
    if (!days || days.length === 7) return t('sched.everyDay', 'Daily (Every day)');
    if (days.length === 6 && !days.includes(0)) return 'Mon–Sat';
    if (days.length === 5 && !days.includes(0) && !days.includes(6)) return 'Mon–Fri';
    return days.map((d) => DAY_LABELS.find((x) => x.id === d)?.short).filter(Boolean).join(', ');
  };

  const filteredSchedules = schedules.filter((s) => {
    const q = search.toLowerCase();
    return (
      (s.name || '').toLowerCase().includes(q) ||
      (s.sopDefinitionId?.title || '').toLowerCase().includes(q) ||
      (s.sopDefinitionId?.code || '').toLowerCase().includes(q) ||
      (s.storeId?.name || '').toLowerCase().includes(q)
    );
  });

  const activeCount = schedules.filter((s) => s.isActive).length;
  const pausedCount = schedules.length - activeCount;
  const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  const dispatchedToday = schedules
    .filter((s) => s.lastRunDate === todayStr)
    .reduce((acc, s) => acc + (s.lastRunCreatedCount || 0), 0);

  const visibleStaff = staff.filter((u) => {
    const q = staffSearch.toLowerCase();
    return (
      (u.fullName || '').toLowerCase().includes(q) ||
      (u.role || '').toLowerCase().includes(q) ||
      (u.departmentId?.name || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <CalendarClock className="w-5 h-5 text-indigo-600" />
            <span>{t('sched.title', 'Automated Daily SOPs')}</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {t('sched.subtitle', 'Automatically assign daily SOP tasks to selected employees at a fixed time (IST) with custom duration.')}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={loadAll}
            className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors"
            title={t('refresh')}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-indigo-600' : ''}`} />
          </button>
          <button
            onClick={openCreateModal}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs shadow-sm transition-all"
          >
            <Plus className="w-4 h-4 text-[#D4AF37]" />
            <span>{t('sched.create', 'New Daily Schedule')}</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl text-xs flex items-center justify-between gap-2 border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="font-bold opacity-70 hover:opacity-100">
            ✕
          </button>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">{t('sched.total', 'Total Schedules')}</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{schedules.length}</div>
        </div>
        <div className="bg-white border border-emerald-200 rounded-2xl p-4 shadow-xs bg-emerald-50/20">
          <div className="text-xs font-semibold text-emerald-800">{t('sched.active', 'Active Daily')}</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">{activeCount}</div>
        </div>
        <div className="bg-white border border-amber-200 rounded-2xl p-4 shadow-xs bg-amber-50/20">
          <div className="text-xs font-semibold text-amber-800">{t('sched.paused', 'Paused')}</div>
          <div className="text-2xl font-bold text-amber-700 mt-1">{pausedCount}</div>
        </div>
        <div className="bg-white border border-indigo-200 rounded-2xl p-4 shadow-xs bg-indigo-50/20">
          <div className="text-xs font-semibold text-indigo-800">{t('sched.dispatchedToday', 'Dispatched Today')}</div>
          <div className="text-2xl font-bold text-indigo-700 mt-1">{dispatchedToday}</div>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
            {t('sched.listTitle', 'Daily Run Schedules')} ({filteredSchedules.length})
          </span>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('sched.searchPlaceholder', 'Search schedule, SOP...')}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs focus:bg-white focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50/80 text-slate-500 font-semibold border-b border-slate-100">
                <th className="py-3 px-4">SOP / Schedule</th>
                <th className="py-3 px-4">{t('common.store')}</th>
                <th className="py-3 px-4">Employees</th>
                <th className="py-3 px-4">Daily Time (IST)</th>
                <th className="py-3 px-4">Duration</th>
                <th className="py-3 px-4">Last Run</th>
                <th className="py-3 px-4">{t('common.status')}</th>
                <th className="py-3 px-4 text-right">{t('sop.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    {t('loading')}
                  </td>
                </tr>
              ) : filteredSchedules.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-14 text-center text-slate-400">
                    <CalendarClock className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <div className="font-semibold text-slate-600">
                      {t('sched.emptyTitle', 'No automated daily SOP schedules yet')}
                    </div>
                    <p className="text-xs mt-0.5">
                      {t('sched.emptySub', 'Click "New Daily Schedule" to automatically assign an SOP every day at a set time.')}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredSchedules.map((item) => (
                  <tr key={item._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 max-w-xs">
                      <div className="font-bold text-slate-900 truncate">{tr(item.name)}</div>
                      <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                        {item.sopDefinitionId?.code} · {tr(item.sopDefinitionId?.category)} · {tr(item.priority)}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {tr(item.storeId?.name || '—')}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                        <Users className="w-3.5 h-3.5 text-indigo-600" />
                        <span>{item.assignedUserIds?.length || 0}</span>
                      </div>
                      <div className="text-[10px] text-slate-500 truncate max-w-[180px]">
                        {(item.assignedUserIds || []).map((u) => u.fullName).join(', ')}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-800 font-mono font-bold text-xs">
                        <Clock className="w-3 h-3" />
                        {item.runTime}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">{formatDays(item.daysOfWeek)}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono whitespace-nowrap">
                      <div className="inline-flex items-center gap-1 text-slate-800 font-semibold">
                        <Timer className="w-3.5 h-3.5 text-amber-600" />
                        {item.completionDeadlineMinutes} {t('sop.mins')}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-[11px] font-mono text-slate-500 whitespace-nowrap">
                      {item.lastRunAt ? (
                        <div>
                          <div>{new Date(item.lastRunAt).toLocaleDateString()}</div>
                          <div className="text-emerald-700 font-semibold">
                            {item.lastRunCreatedCount ?? 0} task(s)
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-400">Pending</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        disabled={busyId === item._id}
                        onClick={() => handleToggleActive(item)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border transition-colors ${
                          item.isActive
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                            : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                        }`}
                      >
                        {item.isActive ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                        {item.isActive ? 'ACTIVE' : 'PAUSED'}
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={busyId === item._id}
                          onClick={() => handleRunNow(item)}
                          title="Run now (test dispatch immediately)"
                          className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-50"
                        >
                          <Play className="w-3 h-3" />
                          <span>Run Now</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          title={t('edit')}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={busyId === item._id}
                          onClick={() => handleDelete(item)}
                          title={t('delete')}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {editingId ? 'Edit Daily Automated SOP' : 'Create Daily Automated SOP'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tasks are created and pushed automatically at the selected time every day (IST).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-4 text-xs max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700">SOP Template *</label>
                  <select
                    required
                    value={sopId}
                    onChange={(e) => setSopId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="">Select SOP...</option>
                    {sops.map((s) => (
                      <option key={s._id} value={s._id}>
                        [{s.code}] {tr(s.title)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700 flex items-center gap-1">
                    <Building className="w-3.5 h-3.5 text-slate-400" />
                    <span>{t('common.store')} *</span>
                  </label>
                  <select
                    required
                    value={storeId}
                    onChange={(e) => handleStoreChange(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
                  >
                    {stores.map((s) => (
                      <option key={s._id} value={s._id}>
                        {tr(s.name)} ({s.storeCode})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700">Schedule Label (optional)</label>
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Defaults to selected SOP title"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700">Daily Run Time (IST) *</label>
                  <input
                    type="time"
                    required
                    value={runTime}
                    onChange={(e) => setRunTime(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700">Duration (Minutes) *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={1440}
                    value={durationMins}
                    onChange={(e) => setDurationMins(Math.max(1, Number(e.target.value)))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
                  />
                  <div className="flex gap-1 pt-0.5">
                    {[15, 30, 60, 120].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setDurationMins(m)}
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                          durationMins === m
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        {m}m
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700">{t('common.priorityLabel')}</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="CRITICAL">{tr('CRITICAL')}</option>
                    <option value="HIGH">{tr('HIGH')}</option>
                    <option value="MEDIUM">{tr('MEDIUM')}</option>
                    <option value="LOW">{tr('LOW')}</option>
                  </select>
                </div>
              </div>

              {/* Days of Week */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-slate-700">Run Days</label>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setDaysOfWeek([0, 1, 2, 3, 4, 5, 6])}
                      className="text-[10px] font-semibold text-indigo-600 hover:underline"
                    >
                      Every Day
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                      type="button"
                      onClick={() => setDaysOfWeek([1, 2, 3, 4, 5, 6])}
                      className="text-[10px] font-semibold text-indigo-600 hover:underline"
                    >
                      Mon–Sat
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {DAY_LABELS.map((d) => {
                    const active = daysOfWeek.includes(d.id);
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => toggleDay(d.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                          active
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {d.short}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Multi-select Employees */}
              <div className="space-y-2">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <label className="font-semibold text-slate-700">
                    Assign To Employees ({selectedUserIds.length} selected) *
                  </label>
                  <div className="flex items-center gap-2 text-[10px]">
                    <button
                      type="button"
                      onClick={() => setSelectedUserIds(staff.map((u) => u._id || u.id))}
                      className="font-semibold text-indigo-600 hover:underline"
                    >
                      Select All
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                      type="button"
                      onClick={() => setSelectedUserIds([])}
                      className="font-semibold text-slate-500 hover:underline"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('dispatch.superAdminExcluded')}</span>
                </div>

                <input
                  type="text"
                  value={staffSearch}
                  onChange={(e) => setStaffSearch(e.target.value)}
                  placeholder="Filter staff by name or role..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs focus:bg-white focus:outline-none focus:border-indigo-500"
                />

                <div className="max-h-44 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {visibleStaff.length === 0 ? (
                    <div className="p-4 text-center text-slate-400">No eligible employees found.</div>
                  ) : (
                    visibleStaff.map((u) => {
                      const uid = u._id || u.id;
                      const checked = selectedUserIds.includes(uid);
                      return (
                        <label
                          key={uid}
                          className={`flex items-center justify-between gap-3 px-3 py-2.5 cursor-pointer transition-colors ${
                            checked ? 'bg-indigo-50/70' : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleUserSelection(uid)}
                              className="w-4 h-4 rounded text-indigo-600 border-slate-300"
                            />
                            <div className="min-w-0">
                              <div className="font-semibold text-slate-900 truncate">{u.fullName}</div>
                              <div className="text-[10px] text-slate-500 truncate">
                                {t(`role.${u.role}`, u.role)}
                                {u.departmentId?.name ? ` · ${tr(u.departmentId.name)}` : ''}
                              </div>
                            </div>
                          </div>
                          <span className="text-[10px] font-mono text-slate-400 shrink-0">{u.employeeId}</span>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="w-4 h-4 rounded text-emerald-600"
                  />
                  <span>Enable daily automatic run immediately</span>
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50"
                  >
                    {t('cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{editingId ? t('saveChanges') : t('sched.create', 'Create Schedule')}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
