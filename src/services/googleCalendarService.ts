import { Appointment, PatientView } from '../types/appointment';
import { Medication } from '../types/medication';
import { AppLanguage } from '../i18n/translations';
import {
  buildAppointmentCalendarPayload,
  buildMedicationCalendarPayloads,
} from '../utils/calendarExport';

const CALENDAR_API_BASE = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';
const APP_TAG_KEY = 'samudNadMorApp';
const APPT_KEY_FIELD = 'samudNadMorApptKey';
const MED_APP_TAG_KEY = 'samudNadMorMedApp';
const MED_KEY_FIELD = 'samudNadMorMedKey';

export class CalendarAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CalendarAuthError';
  }
}

export interface CalendarSyncProgress {
  processed: number;
  total: number;
  created: number;
  updated: number;
  failed: number;
}

export interface CalendarSyncResult extends CalendarSyncProgress {
  errors: string[];
}

interface GoogleEventListResponse {
  items?: {
    id?: string;
    extendedProperties?: {
      private?: Record<string, string>;
    };
  }[];
  nextPageToken?: string;
}

async function fetchExistingAppEventMap(accessToken: string): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  let pageToken: string | undefined;

  do {
    const params = new URLSearchParams({
      privateExtendedProperty: `${APP_TAG_KEY}=true`,
      maxResults: '250',
      showDeleted: 'false',
    });
    if (pageToken) {
      params.set('pageToken', pageToken);
    }

    const res = await fetch(`${CALENDAR_API_BASE}?${params.toString()}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
      },
    });

    if (res.status === 401 || res.status === 403) {
      throw new CalendarAuthError(
        'สิทธิ์เชื่อมต่อ Google Calendar หมดอายุหรือยังไม่ได้อนุญาต กรุณากดยืนยันการเชื่อมต่อ Google Calendar ใหม่อีกครั้ง',
      );
    }

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`ไม่สามารถตรวจสอบกิจกรรมเดิมใน Google Calendar ได้ (${res.status}) ${errText.slice(0, 120)}`);
    }

    const data = (await res.json()) as GoogleEventListResponse;
    for (const item of data.items ?? []) {
      const apptKey = item.extendedProperties?.private?.[APPT_KEY_FIELD];
      if (item.id && apptKey) {
        map.set(apptKey, item.id);
      }
    }
    pageToken = data.nextPageToken;
  } while (pageToken);

  return map;
}

export async function syncAppointmentsToGoogleCalendar(params: {
  accessToken: string;
  appointments: Appointment[];
  patientMap: Record<string, PatientView>;
  reminderMinutes: number[];
  onProgress?: (progress: CalendarSyncProgress) => void;
}): Promise<CalendarSyncResult> {
  const { accessToken, appointments, patientMap, reminderMinutes, onProgress } = params;

  const uniqueReminders = Array.from(new Set(reminderMinutes))
    .filter((m) => Number.isFinite(m) && m > 0)
    .sort((a, b) => b - a);

  const existingMap = await fetchExistingAppEventMap(accessToken);

  const result: CalendarSyncResult = {
    processed: 0,
    total: appointments.length,
    created: 0,
    updated: 0,
    failed: 0,
    errors: [],
  };

  onProgress?.({ ...result });

  for (const appt of appointments) {
    const patient = patientMap[appt.patientId] ?? null;
    const payload = buildAppointmentCalendarPayload(appt, patient);
    const existingEventId = existingMap.get(payload.apptKey);

    const eventBody = {
      summary: payload.summary,
      location: payload.location,
      description: payload.description,
      start: {
        dateTime: payload.startIsoBangkok,
        timeZone: 'Asia/Bangkok',
      },
      end: {
        dateTime: payload.endIsoBangkok,
        timeZone: 'Asia/Bangkok',
      },
      reminders: {
        useDefault: false,
        overrides: uniqueReminders.map((minutes) => ({
          method: 'popup',
          minutes,
        })),
      },
      extendedProperties: {
        private: {
          [APP_TAG_KEY]: 'true',
          [APPT_KEY_FIELD]: payload.apptKey,
        },
      },
    };

    const url = existingEventId
      ? `${CALENDAR_API_BASE}/${encodeURIComponent(existingEventId)}`
      : CALENDAR_API_BASE;
    const method = existingEventId ? 'PATCH' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(eventBody),
      });

      if (res.status === 401 || res.status === 403) {
        throw new CalendarAuthError(
          'สิทธิ์เชื่อมต่อ Google Calendar หมดอายุหรือไม่ได้รับอนุญาต กรุณากดเชื่อมต่อใหม่อีกครั้ง',
        );
      }

      if (!res.ok) {
        result.failed += 1;
        result.errors.push(`${payload.summary}: HTTP ${res.status}`);
      } else if (existingEventId) {
        result.updated += 1;
      } else {
        result.created += 1;
      }
    } catch (err) {
      if (err instanceof CalendarAuthError) {
        throw err;
      }
      result.failed += 1;
      result.errors.push(
        `${payload.summary}: ${err instanceof Error ? err.message : 'เกิดข้อผิดพลาดไม่ทราบสาเหตุ'}`,
      );
    }

    result.processed += 1;
    onProgress?.({
      processed: result.processed,
      total: result.total,
      created: result.created,
      updated: result.updated,
      failed: result.failed,
    });
  }

  return result;
}

/**
 * Deletes a list of Google Calendar event IDs from the signed-in user's primary calendar.
 * Treats 404/410 (already deleted) as success; throws CalendarAuthError on 401/403.
 */
export async function deleteMedicationEventsFromGoogleCalendar(params: {
  accessToken: string;
  eventIds: string[];
}): Promise<{ deleted: number; failed: number }> {
  const { accessToken, eventIds } = params;
  let deleted = 0;
  let failed = 0;

  for (const rawId of eventIds) {
    const eventId = rawId.trim();
    if (!eventId) continue;

    const res = await fetch(`${CALENDAR_API_BASE}/${encodeURIComponent(eventId)}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
      },
    });

    if (res.status === 401 || res.status === 403) {
      throw new CalendarAuthError(
        'สิทธิ์เชื่อมต่อ Google Calendar หมดอายุหรือไม่ได้รับอนุญาต กรุณากดยืนยันการเชื่อมต่อใหม่อีกครั้ง',
      );
    }

    if (res.ok || res.status === 204 || res.status === 404 || res.status === 410) {
      deleted += 1;
    } else {
      failed += 1;
    }
  }

  return { deleted, failed };
}

/**
 * Creates daily/periodic recurring Google Calendar reminder events for a single medication
 * with RRULE UNTIL automatically set to the calculated run-out date.
 * If existingEventIds are provided, cleans them up first so edits don't leave duplicates.
 */
export async function syncMedicationToGoogleCalendar(params: {
  accessToken: string;
  medication: Medication;
  patient: PatientView | null | undefined;
  existingEventIds?: string[];
  lang?: AppLanguage;
}): Promise<{ eventIds: string[]; untilDate: string }> {
  const { accessToken, medication, patient, existingEventIds = [], lang = 'th' } = params;

  if (existingEventIds.length > 0) {
    await deleteMedicationEventsFromGoogleCalendar({
      accessToken,
      eventIds: existingEventIds,
    });
  }

  const { untilDate, slots } = buildMedicationCalendarPayloads(medication, patient, lang);
  const createdEventIds: string[] = [];

  for (const item of slots) {
    const eventBody = {
      summary: item.summary,
      description: item.description,
      start: {
        dateTime: item.startIsoBangkok,
        timeZone: 'Asia/Bangkok',
      },
      end: {
        dateTime: item.endIsoBangkok,
        timeZone: 'Asia/Bangkok',
      },
      recurrence: [`RRULE:${item.rrule}`],
      reminders: {
        useDefault: false,
        overrides: [
          { method: 'popup', minutes: 10 },
          { method: 'popup', minutes: 0 },
        ],
      },
      extendedProperties: {
        private: {
          [MED_APP_TAG_KEY]: 'true',
          [MED_KEY_FIELD]: item.medSlotKey,
        },
      },
    };

    const res = await fetch(CALENDAR_API_BASE, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(eventBody),
    });

    if (res.status === 401 || res.status === 403) {
      throw new CalendarAuthError(
        'สิทธิ์เชื่อมต่อ Google Calendar หมดอายุหรือไม่ได้รับอนุญาต กรุณากดเชื่อมต่อใหม่อีกครั้ง',
      );
    }

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(
        `ไม่สามารถสร้างกิจกรรมแจ้งเตือนกินยาใน Google Calendar ได้ (${res.status}) ${errText.slice(0, 100)}`,
      );
    }

    const created = (await res.json()) as { id?: string };
    if (created.id) {
      createdEventIds.push(created.id);
    }
  }

  return { eventIds: createdEventIds, untilDate };
}
