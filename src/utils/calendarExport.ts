import {
  Appointment,
  formatPatientDisplay,
  formatPatientShortName,
  PatientView,
  resolveCaregiverById,
  STATUS_META,
} from '../types/appointment';
import {
  MEDICATION_SLOT_DEFAULT_TIMES,
  Medication,
  MedicationTimeSlot,
} from '../types/medication';
import { AppLanguage } from '../i18n/translations';
import {
  getMealTimingLabel,
  getMedT,
  getTimeSlotLabel,
} from '../i18n/medicationTranslations';
import {
  addDaysISO,
  calculateMedicationSupply,
  formatNumericQuantity,
  getDoseForSlot,
  getTimeForSlot,
} from './medicationUtils';

export interface ReminderPreset {
  minutes: number;
  label: string;
  shortLabel: string;
  icsTrigger: string;
}

export const REMINDER_PRESETS: ReminderPreset[] = [
  {
    minutes: 1440,
    label: 'ก่อนวันนัด 1 วัน (1,440 นาที)',
    shortLabel: 'ก่อน 1 วัน',
    icsTrigger: '-P1D',
  },
  {
    minutes: 180,
    label: 'ก่อนเวลานัด 3 ชั่วโมง (180 นาที)',
    shortLabel: 'ก่อน 3 ชม.',
    icsTrigger: '-PT3H',
  },
  {
    minutes: 60,
    label: 'ก่อนเวลานัด 1 ชั่วโมง (60 นาที)',
    shortLabel: 'ก่อน 1 ชม.',
    icsTrigger: '-PT1H',
  },
];

export const DEFAULT_REMINDER_MINUTES = REMINDER_PRESETS.map((r) => r.minutes);

export interface AppointmentCalendarPayload {
  apptKey: string;
  summary: string;
  location: string;
  description: string;
  startLocal: { year: number; month: number; day: number; hour: number; minute: number };
  endLocal: { year: number; month: number; day: number; hour: number; minute: number };
  startIsoBangkok: string;
  endIsoBangkok: string;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function parseDateAndTime(dateISO: string, timeHHMM: string) {
  const [y, m, d] = dateISO.split('-').map(Number);
  const [hh, mm] = (timeHHMM || '09:00').split(':').map(Number);
  const year = Number.isFinite(y) ? y : 2026;
  const month = Number.isFinite(m) ? m : 1;
  const day = Number.isFinite(d) ? d : 1;
  const hour = Number.isFinite(hh) ? hh : 9;
  const minute = Number.isFinite(mm) ? mm : 0;

  // Use UTC math to cleanly roll over end time (+60 minutes) across midnight/month/year
  const startUtcMs = Date.UTC(year, month - 1, day, hour, minute, 0);
  const endDate = new Date(startUtcMs + 60 * 60 * 1000);

  return {
    startLocal: { year, month, day, hour, minute },
    endLocal: {
      year: endDate.getUTCFullYear(),
      month: endDate.getUTCMonth() + 1,
      day: endDate.getUTCDate(),
      hour: endDate.getUTCHours(),
      minute: endDate.getUTCMinutes(),
    },
  };
}

function formatBangkokOffsetIso(dt: {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}): string {
  return `${dt.year}-${pad2(dt.month)}-${pad2(dt.day)}T${pad2(dt.hour)}:${pad2(dt.minute)}:00+07:00`;
}

function formatIcsLocalDateTime(dt: {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}): string {
  return `${dt.year}${pad2(dt.month)}${pad2(dt.day)}T${pad2(dt.hour)}${pad2(dt.minute)}00`;
}

function formatIcsUtcStamp(date: Date): string {
  return (
    `${date.getUTCFullYear()}${pad2(date.getUTCMonth() + 1)}${pad2(date.getUTCDate())}T` +
    `${pad2(date.getUTCHours())}${pad2(date.getUTCMinutes())}${pad2(date.getUTCSeconds())}Z`
  );
}

export function buildAppointmentCalendarPayload(
  appt: Appointment,
  patient?: PatientView | null,
): AppointmentCalendarPayload {
  const { startLocal, endLocal } = parseDateAndTime(appt.date, appt.time);
  const patientShort = patient ? formatPatientShortName(patient) : 'ผู้ป่วย';
  const patientFullDisplay = patient ? formatPatientDisplay(patient) : 'ไม่ระบุผู้ป่วย';
  const statusLabel = STATUS_META[appt.status].label;

  const companionText =
    appt.companions.length > 0
      ? appt.companions
          .map((id) => resolveCaregiverById(id, patient?.caregivers)?.name ?? id)
          .join(', ')
      : 'ยังไม่ระบุ';

  const statusPrefix =
    appt.status === 'postponed'
      ? '[เลื่อนนัด] '
      : appt.status === 'completed'
        ? '[ไปแล้ว] '
        : '';

  const summary = `${statusPrefix}[${patientShort}] ${appt.department} - ${appt.hospital}`;

  const descLines = [
    `สมุดนัดหมอ`,
    `ผู้ป่วย: ${patientFullDisplay}`,
    `สถานะ: ${statusLabel}`,
    `โรงพยาบาล: ${appt.hospital}`,
    `แผนก: ${appt.department}`,
    ...(appt.clinicLocation ? [`จุดตรวจ/ตึก: ${appt.clinicLocation}`] : []),
    ...(appt.departmentPhone ? [`เบอร์ติดต่อ/เลื่อนนัด: ${appt.departmentPhone}`] : []),
    ...(appt.doctorName ? [`แพทย์: ${appt.doctorName}`] : []),
    `ผู้ดูแล: ${companionText}`,
    ...(appt.instructions ? [`คำแนะนำเตรียมตัว/เวลามาก่อนนัด: ${appt.instructions}`] : []),
    ...(appt.notes ? [`บันทึกเพิ่มเติม: ${appt.notes}`] : []),
  ];

  return {
    apptKey: `${appt.patientId}__${appt.id}`,
    summary,
    location: appt.hospital,
    description: descLines.join('\n'),
    startLocal,
    endLocal,
    startIsoBangkok: formatBangkokOffsetIso(startLocal),
    endIsoBangkok: formatBangkokOffsetIso(endLocal),
  };
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n/g, '\\n')
    .replace(/\r/g, '\\n')
    .replace(/\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

/**
 * RFC 5545 line folding (keep lines comfortably under 75 octets for UTF-8 Thai text).
 */
function foldIcsLine(line: string): string {
  const encoder = new TextEncoder();
  const maxBytes = 73;
  if (encoder.encode(line).length <= maxBytes) return line;

  const chunks: string[] = [];
  let current = '';
  let currentBytes = 0;

  for (const ch of line) {
    const chBytes = encoder.encode(ch).length;
    if (currentBytes + chBytes > (chunks.length === 0 ? maxBytes : maxBytes - 1)) {
      chunks.push(current);
      current = ch;
      currentBytes = chBytes;
    } else {
      current += ch;
      currentBytes += chBytes;
    }
  }
  if (current) chunks.push(current);

  return chunks.join('\r\n ');
}

function minutesToIcsTrigger(minutes: number): string {
  const preset = REMINDER_PRESETS.find((p) => p.minutes === minutes);
  if (preset) return preset.icsTrigger;
  return `-PT${Math.max(1, Math.round(minutes))}M`;
}

export function generateIcsContent(
  appointments: Appointment[],
  patientMap: Record<string, PatientView>,
  reminderMinutes: number[],
): string {
  const stamp = formatIcsUtcStamp(new Date());
  const uniqueReminders = Array.from(new Set(reminderMinutes))
    .filter((m) => Number.isFinite(m) && m > 0)
    .sort((a, b) => b - a);

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SamudNadMor//Family Medical Appointments//TH',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:สมุดนัดหมอ',
    'X-WR-TIMEZONE:Asia/Bangkok',
    'BEGIN:VTIMEZONE',
    'TZID:Asia/Bangkok',
    'X-LIC-LOCATION:Asia/Bangkok',
    'BEGIN:STANDARD',
    'TZOFFSETFROM:+0700',
    'TZOFFSETTO:+0700',
    'TZNAME:+07',
    'DTSTART:19700101T000000',
    'END:STANDARD',
    'END:VTIMEZONE',
  ];

  for (const appt of appointments) {
    const patient = patientMap[appt.patientId] ?? null;
    const payload = buildAppointmentCalendarPayload(appt, patient);
    const uid = `samudnadmor-${appt.patientId}-${appt.id}@samudnadmor.app`;

    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${uid}`);
    lines.push(`DTSTAMP:${stamp}`);
    lines.push(`DTSTART;TZID=Asia/Bangkok:${formatIcsLocalDateTime(payload.startLocal)}`);
    lines.push(`DTEND;TZID=Asia/Bangkok:${formatIcsLocalDateTime(payload.endLocal)}`);
    lines.push(`SUMMARY:${escapeIcsText(payload.summary)}`);
    lines.push(`LOCATION:${escapeIcsText(payload.location)}`);
    lines.push(`DESCRIPTION:${escapeIcsText(payload.description)}`);
    lines.push(`STATUS:${appt.status === 'postponed' ? 'TENTATIVE' : 'CONFIRMED'}`);

    for (const mins of uniqueReminders) {
      const trigger = minutesToIcsTrigger(mins);
      const preset = REMINDER_PRESETS.find((r) => r.minutes === mins);
      const alarmDesc = preset
        ? `เตือนนัดหมอ (${preset.shortLabel}): ${payload.summary}`
        : `เตือนนัดหมอ: ${payload.summary}`;

      lines.push('BEGIN:VALARM');
      lines.push('ACTION:DISPLAY');
      lines.push(`DESCRIPTION:${escapeIcsText(alarmDesc)}`);
      lines.push(`TRIGGER:${trigger}`);
      lines.push('END:VALARM');
    }

    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');

  return lines.map(foldIcsLine).join('\r\n') + '\r\n';
}

export function downloadIcsFile(
  appointments: Appointment[],
  patientMap: Record<string, PatientView>,
  reminderMinutes: number[],
  filename?: string,
): void {
  const icsContent = generateIcsContent(appointments, patientMap, reminderMinutes);
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const today = new Date();
  const datePart = `${today.getFullYear()}-${pad2(today.getMonth() + 1)}-${pad2(today.getDate())}`;
  const link = document.createElement('a');
  link.href = url;
  link.download = filename || `สมุดนัดหมอ-${datePart}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// --- Medication Recurring Calendar & .ics Export ---

export interface MedicationCalendarSlotPayload {
  medSlotKey: string;
  slot: MedicationTimeSlot;
  summary: string;
  description: string;
  startLocal: { year: number; month: number; day: number; hour: number; minute: number };
  endLocal: { year: number; month: number; day: number; hour: number; minute: number };
  startIsoBangkok: string;
  endIsoBangkok: string;
  untilDate: string; // YYYY-MM-DD
  rrule: string; // RFC 5545 RRULE without "RRULE:" prefix
}

function parseDateAndTimeWithDuration(
  dateISO: string,
  timeHHMM: string,
  durationMinutes: number,
) {
  const [y, m, d] = dateISO.split('-').map(Number);
  const [hh, mm] = (timeHHMM || '08:00').split(':').map(Number);
  const year = Number.isFinite(y) ? y : 2026;
  const month = Number.isFinite(m) ? m : 1;
  const day = Number.isFinite(d) ? d : 1;
  const hour = Number.isFinite(hh) ? hh : 8;
  const minute = Number.isFinite(mm) ? mm : 0;

  const startUtcMs = Date.UTC(year, month - 1, day, hour, minute, 0);
  const endDate = new Date(startUtcMs + durationMinutes * 60 * 1000);

  return {
    startLocal: { year, month, day, hour, minute },
    endLocal: {
      year: endDate.getUTCFullYear(),
      month: endDate.getUTCMonth() + 1,
      day: endDate.getUTCDate(),
      hour: endDate.getUTCHours(),
      minute: endDate.getUTCMinutes(),
    },
  };
}

export function resolveMedicationUntilDate(med: Medication): string {
  const startDate = med.startDate || new Date().toISOString().slice(0, 10);
  const supply = calculateMedicationSupply(med, startDate, null);
  if (supply.runOutDate && supply.runOutDate >= startDate) {
    return supply.runOutDate;
  }
  if (med.expiryDate && med.expiryDate >= startDate) {
    return med.expiryDate;
  }
  return addDaysISO(startDate, 29);
}

function formatCompactLocalDateTime(dt: {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}): string {
  return (
    String(dt.year).padStart(4, '0') +
    String(dt.month).padStart(2, '0') +
    String(dt.day).padStart(2, '0') +
    'T' +
    String(dt.hour).padStart(2, '0') +
    String(dt.minute).padStart(2, '0') +
    '00'
  );
}

/**
 * Builds direct zero-popup Google Calendar "Add Event" URLs (one per time slot)
 * that open the native Google Calendar app on Android/iOS with recurring RRULE pre-filled.
 */
export function buildGoogleCalendarMedicationLinks(
  med: Medication,
  patient: PatientView | null | undefined,
  lang: AppLanguage = 'th',
  localSlotTimes?: Partial<Record<MedicationTimeSlot, string>>,
): Array<{
  slot: MedicationTimeSlot;
  timeHHMM: string;
  slotLabel: string;
  doseText: string;
  untilDate: string;
  url: string;
}> {
  const { untilDate, slots } = buildMedicationCalendarPayloads(med, patient, lang, localSlotTimes);
  return slots.map((item) => {
    const timeHHMM = getTimeForSlot(med, item.slot, localSlotTimes);
    const slotLabel = getTimeSlotLabel(item.slot, lang);
    const doseText = `${formatNumericQuantity(getDoseForSlot(med, item.slot))} ${med.doseUnit}`;
    const dates = `${formatCompactLocalDateTime(item.startLocal)}/${formatCompactLocalDateTime(item.endLocal)}`;
    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: item.summary,
      dates,
      ctz: 'Asia/Bangkok',
      details: item.description,
      recur: `RRULE:${item.rrule}`,
    });
    return {
      slot: item.slot,
      timeHHMM,
      slotLabel,
      doseText,
      untilDate,
      url: `https://calendar.google.com/calendar/render?${params.toString()}`,
    };
  });
}

export function buildMedicationCalendarPayloads(
  med: Medication,
  patient: PatientView | null | undefined,
  lang: AppLanguage = 'th',
  localSlotTimes?: Partial<Record<MedicationTimeSlot, string>>,
): { untilDate: string; slots: MedicationCalendarSlotPayload[] } {
  const mt = getMedT(lang);
  const startDate = med.startDate || new Date().toISOString().slice(0, 10);
  const untilDate = resolveMedicationUntilDate(med);
  // 23:59:59+07:00 on untilDate equals 16:59:59Z on the same calendar date in UTC
  const untilCompact = untilDate.replace(/-/g, '');
  const interval = Math.max(1, Math.round(med.frequencyDays || 1));
  const rrule = `FREQ=DAILY;INTERVAL=${interval};UNTIL=${untilCompact}T165959Z`;

  const patientShort = patient ? formatPatientShortName(patient) : 'ผู้ป่วย';
  const patientFull = patient ? formatPatientDisplay(patient) : patientShort;
  const mealLabel = getMealTimingLabel(med.mealTiming, lang);

  const slots: MedicationCalendarSlotPayload[] = med.timesOfDay.map((slot) => {
    const slotTime = getTimeForSlot(med, slot, localSlotTimes);
    const slotLabel = getTimeSlotLabel(slot, lang);
    const doseText = `${formatNumericQuantity(getDoseForSlot(med, slot))} ${med.doseUnit}`;
    const { startLocal, endLocal } = parseDateAndTimeWithDuration(startDate, slotTime, 15);

    const summary = `💊 [${patientShort}] ${med.name} (${slotLabel})`;
    const descLines = [
      `สมุดนัดหมอ — ${mt.scheduleSectionTitle}`,
      `${patientFull}`,
      `${med.name}: ${doseText} (${slotLabel} · ${mealLabel})`,
      `${mt.runsOutOnLabel}: ${untilDate}`,
      ...(med.expiryDate ? [`${mt.expiresOnLabel}: ${med.expiryDate}`] : []),
      ...(med.instructions ? [`${mt.instructionsLabel}: ${med.instructions}`] : []),
    ];

    return {
      medSlotKey: `${med.patientId}__${med.id}__${slot}`,
      slot,
      summary,
      description: descLines.join('\n'),
      startLocal,
      endLocal,
      startIsoBangkok: formatBangkokOffsetIso(startLocal),
      endIsoBangkok: formatBangkokOffsetIso(endLocal),
      untilDate,
      rrule,
    };
  });

  return { untilDate, slots };
}

export function generateMedicationIcsContent(
  medications: Medication[],
  patientMap: Record<string, PatientView>,
  lang: AppLanguage = 'th',
): string {
  const stamp = formatIcsUtcStamp(new Date());

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SamudNadMor//Medication Reminders//TH',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:ตารางกินยา - สมุดนัดหมอ',
    'X-WR-TIMEZONE:Asia/Bangkok',
    'BEGIN:VTIMEZONE',
    'TZID:Asia/Bangkok',
    'X-LIC-LOCATION:Asia/Bangkok',
    'BEGIN:STANDARD',
    'TZOFFSETFROM:+0700',
    'TZOFFSETTO:+0700',
    'TZNAME:+07',
    'DTSTART:19700101T000000',
    'END:STANDARD',
    'END:VTIMEZONE',
  ];

  for (const med of medications) {
    const patient = patientMap[med.patientId] ?? null;
    const { slots } = buildMedicationCalendarPayloads(med, patient, lang);

    for (const item of slots) {
      const uid = `samudnadmor-med-${med.patientId}-${med.id}-${item.slot}@samudnadmor.app`;
      lines.push('BEGIN:VEVENT');
      lines.push(`UID:${uid}`);
      lines.push(`DTSTAMP:${stamp}`);
      lines.push(`DTSTART;TZID=Asia/Bangkok:${formatIcsLocalDateTime(item.startLocal)}`);
      lines.push(`DTEND;TZID=Asia/Bangkok:${formatIcsLocalDateTime(item.endLocal)}`);
      lines.push(`RRULE:${item.rrule}`);
      lines.push(`SUMMARY:${escapeIcsText(item.summary)}`);
      lines.push(`DESCRIPTION:${escapeIcsText(item.description)}`);
      lines.push('STATUS:CONFIRMED');

      // Remind 10 minutes before & at exact time
      lines.push('BEGIN:VALARM');
      lines.push('ACTION:DISPLAY');
      lines.push(`DESCRIPTION:${escapeIcsText(item.summary)}`);
      lines.push('TRIGGER:-PT10M');
      lines.push('END:VALARM');

      lines.push('BEGIN:VALARM');
      lines.push('ACTION:DISPLAY');
      lines.push(`DESCRIPTION:${escapeIcsText(item.summary)}`);
      lines.push('TRIGGER:PT0S');
      lines.push('END:VALARM');

      lines.push('END:VEVENT');
    }
  }

  lines.push('END:VCALENDAR');
  return lines.map(foldIcsLine).join('\r\n') + '\r\n';
}

export function downloadMedicationIcsFile(
  medications: Medication[],
  patientMap: Record<string, PatientView>,
  lang: AppLanguage = 'th',
  filename?: string,
): void {
  const icsContent = generateMedicationIcsContent(medications, patientMap, lang);
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const safeMedName =
    medications.length === 1
      ? medications[0].name.replace(/[^a-zA-Z0-9ก-๙\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af_-]+/g, '_').slice(0, 40)
      : 'all';
  const today = new Date();
  const datePart = `${today.getFullYear()}-${pad2(today.getMonth() + 1)}-${pad2(today.getDate())}`;

  const link = document.createElement('a');
  link.href = url;
  link.download = filename || `ตารางกินยา-${safeMedName}-${datePart}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
