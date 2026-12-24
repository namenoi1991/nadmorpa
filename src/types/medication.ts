export type MedicationType = 'tablet' | 'liquid' | 'drops' | 'topical' | 'injection' | 'other';

export type MedicationUsageMode = 'continuous' | 'as_needed';

export type MedicationTimeSlot = 'morning' | 'noon' | 'evening' | 'bedtime';

export type MealTiming = 'before_meal' | 'after_meal' | 'with_meal' | 'anytime' | 'bedtime';

export type MedicationScheduleViewMode = 'day' | 'week' | 'month' | 'year';

export const MEDICATION_TIME_SLOTS: MedicationTimeSlot[] = [
  'morning',
  'noon',
  'evening',
  'bedtime',
];

export const MEDICATION_TYPES: MedicationType[] = [
  'tablet',
  'liquid',
  'drops',
  'topical',
  'injection',
  'other',
];

export const MEDICATION_USAGE_MODES: MedicationUsageMode[] = [
  'continuous',
  'as_needed',
];

export const MEAL_TIMINGS: MealTiming[] = [
  'before_meal',
  'after_meal',
  'with_meal',
  'anytime',
  'bedtime',
];

export interface Medication {
  id: string;
  patientId: string;
  name: string;
  type: MedicationType;
  usageMode: MedicationUsageMode;
  doseAmount: number;
  slotDoses?: Partial<Record<MedicationTimeSlot, number>>;
  slotTimes?: Partial<Record<MedicationTimeSlot, string>>;
  doseUnit: string;
  timesOfDay: MedicationTimeSlot[];
  mealTiming: MealTiming;
  frequencyDays: number;
  totalQuantity: number;
  startDate: string; // YYYY-MM-DD
  expiryDate: string; // '' or YYYY-MM-DD
  linkedAppointmentId: string;
  instructions: string;
  summaryWhat: string;
  summaryPurpose: string;
  summaryEffects: string;
  summaryPrecautions: string;
  summaryLang: string;
  isActive: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MedicationFormValues {
  patientId: string;
  name: string;
  type: MedicationType;
  usageMode: MedicationUsageMode;
  doseAmount: number;
  slotDoses?: Partial<Record<MedicationTimeSlot, number>>;
  slotTimes?: Partial<Record<MedicationTimeSlot, string>>;
  doseUnit: string;
  timesOfDay: MedicationTimeSlot[];
  mealTiming: MealTiming;
  frequencyDays: number;
  totalQuantity: number;
  startDate: string;
  expiryDate: string;
  linkedAppointmentId: string;
  instructions: string;
  summaryWhat: string;
  summaryPurpose: string;
  summaryEffects: string;
  summaryPrecautions: string;
  summaryLang: string;
  isActive: boolean;
}

export interface MedicationLog {
  date: string; // YYYY-MM-DD
  takenKeys: string[]; // medicationId__timeSlot
  updatedBy: string;
}

export interface ScannedMedicationItem {
  name: string;
  type: MedicationType;
  usageMode: MedicationUsageMode;
  doseAmount: number;
  slotDoses?: Partial<Record<MedicationTimeSlot, number>>;
  slotTimes?: Partial<Record<MedicationTimeSlot, string>>;
  doseUnit: string;
  timesOfDay: MedicationTimeSlot[];
  mealTiming: MealTiming;
  frequencyDays: number;
  totalQuantity: number;
  startDate: string;
  expiryDate: string;
  instructions: string;
}

export interface ScanMedicationResponse {
  medications: ScannedMedicationItem[];
  note: string;
}

export interface MedicationSummarySource {
  title: string;
  uri: string;
}

export interface MedicationSummaryResult {
  what: string;
  purpose: string;
  effects: string;
  precautions: string;
  lang: string;
  sources: MedicationSummarySource[];
}

export const MEDICATION_SLOT_DEFAULT_TIMES: Record<MedicationTimeSlot, string> = {
  morning: '08:00',
  noon: '12:00',
  evening: '18:00',
  bedtime: '21:00',
};

export interface MedicationCalendarSync {
  syncId: string; // `${patientId}__${medicationId}`
  patientId: string;
  medicationId: string;
  medicationName: string;
  googleCalendarEventIds: string[];
  untilDate: string; // YYYY-MM-DD
  updatedAt?: unknown;
}
