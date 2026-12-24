import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  FileImage,
  Loader2,
  Pill,
  Trash2,
  X,
} from 'lucide-react';
import {
  Appointment,
  AppointmentStatus,
  Caregiver,
  formatPatientDisplay,
  PatientView,
  resolveCaregiverById,
  STATUS_META,
  TranslatedAppointmentFields,
} from '../types/appointment';
import { Medication } from '../types/medication';
import {
  buildLineSummaryText,
  formatThaiDateFull,
  formatTimeDisplay,
  getCountdownInfo,
} from '../utils/dateUtils';
import {
  formatNumericQuantity,
  formatSlotDosesBreakdown,
  hasUnequalSlotDoses,
} from '../utils/medicationUtils';
import { fetchAppointmentSlipImage } from '../services/firestoreService';
import { HospitalActionRow, HospitalAlertBanner } from './HospitalConvenienceBlock';
import { useLanguage } from '../i18n/LanguageContext';
import { getMedT, getTimeSlotLabel } from '../i18n/medicationTranslations';
import {
  AppointmentTranslateControl,
  useAppointmentTranslation,
} from './AppointmentTranslateControl';
import { CaregiverChip } from './CaregiverContactModal';

interface AppointmentDetailModalProps {
  appointment: Appointment | null;
  patient: PatientView | null;
  patientMedications?: Medication[];
  referenceDate: string;
  copiedId: string | null;
  onClose: () => void;
  onEdit: (appt: Appointment) => void;
  onOpenAddMedication: (patientId: string, appointmentId: string, startDate?: string) => void;
  onEditMedication?: (med: Medication) => void;
  onOpenCaregiverContact: (caregiver: Caregiver, patientId?: string, patientName?: string) => void;
  onCopyLine: (appt: Appointment, translated?: Partial<TranslatedAppointmentFields> | null) => void;
  onQuickStatusChange: (appt: Appointment, status: AppointmentStatus) => Promise<void>;
  onDelete: (appt: Appointment) => Promise<void>;
  onNotify: (message: string) => void;
}

export const AppointmentDetailModal: React.FC<AppointmentDetailModalProps> = ({
  appointment,
  patient,
  patientMedications = [],
  referenceDate,
  copiedId,
  onClose,
  onEdit,
  onOpenAddMedication,
  onEditMedication,
  onOpenCaregiverContact,
  onCopyLine,
  onQuickStatusChange,
  onDelete,
  onNotify,
}) => {
  const { lang, t, getStatusLabel } = useLanguage();
  const mt = getMedT(lang);
  const [slipUrl, setSlipUrl] = useState<string | null>(null);
  const [loadingSlip, setLoadingSlip] = useState(false);
  const [slipError, setSlipError] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const translation = useAppointmentTranslation(appointment, patient?.fullName || '');

  useEffect(() => {
    setConfirmDelete(false);
    setSlipError(false);
    if (!appointment || !appointment.hasSlipImage) {
      setSlipUrl(null);
      setLoadingSlip(false);
      return;
    }

    let active = true;
    setLoadingSlip(true);
    fetchAppointmentSlipImage(appointment.patientId, appointment.id)
      .then((url) => {
        if (active) setSlipUrl(url);
      })
      .catch(() => {
        if (active) setSlipError(true);
      })
      .finally(() => {
        if (active) setLoadingSlip(false);
      });

    return () => {
      active = false;
    };
  }, [appointment]);

  if (!appointment) return null;

  const activeTranslated = translation.showTranslated ? translation.translated : null;

  const shownHospital = activeTranslated?.hospital || appointment.hospital;
  const shownDepartment = activeTranslated?.department || appointment.department;
  const shownClinicLocation =
    activeTranslated?.clinicLocation !== undefined && activeTranslated.clinicLocation
      ? activeTranslated.clinicLocation
      : appointment.clinicLocation;
  const shownDoctor = activeTranslated?.doctorName || appointment.doctorName;
  const shownInstructions =
    activeTranslated?.instructions !== undefined && activeTranslated.instructions
      ? activeTranslated.instructions
      : appointment.instructions;
  const shownNotes =
    activeTranslated?.notes !== undefined && activeTranslated.notes
      ? activeTranslated.notes
      : appointment.notes;

  const shownPatientLabel = patient
    ? activeTranslated?.patientName
      ? patient.nickname
        ? `${patient.nickname} (${activeTranslated.patientName})`
        : activeTranslated.patientName
      : formatPatientDisplay(patient)
    : null;

  const countdown = getCountdownInfo(appointment.date, referenceDate, lang);
  const statusMeta = STATUS_META[appointment.status];
  const lineSummary = buildLineSummaryText(
    appointment,
    referenceDate,
    patient,
    lang,
    activeTranslated,
  );

  const handleStatusClick = async (next: AppointmentStatus) => {
    if (next === appointment.status) return;
    setUpdatingStatus(true);
    try {
      await onQuickStatusChange(appointment, next);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(appointment);
      onClose();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.detailTitle}
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            {shownPatientLabel && (
              <p className="text-xs font-semibold text-teal-800 truncate">
                {t.patientLabel}: {shownPatientLabel}
                {activeTranslated?.patientName && (
                  <span className="ml-1.5 text-[11px] font-normal text-sky-700">
                    ({t.phoneticNameHint})
                  </span>
                )}
              </p>
            )}
            <h2 className="text-lg font-bold text-slate-900 truncate">{shownDepartment}</h2>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {shownHospital} ·{' '}
              <span className={`font-semibold ${statusMeta.textClass}`}>
                {getStatusLabel(appointment.status)}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeBtn}
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 space-y-6">
          {/* AI Translation & Original Language Toggle */}
          <AppointmentTranslateControl state={translation} />

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-sm">
            <div>
              <dt className="text-xs font-medium text-slate-500">
                {t.dateLabel} & {t.timeLabel}
              </dt>
              <dd className="mt-1 font-semibold text-slate-900">
                {formatThaiDateFull(appointment.date, lang)}
              </dd>
              <dd className="mt-0.5 font-mono text-xs tabular-nums text-slate-600">
                {formatTimeDisplay(appointment.time, lang)} · {countdown.text}
              </dd>
            </div>

            <div className="sm:col-span-2">
              <dt className="text-xs font-medium text-slate-500">{t.hospitalLabel}</dt>
              <dd className="mt-1.5">
                <HospitalActionRow
                  hospital={appointment.hospital}
                  displayHospital={shownHospital}
                  patientHN={appointment.patientHN}
                  departmentPhone={appointment.departmentPhone}
                  doctorName={shownDoctor}
                  size="md"
                  onNotify={onNotify}
                />
              </dd>
            </div>

            <div>
              <dt className="text-xs font-medium text-slate-500">{t.companionLabel}</dt>
              <dd className="mt-1.5 flex flex-wrap items-center gap-2">
                {appointment.companions.length > 0 ? (
                  appointment.companions.map((cid) => {
                    const cg = resolveCaregiverById(cid, patient?.caregivers);
                    if (!cg) return null;
                    return (
                      <CaregiverChip
                        key={cid}
                        caregiver={cg}
                        onOpenContact={(target) =>
                          onOpenCaregiverContact(
                            target,
                            appointment.patientId,
                            shownPatientLabel || undefined,
                          )
                        }
                      />
                    );
                  })
                ) : (
                  <span className="text-slate-400">{t.noCompanionYet}</span>
                )}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-medium text-slate-500">{t.statusLabel}</dt>
              <dd className="mt-1.5 flex items-center gap-1.5">
                {(['pending', 'completed', 'postponed'] as AppointmentStatus[]).map((st) => {
                  const active = appointment.status === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      disabled={updatingStatus}
                      onClick={() => void handleStatusClick(st)}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                        active
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {getStatusLabel(st)}
                    </button>
                  );
                })}
              </dd>
            </div>
          </dl>

          {(shownClinicLocation || shownInstructions || shownNotes) && (
            <div className="space-y-3 pt-4 border-t border-slate-200">
              <HospitalAlertBanner
                clinicLocation={shownClinicLocation}
                instructions={shownInstructions}
              />

              {shownNotes && (
                <div>
                  <h3 className="text-xs font-semibold text-slate-500 mb-1">{t.notesLabel}</h3>
                  <p className="text-sm text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 whitespace-pre-wrap leading-relaxed">
                    {shownNotes}
                  </p>
                </div>
              )}
            </div>
          )}

          {appointment.hasSlipImage && (
            <div className="pt-4 border-t border-slate-200 space-y-2">
              <h3 className="text-xs font-semibold text-slate-500">{t.slipPhotoLabel}</h3>
              {loadingSlip ? (
                <div className="h-40 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center gap-2 text-xs text-slate-500">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {t.loadingSlipPhoto}
                </div>
              ) : slipUrl && !slipError ? (
                <div className="border border-slate-200 rounded-lg overflow-hidden bg-slate-50">
                  <img
                    src={slipUrl}
                    alt={`${appointment.department} ${appointment.hospital}`}
                    referrerPolicy="no-referrer"
                    onError={() => setSlipError(true)}
                    className="w-full max-h-[380px] object-contain"
                  />
                </div>
              ) : (
                <div className="h-28 rounded-lg bg-slate-50 border border-slate-200 flex flex-col items-center justify-center gap-1.5 text-xs text-slate-500">
                  <FileImage className="w-5 h-5 text-slate-400" />
                  <span>{t.noSlipPhoto}</span>
                </div>
              )}
            </div>
          )}

          {/* Medications linked to this appointment + Quick Scan/Add Button */}
          <div className="pt-4 border-t border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5">
                <Pill className="w-4 h-4 text-teal-700 shrink-0" />
                <h3 className="text-xs font-semibold text-slate-700">
                  {mt.inventoryTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAddMedication(appointment.patientId, appointment.id, appointment.date);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Pill className="w-3.5 h-3.5" />
                {mt.addOrScanBtn}
              </button>
            </div>

            {(() => {
              const linkedMeds = patientMedications.filter(
                (m) => m.linkedAppointmentId === appointment.id,
              );
              if (linkedMeds.length === 0) {
                return (
                  <p className="text-xs text-slate-500">
                    {mt.emptyDesc}
                  </p>
                );
              }
              return (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg bg-slate-50/60">
                  {linkedMeds.map((med) => (
                    <div
                      key={med.id}
                      className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate">{med.name}</p>
                        <p className="text-slate-600 mt-0.5">
                          {hasUnequalSlotDoses(med.timesOfDay, med.slotDoses)
                            ? `${formatSlotDosesBreakdown(
                                med.timesOfDay,
                                med.slotDoses,
                                med.doseAmount,
                                (s) => getTimeSlotLabel(s, lang),
                                ' / ',
                              )} ${med.doseUnit}`
                            : `${formatNumericQuantity(med.doseAmount)} ${med.doseUnit} · ${med.timesOfDay
                                .map((s) => getTimeSlotLabel(s, lang))
                                .join(' / ')}`}
                        </p>
                      </div>
                      {onEditMedication && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onEditMedication(med);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-teal-800 hover:bg-teal-50 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                          {t.editBtn}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>

          <div className="pt-4 border-t border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-slate-500">{t.copySummary}</h3>
              <button
                type="button"
                onClick={() => onCopyLine(appointment, activeTranslated)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                {copiedId === appointment.id ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedId === appointment.id ? t.copiedSummaryToast : t.copySummary}
              </button>
            </div>
            <pre className="text-xs font-sans text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3.5 whitespace-pre-wrap leading-relaxed select-all">
              {lineSummary}
            </pre>
          </div>
        </div>

        {/* Footer: Both owner and share-code members can edit & delete APPOINTMENTS */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div>
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {t.deleteApptBtn}
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-rose-700">
                  {t.confirmDeleteApptPrompt}
                </span>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => void handleConfirmDelete()}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  {deleting ? t.deleting : t.confirmDeleteBtn}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  {t.cancelBtn}
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(appointment);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Edit3 className="w-4 h-4" />
              {t.editBtn}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-200/70 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {t.closeBtn}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
