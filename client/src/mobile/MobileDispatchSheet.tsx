import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { SOPDefinition } from '../types';
import { usePermissions } from '../hooks/usePermissions';
import { useLanguage } from '../context/LanguageContext';
import { X, Check, ShieldCheck, Loader2 } from 'lucide-react';

interface Props {
  onClose: () => void;
  onDispatched: () => void;
  onToast: (msg: string) => void;
}

export const MobileDispatchSheet: React.FC<Props> = ({ onClose, onDispatched, onToast }) => {
  const { canAssignTo } = usePermissions();
  const { t, tr } = useLanguage();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [sops, setSops] = useState<SOPDefinition[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [selectedSopId, setSelectedSopId] = useState('');
  const [selectedUserId, setSelectedUserId] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [sopRes, staffRes] = await Promise.all([
          api.getSOPs().catch(() => null),
          api.getAssignableStaff().catch(() => null),
        ]);
        if (!active) return;
        const sopList: SOPDefinition[] = sopRes?.sops || [];
        const rawStaff: any[] = staffRes?.staff || [];
        const eligible = rawStaff.filter(
          (u) => u.role !== 'SUPER_ADMIN' && u.role !== 'OWNER_COO' && canAssignTo(u).allowed
        );
        setSops(sopList);
        setStaff(eligible);
        if (sopList[0]) setSelectedSopId(sopList[0]._id);
        if (eligible[0]) setSelectedUserId(eligible[0]._id || eligible[0].id);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const chosenSop = sops.find((s) => s._id === selectedSopId);
  const chosenUser = staff.find((u) => (u._id || u.id) === selectedUserId);

  const handleConfirm = async () => {
    if (!chosenSop || !chosenUser) return;
    setSubmitting(true);
    try {
      await api.assignTask({
        sopDefinitionId: chosenSop._id,
        assignedUserId: chosenUser._id || chosenUser.id,
        storeId: chosenUser.storeId?._id || chosenUser.storeId,
        departmentId: chosenUser.departmentId?._id || chosenUser.departmentId,
      });
      onToast(`${t('dispatch.sentToast')} ${chosenUser.fullName.replace(/\(.*?\)/g, '').trim()}`);
      onDispatched();
      onClose();
    } catch (err: any) {
      onToast(err.message || 'Dispatch failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full bg-white rounded-t-[28px] p-5 space-y-4 max-h-[85vh] overflow-y-auto mobile-safe-bottom"
      >
        <div className="w-10 h-1 rounded-full bg-slate-300 mx-auto" />

        <div className="flex items-center justify-between">
          <div>
            <div className="text-base font-bold text-slate-900">{t('dispatch.title')}</div>
            <div className="text-xs text-slate-500">
              {t('dispatch.stepOf').replace('{step}', String(step))}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500"
            aria-label={t('close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-1.5 rounded-full"
              style={{ background: n <= step ? '#4F46E5' : '#E2E8F0' }}
            />
          ))}
        </div>

        {loading ? (
          <div className="py-10 flex items-center justify-center text-xs text-slate-400 gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> {t('dispatch.loading')}
          </div>
        ) : step === 1 ? (
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-700">{t('dispatch.step1')}</div>
            {sops.map((s) => {
              const active = s._id === selectedSopId;
              return (
                <button
                  key={s._id}
                  type="button"
                  onClick={() => setSelectedSopId(s._id)}
                  className="w-full text-left p-3 rounded-2xl border flex items-center justify-between gap-2"
                  style={{
                    borderColor: active ? '#4F46E5' : '#E2E8F0',
                    background: active ? '#EEF2FF' : '#FFFFFF',
                  }}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 truncate">{tr(s.title)}</div>
                    <div className="text-xs text-slate-500">
                      {s.code} · {tr(s.priority)}
                    </div>
                  </div>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-white border border-slate-200 shrink-0">
                    {tr(s.category)}
                  </span>
                </button>
              );
            })}
          </div>
        ) : step === 2 ? (
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-700">{t('dispatch.step2')}</div>
            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>{t('dispatch.superAdminExcluded')}</span>
            </div>
            {staff.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">
                {t('dispatch.noEligible')}
              </div>
            ) : (
              staff.map((u) => {
                const uid = u._id || u.id;
                const active = uid === selectedUserId;
                return (
                  <button
                    key={uid}
                    type="button"
                    onClick={() => setSelectedUserId(uid)}
                    className="w-full text-left p-3 rounded-2xl border flex items-center justify-between gap-2"
                    style={{
                      borderColor: active ? '#4F46E5' : '#E2E8F0',
                      background: active ? '#EEF2FF' : '#FFFFFF',
                    }}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">
                        {u.fullName?.replace(/\(.*?\)/g, '').trim()}
                      </div>
                      <div className="text-xs text-slate-500 truncate">
                        {t(`role.${u.role}`, u.role)}
                        {u.departmentId?.name ? ` · ${tr(u.departmentId.name)}` : ''}
                      </div>
                    </div>
                    {active && <Check className="w-4 h-4 text-indigo-600 shrink-0" strokeWidth={2.5} />}
                  </button>
                );
              })
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="text-xs font-bold text-slate-700">{t('dispatch.step3')}</div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
              <div className="flex justify-between gap-3">
                <span className="text-slate-500 shrink-0">{t('dispatch.sop')}</span>
                <span className="font-bold text-slate-900 text-right">{tr(chosenSop?.title)}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500 shrink-0">{t('dispatch.assignedTo')}</span>
                <span className="font-bold text-slate-900 text-right">
                  {chosenUser?.fullName?.replace(/\(.*?\)/g, '').trim()}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500 shrink-0">{t('dispatch.priority')}</span>
                <span className="font-bold text-indigo-700">{tr(chosenSop?.priority)}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500 shrink-0">{t('dispatch.alert')}</span>
                <span className="font-bold text-emerald-700">{t('dispatch.inAppNotifSent')}</span>
              </div>
            </div>
          </div>
        )}

        <div className="flex gap-2 pt-1">
          {step > 1 && (
            <button
              type="button"
              onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3)}
              className="px-4 py-3 rounded-2xl border border-slate-200 text-xs font-bold text-slate-700"
            >
              {t('back')}
            </button>
          )}
          <button
            type="button"
            disabled={loading || submitting || (step === 1 && !selectedSopId) || (step === 2 && !selectedUserId)}
            onClick={() => {
              if (step < 3) setStep((s) => (s + 1) as 1 | 2 | 3);
              else handleConfirm();
            }}
            className="flex-1 py-3 rounded-2xl text-xs font-bold text-white shadow-md disabled:opacity-50 flex items-center justify-center gap-2"
            style={{ background: '#4F46E5' }}
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>
              {step < 3 ? t('continue') : submitting ? t('dispatch.dispatching') : t('dispatch.dispatchNow')}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
