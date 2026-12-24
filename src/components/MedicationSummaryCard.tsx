import React from 'react';
import { ExternalLink, Info, Loader2, RefreshCw, Search, Sparkles } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { getMedT } from '../i18n/medicationTranslations';
import { MedicationSummarySource } from '../types/medication';
import { buildGoogleMedicationSearchUrl } from '../utils/medicationUtils';

interface MedicationSummaryCardProps {
  medicationName: string;
  what: string;
  purpose: string;
  effects: string;
  precautions: string;
  summaryLang?: string;
  sources?: MedicationSummarySource[];
  loading?: boolean;
  error?: string | null;
  onRequestSummary?: () => void;
  compact?: boolean;
}

export const MedicationSummaryCard: React.FC<MedicationSummaryCardProps> = ({
  medicationName,
  what,
  purpose,
  effects,
  precautions,
  summaryLang,
  sources = [],
  loading = false,
  error = null,
  onRequestSummary,
  compact = false,
}) => {
  const { lang } = useLanguage();
  const mt = getMedT(lang);

  const hasSummary = Boolean(what || purpose || effects || precautions);
  const langMismatch = Boolean(hasSummary && summaryLang && summaryLang !== lang);
  const googleUrl = buildGoogleMedicationSearchUrl(medicationName, lang);

  return (
    <div
      className={`border border-slate-200 rounded-xl bg-slate-50/70 ${
        compact ? 'p-3.5 space-y-3' : 'p-4 space-y-3.5'
      }`}
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="w-4 h-4 text-teal-700 shrink-0" />
          <h4 className="text-xs font-bold text-slate-900">{mt.summaryCardTitle}</h4>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onRequestSummary && medicationName.trim().length > 0 && (
            <button
              type="button"
              disabled={loading}
              onClick={onRequestSummary}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {loading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>
                {loading
                  ? mt.summarizingBtn
                  : langMismatch
                    ? mt.regenerateSummaryBtn
                    : hasSummary
                      ? mt.regenerateSummaryBtn
                      : mt.generateSummaryBtn}
              </span>
            </button>
          )}

          {medicationName.trim().length > 0 && (
            <a
              href={googleUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors whitespace-nowrap"
            >
              <Search className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span>{mt.googleSearchBtn}</span>
              <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
            </a>
          )}
        </div>
      </div>

      {/* Loading State */}
      {loading && !hasSummary && (
        <div className="py-3 flex items-center gap-2 text-xs text-slate-600">
          <Loader2 className="w-4 h-4 animate-spin text-teal-700 shrink-0" />
          <span>{mt.summarizingBtn}</span>
        </div>
      )}

      {/* Error State */}
      {error && !loading && (
        <p role="alert" className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
          {error}
        </p>
      )}

      {/* Empty Hint */}
      {!loading && !hasSummary && !error && (
        <p className="text-xs text-slate-500 leading-relaxed">{mt.summaryEmptyHint}</p>
      )}

      {/* 4 Structured Sections */}
      {hasSummary && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs leading-relaxed">
          <div className="bg-white border border-slate-200/80 rounded-lg p-3 space-y-1">
            <p className="font-bold text-slate-900">{mt.summaryWhatTitle}</p>
            <p className="text-slate-700">{what || '—'}</p>
          </div>
          <div className="bg-white border border-slate-200/80 rounded-lg p-3 space-y-1">
            <p className="font-bold text-slate-900">{mt.summaryPurposeTitle}</p>
            <p className="text-slate-700">{purpose || '—'}</p>
          </div>
          <div className="bg-white border border-slate-200/80 rounded-lg p-3 space-y-1">
            <p className="font-bold text-slate-900">{mt.summaryEffectsTitle}</p>
            <p className="text-slate-700">{effects || '—'}</p>
          </div>
          <div className="bg-white border border-amber-200/90 rounded-lg p-3 space-y-1">
            <p className="font-bold text-amber-900">{mt.summaryPrecautionsTitle}</p>
            <p className="text-slate-700">{precautions || '—'}</p>
          </div>
        </div>
      )}

      {/* Grounded Web Sources (if returned from Google Search grounding) */}
      {sources.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
          <span className="font-semibold text-slate-600">{mt.summarySourcesLabel}:</span>
          {sources.map((src) => (
            <a
              key={src.uri}
              href={src.uri}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-teal-700 hover:text-teal-900 hover:underline max-w-[200px] truncate"
            >
              <span className="truncate">{src.title}</span>
              <ExternalLink className="w-2.5 h-2.5 shrink-0" />
            </a>
          ))}
        </div>
      )}

      {/* Mandatory Medical Disclaimer */}
      <div className="flex items-start gap-2 pt-2 border-t border-slate-200/80 text-[11px] text-slate-500 leading-relaxed">
        <Info className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
        <span>{mt.medicalDisclaimer}</span>
      </div>
    </div>
  );
};
