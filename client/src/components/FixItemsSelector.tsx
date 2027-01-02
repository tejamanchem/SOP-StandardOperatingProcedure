import React from 'react';
import { ChecklistItem } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { Camera, CheckSquare, Square } from 'lucide-react';

interface Props {
  items: ChecklistItem[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  disabled?: boolean;
  label?: string;
}

export const FixItemsSelector: React.FC<Props> = ({
  items,
  selectedIds,
  onChange,
  disabled = false,
  label,
}) => {
  const { t, tr } = useLanguage();

  if (!items || items.length === 0) return null;

  const allSelected = selectedIds.length === items.length;

  const toggleItem = (id: string) => {
    if (disabled) return;
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((x) => x !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-800">
          {label || t('fix.selectItems', 'Select checklist items that need fixing *')}
          <span className="ml-1.5 text-[11px] font-mono text-amber-700">
            ({selectedIds.length}/{items.length})
          </span>
        </span>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChange(allSelected ? [] : items.map((i) => i.id))}
          className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 disabled:opacity-50"
        >
          {allSelected ? t('fix.clearAll', 'Clear') : t('fix.selectAll', 'Select All')}
        </button>
      </div>

      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
        {items.map((item) => {
          const checked = selectedIds.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              disabled={disabled}
              onClick={() => toggleItem(item.id)}
              className={`w-full text-left flex items-start gap-2.5 p-2.5 rounded-xl border text-xs transition-colors ${
                checked
                  ? 'bg-amber-50 border-amber-300 text-amber-950'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
              }`}
            >
              {checked ? (
                <CheckSquare className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              ) : (
                <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              )}
              <div className="flex-1 min-w-0">
                <span className="font-medium leading-snug block">{tr(item.text)}</span>
                {item.requiresPhoto && (
                  <span className="inline-flex items-center gap-1 text-[10px] text-indigo-600 font-semibold mt-0.5">
                    <Camera className="w-3 h-3" /> {t('photo', 'Photo')}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
