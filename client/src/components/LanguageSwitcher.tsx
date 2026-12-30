import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { Globe } from 'lucide-react';

interface Props {
  variant?: 'light' | 'dark' | 'compact';
  className?: string;
}

export const LanguageSwitcher: React.FC<Props> = ({ variant = 'light', className = '' }) => {
  const { lang, setLang, options } = useLanguage();

  if (variant === 'compact') {
    return (
      <div
        className={`inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-xs ${className}`}
        role="group"
        aria-label="Language selector"
      >
        {options.map((opt) => {
          const active = lang === opt.code;
          return (
            <button
              key={opt.code}
              type="button"
              onClick={() => setLang(opt.code)}
              title={opt.englishName}
              className={`px-2 py-1 rounded-lg font-bold transition-all ${
                active
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {opt.shortLabel}
            </button>
          );
        })}
      </div>
    );
  }

  const isDark = variant === 'dark';

  return (
    <div
      className={`inline-flex items-center gap-1 rounded-2xl p-1 border ${
        isDark
          ? 'bg-white/10 border-white/20 text-white'
          : 'bg-slate-100 border-slate-200 text-slate-700'
      } ${className}`}
      role="group"
      aria-label="Language selector"
    >
      <Globe className={`w-3.5 h-3.5 ml-1.5 mr-0.5 shrink-0 ${isDark ? 'text-[#F5C451]' : 'text-indigo-600'}`} />
      {options.map((opt) => {
        const active = lang === opt.code;
        return (
          <button
            key={opt.code}
            type="button"
            onClick={() => setLang(opt.code)}
            className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all ${
              active
                ? isDark
                  ? 'bg-[#F5C451] text-slate-950 shadow-xs'
                  : 'bg-indigo-600 text-white shadow-xs'
                : isDark
                ? 'text-white/80 hover:text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {opt.nativeLabel}
          </button>
        );
      })}
    </div>
  );
};
