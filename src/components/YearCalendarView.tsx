import React, { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  Appointment,
  formatPatientShortName,
  PatientView,
} from '../types/appointment';
import {
  formatDisplayYear,
  getMonthNamesFull,
  sortAppointmentsByDateTime,
} from '../utils/dateUtils';
import { useLanguage } from '../i18n/LanguageContext';

interface YearCalendarViewProps {
  year: number;
  appointments: Appointment[];
  patientMap: Record<string, PatientView>;
  onChangeYear: (year: number) => void;
  onSelectMonth: (year: number, monthIndex: number) => void;
}

export const YearCalendarView: React.FC<YearCalendarViewProps> = ({
  year,
  appointments,
  patientMap,
  onChangeYear,
  onSelectMonth,
}) => {
  const { lang, t, getStatusLabel } = useLanguage();
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  const monthNames = useMemo(() => getMonthNamesFull(lang), [lang]);

  const yearStats = useMemo(() => {
    const months = Array.from({ length: 12 }, (_, idx) => ({
      monthIndex: idx,
      total: 0,
      pending: 0,
      completed: 0,
      postponed: 0,
      items: [] as Appointment[],
    }));

    const prefix = `${year}-`;
    let yearTotal = 0;

    for (const appt of sortAppointmentsByDateTime(appointments)) {
      if (!appt.date.startsWith(prefix)) continue;
      const monthNum = Number(appt.date.slice(5, 7)) - 1;
      if (monthNum >= 0 && monthNum < 12) {
        months[monthNum].total += 1;
        months[monthNum][appt.status] += 1;
        months[monthNum].items.push(appt);
        yearTotal += 1;
      }
    }

    return { months, yearTotal };
  }, [year, appointments]);

  const maxMonthCount = Math.max(1, ...yearStats.months.map((m) => m.total));

  return (
    <section className="space-y-5" aria-label={t.viewYear}>
      <div className="bg-white border border-slate-200 rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tabular-nums">
            {t.viewYear} · {formatDisplayYear(year, lang)}
            {lang === 'th' ? ` (ค.ศ. ${year})` : ''}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {yearStats.yearTotal} {t.appointmentsShort} · {t.yearOverviewSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onChangeYear(currentYear)}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            {formatDisplayYear(currentYear, lang)}
          </button>
          <button
            type="button"
            onClick={() => onChangeYear(year - 1)}
            aria-label={t.prevYear}
            className="p-2 text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onChangeYear(year + 1)}
            aria-label={t.nextYear}
            className="p-2 text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {yearStats.months.map((m) => {
          const isCurrentMonth = year === currentYear && m.monthIndex === currentMonth;
          const densityPercent =
            m.total === 0 ? 0 : Math.max(12, Math.round((m.total / maxMonthCount) * 100));

          return (
            <button
              key={m.monthIndex}
              type="button"
              onClick={() => onSelectMonth(year, m.monthIndex)}
              className={`bg-white border rounded-xl p-5 text-left transition-colors hover:border-teal-600 cursor-pointer flex flex-col justify-between gap-4 ${
                isCurrentMonth ? 'border-teal-600 ring-1 ring-teal-600/20' : 'border-slate-200'
              }`}
            >
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-base font-bold text-slate-900">
                    {monthNames[m.monthIndex]}
                  </h3>
                  <span
                    className={`font-mono text-sm font-bold tabular-nums ${
                      m.total > 0 ? 'text-teal-700' : 'text-slate-400'
                    }`}
                  >
                    {m.total} {t.monthAppointmentCount}
                  </span>
                </div>

                <div className="mt-3 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      m.pending > 0 ? 'bg-teal-600' : 'bg-slate-400'
                    }`}
                    style={{ width: `${densityPercent}%` }}
                  />
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs tabular-nums">
                  {m.total === 0 ? (
                    <span className="text-slate-400">{t.noAppointmentsOnDate}</span>
                  ) : (
                    <>
                      <span className="text-amber-700 font-medium">
                        {getStatusLabel('pending')} {m.pending}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="text-emerald-700 font-medium">
                        {getStatusLabel('completed')} {m.completed}
                      </span>
                      {m.postponed > 0 && (
                        <>
                          <span aria-hidden="true" className="text-slate-300">
                            ·
                          </span>
                          <span className="text-rose-700 font-medium">
                            {getStatusLabel('postponed')} {m.postponed}
                          </span>
                        </>
                      )}
                    </>
                  )}
                </div>
              </div>

              {m.items.length > 0 && (
                <div className="pt-3 border-t border-slate-100 space-y-1.5">
                  {m.items.slice(0, 2).map((appt) => {
                    const patient = patientMap[appt.patientId];
                    const shortName = patient ? formatPatientShortName(patient) : '';
                    return (
                      <div
                        key={`${appt.patientId}_${appt.id}`}
                        className="flex items-center gap-2 text-xs text-slate-600"
                      >
                        <span className="font-mono font-semibold text-slate-800 tabular-nums shrink-0">
                          {appt.date.slice(8, 10)}
                        </span>
                        <span className="truncate">
                          {shortName ? `${shortName} · ` : ''}
                          {appt.department}
                        </span>
                      </div>
                    );
                  })}
                  {m.items.length > 2 && (
                    <div className="text-[11px] text-slate-400 tabular-nums">
                      +{m.items.length - 2} {t.appointmentsShort}
                    </div>
                  )}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
};
