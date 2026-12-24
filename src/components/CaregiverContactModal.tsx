import React, { useRef } from 'react';
import {
  Edit3,
  ExternalLink,
  MessageCircle,
  Phone,
  UserRound,
  X,
} from 'lucide-react';
import {
  buildLineContactUrl,
  Caregiver,
  getCaregiverColorTheme,
} from '../types/appointment';
import { buildTelHref } from '../utils/validation';
import { useLanguage } from '../i18n/LanguageContext';
import { getCaregiverSyncT } from '../i18n/caregiverSyncTranslations';

interface CaregiverChipProps {
  caregiver: Caregiver;
  onOpenContact: (caregiver: Caregiver) => void;
  size?: 'xs' | 'sm';
}

/**
 * Interactive caregiver badge that opens the Caregiver Contact Popup on tap or long-press.
 * Stops click propagation so tapping inside an appointment card triggers contact rather than opening details.
 */
export const CaregiverChip: React.FC<CaregiverChipProps> = ({
  caregiver,
  onOpenContact,
  size = 'sm',
}) => {
  const theme = getCaregiverColorTheme(caregiver.colorIndex);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressTriggeredRef = useRef(false);

  const clearTimer = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    longPressTriggeredRef.current = false;
    clearTimer();
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTriggeredRef.current = true;
      onOpenContact(caregiver);
    }, 450);
  };

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    clearTimer();
    if (!longPressTriggeredRef.current) {
      onOpenContact(caregiver);
    }
    longPressTriggeredRef.current = false;
  };

  const hasContact = Boolean(caregiver.phone.trim() || caregiver.lineContact.trim());

  return (
    <button
      type="button"
      onPointerDown={handlePointerDown}
      onPointerUp={clearTimer}
      onPointerLeave={clearTimer}
      onPointerCancel={clearTimer}
      onClick={handleClick}
      className={`inline-flex items-center gap-1.5 font-semibold rounded-md border transition-colors whitespace-nowrap cursor-pointer ${theme.textClass} ${theme.bgClass} ${theme.borderClass} hover:brightness-95 ${
        size === 'xs' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs'
      }`}
    >
      <span aria-hidden="true" className={`w-1.5 h-1.5 rounded-full shrink-0 ${theme.dotClass}`} />
      <span>{caregiver.name}</span>
      {hasContact && <Phone className="w-2.5 h-2.5 opacity-65 shrink-0" />}
    </button>
  );
};

interface CaregiverContactModalProps {
  caregiver: Caregiver | null;
  patientName?: string;
  onClose: () => void;
  onEditCaregiver?: () => void;
}

export const CaregiverContactModal: React.FC<CaregiverContactModalProps> = ({
  caregiver,
  patientName,
  onClose,
  onEditCaregiver,
}) => {
  const { lang, t } = useLanguage();
  const ct = getCaregiverSyncT(lang);

  if (!caregiver) return null;

  const theme = getCaregiverColorTheme(caregiver.colorIndex);
  const telHref = buildTelHref(caregiver.phone);
  const lineUrl = buildLineContactUrl(caregiver.lineContact);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={ct.contactPopupTitle}
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-xl w-full max-w-sm overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${theme.bgClass} ${theme.borderClass} ${theme.textClass}`}
            >
              <UserRound className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-slate-500">
                {ct.contactPopupTitle}
                {patientName ? ` · ${patientName}` : ''}
              </p>
              <h2 className="text-base font-bold text-slate-900 truncate">{caregiver.name}</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeBtn}
            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Contact Actions */}
        <div className="p-5 space-y-3">
          {/* Phone Call Action */}
          {telHref ? (
            <a
              href={telHref}
              className="w-full flex items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
            >
              <span className="inline-flex items-center gap-2">
                <Phone className="w-4 h-4 shrink-0" />
                <span>📞 {ct.callCaregiverBtn}</span>
              </span>
              <span className="font-mono text-xs text-teal-100 tabular-nums">
                {caregiver.phone}
              </span>
            </a>
          ) : (
            <div className="w-full flex items-center justify-between gap-3 px-4 py-3 text-xs text-slate-400 bg-slate-50 border border-slate-200 rounded-lg">
              <span className="inline-flex items-center gap-2 font-medium">
                <Phone className="w-4 h-4 shrink-0" />
                <span>{ct.noPhoneSaved}</span>
              </span>
            </div>
          )}

          {/* LINE Contact Action */}
          {lineUrl ? (
            <div className="space-y-1.5">
              <a
                href={lineUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-white bg-[#06C755] hover:bg-[#05b34c] rounded-lg transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>💬 {ct.lineCaregiverBtn}</span>
                </span>
                <ExternalLink className="w-4 h-4 shrink-0 opacity-90" />
              </a>
              <p className="text-[11px] text-slate-500 leading-relaxed px-0.5">
                {ct.lineAutoAddHint}
              </p>
            </div>
          ) : (
            <div className="w-full flex items-center justify-between gap-3 px-4 py-3 text-xs text-slate-400 bg-slate-50 border border-slate-200 rounded-lg">
              <span className="inline-flex items-center gap-2 font-medium">
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>{ct.noLineSaved}</span>
              </span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2">
          {onEditCaregiver ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onEditCaregiver();
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-900 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              {ct.editCaregiverInfoBtn}
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-200/70 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            {t.closeBtn}
          </button>
        </div>
      </div>
    </div>
  );
};
