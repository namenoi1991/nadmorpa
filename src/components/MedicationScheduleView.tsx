import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Moon,
  Pill,
  Plus,
  Sun,
  Sunrise,
  Sunset,
} from 'lucide-react';
import {
  Appointment,
  formatPatientShortName,
  PatientView,
} from '../types/appointment';
import {
  MEDICATION_TIME_SLOTS,
  Medication,
  MedicationCalendarSync,
  MedicationLog,
  MedicationScheduleViewMode,
  MedicationTimeSlot,
} from '../types/medication';
import { useLanguage } from '../i18n/LanguageContext';
import {
  getMealTimingLabel,
  getMedT,
  getTimeSlotLabel,
} from '../i18n/medicationTranslations';
import { getCaregiverSyncT } from '../i18n/caregiverSyncTranslations';
import { buildMedicationSyncId } from '../services/medicationService';
import {
  buildMonthGrid,
  formatDisplayYear,
  formatMonthYearHeading,
  formatThaiDateFull,
  formatThaiDateShort,
  getMonthNamesFull,
  getMonthNamesShort,
  getTodayISO,
  getWeekdayNamesShort,
} from '../utils/dateUtils';
import {
  addDaysISO,
  buildDoseLogKey,
  calculateMedicationSupply,
  formatNumericQuantity,
  formatSlotDosesBreakdown,
  getDoseForSlot,
  getTimeForSlot,
  hasCustomSlotTimes,
  hasUnequalSlotDoses,
  isMedicationScheduledOnDate,
  loadLocalMedSlotTimes,
} from '../utils/medicationUtils';
import { MedicationCard } from './MedicationCard';

interface MedicationScheduleViewProps {
  medications: Medication[];
  appointments: Appointment[];
  medicationLogsByPatient: Record<string, Record<string, MedicationLog>>;
  medicationSyncMap: Record<string, MedicationCalendarSync>;
  orphanSyncs: MedicationCalendarSync[];
  syncingMedId: string | null;
  cleaningOrphans: boolean;
  patientMap: Record<string, PatientView>;
  selectedPatientId: 'all' | string;
  referenceDate: string;
  nextAppointmentByPatient: Record<string, Appointment | null>;
  onOpenAddMedication: (patientId?: string) => void;
  onEditMedication: (med: Medication) => void;
  onDeleteMedication: (med: Medication) => Promise<void>;
  onStopMedication: (med: Medication) => Promise<void>;
  onResumeMedication: (med: Medication) => Promise<void>;
  onSaveSummary: (
    med: Medication,
    summary: { what: string; purpose: string; effects: string; precautions: string; lang: string },
  ) => Promise<void>;
  onToggleDose: (
    patientId: string,
    dateISO: string,
    doseKey: string,
    currentTakenKeys: string[],
  ) => Promise<void>;
  onSyncMedicationToCalendar: (med: Medication) => Promise<void>;
  onUnsyncMedicationFromCalendar: (med: Medication) => Promise<void>;
  onCleanOrphanSyncs: () => Promise<void>;
  onDownloadMedicationIcs: (med: Medication) => void;
  onDownloadAllMedicationsIcs: (meds: Medication[]) => void;
}

const SLOT_ICONS: Record<MedicationTimeSlot, React.ReactNode> = {
  morning: <Sunrise className="w-4 h-4 text-amber-600 shrink-0" />,
  noon: <Sun className="w-4 h-4 text-orange-500 shrink-0" />,
  evening: <Sunset className="w-4 h-4 text-rose-500 shrink-0" />,
  bedtime: <Moon className="w-4 h-4 text-indigo-600 shrink-0" />,
};

export const MedicationScheduleView: React.FC<MedicationScheduleViewProps> = ({
  medications,
  appointments,
  medicationLogsByPatient,
  medicationSyncMap,
  orphanSyncs,
  syncingMedId,
  cleaningOrphans,
  patientMap,
  selectedPatientId,
  referenceDate,
  nextAppointmentByPatient,
  onOpenAddMedication,
  onEditMedication,
  onDeleteMedication,
  onStopMedication,
  onResumeMedication,
  onSaveSummary,
  onToggleDose,
  onSyncMedicationToCalendar,
  onUnsyncMedicationFromCalendar,
  onCleanOrphanSyncs,
  onDownloadMedicationIcs,
  onDownloadAllMedicationsIcs,
}) => {
  const { lang, t } = useLanguage();
  const mt = getMedT(lang);
  const ct = getCaregiverSyncT(lang);
  const todayISO = getTodayISO();

  const [scheduleMode, setScheduleMode] = useState<MedicationScheduleViewMode>('day');
  const [selectedDate, setSelectedDate] = useState<string>(todayISO);
  const [weekStartDate, setWeekStartDate] = useState<string>(todayISO);
  const now = new Date();
  const [calYear, setCalYear] = useState<number>(now.getFullYear());
  const [calMonth, setCalMonth] = useState<number>(now.getMonth());
  const [showInactive, setShowInactive] = useState(false);
  const [togglingKey, setTogglingKey] = useState<string | null>(null);

  const visibleMedications = useMemo(() => {
    const filtered = showInactive ? medications : medications.filter((m) => m.isActive);
    return [...filtered].sort((a, b) => {
      if (a.isActive !== b.isActive) return a.isActive ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
  }, [medications, showInactive]);

  const activeMedications = useMemo(
    () => medications.filter((m) => m.isActive),
    [medications],
  );

  // Precompute supply info per medication ID
  const supplyByMedId = useMemo(() => {
    const map: Record<string, ReturnType<typeof calculateMedicationSupply>> = {};
    for (const med of medications) {
      const nextAppt = nextAppointmentByPatient[med.patientId] ?? null;
      map[med.id] = calculateMedicationSupply(med, referenceDate, nextAppt?.date ?? null);
    }
    return map;
  }, [medications, referenceDate, nextAppointmentByPatient]);

  // Index run-out dates and appointments by YYYY-MM-DD for calendar pins
  const runOutsByDate = useMemo(() => {
    const map = new Map<string, Medication[]>();
    for (const med of activeMedications) {
      const runOut = supplyByMedId[med.id]?.runOutDate;
      if (!runOut) continue;
      const arr = map.get(runOut);
      if (arr) arr.push(med);
      else map.set(runOut, [med]);
    }
    return map;
  }, [activeMedications, supplyByMedId]);

  const apptsByDate = useMemo(() => {
    const map = new Map<string, Appointment[]>();
    for (const appt of appointments) {
      if (appt.status === 'postponed') continue;
      const arr = map.get(appt.date);
      if (arr) arr.push(appt);
      else map.set(appt.date, [appt]);
    }
    return map;
  }, [appointments]);

  const getTakenKeysFor = (patientId: string, dateISO: string): string[] => {
    return medicationLogsByPatient[patientId]?.[dateISO]?.takenKeys ?? [];
  };

  const handleToggle = async (med: Medication, dateISO: string, slot: MedicationTimeSlot) => {
    const doseKey = buildDoseLogKey(med.id, slot);
    const lockId = `${med.patientId}_${dateISO}_${doseKey}`;
    if (togglingKey === lockId) return;
    setTogglingKey(lockId);
    try {
      const current = getTakenKeysFor(med.patientId, dateISO);
      await onToggleDose(med.patientId, dateISO, doseKey, current);
    } finally {
      setTogglingKey(null);
    }
  };

  // --- Daily View Data ---
  const dailySlotGroups = useMemo(() => {
    const groups: Record<
      MedicationTimeSlot,
      Array<{ med: Medication; taken: boolean; doseKey: string }>
    > = {
      morning: [],
      noon: [],
      evening: [],
      bedtime: [],
    };
    let totalDoses = 0;
    let takenDoses = 0;

    for (const med of activeMedications) {
      const supply = supplyByMedId[med.id];
      if (!isMedicationScheduledOnDate(med, selectedDate, supply)) continue;
      const takenKeys = getTakenKeysFor(med.patientId, selectedDate);
      for (const slot of med.timesOfDay) {
        const doseKey = buildDoseLogKey(med.id, slot);
        const taken = takenKeys.includes(doseKey);
        groups[slot].push({ med, taken, doseKey });
        totalDoses += 1;
        if (taken) takenDoses += 1;
      }
    }

    return { groups, totalDoses, takenDoses };
  }, [activeMedications, supplyByMedId, selectedDate, medicationLogsByPatient]);

  // --- Weekly (7-Day) Data ---
  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const iso = addDaysISO(weekStartDate, i);
      const scheduled: Array<{ med: Medication; slotsCount: number; takenCount: number }> = [];
      let totalDoses = 0;
      let takenDoses = 0;
      for (const med of activeMedications) {
        const supply = supplyByMedId[med.id];
        if (!isMedicationScheduledOnDate(med, iso, supply)) continue;
        const takenKeys = getTakenKeysFor(med.patientId, iso);
        const takenCount = med.timesOfDay.filter((slot) =>
          takenKeys.includes(buildDoseLogKey(med.id, slot)),
        ).length;
        scheduled.push({ med, slotsCount: med.timesOfDay.length, takenCount });
        totalDoses += med.timesOfDay.length;
        takenDoses += takenCount;
      }
      return {
        iso,
        scheduled,
        totalDoses,
        takenDoses,
        runOuts: runOutsByDate.get(iso) ?? [],
        appts: apptsByDate.get(iso) ?? [],
      };
    });
  }, [weekStartDate, activeMedications, supplyByMedId, medicationLogsByPatient, runOutsByDate, apptsByDate]);

  // --- Monthly Calendar Data ---
  const monthCells = useMemo(() => buildMonthGrid(calYear, calMonth), [calYear, calMonth]);
  const weekdaysShort = useMemo(() => getWeekdayNamesShort(lang), [lang]);
  const monthNamesFull = useMemo(() => getMonthNamesFull(lang), [lang]);
  const monthNamesShort = useMemo(() => getMonthNamesShort(lang), [lang]);

  const selectedMonthDayMeds = useMemo(() => {
    return activeMedications.filter((med) =>
      isMedicationScheduledOnDate(med, selectedDate, supplyByMedId[med.id]),
    );
  }, [activeMedications, selectedDate, supplyByMedId]);

  const selectedMonthDayRunOuts = runOutsByDate.get(selectedDate) ?? [];

  // --- Yearly 12-Month Overview Data ---
  const yearlyMonths = useMemo(() => {
    return Array.from({ length: 12 }, (_, monthIdx) => {
      const monthStr = `${calYear}-${String(monthIdx + 1).padStart(2, '0')}`;
      const monthStart = `${monthStr}-01`;
      const lastDay = new Date(Date.UTC(calYear, monthIdx + 1, 0)).getUTCDate();
      const monthEnd = `${monthStr}-${String(lastDay).padStart(2, '0')}`;

      const activeInMonth: Medication[] = [];
      const runOutsInMonth: Array<{ med: Medication; date: string }> = [];
      const expiriesInMonth: Array<{ med: Medication; date: string }> = [];

      for (const med of activeMedications) {
        const supply = supplyByMedId[med.id];
        const medEnd = supply?.runOutDate || '9999-12-31';
        if (med.startDate && med.startDate <= monthEnd && medEnd >= monthStart) {
          activeInMonth.push(med);
        }
        if (supply?.runOutDate && supply.runOutDate.startsWith(`${monthStr}-`)) {
          runOutsInMonth.push({ med, date: supply.runOutDate });
        }
        if (med.expiryDate && med.expiryDate.startsWith(`${monthStr}-`)) {
          expiriesInMonth.push({ med, date: med.expiryDate });
        }
      }

      return {
        monthIdx,
        activeInMonth,
        runOutsInMonth,
        expiriesInMonth,
      };
    });
  }, [calYear, activeMedications, supplyByMedId]);

  const showPatientNames = selectedPatientId === 'all';
  const defaultPatientForAdd = selectedPatientId === 'all' ? undefined : selectedPatientId;

  const scheduleTabs: { id: MedicationScheduleViewMode; label: string }[] = [
    { id: 'day', label: 'รายวัน' },
    { id: 'week', label: 'สัปดาห์' },
    { id: 'month', label: 'รายเดือน' },
    { id: 'year', label: 'รายปี' },
  ];

  // Count how many active medications will run out before the patient's next appointment
  const shortMedsCount = useMemo(
    () =>
      activeMedications.filter(
        (m) => supplyByMedId[m.id]?.appointmentComparison.status === 'short',
      ).length,
    [activeMedications, supplyByMedId],
  );

  return (
    <div className="space-y-5">
      {/* Clean Cozy Header Banner (no .ics download clutter!) */}
      <section className="cozy-card p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <h1 className="font-heading text-xl font-bold text-[#008080] tracking-tight">
              {mt.titleList}
            </h1>
            {shortMedsCount > 0 && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#E74C3C] bg-[#FFF0F0] border border-[#FF6B6B]/35 px-2.5 py-0.5 rounded-full tabular-nums">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                ใกล้หมด {shortMedsCount} ตัว
              </span>
            )}
          </div>
          <p className="text-xs text-[#636E72]">{mt.subtitleList}</p>
        </div>

        <button
          type="button"
          onClick={() => onOpenAddMedication(defaultPatientForAdd)}
          className="cozy-btn-mint w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>{mt.addOrScanBtn.replace(/^\+\s*/, '')}</span>
        </button>
      </section>

      {/* Orphaned Google Calendar Medication Reminders Cleanup Banner */}
      {orphanSyncs.length > 0 && (
        <section
          role="alert"
          className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        >
          <div className="space-y-0.5 text-xs">
            <p className="font-bold text-amber-900 inline-flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{ct.medCalOrphanBannerTitle}</span>
            </p>
            <p className="text-amber-800 leading-relaxed">
              {ct.medCalOrphanBannerDesc.replace('{count}', String(orphanSyncs.length))}
            </p>
          </div>
          <button
            type="button"
            disabled={cleaningOrphans}
            onClick={() => void onCleanOrphanSyncs()}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-amber-700 hover:bg-amber-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {cleaningOrphans && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {ct.medCalOrphanCleanBtn}
          </button>
        </section>
      )}

      {medications.length === 0 ? (
        <section className="cozy-card p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-teal-50 border border-teal-200 text-teal-700 inline-flex items-center justify-center mx-auto">
            <Pill className="w-6 h-6" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h2 className="text-base font-bold text-slate-900">{mt.emptyTitle}</h2>
            <p className="text-sm text-slate-600 leading-relaxed">{mt.emptyDesc}</p>
          </div>
          <button
            type="button"
            onClick={() => onOpenAddMedication(defaultPatientForAdd)}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{mt.addOrScanBtn.replace(/^\+\s*/, '')}</span>
          </button>
        </section>
      ) : (
        <>
          {/* 4-View Medication Schedule Container */}
          <section
            aria-label={mt.scheduleSectionTitle}
            className="cozy-card overflow-hidden"
          >
            {/* Clean Equal-Width 4-Period Segmented Control (zero clipping on mobile!) */}
            <div className="px-4 sm:px-5 py-4 border-b-2 border-[#B2D1C9] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-heading text-base font-bold text-[#008080]">
                  {mt.scheduleSectionTitle}
                </h2>
              </div>

              <div className="grid grid-cols-4 gap-1 p-1 bg-[#DCEBE7] border border-[#A7CFC6] rounded-2xl w-full">
                {scheduleTabs.map((tab) => {
                  const active = scheduleMode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setScheduleMode(tab.id)}
                      className={`px-2 py-2 text-xs font-heading font-semibold rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-white text-[#008080] border border-[#8FC7BB] shadow-xs'
                          : 'text-[#4D6166] hover:text-[#008080] border border-transparent'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* VIEW 1: DAILY CHECKLIST (1 DAY) */}
            {scheduleMode === 'day' && (
              <div className="p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between gap-3 bg-[#E8F3F0] border border-[#A7CFC6] rounded-2xl px-4 py-3">
                  <div className="min-w-0">
                    <h3 className="font-heading text-sm sm:text-base font-bold text-[#2D3436] truncate">
                      {formatThaiDateFull(selectedDate, lang)}
                    </h3>
                    <p className="text-xs text-[#636E72] mt-0.5 tabular-nums">
                      {mt.dailyProgressLabel}:{' '}
                      <strong className="font-mono text-[#008080]">
                        {dailySlotGroups.takenDoses} / {dailySlotGroups.totalDoses}
                      </strong>{' '}
                      {mt.dosesTakenUnit}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setSelectedDate(todayISO)}
                      className="px-3 py-1.5 text-xs font-heading font-semibold text-[#008080] bg-[#E8F8F5] hover:bg-[#D1F2EB] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {t.todayBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedDate((d) => addDaysISO(d, -1))}
                      aria-label={t.prevMonth}
                      className="p-2 text-[#008080] bg-white hover:bg-[#E8F8F5] border border-[#A3E4D7] rounded-xl transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedDate((d) => addDaysISO(d, 1))}
                      aria-label={t.nextMonth}
                      className="p-2 text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Progress Bar */}
                {dailySlotGroups.totalDoses > 0 && (
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-teal-600 transition-all duration-200"
                      style={{
                        width: `${Math.round(
                          (dailySlotGroups.takenDoses / dailySlotGroups.totalDoses) * 100,
                        )}%`,
                      }}
                    />
                  </div>
                )}

                {dailySlotGroups.totalDoses === 0 ? (
                  <div className="py-8 text-center text-sm text-slate-500">
                    {mt.noMedsOnDate}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {MEDICATION_TIME_SLOTS.map((slot) => {
                      const items = dailySlotGroups.groups[slot];
                      if (items.length === 0) return null;
                      return (
                        <div
                          key={slot}
                          className="border-[1.5px] border-[#B2D1C9] rounded-2xl overflow-hidden bg-white shadow-xs"
                        >
                          <div className="px-4 py-2.5 border-b border-[#B2D1C9] bg-[#E8F3F0] flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-2 text-sm font-bold text-[#0E6251]">
                              {SLOT_ICONS[slot]}
                              <span>{getTimeSlotLabel(slot, lang)}</span>
                            </span>
                            <span className="text-xs font-mono font-semibold text-[#008080] bg-white border border-[#B2D1C9] px-2 py-0.5 rounded-full tabular-nums">
                              {items.filter((i) => i.taken).length}/{items.length}
                            </span>
                          </div>

                          <div className="divide-y divide-[#CFE2DD]">
                            {items.map(({ med, taken, doseKey }) => {
                              const patient = patientMap[med.patientId];
                              const isBusy =
                                togglingKey === `${med.patientId}_${selectedDate}_${doseKey}`;
                              return (
                                <button
                                  key={`${med.id}_${slot}`}
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleToggle(med, selectedDate, slot)}
                                  className={`w-full px-4 py-3 text-left flex items-start gap-3 transition-colors cursor-pointer ${
                                    taken ? 'bg-emerald-50/50' : 'bg-white hover:bg-slate-50'
                                  }`}
                                >
                                  <span
                                    aria-hidden="true"
                                    className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                                      taken
                                        ? 'bg-emerald-600 border-emerald-600 text-white'
                                        : 'bg-white border-slate-300 text-transparent'
                                    }`}
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                  </span>

                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                                      <span
                                        className={`text-sm font-semibold ${
                                          taken ? 'text-slate-500 line-through' : 'text-slate-900'
                                        }`}
                                      >
                                        {med.name}
                                      </span>
                                      <span className="font-mono text-xs font-semibold text-teal-800 tabular-nums shrink-0">
                                        {formatNumericQuantity(getDoseForSlot(med, slot))} {med.doseUnit}
                                      </span>
                                    </div>
                                    <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                                      {showPatientNames && patient
                                        ? `${formatPatientShortName(patient)} · `
                                        : ''}
                                      {hasCustomSlotTimes(med.timesOfDay, {
                                        ...med.slotTimes,
                                        ...loadLocalMedSlotTimes(med.id),
                                      })
                                        ? `${getTimeForSlot(med, slot, loadLocalMedSlotTimes(med.id))} · `
                                        : ''}
                                      {getMealTimingLabel(med.mealTiming, lang)}
                                      {taken ? ` · ${mt.takenDone}` : ''}
                                    </p>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* VIEW 2: WEEKLY OVERVIEW (7 DAYS) */}
            {scheduleMode === 'week' && (
              <div className="p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 tabular-nums">
                      {formatThaiDateShort(weekStartDate, lang)} —{' '}
                      {formatThaiDateShort(addDaysISO(weekStartDate, 6), lang)}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">{mt.weekRangeLabel}</p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setWeekStartDate(todayISO)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {t.todayBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => setWeekStartDate((d) => addDaysISO(d, -7))}
                      aria-label={mt.prevWeek}
                      className="p-2 text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setWeekStartDate((d) => addDaysISO(d, 7))}
                      aria-label={mt.nextWeek}
                      className="p-2 text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
                  {weekDays.map((day) => {
                    const isToday = day.iso === todayISO;
                    return (
                      <button
                        key={day.iso}
                        type="button"
                        onClick={() => {
                          setSelectedDate(day.iso);
                          setScheduleMode('day');
                        }}
                        className={`text-left border rounded-xl p-3 flex flex-col justify-between gap-2.5 transition-colors cursor-pointer hover:border-teal-600 ${
                          isToday
                            ? 'border-teal-600 bg-teal-50/40'
                            : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-1">
                            <span
                              className={`text-xs font-bold tabular-nums ${
                                isToday ? 'text-teal-800' : 'text-slate-900'
                              }`}
                            >
                              {formatThaiDateShort(day.iso, lang)}
                            </span>
                            {day.totalDoses > 0 && (
                              <span className="font-mono text-[11px] font-semibold text-slate-500 tabular-nums">
                                {day.takenDoses}/{day.totalDoses}
                              </span>
                            )}
                          </div>

                          {/* Run-out pins */}
                          {day.runOuts.map((med) => (
                            <div
                              key={`runout_${med.id}`}
                              className="text-[11px] font-semibold text-rose-800 bg-rose-50 border border-rose-200 rounded px-1.5 py-0.5 truncate"
                            >
                              {mt.runOutPinPrefix}: {med.name}
                            </div>
                          ))}

                          {/* Doctor appointment pins */}
                          {day.appts.length > 0 && (
                            <div className="text-[11px] font-semibold text-sky-800 bg-sky-50 border border-sky-200 rounded px-1.5 py-0.5 truncate">
                              {mt.apptPinLabel} ({day.appts.length})
                            </div>
                          )}

                          {/* Scheduled meds */}
                          {day.scheduled.length === 0 ? (
                            <p className="text-[11px] text-slate-400">—</p>
                          ) : (
                            <div className="space-y-1">
                              {day.scheduled.slice(0, 4).map(({ med, slotsCount, takenCount }) => (
                                <div
                                  key={med.id}
                                  className="text-[11px] text-slate-700 flex items-center justify-between gap-1"
                                >
                                  <span className="truncate">{med.name}</span>
                                  <span
                                    className={`font-mono shrink-0 tabular-nums ${
                                      takenCount === slotsCount
                                        ? 'text-emerald-700 font-semibold'
                                        : 'text-slate-400'
                                    }`}
                                  >
                                    {takenCount}/{slotsCount}
                                  </span>
                                </div>
                              ))}
                              {day.scheduled.length > 4 && (
                                <p className="text-[11px] text-slate-400 tabular-nums">
                                  +{day.scheduled.length - 4}
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* VIEW 3: MONTHLY CALENDAR (1 MONTH WITH RUN-OUT PINS) */}
            {scheduleMode === 'month' && (
              <div className="grid grid-cols-1 xl:grid-cols-12 divide-y xl:divide-y-0 xl:divide-x divide-slate-200">
                <div className="xl:col-span-8">
                  <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-base font-bold text-slate-900">
                      {formatMonthYearHeading(calYear, calMonth, lang)}
                    </h3>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          const d = new Date();
                          setCalYear(d.getFullYear());
                          setCalMonth(d.getMonth());
                          setSelectedDate(todayISO);
                        }}
                        className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {t.todayBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (calMonth === 0) {
                            setCalYear((y) => y - 1);
                            setCalMonth(11);
                          } else {
                            setCalMonth((m) => m - 1);
                          }
                        }}
                        aria-label={t.prevMonth}
                        className="p-2 text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (calMonth === 11) {
                            setCalYear((y) => y + 1);
                            setCalMonth(0);
                          } else {
                            setCalMonth((m) => m + 1);
                          }
                        }}
                        aria-label={t.nextMonth}
                        className="p-2 text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">
                    {weekdaysShort.map((wd, idx) => (
                      <div
                        key={`${idx}_${wd}`}
                        className={`py-2 text-center text-xs font-semibold ${
                          idx === 0 ? 'text-rose-600' : 'text-slate-600'
                        }`}
                      >
                        {wd}
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 divide-x divide-y divide-slate-200">
                    {monthCells.map((cell) => {
                      const medsCount = activeMedications.filter((m) =>
                        isMedicationScheduledOnDate(m, cell.iso, supplyByMedId[m.id]),
                      ).length;
                      const dayRunOuts = runOutsByDate.get(cell.iso) ?? [];
                      const dayAppts = apptsByDate.get(cell.iso) ?? [];
                      const isSelected = cell.iso === selectedDate;
                      const isToday = cell.iso === todayISO;

                      return (
                        <button
                          key={cell.iso}
                          type="button"
                          onClick={() => setSelectedDate(cell.iso)}
                          className={`min-h-[82px] sm:min-h-[98px] p-1.5 text-left align-top flex flex-col gap-1 transition-colors cursor-pointer ${
                            !cell.inCurrentMonth ? 'bg-slate-50/70 text-slate-400' : 'bg-white'
                          } ${
                            isSelected
                              ? 'bg-teal-50/60 ring-2 ring-inset ring-teal-600'
                              : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 w-full">
                            <span
                              className={`font-mono text-xs font-semibold tabular-nums inline-flex items-center justify-center w-6 h-6 rounded-md ${
                                isToday
                                  ? 'bg-teal-700 text-white'
                                  : cell.inCurrentMonth
                                    ? 'text-slate-800'
                                    : 'text-slate-400'
                              }`}
                            >
                              {cell.day}
                            </span>
                            {medsCount > 0 && (
                              <span className="font-mono text-[10px] font-semibold text-teal-700 tabular-nums">
                                {medsCount}
                              </span>
                            )}
                          </div>

                          <div className="space-y-0.5 w-full overflow-hidden">
                            {dayRunOuts.slice(0, 2).map((med) => (
                              <div
                                key={med.id}
                                className="text-[10px] leading-tight px-1 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-800 font-semibold truncate"
                              >
                                {mt.runOutPinPrefix}: {med.name}
                              </div>
                            ))}
                            {dayAppts.length > 0 && (
                              <div className="text-[10px] leading-tight px-1 py-0.5 rounded bg-sky-50 border border-sky-200 text-sky-800 font-semibold truncate">
                                {mt.apptPinLabel} ({dayAppts.length})
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Month Side Detail Panel */}
                <aside className="xl:col-span-4 p-5 space-y-4">
                  <div>
                    <p className="text-xs text-slate-500">{mt.scheduleSectionTitle}</p>
                    <h4 className="text-base font-bold text-slate-900 mt-0.5">
                      {formatThaiDateFull(selectedDate, lang)}
                    </h4>
                  </div>

                  {selectedMonthDayRunOuts.length > 0 && (
                    <div className="bg-rose-50 border border-rose-200 rounded-lg p-3 space-y-1">
                      <p className="text-xs font-bold text-rose-800 inline-flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        {mt.runOutPinPrefix}
                      </p>
                      {selectedMonthDayRunOuts.map((m) => (
                        <p key={m.id} className="text-xs text-rose-900 font-medium">
                          · {m.name}
                        </p>
                      ))}
                    </div>
                  )}

                  {selectedMonthDayMeds.length === 0 ? (
                    <p className="text-sm text-slate-500 py-4">{mt.noMedsOnDate}</p>
                  ) : (
                    <div className="divide-y divide-slate-200">
                      {selectedMonthDayMeds.map((med) => {
                        const takenKeys = getTakenKeysFor(med.patientId, selectedDate);
                        return (
                          <div key={med.id} className="py-3 space-y-2">
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="text-sm font-bold text-slate-900">{med.name}</span>
                              <span className="font-mono text-xs text-teal-800 tabular-nums">
                                {hasUnequalSlotDoses(med.timesOfDay, med.slotDoses)
                                  ? `${formatSlotDosesBreakdown(
                                      med.timesOfDay,
                                      med.slotDoses,
                                      med.doseAmount,
                                      (s) => getTimeSlotLabel(s, lang),
                                      ' / ',
                                    )} ${med.doseUnit}`
                                  : `${formatNumericQuantity(med.doseAmount)} ${med.doseUnit}`}
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {med.timesOfDay.map((slot) => {
                                const doseKey = buildDoseLogKey(med.id, slot);
                                const taken = takenKeys.includes(doseKey);
                                return (
                                  <button
                                    key={slot}
                                    type="button"
                                    onClick={() => void handleToggle(med, selectedDate, slot)}
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                                      taken
                                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                                    }`}
                                  >
                                    {taken && <Check className="w-3 h-3 shrink-0" />}
                                    <span>{getTimeSlotLabel(slot, lang)}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </aside>
              </div>
            )}

            {/* VIEW 4: YEARLY OVERVIEW (12 MONTHS + EXPIRY TIMELINE) */}
            {scheduleMode === 'year' && (
              <div className="p-5 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 tabular-nums">
                      {mt.activeMonthsTitle} · {formatDisplayYear(calYear, lang)}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">{mt.clickMonthHint}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCalYear(new Date().getFullYear())}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {formatDisplayYear(new Date().getFullYear(), lang)}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCalYear((y) => y - 1)}
                      aria-label={t.prevYear}
                      className="p-2 text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCalYear((y) => y + 1)}
                      aria-label={t.nextYear}
                      className="p-2 text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Annual Per-Medication 12-Month Timeline Matrix */}
                {activeMedications.length > 0 && (
                  <div className="overflow-x-auto border-[1.5px] border-[#B2D1C9] rounded-2xl">
                    <table className="w-full text-left border-collapse min-w-[680px]">
                      <thead>
                        <tr className="bg-[#E8F3F0] border-b border-[#B2D1C9] text-[11px] font-semibold text-[#0E6251]">
                          <th className="py-2.5 px-3 w-48">{mt.nameLabel}</th>
                          {monthNamesShort.map((mName, idx) => (
                            <th key={idx} className="py-2.5 px-1 text-center">
                              {mName}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 text-xs">
                        {activeMedications.map((med) => {
                          const supply = supplyByMedId[med.id];
                          const medEnd = supply?.runOutDate || '9999-12-31';
                          return (
                            <tr key={med.id} className="hover:bg-slate-50/60">
                              <td className="py-2.5 px-3 font-semibold text-slate-900 truncate max-w-[190px]">
                                <div>{med.name}</div>
                                {med.expiryDate && (
                                  <div className="text-[10px] font-mono text-amber-700 font-normal tabular-nums">
                                    {mt.expiryShortLabel}: {formatThaiDateShort(med.expiryDate, lang)}
                                  </div>
                                )}
                              </td>
                              {Array.from({ length: 12 }, (_, mIdx) => {
                                const mStr = `${calYear}-${String(mIdx + 1).padStart(2, '0')}`;
                                const mStart = `${mStr}-01`;
                                const lastDay = new Date(
                                  Date.UTC(calYear, mIdx + 1, 0),
                                ).getUTCDate();
                                const mEnd = `${mStr}-${String(lastDay).padStart(2, '0')}`;
                                const isActiveMonth =
                                  Boolean(med.startDate) &&
                                  med.startDate <= mEnd &&
                                  medEnd >= mStart;
                                const isRunOutMonth = Boolean(
                                  supply?.runOutDate && supply.runOutDate.startsWith(`${mStr}-`),
                                );
                                const isExpiryMonth = Boolean(
                                  med.expiryDate && med.expiryDate.startsWith(`${mStr}-`),
                                );

                                return (
                                  <td key={mIdx} className="py-2 px-1 text-center">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setCalMonth(mIdx);
                                        setSelectedDate(`${mStr}-01`);
                                        setScheduleMode('month');
                                      }}
                                      className={`w-full h-7 rounded flex items-center justify-center text-[10px] font-semibold transition-colors cursor-pointer ${
                                        isExpiryMonth
                                          ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                          : isRunOutMonth
                                            ? 'bg-rose-100 text-rose-800 border border-rose-300'
                                            : isActiveMonth
                                              ? 'bg-teal-600/85 text-white'
                                              : 'bg-slate-50 text-slate-300 hover:bg-slate-100'
                                      }`}
                                      title={`${med.name} — ${monthNamesFull[mIdx]}`}
                                    >
                                      {isExpiryMonth
                                        ? mt.expiryShortLabel
                                        : isRunOutMonth
                                          ? mt.runOutShortLabel
                                          : isActiveMonth
                                            ? '●'
                                            : ''}
                                    </button>
                                  </td>
                                );
                              })}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* 12-Month Summary Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                  {yearlyMonths.map((ym) => (
                    <button
                      key={ym.monthIdx}
                      type="button"
                      onClick={() => {
                        setCalMonth(ym.monthIdx);
                        setSelectedDate(
                          `${calYear}-${String(ym.monthIdx + 1).padStart(2, '0')}-01`,
                        );
                        setScheduleMode('month');
                      }}
                      className="bg-white border-[1.5px] border-[#B2D1C9] hover:border-[#1ABC9C] shadow-xs rounded-2xl p-4 text-left space-y-2 transition-colors cursor-pointer"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <h4 className="text-sm font-bold text-slate-900">
                          {monthNamesFull[ym.monthIdx]}
                        </h4>
                        <span className="font-mono text-xs font-semibold text-teal-700 tabular-nums">
                          {ym.activeInMonth.length}
                        </span>
                      </div>

                      {ym.runOutsInMonth.length > 0 && (
                        <div className="space-y-0.5">
                          {ym.runOutsInMonth.slice(0, 2).map(({ med, date }) => (
                            <p
                              key={`ro_${med.id}`}
                              className="text-[11px] font-medium text-rose-700 truncate tabular-nums"
                            >
                              {date.slice(8, 10)} · {mt.runOutShortLabel}: {med.name}
                            </p>
                          ))}
                        </div>
                      )}

                      {ym.expiriesInMonth.length > 0 && (
                        <div className="space-y-0.5">
                          {ym.expiriesInMonth.slice(0, 2).map(({ med, date }) => (
                            <p
                              key={`ex_${med.id}`}
                              className="text-[11px] font-medium text-amber-700 truncate tabular-nums"
                            >
                              {date.slice(8, 10)} · {mt.expiryShortLabel}: {med.name}
                            </p>
                          ))}
                        </div>
                      )}

                      {ym.runOutsInMonth.length === 0 && ym.expiriesInMonth.length === 0 && (
                        <p className="text-[11px] text-slate-400">
                          {ym.activeInMonth.length > 0
                            ? ym.activeInMonth
                                .slice(0, 2)
                                .map((m) => m.name)
                                .join(', ')
                            : '—'}
                        </p>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Patient Medication Inventory & Supply vs Next-Appointment Cards */}
          <section aria-label={mt.inventoryTitle} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-baseline gap-2.5 px-1">
                <h2 className="font-heading text-base font-bold text-[#0E6251]">{mt.inventoryTitle}</h2>
                <span className="text-xs font-mono font-semibold text-[#008080] bg-white border border-[#B2D1C9] px-2 py-0.5 rounded-full tabular-nums">
                  {visibleMedications.length}
                </span>
              </div>

              {medications.some((m) => !m.isActive) && (
                <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={showInactive}
                    onChange={(e) => setShowInactive(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600 cursor-pointer"
                  />
                  <span>{mt.showInactiveToggle}</span>
                </label>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {visibleMedications.map((med) => {
                const syncId = buildMedicationSyncId(med.patientId, med.id);
                return (
                  <MedicationCard
                    key={`${med.patientId}_${med.id}`}
                    medication={med}
                    patient={patientMap[med.patientId]}
                    showPatientName={showPatientNames}
                    referenceDate={referenceDate}
                    nextAppointment={nextAppointmentByPatient[med.patientId] ?? null}
                    syncRecord={medicationSyncMap[syncId] ?? null}
                    isSyncingCalendar={syncingMedId === med.id || syncingMedId === syncId}
                    onEdit={onEditMedication}
                    onDelete={onDeleteMedication}
                    onStopMedication={onStopMedication}
                    onResumeMedication={onResumeMedication}
                    onSaveSummary={onSaveSummary}
                    onSyncToCalendar={onSyncMedicationToCalendar}
                    onUnsyncFromCalendar={onUnsyncMedicationFromCalendar}
                    onDownloadIcs={onDownloadMedicationIcs}
                  />
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
};
