export type CompanionId = string;

export type AppointmentStatus = 'pending' | 'completed' | 'postponed';

export type ViewMode = 'list' | 'month' | 'year' | 'medications';

export interface CompanionMeta {
  id: string;
  name: string;
  colorHex: string;
  textClass: string;
  bgClass: string;
  hoverBgClass: string;
  borderClass: string;
  activeBgClass: string;
  activeTextClass: string;
  dotClass: string;
}

export interface CaregiverColorTheme {
  colorHex: string;
  textClass: string;
  bgClass: string;
  hoverBgClass: string;
  borderClass: string;
  activeBgClass: string;
  activeTextClass: string;
  dotClass: string;
}

export const CAREGIVER_COLORS: CaregiverColorTheme[] = [
  {
    colorHex: '#0284C7',
    textClass: 'text-sky-700',
    bgClass: 'bg-sky-50',
    hoverBgClass: 'hover:bg-sky-50',
    borderClass: 'border-sky-200',
    activeBgClass: 'bg-sky-600',
    activeTextClass: 'text-white',
    dotClass: 'bg-sky-500',
  },
  {
    colorHex: '#059669',
    textClass: 'text-emerald-700',
    bgClass: 'bg-emerald-50',
    hoverBgClass: 'hover:bg-emerald-50',
    borderClass: 'border-emerald-200',
    activeBgClass: 'bg-emerald-600',
    activeTextClass: 'text-white',
    dotClass: 'bg-emerald-500',
  },
  {
    colorHex: '#7C3AED',
    textClass: 'text-violet-700',
    bgClass: 'bg-violet-50',
    hoverBgClass: 'hover:bg-violet-50',
    borderClass: 'border-violet-200',
    activeBgClass: 'bg-violet-600',
    activeTextClass: 'text-white',
    dotClass: 'bg-violet-500',
  },
  {
    colorHex: '#D97706',
    textClass: 'text-amber-700',
    bgClass: 'bg-amber-50',
    hoverBgClass: 'hover:bg-amber-50',
    borderClass: 'border-amber-200',
    activeBgClass: 'bg-amber-600',
    activeTextClass: 'text-white',
    dotClass: 'bg-amber-500',
  },
  {
    colorHex: '#E11D48',
    textClass: 'text-rose-700',
    bgClass: 'bg-rose-50',
    hoverBgClass: 'hover:bg-rose-50',
    borderClass: 'border-rose-200',
    activeBgClass: 'bg-rose-600',
    activeTextClass: 'text-white',
    dotClass: 'bg-rose-500',
  },
];

export const MAX_CAREGIVERS_PER_PATIENT = 5;

export interface Caregiver {
  id: string;
  name: string;
  phone: string;
  lineContact: string;
  colorIndex: number; // 0..4
  updatedBy?: string;
}

export function getCaregiverColorTheme(colorIndex: number): CaregiverColorTheme {
  const safeIdx = Number.isFinite(colorIndex)
    ? ((Math.round(colorIndex) % CAREGIVER_COLORS.length) + CAREGIVER_COLORS.length) %
      CAREGIVER_COLORS.length
    : 0;
  return CAREGIVER_COLORS[safeIdx];
}

// Legacy companion fallback for older appointments created before custom caregivers
export const COMPANIONS: CompanionMeta[] = [
  { id: 'kochai', name: 'ก๊อชัย', ...CAREGIVER_COLORS[0] },
  { id: 'kotit', name: 'ก๊อทิตย์', ...CAREGIVER_COLORS[1] },
  { id: 'name', name: 'เนม', ...CAREGIVER_COLORS[2] },
];

export const COMPANION_MAP: Record<string, CompanionMeta> = {
  kochai: COMPANIONS[0],
  kotit: COMPANIONS[1],
  name: COMPANIONS[2],
};

export function resolveCaregiverById(
  id: string,
  caregivers?: Caregiver[],
): Caregiver | null {
  if (caregivers && caregivers.length > 0) {
    const found = caregivers.find((c) => c.id === id);
    if (found) return found;
  }
  const legacy = COMPANION_MAP[id];
  if (legacy) {
    const idx = COMPANIONS.findIndex((c) => c.id === id);
    return {
      id: legacy.id,
      name: legacy.name,
      phone: '',
      lineContact: '',
      colorIndex: idx >= 0 ? idx : 0,
    };
  }
  return null;
}

/**
 * Converts a stored LINE ID or LINE add-friend URL into a safe deep link:
 * - Full https://line.me/... or https://lin.ee/... URLs are preserved
 * - Official accounts starting with @ map to https://line.me/R/ti/p/@...
 * - Personal LINE IDs map to https://line.me/ti/p/~{LINE_ID}
 */
export function buildLineContactUrl(raw: string): string | null {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.toString();
      }
      return null;
    } catch {
      return null;
    }
  }

  if (/^(line\.me|lin\.ee)\//i.test(trimmed)) {
    try {
      return new URL(`https://${trimmed}`).toString();
    } catch {
      return null;
    }
  }

  const cleanedId = trimmed.replace(/^~+/, '').replace(/\s+/g, '');
  if (!cleanedId) return null;
  if (cleanedId.startsWith('@')) {
    return `https://line.me/R/ti/p/${encodeURIComponent(cleanedId)}`;
  }
  return `https://line.me/ti/p/~${encodeURIComponent(cleanedId)}`;
}

export interface StatusMeta {
  id: AppointmentStatus;
  label: string;
  textClass: string;
  accentClass: string;
}

export const STATUS_META: Record<AppointmentStatus, StatusMeta> = {
  pending: {
    id: 'pending',
    label: 'รอนัด',
    textClass: 'text-amber-700',
    accentClass: 'bg-amber-600',
  },
  completed: {
    id: 'completed',
    label: 'ไปแล้ว',
    textClass: 'text-emerald-700',
    accentClass: 'bg-emerald-600',
  },
  postponed: {
    id: 'postponed',
    label: 'เลื่อนนัด',
    textClass: 'text-rose-700',
    accentClass: 'bg-rose-600',
  },
};

export interface UserPatientSetting {
  patientId: string;
  nickname: string;
  isOwner: boolean;
}

export interface PatientHospitalRecord {
  id: string;
  hospital: string;
  hn: string;
  updatedBy?: string;
}

export interface PatientProfile {
  id: string;
  fullName: string;
  altNames: string[];
  notes: string;
  ownerUid: string;
  shareCode: string;
}

export interface PatientView extends PatientProfile {
  nickname: string;
  isOwner: boolean;
  hospitalRecords: PatientHospitalRecord[];
  caregivers: Caregiver[];
}

export interface PatientMember {
  uid: string;
  displayName: string;
  role: 'owner' | 'member';
}

export function formatPatientDisplay(patient: {
  fullName: string;
  nickname?: string;
}): string {
  const nick = (patient.nickname ?? '').trim();
  if (nick) {
    return `${nick} (${patient.fullName})`;
  }
  return patient.fullName;
}

export function formatPatientShortName(patient: {
  fullName: string;
  nickname?: string;
}): string {
  const nick = (patient.nickname ?? '').trim();
  return nick || patient.fullName;
}

export interface Appointment {
  id: string;
  patientId: string;
  date: string; // YYYY-MM-DD (Christian Era)
  time: string; // HH:mm
  hospital: string;
  department: string;
  patientHN: string;
  clinicLocation: string;
  departmentPhone: string;
  doctorName: string;
  instructions: string;
  notes: string;
  companions: CompanionId[];
  status: AppointmentStatus;
  hasSlipImage: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AppointmentFormValues {
  patientId: string;
  date: string;
  time: string;
  hospital: string;
  department: string;
  patientHN: string;
  clinicLocation: string;
  departmentPhone: string;
  doctorName: string;
  instructions: string;
  notes: string;
  companions: CompanionId[];
  status: AppointmentStatus;
}

export interface ScanSlipResult {
  patientFullName: string;
  patientHN: string;
  date: string;
  time: string;
  hospital: string;
  department: string;
  clinicLocation: string;
  departmentPhone: string;
  doctorName: string;
  instructions: string;
  note: string;
  matchedPatientId?: string;
  matchReason?: string;
}

export interface TranslatedAppointmentFields {
  patientName: string;
  doctorName: string;
  hospital: string;
  department: string;
  clinicLocation: string;
  instructions: string;
  notes: string;
}
