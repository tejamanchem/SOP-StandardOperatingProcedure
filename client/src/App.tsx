import React, { useState, useEffect } from 'react';
import { useAuth } from './context/AuthContext';
import { Sidebar, NavigationPage } from './components/Sidebar';
import { Header } from './components/Header';
import { AnalyticsView } from './pages/AnalyticsView';
import { TaskMonitoringView } from './pages/TaskMonitoringView';
import { SubmissionsView } from './pages/SubmissionsView';
import { MyTasksView } from './pages/MyTasksView';
import { DispatchTasksView } from './pages/DispatchTasksView';
import { AutomatedSchedulesView } from './pages/AutomatedSchedulesView';
import { SOPManagementView } from './pages/SOPManagementView';
import { StoresTeamsView } from './pages/StoresTeamsView';
import { IntegrationsView } from './pages/IntegrationsView';
import { SettingsView } from './pages/SettingsView';
import { NotificationsView } from './pages/NotificationsView';
import { TaskExecutionModal } from './components/TaskExecutionModal';
import { ReviewModal } from './components/ReviewModal';
import { TaskAssignmentModal } from './components/TaskAssignmentModal';
import { MessagesWidget } from './components/MessagesWidget';
import { TaskInstance } from './types';
import { api } from './api';
import { ArrowRight, Lock } from 'lucide-react';
import { ProtectedRoute } from './components/access-control/ProtectedRoute';
import { Permission } from './auth/permissions';
import { MobileApp } from './mobile/MobileApp';
import { isMobileApp } from './mobile/useIsMobileApp';
import { LanguageSwitcher } from './components/LanguageSwitcher';
import { useLanguage } from './context/LanguageContext';

export const AppContent: React.FC = () => {
  const { user, loading, login } = useAuth();
  const { t } = useLanguage();

  // Navigation & layout state
  const [activePage, setActivePage] = useState<NavigationPage>('analytics');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);

  // Live badge counts
  const [pendingReviewCount, setPendingReviewCount] = useState<number>(0);
  const [myActiveTasksCount, setMyActiveTasksCount] = useState<number>(0);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState<number>(0);

  // Deep-link state for dedicated views
  const [selectedTaskIdForMonitoring, setSelectedTaskIdForMonitoring] = useState<string | null>(null);
  const [selectedSubmissionId, setSelectedSubmissionId] = useState<string | null>(null);

  // Modals
  const [executingTask, setExecutingTask] = useState<TaskInstance | null>(null);
  const [reviewingTask, setReviewingTask] = useState<TaskInstance | null>(null);
  const [showAssignModal, setShowAssignModal] = useState<boolean>(false);
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);

  // Login form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  // Set initial page according to role
  useEffect(() => {
    if (user) {
      if (user.role === 'EMPLOYEE' || user.role === 'FLOOR_ASSOCIATE' || user.role === 'FLOOR_SUPERVISOR') {
        setActivePage('my-tasks');
      } else {
        setActivePage('analytics');
      }
    }
  }, [user]);

  // Load badge counts
  const loadBadgeCounts = async () => {
    if (!user) return;
    try {
      const [dashRes, myRes, notifRes] = await Promise.all([
        api.getDashboardMetrics().catch(() => null),
        api.getMyTasks().catch(() => null),
        api.getUnreadNotificationCount().catch(() => null),
      ]);

      if (dashRes?.success) {
        setPendingReviewCount(dashRes.metrics.pendingReview || 0);
      }
      if (myRes?.success) {
        const active = myRes.tasks.filter(
          (t: any) =>
            ['ASSIGNED', 'ACKNOWLEDGED', 'IN_PROGRESS', 'CORRECTION_REQUIRED'].includes(t.status) ||
            t.subStatus === 'fixNeeded'
        );
        setMyActiveTasksCount(active.length);
      }
      if (notifRes?.success) {
        setUnreadNotificationCount(notifRes.count || 0);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadBadgeCounts();
    const interval = setInterval(loadBadgeCounts, 20000);
    return () => clearInterval(interval);
  }, [user, refreshTrigger]);

  const handleManualLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError('');
    try {
      await login(email, password);
    } catch (err: any) {
      setLoginError(err.message || 'Login failed');
    } finally {
      setLoggingIn(false);
    }
  };

  const triggerRefresh = () => {
    setRefreshTrigger((prev) => prev + 1);
  };

  const navigateToTask = (taskId: string) => {
    setSelectedTaskIdForMonitoring(taskId);
    setActivePage('task-monitoring');
  };

  const navigateToSubmission = (submissionId: string) => {
    setSelectedSubmissionId(submissionId);
    setActivePage('submissions');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F7FB] flex items-center justify-center text-slate-400">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-2 border-slate-900 border-t-amber-400 rounded-full animate-spin" />
          <span className="text-xs font-mono tracking-widest uppercase text-slate-500">
            Initializing AVANI Operations Platform...
          </span>
        </div>
      </div>
    );
  }

  // Luxury Brand Login Screen
  if (!user) {
    return (
      <div className="min-h-screen bg-[#F5F7FB] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
        {/* Subtle Ambient Radial Halos */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[650px] h-[400px] bg-amber-100/50 blur-[140px] rounded-full pointer-events-none" />

        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center relative z-10">
          <div className="flex justify-center mb-5">
            <LanguageSwitcher variant="light" />
          </div>
          <div className="inline-block relative mb-4">
            <img
              src="/avani-logo.jpg"
              alt="AVANI Logo"
              className="w-20 h-20 rounded-full object-cover border-2 border-[#D4AF37] shadow-lg mx-auto"
            />
          </div>
          <h1 className="text-3xl font-serif tracking-widest text-slate-900 font-bold">{t('appName')}</h1>
          <p className="text-xs text-amber-800 font-mono tracking-widest uppercase mt-1 font-semibold">
            {t('appSubtitle')}
          </p>
          <p className="text-xs text-slate-500 mt-2 max-w-sm mx-auto">
            {t('login.webDesc')}
          </p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10">
          <div className="bg-white py-8 px-6 sm:px-8 shadow-xl border border-slate-200 rounded-3xl space-y-6">
            <div className="border-b border-slate-100 pb-3 text-center">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                {t('login.staffAuth')}
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5">{t('login.staffAuthSub')}</p>
            </div>

            <form onSubmit={handleManualLogin} className="space-y-4 text-xs">
              {loginError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700">
                  {loginError}
                </div>
              )}

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">{t('login.staffEmail')}</label>
                <input
                  type="email"
                  required
                  placeholder="name@avani.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 text-xs focus:bg-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">{t('login.accountPassword')}</label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 text-xs focus:bg-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <button
                type="submit"
                disabled={loggingIn}
                className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-md flex items-center justify-center gap-2 transition-all mt-2"
              >
                <span>{loggingIn ? t('login.authenticating') : t('login.signInPlatform')}</span>
                <ArrowRight className="w-4 h-4 text-[#D4AF37]" />
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F7FB] text-slate-900 flex">
      {/* Persistent Left Sidebar with Deep Navy Palette */}
      <Sidebar
        activePage={activePage}
        setActivePage={(page) => {
          setSelectedTaskIdForMonitoring(null);
          setSelectedSubmissionId(null);
          setActivePage(page);
        }}
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
        pendingReviewCount={pendingReviewCount}
        myActiveTasksCount={myActiveTasksCount}
        unreadNotificationCount={unreadNotificationCount}
      />

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col transition-all duration-300 min-w-0 ${
          sidebarCollapsed ? 'ml-20' : 'ml-64'
        }`}
      >
        {/* Top Header */}
        <Header
          activePage={activePage}
          onOpenDispatchModal={() => setShowAssignModal(true)}
          collapsed={sidebarCollapsed}
          unreadNotificationCount={unreadNotificationCount}
          onRefreshNotifications={loadBadgeCounts}
          onNavigateToPage={(page) => {
            setSelectedTaskIdForMonitoring(null);
            setSelectedSubmissionId(null);
            setActivePage(page);
          }}
          onNavigateToTask={navigateToTask}
          onNavigateToSubmission={navigateToSubmission}
        />

        {/* Page Content View Router */}
        <main className="flex-1 p-6 max-w-7xl w-full mx-auto">
          {activePage === 'analytics' && (
            <ProtectedRoute permission={Permission.VIEW_ANALYTICS_SCOPED} onGoHome={() => setActivePage('my-tasks')}>
              <AnalyticsView
                key={refreshTrigger}
                onNavigateToTasks={(filter) => {
                  setSelectedTaskIdForMonitoring(null);
                  setActivePage('task-monitoring');
                }}
                onNavigateToSubmissions={(filter) => {
                  setSelectedSubmissionId(null);
                  setActivePage('submissions');
                }}
              />
            </ProtectedRoute>
          )}

          {activePage === 'sop-management' && (
            <ProtectedRoute permission={Permission.CREATE_SOP} onGoHome={() => setActivePage('my-tasks')}>
              <SOPManagementView key={refreshTrigger} />
            </ProtectedRoute>
          )}

          {activePage === 'dispatch' && (
            <ProtectedRoute permission={Permission.DISPATCH_TO_EMPLOYEE} onGoHome={() => setActivePage('my-tasks')}>
              <DispatchTasksView key={refreshTrigger} />
            </ProtectedRoute>
          )}

          {activePage === 'automated-schedules' && (
            <ProtectedRoute permission={Permission.DISPATCH_TO_EMPLOYEE} onGoHome={() => setActivePage('my-tasks')}>
              <AutomatedSchedulesView key={refreshTrigger} />
            </ProtectedRoute>
          )}

          {activePage === 'task-monitoring' && (
            <ProtectedRoute permission={Permission.VIEW_SCOPED_TASKS} onGoHome={() => setActivePage('my-tasks')}>
              <TaskMonitoringView
                key={refreshTrigger}
                initialTaskId={selectedTaskIdForMonitoring}
                onOpenTaskModal={(task) => setExecutingTask(task)}
                onOpenReviewModal={(task) => setReviewingTask(task)}
                onOpenDispatchModal={() => setShowAssignModal(true)}
              />
            </ProtectedRoute>
          )}

          {activePage === 'submissions' && (
            <SubmissionsView
              key={refreshTrigger}
              initialSubmissionId={selectedSubmissionId}
            />
          )}

          {activePage === 'my-tasks' && (
            <MyTasksView
              key={refreshTrigger}
              onOpenTask={(task) => setExecutingTask(task)}
            />
          )}

          {activePage === 'notifications' && (
            <NotificationsView
              key={refreshTrigger}
              onNavigateToTask={navigateToTask}
              onNavigateToSubmission={navigateToSubmission}
              onRefreshCount={loadBadgeCounts}
            />
          )}

          {activePage === 'stores-teams' && (
            <ProtectedRoute permission={Permission.MANAGE_STORES} onGoHome={() => setActivePage('my-tasks')}>
              <StoresTeamsView key={refreshTrigger} />
            </ProtectedRoute>
          )}

          {activePage === 'integrations' && (
            <ProtectedRoute permission={Permission.MANAGE_GLOBAL_SETTINGS} onGoHome={() => setActivePage('my-tasks')}>
              <IntegrationsView key={refreshTrigger} />
            </ProtectedRoute>
          )}

          {activePage === 'settings' && <SettingsView key={refreshTrigger} />}
        </main>
      </div>

      {/* Task Execution Modal */}
      {executingTask && (
        <TaskExecutionModal
          task={executingTask}
          onClose={() => setExecutingTask(null)}
          onRefresh={triggerRefresh}
        />
      )}

      {/* Manager Review Modal */}
      {reviewingTask && (
        <ReviewModal
          task={reviewingTask}
          onClose={() => setReviewingTask(null)}
          onRefresh={triggerRefresh}
        />
      )}

      {/* Task Assignment Modal */}
      {showAssignModal && (
        <TaskAssignmentModal
          onClose={() => setShowAssignModal(false)}
          onAssigned={triggerRefresh}
        />
      )}

      {/* Floating Internal Messages & Free Voice Call Bubble */}
      <MessagesWidget />
    </div>
  );
};

export const App: React.FC = () => {
  return isMobileApp() ? <MobileApp /> : <AppContent />;
};
