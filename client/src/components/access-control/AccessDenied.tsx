import React from 'react';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ROLE_LABELS } from '../../auth/roles';

interface Props {
  requiredPermission?: string;
  onGoHome?: () => void;
}

export const AccessDenied: React.FC<Props> = ({ requiredPermission, onGoHome }) => {
  const { user } = useAuth();
  const roleTitle = user?.role ? (ROLE_LABELS[user.role] || user.role) : 'User';

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="bg-white border border-slate-200 rounded-3xl p-8 max-w-md w-full text-center shadow-lg space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200/60 shadow-xs">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <span className="text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
            HTTP 403 Forbidden
          </span>
          <h2 className="text-xl font-bold text-slate-900 mt-2">Access Denied</h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            Your current account role <strong className="text-slate-800">({roleTitle})</strong> does not have authorization to view or execute this screen.
          </p>
          {requiredPermission && (
            <p className="text-[11px] font-mono text-slate-400 bg-slate-50 py-1.5 px-3 rounded-lg border border-slate-200">
              Required: {requiredPermission}
            </p>
          )}
        </div>

        {onGoHome && (
          <button
            onClick={onGoHome}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#D4AF37]" />
            <span>Return to Permitted Workspace</span>
          </button>
        )}
      </div>
    </div>
  );
};
