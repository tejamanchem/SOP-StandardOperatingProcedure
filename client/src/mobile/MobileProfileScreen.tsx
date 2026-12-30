import React, { useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { api, resolveAssetUrl } from '../api';
import { getInitials } from './mobileTypes';
import { sendTestAlertNotification } from './nativeNotifications';
import { Camera, Lock, LogOut, Loader2, Pencil, Trash2, X, Mail, Phone, Briefcase, User as UserIcon } from 'lucide-react';

interface Props {
  onToast: (msg: string) => void;
}

export const MobileProfileScreen: React.FC<Props> = ({ onToast }) => {
  const { user, logout, updateUser } = useAuth();
  const { t, tr } = useLanguage();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [jobTitle, setJobTitle] = useState(user?.jobTitle || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');

  const openEditSheet = () => {
    setFullName(user?.fullName || '');
    setEmail(user?.email || '');
    setPhone(user?.phone || '');
    setJobTitle(user?.jobTitle || '');
    setProfileError('');
    setEditOpen(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setProfileError(t('profile.nameReq'));
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setProfileError(t('profile.validEmail'));
      return;
    }
    setSavingProfile(true);
    setProfileError('');
    try {
      const res = await api.updateProfile({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        jobTitle: jobTitle.trim(),
      });
      if (res.success) {
        updateUser({
          fullName: res.user?.fullName ?? fullName.trim(),
          email: res.user?.email ?? email.trim(),
          phone: res.user?.phone ?? phone.trim(),
          jobTitle: res.user?.jobTitle ?? jobTitle.trim(),
        });
        setEditOpen(false);
        onToast(t('profile.updatedToast'));
      }
    } catch (err: any) {
      setProfileError(err.message || 'Could not update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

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
      onToast(t('profile.prefUpdated'));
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
        onToast(t('profile.photoUpdated'));
      }
    } catch (err: any) {
      onToast(err.message || 'Upload failed');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleRemoveAvatar = async () => {
    setUploading(true);
    try {
      await api.updateProfile({ avatarUrl: '' });
      updateUser({ avatarUrl: '' });
      onToast(t('profile.photoRemoved'));
    } catch (err: any) {
      onToast(err.message || 'Could not remove photo');
    } finally {
      setUploading(false);
    }
  };

  const roleLabel = user?.role ? t(`role.${user.role}`, user.role) : '';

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
        aria-label={label}
      >
        <span className="w-5 h-5 rounded-full bg-white shadow" />
      </button>
    </div>
  );

  return (
    <div className="pb-28">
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
            {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-4 h-4" />}
          </button>
          <input ref={fileRef} type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
        </div>
        <div className="text-base font-bold mt-3">{user?.fullName}</div>
        <div className="text-xs text-blue-200 mt-0.5">{user?.email}</div>
        <span className="mt-2 px-3 py-1 rounded-full text-xs font-bold bg-white/15 border border-white/20">
          {roleLabel} · {user?.employeeId}
        </span>

        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={openEditSheet}
            className="px-3.5 py-1.5 rounded-full bg-white text-slate-900 text-xs font-bold flex items-center gap-1.5 active:scale-95 shadow-sm"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>{t('profile.editProfile')}</span>
          </button>
          {user?.avatarUrl && (
            <button
              type="button"
              disabled={uploading}
              onClick={handleRemoveAvatar}
              className="px-3 py-1.5 rounded-full bg-white/15 border border-white/25 text-white text-xs font-semibold flex items-center gap-1 active:scale-95"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{t('profile.removePhoto')}</span>
            </button>
          )}
        </div>
      </div>

      <div className="px-4 -mt-5 space-y-3.5">
        {/* Language Selector Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-2.5">
          <div className="text-xs font-bold text-slate-800">{t('selectLanguage')}</div>
          <LanguageSwitcher variant="light" className="w-full justify-between" />
        </div>

        {/* Personal Info */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-800">{t('profile.personalDetails')}</span>
            <button type="button" onClick={openEditSheet} className="font-semibold text-indigo-600">
              {t('profile.update')}
            </button>
          </div>
          <div className="space-y-2 text-slate-700">
            <div className="flex items-center gap-2.5">
              <UserIcon className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="truncate font-medium">{user?.fullName}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="truncate">{user?.email}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="truncate">{user?.phone || t('profile.addPhone')}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Briefcase className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="truncate">{user?.jobTitle ? tr(user.jobTitle) : roleLabel}</span>
            </div>
          </div>
        </div>

        {/* Read-only RBAC Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">{t('profile.assignedScope')}</span>
            <span className="inline-flex items-center gap-1 text-xs text-slate-400">
              <Lock className="w-3 h-3" /> {t('profile.adminManaged')}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <div className="text-slate-400">{t('profile.store')}</div>
              <div className="font-bold text-slate-800 mt-0.5 truncate">
                {user?.store?.name ? tr(user.store.name) : t('home.allStores')}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <div className="text-slate-400">{t('profile.department')}</div>
              <div className="font-bold text-slate-800 mt-0.5 truncate">
                {user?.department?.name ? tr(user.department.name) : t('home.showroomOps')}
              </div>
            </div>
          </div>
        </div>

        {/* Notification Preferences */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between mb-1">
            <div className="text-xs font-bold text-slate-800">{t('profile.pushAlerts')}</div>
            <button
              type="button"
              onClick={() => {
                sendTestAlertNotification().catch(() => {});
                onToast(t('profile.testAlertSent'));
              }}
              className="text-xs font-semibold text-indigo-600 active:opacity-70"
            >
              {t('profile.testSound')}
            </button>
          </div>
          {prefRow('taskAssigned', t('profile.prefAssigned'), t('profile.prefAssignedSub'))}
          {prefRow('taskDueSoon', t('profile.prefDueSoon'), t('profile.prefDueSoonSub'))}
          {prefRow('taskOverdue', t('profile.prefOverdue'), t('profile.prefOverdueSub'))}
          {prefRow('submissionReviews', t('profile.prefReviews'), t('profile.prefReviewsSub'))}
        </div>

        <button
          type="button"
          onClick={logout}
          className="w-full py-3.5 rounded-2xl bg-white border border-rose-200 text-rose-600 font-bold text-xs flex items-center justify-center gap-2 active:scale-[0.99]"
        >
          <LogOut className="w-4 h-4" />
          <span>{t('login.signOut')}</span>
        </button>

        <div className="text-center text-xs text-slate-400 pb-2">
          {t('appSubtitle')} · v1.0.0
        </div>
      </div>

      {editOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end" onClick={() => setEditOpen(false)}>
          <form
            onSubmit={handleSaveProfile}
            onClick={(e) => e.stopPropagation()}
            className="w-full bg-white rounded-t-[28px] p-5 space-y-3.5 max-h-[88vh] overflow-y-auto mobile-safe-bottom"
          >
            <div className="w-10 h-1 rounded-full bg-slate-300 mx-auto" />
            <div className="flex items-center justify-between">
              <div>
                <div className="text-base font-bold text-slate-900">{t('profile.editProfile')}</div>
                <div className="text-xs text-slate-500">{t('profile.editHint')}</div>
              </div>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {profileError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                {profileError}
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">{t('profile.fullName')}</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-3 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">{t('profile.workEmail')}</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-3 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">{t('profile.phone')}</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-3 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">{t('profile.jobTitle')}</label>
              <input
                type="text"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-3 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="flex-1 py-3 rounded-2xl border border-slate-200 text-xs font-bold text-slate-700"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                disabled={savingProfile}
                className="flex-1 py-3 rounded-2xl text-xs font-bold text-white flex items-center justify-center gap-1.5 disabled:opacity-60"
                style={{ background: '#4F46E5' }}
              >
                {savingProfile && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{savingProfile ? t('saving') : t('saveChanges')}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
