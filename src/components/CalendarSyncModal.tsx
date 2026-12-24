import React, { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertCircle,
  Bell,
  Calendar,
  CalendarCheck2,
  Check,
  CheckCircle2,
  Download,
  Loader2,
  X,
} from 'lucide-react';
import {
  Appointment,
  formatPatientDisplay,
  PatientView,
  STATUS_META,
} from '../types/appointment';
import {
  clearCalendarAccessToken,
  getCalendarAccessToken,
  requestGoogleCalendarToken,
} from '../firebase';
import {
  CalendarAuthError,
  CalendarSyncProgress,
  CalendarSyncResult,
  syncAppointmentsToGoogleCalendar,
} from '../services/googleCalendarService';
import {
  DEFAULT_REMINDER_MINUTES,
  downloadIcsFile,
  REMINDER_PRESETS,
} from '../utils/calendarExport';
import { formatThaiDateShort, formatTimeDisplay } from '../utils/dateUtils';
import { useLanguage } from '../i18n/LanguageContext';

interface CalendarSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User;
  patients: PatientView[];
  patientMap: Record<string, PatientView>;
  allAppointments: Appointment[];
  onNotify: (message: string) => void;
}

export const CalendarSyncModal: React.FC<CalendarSyncModalProps> = ({
  isOpen,
  onClose,
  user,
  patients,
  patientMap,
  allAppointments,
  onNotify,
}) => {
  const { lang, t, getStatusLabel } = useLanguage();
  const [selectedReminders, setSelectedReminders] = useState<number[]>(DEFAULT_REMINDER_MINUTES);
  const [pendingOnly, setPendingOnly] = useState(false);
  const [confirmingGoogleSync, setConfirmingGoogleSync] = useState(false);
  const [needsReauth, setNeedsReauth] = useState(false);

  const [syncing, setSyncing] = useState(false);
  const [progress, setProgress] = useState<CalendarSyncProgress | null>(null);
  const [syncResult, setSyncResult] = useState<CalendarSyncResult | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setConfirmingGoogleSync(false);
    setNeedsReauth(false);
    setSyncResult(null);
    setSyncError(null);
    setProgress(null);
  }, [isOpen]);

  const targetAppointments = useMemo(() => {
    if (!pendingOnly) return allAppointments;
    return allAppointments.filter((a) => a.status === 'pending');
  }, [allAppointments, pendingOnly]);

  const coveredPatientCount = useMemo(() => {
    const ids = new Set(targetAppointments.map((a) => a.patientId));
    return ids.size;
  }, [targetAppointments]);

  const ownedPatientsCount = useMemo(
    () => patients.filter((p) => p.ownerUid === user.uid).length,
    [patients, user.uid],
  );
  const joinedPatientsCount = patients.length - ownedPatientsCount;

  if (!isOpen) return null;

  const getReminderLabel = (minutes: number): string => {
    if (minutes === 1440) return t.calSyncReminder1d;
    if (minutes === 180) return t.calSyncReminder3h;
    if (minutes === 60) return t.calSyncReminder1h;
    return `${minutes} min`;
  };

  const toggleReminder = (minutes: number) => {
    setSelectedReminders((prev) =>
      prev.includes(minutes)
        ? prev.filter((m) => m !== minutes)
        : [...prev, minutes].sort((a, b) => b - a),
    );
  };

  const runGoogleSync = async (forceNewToken = false) => {
    if (targetAppointments.length === 0) return;

    setSyncError(null);
    setSyncResult(null);
    setNeedsReauth(false);
    setSyncing(true);
    setProgress({
      processed: 0,
      total: targetAppointments.length,
      created: 0,
      updated: 0,
      failed: 0,
    });

    try {
      let token = forceNewToken ? null : getCalendarAccessToken();
      if (!token) {
        token = await requestGoogleCalendarToken();
      }

      const result = await syncAppointmentsToGoogleCalendar({
        accessToken: token,
        appointments: targetAppointments,
        patientMap,
        reminderMinutes: selectedReminders,
        onProgress: (p) => setProgress(p),
      });

      setSyncResult(result);
      setConfirmingGoogleSync(false);

      if (result.failed === 0) {
        onNotify(`${t.savedToast} (+${result.created} / ↻${result.updated})`);
      } else {
        onNotify(
          `${result.created + result.updated}/${targetAppointments.length} (${result.failed} failed)`,
        );
      }
    } catch (err: unknown) {
      if (err instanceof CalendarAuthError) {
        clearCalendarAccessToken();
        setNeedsReauth(true);
        setSyncError(err.message);
      } else {
        const msg = err instanceof Error ? err.message : String(err);
        setSyncError(msg || t.errorGeneric);
      }
    } finally {
      setSyncing(false);
    }
  };

  const handleDownloadIcs = () => {
    if (targetAppointments.length === 0) return;
    downloadIcsFile(targetAppointments, patientMap, selectedReminders);
    onNotify(`${t.calSyncIcsBtn} (${targetAppointments.length} ${t.appointmentsShort})`);
  };

  const selectedReminderSummary =
    selectedReminders.length === 0
      ? '0'
      : REMINDER_PRESETS.filter((p) => selectedReminders.includes(p.minutes))
          .map((p) => getReminderLabel(p.minutes))
          .join(', ');

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.calSyncTitle}
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <CalendarCheck2 className="w-5 h-5 text-teal-700 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900 truncate">{t.calSyncTitle}</h2>
              <p className="text-xs text-slate-500 truncate">
                {user.email || user.displayName}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={syncing}
            onClick={onClose}
            aria-label={t.closeBtn}
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* Summary of accessible patients & appointments */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-slate-900 tabular-nums">
                  {t.calSyncCountInfo}: {targetAppointments.length} {t.appointmentsShort} ·{' '}
                  {coveredPatientCount} {t.patientCountSuffix}
                </p>
                <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                  {t.ownerBadge}: {ownedPatientsCount} · {t.sharedBadge}: {joinedPatientsCount}
                </p>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={pendingOnly}
                disabled={syncing}
                onChange={(e) => {
                  setPendingOnly(e.target.checked);
                  setConfirmingGoogleSync(false);
                }}
                className="w-4 h-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600 cursor-pointer"
              />
              <span>
                {t.statusLabel}: {t.statusPending}
              </span>
            </label>

            {targetAppointments.length > 0 && (
              <div className="pt-2.5 border-t border-slate-200 max-h-36 overflow-y-auto space-y-1.5">
                {targetAppointments.slice(0, 8).map((appt) => {
                  const patient = patientMap[appt.patientId];
                  const statusMeta = STATUS_META[appt.status];
                  return (
                    <div
                      key={`${appt.patientId}_${appt.id}`}
                      className="flex items-center justify-between gap-3 text-xs text-slate-700"
                    >
                      <div className="min-w-0 truncate">
                        <span className="font-mono font-semibold text-slate-900 tabular-nums">
                          {formatThaiDateShort(appt.date, lang)}{' '}
                          {formatTimeDisplay(appt.time, lang)}
                        </span>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span className="font-semibold text-teal-800">
                          {patient ? formatPatientDisplay(patient) : t.patientLabel}
                        </span>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span>{appt.department}</span>
                      </div>
                      <span className={`shrink-0 font-medium ${statusMeta.textClass}`}>
                        {getStatusLabel(appt.status)}
                      </span>
                    </div>
                  );
                })}
                {targetAppointments.length > 8 && (
                  <p className="text-[11px] text-slate-500 pt-1 tabular-nums">
                    +{targetAppointments.length - 8} {t.appointmentsShort}...
                  </p>
                )}
              </div>
            )}
          </div>

          {/* 3-Interval Reminder Checkboxes */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-teal-700 shrink-0" />
                <h3 className="text-sm font-bold text-slate-900">{t.calSyncRemindersTitle}</h3>
              </div>
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                {selectedReminders.length}/3
              </span>
            </div>

            <div className="border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden bg-white">
              {REMINDER_PRESETS.map((preset) => {
                const checked = selectedReminders.includes(preset.minutes);
                return (
                  <label
                    key={preset.minutes}
                    className={`flex items-center justify-between gap-3 px-4 py-3 cursor-pointer transition-colors ${
                      checked ? 'bg-teal-50/40' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={syncing}
                        onChange={() => toggleReminder(preset.minutes)}
                        className="w-4 h-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600 cursor-pointer"
                      />
                      <span className="text-sm font-medium text-slate-900">
                        {getReminderLabel(preset.minutes)}
                      </span>
                    </div>
                    <span
                      className={`text-xs font-semibold ${
                        checked ? 'text-teal-700' : 'text-slate-400'
                      }`}
                    >
                      {checked ? 'ON' : 'OFF'}
                    </span>
                  </label>
                );
              })}
            </div>
            <p className="text-xs text-slate-500">{t.calSyncIcsDesc}</p>
          </div>

          {/* Progress Bar */}
          {syncing && progress && (
            <div className="bg-teal-50 border border-teal-200 rounded-xl p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-teal-900">
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-teal-700" />
                  {t.calSyncingBtn}
                </span>
                <span className="font-mono tabular-nums">
                  {progress.processed} / {progress.total}
                </span>
              </div>
              <div className="h-2 w-full bg-teal-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-teal-700 transition-all duration-200"
                  style={{
                    width: `${
                      progress.total > 0
                        ? Math.round((progress.processed / progress.total) * 100)
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          )}

          {/* Sync Result Banner */}
          {syncResult && !syncing && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-bold text-emerald-900">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                {t.savedToast}
              </div>
              <p className="text-xs text-emerald-800 tabular-nums">
                +{syncResult.created} · ↻{syncResult.updated}
                {syncResult.failed > 0 ? ` · !${syncResult.failed}` : ''} ·{' '}
                {selectedReminderSummary}
              </p>
            </div>
          )}

          {/* Error Banner */}
          {syncError && !syncing && (
            <div
              role="alert"
              className="bg-rose-50 border border-rose-200 rounded-xl p-4 space-y-3"
            >
              <div className="flex items-start gap-2.5 text-xs text-rose-800 leading-relaxed">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{syncError}</span>
              </div>
              {needsReauth && (
                <button
                  type="button"
                  onClick={() => void runGoogleSync(true)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                  </svg>
                  {t.retryBtn}
                </button>
              )}
            </div>
          )}

          {/* Explicit Confirmation Step before mutating user's Google Calendar */}
          {confirmingGoogleSync && !syncing && (
            <div
              role="region"
              aria-label={t.calSyncGoogleBtn}
              className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 space-y-3"
            >
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-slate-900">{t.calSyncGoogleBtn}</h4>
                <p className="text-xs text-slate-700 leading-relaxed tabular-nums">
                  {t.calSyncSubtitle} ({targetAppointments.length} {t.appointmentsShort} ·{' '}
                  {user.email} · {selectedReminderSummary})
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmingGoogleSync(false)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  {t.cancelBtn}
                </button>
                <button
                  type="button"
                  onClick={() => void runGoogleSync(false)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  {t.calSyncGoogleBtn} ({targetAppointments.length})
                </button>
              </div>
            </div>
          )}

          {targetAppointments.length === 0 && (
            <div className="text-center py-4 text-sm text-slate-500">{t.calSyncNoUpcoming}</div>
          )}
        </div>

        {/* Action Footer: Primary Google Calendar Sync + Fallback .ics Download */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shrink-0">
          <button
            type="button"
            disabled={syncing || targetAppointments.length === 0}
            onClick={handleDownloadIcs}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4 text-teal-700 shrink-0" />
            {t.calSyncIcsBtn}
          </button>

          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={syncing}
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-200/70 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              {t.closeBtn}
            </button>
            {!confirmingGoogleSync && (
              <button
                type="button"
                disabled={syncing || targetAppointments.length === 0}
                onClick={() => {
                  setSyncError(null);
                  setSyncResult(null);
                  setConfirmingGoogleSync(true);
                }}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Calendar className="w-4 h-4 shrink-0" />
                {t.calSyncGoogleBtn}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
