import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ShieldCheck, Eye, EyeOff, AlertCircle, Loader2 } from 'lucide-react';

export const MobileLoginScreen: React.FC = () => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Please enter your work email and password.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await login(email.trim(), password);
    } catch (err: any) {
      setError(err.message || 'Sign in failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-screen w-full flex flex-col justify-between px-6 py-10 text-white mobile-safe-top mobile-safe-bottom"
      style={{ background: 'linear-gradient(165deg, #172554 0%, #0F1A3D 60%, #0B1228 100%)' }}
    >
      <div className="pt-8 space-y-5">
        <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-[#F5C451] shadow-lg bg-[#0F172A]">
          <img
            src="/avani-logo.jpg"
            alt="AVANI"
            className="w-full h-full object-cover"
          />
        </div>
        <div>
          <div className="text-xs tracking-[0.22em] font-semibold uppercase text-[#F5C451]">
            AVANI Retail
          </div>
          <h1 className="text-3xl font-bold mt-1.5 leading-tight tracking-tight">
            Store Operations,
            <br />
            in your pocket.
          </h1>
          <p className="text-sm text-slate-300 mt-2.5 leading-relaxed">
            Complete SOP checklists, capture live photo evidence, and review showroom compliance anywhere.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl p-5 space-y-4 shadow-2xl text-slate-900 my-6"
      >
        {error && (
          <div className="flex items-start gap-2 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-600 block">Work Email</label>
          <input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@avani.com"
            className="w-full px-4 py-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-indigo-500 transition-colors"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-600 block">Password</label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full px-4 py-3.5 pr-12 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-indigo-500 transition-colors"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 active:text-slate-700"
              aria-label="Toggle password visibility"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3.5 rounded-2xl font-bold text-sm text-white shadow-lg active:scale-[0.98] transition-all disabled:opacity-60 flex items-center justify-center gap-2"
          style={{ background: '#4F46E5' }}
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{submitting ? 'Signing In...' : 'Sign In'}</span>
        </button>

        <div className="flex items-center justify-center gap-1.5 text-xs text-slate-500 pt-0.5">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Role-based encrypted session</span>
        </div>
      </form>

      <div className="text-center text-xs text-slate-400">
        AVANI SOP Mobile App · v1.0.0
      </div>
    </div>
  );
};
