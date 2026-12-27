import React, { useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api, resolveAssetUrl } from '../api';
import { ROLE_LABELS } from '../auth/roles';
import { getInitials } from './mobileTypes';
import { Camera, Lock, LogOut, Loader2 } from 'lucide-react';

interface Props {
  onToast: (msg: string) => void;
}

export const MobileProfileScreen: React.FC<Props> = ({ onToast }) => {
  const { user, logout, updateUser } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const prefs = {
    taskAssigned: user?.notificationPreferences?.taskAssigned ?? true,
    taskDueSoon: user?.notificationPreferences?.taskDueSoon ?? true,
    taskOverdue: user?.notificationPreferences?.taskOverdue ?? true,
    submissionReviews: user?.notificationPreferences?.submissionReviews ?? true,
    emailAlerts: user?.notificationPreferences?.emailAlerts ?? false,
  };

  const handleTogglePref = async (key: keyof typeof prefs) => {
    const next = { ...prefs, [key]: !prefs[key] };
    updateUser({ notificationPreferences: next });
    try {
      await api.updateProfile({ notificationPreferences: next });
      onToast('Preference updated');
    } catch (err: any) {
      updateUser({ notificationPreferences: prefs });
      onToast(err.message || 'Could not save preference');
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await api.uploadAvatar(file);
      if (res.success) {
        updateUser({ avatarUrl: res.avatarUrl });
        onToast('Profile photo updated');
      }
    } catch (err: any) {
      onToast(err.message || 'Upload failed');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const roleLabel = user?.role ? ROLE_LABELS[user.role] || user.role : '';

  const prefRow = (key: keyof typeof prefs, label: string, sub: string) => (
    <div
      key={key}
      className="flex items-center justify-between py-3 border-b border-slate-100 last:border-b-0 gap-3"
    >
      <div className="min-w-0">
        <div className="text-xs font-semibold text-slate-800">{label}</div>
        <div className="text-xs text-slate-400">{sub}</div>
      </div>
      <button
        type="button"
        onClick={() => handleTogglePref(key)}
        className="w-11 h-6 rounded-full p-0.5 transition-colors flex items-center shrink-0"
        style={{
          background: prefs[key] ? '#4F46E5' : '#CBD5E1',
          justifyContent: prefs[key] ? 'flex-end' : 'flex-start',
        }}
        aria-label={`Toggle ${label}`}
      >
        <span className="w-5 h-5 rounded-full bg-white shadow" />
      </button>
    </div>
  );

  return (
    <div className="pb-28">
      {/* Header */}
      <div
        className="px-5 pt-6 pb-10 text-white rounded-b-[30px] flex flex-col items-center text-center mobile-safe-top"
        style={{ background: 'linear-gradient(155deg, #172554, #1E3A8A)' }}
      >
        <div className="relative">
          <div className="w-20 h-20 rounded-full overflow-hidden flex items-center justify-center text-2xl font-bold border-4 border-[#F5C451] bg-[#0F172A] text-[#F5C451] shadow-lg">
            {user?.avatarUrl ? (
              <img
                src={resolveAssetUrl(user.avatarUrl)}
                alt={user.fullName}
                className="w-full h-full object-cover"
              />
            ) : (
              getInitials(user?.fullName)
            )}
          </div>
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="absolute -bottom-0.5 -right-0.5 w-8 h-8 rounded-full bg-indigo-500 border-2 border-white flex items-center justify-center text-white active:scale-95"
            aria-label="Upload profile photo"
          >
            {uploading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Camera className="w-4 h-4" />
            )}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handleAvatarUpload}
            className="hidden"
          />
        </div>
        <div className="text-base font-bold mt-3">{user?.fullName}</div>
        <div className="text-xs text-blue-200 mt-0.5">{user?.email}</div>
        <span className="mt-2 px-3 py-1 rounded-full text-xs font-bold bg-white/15 border border-white/20">
          {roleLabel} · {user?.employeeId}
        </span>
      </div>

      <div className="px-4 -mt-5 space-y-3.5">
        {/* Read-only RBAC Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">Assigned Scope</span>
            <span className="inline-flex items-center gap-1 text-xs text-slate-400">
              <Lock className="w-3 h-3" /> Admin managed
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <div className="text-slate-400">Store</div>
              <div className="font-bold text-slate-800 mt-0.5 truncate">
                {user?.store?.name || 'All Stores (HQ)'}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <div className="text-slate-400">Department</div>
              <div className="font-bold text-slate-800 mt-0.5 truncate">
                {user?.department?.name || 'Showroom Ops'}
              </div>
            </div>
          </div>
        </div>

        {/* Notification Preferences */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs font-bold text-slate-800 mb-1">Notification Preferences</div>
          {prefRow('taskAssigned', 'Task Assigned', 'Instant alert on new dispatches')}
          {prefRow('taskDueSoon', 'Due Soon Reminders', '30 min before SLA deadline')}
          {prefRow('taskOverdue', 'Overdue Escalations', 'Critical breach warnings')}
          {prefRow('submissionReviews', 'Approval Verdicts', 'Approved / rejected feedback')}
        </div>

        <button
          type="button"
          onClick={logout}
          className="w-full py-3.5 rounded-2xl bg-white border border-rose-200 text-rose-600 font-bold text-xs flex items-center justify-center gap-2 active:scale-[0.99]"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>

        <div className="text-center text-xs text-slate-400 pb-2">
          AVANI SOP Mobile · v1.0.0
        </div>
      </div>
    </div>
  );
};
