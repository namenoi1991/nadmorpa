import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  CheckCircle2,
  Image as ImageIcon,
  Loader2,
  PenLine,
  ScanText,
  Sparkles,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  Appointment,
  AppointmentFormValues,
  AppointmentStatus,
  Caregiver,
  CompanionId,
  formatPatientDisplay,
  getCaregiverColorTheme,
  MAX_CAREGIVERS_PER_PATIENT,
  PatientView,
  resolveCaregiverById,
  ScanSlipResult,
} from '../types/appointment';
import { formatThaiDateFull, getTodayISO } from '../utils/dateUtils';
import {
  CompressedSlipImage,
  compressSlipImage,
  LIMITS,
  matchScannedPatient,
  normalizeHospitalName,
  normalizePatientNameForMatch,
  sanitizeAppointmentInput,
} from '../utils/validation';
import { fetchAppointmentSlipImage } from '../services/firestoreService';
import { useLanguage } from '../i18n/LanguageContext';
import { getCaregiverSyncT } from '../i18n/caregiverSyncTranslations';
import { CaregiverManagerSection } from './CaregiverManagerSection';

export interface NewPatientDraft {
  fullName: string;
  nickname: string;
  notes: string;
}

export interface NewAliasDraft {
  patientId: string;
  alias: string;
}

interface AppointmentFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUid: string;
  patients: PatientView[];
  defaultPatientId: string;
  initialAppointment: Appointment | null;
  defaultDate?: string;
  canCreatePatient?: boolean;
  onNotify?: (msg: string) => void;
  onSave: (
    values: AppointmentFormValues,
    options: {
      existingAppointment: Appointment | null;
      slipAction: 'keep' | 'replace' | 'remove';
      newSlipImage: CompressedSlipImage | null;
      newPatientDraft: NewPatientDraft | null;
      newAliasToAdd?: NewAliasDraft | null;
      onPatientCreated?: (patientId: string) => void;
    },
  ) => Promise<void>;
}

function formatSaveErrorMessage(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  if (!raw) return fallback;
  if (raw.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(raw) as { error?: string };
      const inner = String(parsed.error || '');
      if (inner) return `${fallback} (${inner})`;
    } catch {
      // Fall through to raw message
    }
  }
  return raw;
}

const EMPTY_FORM = (patientId: string, dateISO: string): AppointmentFormValues => ({
  patientId,
  date: dateISO,
  time: '09:00',
  hospital: '',
  department: '',
  patientHN: '',
  clinicLocation: '',
  departmentPhone: '',
  doctorName: '',
  instructions: '',
  notes: '',
  companions: [],
  status: 'pending',
});

type ModalStage = 'capture' | 'review';
type PatientMode = 'existing' | 'new';

export const AppointmentFormModal: React.FC<AppointmentFormModalProps> = ({
  isOpen,
  onClose,
  currentUid,
  patients,
  defaultPatientId,
  initialAppointment,
  defaultDate,
  canCreatePatient = true,
  onNotify,
  onSave,
}) => {
  const { lang, t, getStatusLabel } = useLanguage();
  const ct = getCaregiverSyncT(lang);
  const [stage, setStage] = useState<ModalStage>('capture');
  const [showCaregiverManager, setShowCaregiverManager] = useState(false);
  const [form, setForm] = useState<AppointmentFormValues>(() =>
    EMPTY_FORM(defaultPatientId, defaultDate || getTodayISO()),
  );

  // Patient resolution state (auto-match existing vs auto-create new profile)
  const [patientMode, setPatientMode] = useState<PatientMode>('existing');
  const [newPatientFullName, setNewPatientFullName] = useState('');
  const [newPatientNickname, setNewPatientNickname] = useState('');
  const [newPatientNotes, setNewPatientNotes] = useState('');
  const [pendingAliasToAdd, setPendingAliasToAdd] = useState<NewAliasDraft | null>(null);
  const [aiPatientMatchBanner, setAiPatientMatchBanner] = useState<{
    kind: 'matched' | 'created_new' | 'unknown';
    text: string;
    subtext?: string;
  } | null>(null);

  const [slipPreview, setSlipPreview] = useState<string | null>(null);
  const [newSlipImage, setNewSlipImage] = useState<CompressedSlipImage | null>(null);
  const [slipAction, setSlipAction] = useState<'keep' | 'replace' | 'remove'>('keep');
  const [loadingExistingSlip, setLoadingExistingSlip] = useState(false);

  const [scanning, setScanning] = useState(false);
  const [scanNotice, setScanNotice] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const errorBannerRef = useRef<HTMLDivElement | null>(null);
  const patientsRef = useRef<PatientView[]>(patients);
  patientsRef.current = patients;
  const wasOpenRef = useRef(false);
  const lastInitApptIdRef = useRef<string | null>(null);

  const firstPatientId = patients[0]?.id || '';
  const effectiveExistingPatientId =
    form.patientId && patients.some((p) => p.id === form.patientId)
      ? form.patientId
      : defaultPatientId && patients.some((p) => p.id === defaultPatientId)
        ? defaultPatientId
        : firstPatientId;

  useEffect(() => {
    if (!isOpen) {
      wasOpenRef.current = false;
      lastInitApptIdRef.current = null;
      return;
    }

    const nextApptId = initialAppointment?.id ?? null;
    // Initialize ONLY when the modal freshly opens or switches to a different appointment to edit.
    if (wasOpenRef.current && lastInitApptIdRef.current === nextApptId) {
      return;
    }
    wasOpenRef.current = true;
    lastInitApptIdRef.current = nextApptId;

    setScanError(null);
    setScanNotice(null);
    setFormError(null);
    setShowCaregiverManager(false);
    setNewSlipImage(null);
    setSlipAction('keep');
    setAiPatientMatchBanner(null);
    setPendingAliasToAdd(null);
    setNewPatientFullName('');
    setNewPatientNickname('');
    setNewPatientNotes('');

    if (initialAppointment) {
      setStage('review');
      setPatientMode('existing');
      setForm({
        patientId: initialAppointment.patientId || '',
        date: initialAppointment.date || getTodayISO(),
        time: initialAppointment.time || '09:00',
        hospital: initialAppointment.hospital || '',
        department: initialAppointment.department || '',
        patientHN: initialAppointment.patientHN || '',
        clinicLocation: initialAppointment.clinicLocation || '',
        departmentPhone: initialAppointment.departmentPhone || '',
        doctorName: initialAppointment.doctorName || '',
        instructions: initialAppointment.instructions || '',
        notes: initialAppointment.notes || '',
        companions: Array.isArray(initialAppointment.companions)
          ? [...initialAppointment.companions]
          : [],
        status: initialAppointment.status || 'pending',
      });

      if (initialAppointment.hasSlipImage) {
        let active = true;
        setLoadingExistingSlip(true);
        fetchAppointmentSlipImage(initialAppointment.patientId, initialAppointment.id)
          .then((url) => {
            if (active) setSlipPreview(url);
          })
          .catch(() => {
            if (active) setSlipPreview(null);
          })
          .finally(() => {
            if (active) setLoadingExistingSlip(false);
          });
        return () => {
          active = false;
        };
      } else {
        setSlipPreview(null);
      }
    } else {
      setStage('capture');
      const targetPatient = defaultPatientId || firstPatientId;
      setPatientMode(targetPatient ? 'existing' : 'new');
      setForm(EMPTY_FORM(targetPatient, defaultDate || getTodayISO()));
      setSlipPreview(null);
    }
  }, [isOpen, initialAppointment, defaultDate, defaultPatientId, firstPatientId]);

  if (!isOpen) return null;

  const toggleCompanion = (id: CompanionId) => {
    setForm((prev) => {
      const exists = prev.companions.includes(id);
      if (exists) {
        return {
          ...prev,
          companions: prev.companions.filter((c) => c !== id),
        };
      }
      if (prev.companions.length >= MAX_CAREGIVERS_PER_PATIENT) {
        return prev;
      }
      return {
        ...prev,
        companions: [...prev.companions, id],
      };
    });
  };

  const activePatientForCaregivers: PatientView | null =
    initialAppointment || patientMode === 'existing'
      ? patients.find(
          (p) => p.id === (initialAppointment ? form.patientId : effectiveExistingPatientId),
        ) ?? null
      : null;

  const selectableCaregivers: Caregiver[] = (() => {
    const base = [...(activePatientForCaregivers?.caregivers ?? [])];
    const seen = new Set(base.map((c) => c.id));
    for (const cid of form.companions) {
      if (!seen.has(cid)) {
        const resolved = resolveCaregiverById(cid, base);
        if (resolved) {
          base.push(resolved);
          seen.add(cid);
        }
      }
    }
    return base;
  })();

  const handleFileSelected = async (
    e: React.ChangeEvent<HTMLInputElement>,
    runAiScan: boolean,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setScanError(null);
    setScanNotice(null);

    try {
      const compressed = await compressSlipImage(file);
      setNewSlipImage(compressed);
      setSlipPreview(compressed.dataUrl);
      setSlipAction('replace');

      if (runAiScan) {
        await runGeminiScan(compressed);
      } else {
        setStage('review');
      }
    } catch (err: unknown) {
      setScanError(err instanceof Error ? err.message : t.errorGeneric);
    }
  };

  const isNameAlreadyOnPatient = (patient: PatientView, candidateName: string): boolean => {
    const normCand = normalizePatientNameForMatch(candidateName).replace(/\s+/g, '');
    if (!normCand) return true;
    const normPrimary = normalizePatientNameForMatch(patient.fullName).replace(/\s+/g, '');
    if (normPrimary === normCand) return true;
    return (patient.altNames ?? []).some(
      (a) => normalizePatientNameForMatch(a).replace(/\s+/g, '') === normCand,
    );
  };

  const applyScannedPatientResolution = (
    scannedName: string,
    scannedHN: string,
    aiMatchedPatientId?: string,
    aiMatchReason?: string,
  ) => {
    if (initialAppointment) return;

    const currentPatients = patientsRef.current;
    const cleanName = scannedName.trim();
    const cleanHN = scannedHN.trim();
    const formattedHnNote = cleanHN
      ? /^hn/i.test(cleanHN)
        ? cleanHN
        : `HN ${cleanHN}`
      : '';

    setPendingAliasToAdd(null);

    if (!cleanName && !cleanHN && !aiMatchedPatientId) {
      if (currentPatients.length > 0) {
        setPatientMode('existing');
        setForm((prev) => ({
          ...prev,
          patientId:
            prev.patientId && currentPatients.some((p) => p.id === prev.patientId)
              ? prev.patientId
              : currentPatients[0].id,
        }));
        setAiPatientMatchBanner({
          kind: 'unknown',
          text: t.selectPatientLabel,
        });
      } else {
        setPatientMode('new');
        setAiPatientMatchBanner({
          kind: 'created_new',
          text: t.scanAutoCreatePatientBanner,
        });
      }
      return;
    }

    // 1. Deterministic match across fullName, altNames, and hospital HN history
    const localMatch = matchScannedPatient(currentPatients, cleanName, cleanHN);

    // 2. Fallback to AI cross-language transliteration / phonetic match
    const aiMatchedPatient =
      !localMatch.patient && aiMatchedPatientId
        ? currentPatients.find((p) => p.id === aiMatchedPatientId) ?? null
        : null;

    const matched = localMatch.patient ?? aiMatchedPatient;
    const matchedViaAi = !localMatch.patient && Boolean(aiMatchedPatient);

    if (matched) {
      setPatientMode('existing');
      setForm((prev) => ({ ...prev, patientId: matched.id }));

      // If matched via AI cross-language transliteration or HN with a NEW script name,
      // automatically queue it to be saved into altNames so future scans match instantly!
      let willAddAlias = false;
      if (
        cleanName.length >= 2 &&
        (matched.altNames ?? []).length < LIMITS.ALT_NAMES_MAX &&
        !isNameAlreadyOnPatient(matched, cleanName)
      ) {
        setPendingAliasToAdd({ patientId: matched.id, alias: cleanName });
        willAddAlias = true;
      }

      const headline = matchedViaAi
        ? `${t.scanMatchedAiBanner}: ${formatPatientDisplay(matched)}${aiMatchReason ? ` (${aiMatchReason})` : ''}`
        : `${t.scanMatchedExistingBanner}: ${formatPatientDisplay(matched)}`;

      setAiPatientMatchBanner({
        kind: 'matched',
        text: headline,
        subtext: willAddAlias ? `${t.scanWillAddAliasNotice}: "${cleanName}"` : undefined,
      });
    } else if (canCreatePatient) {
      setPatientMode('new');
      setNewPatientFullName(cleanName);
      setNewPatientNotes(formattedHnNote);
      setAiPatientMatchBanner({
        kind: 'created_new',
        text: cleanName
          ? `${t.scanAutoCreatePatientBanner} ("${cleanName}")`
          : t.scanAutoCreatePatientBanner,
      });
    } else {
      setPatientMode('existing');
      const fallbackId = effectiveExistingPatientId || patientsRef.current[0]?.id || '';
      if (fallbackId) {
        setForm((prev) => ({ ...prev, patientId: fallbackId }));
      }
      setAiPatientMatchBanner({
        kind: 'unknown',
        text: 'โหมดลิงก์เชิญ: ไม่สามารถสร้างโปรไฟล์ผู้ป่วยใหม่ได้ กรุณาตรวจสอบผู้ป่วยที่เลือกก่อนบันทึกครับ',
      });
    }
  };

  const runGeminiScan = async (image: CompressedSlipImage) => {
    setScanning(true);
    setScanError(null);
    setScanNotice(null);

    try {
      const existingPatientsPayload = patientsRef.current.map((p) => ({
        id: p.id,
        fullName: p.fullName,
        altNames: p.altNames ?? [],
        hns: (p.hospitalRecords ?? []).map((r) => r.hn).filter(Boolean),
      }));

      const performRequest = async () => {
        const res = await fetch('/api/scan-slip', {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            imageBase64: image.dataUrl,
            mimeType: image.mimeType,
            existingPatients: existingPatientsPayload,
            appLang: lang,
          }),
        });
        const contentType = res.headers.get('content-type') || '';
        const rawText = await res.text();
        return { res, contentType, rawText };
      };

      let attempt = await performRequest();

      if (
        !attempt.contentType.includes('application/json') ||
        attempt.rawText.trim().startsWith('<')
      ) {
        await new Promise((resolve) => setTimeout(resolve, 900));
        attempt = await performRequest();
      }

      const { res, rawText } = attempt;
      let data: Partial<ScanSlipResult> & { error?: string };

      try {
        data = JSON.parse(rawText) as Partial<ScanSlipResult> & { error?: string };
      } catch {
        throw new Error(t.errorGeneric);
      }

      if (!res.ok) {
        throw new Error(data.error || t.errorGeneric);
      }

      setForm((prev) => ({
        ...prev,
        date: data.date && LIMITS.DATE_PATTERN.test(data.date) ? data.date : prev.date,
        time: data.time && LIMITS.TIME_PATTERN.test(data.time) ? data.time : prev.time,
        hospital: data.hospital ? data.hospital : prev.hospital,
        department: data.department ? data.department : prev.department,
        patientHN: data.patientHN ? data.patientHN : prev.patientHN,
        clinicLocation: data.clinicLocation ? data.clinicLocation : prev.clinicLocation,
        departmentPhone: data.departmentPhone ? data.departmentPhone : prev.departmentPhone,
        doctorName: data.doctorName ? data.doctorName : prev.doctorName,
        instructions: data.instructions ? data.instructions : prev.instructions,
      }));

      applyScannedPatientResolution(
        data.patientFullName || '',
        data.patientHN || '',
        data.matchedPatientId || '',
        data.matchReason || '',
      );

      setScanNotice(data.note ? `${t.scanSuccessBanner} (${data.note})` : t.scanSuccessBanner);
      setStage('review');
    } catch (err: unknown) {
      setScanError(err instanceof Error ? err.message : t.errorGeneric);
    } finally {
      setScanning(false);
    }
  };

  const handleRemoveSlip = () => {
    setSlipPreview(null);
    setNewSlipImage(null);
    setSlipAction('remove');
    setScanNotice(null);
  };

  const focusMissingField = (elementId: string, message: string) => {
    setFormError(message);
    requestAnimationFrame(() => {
      const el = document.getElementById(elementId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        if ('focus' in el && typeof el.focus === 'function') {
          el.focus();
        }
      } else {
        errorBannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    let newPatientDraft: NewPatientDraft | null = null;
    let payloadToValidate = { ...form };

    if (!initialAppointment && patientMode === 'new' && canCreatePatient) {
      const fullName = newPatientFullName.trim().slice(0, LIMITS.PATIENT_FULL_NAME_MAX);
      if (!fullName) {
        focusMissingField('auto-patient-fullname', t.requiredFieldNotice);
        return;
      }
      newPatientDraft = {
        fullName,
        nickname: newPatientNickname.trim().slice(0, LIMITS.NICKNAME_MAX),
        notes: newPatientNotes.trim().slice(0, LIMITS.PATIENT_NOTES_MAX),
      };
      payloadToValidate = { ...form, patientId: 'pending_new_patient' };
    } else if (!initialAppointment) {
      const resolvedPatientId = effectiveExistingPatientId;
      if (!resolvedPatientId) {
        if (canCreatePatient) {
          setPatientMode('new');
          focusMissingField('auto-patient-fullname', t.requiredFieldNotice);
        } else {
          setFormError('โหมดลิงก์เชิญต้องมีโปรไฟล์ผู้ป่วยที่เชื่อมต่ออยู่แล้ว กรุณาเข้าสู่ระบบด้วย Google หากต้องการเพิ่มผู้ป่วยใหม่');
        }
        return;
      }
      payloadToValidate = { ...form, patientId: resolvedPatientId };
    }

    if (!payloadToValidate.date.trim() || !LIMITS.DATE_PATTERN.test(payloadToValidate.date.trim())) {
      focusMissingField('appt-date', t.requiredFieldNotice);
      return;
    }

    if (!payloadToValidate.hospital.trim()) {
      focusMissingField('appt-hospital', t.requiredFieldNotice);
      return;
    }

    if (!payloadToValidate.department.trim()) {
      focusMissingField('appt-dept', t.requiredFieldNotice);
      return;
    }

    const check = sanitizeAppointmentInput(payloadToValidate);
    if (!check.valid) {
      if (check.error?.includes('เวลา')) {
        focusMissingField('appt-time', check.error);
      } else {
        setFormError(check.error || t.requiredFieldNotice);
        requestAnimationFrame(() => {
          errorBannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
      }
      return;
    }

    const aliasDraft =
      !initialAppointment &&
      patientMode === 'existing' &&
      pendingAliasToAdd &&
      pendingAliasToAdd.patientId === check.sanitized.patientId
        ? pendingAliasToAdd
        : null;

    setSaving(true);
    try {
      await onSave(check.sanitized, {
        existingAppointment: initialAppointment,
        slipAction,
        newSlipImage,
        newPatientDraft,
        newAliasToAdd: aliasDraft,
        onPatientCreated: (createdId) => {
          setPatientMode('existing');
          setForm((prev) => ({ ...prev, patientId: createdId }));
        },
      });
      onClose();
    } catch (err: unknown) {
      setFormError(formatSaveErrorMessage(err, t.errorGeneric));
      requestAnimationFrame(() => {
        errorBannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={initialAppointment ? t.formTitleEdit : t.formTitleImport}
    >
      {/* Hidden File Inputs shared across Capture and Review stages */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => void handleFileSelected(e, true)}
      />
      <input
        ref={uploadInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => void handleFileSelected(e, true)}
      />

      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-slate-900 truncate">
              {initialAppointment
                ? t.formTitleEdit
                : stage === 'capture'
                  ? t.formTitleImport
                  : t.formTitleCreate}
            </h2>
          </div>
          <button
            type="button"
            disabled={scanning || saving}
            onClick={onClose}
            aria-label={t.closeBtn}
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* STAGE 1: Scan-First Capture Picker */}
        {stage === 'capture' && !initialAppointment ? (
          <div className="p-6 sm:p-8 overflow-y-auto space-y-6">
            {scanning ? (
              <div className="py-6 flex flex-col items-center text-center space-y-4">
                {slipPreview && (
                  <img
                    src={slipPreview}
                    alt={t.slipPhotoLabel}
                    referrerPolicy="no-referrer"
                    className="w-40 h-40 object-cover rounded-xl border border-slate-200 shadow-xs"
                  />
                )}
                <div className="inline-flex items-center gap-2.5 text-sm font-semibold text-teal-800 bg-teal-50 border border-teal-200 rounded-xl px-4 py-3">
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>{t.scanningTitle}</span>
                </div>
                <p className="text-xs text-slate-500">{t.scanningDesc}</p>
              </div>
            ) : (
              <>
                <div className="text-center space-y-2">
                  <div className="w-12 h-12 rounded-xl bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center mx-auto">
                    <ScanText className="w-6 h-6" />
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900">
                    {t.scanPromptTitle}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                    {t.scanPromptDesc}
                  </p>
                </div>

                {scanError && (
                  <div
                    role="alert"
                    className="p-3.5 text-xs sm:text-sm text-rose-800 bg-rose-50 border border-rose-200 rounded-xl leading-relaxed"
                  >
                    {scanError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="flex flex-col items-center justify-center gap-2.5 px-5 py-6 text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors cursor-pointer"
                  >
                    <Camera className="w-7 h-7" />
                    <div className="text-center">
                      <div className="text-sm font-bold">{t.takePhotoBtn}</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => uploadInputRef.current?.click()}
                    className="flex flex-col items-center justify-center gap-2.5 px-5 py-6 text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-xl transition-colors cursor-pointer"
                  >
                    <ImageIcon className="w-7 h-7 text-teal-700" />
                    <div className="text-center">
                      <div className="text-sm font-bold">{t.chooseGalleryBtn}</div>
                    </div>
                  </button>
                </div>

                {slipPreview && newSlipImage && (
                  <div className="flex items-center justify-between gap-3 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={slipPreview}
                        alt={t.slipPhotoLabel}
                        className="w-12 h-12 object-cover rounded-md border border-slate-200 shrink-0"
                      />
                      <span className="text-xs text-slate-600 truncate">{t.slipAttachmentLabel}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void runGeminiScan(newSlipImage)}
                      className="px-3 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg whitespace-nowrap cursor-pointer"
                    >
                      {t.scanAgainBtn}
                    </button>
                  </div>
                )}

                <div className="pt-4 border-t border-slate-200 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setScanError(null);
                      setStage('review');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-teal-800 underline underline-offset-4 transition-colors cursor-pointer"
                  >
                    <PenLine className="w-3.5 h-3.5" />
                    {t.manualEntryBtn}
                  </button>
                </div>
              </>
            )}
          </div>
        ) : (
          /* STAGE 2: Review & Edit Form */
          <form onSubmit={handleSubmit} noValidate className="overflow-y-auto p-6 space-y-6">
            {/* Compact Re-scan / Slip Preview Strip */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                  <ScanText className="w-4 h-4 text-teal-700 shrink-0" />
                  <span>{t.slipAttachmentLabel}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={scanning}
                    onClick={() => cameraInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {scanning ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Camera className="w-3.5 h-3.5" />
                    )}
                    {t.takePhotoBtn}
                  </button>
                  <button
                    type="button"
                    disabled={scanning}
                    onClick={() => uploadInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {t.chooseGalleryBtn}
                  </button>
                </div>
              </div>

              {scanning && (
                <div className="flex items-center gap-2 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-lg px-3 py-2">
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>{t.scanningTitle}</span>
                </div>
              )}

              {scanNotice && !scanning && (
                <div className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 leading-relaxed">
                  {scanNotice}
                </div>
              )}

              {scanError && !scanning && (
                <div
                  role="alert"
                  className="text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 leading-relaxed"
                >
                  {scanError}
                </div>
              )}

              {loadingExistingSlip && (
                <div className="text-xs text-slate-500">{t.loadingSlipPhoto}</div>
              )}

              {slipPreview && !loadingExistingSlip && (
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 pt-2 border-t border-slate-200">
                  <img
                    src={slipPreview}
                    alt={t.slipPhotoLabel}
                    referrerPolicy="no-referrer"
                    className="w-20 h-20 object-cover rounded-lg border border-slate-200 bg-white shrink-0"
                  />
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {newSlipImage && (
                        <button
                          type="button"
                          disabled={scanning}
                          onClick={() => void runGeminiScan(newSlipImage)}
                          className="px-2.5 py-1 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                        >
                          {t.scanAgainBtn}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleRemoveSlip}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        {t.removeSlipBtn}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Smart Patient Resolution Section */}
            <div className="space-y-3">
              {aiPatientMatchBanner && (
                <div
                  className={`p-3.5 rounded-xl border text-xs leading-relaxed flex items-start gap-2.5 ${
                    aiPatientMatchBanner.kind === 'matched'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : aiPatientMatchBanner.kind === 'created_new'
                        ? 'bg-teal-50 border-teal-200 text-teal-950'
                        : 'bg-amber-50 border-amber-200 text-amber-950'
                  }`}
                >
                  {aiPatientMatchBanner.kind === 'matched' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  ) : (
                    <Sparkles className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-1">
                    <p className="font-medium">{aiPatientMatchBanner.text}</p>
                    {aiPatientMatchBanner.subtext && (
                      <p className="text-[11px] text-emerald-800 font-semibold">
                        {aiPatientMatchBanner.subtext}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {!initialAppointment && patients.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPatientMode('existing');
                      if (!form.patientId && firstPatientId) {
                        setForm((prev) => ({ ...prev, patientId: firstPatientId }));
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                      patientMode === 'existing'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    {t.selectPatientLabel}
                  </button>
                  {canCreatePatient && (
                    <button
                      type="button"
                      onClick={() => setPatientMode('new')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                        patientMode === 'new'
                          ? 'bg-teal-700 text-white border-teal-700'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      {t.createNewPatientOption}
                    </button>
                  )}
                </div>
              )}

              {initialAppointment || patientMode === 'existing' ? (
                <div>
                  <label
                    htmlFor="appt-patient"
                    className="block text-sm font-semibold text-slate-800 mb-1.5"
                  >
                    {t.selectPatientLabel} <span className="text-rose-600">*</span>
                  </label>
                  <select
                    id="appt-patient"
                    required
                    disabled={Boolean(initialAppointment)}
                    value={initialAppointment ? form.patientId : effectiveExistingPatientId}
                    onChange={(e) => setForm({ ...form, patientId: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 disabled:bg-slate-50 disabled:text-slate-600"
                  >
                    {patients.map((p) => (
                      <option key={p.id} value={p.id}>
                        {formatPatientDisplay(p)}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="bg-teal-50/40 border border-teal-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-teal-900">
                    <UserPlus className="w-4 h-4 text-teal-700" />
                    <span>{t.createManualTitle}</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="auto-patient-fullname"
                        className="block text-xs font-semibold text-slate-800 mb-1"
                      >
                        {t.newPatientFullNameLabel} <span className="text-rose-600">*</span>
                      </label>
                      <input
                        id="auto-patient-fullname"
                        type="text"
                        required
                        maxLength={LIMITS.PATIENT_FULL_NAME_MAX}
                        value={newPatientFullName}
                        onChange={(e) => setNewPatientFullName(e.target.value)}
                        placeholder={t.newPatientFullNamePlaceholder}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="auto-patient-nickname"
                        className="block text-xs font-semibold text-slate-800 mb-1"
                      >
                        {t.newPatientNicknameLabel}
                      </label>
                      <input
                        id="auto-patient-nickname"
                        type="text"
                        maxLength={LIMITS.NICKNAME_MAX}
                        value={newPatientNickname}
                        onChange={(e) => setNewPatientNickname(e.target.value)}
                        placeholder={t.newPatientNicknamePlaceholder}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                      />
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor="auto-patient-notes"
                      className="block text-xs font-semibold text-slate-800 mb-1"
                    >
                      {t.patientNotesLabel}
                    </label>
                    <input
                      id="auto-patient-notes"
                      type="text"
                      maxLength={LIMITS.PATIENT_NOTES_MAX}
                      value={newPatientNotes}
                      onChange={(e) => setNewPatientNotes(e.target.value)}
                      placeholder={t.patientNotesPlaceholder}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Date & Time Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="appt-date" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  {t.dateLabel} <span className="text-rose-600">*</span>
                </label>
                <input
                  id="appt-date"
                  type="date"
                  required
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                />
                {form.date && (
                  <p className="text-xs text-teal-700 font-medium mt-1">
                    {formatThaiDateFull(form.date, lang)}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="appt-time" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  {t.timeLabel} <span className="text-rose-600">*</span>
                </label>
                <input
                  id="appt-time"
                  type="time"
                  required
                  value={form.time}
                  onChange={(e) => setForm({ ...form, time: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                />
              </div>
            </div>

            {/* Hospital & Department Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="appt-hospital" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  {t.hospitalLabel} <span className="text-rose-600">*</span>
                </label>
                <input
                  id="appt-hospital"
                  type="text"
                  list="patient-hospitals-datalist"
                  required
                  maxLength={LIMITS.HOSPITAL_MAX}
                  value={form.hospital}
                  onChange={(e) => {
                    const nextHospital = e.target.value;
                    const activePatient = patients.find(
                      (p) => p.id === (initialAppointment ? form.patientId : effectiveExistingPatientId),
                    );
                    const matchedRec = activePatient?.hospitalRecords?.find(
                      (r) =>
                        normalizeHospitalName(r.hospital) === normalizeHospitalName(nextHospital),
                    );
                    setForm((prev) => ({
                      ...prev,
                      hospital: nextHospital,
                      patientHN: !prev.patientHN.trim() && matchedRec?.hn ? matchedRec.hn : prev.patientHN,
                    }));
                  }}
                  placeholder={t.hospitalPlaceholder}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                />
                <datalist id="patient-hospitals-datalist">
                  {(
                    patients.find(
                      (p) => p.id === (initialAppointment ? form.patientId : effectiveExistingPatientId),
                    )?.hospitalRecords ?? []
                  ).map((rec) => (
                    <option key={rec.id} value={rec.hospital} />
                  ))}
                </datalist>
              </div>

              <div>
                <label htmlFor="appt-dept" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  {t.departmentLabel} <span className="text-rose-600">*</span>
                </label>
                <input
                  id="appt-dept"
                  type="text"
                  required
                  maxLength={LIMITS.DEPARTMENT_MAX}
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  placeholder={t.departmentPlaceholder}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                />
              </div>
            </div>

            {/* Hospital-specific Patient HN Row */}
            <div>
              <label htmlFor="appt-patient-hn" className="block text-sm font-semibold text-slate-800 mb-1.5">
                {t.hnLabel}
              </label>
              <input
                id="appt-patient-hn"
                type="text"
                maxLength={LIMITS.PATIENT_HN_MAX}
                value={form.patientHN}
                onChange={(e) => setForm({ ...form, patientHN: e.target.value })}
                placeholder={t.hnPlaceholder}
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
              />
              <p className="text-[11px] text-slate-500 mt-1">{t.hospitalHistoryHint}</p>
            </div>

            {/* Clinic Location & Department Phone Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="appt-clinic-location"
                  className="block text-sm font-semibold text-slate-800 mb-1.5"
                >
                  {t.clinicLocationLabel}
                </label>
                <input
                  id="appt-clinic-location"
                  type="text"
                  maxLength={LIMITS.CLINIC_LOCATION_MAX}
                  value={form.clinicLocation}
                  onChange={(e) => setForm({ ...form, clinicLocation: e.target.value })}
                  placeholder={t.clinicLocationPlaceholder}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                />
              </div>

              <div>
                <label
                  htmlFor="appt-dept-phone"
                  className="block text-sm font-semibold text-slate-800 mb-1.5"
                >
                  {t.phoneLabel}
                </label>
                <input
                  id="appt-dept-phone"
                  type="tel"
                  maxLength={LIMITS.DEPARTMENT_PHONE_MAX}
                  value={form.departmentPhone}
                  onChange={(e) => setForm({ ...form, departmentPhone: e.target.value })}
                  placeholder={t.phonePlaceholder}
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                />
              </div>
            </div>

            {/* Doctor & Status Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="appt-doctor" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  {t.doctorLabel}
                </label>
                <input
                  id="appt-doctor"
                  type="text"
                  maxLength={LIMITS.DOCTOR_MAX}
                  value={form.doctorName}
                  onChange={(e) => setForm({ ...form, doctorName: e.target.value })}
                  placeholder={t.doctorPlaceholder}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                />
              </div>

              <div>
                <label htmlFor="appt-status" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  {t.statusLabel}
                </label>
                <select
                  id="appt-status"
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as AppointmentStatus })
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                >
                  <option value="pending">{getStatusLabel('pending')}</option>
                  <option value="completed">{getStatusLabel('completed')}</option>
                  <option value="postponed">{getStatusLabel('postponed')}</option>
                </select>
              </div>
            </div>

            {/* Multi-Select Caregivers (Custom per patient + Inline Manager) */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-800">
                  {t.companionsSelectLabel}
                </span>
                {activePatientForCaregivers && (
                  <button
                    type="button"
                    onClick={() => setShowCaregiverManager((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-900 whitespace-nowrap cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5" />
                    {showCaregiverManager ? t.closeBtn : ct.manageCaregiversInlineBtn}
                  </button>
                )}
              </div>

              {selectableCaregivers.length > 0 ? (
                <div className="flex flex-wrap items-center gap-2">
                  {selectableCaregivers.map((person) => {
                    const selected = form.companions.includes(person.id);
                    const theme = getCaregiverColorTheme(person.colorIndex);
                    return (
                      <button
                        key={person.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleCompanion(person.id)}
                        className={`inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                          selected
                            ? `${theme.activeBgClass} ${theme.activeTextClass} border-transparent`
                            : `bg-white ${theme.textClass} ${theme.borderClass} ${theme.hoverBgClass}`
                        }`}
                      >
                        {selected ? (
                          <Check className="w-4 h-4 shrink-0" />
                        ) : (
                          <span
                            aria-hidden="true"
                            className={`w-2.5 h-2.5 rounded-full shrink-0 ${theme.dotClass}`}
                          />
                        )}
                        {person.name}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  {activePatientForCaregivers
                    ? ct.caregiversEmpty
                    : ct.caregiversSubtitle}
                </p>
              )}

              {activePatientForCaregivers && showCaregiverManager && (
                <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50/70">
                  <CaregiverManagerSection
                    patientId={activePatientForCaregivers.id}
                    currentUid={currentUid}
                    caregivers={activePatientForCaregivers.caregivers}
                    onNotify={onNotify}
                    onCaregiverCreated={(created) => {
                      setForm((prev) =>
                        prev.companions.includes(created.id) ||
                        prev.companions.length >= MAX_CAREGIVERS_PER_PATIENT
                          ? prev
                          : { ...prev, companions: [...prev.companions, created.id] },
                      );
                    }}
                    compact
                  />
                </div>
              )}
            </div>

            {/* Instructions / Arrival Reminder */}
            <div>
              <label
                htmlFor="appt-instructions"
                className="block text-sm font-semibold text-slate-800 mb-1.5"
              >
                {t.preparationLabel}
              </label>
              <textarea
                id="appt-instructions"
                rows={2}
                maxLength={LIMITS.INSTRUCTIONS_MAX}
                value={form.instructions}
                onChange={(e) => setForm({ ...form, instructions: e.target.value })}
                placeholder={t.instructionsPlaceholder}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
              />
            </div>

            {/* Additional Notes */}
            <div>
              <label htmlFor="appt-notes" className="block text-sm font-semibold text-slate-800 mb-1.5">
                {t.notesLabel}
              </label>
              <textarea
                id="appt-notes"
                rows={2}
                maxLength={LIMITS.NOTES_MAX}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder={t.notesPlaceholder}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
              />
            </div>

            {formError && (
              <div
                ref={errorBannerRef}
                role="alert"
                className="p-3.5 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg leading-relaxed"
              >
                {formError}
              </div>
            )}

            <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                {t.cancelBtn}
              </button>
              <button
                type="submit"
                disabled={saving || scanning}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                {saving ? t.savingBtn : t.saveAppointmentBtn}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
