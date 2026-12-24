import React, { useEffect, useState } from 'react';
import {
  Car,
  Check,
  Clock,
  Copy,
  Eye,
  Loader2,
  Navigation,
  Phone,
  Plus,
  RotateCw,
} from 'lucide-react';
import {
  Appointment,
  Caregiver,
  CompanionId,
  formatPatientDisplay,
  PatientView,
  resolveCaregiverById,
  TranslatedAppointmentFields,
} from '../types/appointment';
import {
  formatThaiDateFull,
  formatTimeDisplay,
  getCountdownInfo,
} from '../utils/dateUtils';
import { buildGoogleMapsDirectionsUrl, buildTelHref } from '../utils/validation';
import {
  estimateTravelToHospital,
  launchRideHailingApp,
  TravelEstimateResult,
} from '../utils/travelUtils';
import { useLanguage } from '../i18n/LanguageContext';
import {
  AppointmentTranslateControl,
  useAppointmentTranslation,
} from './AppointmentTranslateControl';
import { CaregiverChip } from './CaregiverContactModal';

export type CompanionFilter = 'all' | CompanionId | 'unassigned';

interface UpcomingHeroProps {
  referenceDate: string;
  onReferenceDateChange: (iso: string) => void;
  companionFilter: CompanionFilter;
  onCompanionFilterChange: (filter: CompanionFilter) => void;
  availableCaregivers: Caregiver[];
  nearestAppointment: Appointment | null;
  patientMap: Record<string, PatientView>;
  counts: {
    total: number;
    pending: number;
    completed: number;
    postponed: number;
  };
  copiedId: string | null;
  onCopyLine: (appt: Appointment, translated?: Partial<TranslatedAppointmentFields> | null) => void;
  onSelectAppointment: (appt: Appointment) => void;
  onOpenCaregiverContact: (caregiver: Caregiver, patientId?: string, patientName?: string) => void;
  onOpenNewModal: () => void;
  onOpenCalendarSync: () => void;
  onQuickDownloadIcs: () => void;
  onNotify: (message: string) => void;
}

export const UpcomingHero: React.FC<UpcomingHeroProps> = ({
  referenceDate,
  nearestAppointment,
  patientMap,
  counts,
  copiedId,
  onCopyLine,
  onSelectAppointment,
  onOpenCaregiverContact,
  onOpenNewModal,
  onNotify,
}) => {
  const { lang, t } = useLanguage();
  const [checkingTravel, setCheckingTravel] = useState(false);
  const [travelResult, setTravelResult] = useState<TravelEstimateResult | null>(null);

  useEffect(() => {
    setTravelResult(null);
    setCheckingTravel(false);
  }, [nearestAppointment?.id, nearestAppointment?.hospital]);

  const countdown = nearestAppointment
    ? getCountdownInfo(nearestAppointment.date, referenceDate, lang)
    : null;
  const nearestPatient = nearestAppointment ? patientMap[nearestAppointment.patientId] : null;

  const translation = useAppointmentTranslation(
    nearestAppointment,
    nearestPatient?.fullName || '',
  );
  const activeTranslated = translation.showTranslated ? translation.translated : null;

  const shownDepartment =
    activeTranslated?.department || nearestAppointment?.department || '';
  const shownHospital = activeTranslated?.hospital || nearestAppointment?.hospital || '';
  const shownDoctor = activeTranslated?.doctorName || nearestAppointment?.doctorName || '';
  const shownClinicLocation =
    activeTranslated?.clinicLocation !== undefined && activeTranslated.clinicLocation
      ? activeTranslated.clinicLocation
      : nearestAppointment?.clinicLocation || '';
  const shownInstructions =
    activeTranslated?.instructions !== undefined && activeTranslated.instructions
      ? activeTranslated.instructions
      : nearestAppointment?.instructions || '';
  const shownPatientLabel = nearestPatient
    ? activeTranslated?.patientName
      ? nearestPatient.nickname
        ? `${nearestPatient.nickname} (${activeTranslated.patientName})`
        : activeTranslated.patientName
      : formatPatientDisplay(nearestPatient)
    : null;

  const trimmedHospital = (nearestAppointment?.hospital || '').trim();
  const mapsUrl = trimmedHospital ? buildGoogleMapsDirectionsUrl(trimmedHospital) : null;
  const telHref = buildTelHref(nearestAppointment?.departmentPhone || '');
  const patientHN = (nearestAppointment?.patientHN || '').trim();

  const formatDurationLocalized = (minutes: number): string => {
    const mins = Math.max(1, Math.round(minutes));
    if (mins < 60) return `${mins} ${t.travelMinUnit}`;
    const hours = Math.floor(mins / 60);
    const rem = mins % 60;
    return rem === 0
      ? `${hours} ${t.travelHourUnit}`
      : `${hours} ${t.travelHourUnit} ${rem} ${t.travelMinUnit}`;
  };

  const handleCheckTravel = async (forceRefresh = false) => {
    if (!trimmedHospital || checkingTravel) return;
    setCheckingTravel(true);
    try {
      const result = await estimateTravelToHospital(trimmedHospital, forceRefresh);
      setTravelResult(result);
    } finally {
      setCheckingTravel(false);
    }
  };

  const handleRideClick = async (provider: 'grab' | 'bolt') => {
    if (!trimmedHospital) return;
    await launchRideHailingApp(provider, trimmedHospital, () => {
      onNotify(`${t.copiedHospitalToast} (${trimmedHospital})`);
    });
  };

  const getTravelErrorText = (res: TravelEstimateResult): string => {
    if (res.status === 'fallback') {
      if (res.reason === 'gps_denied') return t.travelErrorPermission;
      if (res.reason === 'not_found') return t.travelErrorNotFound;
    }
    return t.travelErrorUnavailable;
  };

  return (
    <div className="flex-1 p-4 sm:p-5 bg-[#C6EEE6] lg:overflow-y-auto">
    <section
      aria-label={t.nextUpcomingLabel}
      className="cozy-card flex flex-col justify-between p-5 sm:p-5"
    >
      <div>
        {/* Eyebrow + Countdown Tag */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="font-mono text-[11px] font-bold tracking-wider text-[#0F766E]">
            {t.nextUpcomingLabel}
          </h2>
          {countdown && (
            <span
              className={`font-mono text-xs font-bold tabular-nums px-2 py-0.5 rounded border ${
                countdown.tone === 'today' || countdown.tone === 'past'
                  ? 'bg-rose-50 text-rose-800 border-rose-200'
                  : countdown.tone === 'soon'
                    ? 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]'
                    : 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]'
              }`}
            >
              {countdown.text}
            </span>
          )}
        </div>

        {nearestAppointment ? (
          <div>
            <div className="mb-2.5">
              <AppointmentTranslateControl state={translation} compact />
            </div>

            {shownPatientLabel && Object.keys(patientMap).length > 1 && (
              <p className="text-xs font-semibold text-[#0F766E] mb-1 truncate">
                {t.patientLabel}: {shownPatientLabel}
                {activeTranslated?.patientName && (
                  <span className="ml-1 text-[11px] font-normal text-sky-700">
                    ({t.phoneticNameHint})
                  </span>
                )}
              </p>
            )}

            <h3 className="text-[1.45rem] sm:text-[1.55rem] font-bold text-[#111827] leading-[1.2] tracking-tight [text-wrap:balance] mb-2">
              {shownDepartment}
            </h3>

            <div className="font-mono text-sm sm:text-[15px] font-semibold text-[#4B5563] tabular-nums mb-4 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
              <span>{formatThaiDateFull(nearestAppointment.date, lang)}</span>
              <span className="inline-flex items-center gap-1 whitespace-nowrap text-[#008080] bg-[#E8F8F5] border border-[#A3E4D7] px-2.5 py-0.5 rounded-lg text-xs sm:text-sm font-bold shrink-0">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                {formatTimeDisplay(nearestAppointment.time, lang)}
              </span>
            </div>

            {/* Hospital / Doctor / HN Meta Box */}
            <div className="bg-[#EEF5F3] border border-[#C2DCD5] rounded-xl px-3.5 py-2.5 mb-4 text-xs text-[#4B5563] leading-relaxed space-y-1">
              <div className="font-bold text-[#111827] text-[13px]">{shownHospital}</div>
              {(shownDoctor || patientHN) && (
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  {shownDoctor && <span>{shownDoctor}</span>}
                  {shownDoctor && patientHN && (
                    <span aria-hidden="true" className="text-[#9CA3AF]">
                      ·
                    </span>
                  )}
                  {patientHN && (
                    <span className="font-mono tabular-nums font-medium text-[#111827]">
                      {/^hn/i.test(patientHN) ? patientHN : `${t.hnLabel} ${patientHN}`}
                    </span>
                  )}
                </div>
              )}

              {/* Inline Travel Estimate Status */}
              {travelResult && (
                <div className="pt-1.5 mt-1.5 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  {travelResult.status === 'ok' ? (
                    <>
                      <span className="font-mono font-semibold tabular-nums text-[#0F766E]">
                        {t.travelApproxPrefix} ~{travelResult.distanceKm.toFixed(1)} {t.travelKmUnit} ·{' '}
                        {formatDurationLocalized(travelResult.durationMin)}
                      </span>
                      <button
                        type="button"
                        disabled={checkingTravel}
                        onClick={() => void handleCheckTravel(true)}
                        className="inline-flex items-center gap-1 text-[#4B5563] hover:text-[#111827] font-medium cursor-pointer disabled:opacity-50"
                      >
                        <RotateCw className="w-3 h-3" />
                        {t.retryBtn}
                      </button>
                    </>
                  ) : (
                    <span className="text-[#6B7280] leading-snug">
                      {getTravelErrorText(travelResult)}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Preparation & Clinic Location Alert */}
            {(shownClinicLocation || shownInstructions) && (
              <div
                role="note"
                className="bg-[#FFF8DF] border border-[#EED06B] rounded-2xl p-3.5 text-xs leading-relaxed text-[#7A3F06] mb-4 space-y-1.5"
              >
                {shownClinicLocation && (
                  <div>
                    <span className="font-bold text-[#78350F]">{t.clinicLocationLabel}: </span>
                    <span>{shownClinicLocation}</span>
                  </div>
                )}
                {shownInstructions && (
                  <div className="whitespace-pre-wrap">
                    <span className="font-bold text-[#78350F]">{t.preparationLabel}: </span>
                    <span>{shownInstructions}</span>
                  </div>
                )}
              </div>
            )}

            {/* Caregiver Cluster */}
            <div className="flex flex-wrap items-center gap-1.5 mb-4">
              <span className="text-xs font-semibold text-[#4B5563] mr-0.5">
                {t.companionLabel}:
              </span>
              {nearestAppointment.companions.length > 0 ? (
                nearestAppointment.companions.map((cid) => {
                  const cg = resolveCaregiverById(cid, nearestPatient?.caregivers);
                  if (!cg) return null;
                  return (
                    <CaregiverChip
                      key={cid}
                      caregiver={cg}
                      size="xs"
                      onOpenContact={(target) =>
                        onOpenCaregiverContact(
                          target,
                          nearestAppointment.patientId,
                          shownPatientLabel || undefined,
                        )
                      }
                    />
                  );
                })
              ) : (
                <span className="text-xs font-medium text-[#92400E]">{t.noCompanionYet}</span>
              )}
            </div>

            {/* 4-Column Tactile Route Actions Grid */}
            {trimmedHospital && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
                {mapsUrl && (
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`${t.travelDirectionsHint}: ${trimmedHospital}`}
                    className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2.5 text-xs font-semibold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-2xl shadow-xs transition-all active:scale-[0.98] whitespace-nowrap"
                  >
                    <Navigation className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{t.navigateBtn}</span>
                  </a>
                )}

                {mapsUrl && (
                  <button
                    type="button"
                    disabled={checkingTravel}
                    onClick={() => void handleCheckTravel(false)}
                    title={`${t.checkTravelBtn}: ${trimmedHospital}`}
                    className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2.5 text-xs font-semibold text-[#008080] bg-[#E8F8F5] hover:bg-[#D1F2EB] border border-[#A3E4D7] rounded-2xl shadow-xs transition-all active:scale-[0.98] whitespace-nowrap cursor-pointer disabled:opacity-60"
                  >
                    {checkingTravel ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    ) : (
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span className="truncate">
                      {checkingTravel ? t.checkingTravelBtn : t.checkTravelBtn}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => void handleRideClick('grab')}
                  title={`${t.callGrabBtn}: ${trimmedHospital}`}
                  className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-2xl shadow-xs transition-all active:scale-[0.98] whitespace-nowrap cursor-pointer"
                >
                  <Car className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{t.callGrabBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleRideClick('bolt')}
                  title={`${t.callBoltBtn}: ${trimmedHospital}`}
                  className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-2xl shadow-xs transition-all active:scale-[0.98] whitespace-nowrap cursor-pointer"
                >
                  <Car className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{t.callBoltBtn}</span>
                </button>
              </div>
            )}

            {/* Primary Action Row: Clear Visual Hierarchy */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onCopyLine(nearestAppointment, activeTranslated)}
                className="font-heading inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-white bg-[#06C755] hover:bg-emerald-600 rounded-2xl shadow-sm transition-all active:scale-[0.98] whitespace-nowrap cursor-pointer"
              >
                {copiedId === nearestAppointment.id ? (
                  <Check className="w-4 h-4 shrink-0" />
                ) : (
                  <Copy className="w-4 h-4 shrink-0" />
                )}
                <span>
                  {copiedId === nearestAppointment.id ? t.copiedSummaryToast : t.copySummary}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onSelectAppointment(nearestAppointment)}
                className="cozy-btn-mint inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                <Eye className="w-4 h-4 shrink-0" />
                <span>{t.viewDetails}</span>
              </button>

              {telHref && (
                <a
                  href={telHref}
                  title={`${t.callHospitalBtn}: ${nearestAppointment.departmentPhone}`}
                  className="col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#008080] bg-white hover:bg-[#E8F8F5] border border-[#A3E4D7] rounded-2xl transition-all active:scale-[0.99] whitespace-nowrap"
                >
                  <Phone className="w-3.5 h-3.5 text-[#16A085] shrink-0" />
                  <span className="truncate font-mono tabular-nums">
                    โทรโรงพยาบาล {nearestAppointment.departmentPhone.trim() || ''}
                  </span>
                </a>
              )}
            </div>
          </div>
        ) : (
          <div className="py-6 space-y-3">
            <div>
              <p className="text-base font-bold text-[#111827]">{t.noUpcomingTitle}</p>
              <p className="text-xs text-[#4B5563] mt-1 leading-relaxed">{t.noUpcomingDesc}</p>
            </div>
            <button
              type="button"
              onClick={onOpenNewModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-teal-800 rounded transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {t.importSlip}
            </button>
          </div>
        )}
      </div>

      {/* Bottom 3-Column Cozy Stat Cards */}
      <div className="pt-4 mt-5 border-t border-[#D2E3DF] grid grid-cols-3 gap-2.5 text-center">
        <div className="rounded-2xl bg-[#FFF3E6] border-[1.5px] border-[#F6B982] py-3 px-2">
          <div className="font-mono text-2xl font-bold leading-none tabular-nums text-[#C2410C]">
            {counts.pending}
          </div>
          <div className="font-heading text-[11px] font-semibold text-[#9A3412] mt-1.5">{t.statusPending}</div>
        </div>
        <div className="rounded-2xl bg-[#E4F6F2] border-[1.5px] border-[#82C9BA] py-3 px-2">
          <div className="font-mono text-2xl font-bold leading-none tabular-nums text-[#008080]">
            {counts.completed}
          </div>
          <div className="font-heading text-[11px] font-semibold text-[#0E6251] mt-1.5">{t.statusCompleted}</div>
        </div>
        <div className="rounded-2xl bg-[#FFECEC] border-[1.5px] border-[#F2A3A3] py-3 px-2">
          <div className="font-mono text-2xl font-bold leading-none tabular-nums text-[#D63031]">
            {counts.postponed}
          </div>
          <div className="font-heading text-[11px] font-semibold text-[#C0392B] mt-1.5">{t.statusPostponed}</div>
        </div>
      </div>
    </section>
    </div>
  );
};
