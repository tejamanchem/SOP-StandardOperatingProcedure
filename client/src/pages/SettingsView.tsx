import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { api, resolveAssetUrl } from '../api';
import {
  Shield,
  User as UserIcon,
  Clock,
  CheckCircle,
  Bell,
  Building,
  Key,
  Lock,
  Layers,
  Store,
  Camera,
  UploadCloud,
  Trash2,
  Save,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  FileText,
  Sliders,
} from 'lucide-react';

interface Props {
  initialTab?: 'profile' | 'security' | 'notifications' | 'roles' | 'rules';
}

export const SettingsView: React.FC<Props> = ({ initialTab = 'profile' }) => {
  const { t, tr } = useLanguage();
  const { user, toggleShift, updateUser, refreshUser } = useAuth();
  const [activeTab, setActiveTab] = useState<'profile' | 'security' | 'notifications' | 'roles' | 'rules'>(initialTab);

  // Profile Edit State
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [jobTitle, setJobTitle] = useState(user?.jobTitle || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');

  // UI state
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Notification Preferences State
  const [notifPrefs, setNotifPrefs] = useState({
    taskAssigned: user?.notificationPreferences?.taskAssigned ?? true,
    taskDueSoon: user?.notificationPreferences?.taskDueSoon ?? true,
    taskOverdue: user?.notificationPreferences?.taskOverdue ?? true,
    submissionReviews: user?.notificationPreferences?.submissionReviews ?? true,
    emailAlerts: user?.notificationPreferences?.emailAlerts ?? false,
  });

  useEffect(() => {
    if (user) {
      setFullName(user.fullName || '');
      setEmail(user.email || '');
      setPhone(user.phone || '');
      setJobTitle(user.jobTitle || '');
      setAvatarUrl(user.avatarUrl || '');
      if (user.notificationPreferences) {
        setNotifPrefs({
          taskAssigned: user.notificationPreferences.taskAssigned ?? true,
          taskDueSoon: user.notificationPreferences.taskDueSoon ?? true,
          taskOverdue: user.notificationPreferences.taskOverdue ?? true,
          submissionReviews: user.notificationPreferences.submissionReviews ?? true,
          emailAlerts: user.notificationPreferences.emailAlerts ?? false,
        });
      }
    }
  }, [user]);

  // Handle Photo Upload
  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];

    // Validate type and size
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid image file (JPEG, PNG, or WebP).');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Profile photograph must not exceed 5MB.');
      return;
    }

    setUploadingPhoto(true);
    setErrorMsg('');
    try {
      const res = await api.uploadAvatar(file);
      if (res.success) {
        setAvatarUrl(res.avatarUrl);
        updateUser({ avatarUrl: res.avatarUrl });
        setSuccessMsg('Profile photograph updated successfully.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to upload photograph');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleRemovePhoto = async () => {
    if (!window.confirm('Remove profile photograph and return to default avatar?')) return;
    setSaving(true);
    try {
      await api.updateProfile({ avatarUrl: '' });
      setAvatarUrl('');
      updateUser({ avatarUrl: '' });
      setSuccessMsg('Profile photograph removed.');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to remove photograph');
    } finally {
      setSaving(false);
    }
  };

  // Handle Profile Save
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!fullName.trim()) {
      setErrorMsg('Full name is required.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setErrorMsg('Please provide a valid institutional email address.');
      return;
    }

    setSaving(true);
    try {
      const res = await api.updateProfile({
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        jobTitle: jobTitle.trim(),
      });

      if (res.success) {
        updateUser(res.user);
        setSuccessMsg('Personal profile saved successfully.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  // Handle Reset Profile
  const handleResetProfile = () => {
    if (!window.confirm('Discard all unsaved edits and restore saved profile information?')) return;
    setFullName(user?.fullName || '');
    setEmail(user?.email || '');
    setPhone(user?.phone || '');
    setJobTitle(user?.jobTitle || '');
    setErrorMsg('');
    setSuccessMsg('Profile values reset to saved record.');
  };

  // Save Notification Preferences
  const handleSaveNotifPrefs = async () => {
    setSaving(true);
    setErrorMsg('');
    try {
      const res = await api.updateProfile({
        notificationPreferences: notifPrefs,
      });
      if (res.success) {
        updateUser({ notificationPreferences: notifPrefs });
        setSuccessMsg('Notification preferences saved successfully.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save notification preferences');
    } finally {
      setSaving(false);
    }
  };

  const isExecutive = user?.role === 'SUPER_ADMIN' || user?.role === 'OWNER_COO';

  const permissionsMatrix = [
    {
      feature: 'Task Assignment & Dispatch',
      superAdmin: 'Dispatch to Store Managers, Floor Associates, Employees (Never assigned tasks)',
      storeManager: 'Dispatch within assigned store to Floor Associates & Employees',
      floorAssociate: 'Dispatch within department/team to Employees',
      employee: 'No dispatch rights (Task recipient only)',
    },
    {
      feature: 'Task Execution & Receipt',
      superAdmin: 'PROHIBITED (Tasks can NEVER be assigned to Super Admin)',
      storeManager: 'Eligible for store-level tasks',
      floorAssociate: 'Executes department-level tasks',
      employee: 'Primary operational executor',
    },
    {
      feature: 'Submission Review & Approval',
      superAdmin: 'EXCLUSIVE AUTHORITY (Approve, Reject with remarks, Resubmit)',
      storeManager: 'View Store Submissions (No approval/rejection authority)',
      floorAssociate: 'View Team Submissions (No approval/rejection authority)',
      employee: 'Submit Photo & Checklist Evidence',
    },
    {
      feature: 'Task Monitoring Desk',
      superAdmin: 'Global Organization-wide Oversight',
      storeManager: 'Assigned Store Tasks',
      floorAssociate: 'Assigned Department / Team Tasks',
      employee: 'Personal Assigned Queue Only',
    },
    {
      feature: 'Analytics & Compliance',
      superAdmin: 'All Stores & Enterprise Metrics',
      storeManager: 'Assigned Showroom Performance',
      floorAssociate: 'Department Task Completion Rates',
      employee: 'Personal Shift Summary',
    },
    {
      feature: 'SOP Catalog & Authoring',
      superAdmin: 'Full Access (Create, Edit, Publish, Archive)',
      storeManager: 'View Store SOPs',
      floorAssociate: 'View Department SOPs',
      employee: 'View Operational Checklists',
    },
    {
      feature: 'User & Role Governance',
      superAdmin: 'Full Control (Create users, assign roles, change scope)',
      storeManager: 'View Assigned Store Staff',
      floorAssociate: 'View Team Staff',
      employee: 'Personal Profile Only (Immutable Role)',
    },
    {
      feature: 'ERP Integration & Policies',
      superAdmin: 'Full Access (Webhooks, API keys, sync triggers)',
      storeManager: 'No Access',
      floorAssociate: 'No Access',
      employee: 'No Access',
    },
  ];

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Page Header */}
      <div>
        <h2 className="text-xl font-bold text-slate-900">Settings & Profile Governance</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Manage your personal profile, credentials, notifications, and institutional role governance.
        </p>
      </div>

      {/* Tabs Bar */}
      <div className="flex items-center gap-2 border-b border-slate-200 overflow-x-auto pb-1 text-xs">
        <button
          onClick={() => setActiveTab('profile')}
          className={`px-4 py-2 font-bold rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
            activeTab === 'profile'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <UserIcon className="w-4 h-4" />
          <span>My Profile</span>
        </button>

        <button
          onClick={() => setActiveTab('security')}
          className={`px-4 py-2 font-bold rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
            activeTab === 'security'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Lock className="w-4 h-4" />
          <span>Security & Shift</span>
        </button>

        <button
          onClick={() => setActiveTab('notifications')}
          className={`px-4 py-2 font-bold rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
            activeTab === 'notifications'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Bell className="w-4 h-4" />
          <span>Notification Preferences</span>
        </button>

        <button
          onClick={() => setActiveTab('roles')}
          className={`px-4 py-2 font-bold rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
            activeTab === 'roles'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Shield className="w-4 h-4" />
          <span>Roles & Permissions</span>
        </button>

        {isExecutive && (
          <button
            onClick={() => setActiveTab('rules')}
            className={`px-4 py-2 font-bold rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
              activeTab === 'rules'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>Application Rules</span>
          </button>
        )}
      </div>

      {/* Alerts */}
      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg('')} className="text-emerald-700 font-bold">
            ✕
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg('')} className="text-rose-700 font-bold">
            ✕
          </button>
        </div>
      )}

      {/* SECTION 1: MY PROFILE */}
      {activeTab === 'profile' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-6">
          {/* Profile Photo Area */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 pb-6 border-b border-slate-100">
            <div className="flex items-center gap-4">
              <div className="relative group">
                {avatarUrl ? (
                  <img
                    src={resolveAssetUrl(avatarUrl)}
                    alt={fullName}
                    className="w-20 h-20 rounded-full object-cover border-2 border-indigo-200 shadow-sm"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-full bg-slate-900 text-[#D4AF37] font-bold text-2xl flex items-center justify-center border-2 border-[#D4AF37] shadow-sm">
                    {fullName.charAt(0) || 'U'}
                  </div>
                )}

                <button
                  onClick={() => fileInputRef.current?.click()}
                  title="Upload profile photo"
                  className="absolute bottom-0 right-0 p-1.5 rounded-full bg-indigo-600 text-white hover:bg-indigo-700 transition-colors shadow-xs"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
              </div>

              <div>
                <h3 className="font-bold text-slate-900 text-base">{fullName}</h3>
                <p className="text-xs text-slate-500 font-mono mt-0.5">
                  {user?.role} • ID: {user?.employeeId}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  JPG, PNG or WebP image under 5MB.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handlePhotoSelect}
                accept="image/*"
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingPhoto}
                className="px-3.5 py-2 border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <UploadCloud className="w-3.5 h-3.5 text-slate-500" />
                <span>{uploadingPhoto ? 'Uploading...' : 'Upload Photo'}</span>
              </button>

              {avatarUrl && (
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  className="px-3 py-2 border border-rose-200 hover:bg-rose-50 text-rose-600 rounded-xl text-xs font-semibold flex items-center gap-1 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              )}
            </div>
          </div>

          {/* Profile Edit Form */}
          <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Full Name */}
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Full Name *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500 transition-all"
                />
              </div>

              {/* Email Address */}
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Institutional Email Address *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500 transition-all"
                />
              </div>

              {/* Phone Number */}
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Contact Phone Number</label>
                <input
                  type="text"
                  placeholder="+91 98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500 transition-all"
                />
              </div>

              {/* Job Title */}
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Operational Job Title</label>
                <input
                  type="text"
                  placeholder="e.g. Senior Floor Associate / Supervisor"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500 transition-all"
                />
              </div>
            </div>

            {/* Read-Only Organizational Fields (Security enforcement) */}
            <div className="pt-4 border-t border-slate-100">
              <h4 className="font-bold text-slate-800 text-xs mb-3">
                Organizational Assignment (Managed by Administrator)
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[11px] text-slate-400 block font-medium">System Role</span>
                  <span className="font-bold font-mono text-slate-800 text-xs mt-0.5 block">
                    {user?.role ? t(`role.${user.role}`, user.role) : ''}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[11px] text-slate-400 block font-medium">{t('profile.store')}</span>
                  <span className="font-bold text-slate-800 text-xs mt-0.5 block">
                    {user?.store?.name ? tr(user.store.name) : '—'}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[11px] text-slate-400 block font-medium">{t('profile.department')}</span>
                  <span className="font-bold text-slate-800 text-xs mt-0.5 block">
                    {tr(user?.department?.name || 'Showroom Operations')}
                  </span>
                </div>
              </div>
              <p className="text-[11px] text-slate-400 mt-2">
                * Roles, branch stores, and department permissions cannot be altered via personal profile settings.
              </p>
            </div>

            {/* Form Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={handleResetProfile}
                className="flex items-center gap-1.5 px-3.5 py-2 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl font-semibold transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset to Saved</span>
              </button>

              <div className="flex items-center gap-2.5">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold shadow-xs flex items-center gap-2 transition-all disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>{saving ? 'Saving...' : 'Save Profile Changes'}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* SECTION 2: SECURITY & SHIFT ATTENDANCE */}
      {activeTab === 'security' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-6">
          <div className="pb-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Shift Attendance Verification</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Digital clock-in tracking required for assigned retail SOP execution.
              </p>
            </div>

            <button
              onClick={toggleShift}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                user?.currentShift?.isClockedIn
                  ? 'bg-emerald-600 text-white shadow-xs hover:bg-emerald-700'
                  : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>
                {user?.currentShift?.isClockedIn ? 'Clock Out Shift' : 'Clock In Shift'}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <span className="font-semibold text-slate-700 block">Shift Status</span>
              <div className="flex items-center gap-2">
                <span
                  className={`w-3 h-3 rounded-full ${
                    user?.currentShift?.isClockedIn ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'
                  }`}
                />
                <span className="font-bold text-slate-900 text-sm">
                  {user?.currentShift?.isClockedIn ? 'Currently on Active Shift' : 'Shift Inactive'}
                </span>
              </div>
              {user?.currentShift?.clockInTime && (
                <p className="text-[11px] text-slate-500 font-mono">
                  Clocked in at:{' '}
                  {new Date(user.currentShift.clockInTime).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              )}
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <span className="font-semibold text-slate-700 block">Session & Security</span>
              <p className="text-slate-600 text-xs">
                Encrypted JWT session issued with RBAC claims. Active for 7 days.
              </p>
              <span className="font-mono text-[10px] text-slate-400 bg-white px-2 py-0.5 rounded border border-slate-200 inline-block">
                Token: SHA-256 Verified
              </span>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: NOTIFICATION PREFERENCES */}
      {activeTab === 'notifications' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-6">
          <div className="pb-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">In-App Notification Preferences</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Customize operational alerts and automated reminders for your account.
              </p>
            </div>
            <button
              onClick={handleSaveNotifPrefs}
              disabled={saving}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-xs shadow-xs transition-colors"
            >
              {saving ? 'Saving...' : 'Save Preferences'}
            </button>
          </div>

          <div className="space-y-4 text-xs">
            {/* Task Assigned */}
            <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-slate-50/60">
              <div>
                <h4 className="font-bold text-slate-900">Task Assignment Alerts</h4>
                <p className="text-slate-500 text-[11px] mt-0.5">
                  Receive immediate notifications whenever a new SOP task is dispatched to you.
                </p>
              </div>
              <input
                type="checkbox"
                checked={notifPrefs.taskAssigned}
                onChange={(e) =>
                  setNotifPrefs({ ...notifPrefs, taskAssigned: e.target.checked })
                }
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 cursor-pointer"
              />
            </div>

            {/* Task Due Soon */}
            <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-slate-50/60">
              <div>
                <h4 className="font-bold text-slate-900">Task Due Soon Reminders</h4>
                <p className="text-slate-500 text-[11px] mt-0.5">
                  Automated reminder notification 30 minutes before task SLA deadline.
                </p>
              </div>
              <input
                type="checkbox"
                checked={notifPrefs.taskDueSoon}
                onChange={(e) =>
                  setNotifPrefs({ ...notifPrefs, taskDueSoon: e.target.checked })
                }
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 cursor-pointer"
              />
            </div>

            {/* Task Overdue */}
            <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-slate-50/60">
              <div>
                <h4 className="font-bold text-slate-900">Overdue Task Escalation Alerts</h4>
                <p className="text-slate-500 text-[11px] mt-0.5">
                  Critical alerts when tasks breach completion deadlines.
                </p>
              </div>
              <input
                type="checkbox"
                checked={notifPrefs.taskOverdue}
                onChange={(e) =>
                  setNotifPrefs({ ...notifPrefs, taskOverdue: e.target.checked })
                }
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 cursor-pointer"
              />
            </div>

            {/* Submission Reviews */}
            <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-slate-50/60">
              <div>
                <h4 className="font-bold text-slate-900">Management Approval & Review Verdicts</h4>
                <p className="text-slate-500 text-[11px] mt-0.5">
                  Get notified when your submissions are approved, rejected, or require resubmission.
                </p>
              </div>
              <input
                type="checkbox"
                checked={notifPrefs.submissionReviews}
                onChange={(e) =>
                  setNotifPrefs({ ...notifPrefs, submissionReviews: e.target.checked })
                }
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 cursor-pointer"
              />
            </div>

            {/* Email Alerts */}
            <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-slate-50/60">
              <div>
                <h4 className="font-bold text-slate-900">Daily Digest Email Notifications</h4>
                <p className="text-slate-500 text-[11px] mt-0.5">
                  Consolidated daily summary of overdue tasks and pending submissions sent to your institutional email.
                </p>
              </div>
              <input
                type="checkbox"
                checked={notifPrefs.emailAlerts}
                onChange={(e) =>
                  setNotifPrefs({ ...notifPrefs, emailAlerts: e.target.checked })
                }
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}

      {/* SECTION 4: ROLES & PERMISSIONS MATRIX */}
      {activeTab === 'roles' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Role-Based Access Control (RBAC) Governance</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Strict 4-tier hierarchical access rules governing retail operations.
            </p>
          </div>

          {/* Governance Notice Banners */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5">
              <Shield className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <h5 className="font-bold text-amber-900">Task Assignment Prohibition</h5>
                <p className="text-amber-800 text-[11px] mt-0.5">
                  Tasks can <strong>never</strong> be assigned to Super Admin accounts by any user, including other Super Admins. The system rejects such assignments automatically.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-indigo-700 shrink-0 mt-0.5" />
              <div>
                <h5 className="font-bold text-indigo-900">Exclusive Approval Authority</h5>
                <p className="text-indigo-800 text-[11px] mt-0.5">
                  Only <strong>Super Admin</strong> holds the authority to approve, reject (with mandatory reason), or request resubmission for task evidence.
                </p>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <th className="py-3 px-3">Platform Module</th>
                  <th className="py-3 px-3">Super Admin</th>
                  <th className="py-3 px-3">Store Manager</th>
                  <th className="py-3 px-3">Floor Associate</th>
                  <th className="py-3 px-3">Employee</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {permissionsMatrix.map((row, i) => (
                  <tr key={i} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-3 font-bold text-slate-900">{row.feature}</td>
                    <td className="py-3 px-3">
                      <span className="font-mono text-[11px] text-indigo-700 font-semibold bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200 inline-block">
                        {row.superAdmin}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className="font-mono text-[11px] text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200 inline-block">
                        {row.storeManager}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className="font-mono text-[11px] text-sky-700 bg-sky-50 px-2 py-0.5 rounded border border-sky-200 inline-block">
                        {row.floorAssociate}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className="font-mono text-[11px] text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200 inline-block">
                        {row.employee}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SECTION 5: APPLICATION RULES */}
      {activeTab === 'rules' && isExecutive && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Operational SLA & Escalation Rules</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Governing compliance thresholds and automated escalation policies.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <span className="font-bold text-slate-800 block">SLA Acknowledgment Window</span>
              <p className="text-slate-600">
                Staff must acknowledge assigned tasks within <strong>10 minutes</strong>. Tasks exceeding this window are flagged as overdue.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <span className="font-bold text-slate-800 block">Default Execution Window</span>
              <p className="text-slate-600">
                Standard tasks must be submitted within <strong>30 minutes</strong> unless customized during dispatch.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <span className="font-bold text-slate-800 block">Store Compliance Target</span>
              <p className="text-slate-600">
                Showrooms achieving below <strong>90% compliance</strong> trigger automated regional management alerts.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <span className="font-bold text-slate-800 block">Executive Review Authority</span>
              <p className="text-slate-600">
                Super Admin and Owner/COO retain instant 1-click manual sign-off authority across all tasks.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
