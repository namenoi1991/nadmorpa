import React, { useCallback, useEffect, useState } from 'react';
import { Globe, Loader2, RotateCcw } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { Appointment, TranslatedAppointmentFields } from '../types/appointment';
import {
  buildTranslationCacheKey,
  getCachedAppointmentTranslation,
  needsTranslationForLanguage,
  translateAppointmentContent,
} from '../utils/appointmentTranslation';

export interface AppointmentTranslationState {
  shouldShowButton: boolean;
  isTranslating: boolean;
  showTranslated: boolean;
  translated: TranslatedAppointmentFields | null;
  error: string | null;
  triggerTranslate: () => Promise<void>;
  toggleViewMode: () => void;
}

export function useAppointmentTranslation(
  appt: Appointment | null,
  patientFullName: string,
): AppointmentTranslationState {
  const { lang, t } = useLanguage();
  const [translated, setTranslated] = useState<TranslatedAppointmentFields | null>(null);
  const [showTranslated, setShowTranslated] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cacheKey = appt ? buildTranslationCacheKey(appt, patientFullName, lang) : '';

  // Reset active translation view when appointment content or target language changes,
  // while immediately recognizing if a cached translation already exists.
  useEffect(() => {
    if (!appt) {
      setTranslated(null);
      setShowTranslated(false);
      setError(null);
      return;
    }
    const cached = getCachedAppointmentTranslation(appt, patientFullName, lang);
    setTranslated(cached);
    setShowTranslated(false);
    setError(null);
  }, [cacheKey, appt, patientFullName, lang]);

  const shouldShowButton = appt
    ? needsTranslationForLanguage(appt, patientFullName, lang)
    : false;

  const triggerTranslate = useCallback(async () => {
    if (!appt || isTranslating) return;
    if (translated) {
      setShowTranslated(true);
      setError(null);
      return;
    }
    setIsTranslating(true);
    setError(null);
    try {
      const result = await translateAppointmentContent(appt, patientFullName, lang);
      setTranslated(result.data);
      setShowTranslated(true);
    } catch {
      setError(t.translationErrorToast);
    } finally {
      setIsTranslating(false);
    }
  }, [appt, isTranslating, translated, patientFullName, lang, t.translationErrorToast]);

  const toggleViewMode = useCallback(() => {
    if (translated) {
      setShowTranslated((prev) => !prev);
    } else {
      void triggerTranslate();
    }
  }, [translated, triggerTranslate]);

  return {
    shouldShowButton,
    isTranslating,
    showTranslated,
    translated,
    error,
    triggerTranslate,
    toggleViewMode,
  };
}

interface AppointmentTranslateControlProps {
  state: AppointmentTranslationState;
  compact?: boolean;
  stopPropagation?: boolean;
}

export const AppointmentTranslateControl: React.FC<AppointmentTranslateControlProps> = ({
  state,
  compact = false,
  stopPropagation = false,
}) => {
  const { t } = useLanguage();

  if (!state.shouldShowButton && !state.translated) {
    return null;
  }

  const handleClick = (e: React.MouseEvent) => {
    if (stopPropagation) {
      e.stopPropagation();
    }
    state.toggleViewMode();
  };

  if (state.showTranslated && state.translated) {
    return (
      <div
        onClick={stopPropagation ? (e) => e.stopPropagation() : undefined}
        className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border border-sky-200 bg-sky-50/90 text-sky-900 ${
          compact ? 'px-2.5 py-1.5 text-xs' : 'px-3.5 py-2.5 text-sm'
        }`}
      >
        <span className="inline-flex items-center gap-1.5 font-medium min-w-0">
          <Globe className="w-3.5 h-3.5 text-sky-600 shrink-0" />
          <span className="truncate">{t.showingTranslationBanner}</span>
        </span>
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-sky-300 bg-white text-sky-800 hover:bg-sky-100 font-semibold text-xs whitespace-nowrap shrink-0 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3 h-3 shrink-0" />
          {t.viewOriginalBtn}
        </button>
      </div>
    );
  }

  return (
    <div
      onClick={stopPropagation ? (e) => e.stopPropagation() : undefined}
      className="flex flex-col items-start gap-1"
    >
      <button
        type="button"
        disabled={state.isTranslating}
        onClick={handleClick}
        className={`inline-flex items-center gap-1.5 rounded-lg border font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
          compact
            ? 'px-2.5 py-1 text-xs border-sky-200 bg-sky-50/70 text-sky-800 hover:bg-sky-100'
            : 'px-3 py-1.5 text-xs sm:text-sm border-sky-200 bg-sky-50/80 text-sky-800 hover:bg-sky-100'
        }`}
      >
        {state.isTranslating ? (
          <>
            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            <span>{t.translatingBtn}</span>
          </>
        ) : (
          <>
            <Globe className="w-3.5 h-3.5 text-sky-600 shrink-0" />
            <span>{state.translated ? t.viewTranslationBtn : t.translateToTargetBtn}</span>
          </>
        )}
      </button>
      {state.error && <p className="text-xs text-rose-600">{state.error}</p>}
    </div>
  );
};
