import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  MEAL_TIMINGS,
  MealTiming,
  MEDICATION_TIME_SLOTS,
  MEDICATION_TYPES,
  MEDICATION_USAGE_MODES,
  Medication,
  MedicationCalendarSync,
  MedicationFormValues,
  MedicationLog,
  MedicationTimeSlot,
  MedicationType,
  MedicationUsageMode,
} from '../types/medication';
import {
  encodeSlotDosesIntoInstructions,
  MED_LIMITS,
  parseSlotDosesFromInstructions,
  parseSlotTimesFromInstructions,
  sanitizeMedicationInput,
  stripSlotDosesLine,
} from '../utils/medicationUtils';

function createMedicationId(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `med_${Date.now()}_${hex}`;
}

export function subscribePatientMedications(
  patientId: string,
  onData: (medications: Medication[]) => void,
  onError?: (error: Error) => void,
): () => void {
  const path = `patients/${patientId}/medications`;
  const q = query(collection(db, 'patients', patientId, 'medications'), limit(100));

  return onSnapshot(
    q,
    (snapshot) => {
      const list: Medication[] = snapshot.docs.map((d) => {
        const data = d.data();
        const typeVal = String(data.type || 'tablet') as MedicationType;
        const resolvedType: MedicationType = MEDICATION_TYPES.includes(typeVal) ? typeVal : 'other';
        const rawUsageMode = String(data.usageMode || '') as MedicationUsageMode;
        const usageMode: MedicationUsageMode = MEDICATION_USAGE_MODES.includes(rawUsageMode)
          ? rawUsageMode
          : resolvedType === 'topical'
            ? 'as_needed'
            : 'continuous';
        const mealVal = String(data.mealTiming || 'after_meal') as MealTiming;
        const rawSlots: MedicationTimeSlot[] = Array.isArray(data.timesOfDay)
          ? data.timesOfDay.filter((s): s is MedicationTimeSlot =>
              MEDICATION_TIME_SLOTS.includes(s as MedicationTimeSlot),
            )
          : ['morning'];

        const resolvedSlots: MedicationTimeSlot[] =
          rawSlots.length > 0 ? rawSlots : (['morning'] as MedicationTimeSlot[]);
        const rawInstructions = String(data.instructions || '');
        const parsedSlotDoses = parseSlotDosesFromInstructions(rawInstructions, resolvedSlots);
        const parsedSlotTimes = parseSlotTimesFromInstructions(rawInstructions, resolvedSlots);
        const cleanInstructions =
          parsedSlotDoses || parsedSlotTimes
            ? stripSlotDosesLine(rawInstructions)
            : rawInstructions;

        return {
          id: d.id,
          patientId,
          name: String(data.name || ''),
          type: resolvedType,
          usageMode,
          doseAmount: Number(data.doseAmount) > 0 ? Number(data.doseAmount) : 1,
          ...(parsedSlotDoses ? { slotDoses: parsedSlotDoses } : {}),
          ...(parsedSlotTimes ? { slotTimes: parsedSlotTimes } : {}),
          doseUnit: String(data.doseUnit || 'เม็ด'),
          timesOfDay: resolvedSlots,
          mealTiming: MEAL_TIMINGS.includes(mealVal) ? mealVal : 'after_meal',
          frequencyDays: Math.max(1, Math.round(Number(data.frequencyDays) || 1)),
          totalQuantity: Number(data.totalQuantity) >= 0 ? Number(data.totalQuantity) : 0,
          startDate: String(data.startDate || ''),
          expiryDate: String(data.expiryDate || ''),
          linkedAppointmentId: String(data.linkedAppointmentId || ''),
          instructions: cleanInstructions,
          summaryWhat: String(data.summaryWhat || ''),
          summaryPurpose: String(data.summaryPurpose || ''),
          summaryEffects: String(data.summaryEffects || ''),
          summaryPrecautions: String(data.summaryPrecautions || ''),
          summaryLang: String(data.summaryLang || ''),
          isActive: data.isActive !== false,
          createdBy: String(data.createdBy || ''),
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
        };
      });
      onData(list);
    },
    (err) => {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('Missing or insufficient permissions')) {
        onData([]);
        return;
      }
      if (onError) {
        try {
          handleFirestoreError(err, OperationType.LIST, path);
        } catch (wrapped) {
          onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    },
  );
}

export function subscribePatientMedicationLogs(
  patientId: string,
  onData: (logsByDate: Record<string, MedicationLog>) => void,
): () => void {
  const q = query(collection(db, 'patients', patientId, 'medicationLogs'), limit(120));

  return onSnapshot(
    q,
    (snapshot) => {
      const map: Record<string, MedicationLog> = {};
      for (const d of snapshot.docs) {
        const data = d.data();
        const date = String(data.date || d.id);
        const takenKeys = Array.isArray(data.takenKeys)
          ? data.takenKeys.filter((k): k is string => typeof k === 'string')
          : [];
        map[date] = {
          date,
          takenKeys,
          updatedBy: String(data.updatedBy || ''),
        };
      }
      onData(map);
    },
    () => {
      onData({});
    },
  );
}

export async function createMedication(
  uid: string,
  values: MedicationFormValues,
): Promise<string> {
  const { valid, error, sanitized } = sanitizeMedicationInput(values);
  if (!valid) {
    throw new Error(error || 'Invalid medication fields');
  }

  const { patientId, slotDoses, slotTimes, ...restFields } = sanitized;
  const encodedInstructions = encodeSlotDosesIntoInstructions(
    restFields.instructions,
    restFields.timesOfDay,
    restFields.doseUnit,
    slotDoses,
    slotTimes,
  );
  const fields = {
    ...restFields,
    instructions: encodedInstructions,
  };
  const medId = createMedicationId();
  const path = `patients/${patientId}/medications/${medId}`;

  try {
    await setDoc(doc(db, 'patients', patientId, 'medications', medId), {
      ...fields,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return medId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateMedication(
  medicationId: string,
  values: MedicationFormValues,
): Promise<void> {
  const { valid, error, sanitized } = sanitizeMedicationInput(values);
  if (!valid) {
    throw new Error(error || 'Invalid medication fields');
  }

  const { patientId, slotDoses, slotTimes, ...restFields } = sanitized;
  const encodedInstructions = encodeSlotDosesIntoInstructions(
    restFields.instructions,
    restFields.timesOfDay,
    restFields.doseUnit,
    slotDoses,
    slotTimes,
  );
  const fields = {
    ...restFields,
    instructions: encodedInstructions,
  };
  const path = `patients/${patientId}/medications/${medicationId}`;

  try {
    await updateDoc(doc(db, 'patients', patientId, 'medications', medicationId), {
      ...fields,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateMedicationSummary(
  patientId: string,
  medicationId: string,
  summary: {
    what: string;
    purpose: string;
    effects: string;
    precautions: string;
    lang: string;
  },
): Promise<void> {
  const path = `patients/${patientId}/medications/${medicationId}`;
  try {
    await updateDoc(doc(db, 'patients', patientId, 'medications', medicationId), {
      summaryWhat: summary.what.trim().slice(0, MED_LIMITS.SUMMARY_SHORT_MAX),
      summaryPurpose: summary.purpose.trim().slice(0, MED_LIMITS.SUMMARY_SHORT_MAX),
      summaryEffects: summary.effects.trim().slice(0, MED_LIMITS.SUMMARY_LONG_MAX),
      summaryPrecautions: summary.precautions.trim().slice(0, MED_LIMITS.SUMMARY_LONG_MAX),
      summaryLang: summary.lang.trim().slice(0, MED_LIMITS.SUMMARY_LANG_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function setMedicationActiveStatus(
  patientId: string,
  medicationId: string,
  isActive: boolean,
): Promise<void> {
  const path = `patients/${patientId}/medications/${medicationId}`;
  try {
    await updateDoc(doc(db, 'patients', patientId, 'medications', medicationId), {
      isActive,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteMedication(patientId: string, medicationId: string): Promise<void> {
  const path = `patients/${patientId}/medications/${medicationId}`;
  try {
    await deleteDoc(doc(db, 'patients', patientId, 'medications', medicationId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function toggleMedicationDoseTaken(
  uid: string,
  patientId: string,
  dateISO: string,
  doseKey: string,
  currentTakenKeys: string[],
): Promise<string[]> {
  if (!MED_LIMITS.DATE_PATTERN.test(dateISO)) {
    throw new Error('Invalid log date');
  }
  const cleanKey = doseKey.trim().slice(0, 160);
  if (!cleanKey) return currentTakenKeys;

  const exists = currentTakenKeys.includes(cleanKey);
  const nextKeys = exists
    ? currentTakenKeys.filter((k) => k !== cleanKey)
    : Array.from(new Set([...currentTakenKeys, cleanKey])).slice(0, 100);

  const ref = doc(db, 'patients', patientId, 'medicationLogs', dateISO);
  const path = `patients/${patientId}/medicationLogs/${dateISO}`;

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        takenKeys: nextKeys,
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        date: dateISO,
        takenKeys: nextKeys,
        updatedBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return nextKeys;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function buildMedicationSyncId(patientId: string, medicationId: string): string {
  return `${patientId}__${medicationId}`;
}

export function subscribeUserMedicationCalendarSyncs(
  uid: string,
  onData: (syncMap: Record<string, MedicationCalendarSync>) => void,
): () => void {
  const q = query(collection(db, 'users', uid, 'medicationCalendarSync'), limit(200));

  return onSnapshot(
    q,
    (snapshot) => {
      const map: Record<string, MedicationCalendarSync> = {};
      for (const d of snapshot.docs) {
        const data = d.data();
        const patientId = String(data.patientId || '');
        const medicationId = String(data.medicationId || '');
        if (!patientId || !medicationId) continue;
        const eventIds = Array.isArray(data.googleCalendarEventIds)
          ? data.googleCalendarEventIds
              .map((id) => String(id || '').trim())
              .filter(Boolean)
              .slice(0, 8)
          : [];
        const syncId = d.id;
        map[syncId] = {
          syncId,
          patientId,
          medicationId,
          medicationName: String(data.medicationName || ''),
          googleCalendarEventIds: eventIds,
          untilDate: String(data.untilDate || ''),
          updatedAt: data.updatedAt,
        };
      }
      onData(map);
    },
    () => {
      onData({});
    },
  );
}

export async function saveMedicationCalendarSync(
  uid: string,
  input: {
    patientId: string;
    medicationId: string;
    medicationName: string;
    googleCalendarEventIds: string[];
    untilDate: string;
  },
): Promise<void> {
  const syncId = buildMedicationSyncId(input.patientId, input.medicationId);
  const path = `users/${uid}/medicationCalendarSync/${syncId}`;
  const ref = doc(db, 'users', uid, 'medicationCalendarSync', syncId);

  const cleanEventIds = Array.from(
    new Set(
      input.googleCalendarEventIds
        .map((id) => String(id || '').trim().slice(0, 200))
        .filter(Boolean),
    ),
  ).slice(0, 8);

  const cleanName = input.medicationName.trim().slice(0, 150);
  const cleanUntil = MED_LIMITS.DATE_PATTERN.test(input.untilDate.trim())
    ? input.untilDate.trim()
    : '';

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        medicationName: cleanName,
        googleCalendarEventIds: cleanEventIds,
        untilDate: cleanUntil,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        patientId: input.patientId,
        medicationId: input.medicationId,
        medicationName: cleanName,
        googleCalendarEventIds: cleanEventIds,
        untilDate: cleanUntil,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteMedicationCalendarSync(
  uid: string,
  patientId: string,
  medicationId: string,
): Promise<void> {
  const syncId = buildMedicationSyncId(patientId, medicationId);
  const path = `users/${uid}/medicationCalendarSync/${syncId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'medicationCalendarSync', syncId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
