import React, { useMemo } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  Plus,
} from 'lucide-react';
import {
  Appointment,
  Caregiver,
  formatPatientDisplay,
  formatPatientShortName,
  getCaregiverColorTheme,
  PatientView,
  resolveCaregiverById,
  STATUS_META,
  TranslatedAppointmentFields,
} from '../types/appointment';
import {
  buildMonthGrid,
  formatMonthYearHeading,
  formatThaiDateFull,
  formatTimeDisplay,
  getTodayISO,
  getWeekdayNamesShort,
  sortAppointmentsByDateTime,
} from '../utils/dateUtils';
import { HospitalActionRow, HospitalAlertBanner } from './HospitalConvenienceBlock';
import { useLanguage } from '../i18n/LanguageContext';
import {
  AppointmentTranslateControl,
  useAppointmentTranslation,
} from './AppointmentTranslateControl';
import { CaregiverChip } from './CaregiverContactModal';

interface MonthCalendarViewProps {
  year: number;
  monthIndex: number;
  selectedDate: string;
  referenceDate: string;
  appointments: Appointment[];
  patientMap: Record<string, PatientView>;
  copiedId: string | null;
  onChangeMonth: (year: number, monthIndex: number) => void;
  onSelectDate: (iso: string) => void;
  onSelectAppointment: (appt: Appointment) => void;
  onOpenCaregiverContact: (caregiver: Caregiver, patientId?: string, patientName?: string) => void;
  onCopyLine: (appt: Appointment, translated?: Partial<TranslatedAppointmentFields> | null) => void;
  onAddOnDate: (iso: string) => void;
  onNotify: (message: string) => void;
}

interface MonthDayAppointmentCardProps {
  appt: Appointment;
  patient?: PatientView;
  copied: boolean;
  onSelect: () => void;
  onOpenCaregiverContact: (caregiver: Caregiver, patientId?: string, patientName?: string) => void;
  onCopyLine: (appt: Appointment, translated?: Partial<TranslatedAppointmentFields> | null) => void;
  onNotify: (message: string) => void;
}

const MonthDayAppointmentCard: React.FC<MonthDayAppointmentCardProps> = ({
  appt,
  patient,
  copied,
  onSelect,
  onOpenCaregiverContact,
  onCopyLine,
  onNotify,
}) => {
  const { lang, t, getStatusLabel } = useLanguage();
  const statusMeta = STATUS_META[appt.status];
  const translation = useAppointmentTranslation(appt, patient?.fullName || '');
  const activeTranslated =
    translation.showTranslated && translation.translated ? translation.translated : null;

  const displayDepartment = activeTranslated?.department || appt.department;
  const displayHospital = activeTranslated?.hospital || appt.hospital;
  const displayClinicLocation = activeTranslated?.clinicLocation || appt.clinicLocation;
  const displayDoctor = activeTranslated?.doctorName || appt.doctorName;
  const displayInstructions = activeTranslated?.instructions || appt.instructions;
  const displayPatientLabel = patient
    ? activeTranslated?.patientName
      ? patient.nickname
        ? `${patient.nickname} (${activeTranslated.patientName})`
        : activeTranslated.patientName
      : formatPatientDisplay(patient)
    : '';

  return (
    <div className="py-4 space-y-2.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-mono font-semibold text-slate-900 tabular-nums">
          {formatTimeDisplay(appt.time, lang)}
        </span>
        <span className={`font-semibold ${statusMeta.textClass}`}>
          {getStatusLabel(appt.status)}
        </span>
      </div>

      <div className="space-y-1.5">
        {displayPatientLabel && (
          <p className="text-xs font-semibold text-teal-800">{displayPatientLabel}</p>
        )}
        <h4 className="text-sm font-bold text-slate-900">{displayDepartment}</h4>
        <HospitalActionRow
          hospital={appt.hospital}
          displayHospital={displayHospital}
          patientHN={appt.patientHN}
          departmentPhone={appt.departmentPhone}
          doctorName={displayDoctor}
          onNotify={onNotify}
        />
      </div>

      <HospitalAlertBanner
        clinicLocation={displayClinicLocation}
        instructions={displayInstructions}
        compact
      />

      {translation.shouldShowButton && (
        <AppointmentTranslateControl state={translation} compact />
      )}

      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className="text-slate-500">{t.companionLabel}:</span>
        {appt.companions.length > 0 ? (
          appt.companions.map((cid) => {
            const cg = resolveCaregiverById(cid, patient?.caregivers);
            if (!cg) return null;
            return (
              <CaregiverChip
                key={cid}
                caregiver={cg}
                size="xs"
                onOpenContact={(target) =>
                  onOpenCaregiverContact(
                    target,
                    appt.patientId,
                    displayPatientLabel || undefined,
                  )
                }
              />
            );
          })
        ) : (
          <span className="text-slate-400">{t.noCompanionYet}</span>
        )}
      </div>

      <div className="flex items-center gap-2 pt-1">
        <button
          type="button"
          onClick={onSelect}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5" />
          {t.viewDetails}
        </button>
        <button
          type="button"
          onClick={() => onCopyLine(appt, activeTranslated)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? t.copiedSummaryToast.split(' ')[0] : t.copySummary}
        </button>
      </div>
    </div>
  );
};

export const MonthCalendarView: React.FC<MonthCalendarViewProps> = ({
  year,
  monthIndex,
  selectedDate,
  referenceDate,
  appointments,
  patientMap,
  copiedId,
  onChangeMonth,
  onSelectDate,
  onSelectAppointment,
  onOpenCaregiverContact,
  onCopyLine,
  onAddOnDate,
  onNotify,
}) => {
  const { lang, t } = useLanguage();
  const todayISO = getTodayISO();
  const cells = useMemo(() => buildMonthGrid(year, monthIndex), [year, monthIndex]);
  const weekdays = useMemo(() => getWeekdayNamesShort(lang), [lang]);

  const byDate = useMemo(() => {
    const map = new Map<string, Appointment[]>();
    for (const appt of sortAppointmentsByDateTime(appointments)) {
      const existing = map.get(appt.date);
      if (existing) existing.push(appt);
      else map.set(appt.date, [appt]);
    }
    return map;
  }, [appointments]);

  const selectedDayAppointments = byDate.get(selectedDate) ?? [];

  const monthPrefix = `${year}-${String(monthIndex + 1).padStart(2, '0')}-`;
  const monthTotalCount = useMemo(
    () => appointments.filter((a) => a.date.startsWith(monthPrefix)).length,
    [appointments, monthPrefix],
  );

  const handlePrevMonth = () => {
    if (monthIndex === 0) onChangeMonth(year - 1, 11);
    else onChangeMonth(year, monthIndex - 1);
  };

  const handleNextMonth = () => {
    if (monthIndex === 11) onChangeMonth(year + 1, 0);
    else onChangeMonth(year, monthIndex + 1);
  };

  const handleJumpToday = () => {
    const now = new Date();
    onChangeMonth(now.getFullYear(), now.getMonth());
    onSelectDate(todayISO);
  };

  return (
    <section
      className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start"
      aria-label={t.viewMonth}
    >
      <div className="xl:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {formatMonthYearHeading(year, monthIndex, lang)}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {lang === 'th' ? `ค.ศ. ${year} · ` : ''}
              {monthTotalCount} {t.appointmentsShort}
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleJumpToday}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {t.todayBtn}
            </button>
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label={t.prevMonth}
              className="p-2 text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label={t.nextMonth}
              className="p-2 text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">
          {weekdays.map((dayName, idx) => (
            <div
              key={`${idx}_${dayName}`}
              className={`py-2.5 text-center text-xs font-semibold ${
                idx === 0 ? 'text-rose-600' : 'text-slate-600'
              }`}
            >
              {dayName}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 divide-x divide-y divide-slate-200">
          {cells.map((cell) => {
            const dayAppts = byDate.get(cell.iso) ?? [];
            const isSelected = cell.iso === selectedDate;
            const isRef = cell.iso === referenceDate;
            const isToday = cell.iso === todayISO;

            return (
              <button
                key={cell.iso}
                type="button"
                onClick={() => onSelectDate(cell.iso)}
                className={`min-h-[92px] sm:min-h-[112px] p-2 text-left align-top flex flex-col gap-1 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-600 ${
                  !cell.inCurrentMonth ? 'bg-slate-50/70 text-slate-400' : 'bg-white'
                } ${isSelected ? 'bg-teal-50/60 ring-2 ring-inset ring-teal-600' : 'hover:bg-slate-50'}`}
              >
                <div className="flex items-center justify-between gap-1 w-full">
                  <span
                    className={`font-mono text-xs font-semibold tabular-nums inline-flex items-center justify-center w-6 h-6 rounded-md ${
                      isToday
                        ? 'bg-teal-700 text-white'
                        : isRef
                          ? 'bg-slate-900 text-white'
                          : cell.inCurrentMonth
                            ? 'text-slate-800'
                            : 'text-slate-400'
                    }`}
                  >
                    {cell.day}
                  </span>
                  {dayAppts.length > 0 && (
                    <span className="font-mono text-[11px] font-semibold text-teal-700 tabular-nums">
                      {dayAppts.length}
                    </span>
                  )}
                </div>

                <div className="space-y-1 w-full overflow-hidden">
                  {dayAppts.slice(0, 2).map((appt) => {
                    const patient = patientMap[appt.patientId];
                    const firstCaregiver = appt.companions[0]
                      ? resolveCaregiverById(appt.companions[0], patient?.caregivers)
                      : null;
                    const firstTheme = firstCaregiver
                      ? getCaregiverColorTheme(firstCaregiver.colorIndex)
                      : null;
                    const shortName = patient ? formatPatientShortName(patient) : '';
                    return (
                      <div
                        key={`${appt.patientId}_${appt.id}`}
                        className={`text-[11px] leading-tight px-1.5 py-1 rounded border truncate ${
                          appt.status === 'completed'
                            ? 'bg-slate-50 border-slate-200 text-slate-500 line-through'
                            : appt.status === 'postponed'
                              ? 'bg-rose-50/70 border-rose-200 text-rose-800'
                              : firstTheme
                                ? `${firstTheme.bgClass} ${firstTheme.borderClass} ${firstTheme.textClass}`
                                : 'bg-amber-50/70 border-amber-200 text-amber-900'
                        }`}
                      >
                        <span className="font-mono tabular-nums font-medium">{appt.time}</span>{' '}
                        {shortName && <span className="font-semibold">{shortName}:</span>}{' '}
                        <span>{appt.department}</span>
                      </div>
                    );
                  })}
                  {dayAppts.length > 2 && (
                    <div className="text-[11px] font-medium text-slate-500 px-1 tabular-nums">
                      +{dayAppts.length - 2}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Side Day Detail Panel */}
      <aside className="xl:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">{t.appointmentsOnDate}</p>
            <h3 className="text-base font-bold text-slate-900 truncate mt-0.5">
              {formatThaiDateFull(selectedDate, lang)}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onAddOnDate(selectedDate)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {t.addAppointmentOnDate}
          </button>
        </div>

        <div className="p-5">
          {selectedDayAppointments.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm font-medium text-slate-700">{t.noAppointmentsOnDate}</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 -my-3">
              {selectedDayAppointments.map((appt) => (
                <MonthDayAppointmentCard
                  key={`${appt.patientId}_${appt.id}`}
                  appt={appt}
                  patient={patientMap[appt.patientId]}
                  copied={copiedId === appt.id}
                  onSelect={() => onSelectAppointment(appt)}
                  onOpenCaregiverContact={onOpenCaregiverContact}
                  onCopyLine={onCopyLine}
                  onNotify={onNotify}
                />
              ))}
            </div>
          )}
        </div>
      </aside>
    </section>
  );
};
