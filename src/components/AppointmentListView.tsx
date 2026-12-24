import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  FileImage,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react';
import {
  Appointment,
  AppointmentStatus,
  Caregiver,
  formatPatientDisplay,
  PatientView,
  resolveCaregiverById,
  TranslatedAppointmentFields,
} from '../types/appointment';
import {
  formatThaiDateShort,
  formatTimeDisplay,
  getCountdownInfo,
  getTodayISO,
  sortAppointmentsByDateTime,
} from '../utils/dateUtils';
import { useLanguage } from '../i18n/LanguageContext';
import {
  AppointmentTranslateControl,
  useAppointmentTranslation,
} from './AppointmentTranslateControl';
import { CaregiverChip } from './CaregiverContactModal';
import { CompanionFilter } from './UpcomingHero';

interface AppointmentListViewProps {
  appointments: Appointment[];
  patientMap: Record<string, PatientView>;
  referenceDate: string;
  onReferenceDateChange: (iso: string) => void;
  companionFilter: CompanionFilter;
  onCompanionFilterChange: (filter: CompanionFilter) => void;
  availableCaregivers: Caregiver[];
  copiedId: string | null;
  onCopyLine: (appt: Appointment, translated?: Partial<TranslatedAppointmentFields> | null) => void;
  onSelectAppointment: (appt: Appointment) => void;
  onEditAppointment: (appt: Appointment) => void;
  onQuickStatusChange: (appt: Appointment, nextStatus: AppointmentStatus) => void;
  onOpenCaregiverContact: (caregiver: Caregiver, patientId?: string, patientName?: string) => void;
  onOpenNewModal: () => void;
  onNotify: (message: string) => void;
}

const STATUS_KEYS: AppointmentStatus[] = ['pending', 'postponed', 'completed'];

interface AppointmentListRowProps {
  appt: Appointment;
  patient?: PatientView;
  referenceDate: string;
  copiedId: string | null;
  onCopyLine: (appt: Appointment, translated?: Partial<TranslatedAppointmentFields> | null) => void;
  onSelectAppointment: (appt: Appointment) => void;
  onEditAppointment: (appt: Appointment) => void;
  onQuickStatusChange: (appt: Appointment, nextStatus: AppointmentStatus) => void;
  onOpenCaregiverContact: (caregiver: Caregiver, patientId?: string, patientName?: string) => void;
}

const AppointmentListRow: React.FC<AppointmentListRowProps> = ({
  appt,
  patient,
  referenceDate,
  copiedId,
  onCopyLine,
  onSelectAppointment,
  onEditAppointment,
  onQuickStatusChange,
  onOpenCaregiverContact,
}) => {
  const { lang, t, getStatusLabel } = useLanguage();
  const countdown = getCountdownInfo(appt.date, referenceDate, lang);
  const translation = useAppointmentTranslation(appt, patient?.fullName || '');
  const activeTranslated = translation.showTranslated ? translation.translated : null;

  const shownDepartment = activeTranslated?.department || appt.department || '';
  const shownHospital = activeTranslated?.hospital || appt.hospital || '';
  const shownDoctor = activeTranslated?.doctorName || appt.doctorName || '';
  const shownClinicLocation =
    activeTranslated?.clinicLocation !== undefined && activeTranslated.clinicLocation
      ? activeTranslated.clinicLocation
      : appt.clinicLocation || '';
  const shownInstructions =
    activeTranslated?.instructions !== undefined && activeTranslated.instructions
      ? activeTranslated.instructions
      : appt.instructions || '';
  const shownPatientLabel = patient
    ? activeTranslated?.patientName
      ? patient.nickname
        ? `${patient.nickname} (${activeTranslated.patientName})`
        : activeTranslated.patientName
      : formatPatientDisplay(patient)
    : null;

  const companions = Array.isArray(appt.companions) ? appt.companions : [];
  const patientHN = (appt.patientHN || '').trim();
  const hasPrep = Boolean(shownClinicLocation.trim() || shownInstructions.trim());

  const leftAccent =
    appt.status === 'pending'
      ? countdown.tone === 'today' || countdown.tone === 'past'
        ? 'border-l-[5px] border-l-[#FF6B6B]'
        : 'border-l-[5px] border-l-[#1ABC9C]'
      : appt.status === 'postponed'
        ? 'border-l-[5px] border-l-amber-400'
        : 'border-l-[5px] border-l-slate-400';

  return (
    <article
      className={`min-w-0 cozy-card ${leftAccent} px-4 sm:px-5 py-4 bg-white grid grid-cols-1 @2xl:grid-cols-[136px_minmax(0,1fr)_196px] gap-3.5 @2xl:gap-5 items-start @2xl:items-center transition-all hover:shadow-lg`}
    >
      {/* Column 1: Date, Time & Countdown Delta */}
      <button
        type="button"
        onClick={() => onSelectAppointment(appt)}
        className="flex @2xl:flex-col items-baseline @2xl:items-start gap-2.5 @2xl:gap-0.5 text-left cursor-pointer group min-w-0"
      >
        <span className="font-mono text-[15px] font-bold text-[#111827] tabular-nums group-hover:text-[#0F766E] transition-colors">
          {formatThaiDateShort(appt.date, lang)}
        </span>
        <span className="font-mono text-xs text-[#4B5563] tabular-nums">
          {formatTimeDisplay(appt.time, lang)}
        </span>
        <span
          className={`font-mono text-[11px] font-semibold tabular-nums @2xl:mt-1 ${
            appt.status === 'pending'
              ? countdown.tone === 'today' || countdown.tone === 'past'
                ? 'text-rose-700'
                : countdown.tone === 'soon'
                  ? 'text-[#92400E]'
                  : 'text-[#0F766E]'
              : 'text-[#6B7280]'
          }`}
        >
          {countdown.text}
        </span>
      </button>

      {/* Column 2: Clinical Details & Preparation */}
      <div className="min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => onSelectAppointment(appt)}
            className="block flex-1 min-w-0 text-left cursor-pointer group"
          >
            {shownPatientLabel && (
              <div className="text-[11px] font-bold text-[#0F766E] mb-0.5 truncate">
                {shownPatientLabel}
                {activeTranslated?.patientName && (
                  <span className="ml-1 font-normal text-sky-700">({t.phoneticNameHint})</span>
                )}
              </div>
            )}
            <h4 className="text-base font-bold text-[#111827] group-hover:text-[#0F766E] transition-colors leading-snug">
              {shownDepartment}
            </h4>
          </button>

          <AppointmentTranslateControl state={translation} compact stopPropagation />
        </div>

        {/* Hospital · HN · Doctor Line */}
        <div className="text-xs text-[#4B5563] mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
          <span className="font-medium text-[#111827]">{shownHospital}</span>
          {patientHN && (
            <>
              <span aria-hidden="true" className="text-[#9CA3AF]">
                ·
              </span>
              <span className="font-mono tabular-nums">
                {/^hn/i.test(patientHN) ? patientHN : `${t.hnLabel} ${patientHN}`}
              </span>
            </>
          )}
          {shownDoctor.trim() && (
            <>
              <span aria-hidden="true" className="text-[#9CA3AF]">
                ·
              </span>
              <span>{shownDoctor.trim()}</span>
            </>
          )}
        </div>

        {/* Compact Prep / Location Note */}
        {hasPrep && (
          <div className="mt-2 text-xs bg-[#F1F7F5] border border-[#C2DCD5] px-3 py-2 rounded-xl text-[#455459] leading-relaxed space-y-0.5">
            {shownClinicLocation.trim() && (
              <div>
                <strong className="text-[#111827]">{t.clinicLocationLabel}:</strong>{' '}
                {shownClinicLocation.trim()}
              </div>
            )}
            {shownInstructions.trim() && (
              <div className="line-clamp-2 whitespace-pre-wrap">
                <strong className="text-[#111827]">{t.preparationLabel}:</strong>{' '}
                {shownInstructions.trim()}
              </div>
            )}
          </div>
        )}

        {/* Caregivers + Slip Photo Link */}
        <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px]">
          {companions.length > 0 ? (
            <span className="inline-flex flex-wrap items-center gap-1.5">
              {companions.map((cid) => {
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
                        shownPatientLabel || undefined,
                      )
                    }
                  />
                );
              })}
            </span>
          ) : (
            <span className="text-[#9CA3AF]">{t.noCompanionYet}</span>
          )}

          {appt.hasSlipImage && (
            <button
              type="button"
              onClick={() => onSelectAppointment(appt)}
              className="inline-flex items-center gap-1 text-[#0F766E] hover:text-teal-900 font-semibold cursor-pointer"
            >
              <FileImage className="w-3.5 h-3.5 shrink-0" />
              {t.hasSlipBadge}
            </button>
          )}
        </div>
      </div>

      {/* Column 3: Tactile Status Selector & Inviting Action Buttons */}
      <div className="min-w-0 flex flex-col gap-2 items-stretch pt-3 @2xl:pt-0 border-t border-[#CBE0DB] @2xl:border-t-0">
        <select
          aria-label={`${t.statusLabel} ${appt.department}`}
          value={appt.status}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => onQuickStatusChange(appt, e.target.value as AppointmentStatus)}
          className="w-full px-3 py-2 text-xs font-semibold text-[#008080] bg-[#F1F7F5] border border-[#8FC7BB] hover:border-[#1ABC9C] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1ABC9C] cursor-pointer"
        >
          <option value="pending">{getStatusLabel('pending')}</option>
          <option value="completed">{getStatusLabel('completed')}</option>
          <option value="postponed">{getStatusLabel('postponed')}</option>
        </select>

        <div className="grid grid-cols-2 gap-2 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onCopyLine(appt, activeTranslated);
            }}
            className="font-heading inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#06C755] hover:bg-emerald-600 rounded-xl shadow-xs transition-all active:scale-[0.98] whitespace-nowrap cursor-pointer"
          >
            {copiedId === appt.id ? (
              <Check className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Copy className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="truncate">{copiedId === appt.id ? 'คัดลอกแล้ว' : 'ส่ง LINE'}</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onEditAppointment(appt);
            }}
            className="font-heading inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#008080] bg-[#E8F8F5] hover:bg-[#1ABC9C] hover:text-white border border-[#A3E4D7] rounded-xl transition-all active:scale-[0.98] whitespace-nowrap cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5 shrink-0" />
            <span>{t.editBtn}</span>
          </button>
        </div>
      </div>
    </article>
  );
};

export const AppointmentListView: React.FC<AppointmentListViewProps> = ({
  appointments,
  patientMap,
  referenceDate,
  onReferenceDateChange,
  companionFilter,
  onCompanionFilterChange,
  availableCaregivers,
  copiedId,
  onCopyLine,
  onSelectAppointment,
  onEditAppointment,
  onQuickStatusChange,
  onOpenCaregiverContact,
  onOpenNewModal,
}) => {
  const { t, getStatusLabel } = useLanguage();
  const [statusFilter, setStatusFilter] = useState<'all' | AppointmentStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const todayISO = getTodayISO();
  const isToday = referenceDate === todayISO;

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = appointments.filter((appt) => {
      if (statusFilter !== 'all' && appt.status !== statusFilter) return false;
      if (!q) return true;
      const patient = patientMap[appt.patientId];
      const altMatch = (patient?.altNames ?? []).some((a) => a.toLowerCase().includes(q));
      return (
        appt.hospital.toLowerCase().includes(q) ||
        appt.department.toLowerCase().includes(q) ||
        (appt.patientHN?.toLowerCase().includes(q) ?? false) ||
        (appt.clinicLocation?.toLowerCase().includes(q) ?? false) ||
        (appt.departmentPhone?.toLowerCase().includes(q) ?? false) ||
        appt.doctorName.toLowerCase().includes(q) ||
        appt.instructions.toLowerCase().includes(q) ||
        appt.notes.toLowerCase().includes(q) ||
        (patient?.fullName.toLowerCase().includes(q) ?? false) ||
        (patient?.nickname.toLowerCase().includes(q) ?? false) ||
        altMatch
      );
    });
    return sortAppointmentsByDateTime(list);
  }, [appointments, patientMap, statusFilter, searchQuery]);

  const grouped = useMemo(() => {
    const map: Record<AppointmentStatus, Appointment[]> = {
      pending: [],
      postponed: [],
      completed: [],
    };
    for (const appt of filtered) {
      map[appt.status].push(appt);
    }
    map.completed.reverse();
    return map;
  }, [filtered]);

  const statusCounts = useMemo(() => {
    return {
      all: appointments.length,
      pending: appointments.filter((a) => a.status === 'pending').length,
      postponed: appointments.filter((a) => a.status === 'postponed').length,
      completed: appointments.filter((a) => a.status === 'completed').length,
    };
  }, [appointments]);

  const sectionsToRender =
    statusFilter === 'all'
      ? STATUS_KEYS.filter((key) => grouped[key].length > 0)
      : STATUS_KEYS.filter((key) => key === statusFilter);

  return (
    <div className="flex-1 flex flex-col bg-[#C6EEE6] min-h-0 lg:overflow-hidden">
      {/* Clean Filter Bar (no squished search input or clipped tabs on mobile!) */}
      <div className="px-3 sm:px-7 py-3.5 border-b-2 border-[#B2D1C9] bg-white shadow-[0_2px_10px_-4px_rgba(14,98,81,0.12)] space-y-2.5 shrink-0">
        {/* Row 1: Full-width Equal Status Segmented Pills */}
        <div
          className="grid grid-cols-4 gap-1 p-1 bg-[#DCEBE7] border border-[#A7CFC6] rounded-2xl w-full"
          role="tablist"
          aria-label={t.statusLabel}
        >
          {(
            [
              { id: 'all', label: `ทั้งหมด`, count: statusCounts.all },
              { id: 'pending', label: getStatusLabel('pending'), count: statusCounts.pending },
              { id: 'postponed', label: getStatusLabel('postponed'), count: statusCounts.postponed },
              { id: 'completed', label: getStatusLabel('completed'), count: statusCounts.completed },
            ] as const
          ).map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-0.5 sm:px-1.5 py-2 text-[11px] sm:text-xs font-heading font-semibold rounded-xl transition-all whitespace-nowrap tabular-nums cursor-pointer ${
                  active
                    ? 'bg-white text-[#008080] border border-[#8FC7BB] shadow-xs'
                    : 'text-[#4D6166] hover:text-[#008080] border border-transparent'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            );
          })}
        </div>

        {/* Row 2: Search (full width on mobile) + Caregiver & Date */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-[#16A085] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาโรงพยาบาล แผนก ชื่อหมอ..."
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-[#F4F8F7] border border-[#9ECBC0] rounded-2xl text-[#2D3436] placeholder:text-[#57656A]/75 focus:outline-none focus:ring-2 focus:ring-[#1ABC9C] focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 shrink-0">
            <select
              aria-label={t.companionLabel}
              value={companionFilter}
              onChange={(e) => onCompanionFilterChange(e.target.value as CompanionFilter)}
              className="w-full sm:w-auto px-3 py-2 text-xs font-medium text-[#2D3436] bg-[#F4F8F7] border border-[#9ECBC0] rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#1ABC9C] cursor-pointer"
            >
              <option value="all">ผู้ดูแล: ทั้งหมด</option>
              {availableCaregivers.map((cg) => (
                <option key={cg.id} value={cg.id}>
                  {cg.name}
                </option>
              ))}
              <option value="unassigned">{t.noCompanionYet}</option>
            </select>

            <div className="flex items-center gap-1">
              <input
                id="reference-date-input"
                aria-label={t.dateLabel}
                type="date"
                value={referenceDate}
                onChange={(e) => {
                  if (e.target.value) onReferenceDateChange(e.target.value);
                }}
                className="w-full sm:w-auto px-2.5 py-2 text-xs font-mono tabular-nums text-[#2D3436] bg-[#F4F8F7] border border-[#9ECBC0] rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#1ABC9C]"
              />
              {!isToday && (
                <button
                  type="button"
                  onClick={() => onReferenceDateChange(todayISO)}
                  title={t.todayBtn}
                  className="p-2 text-[#008080] hover:bg-[#E8F8F5] border border-[#A3E4D7] rounded-2xl transition-colors cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Scrollable Schedule Stream */}
      <div className="@container flex-1 lg:overflow-y-auto overflow-x-hidden px-4 sm:px-7 py-5 space-y-5 bg-[#C6EEE6]">
        {filtered.length === 0 ? (
          <div className="border-[1.5px] border-dashed border-[#9ECBC0] rounded-2xl p-10 text-center bg-white shadow-xs">
            <p className="text-base font-bold text-[#111827]">
              {appointments.length === 0 ? t.noUpcomingTitle : t.filteredEmptyTitle}
            </p>
            <p className="text-xs text-[#4B5563] mt-1.5 mb-5">
              {appointments.length === 0 ? t.noUpcomingDesc : t.filteredEmptyDesc}
            </p>
            {appointments.length === 0 ? (
              <button
                type="button"
                onClick={onOpenNewModal}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-teal-800 rounded transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {t.importSlip}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                  onCompanionFilterChange('all');
                }}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#111827] bg-white hover:border-[#111827] border border-[#E5E7EB] rounded transition-colors whitespace-nowrap cursor-pointer"
              >
                {t.resetFilters}
              </button>
            )}
          </div>
        ) : (
          sectionsToRender.map((sectionKey) => {
            const rows = grouped[sectionKey];
            if (rows.length === 0) return null;

            return (
              <div key={sectionKey} className="space-y-3">
                <div className="font-heading text-xs font-bold tracking-wider text-[#0E6251] flex items-center gap-2 px-1">
                  <span>{getStatusLabel(sectionKey)}</span>
                  <span className="font-mono tabular-nums bg-white border border-[#B2D1C9] text-[#008080] px-2 py-0.5 rounded-full text-[11px]">{rows.length}</span>
                </div>

                <div className="space-y-3">
                  {rows.map((appt) => (
                    <AppointmentListRow
                      key={`${appt.patientId}_${appt.id}`}
                      appt={appt}
                      patient={patientMap[appt.patientId]}
                      referenceDate={referenceDate}
                      copiedId={copiedId}
                      onCopyLine={onCopyLine}
                      onSelectAppointment={onSelectAppointment}
                      onEditAppointment={onEditAppointment}
                      onQuickStatusChange={onQuickStatusChange}
                      onOpenCaregiverContact={onOpenCaregiverContact}
                    />
                  ))}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
