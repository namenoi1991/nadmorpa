import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AppLanguage,
  LANGUAGE_MAP,
  LanguageOption,
  SUPPORTED_LANGUAGES,
  TRANSLATIONS,
  Translations,
} from './translations';
import { AppointmentStatus } from '../types/appointment';

const STORAGE_KEY = 'samudnadmor_lang';

function isSupportedLanguage(value: unknown): value is AppLanguage {
  return (
    value === 'th' ||
    value === 'zh' ||
    value === 'en' ||
    value === 'ja' ||
    value === 'ko' ||
    value === 'ru'
  );
}

function loadSavedLanguage(): AppLanguage {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (isSupportedLanguage(saved)) {
      return saved;
    }
  } catch {
    // Ignore localStorage access errors in restricted frames
  }
  return 'th';
}

interface LanguageContextValue {
  lang: AppLanguage;
  languageMeta: LanguageOption;
  setLang: (next: AppLanguage) => void;
  t: Translations;
  getStatusLabel: (status: AppointmentStatus) => string;
  supportedLanguages: LanguageOption[];
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<AppLanguage>(() => loadSavedLanguage());

  const setLang = useCallback((next: AppLanguage) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = LANGUAGE_MAP[lang].locale;
  }, [lang]);

  const value = useMemo<LanguageContextValue>(() => {
    const t = TRANSLATIONS[lang];
    return {
      lang,
      languageMeta: LANGUAGE_MAP[lang],
      setLang,
      t,
      getStatusLabel: (status: AppointmentStatus) => {
        if (status === 'completed') return t.statusCompleted;
        if (status === 'postponed') return t.statusPostponed;
        return t.statusPending;
      },
      supportedLanguages: SUPPORTED_LANGUAGES,
    };
  }, [lang, setLang]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return ctx;
}
