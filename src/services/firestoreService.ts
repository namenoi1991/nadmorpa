import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  Appointment,
  AppointmentFormValues,
  AppointmentStatus,
  Caregiver,
  CompanionId,
  PatientHospitalRecord,
  PatientMember,
  PatientProfile,
  UserPatientSetting,
} from '../types/appointment';
import {
  buildHospitalDocId,
  CompressedSlipImage,
  generateShareCode,
  LIMITS,
  sanitizeAltNames,
  sanitizeAppointmentInput,
} from '../utils/validation';

function sanitizeDisplayName(name: string | null | undefined): string {
  const cleaned = (name ?? 'สมาชิกครอบครัว').trim();
  return (cleaned.length > 0 ? cleaned : 'สมาชิกครอบครัว').slice(0, LIMITS.DISPLAY_NAME_MAX);
}

function createId(prefix: 'pat' | 'appt' | 'cg'): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}_${Date.now()}_${hex}`;
}

/**
 * Ensures the signed-in user has a private /users/{uid} record.
 */
export async function ensureUserProfile(user: User): Promise<void> {
  const uid = user.uid;
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, userPath);
  }

  if (!snap.exists()) {
    try {
      await setDoc(userRef, {
        uid,
        displayName: sanitizeDisplayName(user.displayName),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, userPath);
    }
  }
}

/**
 * Subscribes to the current user's personal list of patient links & per-user nicknames.
 */
export function subscribeUserPatientSettings(
  uid: string,
  onData: (settings: UserPatientSetting[]) => void,
  onError: (error: Error) => void,
): () => void {
  const path = `users/${uid}/patientSettings`;
  const q = query(collection(db, 'users', uid, 'patientSettings'), limit(50));

  return onSnapshot(
    q,
    (snapshot) => {
      const list: UserPatientSetting[] = snapshot.docs
        // Wait until newly created/joined patientSettings receive server confirmation (joinedAt timestamp)
        // so downstream listeners on /patients/{id} and /appointments never attach before batch.commit() finishes on the server.
        .filter((d) => !(d.metadata.hasPendingWrites && !d.data().joinedAt))
        .map((d) => {
          const data = d.data();
          return {
            patientId: String(data.patientId || d.id),
            nickname: String(data.nickname || ''),
            isOwner: Boolean(data.isOwner),
          };
        });
      onData(list);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

/**
 * Subscribes to a single patient profile document.
 * If the owner permanently deleted it, onMissing() fires so the client cleans up its personal link.
 */
export function subscribePatientProfile(
  patientId: string,
  onData: (profile: PatientProfile) => void,
  onMissing: (patientId: string) => void,
): () => void {
  const ref = doc(db, 'patients', patientId);
  let active = true;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;

  const unsubscribe = onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        // Only treat as deleted when confirmed by the server (not an unpopulated local cache read)
        if (!snap.metadata.fromCache) {
          onMissing(patientId);
        }
        return;
      }
      const data = snap.data();
      const rawAltNames = Array.isArray(data.altNames)
        ? data.altNames.filter((item): item is string => typeof item === 'string')
        : [];
      const fullName = String(data.fullName || '');
      onData({
        id: snap.id,
        fullName,
        altNames: sanitizeAltNames(rawAltNames, fullName),
        notes: String(data.notes || ''),
        ownerUid: String(data.ownerUid || ''),
        shareCode: String(data.shareCode || ''),
      });
    },
    () => {
      // Avoid deleting a brand-new patient link on a transient batch propagation race:
      // verify once with the server before declaring the profile missing.
      retryTimer = setTimeout(() => {
        if (!active) return;
        getDocFromServer(ref)
          .then((serverSnap) => {
            if (!active) return;
            if (!serverSnap.exists()) {
              onMissing(patientId);
              return;
            }
            const data = serverSnap.data();
            const rawAltNames = Array.isArray(data.altNames)
              ? data.altNames.filter((item): item is string => typeof item === 'string')
              : [];
            const fullName = String(data.fullName || '');
            onData({
              id: serverSnap.id,
              fullName,
              altNames: sanitizeAltNames(rawAltNames, fullName),
              notes: String(data.notes || ''),
              ownerUid: String(data.ownerUid || ''),
              shareCode: String(data.shareCode || ''),
            });
          })
          .catch(() => {
            if (active) {
              onMissing(patientId);
            }
          });
      }, 1200);
    },
  );

  return () => {
    active = false;
    if (retryTimer) clearTimeout(retryTimer);
    unsubscribe();
  };
}

/**
 * Subscribes to appointments for a specific patient profile.
 */
export function subscribePatientAppointments(
  patientId: string,
  onData: (appointments: Appointment[]) => void,
  onError: (error: Error) => void,
): () => void {
  const path = `patients/${patientId}/appointments`;
  const q = query(collection(db, 'patients', patientId, 'appointments'), limit(300));

  return onSnapshot(
    q,
    (snapshot) => {
      const list: Appointment[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          patientId,
          date: String(data.date || ''),
          time: String(data.time || '09:00'),
          hospital: String(data.hospital || ''),
          department: String(data.department || ''),
          patientHN: String(data.patientHN || ''),
          clinicLocation: String(data.clinicLocation || ''),
          departmentPhone: String(data.departmentPhone || ''),
          doctorName: String(data.doctorName || ''),
          instructions: String(data.instructions || ''),
          notes: String(data.notes || ''),
          companions: Array.isArray(data.companions)
            ? (data.companions
                .map((c) => String(c || '').trim())
                .filter((c) => c.length >= 1 && c.length <= 64 && LIMITS.ID_PATTERN.test(c))
                .slice(0, LIMITS.COMPANIONS_MAX) as CompanionId[])
            : [],
          status:
            data.status === 'completed' || data.status === 'postponed' ? data.status : 'pending',
          hasSlipImage: Boolean(data.hasSlipImage),
          createdBy: String(data.createdBy || ''),
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
        };
      });
      onData(list);
    },
    (err) => {
      // Ignore permission errors during deletion race; caller handles cleanup
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('Missing or insufficient permissions')) {
        onData([]);
        return;
      }
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

/**
 * Subscribes to a patient's multi-hospital & HN history subcollection (/patients/{patientId}/hospitals).
 */
export function subscribePatientHospitals(
  patientId: string,
  onData: (records: PatientHospitalRecord[]) => void,
): () => void {
  const q = query(collection(db, 'patients', patientId, 'hospitals'), limit(100));

  return onSnapshot(
    q,
    (snapshot) => {
      const list: PatientHospitalRecord[] = snapshot.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            hospital: String(data.hospital || '').trim(),
            hn: String(data.hn || '').trim(),
            updatedBy: String(data.updatedBy || ''),
          };
        })
        .filter((r) => r.hospital.length > 0)
        .sort((a, b) => a.hospital.localeCompare(b.hospital, 'th'));
      onData(list);
    },
    () => {
      // Non-fatal during deletion race or offline state
      onData([]);
    },
  );
}

/**
 * Subscribes to a patient's custom caregivers ("ผู้ดูแล", max 5 per patient).
 */
export function subscribePatientCaregivers(
  patientId: string,
  onData: (caregivers: Caregiver[]) => void,
): () => void {
  const q = query(collection(db, 'patients', patientId, 'caregivers'), limit(10));

  return onSnapshot(
    q,
    (snapshot) => {
      const list: Caregiver[] = snapshot.docs
        .map((d) => {
          const data = d.data();
          const rawColor = Number(data.colorIndex);
          return {
            id: d.id,
            name: String(data.name || '').trim(),
            phone: String(data.phone || '').trim(),
            lineContact: String(data.lineContact || '').trim(),
            colorIndex: Number.isFinite(rawColor) ? Math.max(0, Math.min(4, Math.round(rawColor))) : 0,
            updatedBy: String(data.updatedBy || ''),
          };
        })
        .filter((c) => c.name.length > 0)
        .sort((a, b) => a.colorIndex - b.colorIndex || a.name.localeCompare(b.name, 'th'));
      onData(list);
    },
    () => {
      onData([]);
    },
  );
}

export async function createPatientCaregiver(
  uid: string,
  patientId: string,
  input: { name: string; phone: string; lineContact: string; colorIndex?: number },
  existingCaregivers: Caregiver[],
): Promise<Caregiver> {
  if (existingCaregivers.length >= LIMITS.CAREGIVERS_MAX) {
    throw new Error('เพิ่มผู้ดูแลได้สูงสุด 5 คนต่อผู้ป่วย');
  }
  const name = input.name.trim().slice(0, LIMITS.CAREGIVER_NAME_MAX);
  const phone = input.phone.trim().slice(0, LIMITS.CAREGIVER_PHONE_MAX);
  const lineContact = input.lineContact.trim().slice(0, LIMITS.CAREGIVER_LINE_MAX);
  if (!name) {
    throw new Error('กรุณาระบุชื่อเล่นผู้ดูแล');
  }

  // Pick the first unused color slot (0..4) for visual distinction
  const usedColors = new Set(existingCaregivers.map((c) => c.colorIndex));
  let colorIndex =
    typeof input.colorIndex === 'number' && input.colorIndex >= 0 && input.colorIndex <= 4
      ? Math.round(input.colorIndex)
      : 0;
  if (typeof input.colorIndex !== 'number') {
    for (let i = 0; i < 5; i++) {
      if (!usedColors.has(i)) {
        colorIndex = i;
        break;
      }
    }
  }

  const caregiverId = createId('cg');
  const path = `patients/${patientId}/caregivers/${caregiverId}`;
  try {
    await setDoc(doc(db, 'patients', patientId, 'caregivers', caregiverId), {
      name,
      phone,
      lineContact,
      colorIndex,
      updatedBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id: caregiverId, name, phone, lineContact, colorIndex, updatedBy: uid };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updatePatientCaregiver(
  uid: string,
  patientId: string,
  caregiverId: string,
  input: { name: string; phone: string; lineContact: string; colorIndex: number },
): Promise<void> {
  const name = input.name.trim().slice(0, LIMITS.CAREGIVER_NAME_MAX);
  const phone = input.phone.trim().slice(0, LIMITS.CAREGIVER_PHONE_MAX);
  const lineContact = input.lineContact.trim().slice(0, LIMITS.CAREGIVER_LINE_MAX);
  const colorIndex = Math.max(0, Math.min(4, Math.round(Number(input.colorIndex) || 0)));
  if (!name) {
    throw new Error('กรุณาระบุชื่อเล่นผู้ดูแล');
  }
  const path = `patients/${patientId}/caregivers/${caregiverId}`;
  try {
    await updateDoc(doc(db, 'patients', patientId, 'caregivers', caregiverId), {
      name,
      phone,
      lineContact,
      colorIndex,
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deletePatientCaregiver(
  patientId: string,
  caregiverId: string,
): Promise<void> {
  const path = `patients/${patientId}/caregivers/${caregiverId}`;
  try {
    await deleteDoc(doc(db, 'patients', patientId, 'caregivers', caregiverId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

/**
 * Automatically records or updates a hospital/clinic and its HN in the patient's profile history.
 * When allowEmptyHnOverwrite is false (default for appointment saves), an empty HN will not erase an already-saved HN.
 */
export async function upsertPatientHospitalRecord(
  uid: string,
  patientId: string,
  rawHospital: string,
  rawHn: string,
  options?: { allowEmptyHnOverwrite?: boolean; existingDocId?: string },
): Promise<PatientHospitalRecord | null> {
  const hospital = rawHospital.trim().slice(0, LIMITS.HOSPITAL_MAX);
  const hn = rawHn.trim().slice(0, LIMITS.PATIENT_HN_MAX);
  if (!hospital) return null;

  const hospitalId =
    options?.existingDocId && LIMITS.ID_PATTERN.test(options.existingDocId)
      ? options.existingDocId
      : buildHospitalDocId(hospital);

  const ref = doc(db, 'patients', patientId, 'hospitals', hospitalId);
  const path = `patients/${patientId}/hospitals/${hospitalId}`;

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      const prevData = existing.data();
      const prevHospital = String(prevData.hospital || '').trim();
      const prevHn = String(prevData.hn || '').trim();
      const nextHn = hn || (options?.allowEmptyHnOverwrite ? '' : prevHn);

      // Skip no-op write to save Firestore write quota
      if (prevHospital === hospital && prevHn === nextHn) {
        return { id: hospitalId, hospital: prevHospital, hn: prevHn, updatedBy: uid };
      }

      await updateDoc(ref, {
        hospital,
        hn: nextHn,
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      });
      return { id: hospitalId, hospital, hn: nextHn, updatedBy: uid };
    }

    await setDoc(ref, {
      hospital,
      hn,
      updatedBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id: hospitalId, hospital, hn, updatedBy: uid };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deletePatientHospitalRecord(
  patientId: string,
  hospitalId: string,
): Promise<void> {
  const path = `patients/${patientId}/hospitals/${hospitalId}`;
  try {
    await deleteDoc(doc(db, 'patients', patientId, 'hospitals', hospitalId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

/**
 * Creates a new patient profile owned by the signed-in user along with share code & personal nickname.
 */
export async function createPatientProfile(
  user: User,
  input: { fullName: string; nickname: string; notes: string; altNames?: string[] },
): Promise<PatientProfile> {
  const fullName = input.fullName.trim().slice(0, LIMITS.PATIENT_FULL_NAME_MAX);
  const nickname = input.nickname.trim().slice(0, LIMITS.NICKNAME_MAX);
  const notes = input.notes.trim().slice(0, LIMITS.PATIENT_NOTES_MAX);
  const altNames = sanitizeAltNames(input.altNames ?? [], fullName);

  if (!fullName) {
    throw new Error('กรุณาระบุชื่อ-สกุลจริงของผู้ป่วย');
  }

  const uid = user.uid;
  const displayName = sanitizeDisplayName(user.displayName);
  const patientId = createId('pat');
  const shareCode = generateShareCode(8);

  const batch = writeBatch(db);

  batch.set(doc(db, 'patients', patientId), {
    fullName,
    altNames,
    notes,
    ownerUid: uid,
    shareCode,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'patients', patientId, 'members', uid), {
    uid,
    displayName,
    role: 'owner',
    joinedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'patientInvites', shareCode), {
    patientId,
    fullName,
    ownerUid: uid,
    createdAt: serverTimestamp(),
  });

  batch.set(doc(db, 'users', uid, 'patientSettings', patientId), {
    patientId,
    nickname,
    isOwner: true,
    joinedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `patients/${patientId}`);
  }

  return {
    id: patientId,
    fullName,
    altNames,
    notes,
    ownerUid: uid,
    shareCode,
  };
}

/**
 * Joins an existing patient profile via share code and saves the current user's personal nickname.
 */
export async function joinPatientByShareCode(
  user: User,
  rawCode: string,
  rawNickname: string,
): Promise<{ patientId: string; fullName: string }> {
  const code = rawCode.trim().toUpperCase();
  const nickname = rawNickname.trim().slice(0, LIMITS.NICKNAME_MAX);

  if (!LIMITS.SHARE_CODE_PATTERN.test(code)) {
    throw new Error('รหัสแชร์ต้องเป็นตัวอักษรภาษาอังกฤษพิมพ์ใหญ่หรือตัวเลข 6–12 ตัว');
  }

  const invitePath = `patientInvites/${code}`;
  let inviteSnap;
  try {
    inviteSnap = await getDoc(doc(db, 'patientInvites', code));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, invitePath);
  }

  if (!inviteSnap.exists()) {
    throw new Error('ไม่พบรหัสแชร์นี้ หรือเจ้าของโปรไฟล์อาจลบโปรไฟล์ผู้ป่วยไปแล้ว');
  }

  const inviteData = inviteSnap.data();
  const patientId = String(inviteData.patientId || '');
  const fullName = String(inviteData.fullName || 'ผู้ป่วย');
  const ownerUid = String(inviteData.ownerUid || '');
  const uid = user.uid;
  const displayName = sanitizeDisplayName(user.displayName);

  const memberRef = doc(db, 'patients', patientId, 'members', uid);
  const settingRef = doc(db, 'users', uid, 'patientSettings', patientId);

  let existingMemberSnap = null;
  try {
    existingMemberSnap = await getDoc(memberRef);
  } catch {
    existingMemberSnap = null;
  }

  let existingSettingSnap = null;
  try {
    existingSettingSnap = await getDoc(settingRef);
  } catch {
    existingSettingSnap = null;
  }

  const batch = writeBatch(db);

  if (!existingMemberSnap || !existingMemberSnap.exists()) {
    batch.set(memberRef, {
      uid,
      displayName,
      role: 'member',
      shareCode: code,
      joinedAt: serverTimestamp(),
    });
  }

  if (existingSettingSnap && existingSettingSnap.exists()) {
    if (nickname) {
      batch.update(settingRef, {
        nickname,
        updatedAt: serverTimestamp(),
      });
    }
  } else {
    batch.set(settingRef, {
      patientId,
      nickname,
      isOwner: ownerUid === uid,
      joinedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `patients/${patientId}/members/${uid}`);
  }

  return { patientId, fullName };
}

/**
 * Updates ONLY the current user's private nickname for a patient (users/{uid}/patientSettings/{patientId}).
 */
export async function updateMyPatientNickname(
  uid: string,
  patientId: string,
  rawNickname: string,
): Promise<void> {
  const nickname = rawNickname.trim().slice(0, LIMITS.NICKNAME_MAX);
  const path = `users/${uid}/patientSettings/${patientId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'patientSettings', patientId), {
      nickname,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

/**
 * Updates central patient profile info (ownerUid only — enforced by Firestore Rules).
 */
export async function updatePatientProfile(
  patientId: string,
  input: { fullName: string; notes: string },
): Promise<void> {
  const fullName = input.fullName.trim().slice(0, LIMITS.PATIENT_FULL_NAME_MAX);
  const notes = input.notes.trim().slice(0, LIMITS.PATIENT_NOTES_MAX);
  if (!fullName) {
    throw new Error('กรุณาระบุชื่อ-สกุลจริงของผู้ป่วย');
  }
  const path = `patients/${patientId}`;
  try {
    await updateDoc(doc(db, 'patients', patientId), {
      fullName,
      notes,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

/**
 * Updates alternative language names / aliases on a patient profile (allowed for both owner & shared members).
 */
export async function updatePatientAltNames(
  patientId: string,
  rawAltNames: string[],
  primaryFullName?: string,
): Promise<string[]> {
  const altNames = sanitizeAltNames(rawAltNames, primaryFullName);
  const path = `patients/${patientId}`;
  try {
    await updateDoc(doc(db, 'patients', patientId), {
      altNames,
      updatedAt: serverTimestamp(),
    });
    return altNames;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

/**
 * "นำออกจากหน้าจอของฉัน" — For share-code joined members only.
 * Removes the patient from the current user's account without deleting central data or share code.
 */
export async function removePatientFromMyScreen(
  uid: string,
  patientId: string,
): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'users', uid, 'patientSettings', patientId));
  batch.delete(doc(db, 'patients', patientId, 'members', uid));

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}/patientSettings/${patientId}`);
  }
}

/**
 * Cleans up a stale users/{uid}/patientSettings/{patientId} after the owner permanently deleted the patient.
 */
export async function cleanupStalePatientSetting(uid: string, patientId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', uid, 'patientSettings', patientId));
  } catch {
    // Best-effort cleanup
  }
}

/**
 * "ลบโปรไฟล์ผู้ป่วยถาวร" — Owner only (enforced by both UI and Firestore Rules).
 * Permanently deletes all appointments, slip images, member links, share code, and the patient profile.
 */
export async function permanentlyDeletePatientProfile(
  uid: string,
  patient: PatientProfile,
): Promise<void> {
  if (patient.ownerUid !== uid) {
    throw new Error('เฉพาะเจ้าของโปรไฟล์เท่านั้นที่สามารถลบโปรไฟล์ผู้ป่วยถาวรได้');
  }

  const patientId = patient.id;

  // 1. Delete all appointments & their slip images in chunks
  const apptSnap = await getDocs(collection(db, 'patients', patientId, 'appointments'));
  const deleteRefs: ReturnType<typeof doc>[] = [];

  for (const apptDoc of apptSnap.docs) {
    const data = apptDoc.data();
    if (data.hasSlipImage) {
      deleteRefs.push(doc(db, 'patients', patientId, 'appointments', apptDoc.id, 'slips', 'primary'));
    }
    deleteRefs.push(apptDoc.ref);
    invalidateSlipCache(patientId, apptDoc.id);
  }

  // 2. Delete patient hospital/HN history records
  try {
    const hospitalsSnap = await getDocs(collection(db, 'patients', patientId, 'hospitals'));
    for (const hDoc of hospitalsSnap.docs) {
      deleteRefs.push(hDoc.ref);
    }
  } catch {
    // Continue deletion if subcollection is empty/unavailable
  }

  // 2b. Delete patient medications and daily intake logs
  try {
    const medsSnap = await getDocs(collection(db, 'patients', patientId, 'medications'));
    for (const medDoc of medsSnap.docs) {
      deleteRefs.push(medDoc.ref);
    }
  } catch {
    // Continue deletion if subcollection is empty/unavailable
  }

  try {
    const logsSnap = await getDocs(collection(db, 'patients', patientId, 'medicationLogs'));
    for (const logDoc of logsSnap.docs) {
      deleteRefs.push(logDoc.ref);
    }
  } catch {
    // Continue deletion if subcollection is empty/unavailable
  }

  // 2c. Delete patient caregivers
  try {
    const cgSnap = await getDocs(collection(db, 'patients', patientId, 'caregivers'));
    for (const cgDoc of cgSnap.docs) {
      deleteRefs.push(cgDoc.ref);
    }
  } catch {
    // Continue deletion if subcollection is empty/unavailable
  }

  // 3. Delete other members (keep owner member doc until final batch so rules stay satisfied)
  const membersSnap = await getDocs(collection(db, 'patients', patientId, 'members'));
  for (const mDoc of membersSnap.docs) {
    if (mDoc.id !== uid) {
      deleteRefs.push(mDoc.ref);
    }
  }

  // Commit intermediate batches of up to 400 deletes
  for (let i = 0; i < deleteRefs.length; i += 400) {
    const chunk = deleteRefs.slice(i, i + 400);
    const chunkBatch = writeBatch(db);
    for (const ref of chunk) {
      chunkBatch.delete(ref);
    }
    try {
      await chunkBatch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `patients/${patientId}/appointments`);
    }
  }

  // 3. Final atomic batch: delete share invite, owner member doc, patient profile, and owner's setting
  const finalBatch = writeBatch(db);
  if (patient.shareCode && LIMITS.SHARE_CODE_PATTERN.test(patient.shareCode)) {
    finalBatch.delete(doc(db, 'patientInvites', patient.shareCode));
  }
  finalBatch.delete(doc(db, 'patients', patientId, 'members', uid));
  finalBatch.delete(doc(db, 'patients', patientId));
  finalBatch.delete(doc(db, 'users', uid, 'patientSettings', patientId));

  try {
    await finalBatch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `patients/${patientId}`);
  }
}

export async function listPatientMembers(patientId: string): Promise<PatientMember[]> {
  const path = `patients/${patientId}/members`;
  try {
    const q = query(collection(db, 'patients', patientId, 'members'), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: String(data.uid || d.id),
        displayName: String(data.displayName || 'สมาชิกครอบครัว'),
        role: data.role === 'owner' ? 'owner' : 'member',
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createAppointment(
  uid: string,
  values: AppointmentFormValues,
  slipImage: CompressedSlipImage | null,
): Promise<string> {
  const { valid, error, sanitized } = sanitizeAppointmentInput(values);
  if (!valid) {
    throw new Error(error || 'ข้อมูลไม่ครบถ้วน');
  }

  const { patientId, ...appointmentFields } = sanitized;
  const apptId = createId('appt');
  const apptPath = `patients/${patientId}/appointments/${apptId}`;
  const apptRef = doc(db, 'patients', patientId, 'appointments', apptId);

  try {
    await setDoc(apptRef, {
      ...appointmentFields,
      hasSlipImage: Boolean(slipImage),
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, apptPath);
  }

  if (slipImage) {
    const slipRef = doc(db, 'patients', patientId, 'appointments', apptId, 'slips', 'primary');
    try {
      await setDoc(slipRef, {
        dataUrl: slipImage.dataUrl,
        mimeType: slipImage.mimeType,
        sizeBytes: slipImage.sizeBytes,
        uploadedBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      console.error('Failed to save appointment slip image; keeping appointment record:', err);
      // Best-effort flag sync so the appointment remains saved and does not attempt to load a missing slip
      try {
        await updateDoc(apptRef, {
          hasSlipImage: false,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Ignore secondary cleanup error
      }
    }
  }

  // Automatically sync this appointment's hospital & HN into the patient's hospital history
  try {
    await upsertPatientHospitalRecord(
      uid,
      patientId,
      appointmentFields.hospital,
      appointmentFields.patientHN,
    );
  } catch (err) {
    console.warn('Could not sync patient hospital record after creating appointment:', err);
  }

  return apptId;
}

export async function updateAppointment(
  uid: string,
  appointmentId: string,
  values: AppointmentFormValues,
  existingHasSlip: boolean,
  slipAction: 'keep' | 'replace' | 'remove',
  newSlipImage: CompressedSlipImage | null,
): Promise<void> {
  const { valid, error, sanitized } = sanitizeAppointmentInput(values);
  if (!valid) {
    throw new Error(error || 'ข้อมูลไม่ครบถ้วน');
  }

  const { patientId, ...appointmentFields } = sanitized;
  const apptPath = `patients/${patientId}/appointments/${appointmentId}`;
  const apptRef = doc(db, 'patients', patientId, 'appointments', appointmentId);
  const slipRef = doc(db, 'patients', patientId, 'appointments', appointmentId, 'slips', 'primary');

  const nextHasSlip =
    slipAction === 'replace'
      ? Boolean(newSlipImage)
      : slipAction === 'remove'
        ? false
        : existingHasSlip;

  try {
    await updateDoc(apptRef, {
      ...appointmentFields,
      hasSlipImage: nextHasSlip,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, apptPath);
  }

  // Keep the patient's hospital/HN history synced when hospital or HN is edited
  try {
    await upsertPatientHospitalRecord(
      uid,
      patientId,
      appointmentFields.hospital,
      appointmentFields.patientHN,
    );
  } catch (err) {
    console.warn('Could not sync patient hospital record after updating appointment:', err);
  }

  if (slipAction === 'replace' && newSlipImage) {
    const slipPath = `${apptPath}/slips/primary`;
    try {
      const existingSlip = await getDoc(slipRef);
      if (existingSlip.exists()) {
        await updateDoc(slipRef, {
          dataUrl: newSlipImage.dataUrl,
          mimeType: newSlipImage.mimeType,
          sizeBytes: newSlipImage.sizeBytes,
          uploadedBy: uid,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(slipRef, {
          dataUrl: newSlipImage.dataUrl,
          mimeType: newSlipImage.mimeType,
          sizeBytes: newSlipImage.sizeBytes,
          uploadedBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, slipPath);
    }
  } else if (slipAction === 'remove' && existingHasSlip) {
    const slipPath = `${apptPath}/slips/primary`;
    try {
      await deleteDoc(slipRef);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, slipPath);
    }
  }
}

export async function updateAppointmentStatus(
  patientId: string,
  appointmentId: string,
  status: AppointmentStatus,
): Promise<void> {
  const apptPath = `patients/${patientId}/appointments/${appointmentId}`;
  try {
    await updateDoc(doc(db, 'patients', patientId, 'appointments', appointmentId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, apptPath);
  }
}

export async function deleteAppointment(appointment: Appointment): Promise<void> {
  const { patientId, id } = appointment;
  const apptPath = `patients/${patientId}/appointments/${id}`;
  const batch = writeBatch(db);
  if (appointment.hasSlipImage) {
    batch.delete(doc(db, 'patients', patientId, 'appointments', id, 'slips', 'primary'));
  }
  batch.delete(doc(db, 'patients', patientId, 'appointments', id));

  try {
    await batch.commit();
    invalidateSlipCache(patientId, id);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, apptPath);
  }
}

const slipImageCache = new Map<string, string>();

export async function fetchAppointmentSlipImage(
  patientId: string,
  appointmentId: string,
  bypassCache = false,
): Promise<string | null> {
  const cacheKey = `${patientId}/${appointmentId}`;
  if (!bypassCache && slipImageCache.has(cacheKey)) {
    return slipImageCache.get(cacheKey) ?? null;
  }

  const slipPath = `patients/${patientId}/appointments/${appointmentId}/slips/primary`;
  try {
    const snap = await getDoc(
      doc(db, 'patients', patientId, 'appointments', appointmentId, 'slips', 'primary'),
    );
    if (!snap.exists()) {
      slipImageCache.delete(cacheKey);
      return null;
    }
    const dataUrl = String(snap.data().dataUrl || '');
    if (dataUrl) {
      slipImageCache.set(cacheKey, dataUrl);
      return dataUrl;
    }
    return null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, slipPath);
  }
}

export function invalidateSlipCache(patientId: string, appointmentId: string): void {
  slipImageCache.delete(`${patientId}/${appointmentId}`);
}
