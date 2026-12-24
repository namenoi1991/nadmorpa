import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  Image as ImageIcon,
  Loader2,
  PenLine,
  Pill,
  ScanText,
  X,
} from 'lucide-react';
import { Appointment, formatPatientDisplay, PatientView } from '../types/appointment';
import {
  MEAL_TIMINGS,
  MealTiming,
  MEDICATION_SLOT_DEFAULT_TIMES,
  MEDICATION_TIME_SLOTS,
  MEDICATION_TYPES,
  Medication,
  MedicationFormValues,
  MedicationSummarySource,
  MedicationTimeSlot,
  MedicationType,
  MedicationUsageMode,
  ScannedMedicationItem,
  ScanMedicationResponse,
} from '../types/medication';
import { useLanguage } from '../i18n/LanguageContext';
import {
  getMealTimingLabel,
  getMedT,
  getMedTypeLabel,
  getTimeSlotLabel,
} from '../i18n/medicationTranslations';
import { formatThaiDateShort, getTodayISO } from '../utils/dateUtils';
import { compressSlipImage } from '../utils/validation';
import {
  calculateMedicationSupply,
  clearLocalMedSlotTimes,
  defaultUnitForMedType,
  formatNumericQuantity,
  getAmountPerScheduledDay,
  getAverageSlotDose,
  hasCustomSlotTimes,
  hasUnequalSlotDoses,
  normalizeSlotTimes,
  requestMedicationSummary,
  sanitizeMedicationInput,
  stripSlotDosesLine,
} from '../utils/medicationUtils';
import { MedicationSummaryCard } from './MedicationSummaryCard';

interface MedicationFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  patients: PatientView[];
  defaultPatientId: string;
  initialMedication: Medication | null;
  linkedAppointmentId?: string;
  defaultStartDate?: string;
  nextAppointmentByPatient: Record<string, Appointment | null>;
  onSave: (
    values: MedicationFormValues,
    existingMedication: Medication | null,
  ) => Promise<void>;
}

export const MedicationFormModal: React.FC<MedicationFormModalProps> = ({
  isOpen,
  onClose,
  patients,
  defaultPatientId,
  initialMedication,
  linkedAppointmentId = '',
  defaultStartDate,
  nextAppointmentByPatient,
  onSave,
}) => {
  const { lang, t } = useLanguage();
  const mt = getMedT(lang);
  const todayISO = getTodayISO();

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const summaryReqIdRef = useRef(0);
  const wasOpenRef = useRef(false);
  const lastInitMedIdRef = useRef<string | null>(null);

  const [step, setStep] = useState<'scan-prompt' | 'scanning' | 'form'>('scan-prompt');
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanNote, setScanNote] = useState<string | null>(null);
  const [detectedList, setDetectedList] = useState<ScannedMedicationItem[]>([]);
  const [selectedDetectedIdx, setSelectedDetectedIdx] = useState<number>(0);
  const [savedDetectedIndices, setSavedDetectedIndices] = useState<number[]>([]);

  // Form fields
  const [patientId, setPatientId] = useState('');
  const [name, setName] = useState('');
  const [type, setType] = useState<MedicationType>('tablet');
  const [usageMode, setUsageMode] = useState<MedicationUsageMode>('continuous');
  const [doseAmountStr, setDoseAmountStr] = useState('1');
  const [usePerSlotDose, setUsePerSlotDose] = useState(false);
  const [slotDoseStrs, setSlotDoseStrs] = useState<Record<MedicationTimeSlot, string>>({
    morning: '1',
    noon: '1',
    evening: '1',
    bedtime: '1',
  });
  const [slotTimeStrs, setSlotTimeStrs] = useState<Record<MedicationTimeSlot, string>>({
    ...MEDICATION_SLOT_DEFAULT_TIMES,
  });
  const [doseUnit, setDoseUnit] = useState('เม็ด');
  const [timesOfDay, setTimesOfDay] = useState<MedicationTimeSlot[]>(['morning', 'evening']);
  const [mealTiming, setMealTiming] = useState<MealTiming>('after_meal');
  const [frequencyDaysStr, setFrequencyDaysStr] = useState('1');
  const [totalQuantityStr, setTotalQuantityStr] = useState('30');
  const [startDate, setStartDate] = useState(todayISO);
  const [expiryDate, setExpiryDate] = useState('');
  const [instructions, setInstructions] = useState('');
  const [isActive, setIsActive] = useState(true);

  // AI Summary state
  const [summaryWhat, setSummaryWhat] = useState('');
  const [summaryPurpose, setSummaryPurpose] = useState('');
  const [summaryEffects, setSummaryEffects] = useState('');
  const [summaryPrecautions, setSummaryPrecautions] = useState('');
  const [summaryLang, setSummaryLang] = useState('');
  const [summarySources, setSummarySources] = useState<MedicationSummarySource[]>([]);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const triggerSummary = async (
    medName: string,
    medType: MedicationType,
    medInstructions: string,
  ) => {
    const trimmed = medName.trim();
    if (!trimmed) return;
    const reqId = ++summaryReqIdRef.current;
    setSummaryLoading(true);
    setSummaryError(null);
    try {
      const result = await requestMedicationSummary({
        medicationName: trimmed,
        medicationType: medType,
        instructions: medInstructions,
        targetLang: lang,
      });
      if (reqId !== summaryReqIdRef.current) return;
      setSummaryWhat(result.what);
      setSummaryPurpose(result.purpose);
      setSummaryEffects(result.effects);
      setSummaryPrecautions(result.precautions);
      setSummaryLang(result.lang);
      setSummarySources(result.sources);
    } catch {
      if (reqId !== summaryReqIdRef.current) return;
      setSummaryError(mt.summaryErrorText);
    } finally {
      if (reqId === summaryReqIdRef.current) {
        setSummaryLoading(false);
      }
    }
  };

  const applyScannedItem = (item: ScannedMedicationItem, autoSummarize = true) => {
    const resolvedMode: MedicationUsageMode =
      item.type === 'topical'
        ? 'as_needed'
        : item.usageMode === 'as_needed'
          ? 'as_needed'
          : 'continuous';
    const nextSlots: MedicationTimeSlot[] =
      item.timesOfDay.length > 0 ? item.timesOfDay : ['morning'];
    const unequal = hasUnequalSlotDoses(nextSlots, item.slotDoses);
    const baseDose = String(item.doseAmount || 1);
    const nextSlotStrs: Record<MedicationTimeSlot, string> = {
      morning: String(item.slotDoses?.morning ?? baseDose),
      noon: String(item.slotDoses?.noon ?? baseDose),
      evening: String(item.slotDoses?.evening ?? baseDose),
      bedtime: String(item.slotDoses?.bedtime ?? baseDose),
    };
    const nextTimeStrs: Record<MedicationTimeSlot, string> = {
      morning: item.slotTimes?.morning || MEDICATION_SLOT_DEFAULT_TIMES.morning,
      noon: item.slotTimes?.noon || MEDICATION_SLOT_DEFAULT_TIMES.noon,
      evening: item.slotTimes?.evening || MEDICATION_SLOT_DEFAULT_TIMES.evening,
      bedtime: item.slotTimes?.bedtime || MEDICATION_SLOT_DEFAULT_TIMES.bedtime,
    };
    const cleanInstructions = stripSlotDosesLine(item.instructions || '');
    setName(item.name);
    setType(item.type);
    setUsageMode(resolvedMode);
    setUsePerSlotDose(unequal);
    setSlotDoseStrs(nextSlotStrs);
    setSlotTimeStrs(nextTimeStrs);
    setDoseAmountStr(
      unequal
        ? String(getAverageSlotDose(nextSlots, item.slotDoses, item.doseAmount || 1))
        : baseDose,
    );
    setDoseUnit(item.doseUnit || defaultUnitForMedType(item.type, lang));
    setTimesOfDay(nextSlots);
    setMealTiming(item.mealTiming || (item.type === 'topical' ? 'anytime' : 'after_meal'));
    setFrequencyDaysStr(String(item.frequencyDays || 1));
    setTotalQuantityStr(item.totalQuantity > 0 ? String(item.totalQuantity) : '');
    setStartDate(item.startDate || defaultStartDate || todayISO);
    setExpiryDate(item.expiryDate || '');
    setInstructions(cleanInstructions);
    setSummaryWhat('');
    setSummaryPurpose('');
    setSummaryEffects('');
    setSummaryPrecautions('');
    setSummaryLang('');
    setSummarySources([]);
    setSummaryError(null);
    if (autoSummarize && item.name.trim()) {
      void triggerSummary(item.name, item.type, cleanInstructions);
    }
  };

  useEffect(() => {
    if (!isOpen) {
      wasOpenRef.current = false;
      lastInitMedIdRef.current = null;
      return;
    }
    const nextMedId = initialMedication?.id ?? null;
    if (wasOpenRef.current && lastInitMedIdRef.current === nextMedId) {
      return;
    }
    wasOpenRef.current = true;
    lastInitMedIdRef.current = nextMedId;

    summaryReqIdRef.current += 1;
    setScanError(null);
    setScanNote(null);
    setFormError(null);
    setSummaryError(null);
    setSummaryLoading(false);
    setSummarySources([]);
    setDetectedList([]);
    setSelectedDetectedIdx(0);
    setSavedDetectedIndices([]);

    if (initialMedication) {
      const initSlots: MedicationTimeSlot[] =
        initialMedication.timesOfDay.length > 0 ? initialMedication.timesOfDay : ['morning'];
      const unequal = hasUnequalSlotDoses(initSlots, initialMedication.slotDoses);
      const baseDose = String(initialMedication.doseAmount);
      setStep('form');
      setPatientId(initialMedication.patientId);
      setName(initialMedication.name);
      setType(initialMedication.type);
      setUsageMode(
        initialMedication.usageMode ||
          (initialMedication.type === 'topical' ? 'as_needed' : 'continuous'),
      );
      setUsePerSlotDose(unequal);
      setSlotDoseStrs({
        morning: String(initialMedication.slotDoses?.morning ?? baseDose),
        noon: String(initialMedication.slotDoses?.noon ?? baseDose),
        evening: String(initialMedication.slotDoses?.evening ?? baseDose),
        bedtime: String(initialMedication.slotDoses?.bedtime ?? baseDose),
      });
      setSlotTimeStrs({
        morning: initialMedication.slotTimes?.morning || MEDICATION_SLOT_DEFAULT_TIMES.morning,
        noon: initialMedication.slotTimes?.noon || MEDICATION_SLOT_DEFAULT_TIMES.noon,
        evening: initialMedication.slotTimes?.evening || MEDICATION_SLOT_DEFAULT_TIMES.evening,
        bedtime: initialMedication.slotTimes?.bedtime || MEDICATION_SLOT_DEFAULT_TIMES.bedtime,
      });
      setDoseAmountStr(baseDose);
      setDoseUnit(initialMedication.doseUnit);
      setTimesOfDay(initSlots);
      setMealTiming(initialMedication.mealTiming);
      setFrequencyDaysStr(String(initialMedication.frequencyDays || 1));
      setTotalQuantityStr(
        initialMedication.totalQuantity > 0 ? String(initialMedication.totalQuantity) : '',
      );
      setStartDate(initialMedication.startDate || todayISO);
      setExpiryDate(initialMedication.expiryDate || '');
      setInstructions(stripSlotDosesLine(initialMedication.instructions || ''));
      setSummaryWhat(initialMedication.summaryWhat || '');
      setSummaryPurpose(initialMedication.summaryPurpose || '');
      setSummaryEffects(initialMedication.summaryEffects || '');
      setSummaryPrecautions(initialMedication.summaryPrecautions || '');
      setSummaryLang(initialMedication.summaryLang || '');
      setIsActive(initialMedication.isActive);
    } else {
      setStep('scan-prompt');
      setPatientId(defaultPatientId || patients[0]?.id || '');
      setName('');
      setType('tablet');
      setUsageMode('continuous');
      setUsePerSlotDose(false);
      setSlotDoseStrs({ morning: '1', noon: '1', evening: '1', bedtime: '1' });
      setSlotTimeStrs({ ...MEDICATION_SLOT_DEFAULT_TIMES });
      setDoseAmountStr('1');
      setDoseUnit(defaultUnitForMedType('tablet', lang));
      setTimesOfDay(['morning', 'evening']);
      setMealTiming('after_meal');
      setFrequencyDaysStr('1');
      setTotalQuantityStr('30');
      setStartDate(defaultStartDate || todayISO);
      setExpiryDate('');
      setInstructions('');
      setSummaryWhat('');
      setSummaryPurpose('');
      setSummaryEffects('');
      setSummaryPrecautions('');
      setSummaryLang('');
      setIsActive(true);
    }
  }, [isOpen, initialMedication, defaultPatientId, defaultStartDate, patients, todayISO, lang]);

  const activeSlotDosesMap = useMemo<Partial<Record<MedicationTimeSlot, number>> | undefined>(() => {
    if (!usePerSlotDose || timesOfDay.length < 2) return undefined;
    const map: Partial<Record<MedicationTimeSlot, number>> = {};
    for (const slot of timesOfDay) {
      const v = Number(slotDoseStrs[slot]);
      if (Number.isFinite(v) && v > 0) {
        map[slot] = v;
      }
    }
    return map;
  }, [usePerSlotDose, timesOfDay, slotDoseStrs]);

  const effectivePerScheduledDayTotal = useMemo(() => {
    const activeSlots = timesOfDay.length > 0 ? timesOfDay : (['morning'] as MedicationTimeSlot[]);
    return getAmountPerScheduledDay(
      activeSlots,
      Number(doseAmountStr) || 0,
      activeSlotDosesMap,
    );
  }, [timesOfDay, doseAmountStr, activeSlotDosesMap]);

  const liveSupply = useMemo(() => {
    const nextAppt = patientId ? nextAppointmentByPatient[patientId] ?? null : null;
    const activeSlots = timesOfDay.length > 0 ? timesOfDay : (['morning'] as MedicationTimeSlot[]);
    const computedDose =
      activeSlotDosesMap && activeSlots.length >= 2
        ? getAverageSlotDose(activeSlots, activeSlotDosesMap, Number(doseAmountStr) || 1)
        : Number(doseAmountStr) || 0;
    return calculateMedicationSupply(
      {
        usageMode,
        doseAmount: computedDose,
        slotDoses: activeSlotDosesMap,
        timesOfDay: activeSlots,
        frequencyDays: Math.max(1, Math.round(Number(frequencyDaysStr) || 1)),
        totalQuantity: Number(totalQuantityStr) || 0,
        startDate,
        expiryDate,
      },
      todayISO,
      nextAppt?.date ?? null,
    );
  }, [
    patientId,
    nextAppointmentByPatient,
    usageMode,
    doseAmountStr,
    activeSlotDosesMap,
    timesOfDay,
    frequencyDaysStr,
    totalQuantityStr,
    startDate,
    expiryDate,
    todayISO,
  ]);

  if (!isOpen) return null;

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setScanError(null);
    setScanNote(null);
    setStep('scanning');

    try {
      const compressed = await compressSlipImage(file);
      const res = await fetch('/api/scan-medication', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: compressed.dataUrl,
          mimeType: compressed.mimeType,
          appLang: lang,
        }),
      });
      const text = await res.text();
      let data: Partial<ScanMedicationResponse> & { error?: string } = {};
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error(t.errorGeneric);
      }
      if (!res.ok) {
        throw new Error(data.error || t.errorGeneric);
      }

      const items = Array.isArray(data.medications) ? data.medications : [];
      if (data.note) setScanNote(data.note);

      if (items.length === 0) {
        setStep('form');
        setScanError(data.note || t.errorGeneric);
        return;
      }

      setDetectedList(items);
      setSelectedDetectedIdx(0);
      setSavedDetectedIndices([]);
      applyScannedItem(items[0], true);
      setStep('form');
    } catch (err: unknown) {
      setScanError(err instanceof Error ? err.message : t.errorGeneric);
      setStep('scan-prompt');
    } finally {
      if (cameraInputRef.current) cameraInputRef.current.value = '';
      if (galleryInputRef.current) galleryInputRef.current.value = '';
    }
  };

  const toggleTimeSlot = (slot: MedicationTimeSlot) => {
    setTimesOfDay((prev) => {
      if (prev.includes(slot)) {
        return prev.length > 1 ? prev.filter((s) => s !== slot) : prev;
      }
      // Seed newly added slot with current base dose if empty
      setSlotDoseStrs((cur) => {
        if (cur[slot] && Number(cur[slot]) > 0) return cur;
        return { ...cur, [slot]: doseAmountStr && Number(doseAmountStr) > 0 ? doseAmountStr : '1' };
      });
      return MEDICATION_TIME_SLOTS.filter((s) => s === slot || prev.includes(s));
    });
  };

  const handleTogglePerSlotDose = (nextEnabled: boolean) => {
    if (nextEnabled) {
      const seed = doseAmountStr && Number(doseAmountStr) > 0 ? doseAmountStr : '1';
      setSlotDoseStrs((cur) => {
        const updated = { ...cur };
        for (const slot of timesOfDay) {
          if (!updated[slot] || Number(updated[slot]) <= 0) {
            updated[slot] = seed;
          }
        }
        return updated;
      });
      setUsePerSlotDose(true);
    } else {
      const firstSlot = timesOfDay[0];
      const fallback = firstSlot && Number(slotDoseStrs[firstSlot]) > 0 ? slotDoseStrs[firstSlot] : doseAmountStr || '1';
      setDoseAmountStr(fallback);
      setUsePerSlotDose(false);
    }
  };

  const handleTypeChange = (nextType: MedicationType) => {
    setType(nextType);
    // Auto-switch unit only if current unit looks like one of the standard defaults
    const standardUnits = new Set([
      'เม็ด',
      'มล.',
      'หยด',
      'ยูนิต',
      'ครั้ง',
      'tablet',
      'mL',
      'drops',
      'units',
      'dose',
      'time',
      '片',
      '毫升',
      '滴',
      '单位',
      '次',
      '錠',
      '単位',
      '回',
      '정',
      '방울',
      '단위',
      '회',
      'таб.',
      'мл',
      'кап.',
      'ЕД',
      'доз',
      'раз',
    ]);
    if (!doseUnit.trim() || standardUnits.has(doseUnit.trim())) {
      setDoseUnit(defaultUnitForMedType(nextType, lang));
    }
    if (nextType === 'topical') {
      setUsageMode('as_needed');
      if (!initialMedication && totalQuantityStr === '30') {
        setTotalQuantityStr('');
      }
      if (mealTiming === 'after_meal') {
        setMealTiming('anytime');
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    let resolvedDoseAmount = Number(doseAmountStr);
    let resolvedSlotDoses: Partial<Record<MedicationTimeSlot, number>> | undefined;

    if (usePerSlotDose && timesOfDay.length >= 2) {
      const parsedMap: Partial<Record<MedicationTimeSlot, number>> = {};
      for (const slot of timesOfDay) {
        const val = Number(slotDoseStrs[slot]);
        if (!Number.isFinite(val) || val <= 0 || val > 10000) {
          setFormError(
            lang === 'th'
              ? `กรุณาระบุจำนวนยามื้อ "${getTimeSlotLabel(slot, lang)}" ให้มากกว่า 0`
              : `Please enter a valid dose (> 0) for ${getTimeSlotLabel(slot, lang)}`,
          );
          return;
        }
        parsedMap[slot] = val;
      }
      if (hasUnequalSlotDoses(timesOfDay, parsedMap)) {
        resolvedSlotDoses = parsedMap;
        resolvedDoseAmount = getAverageSlotDose(timesOfDay, parsedMap, 1);
      } else {
        resolvedDoseAmount = parsedMap[timesOfDay[0]] ?? 1;
      }
    }

    const normalizedTimes = normalizeSlotTimes(timesOfDay, slotTimeStrs);
    const resolvedSlotTimes = hasCustomSlotTimes(timesOfDay, normalizedTimes)
      ? normalizedTimes
      : undefined;

    const payload: MedicationFormValues = {
      patientId,
      name,
      type,
      usageMode,
      doseAmount: resolvedDoseAmount,
      ...(resolvedSlotDoses ? { slotDoses: resolvedSlotDoses } : {}),
      ...(resolvedSlotTimes ? { slotTimes: resolvedSlotTimes } : {}),
      doseUnit,
      timesOfDay,
      mealTiming,
      frequencyDays: Math.max(1, Math.round(Number(frequencyDaysStr) || 1)),
      totalQuantity: Number(totalQuantityStr) || 0,
      startDate,
      expiryDate,
      linkedAppointmentId: initialMedication?.linkedAppointmentId ?? linkedAppointmentId,
      instructions: stripSlotDosesLine(instructions),
      summaryWhat,
      summaryPurpose,
      summaryEffects,
      summaryPrecautions,
      summaryLang: summaryLang || (summaryWhat ? lang : ''),
      isActive,
    };

    const { valid, error } = sanitizeMedicationInput(payload);
    if (!valid) {
      setFormError(error || t.requiredFieldNotice);
      return;
    }

    setSaving(true);
    try {
      await onSave(payload, initialMedication);
      if (initialMedication?.id) {
        clearLocalMedSlotTimes(initialMedication.id);
      }

      // If multiple drugs were detected from a single prescription/receipt, advance to the next unsaved one
      if (!initialMedication && detectedList.length > 1) {
        const nextSaved = Array.from(new Set([...savedDetectedIndices, selectedDetectedIdx]));
        setSavedDetectedIndices(nextSaved);
        const nextIdx = detectedList.findIndex((_, idx) => !nextSaved.includes(idx));
        if (nextIdx >= 0) {
          setSelectedDetectedIdx(nextIdx);
          applyScannedItem(detectedList[nextIdx], true);
          return;
        }
      }
      onClose();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : t.errorGeneric);
    } finally {
      setSaving(false);
    }
  };

  const nextAppt = patientId ? nextAppointmentByPatient[patientId] ?? null : null;

  return (
    <div
      className="fixed inset-0 z-[60] bg-slate-900/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={initialMedication ? mt.formTitleEdit : mt.formTitleCreate}
    >
      {/* Hidden native camera & gallery file inputs */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => void handleFileSelected(e.target.files?.[0])}
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => void handleFileSelected(e.target.files?.[0])}
      />

      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Pill className="w-5 h-5 text-teal-700 shrink-0" />
            <h2 className="text-base font-bold text-slate-900 truncate">
              {initialMedication ? mt.formTitleEdit : mt.formTitleCreate}
            </h2>
          </div>
          <button
            type="button"
            disabled={saving || step === 'scanning'}
            onClick={onClose}
            aria-label={t.closeBtn}
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {/* Step 1: AI Scan Launcher */}
          {step === 'scan-prompt' && (
            <div className="space-y-5">
              {/* Patient selector right at top if multiple patients */}
              {patients.length > 1 && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {t.selectPatientLabel}
                  </label>
                  <select
                    value={patientId}
                    onChange={(e) => setPatientId(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                  >
                    {patients.map((p) => (
                      <option key={p.id} value={p.id}>
                        {formatPatientDisplay(p)}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="border border-slate-200 rounded-xl p-6 bg-slate-50/70 text-center space-y-4">
                <div className="w-12 h-12 rounded-xl bg-teal-50 border border-teal-200 text-teal-700 inline-flex items-center justify-center mx-auto">
                  <ScanText className="w-6 h-6" />
                </div>
                <div className="space-y-1.5 max-w-md mx-auto">
                  <h3 className="text-base font-bold text-slate-900">{mt.scanCardTitle}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{mt.scanCardDesc}</p>
                </div>

                {scanError && (
                  <p
                    role="alert"
                    className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3.5 py-2.5 text-left"
                  >
                    {scanError}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Camera className="w-4 h-4 shrink-0" />
                    {mt.takePhotoBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-teal-900 bg-white hover:bg-teal-50 border border-teal-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <ImageIcon className="w-4 h-4 text-teal-700 shrink-0" />
                    {mt.chooseGalleryBtn}
                  </button>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setStep('form')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-teal-800 underline underline-offset-4 cursor-pointer"
                  >
                    <PenLine className="w-3.5 h-3.5" />
                    {mt.manualEntryBtn}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Scanning Loader */}
          {step === 'scanning' && (
            <div className="py-12 text-center space-y-3">
              <Loader2 className="w-8 h-8 animate-spin text-teal-700 mx-auto" />
              <p className="text-sm font-bold text-slate-900">{mt.scanningTitle}</p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">{mt.scanningDesc}</p>
            </div>
          )}

          {/* Step 3: Form + Live Supply Calculator + AI 4-Section Summary */}
          {step === 'form' && (
            <form id="medication-form" onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
              {/* Top Rescan / Multi-Drug Selector */}
              {!initialMedication && (
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="text-xs text-slate-500">
                    {scanNote ? <span className="text-amber-700 font-medium">{scanNote}</span> : mt.scanCardTitle}
                  </div>
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    {mt.scanAgainBtn}
                  </button>
                </div>
              )}

              {detectedList.length > 1 && (
                <div className="bg-teal-50/70 border border-teal-200 rounded-xl p-3.5 space-y-2">
                  <div>
                    <p className="text-xs font-bold text-teal-950">
                      {mt.multiDetectedTitle} ({detectedList.length})
                    </p>
                    <p className="text-[11px] text-teal-800">{mt.multiDetectedHint}</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {detectedList.map((item, idx) => {
                      const active = idx === selectedDetectedIdx;
                      const done = savedDetectedIndices.includes(idx);
                      return (
                        <button
                          key={`${item.name}_${idx}`}
                          type="button"
                          onClick={() => {
                            setSelectedDetectedIdx(idx);
                            applyScannedItem(item, true);
                          }}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                            active
                              ? 'bg-teal-700 text-white border-teal-700'
                              : done
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {done && <Check className="w-3 h-3 shrink-0" />}
                          <span className="truncate max-w-[180px]">
                            {idx + 1}. {item.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {formError && (
                <div
                  role="alert"
                  className="p-3 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg"
                >
                  {formError}
                </div>
              )}

              {/* Patient & Medication Name */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                <div className="sm:col-span-5">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {t.patientLabel} *
                  </label>
                  <select
                    value={patientId}
                    disabled={Boolean(initialMedication)}
                    onChange={(e) => setPatientId(e.target.value)}
                    className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  >
                    {patients.map((p) => (
                      <option key={p.id} value={p.id}>
                        {formatPatientDisplay(p)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-7">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {mt.nameLabel} *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={150}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    onBlur={() => {
                      if (name.trim().length >= 3 && !summaryWhat && !summaryLoading) {
                        void triggerSummary(name, type, instructions);
                      }
                    }}
                    placeholder={mt.namePlaceholder}
                    className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
              </div>

              {/* Medication Type & Dose Amount / Unit */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                <div className="sm:col-span-5">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {mt.typeLabel}
                  </label>
                  <select
                    value={type}
                    onChange={(e) => handleTypeChange(e.target.value as MedicationType)}
                    className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                  >
                    {MEDICATION_TYPES.map((mtType) => (
                      <option key={mtType} value={mtType}>
                        {getMedTypeLabel(mtType, lang)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {usePerSlotDose && timesOfDay.length >= 2
                      ? lang === 'th'
                        ? 'รวมต่อวัน'
                        : 'Total / day'
                      : `${mt.doseAmountLabel} *`}
                  </label>
                  {usePerSlotDose && timesOfDay.length >= 2 ? (
                    <div className="w-full px-3 py-2 text-sm font-mono font-semibold tabular-nums text-[#008080] bg-[#E8F8F5] border border-[#A3E4D7] rounded-lg">
                      {formatNumericQuantity(effectivePerScheduledDayTotal)}
                    </div>
                  ) : (
                    <input
                      type="number"
                      step="any"
                      min="0.01"
                      max="10000"
                      required
                      inputMode="decimal"
                      value={doseAmountStr}
                      onChange={(e) => setDoseAmountStr(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                    />
                  )}
                </div>

                <div className="sm:col-span-4">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {mt.doseUnitLabel} *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={30}
                    value={doseUnit}
                    onChange={(e) => setDoseUnit(e.target.value)}
                    placeholder={mt.doseUnitPlaceholder}
                    className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
              </div>

              {/* Usage Mode Selector: Continuous vs As-Needed / Until Healed */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {mt.usageModeLabel}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" role="radiogroup" aria-label={mt.usageModeLabel}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={usageMode === 'continuous'}
                    onClick={() => setUsageMode('continuous')}
                    className={`px-3.5 py-2.5 text-left text-xs font-semibold rounded-lg border transition-colors flex items-center gap-2 cursor-pointer ${
                      usageMode === 'continuous'
                        ? 'bg-teal-50 text-teal-900 border-teal-600 ring-1 ring-teal-600'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`w-3.5 h-3.5 rounded-full border shrink-0 flex items-center justify-center ${
                        usageMode === 'continuous'
                          ? 'border-teal-700 bg-teal-700'
                          : 'border-slate-400 bg-white'
                      }`}
                    >
                      {usageMode === 'continuous' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </span>
                    <span className="leading-snug">{mt.usageModeContinuous}</span>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={usageMode === 'as_needed'}
                    onClick={() => {
                      setUsageMode('as_needed');
                      if (!initialMedication && totalQuantityStr === '30') {
                        setTotalQuantityStr('');
                      }
                    }}
                    className={`px-3.5 py-2.5 text-left text-xs font-semibold rounded-lg border transition-colors flex items-center gap-2 cursor-pointer ${
                      usageMode === 'as_needed'
                        ? 'bg-sky-50 text-sky-950 border-sky-600 ring-1 ring-sky-600'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`w-3.5 h-3.5 rounded-full border shrink-0 flex items-center justify-center ${
                        usageMode === 'as_needed'
                          ? 'border-sky-700 bg-sky-700'
                          : 'border-slate-400 bg-white'
                      }`}
                    >
                      {usageMode === 'as_needed' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </span>
                    <span className="leading-snug">{mt.usageModeAsNeeded}</span>
                  </button>
                </div>
              </div>

              {/* Times of Day Checkboxes + Optional Unequal Per-Slot Dose Editor */}
              <div className="space-y-2.5">
                <label className="block text-xs font-semibold text-slate-700">
                  {mt.timesOfDayLabel} *
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {MEDICATION_TIME_SLOTS.map((slot) => {
                    const checked = timesOfDay.includes(slot);
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => toggleTimeSlot(slot)}
                        className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                          checked
                            ? 'bg-teal-700 text-white border-teal-700'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5 shrink-0" />}
                        <span>{getTimeSlotLabel(slot, lang)}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <span className="text-[11px] font-semibold text-[#57656A] whitespace-nowrap">
                    {lang === 'th' ? 'เวลากินยา:' : 'Times:'}
                  </span>
                  {timesOfDay.map((slot) => (
                    <label
                      key={slot}
                      className="inline-flex items-center gap-1.5 bg-[#EEF7F4] border border-[#9ED0C4] rounded-lg px-2 py-1 text-[11px] cursor-pointer"
                    >
                      <span className="font-heading font-bold text-[#0E6251]">
                        {getTimeSlotLabel(slot, lang)}
                      </span>
                      <input
                        type="time"
                        value={slotTimeStrs[slot] || MEDICATION_SLOT_DEFAULT_TIMES[slot]}
                        onChange={(e) =>
                          setSlotTimeStrs((cur) => ({
                            ...cur,
                            [slot]: e.target.value || MEDICATION_SLOT_DEFAULT_TIMES[slot],
                          }))
                        }
                        className="bg-transparent outline-none font-mono font-bold text-[#008080] text-[11px] w-[60px] cursor-pointer tabular-nums"
                      />
                    </label>
                  ))}
                </div>

                {timesOfDay.length >= 2 && (
                  <div className="space-y-2.5">
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={usePerSlotDose}
                        onChange={(e) => handleTogglePerSlotDose(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600 cursor-pointer"
                      />
                      <span>
                        {lang === 'th'
                          ? 'แต่ละมื้อกินไม่เท่ากัน (เช่น เช้า 1 / เย็น 0.5)'
                          : 'Different dose per time slot (e.g. morning 1 / evening 0.5)'}
                      </span>
                    </label>

                    {usePerSlotDose && (
                      <div className="bg-[#EEF5F3] border border-[#A7CFC6] rounded-xl p-3.5 space-y-2.5">
                        {timesOfDay.map((slot) => (
                          <div
                            key={slot}
                            className="flex flex-wrap items-center justify-between gap-2"
                          >
                            <span className="text-xs font-bold text-[#008080] min-w-[68px]">
                              {getTimeSlotLabel(slot, lang)}
                            </span>

                            <div className="flex flex-wrap items-center gap-1.5">
                              {['0.5', '1', '1.5', '2'].map((preset) => {
                                const isActivePreset =
                                  Math.abs(Number(slotDoseStrs[slot]) - Number(preset)) < 1e-6;
                                return (
                                  <button
                                    key={preset}
                                    type="button"
                                    onClick={() =>
                                      setSlotDoseStrs((cur) => ({ ...cur, [slot]: preset }))
                                    }
                                    className={`px-2 py-1 text-[11px] font-mono font-semibold rounded-md border transition-colors cursor-pointer ${
                                      isActivePreset
                                        ? 'bg-teal-700 text-white border-teal-700'
                                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                                    }`}
                                  >
                                    {preset}
                                  </button>
                                );
                              })}

                              <div className="relative w-24">
                                <input
                                  type="number"
                                  step="any"
                                  min="0.01"
                                  max="10000"
                                  required
                                  inputMode="decimal"
                                  aria-label={`${getTimeSlotLabel(slot, lang)} ${mt.doseAmountLabel}`}
                                  value={slotDoseStrs[slot] ?? ''}
                                  onChange={(e) =>
                                    setSlotDoseStrs((cur) => ({
                                      ...cur,
                                      [slot]: e.target.value,
                                    }))
                                  }
                                  placeholder="0.5"
                                  className="w-full px-2.5 py-1.5 pr-10 text-xs font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                                />
                                <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-slate-500 pointer-events-none truncate max-w-[34px]">
                                  {doseUnit}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}

                        <div className="pt-2 border-t border-[#D1F2EB] flex items-center justify-between text-xs">
                          <span className="text-slate-600">
                            {lang === 'th' ? 'รวมปริมาณยาต่อวันที่กิน' : 'Total per scheduled day'}
                          </span>
                          <span className="font-mono font-bold text-[#008080] tabular-nums">
                            {formatNumericQuantity(effectivePerScheduledDayTotal)} {doseUnit}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Meal Timing & Frequency */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {mt.mealTimingLabel}
                  </label>
                  <select
                    value={mealTiming}
                    onChange={(e) => setMealTiming(e.target.value as MealTiming)}
                    className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                  >
                    {MEAL_TIMINGS.map((m) => (
                      <option key={m} value={m}>
                        {getMealTimingLabel(m, lang)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {mt.frequencyDaysLabel}
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="30"
                    step="1"
                    value={frequencyDaysStr}
                    onChange={(e) => setFrequencyDaysStr(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
              </div>

              {/* Total Quantity, Start Date, Expiry Date */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {mt.totalQuantityLabel}
                    {usageMode === 'as_needed' && (
                      <span className="ml-1 font-normal text-slate-400">
                        ({mt.expiryOptionalHint})
                      </span>
                    )}
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      step="any"
                      min="0"
                      max="100000"
                      value={totalQuantityStr}
                      onChange={(e) => setTotalQuantityStr(e.target.value)}
                      placeholder={usageMode === 'as_needed' ? '—' : '30'}
                      className="w-full px-3 py-2 pr-14 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500 pointer-events-none truncate max-w-[48px]">
                      {doseUnit}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {usageMode === 'as_needed'
                      ? mt.asNeededQuantityOptionalHint
                      : mt.totalQuantityHint}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {mt.startDateLabel} *
                  </label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {mt.expiryDateLabel}
                  </label>
                  <input
                    type="date"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
              </div>

              {/* Live Supply Calculation Preview (Continuous) or As-Needed Info Strip */}
              {usageMode === 'as_needed' ? (
                <div className="bg-sky-50/70 border border-sky-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-sky-900">{mt.asNeededBadge}</span>
                  {expiryDate && (
                    <span className="font-mono tabular-nums text-slate-700">
                      {mt.expiresOnLabel}: {formatThaiDateShort(expiryDate, lang)}
                    </span>
                  )}
                </div>
              ) : (
                liveSupply.hasSupplyData &&
                liveSupply.runOutDate && (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-slate-700 tabular-nums">
                        {mt.perDayRateLabel}:{' '}
                        <strong className="font-mono text-slate-900">
                          {formatNumericQuantity(liveSupply.dailyUsageRate)} {doseUnit}/{mt.dayUnit}
                        </strong>{' '}
                        · {mt.totalSupplyDaysLabel}:{' '}
                        <strong className="font-mono text-slate-900">
                          {liveSupply.totalSupplyDays} {mt.dayUnit}
                        </strong>
                      </span>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {mt.runsOutOnLabel}: {formatThaiDateShort(liveSupply.runOutDate, lang)}
                      </span>
                    </div>

                    {liveSupply.appointmentComparison.status === 'short' && (
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-rose-50 border border-rose-200 text-rose-800 font-semibold tabular-nums">
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                        <span>
                          {mt.shortBeforeApptTemplate.replace(
                            '{days}',
                            String(liveSupply.appointmentComparison.diffDays),
                          )}
                        </span>
                        {nextAppt && (
                          <span className="font-normal text-rose-700">
                            ({mt.nextApptLabel}: {formatThaiDateShort(nextAppt.date, lang)})
                          </span>
                        )}
                      </div>
                    )}

                    {liveSupply.appointmentComparison.status === 'enough' && (
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold tabular-nums">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>
                          {liveSupply.appointmentComparison.diffDays === 0
                            ? mt.exactUntilApptText
                            : mt.enoughUntilApptTemplate.replace(
                                '{days}',
                                String(liveSupply.appointmentComparison.diffDays),
                              )}
                        </span>
                      </div>
                    )}
                  </div>
                )
              )}

              {/* Label Instructions & Active Status */}
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {mt.instructionsLabel}
                  </label>
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    placeholder={mt.instructionsPlaceholder}
                    className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 resize-none"
                  />
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600 cursor-pointer"
                  />
                  <span>{mt.activeToggleLabel}</span>
                </label>
              </div>

              {/* AI 4-Section Summary + Google Search */}
              <MedicationSummaryCard
                medicationName={name}
                what={summaryWhat}
                purpose={summaryPurpose}
                effects={summaryEffects}
                precautions={summaryPrecautions}
                summaryLang={summaryLang}
                sources={summarySources}
                loading={summaryLoading}
                error={summaryError}
                onRequestSummary={() => void triggerSummary(name, type, instructions)}
              />
            </form>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/70 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200/70 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
          >
            {t.cancelBtn}
          </button>
          {step === 'form' && (
            <button
              type="submit"
              form="medication-form"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
              <span>{saving ? mt.savingMedBtn : mt.saveMedBtn}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
