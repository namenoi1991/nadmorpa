import React, { useEffect, useMemo, useState } from 'react';
import {
  BellPlus,
  AlertTriangle,
  Archive,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Edit3,
  ExternalLink,
  Loader2,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Appointment, formatPatientDisplay, PatientView } from '../types/appointment';
import {
  Medication,
  MedicationCalendarSync,
  MedicationSummarySource,
  MedicationTimeSlot,
} from '../types/medication';
import { useLanguage } from '../i18n/LanguageContext';
import {
  getMealTimingLabel,
  getMedT,
  getMedTypeLabel,
  getTimeSlotLabel,
} from '../i18n/medicationTranslations';
import { getCaregiverSyncT } from '../i18n/caregiverSyncTranslations';
import { formatThaiDateShort } from '../utils/dateUtils';
import {
  buildGoogleMedicationSearchUrl,
  calculateMedicationSupply,
  formatNumericQuantity,
  formatSlotDosesBreakdown,
  hasUnequalSlotDoses,
  loadLocalMedSlotTimes,
  requestMedicationSummary,
  saveLocalMedSlotTime,
} from '../utils/medicationUtils';
import { buildGoogleCalendarMedicationLinks } from '../utils/calendarExport';
import { MedicationSummaryCard } from './MedicationSummaryCard';

interface MedicationCardProps {
  medication: Medication;
  patient?: PatientView;
  showPatientName?: boolean;
  referenceDate: string;
  nextAppointment: Appointment | null;
  syncRecord?: MedicationCalendarSync | null;
  isSyncingCalendar?: boolean;
  onEdit: (med: Medication) => void;
  onDelete: (med: Medication) => Promise<void>;
  onStopMedication?: (med: Medication) => Promise<void>;
  onResumeMedication?: (med: Medication) => Promise<void>;
  onSaveSummary: (
    med: Medication,
    summary: { what: string; purpose: string; effects: string; precautions: string; lang: string },
  ) => Promise<void>;
  onSyncToCalendar?: (med: Medication) => Promise<void>;
  onUnsyncFromCalendar?: (med: Medication) => Promise<void>;
  onDownloadIcs?: (med: Medication) => void;
}

export const MedicationCard: React.FC<MedicationCardProps> = ({
  medication,
  patient,
  showPatientName = false,
  referenceDate,
  nextAppointment,
  syncRecord,
  isSyncingCalendar = false,
  onEdit,
  onDelete,
  onStopMedication,
  onResumeMedication,
  onSaveSummary,
  onSyncToCalendar,
  onUnsyncFromCalendar,
  onDownloadIcs,
}) => {
  const { lang, t } = useLanguage();
  const mt = getMedT(lang);
  const ct = getCaregiverSyncT(lang);

  const [expandedSummary, setExpandedSummary] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmStop, setConfirmStop] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [liveSources, setLiveSources] = useState<MedicationSummarySource[]>([]);
  const [localSlotTimes, setLocalSlotTimes] = useState<Partial<Record<MedicationTimeSlot, string>>>(
    () => loadLocalMedSlotTimes(medication.id),
  );

  useEffect(() => {
    setLocalSlotTimes(loadLocalMedSlotTimes(medication.id));
  }, [medication.id, medication.slotTimes]);

  const isSynced = Boolean(syncRecord && syncRecord.googleCalendarEventIds.length > 0);
  const syncedCount = syncRecord?.googleCalendarEventIds.length ?? 0;

  const supply = useMemo(
    () =>
      calculateMedicationSupply(
        medication,
        referenceDate,
        nextAppointment?.date ?? null,
      ),
    [medication, referenceDate, nextAppointment],
  );

  const directCalendarLinks = useMemo(
    () => buildGoogleCalendarMedicationLinks(medication, patient, lang, localSlotTimes),
    [medication, patient, lang, localSlotTimes],
  );

  const handleSlotTimeChange = (slot: MedicationTimeSlot, nextTime: string) => {
    if (!nextTime) return;
    saveLocalMedSlotTime(medication.id, slot, nextTime);
    setLocalSlotTimes((prev) => ({ ...prev, [slot]: nextTime }));
  };

  const hasUnequalDoses = hasUnequalSlotDoses(medication.timesOfDay, medication.slotDoses);
  const hideDuplicateMealTiming =
    medication.timesOfDay.length === 1 &&
    medication.timesOfDay[0] === 'bedtime' &&
    medication.mealTiming === 'bedtime';

  const slotsText = medication.timesOfDay
    .map((slot) => getTimeSlotLabel(slot, lang))
    .join(' · ');

  const freqText =
    medication.frequencyDays > 1
      ? mt.freqEveryNDays.replace('{n}', String(medication.frequencyDays))
      : mt.freqDaily;

  const hasSavedSummary = Boolean(
    medication.summaryWhat ||
      medication.summaryPurpose ||
      medication.summaryEffects ||
      medication.summaryPrecautions,
  );

  const handleGenerateSummary = async () => {
    setExpandedSummary(true);
    setLoadingSummary(true);
    setSummaryError(null);
    try {
      const res = await requestMedicationSummary({
        medicationName: medication.name,
        medicationType: medication.type,
        instructions: medication.instructions,
        targetLang: lang,
      });
      setLiveSources(res.sources);
      await onSaveSummary(medication, {
        what: res.what,
        purpose: res.purpose,
        effects: res.effects,
        precautions: res.precautions,
        lang: res.lang,
      });
    } catch {
      setSummaryError(mt.summaryErrorText);
    } finally {
      setLoadingSummary(false);
    }
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(medication);
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const handleConfirmStop = async () => {
    if (!onStopMedication) return;
    setUpdatingStatus(true);
    try {
      await onStopMedication(medication);
    } finally {
      setUpdatingStatus(false);
      setConfirmStop(false);
    }
  };

  const handleResume = async () => {
    if (!onResumeMedication) return;
    setUpdatingStatus(true);
    try {
      await onResumeMedication(medication);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const googleUrl = buildGoogleMedicationSearchUrl(medication.name, lang);

  return (
    <article
      className={`cozy-card p-5 space-y-3.5 transition-all ${
        !medication.isActive
          ? 'border-[#B2D1C9] opacity-80'
          : (!supply.isAsNeeded && supply.appointmentComparison.status === 'short') ||
              supply.expiryStatus === 'expired'
            ? 'border-[#F0A830] border-l-[5px] border-l-[#F0A830]'
            : 'border-[#B2D1C9] border-l-[5px] border-l-[#1ABC9C]'
      }`}
    >
      {/* Top Row: Name + Type + Actions */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          {showPatientName && patient && (
            <p className="text-xs font-semibold text-teal-800">{formatPatientDisplay(patient)}</p>
          )}
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <h3 className="text-base font-bold text-slate-900">{medication.name}</h3>
            <span className="text-xs text-slate-500">
              {getMedTypeLabel(medication.type, lang)}
              {!medication.isActive ? ` · ${mt.pausedBadge}` : ''}
            </span>
          </div>

          <p className="text-sm text-slate-700 tabular-nums">
            {hasUnequalSlotDoses(medication.timesOfDay, medication.slotDoses) ? (
              <>
                <span className="font-semibold text-slate-900">
                  {formatSlotDosesBreakdown(
                    medication.timesOfDay,
                    medication.slotDoses,
                    medication.doseAmount,
                    (slot) => getTimeSlotLabel(slot, lang),
                    ' · ',
                  )}{' '}
                  {medication.doseUnit}
                </span>
                <span className="ml-1.5 text-xs text-slate-500">
                  ({mt.perDayRateLabel} {formatNumericQuantity(supply.amountPerScheduledDay)}{' '}
                  {medication.doseUnit})
                </span>
              </>
            ) : (
              <>
                <span className="font-semibold text-slate-900">
                  {formatNumericQuantity(medication.doseAmount)} {medication.doseUnit}
                </span>
                <span aria-hidden="true" className="mx-2 text-slate-300">
                  ·
                </span>
                <span>{slotsText}</span>
              </>
            )}
            {!hideDuplicateMealTiming && (
              <>
                <span aria-hidden="true" className="mx-2 text-slate-300">
                  ·
                </span>
                <span>{getMealTimingLabel(medication.mealTiming, lang)}</span>
              </>
            )}
            {medication.frequencyDays > 1 && (
              <>
                <span aria-hidden="true" className="mx-2 text-slate-300">
                  ·
                </span>
                <span className="text-slate-600">{freqText}</span>
              </>
            )}
          </p>
        </div>

        {/* Edit / Delete Buttons */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onEdit(medication)}
            aria-label={t.editBtn}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>{t.editBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setConfirmStop(false);
              setConfirmDelete((prev) => !prev);
            }}
            aria-label={t.deleteBtn}
            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 rounded-lg transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Inline Delete Medication Confirmation (Explicitly warns about Google Calendar auto-delete) */}
      {confirmDelete && (
        <div
          role="alertdialog"
          aria-label={mt.confirmDeleteMedPrompt}
          className="p-3 bg-rose-50 border border-rose-200 rounded-lg space-y-2 text-xs"
        >
          <p className="font-semibold text-rose-800 leading-relaxed">
            {mt.confirmDeleteMedPrompt}
            {isSynced && (
              <span className="font-normal text-rose-700">
                {' '}
                {ct.medCalConfirmDeleteMedWarn.replace('{count}', String(syncedCount))}
              </span>
            )}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={deleting}
              onClick={() => void handleConfirmDelete()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-60 rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              {deleting && <Loader2 className="w-3 h-3 animate-spin" />}
              {deleting ? t.deleting : t.confirmDeleteBtn}
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={() => setConfirmDelete(false)}
              className="px-3 py-1.5 font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              {t.cancelBtn}
            </button>
          </div>
        </div>
      )}

      {/* Supply Metrics & Run-Out Date Row (or As-Needed Status + Expiry) */}
      {supply.isAsNeeded ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#CFE2DD] text-xs">
          <div className="space-y-1">
            <p className="text-slate-500">{mt.usageModeLabel}</p>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-sky-50 border border-sky-200 text-sky-900 font-semibold">
                {mt.asNeededBadge}
              </span>
              {medication.totalQuantity > 0 && (
                <span className="text-slate-500 font-mono tabular-nums">
                  ({formatNumericQuantity(medication.totalQuantity)} {medication.doseUnit})
                </span>
              )}
            </div>
          </div>

          <div className="space-y-0.5 tabular-nums">
            <p className="text-slate-500">{mt.expiresOnLabel}</p>
            {medication.expiryDate ? (
              <p
                className={`font-semibold font-mono ${
                  supply.expiryStatus === 'expired' ? 'text-rose-700' : 'text-slate-800'
                }`}
              >
                {formatThaiDateShort(medication.expiryDate, lang)}
                {supply.expiryStatus === 'expired' && ` · ${mt.expiredWarning}`}
              </p>
            ) : (
              <p className="text-slate-400">—</p>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 border-t border-[#CFE2DD] text-xs">
            <div className="space-y-0.5 tabular-nums">
              <p className="text-slate-500">{mt.totalQuantityLabel.split('(')[0].trim()}</p>
              <p className="font-semibold text-slate-900">
                {medication.totalQuantity > 0 ? (
                  <>
                    <span className="font-mono">
                      {formatNumericQuantity(medication.totalQuantity)} {medication.doseUnit}
                    </span>
                    <span className="text-slate-400 font-normal mx-1.5">·</span>
                    <span className="text-slate-600 font-normal">
                      {mt.perDayRateLabel} {formatNumericQuantity(supply.dailyUsageRate)}{' '}
                      {medication.doseUnit}
                    </span>
                  </>
                ) : (
                  <span className="text-slate-400 font-normal">{mt.noQuantityBadge}</span>
                )}
              </p>
            </div>

            <div className="space-y-0.5 tabular-nums">
              <p className="text-slate-500">{mt.runsOutOnLabel}</p>
              {supply.runOutDate ? (
                <p className="font-semibold text-slate-900 flex flex-wrap items-center gap-x-2">
                  <span className="font-mono">{formatThaiDateShort(supply.runOutDate, lang)}</span>
                  <span
                    className={
                      supply.isRanOut
                        ? 'text-rose-700 font-bold'
                        : (supply.daysRemaining ?? 0) <= 5
                          ? 'text-amber-700 font-semibold'
                          : 'text-teal-700 font-medium'
                    }
                  >
                    {supply.isRanOut
                      ? mt.ranOutBadge
                      : mt.daysLeftLabel.replace('{n}', String(supply.daysRemaining ?? 0))}
                  </span>
                </p>
              ) : (
                <p className="text-slate-400">—</p>
              )}
            </div>

            <div className="space-y-0.5 tabular-nums">
              <p className="text-slate-500">{mt.expiresOnLabel}</p>
              {medication.expiryDate ? (
                <p
                  className={`font-semibold font-mono ${
                    supply.expiryStatus === 'expired'
                      ? 'text-rose-700'
                      : supply.expiryStatus === 'expiring_before_finish'
                        ? 'text-amber-700'
                        : 'text-slate-800'
                  }`}
                >
                  {formatThaiDateShort(medication.expiryDate, lang)}
                  {supply.expiryStatus === 'expired' && ` · ${mt.expiredWarning}`}
                  {supply.expiryStatus === 'expiring_before_finish' &&
                    ` · ${mt.expiresBeforeRunOutWarning}`}
                </p>
              ) : (
                <p className="text-slate-400">—</p>
              )}
            </div>
          </div>

          {/* Prominent Next-Appointment Supply Comparison Status */}
          {supply.appointmentComparison.status === 'short' && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs"
            >
              <span className="inline-flex items-center gap-2 font-bold text-rose-800 tabular-nums">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>
                  {mt.shortBeforeApptTemplate.replace(
                    '{days}',
                    String(supply.appointmentComparison.diffDays),
                  )}
                </span>
              </span>
              {nextAppointment && (
                <span className="inline-flex items-center gap-1 text-rose-700 font-mono tabular-nums">
                  <Calendar className="w-3.5 h-3.5 shrink-0" />
                  {mt.nextApptLabel}: {formatThaiDateShort(nextAppointment.date, lang)}
                </span>
              )}
            </div>
          )}

          {supply.appointmentComparison.status === 'enough' && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs"
            >
              <span className="inline-flex items-center gap-2 font-bold text-emerald-800 tabular-nums">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  {supply.appointmentComparison.diffDays === 0
                    ? mt.exactUntilApptText
                    : mt.enoughUntilApptTemplate.replace(
                        '{days}',
                        String(supply.appointmentComparison.diffDays),
                      )}
                </span>
              </span>
              {nextAppointment && (
                <span className="inline-flex items-center gap-1 text-emerald-700 font-mono tabular-nums">
                  <Calendar className="w-3.5 h-3.5 shrink-0" />
                  {mt.nextApptLabel}: {formatThaiDateShort(nextAppointment.date, lang)}
                </span>
              )}
            </div>
          )}
        </>
      )}

      {medication.instructions && (
        <p className="text-xs text-[#455459] bg-[#F1F7F5] border border-[#C2DCD5] rounded-xl px-3 py-2">
          <span className="font-semibold text-slate-700">{mt.instructionsLabel}:</span>{' '}
          {medication.instructions}
        </p>
      )}

      {/* Editable Per-Phone Reminder Times + Direct Zero-Popup Calendar Buttons (Active Meds Only) */}
      {medication.isActive && (
        <div className="pt-3 border-t border-[#CFE2DD]">
          <div className="bg-[#EEF7F4] border border-[#9ED0C4] rounded-2xl p-3.5 space-y-2.5">
            <div className="flex items-start gap-2">
              <BellPlus className="w-4 h-4 text-[#008080] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="font-heading text-xs font-bold text-[#0E6251]">
                  {lang === 'th' ? 'เวลากินยา & แจ้งเตือนในมือถือ' : 'Medication Times & Phone Reminder'}
                </p>
                <p className="text-[11px] text-[#4D6166] mt-0.5 leading-snug">
                  {lang === 'th'
                    ? 'แตะเปลี่ยนเวลาได้ตามสะดวก (จำแยกเฉพาะมือถือเครื่องนี้) แล้วกดเพิ่มเข้าปฏิทินได้เลย'
                    : 'Tap any time to customize on this device, then add straight to your calendar.'}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              {directCalendarLinks.map((item) => (
                <div
                  key={item.slot}
                  className="flex flex-wrap items-center justify-between gap-2 bg-white border border-[#B2D1C9] rounded-xl px-3 py-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-heading text-xs font-bold text-[#0E6251] whitespace-nowrap">
                      {item.slotLabel}
                    </span>
                    {hasUnequalDoses && (
                      <span className="text-[11px] text-[#57656A] whitespace-nowrap">
                        ({item.doseText})
                      </span>
                    )}
                    <label className="relative inline-flex items-center gap-1 bg-[#F1F7F5] border border-[#8FC7BB] hover:border-[#1ABC9C] rounded-lg px-2 py-1 text-xs font-mono font-bold text-[#008080] cursor-pointer">
                      <Clock className="w-3 h-3 text-[#16A085] shrink-0" />
                      <input
                        type="time"
                        value={item.timeHHMM}
                        aria-label={`${lang === 'th' ? 'เวลากินยามื้อ' : 'Time for'} ${item.slotLabel}`}
                        onChange={(e) => handleSlotTimeChange(item.slot, e.target.value)}
                        className="bg-transparent outline-none font-mono font-bold text-[#008080] text-xs w-[62px] cursor-pointer tabular-nums"
                      />
                    </label>
                  </div>

                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-heading font-semibold text-white bg-[#16A085] hover:bg-[#008080] rounded-lg shadow-xs transition-all active:scale-[0.98] whitespace-nowrap shrink-0"
                  >
                    <Calendar className="w-3.5 h-3.5 shrink-0" />
                    <span>{lang === 'th' ? 'แจ้งเตือน' : 'Remind'}</span>
                    <ExternalLink className="w-3 h-3 opacity-80 shrink-0" />
                  </a>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Inline Confirmation for "Recovered / Stop Using" (Explicitly warns about Google Calendar auto-delete) */}
      {confirmStop && medication.isActive && onStopMedication && (
        <div
          role="alertdialog"
          aria-label={mt.confirmStopMedPrompt}
          className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg space-y-2 text-xs"
        >
          <p className="font-bold text-emerald-950 leading-relaxed">{mt.confirmStopMedPrompt}</p>
          {isSynced && (
            <p className="text-amber-800 bg-amber-50/90 border border-amber-200 rounded-md px-2.5 py-1.5 leading-relaxed">
              {mt.confirmStopMedCalWarn.replace('{count}', String(syncedCount))}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={updatingStatus}
              onClick={() => void handleConfirmStop()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              {updatingStatus && <Loader2 className="w-3 h-3 animate-spin" />}
              {mt.confirmStopMedBtn}
            </button>
            <button
              type="button"
              disabled={updatingStatus}
              onClick={() => setConfirmStop(false)}
              className="px-3 py-1.5 font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              {t.cancelBtn}
            </button>
          </div>
        </div>
      )}

      {/* Action Footer: Stop/Resume + Toggle AI Summary + Quick Google Search */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (!hasSavedSummary && !expandedSummary) {
                void handleGenerateSummary();
              } else {
                setExpandedSummary((prev) => !prev);
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>
              {expandedSummary
                ? mt.hideSummaryBtn
                : hasSavedSummary
                  ? mt.showSummaryBtn
                  : mt.generateSummaryBtn}
            </span>
            {expandedSummary ? (
              <ChevronUp className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 shrink-0" />
            )}
          </button>

          {medication.isActive && onStopMedication && (
            <button
              type="button"
              disabled={updatingStatus || isSyncingCalendar}
              onClick={() => {
                setConfirmDelete(false);
                setConfirmStop((prev) => !prev);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                supply.isAsNeeded
                  ? 'text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border-emerald-300'
                  : 'text-slate-700 bg-slate-50 hover:bg-slate-100 border-slate-200'
              }`}
            >
              <Archive className="w-3.5 h-3.5 shrink-0" />
              <span>{mt.stopMedicationBtn}</span>
            </button>
          )}

          {!medication.isActive && onResumeMedication && (
            <button
              type="button"
              disabled={updatingStatus}
              onClick={() => void handleResume()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-800 bg-white hover:bg-teal-50 border border-teal-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              {updatingStatus ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{mt.resumeMedicationBtn}</span>
            </button>
          )}
        </div>

        <a
          href={googleUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors whitespace-nowrap"
        >
          <Search className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <span>{mt.googleSearchBtn}</span>
          <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
        </a>
      </div>

      {/* Expandable 4-Section AI Summary */}
      {expandedSummary && (
        <MedicationSummaryCard
          medicationName={medication.name}
          what={medication.summaryWhat}
          purpose={medication.summaryPurpose}
          effects={medication.summaryEffects}
          precautions={medication.summaryPrecautions}
          summaryLang={medication.summaryLang}
          sources={liveSources}
          loading={loadingSummary}
          error={summaryError}
          onRequestSummary={() => void handleGenerateSummary()}
          compact
        />
      )}
    </article>
  );
};
