import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Store as StoreIcon, LogOut, CheckCircle, Clock } from 'lucide-react';

interface Props {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Navbar: React.FC<Props> = ({ activeTab, setActiveTab }) => {
  const { user, logout, toggleShift } = useAuth();

  return (
    <header className="sticky top-0 z-40 bg-[#07110F]/95 backdrop-blur-md border-b border-[#1B3630]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo & Store */}
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-3">
              {/* Official AVANI Logo Circular Emblem with Gold Border */}
              <div className="relative group cursor-pointer" onClick={() => setActiveTab('overview')}>
                <img
                  src="/avani-logo.jpg"
                  alt="AVANI Logo"
                  className="w-10 h-10 rounded-full object-cover border-2 border-[#D4AF37] shadow-[0_0_12px_rgba(212,175,55,0.35)] transition-transform group-hover:scale-105"
                />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-serif tracking-widest text-[#F3E5AB] text-lg font-bold">AVANI</span>
                  <span className="text-[10px] uppercase tracking-widest px-2 py-0.5 rounded-full bg-[#0B1715] text-[#D4AF37] border border-[#1B3630] font-semibold">
                    RETAIL OPERATIONS
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <StoreIcon className="w-3 h-3 text-[#D4AF37]" />
                  <span>{user?.store?.name || 'Flagship Banjara Hills'}</span>
                </div>
              </div>
            </div>

            {/* Navigation Tabs */}
            <nav className="hidden md:flex items-center gap-1.5 ml-4">
              <button
                onClick={() => setActiveTab('overview')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  activeTab === 'overview'
                    ? 'bg-[#122421] text-[#F3E5AB] border border-[#D4AF37]/50 shadow-md'
                    : 'text-slate-400 hover:text-white hover:bg-[#0B1715]'
                }`}
              >
                Operations Hub
              </button>
              <button
                onClick={() => setActiveTab('my-tasks')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  activeTab === 'my-tasks'
                    ? 'bg-[#122421] text-[#F3E5AB] border border-[#D4AF37]/50 shadow-md'
                    : 'text-slate-400 hover:text-white hover:bg-[#0B1715]'
                }`}
              >
                My Tasks
              </button>
              <button
                onClick={() => setActiveTab('sops')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  activeTab === 'sops'
                    ? 'bg-[#122421] text-[#F3E5AB] border border-[#D4AF37]/50 shadow-md'
                    : 'text-slate-400 hover:text-white hover:bg-[#0B1715]'
                }`}
              >
                SOP Library
              </button>
            </nav>
          </div>

          {/* User Controls & Profile */}
          <div className="flex items-center gap-3">
            {/* Shift Clock-in Pill */}
            <button
              onClick={toggleShift}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                user?.currentShift?.isClockedIn
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/25'
                  : 'bg-[#0B1715] text-slate-400 border-[#1B3630] hover:text-white hover:border-[#D4AF37]/50'
              }`}
              title="Toggle Shift Attendance"
            >
              {user?.currentShift?.isClockedIn ? (
                <>
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                  <span>On Shift</span>
                </>
              ) : (
                <>
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>Clock In</span>
                </>
              )}
            </button>

            {/* Authenticated User Profile Pill */}
            <div className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl bg-[#0B1715] border border-[#1B3630] text-xs">
              <div className="w-2 h-2 rounded-full bg-[#D4AF37]" />
              <div className="text-left">
                <div className="font-semibold text-white flex items-center gap-1.5">
                  <span>{user?.fullName}</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#07110F] text-[#D4AF37] border border-[#1B3630] font-mono">
                    {user?.role}
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 leading-none mt-0.5">{user?.email}</div>
              </div>
            </div>

            {/* Logout button */}
            <button
              onClick={logout}
              className="p-2.5 rounded-xl bg-[#0B1715] hover:bg-[#122421] border border-[#1B3630] text-slate-400 hover:text-white transition-colors"
              title="Log out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Mobile navigation bar */}
      <div className="md:hidden flex items-center justify-around border-t border-[#1B3630] bg-[#07110F] px-2 py-2">
        <button
          onClick={() => setActiveTab('overview')}
          className={`flex-1 py-1.5 text-xs font-semibold text-center rounded-lg ${
            activeTab === 'overview' ? 'bg-[#122421] text-[#F3E5AB] border border-[#D4AF37]/50' : 'text-slate-400'
          }`}
        >
          Operations
        </button>
        <button
          onClick={() => setActiveTab('my-tasks')}
          className={`flex-1 py-1.5 text-xs font-semibold text-center rounded-lg ${
            activeTab === 'my-tasks' ? 'bg-[#122421] text-[#F3E5AB] border border-[#D4AF37]/50' : 'text-slate-400'
          }`}
        >
          My Tasks
        </button>
        <button
          onClick={() => setActiveTab('sops')}
          className={`flex-1 py-1.5 text-xs font-semibold text-center rounded-lg ${
            activeTab === 'sops' ? 'bg-[#122421] text-[#F3E5AB] border border-[#D4AF37]/50' : 'text-slate-400'
          }`}
        >
          SOPs
        </button>
      </div>
    </header>
  );
};
