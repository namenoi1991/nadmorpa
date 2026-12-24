import { AppLanguage } from '../i18n/translations';
import {
  MEAL_TIMINGS,
  MealTiming,
  MEDICATION_SLOT_DEFAULT_TIMES,
  MEDICATION_TIME_SLOTS,
  MEDICATION_TYPES,
  MEDICATION_USAGE_MODES,
  Medication,
  MedicationFormValues,
  MedicationSummaryResult,
  MedicationTimeSlot,
  MedicationType,
  MedicationUsageMode,
} from '../types/medication';
import { getTodayISO } from './dateUtils';

export const MED_LIMITS = {
  NAME_MAX: 150,
  UNIT_MAX: 30,
  INSTRUCTIONS_MAX: 500,
  SUMMARY_SHORT_MAX: 500,
  SUMMARY_LONG_MAX: 600,
  SUMMARY_LANG_MAX: 10,
  LINKED_APPT_MAX: 128,
  DOSE_MAX: 10000,
  TOTAL_QTY_MAX: 100000,
  FREQ_MAX: 30,
  DATE_PATTERN: /^\d{4}-\d{2}-\d{2}$/,
} as const;

export function parseISODateUTC(iso: string): Date | null {
  if (!MED_LIMITS.DATE_PATTERN.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(Date.UTC(y, m - 1, d));
}

export function formatUTCDateISO(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(iso: string, deltaDays: number): string {
  const parsed = parseISODateUTC(iso);
  if (!parsed) return iso;
  parsed.setUTCDate(parsed.getUTCDate() + deltaDays);
  return formatUTCDateISO(parsed);
}

export function diffDaysISO(fromISO: string, toISO: string): number {
  const a = parseISODateUTC(fromISO);
  const b = parseISODateUTC(toISO);
  if (!a || !b) return 0;
  return Math.round((b.getTime() - a.getTime()) / (24 * 60 * 60 * 1000));
}

export function buildDoseLogKey(medicationId: string, slot: MedicationTimeSlot): string {
  return `${medicationId}__${slot}`;
}

export interface MedicationSupplyInfo {
  isAsNeeded: boolean;
  dosesPerScheduledDay: number;
  amountPerScheduledDay: number;
  dailyUsageRate: number;
  totalSupplyDays: number; // Calendar days covered from startDate inclusive
  runOutDate: string | null; // Last covered calendar date (YYYY-MM-DD)
  daysRemaining: number | null; // Remaining calendar days from referenceDate (0 if ran out)
  isRanOut: boolean;
  hasSupplyData: boolean;
  appointmentComparison: {
    status: 'short' | 'enough' | 'none';
    diffDays: number; // positive = days after appt, negative = days before appt
    nextAppointmentDate: string | null;
  };
  expiryStatus: 'none' | 'expired' | 'expiring_before_finish' | 'ok';
}

const SLOT_LABELS_TH: Record<MedicationTimeSlot, string> = {
  morning: 'เช้า',
  noon: 'กลางวัน',
  evening: 'เย็น',
  bedtime: 'ก่อนนอน',
};

const SLOT_TOKEN_TO_KEY: Record<string, MedicationTimeSlot> = {
  เช้า: 'morning',
  morning: 'morning',
  กลางวัน: 'noon',
  เที่ยง: 'noon',
  noon: 'noon',
  เย็น: 'evening',
  evening: 'evening',
  ก่อนนอน: 'bedtime',
  bedtime: 'bedtime',
};

const SLOT_DOSES_LINE_PREFIX_RE = /^(?:ขนาดแยกมื้อ|แยกมื้อ)\s*:\s*(.+)$/i;
const SLOT_TIMES_LINE_PREFIX_RE = /^(?:เวลาแยกมื้อ|เวลากินยา|เวลามื้อ)\s*:\s*(.+)$/i;
const TIME_HHMM_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const LOCAL_SLOT_TIMES_STORAGE_KEY = 'nadmorpa_med_slot_times_v1';

export function isValidHHMM(val: unknown): val is string {
  return typeof val === 'string' && TIME_HHMM_RE.test(val.trim());
}

export function normalizeSlotTimes(
  timesOfDay: MedicationTimeSlot[],
  slotTimes?: Partial<Record<MedicationTimeSlot, string>>,
): Partial<Record<MedicationTimeSlot, string>> | undefined {
  if (!slotTimes) return undefined;
  const out: Partial<Record<MedicationTimeSlot, string>> = {};
  let count = 0;
  for (const slot of timesOfDay) {
    const raw = slotTimes[slot]?.trim();
    if (isValidHHMM(raw)) {
      out[slot] = raw;
      count += 1;
    }
  }
  return count > 0 ? out : undefined;
}

export function hasCustomSlotTimes(
  timesOfDay: MedicationTimeSlot[],
  slotTimes?: Partial<Record<MedicationTimeSlot, string>>,
): boolean {
  if (!slotTimes) return false;
  return timesOfDay.some((slot) => {
    const t = slotTimes[slot]?.trim();
    return isValidHHMM(t) && t !== MEDICATION_SLOT_DEFAULT_TIMES[slot];
  });
}

export function getTimeForSlot(
  med: Pick<Medication, 'slotTimes'>,
  slot: MedicationTimeSlot,
  localOverrides?: Partial<Record<MedicationTimeSlot, string>>,
): string {
  const local = localOverrides?.[slot]?.trim();
  if (isValidHHMM(local)) return local;
  const saved = med.slotTimes?.[slot]?.trim();
  if (isValidHHMM(saved)) return saved;
  return MEDICATION_SLOT_DEFAULT_TIMES[slot] || '08:00';
}

export function loadLocalMedSlotTimes(medId: string): Partial<Record<MedicationTimeSlot, string>> {
  if (typeof window === 'undefined' || !medId) return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_SLOT_TIMES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Partial<Record<MedicationTimeSlot, string>>>;
    const entry = parsed?.[medId];
    if (!entry || typeof entry !== 'object') return {};
    const out: Partial<Record<MedicationTimeSlot, string>> = {};
    for (const slot of MEDICATION_TIME_SLOTS) {
      if (isValidHHMM(entry[slot])) out[slot] = entry[slot]!.trim();
    }
    return out;
  } catch {
    return {};
  }
}

export function saveLocalMedSlotTime(
  medId: string,
  slot: MedicationTimeSlot,
  timeHHMM: string,
): void {
  if (typeof window === 'undefined' || !medId || !isValidHHMM(timeHHMM)) return;
  try {
    const raw = window.localStorage.getItem(LOCAL_SLOT_TIMES_STORAGE_KEY);
    const parsed: Record<string, Partial<Record<MedicationTimeSlot, string>>> = raw
      ? JSON.parse(raw)
      : {};
    parsed[medId] = {
      ...(parsed[medId] || {}),
      [slot]: timeHHMM.trim(),
    };
    window.localStorage.setItem(LOCAL_SLOT_TIMES_STORAGE_KEY, JSON.stringify(parsed));
  } catch {
    // ignore storage errors
  }
}

export function clearLocalMedSlotTimes(medId: string): void {
  if (typeof window === 'undefined' || !medId) return;
  try {
    const raw = window.localStorage.getItem(LOCAL_SLOT_TIMES_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (medId in parsed) {
      delete parsed[medId];
      window.localStorage.setItem(LOCAL_SLOT_TIMES_STORAGE_KEY, JSON.stringify(parsed));
    }
  } catch {
    // ignore storage errors
  }
}

export function formatSlotTimesLine(
  timesOfDay: MedicationTimeSlot[],
  slotTimes: Partial<Record<MedicationTimeSlot, string>>,
): string {
  const ordered = MEDICATION_TIME_SLOTS.filter((s) => timesOfDay.includes(s));
  const parts = ordered
    .map((slot) => {
      const t = slotTimes[slot]?.trim();
      if (!isValidHHMM(t)) return null;
      return `${SLOT_LABELS_TH[slot]} ${t}`;
    })
    .filter((p): p is string => Boolean(p));
  if (parts.length === 0) return '';
  return `เวลาแยกมื้อ: ${parts.join(' / ')}`;
}

export function parseSlotTimesFromInstructions(
  instructions: string,
  timesOfDay: MedicationTimeSlot[],
): Partial<Record<MedicationTimeSlot, string>> | undefined {
  if (!instructions) return undefined;
  const lines = instructions.split(/\r?\n/);
  for (const rawLine of lines) {
    const match = SLOT_TIMES_LINE_PREFIX_RE.exec(rawLine.trim());
    if (!match) continue;
    const body = match[1];
    const parsed: Partial<Record<MedicationTimeSlot, string>> = {};
    const pairRe = /(เช้า|กลางวัน|เที่ยง|เย็น|ก่อนนอน|morning|noon|evening|bedtime)\s*[:=]?\s*([01]?\d|2[0-3]):([0-5]\d)/gi;
    let m: RegExpExecArray | null;
    while ((m = pairRe.exec(body)) !== null) {
      const slot = SLOT_TOKEN_TO_KEY[m[1].toLowerCase()];
      const hh = m[2].padStart(2, '0');
      const mm = m[3];
      if (slot && timesOfDay.includes(slot)) {
        parsed[slot] = `${hh}:${mm}`;
      }
    }
    if (hasCustomSlotTimes(timesOfDay, parsed)) {
      return parsed;
    }
  }
  return undefined;
}

export function roundDoseValue(val: number): number {
  return Math.round(val * 10000) / 10000;
}

export function normalizeSlotDoses(
  timesOfDay: MedicationTimeSlot[],
  slotDoses?: Partial<Record<MedicationTimeSlot, number>>,
): Partial<Record<MedicationTimeSlot, number>> | undefined {
  if (!slotDoses) return undefined;
  const out: Partial<Record<MedicationTimeSlot, number>> = {};
  let count = 0;
  for (const slot of timesOfDay) {
    const raw = Number(slotDoses[slot]);
    if (Number.isFinite(raw) && raw > 0) {
      out[slot] = Math.min(MED_LIMITS.DOSE_MAX, roundDoseValue(raw));
      count += 1;
    }
  }
  return count > 0 ? out : undefined;
}

export function hasUnequalSlotDoses(
  timesOfDay: MedicationTimeSlot[],
  slotDoses?: Partial<Record<MedicationTimeSlot, number>>,
): boolean {
  if (timesOfDay.length < 2 || !slotDoses) return false;
  const vals: number[] = [];
  for (const slot of timesOfDay) {
    const v = Number(slotDoses[slot]);
    if (!Number.isFinite(v) || v <= 0) return false;
    vals.push(v);
  }
  const first = vals[0];
  return vals.some((v) => Math.abs(v - first) > 1e-6);
}

export function getDoseForSlot(
  med: Pick<Medication, 'doseAmount' | 'slotDoses'>,
  slot: MedicationTimeSlot,
): number {
  const perSlot = Number(med.slotDoses?.[slot]);
  if (Number.isFinite(perSlot) && perSlot > 0) {
    return perSlot;
  }
  return Number.isFinite(med.doseAmount) && med.doseAmount > 0 ? med.doseAmount : 1;
}

export function getAmountPerScheduledDay(
  timesOfDay: MedicationTimeSlot[],
  doseAmount: number,
  slotDoses?: Partial<Record<MedicationTimeSlot, number>>,
): number {
  const uniqueSlots = Array.from(new Set(timesOfDay));
  const safeDose = Number.isFinite(doseAmount) && doseAmount > 0 ? doseAmount : 1;
  if (uniqueSlots.length === 0) return safeDose;
  if (!slotDoses) {
    return roundDoseValue(safeDose * uniqueSlots.length);
  }
  let sum = 0;
  for (const slot of uniqueSlots) {
    const v = Number(slotDoses[slot]);
    sum += Number.isFinite(v) && v > 0 ? v : safeDose;
  }
  return roundDoseValue(sum);
}

export function getAverageSlotDose(
  timesOfDay: MedicationTimeSlot[],
  slotDoses?: Partial<Record<MedicationTimeSlot, number>>,
  fallbackDose = 1,
): number {
  const uniqueSlots = Array.from(new Set(timesOfDay));
  if (uniqueSlots.length === 0) return fallbackDose;
  const total = getAmountPerScheduledDay(uniqueSlots, fallbackDose, slotDoses);
  return Math.min(MED_LIMITS.DOSE_MAX, roundDoseValue(total / uniqueSlots.length));
}

export function stripSlotDosesLine(instructions: string): string {
  if (!instructions) return '';
  return instructions
    .split(/\r?\n/)
    .filter((line) => {
      const trimmed = line.trim();
      return !SLOT_DOSES_LINE_PREFIX_RE.test(trimmed) && !SLOT_TIMES_LINE_PREFIX_RE.test(trimmed);
    })
    .join('\n')
    .trim();
}

export function formatSlotDosesLine(
  timesOfDay: MedicationTimeSlot[],
  slotDoses: Partial<Record<MedicationTimeSlot, number>>,
  doseUnit: string,
): string {
  const ordered = MEDICATION_TIME_SLOTS.filter((s) => timesOfDay.includes(s));
  const parts = ordered
    .map((slot) => {
      const v = Number(slotDoses[slot]);
      if (!Number.isFinite(v) || v <= 0) return null;
      return `${SLOT_LABELS_TH[slot]} ${formatNumericQuantity(v)}`;
    })
    .filter((p): p is string => Boolean(p));
  if (parts.length === 0) return '';
  const unit = doseUnit.trim();
  return `ขนาดแยกมื้อ: ${parts.join(' / ')}${unit ? ` ${unit}` : ''}`;
}

export function formatSlotDosesBreakdown(
  timesOfDay: MedicationTimeSlot[],
  slotDoses: Partial<Record<MedicationTimeSlot, number>> | undefined,
  fallbackDose: number,
  getLabel: (slot: MedicationTimeSlot) => string,
  separator = ' · ',
): string {
  const ordered = MEDICATION_TIME_SLOTS.filter((s) => timesOfDay.includes(s));
  return ordered
    .map((slot) => {
      const v = Number(slotDoses?.[slot]);
      const dose = Number.isFinite(v) && v > 0 ? v : fallbackDose;
      return `${getLabel(slot)} ${formatNumericQuantity(dose)}`;
    })
    .join(separator);
}

export function encodeSlotDosesIntoInstructions(
  instructions: string,
  timesOfDay: MedicationTimeSlot[],
  doseUnit: string,
  slotDoses?: Partial<Record<MedicationTimeSlot, number>>,
  slotTimes?: Partial<Record<MedicationTimeSlot, string>>,
): string {
  const cleanNotes = stripSlotDosesLine(instructions);
  const markers: string[] = [];
  if (hasUnequalSlotDoses(timesOfDay, slotDoses) && slotDoses) {
    const doseMarker = formatSlotDosesLine(timesOfDay, slotDoses, doseUnit);
    if (doseMarker) markers.push(doseMarker);
  }
  if (hasCustomSlotTimes(timesOfDay, slotTimes) && slotTimes) {
    const timeMarker = formatSlotTimesLine(timesOfDay, slotTimes);
    if (timeMarker) markers.push(timeMarker);
  }
  if (markers.length === 0) {
    return cleanNotes.slice(0, MED_LIMITS.INSTRUCTIONS_MAX);
  }
  const header = markers.join('\n');
  if (!cleanNotes) {
    return header.slice(0, MED_LIMITS.INSTRUCTIONS_MAX);
  }
  const maxNotesLen = Math.max(0, MED_LIMITS.INSTRUCTIONS_MAX - header.length - 1);
  if (maxNotesLen <= 0) {
    return header.slice(0, MED_LIMITS.INSTRUCTIONS_MAX);
  }
  return `${header}\n${cleanNotes.slice(0, maxNotesLen)}`;
}

export function parseSlotDosesFromInstructions(
  instructions: string,
  timesOfDay: MedicationTimeSlot[],
): Partial<Record<MedicationTimeSlot, number>> | undefined {
  if (!instructions) return undefined;
  const lines = instructions.split(/\r?\n/);
  for (const rawLine of lines) {
    const match = SLOT_DOSES_LINE_PREFIX_RE.exec(rawLine.trim());
    if (!match) continue;
    const body = match[1];
    const parsed: Partial<Record<MedicationTimeSlot, number>> = {};
    const pairRe = /(เช้า|กลางวัน|เที่ยง|เย็น|ก่อนนอน|morning|noon|evening|bedtime)\s*[:=]?\s*(\d+(?:\.\d+)?)/gi;
    let m: RegExpExecArray | null;
    while ((m = pairRe.exec(body)) !== null) {
      const slot = SLOT_TOKEN_TO_KEY[m[1].toLowerCase()];
      const qty = Number(m[2]);
      if (slot && timesOfDay.includes(slot) && Number.isFinite(qty) && qty > 0) {
        parsed[slot] = Math.min(MED_LIMITS.DOSE_MAX, roundDoseValue(qty));
      }
    }
    if (hasUnequalSlotDoses(timesOfDay, parsed)) {
      return parsed;
    }
  }
  return undefined;
}

/**
 * Calculates run-out date, remaining days, expiry status, and comparison against
 * the patient's next upcoming appointment for all medication forms (tablets, liquids, drops, topical, injections, etc.).
 * Supports unequal per-slot doses (e.g., morning 1 + evening 0.5 = 1.5/day).
 * When usageMode is 'as_needed', skips run-out calculation and next-appointment shortage comparison while preserving expiry checks.
 */
export function calculateMedicationSupply(
  med: Pick<
    Medication,
    'doseAmount' | 'timesOfDay' | 'frequencyDays' | 'totalQuantity' | 'startDate' | 'expiryDate'
  > & {
    usageMode?: MedicationUsageMode;
    slotDoses?: Partial<Record<MedicationTimeSlot, number>>;
  },
  referenceDateISO: string,
  nextAppointmentDateISO: string | null,
): MedicationSupplyInfo {
  const isAsNeeded = med.usageMode === 'as_needed';
  const dosesPerScheduledDay = Math.max(1, med.timesOfDay.length);
  const safeDose = Number.isFinite(med.doseAmount) && med.doseAmount > 0 ? med.doseAmount : 1;
  const safeFreq = Math.max(1, Math.min(30, Math.round(med.frequencyDays || 1)));
  const safeQty = Number.isFinite(med.totalQuantity) && med.totalQuantity > 0 ? med.totalQuantity : 0;

  const amountPerScheduledDay = getAmountPerScheduledDay(
    med.timesOfDay,
    safeDose,
    med.slotDoses,
  );
  const dailyUsageRate = amountPerScheduledDay / safeFreq;

  const hasValidStart = MED_LIMITS.DATE_PATTERN.test(med.startDate);
  const hasSupplyData = !isAsNeeded && safeQty > 0 && amountPerScheduledDay > 0 && hasValidStart;

  let totalSupplyDays = 0;
  let runOutDate: string | null = null;
  let daysRemaining: number | null = null;
  let isRanOut = false;

  if (hasSupplyData) {
    // Number of full dosing cycles supported by totalQuantity (epsilon guards floating point e.g. 30/0.3)
    const dosingDaysCovered = Math.floor(safeQty / amountPerScheduledDay + 1e-9);
    if (dosingDaysCovered <= 0) {
      // Partial 1st day supply
      totalSupplyDays = 1;
      runOutDate = med.startDate;
    } else {
      // Calendar span: e.g. daily (freq=1) for 30 dosing days -> covers 30 days (startDate .. startDate+29).
      // Weekly (freq=7) for 4 doses -> covers 4 * 7 = 28 days (startDate .. startDate+27).
      totalSupplyDays = dosingDaysCovered * safeFreq;
      runOutDate = addDaysISO(med.startDate, Math.max(0, totalSupplyDays - 1));
    }

    const diffFromRef = diffDaysISO(referenceDateISO, runOutDate);
    if (diffFromRef < 0) {
      daysRemaining = 0;
      isRanOut = true;
    } else {
      // If startDate is in the future, remaining days equals totalSupplyDays
      const startDiff = diffDaysISO(referenceDateISO, med.startDate);
      daysRemaining = startDiff > 0 ? totalSupplyDays : diffFromRef + 1;
      isRanOut = false;
    }
  }

  let appointmentComparison: MedicationSupplyInfo['appointmentComparison'] = {
    status: 'none',
    diffDays: 0,
    nextAppointmentDate: nextAppointmentDateISO,
  };

  if (!isAsNeeded && runOutDate && nextAppointmentDateISO && MED_LIMITS.DATE_PATTERN.test(nextAppointmentDateISO)) {
    const gap = diffDaysISO(nextAppointmentDateISO, runOutDate);
    if (gap < 0) {
      appointmentComparison = {
        status: 'short',
        diffDays: Math.abs(gap),
        nextAppointmentDate: nextAppointmentDateISO,
      };
    } else {
      appointmentComparison = {
        status: 'enough',
        diffDays: gap,
        nextAppointmentDate: nextAppointmentDateISO,
      };
    }
  }

  let expiryStatus: MedicationSupplyInfo['expiryStatus'] = 'none';
  if (med.expiryDate && MED_LIMITS.DATE_PATTERN.test(med.expiryDate)) {
    if (med.expiryDate < referenceDateISO) {
      expiryStatus = 'expired';
    } else if (!isAsNeeded && runOutDate && med.expiryDate < runOutDate) {
      expiryStatus = 'expiring_before_finish';
    } else {
      expiryStatus = 'ok';
    }
  }

  return {
    isAsNeeded,
    dosesPerScheduledDay,
    amountPerScheduledDay,
    dailyUsageRate,
    totalSupplyDays,
    runOutDate,
    daysRemaining,
    isRanOut,
    hasSupplyData,
    appointmentComparison,
    expiryStatus,
  };
}

/**
 * Determines whether a medication is scheduled to be taken on a specific calendar date.
 */
export function isMedicationScheduledOnDate(
  med: Medication,
  dateISO: string,
  supply?: MedicationSupplyInfo,
): boolean {
  if (!med.isActive) return false;
  if (!MED_LIMITS.DATE_PATTERN.test(med.startDate) || !MED_LIMITS.DATE_PATTERN.test(dateISO)) {
    return false;
  }
  if (dateISO < med.startDate) return false;

  const info = supply ?? calculateMedicationSupply(med, dateISO, null);
  if (info.runOutDate && dateISO > info.runOutDate) {
    return false;
  }

  const freq = Math.max(1, Math.round(med.frequencyDays || 1));
  if (freq === 1) return true;
  const elapsed = diffDaysISO(med.startDate, dateISO);
  return elapsed >= 0 && elapsed % freq === 0;
}

export function formatNumericQuantity(val: number): string {
  if (!Number.isFinite(val)) return '0';
  if (Number.isInteger(val)) return String(val);
  return Number(val.toFixed(2)).toString();
}

export function buildGoogleMedicationSearchUrl(medName: string, lang: AppLanguage): string {
  const cleanName = medName.trim();
  if (!cleanName) return 'https://www.google.com/';
  const suffixByLang: Record<AppLanguage, string> = {
    th: 'สรรพคุณ ผลข้างเคียง',
    en: 'uses side effects precautions',
    zh: '功效 副作用 注意事项',
    ja: '効能 副作用 注意点',
    ko: '효능 부작용 주의사항',
    ru: 'показания побочные эффекты',
  };
  const suffix = suffixByLang[lang] || suffixByLang.th;
  return `https://www.google.com/search?q=${encodeURIComponent(`${cleanName} ${suffix}`)}`;
}

export function defaultUnitForMedType(type: MedicationType, lang: AppLanguage): string {
  if (lang === 'th') {
    if (type === 'liquid') return 'มล.';
    if (type === 'drops') return 'หยด';
    if (type === 'topical') return 'ครั้ง';
    if (type === 'injection') return 'ยูนิต';
    if (type === 'other') return 'ครั้ง';
    return 'เม็ด';
  }
  if (lang === 'zh') {
    if (type === 'liquid') return '毫升';
    if (type === 'drops') return '滴';
    if (type === 'topical') return '次';
    if (type === 'injection') return '单位';
    if (type === 'other') return '次';
    return '片';
  }
  if (lang === 'ja') {
    if (type === 'liquid') return 'mL';
    if (type === 'drops') return '滴';
    if (type === 'topical') return '回';
    if (type === 'injection') return '単位';
    if (type === 'other') return '回';
    return '錠';
  }
  if (lang === 'ko') {
    if (type === 'liquid') return 'mL';
    if (type === 'drops') return '방울';
    if (type === 'topical') return '회';
    if (type === 'injection') return '단위';
    if (type === 'other') return '회';
    return '정';
  }
  if (lang === 'ru') {
    if (type === 'liquid') return 'мл';
    if (type === 'drops') return 'кап.';
    if (type === 'topical') return 'раз';
    if (type === 'injection') return 'ЕД';
    if (type === 'other') return 'доз';
    return 'таб.';
  }
  if (type === 'liquid') return 'mL';
  if (type === 'drops') return 'drops';
  if (type === 'topical') return 'time';
  if (type === 'injection') return 'units';
  if (type === 'other') return 'dose';
  return 'tablet';
}

export function sanitizeMedicationInput(input: MedicationFormValues): {
  valid: boolean;
  error?: string;
  sanitized: MedicationFormValues;
} {
  const patientId = input.patientId.trim();
  const name = input.name.trim().slice(0, MED_LIMITS.NAME_MAX);
  const type: MedicationType = MEDICATION_TYPES.includes(input.type) ? input.type : 'other';
  const usageMode: MedicationUsageMode = MEDICATION_USAGE_MODES.includes(input.usageMode)
    ? input.usageMode
    : type === 'topical'
      ? 'as_needed'
      : 'continuous';
  const timesOfDay = Array.from(
    new Set(
      (input.timesOfDay ?? []).filter((slot): slot is MedicationTimeSlot =>
        MEDICATION_TIME_SLOTS.includes(slot),
      ),
    ),
  );
  const normalizedSlotDoses = normalizeSlotDoses(timesOfDay, input.slotDoses);
  const unequalSlots = hasUnequalSlotDoses(timesOfDay, normalizedSlotDoses);
  const normalizedSlotTimes = normalizeSlotTimes(timesOfDay, input.slotTimes);
  const customTimes = hasCustomSlotTimes(timesOfDay, normalizedSlotTimes);
  const rawDose = Number(input.doseAmount);
  const doseAmount = unequalSlots
    ? getAverageSlotDose(timesOfDay, normalizedSlotDoses, Number.isFinite(rawDose) && rawDose > 0 ? rawDose : 1)
    : Number.isFinite(rawDose) && rawDose > 0
      ? Math.min(MED_LIMITS.DOSE_MAX, roundDoseValue(rawDose))
      : 0;
  const doseUnit = input.doseUnit.trim().slice(0, MED_LIMITS.UNIT_MAX);
  const mealTiming: MealTiming = MEAL_TIMINGS.includes(input.mealTiming)
    ? input.mealTiming
    : 'after_meal';
  const rawFreq = Math.round(Number(input.frequencyDays || 1));
  const frequencyDays = Math.max(1, Math.min(MED_LIMITS.FREQ_MAX, Number.isFinite(rawFreq) ? rawFreq : 1));
  const rawQty = Number(input.totalQuantity);
  const totalQuantity =
    Number.isFinite(rawQty) && rawQty >= 0
      ? Math.min(MED_LIMITS.TOTAL_QTY_MAX, Math.round(rawQty * 100) / 100)
      : 0;
  const startDate = MED_LIMITS.DATE_PATTERN.test(input.startDate.trim())
    ? input.startDate.trim()
    : getTodayISO();
  const expiryTrimmed = input.expiryDate.trim();
  const expiryDate = MED_LIMITS.DATE_PATTERN.test(expiryTrimmed) ? expiryTrimmed : '';
  const linkedAppointmentId = input.linkedAppointmentId.trim().slice(0, MED_LIMITS.LINKED_APPT_MAX);
  const instructions = stripSlotDosesLine(input.instructions).slice(0, MED_LIMITS.INSTRUCTIONS_MAX);
  const summaryWhat = input.summaryWhat.trim().slice(0, MED_LIMITS.SUMMARY_SHORT_MAX);
  const summaryPurpose = input.summaryPurpose.trim().slice(0, MED_LIMITS.SUMMARY_SHORT_MAX);
  const summaryEffects = input.summaryEffects.trim().slice(0, MED_LIMITS.SUMMARY_LONG_MAX);
  const summaryPrecautions = input.summaryPrecautions.trim().slice(0, MED_LIMITS.SUMMARY_LONG_MAX);
  const summaryLang = input.summaryLang.trim().slice(0, MED_LIMITS.SUMMARY_LANG_MAX);

  const sanitized: MedicationFormValues = {
    patientId,
    name,
    type,
    usageMode,
    doseAmount,
    ...(unequalSlots && normalizedSlotDoses ? { slotDoses: normalizedSlotDoses } : {}),
    ...(customTimes && normalizedSlotTimes ? { slotTimes: normalizedSlotTimes } : {}),
    doseUnit,
    timesOfDay,
    mealTiming,
    frequencyDays,
    totalQuantity,
    startDate,
    expiryDate,
    linkedAppointmentId,
    instructions,
    summaryWhat,
    summaryPurpose,
    summaryEffects,
    summaryPrecautions,
    summaryLang,
    isActive: Boolean(input.isActive),
  };

  if (!patientId) return { valid: false, error: 'Missing patient profile', sanitized };
  if (!name) return { valid: false, error: 'Medication name is required', sanitized };
  if (doseAmount <= 0) return { valid: false, error: 'Dose amount must be greater than 0', sanitized };
  if (!doseUnit) return { valid: false, error: 'Dose unit is required', sanitized };
  if (timesOfDay.length === 0) return { valid: false, error: 'Select at least one time of day', sanitized };

  return { valid: true, sanitized };
}

export async function requestMedicationSummary(params: {
  medicationName: string;
  medicationType?: string;
  instructions?: string;
  targetLang: AppLanguage;
}): Promise<MedicationSummaryResult> {
  const res = await fetch('/api/summarize-medication', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const text = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('Invalid summary response');
  }
  if (!res.ok) {
    throw new Error(typeof data.error === 'string' ? data.error : 'Failed to summarize medication');
  }
  const rawSources = Array.isArray(data.sources) ? data.sources : [];
  const sources = rawSources
    .filter(
      (s): s is { title: string; uri: string } =>
        Boolean(s) && typeof s.uri === 'string' && s.uri.startsWith('http'),
    )
    .map((s) => ({ title: String(s.title || s.uri), uri: s.uri }));

  return {
    what: typeof data.what === 'string' ? data.what : '',
    purpose: typeof data.purpose === 'string' ? data.purpose : '',
    effects: typeof data.effects === 'string' ? data.effects : '',
    precautions: typeof data.precautions === 'string' ? data.precautions : '',
    lang: typeof data.lang === 'string' ? data.lang : params.targetLang,
    sources,
  };
}
