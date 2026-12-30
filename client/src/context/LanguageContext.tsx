import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { AppLanguage, LANGUAGE_OPTIONS, translations } from '../i18n/translations';
import { translateContent } from '../i18n/contentTranslations';

interface LanguageContextType {
  lang: AppLanguage;
  setLang: (lang: AppLanguage) => void;
  t: (key: string, fallback?: string) => string;
  tr: (text: string | undefined | null) => string;
  options: typeof LANGUAGE_OPTIONS;
}

const STORAGE_KEY = 'avani_lang';

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<AppLanguage>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'en' || saved === 'te' || saved === 'hi') return saved;
    } catch {
      // ignore storage issues
    }
    return 'en';
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  const setLang = useCallback((next: AppLanguage) => {
    setLangState(next);
  }, []);

  const t = useCallback(
    (key: string, fallback?: string): string => {
      return translations[lang]?.[key] ?? translations.en[key] ?? fallback ?? key;
    },
    [lang]
  );

  const tr = useCallback(
    (text: string | undefined | null): string => {
      return translateContent(text, lang);
    },
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, setLang, t, tr, options: LANGUAGE_OPTIONS }}>
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
