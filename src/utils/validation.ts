import {
  AppointmentFormValues,
  AppointmentStatus,
  CompanionId,
  PatientView,
} from '../types/appointment';

// Synchronized verbatim with firebase-blueprint.json & firestore.rules
export const LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_\-]+$/,
  ID_MAX: 128,
  SHARE_CODE_PATTERN: /^[A-Z0-9]{6,12}$/,
  DISPLAY_NAME_MAX: 100,
  PATIENT_FULL_NAME_MAX: 120,
  ALT_NAMES_MAX: 10,
  PATIENT_NOTES_MAX: 300,
  NICKNAME_MAX: 60,
  DATE_PATTERN: /^\d{4}-\d{2}-\d{2}$/,
  TIME_PATTERN: /^([01]\d|2[0-3]):[0-5]\d$/,
  HOSPITAL_MAX: 150,
  DEPARTMENT_MAX: 150,
  PATIENT_HN_MAX: 60,
  CLINIC_LOCATION_MAX: 150,
  DEPARTMENT_PHONE_MAX: 40,
  DOCTOR_MAX: 120,
  INSTRUCTIONS_MAX: 1000,
  NOTES_MAX: 1000,
  COMPANIONS_MAX: 5,
  CAREGIVERS_MAX: 5,
  CAREGIVER_NAME_MAX: 50,
  CAREGIVER_PHONE_MAX: 30,
  CAREGIVER_LINE_MAX: 200,
  SLIP_DATA_URL_MAX: 390000,
} as const;

const ALLOWED_STATUSES: ReadonlySet<string> = new Set(['pending', 'completed', 'postponed']);

export function sanitizeAppointmentInput(values: AppointmentFormValues): {
  valid: boolean;
  error?: string;
  sanitized: AppointmentFormValues;
} {
  const patientId = values.patientId.trim();
  const date = values.date.trim();
  let time = values.time.trim().replace('.', ':');
  const timeMatch = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(time);
  if (timeMatch) {
    const h = Number(timeMatch[1]);
    const m = Number(timeMatch[2]);
    if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
      time = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    }
  }
  const hospital = values.hospital.trim().slice(0, LIMITS.HOSPITAL_MAX);
  const department = values.department.trim().slice(0, LIMITS.DEPARTMENT_MAX);
  const patientHN = (values.patientHN || '').trim().slice(0, LIMITS.PATIENT_HN_MAX);
  const clinicLocation = (values.clinicLocation || '').trim().slice(0, LIMITS.CLINIC_LOCATION_MAX);
  const departmentPhone = (values.departmentPhone || '')
    .trim()
    .slice(0, LIMITS.DEPARTMENT_PHONE_MAX);
  const doctorName = values.doctorName.trim().slice(0, LIMITS.DOCTOR_MAX);
  const instructions = values.instructions.trim().slice(0, LIMITS.INSTRUCTIONS_MAX);
  const notes = values.notes.trim().slice(0, LIMITS.NOTES_MAX);

  const uniqueCompanions = Array.from(
    new Set(
      values.companions
        .map((c) => String(c || '').trim())
        .filter((c): c is CompanionId => c.length >= 1 && c.length <= 64 && LIMITS.ID_PATTERN.test(c)),
    ),
  ).slice(0, LIMITS.COMPANIONS_MAX);

  const status: AppointmentStatus = ALLOWED_STATUSES.has(values.status)
    ? values.status
    : 'pending';

  if (!patientId || !LIMITS.ID_PATTERN.test(patientId)) {
    return { valid: false, error: 'กรุณาเลือกผู้ป่วยสำหรับใบนัดนี้', sanitized: { ...values } };
  }
  if (!LIMITS.DATE_PATTERN.test(date)) {
    return { valid: false, error: 'กรุณาเลือกวันที่นัดให้ถูกต้อง', sanitized: { ...values } };
  }
  if (!LIMITS.TIME_PATTERN.test(time)) {
    return { valid: false, error: 'กรุณาระบุเวลานัดในรูปแบบ HH:mm (เช่น 09:00)', sanitized: { ...values } };
  }
  if (hospital.length < 1) {
    return { valid: false, error: 'กรุณาระบุชื่อโรงพยาบาล', sanitized: { ...values } };
  }
  if (department.length < 1) {
    return { valid: false, error: 'กรุณาระบุแผนกหรือห้องตรวจ', sanitized: { ...values } };
  }

  return {
    valid: true,
    sanitized: {
      patientId,
      date,
      time,
      hospital,
      department,
      patientHN,
      clinicLocation,
      departmentPhone,
      doctorName,
      instructions,
      notes,
      companions: uniqueCompanions,
      status,
    },
  };
}

/**
 * Sanitizes and deduplicates alternative patient names / aliases (max 10 items, 1..120 chars each).
 */
export function sanitizeAltNames(rawNames: string[], primaryFullName?: string): string[] {
  const primaryNorm = primaryFullName ? normalizePatientNameForMatch(primaryFullName) : '';
  const seen = new Set<string>();
  const result: string[] = [];

  for (const raw of rawNames) {
    const cleaned = String(raw || '')
      .trim()
      .replace(/\s+/g, ' ')
      .slice(0, LIMITS.PATIENT_FULL_NAME_MAX);
    if (!cleaned) continue;
    const norm = normalizePatientNameForMatch(cleaned);
    if (!norm) continue;
    if (primaryNorm && norm.replace(/\s+/g, '') === primaryNorm.replace(/\s+/g, '')) {
      continue;
    }
    const key = norm.replace(/\s+/g, '');
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
    if (result.length >= LIMITS.ALT_NAMES_MAX) break;
  }

  return result;
}

/**
 * Normalizes multilingual patient names by stripping common honorifics and collapsing punctuation/spaces.
 */
export function normalizePatientNameForMatch(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(
      /^(นางสาว|น\.ส\.|นาย|นาง|เด็กชาย|เด็กหญิง|ด\.ช\.|ด\.ญ\.|คุณ|mr\.?|mrs\.?|ms\.?|miss|dr\.?|г-н|г-жа)\s*/i,
      '',
    )
    .replace(/(様|さん|殿|先生|女士|小姐|님|씨)$/u, '')
    .replace(/[・·,._-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractHnCore(raw: string): string {
  return raw.replace(/^hn[:.\s-]*/i, '').replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
}

/**
 * Normalizes a Thai/English hospital or clinic name for deduplication across appointments.
 */
export function normalizeHospitalName(hospital: string): string {
  return hospital
    .trim()
    .toLowerCase()
    .replace(/^รพ\.\s*/i, 'โรงพยาบาล')
    .replace(/\s+/g, '');
}

/**
 * Produces a deterministic, Firestore-rules-compliant document ID for a hospital/clinic name.
 */
export function buildHospitalDocId(hospital: string): string {
  const norm = normalizeHospitalName(hospital) || 'hospital';
  // Dual 32-bit FNV-1a hash for collision-resistant deterministic ASCII ID matching ^[a-zA-Z0-9_\-]+$
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < norm.length; i++) {
    const code = norm.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= code + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const hex1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const hex2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `hosp_${hex1}${hex2}`;
}

/**
 * Matches an AI-scanned patient name / HN against the user's currently accessible patient profiles
 * across primary fullName, alternative language aliases (altNames), and hospital HN history.
 */
export function matchScannedPatient(
  patients: PatientView[],
  scannedName: string,
  scannedHN: string,
): { patient: PatientView | null; reason: 'name' | 'alias' | 'hn' | null } {
  const normScannedName = normalizePatientNameForMatch(scannedName);
  const compactScanned = normScannedName.replace(/\s+/g, '');
  const normScannedHn = extractHnCore(scannedHN);

  if (compactScanned.length >= 2) {
    // 1. Check primary fullName
    for (const p of patients) {
      const normExisting = normalizePatientNameForMatch(p.fullName);
      if (!normExisting) continue;
      if (normExisting === normScannedName || normExisting.replace(/\s+/g, '') === compactScanned) {
        return { patient: p, reason: 'name' };
      }
    }

    // 2. Check alternative language names / aliases
    for (const p of patients) {
      for (const alias of p.altNames ?? []) {
        const normAlias = normalizePatientNameForMatch(alias);
        if (!normAlias) continue;
        if (normAlias === normScannedName || normAlias.replace(/\s+/g, '') === compactScanned) {
          return { patient: p, reason: 'alias' };
        }
      }
    }
  }

  // 3. Check hospital HN history and legacy notes
  if (normScannedHn.length >= 4) {
    for (const p of patients) {
      for (const rec of p.hospitalRecords ?? []) {
        const recHn = extractHnCore(rec.hn);
        if (recHn && recHn === normScannedHn) {
          return { patient: p, reason: 'hn' };
        }
      }
      const notesCompact = p.notes.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
      if (notesCompact.includes(normScannedHn)) {
        return { patient: p, reason: 'hn' };
      }
    }
  }

  return { patient: null, reason: null };
}

/**
 * Builds a Google Maps universal directions link using current location as origin
 * and the hospital name as destination.
 */
export function buildGoogleMapsDirectionsUrl(hospital: string): string {
  const destination = hospital.trim();
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
}

/**
 * Extracts a clean dialable tel: URI from a hospital/department phone string
 * (handles extensions like "02-419-7000 ต่อ 1234" or multiple numbers).
 */
export function buildTelHref(phone: string): string | null {
  const cleaned = phone.trim();
  if (!cleaned) return null;
  // Take primary number before extension keywords or separators
  const primarySegment = cleaned.split(/(?:ต่อ|ext\.?|กด|,|\/|หรือ)/i)[0] ?? cleaned;
  const digits = primarySegment.replace(/[^\d+]/g, '');
  if (digits.replace(/\+/g, '').length < 4) return null;
  return `tel:${digits}`;
}

export function generateShareCode(length = 8): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  const array = new Uint32Array(length);
  crypto.getRandomValues(array);
  for (let i = 0; i < length; i++) {
    result += chars[array[i] % chars.length];
  }
  return result;
}

export interface CompressedSlipImage {
  dataUrl: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  sizeBytes: number;
}

export function compressSlipImage(file: File): Promise<CompressedSlipImage> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์รูปภาพได้'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('ไฟล์นี้ไม่ใช่รูปภาพที่รองรับ'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('เบราว์เซอร์ไม่รองรับการประมวลผลรูปภาพ'));
          return;
        }

        const maxAttempts = [
          { maxDim: 1200, quality: 0.78 },
          { maxDim: 1000, quality: 0.7 },
          { maxDim: 840, quality: 0.62 },
          { maxDim: 700, quality: 0.55 },
          { maxDim: 560, quality: 0.48 },
          { maxDim: 440, quality: 0.42 },
        ];

        for (const attempt of maxAttempts) {
          const scale = Math.min(1, attempt.maxDim / Math.max(img.width, img.height));
          const targetW = Math.max(1, Math.round(img.width * scale));
          const targetH = Math.max(1, Math.round(img.height * scale));
          canvas.width = targetW;
          canvas.height = targetH;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, targetW, targetH);
          ctx.drawImage(img, 0, 0, targetW, targetH);

          const dataUrl = canvas.toDataURL('image/jpeg', attempt.quality);
          if (dataUrl.length <= LIMITS.SLIP_DATA_URL_MAX) {
            const mimeType: CompressedSlipImage['mimeType'] = dataUrl.startsWith(
              'data:image/png;base64,',
            )
              ? 'image/png'
              : dataUrl.startsWith('data:image/webp;base64,')
                ? 'image/webp'
                : 'image/jpeg';
            resolve({
              dataUrl,
              mimeType,
              sizeBytes: dataUrl.length,
            });
            return;
          }
        }

        reject(new Error('รูปภาพมีรายละเอียดสูงเกินไป กรุณาลองเลือกรูปขนาดเล็กลง'));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
