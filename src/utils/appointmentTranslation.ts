import { AppLanguage } from '../i18n/translations';
import { Appointment, TranslatedAppointmentFields } from '../types/appointment';

const STORAGE_CACHE_KEY = 'samudnadmor_tr_cache_v1';
const MAX_CACHE_ENTRIES = 80;

interface CacheRecord {
  data: TranslatedAppointmentFields;
  cachedAt: number;
}

const memoryCache = new Map<string, CacheRecord>();
let hydratedFromStorage = false;

function hydrateCache(): void {
  if (hydratedFromStorage) return;
  hydratedFromStorage = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_CACHE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, CacheRecord>;
    if (parsed && typeof parsed === 'object') {
      for (const [k, v] of Object.entries(parsed)) {
        if (v && v.data && typeof v.cachedAt === 'number') {
          memoryCache.set(k, v);
        }
      }
    }
  } catch {
    // Ignore corrupt or unavailable localStorage
  }
}

function persistCache(): void {
  try {
    const entries = Array.from(memoryCache.entries())
      .sort((a, b) => b[1].cachedAt - a[1].cachedAt)
      .slice(0, MAX_CACHE_ENTRIES);
    const obj: Record<string, CacheRecord> = {};
    for (const [k, v] of entries) {
      obj[k] = v;
    }
    window.localStorage.setItem(STORAGE_CACHE_KEY, JSON.stringify(obj));
  } catch {
    // Ignore storage quota errors
  }
}

function computeHash(str: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16)}_${(h2 >>> 0).toString(16)}`;
}

export function buildTranslationCacheKey(
  appt: Pick<
    Appointment,
    'hospital' | 'department' | 'clinicLocation' | 'doctorName' | 'instructions' | 'notes'
  >,
  patientName: string,
  targetLang: AppLanguage,
): string {
  const fingerprint = [
    patientName.trim(),
    appt.doctorName.trim(),
    appt.hospital.trim(),
    appt.department.trim(),
    (appt.clinicLocation || '').trim(),
    appt.instructions.trim(),
    appt.notes.trim(),
  ].join('|');
  return `${targetLang}:${computeHash(fingerprint)}`;
}

export function getCachedAppointmentTranslation(
  appt: Pick<
    Appointment,
    'hospital' | 'department' | 'clinicLocation' | 'doctorName' | 'instructions' | 'notes'
  >,
  patientName: string,
  targetLang: AppLanguage,
): TranslatedAppointmentFields | null {
  hydrateCache();
  const key = buildTranslationCacheKey(appt, patientName, targetLang);
  return memoryCache.get(key)?.data ?? null;
}

/**
 * Determines whether an appointment's saved text appears to be in a different language/script
 * than the user's selected app language (and therefore should display the AI Translate button).
 */
export function needsTranslationForLanguage(
  appt: Pick<
    Appointment,
    'hospital' | 'department' | 'clinicLocation' | 'doctorName' | 'instructions' | 'notes'
  >,
  patientName: string,
  targetLang: AppLanguage,
): boolean {
  const combined = [
    appt.hospital,
    appt.department,
    appt.clinicLocation,
    appt.doctorName,
    appt.instructions,
    appt.notes,
    patientName,
  ]
    .filter(Boolean)
    .join(' ')
    .trim();

  if (!combined) return false;

  const thaiCount = (combined.match(/[\u0E00-\u0E7F]/g) ?? []).length;
  const kanaCount = (combined.match(/[\u3040-\u30FF\u31F0-\u31FF]/g) ?? []).length;
  const hanCount = (combined.match(/[\u4E00-\u9FFF]/g) ?? []).length;
  const hangulCount = (combined.match(/[\uAC00-\uD7AF\u1100-\u11FF]/g) ?? []).length;
  const cyrillicCount = (combined.match(/[\u0400-\u04FF]/g) ?? []).length;
  const latinCount = (combined.match(/[A-Za-z]/g) ?? []).length;

  const totalLetters =
    thaiCount + kanaCount + hanCount + hangulCount + cyrillicCount + latinCount;
  if (totalLetters === 0) return false;

  switch (targetLang) {
    case 'th': {
      // Show translate if there is substantial non-Thai text (e.g. foreign hospital/instructions/names)
      const nonThai = totalLetters - thaiCount;
      return thaiCount === 0 || nonThai >= 4;
    }
    case 'en': {
      // Show translate if any non-Latin script exists (Thai, CJK, Kana, Hangul, Cyrillic)
      const nonLatin = totalLetters - latinCount;
      return nonLatin >= 2;
    }
    case 'zh': {
      // Show translate if text has non-Han scripts (Thai, Kana, Hangul, Cyrillic, or substantial Latin)
      const nonZh = thaiCount + kanaCount + hangulCount + cyrillicCount;
      return hanCount === 0 || nonZh >= 2 || latinCount >= 6;
    }
    case 'ja': {
      // Show translate if text has Thai, Hangul, Cyrillic, substantial Latin, or pure Chinese without Kana
      const nonJa = thaiCount + hangulCount + cyrillicCount;
      return (kanaCount === 0 && hanCount === 0) || nonJa >= 2 || latinCount >= 6 || (hanCount >= 3 && kanaCount === 0);
    }
    case 'ko': {
      const nonKo = totalLetters - hangulCount;
      return hangulCount === 0 || nonKo >= 4;
    }
    case 'ru': {
      const nonRu = totalLetters - cyrillicCount;
      return cyrillicCount === 0 || nonRu >= 4;
    }
    default:
      return true;
  }
}

export async function translateAppointmentContent(
  appt: Pick<
    Appointment,
    'hospital' | 'department' | 'clinicLocation' | 'doctorName' | 'instructions' | 'notes'
  >,
  patientName: string,
  targetLang: AppLanguage,
): Promise<{ data: TranslatedAppointmentFields; fromCache: boolean }> {
  hydrateCache();
  const key = buildTranslationCacheKey(appt, patientName, targetLang);
  const existing = memoryCache.get(key);
  if (existing) {
    return { data: existing.data, fromCache: true };
  }

  const res = await fetch('/api/translate-appointment', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      targetLang,
      patientName: patientName.trim(),
      doctorName: appt.doctorName.trim(),
      hospital: appt.hospital.trim(),
      department: appt.department.trim(),
      clinicLocation: (appt.clinicLocation || '').trim(),
      instructions: appt.instructions.trim(),
      notes: appt.notes.trim(),
    }),
  });

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('Translation server returned non-JSON response');
  }

  const json = (await res.json()) as Partial<TranslatedAppointmentFields> & { error?: string };
  if (!res.ok) {
    throw new Error(json.error || 'Translation failed');
  }

  const data: TranslatedAppointmentFields = {
    patientName: typeof json.patientName === 'string' ? json.patientName : patientName,
    doctorName: typeof json.doctorName === 'string' ? json.doctorName : appt.doctorName,
    hospital: typeof json.hospital === 'string' ? json.hospital : appt.hospital,
    department: typeof json.department === 'string' ? json.department : appt.department,
    clinicLocation: typeof json.clinicLocation === 'string' ? json.clinicLocation : appt.clinicLocation,
    instructions: typeof json.instructions === 'string' ? json.instructions : appt.instructions,
    notes: typeof json.notes === 'string' ? json.notes : appt.notes,
  };

  memoryCache.set(key, { data, cachedAt: Date.now() });
  persistCache();

  return { data, fromCache: false };
}
