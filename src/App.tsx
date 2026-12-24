/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  CalendarCheck2,
  CalendarDays,
  CalendarRange,
  Home,
  KeyRound,
  Loader2,
  Pill,
  Plus,
  ScanText,
  Users,
} from 'lucide-react';
import {
  auth,
  clearCalendarAccessToken,
  getCalendarAccessToken,
  requestGoogleCalendarToken,
  signInAsGuest,
  signOutUser,
} from './firebase';
import {
  Appointment,
  AppointmentFormValues,
  AppointmentStatus,
  Caregiver,
  PatientHospitalRecord,
  PatientProfile,
  PatientView,
  resolveCaregiverById,
  TranslatedAppointmentFields,
  UserPatientSetting,
  ViewMode,
} from './types/appointment';
import {
  cleanupStalePatientSetting,
  createAppointment,
  createPatientProfile,
  deleteAppointment,
  ensureUserProfile,
  invalidateSlipCache,
  joinPatientByShareCode,
  subscribePatientAppointments,
  subscribePatientCaregivers,
  subscribePatientHospitals,
  subscribePatientProfile,
  subscribeUserPatientSettings,
  updateAppointment,
  updateAppointmentStatus,
  updatePatientAltNames,
} from './services/firestoreService';
import {
  buildLineSummaryText,
  getTodayISO,
  sortAppointmentsByDateTime,
} from './utils/dateUtils';
import { CompressedSlipImage, LIMITS, normalizeHospitalName } from './utils/validation';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginScreen } from './components/LoginScreen';
import { BrandWordmark } from './components/BrandWordmark';
import { ScanPickerModal } from './components/ScanPickerModal';
import { GuestBanner } from './components/GuestBanner';
import { InstallAppBanner } from './components/InstallAppBanner';
import { PatientBar } from './components/PatientBar';
import { CompanionFilter, UpcomingHero } from './components/UpcomingHero';
import { AppointmentListView } from './components/AppointmentListView';
import { MonthCalendarView } from './components/MonthCalendarView';
import { YearCalendarView } from './components/YearCalendarView';
import {
  AppointmentFormModal,
  NewAliasDraft,
  NewPatientDraft,
} from './components/AppointmentFormModal';
import { AppointmentDetailModal } from './components/AppointmentDetailModal';
import { CalendarSyncModal } from './components/CalendarSyncModal';
import {
  PatientManagerModal,
  PatientModalTab,
} from './components/PatientManagerModal';
import {
  DEFAULT_REMINDER_MINUTES,
  downloadIcsFile,
  downloadMedicationIcsFile,
} from './utils/calendarExport';
import { LanguageProvider, useLanguage } from './i18n/LanguageContext';
import { LanguageSwitcher } from './components/LanguageSwitcher';
import {
  Medication,
  MedicationCalendarSync,
  MedicationFormValues,
  MedicationLog,
} from './types/medication';
import {
  buildMedicationSyncId,
  createMedication,
  deleteMedication,
  deleteMedicationCalendarSync,
  saveMedicationCalendarSync,
  setMedicationActiveStatus,
  subscribePatientMedicationLogs,
  subscribePatientMedications,
  subscribeUserMedicationCalendarSyncs,
  toggleMedicationDoseTaken,
  updateMedication,
  updateMedicationSummary,
} from './services/medicationService';
import {
  CalendarAuthError,
  deleteMedicationEventsFromGoogleCalendar,
  syncMedicationToGoogleCalendar,
} from './services/googleCalendarService';
import { getMedT } from './i18n/medicationTranslations';
import { getCaregiverSyncT } from './i18n/caregiverSyncTranslations';
import { MedicationScheduleView } from './components/MedicationScheduleView';
import { MedicationFormModal } from './components/MedicationFormModal';
import { CaregiverContactModal } from './components/CaregiverContactModal';

function MedicalBookApp() {
  const { lang, languageMeta, t } = useLanguage();
  const mt = getMedT(lang);
  const ct = getCaregiverSyncT(lang);
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const [profileReady, setProfileReady] = useState(false);
  const [userSettings, setUserSettings] = useState<UserPatientSetting[]>([]);
  const [loadingSettings, setLoadingSettings] = useState(false);
  const [patientProfilesMap, setPatientProfilesMap] = useState<Record<string, PatientProfile>>({});
  const [appointmentsByPatient, setAppointmentsByPatient] = useState<Record<string, Appointment[]>>(
    {},
  );
  const [hospitalsByPatient, setHospitalsByPatient] = useState<
    Record<string, PatientHospitalRecord[]>
  >({});
  const [caregiversByPatient, setCaregiversByPatient] = useState<Record<string, Caregiver[]>>({});
  const [medicationsByPatient, setMedicationsByPatient] = useState<
    Record<string, Medication[]>
  >({});
  const [medicationLogsByPatient, setMedicationLogsByPatient] = useState<
    Record<string, Record<string, MedicationLog>>
  >({});
  const [medicationSyncMap, setMedicationSyncMap] = useState<
    Record<string, MedicationCalendarSync>
  >({});
  const [syncingMedId, setSyncingMedId] = useState<string | null>(null);
  const [cleaningOrphans, setCleaningOrphans] = useState(false);
  const [resolvedProfiles, setResolvedProfiles] = useState<Record<string, boolean>>({});
  const [initialLoadDone, setInitialLoadDone] = useState(false);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  // Selected patient & Dashboard state
  const [selectedPatientId, setSelectedPatientId] = useState<'all' | string>('all');
  const todayISO = getTodayISO();
  const [referenceDate, setReferenceDate] = useState<string>(todayISO);
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [companionFilter, setCompanionFilter] = useState<CompanionFilter>('all');

  const now = new Date();
  const [calendarYear, setCalendarYear] = useState<number>(now.getFullYear());
  const [calendarMonth, setCalendarMonth] = useState<number>(now.getMonth());
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string>(todayISO);

  // Modals & transient feedback
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const [formDefaultDate, setFormDefaultDate] = useState<string | undefined>(undefined);
  const [detailAppointmentRef, setDetailAppointmentRef] = useState<{
    patientId: string;
    id: string;
  } | null>(null);

  const [medFormModalOpen, setMedFormModalOpen] = useState(false);
  const [editingMedication, setEditingMedication] = useState<Medication | null>(null);
  const [medFormDefaultPatientId, setMedFormDefaultPatientId] = useState<string>('');
  const [medFormLinkedApptId, setMedFormLinkedApptId] = useState<string>('');
  const [medFormDefaultStartDate, setMedFormDefaultStartDate] = useState<string | undefined>(
    undefined,
  );

  const [patientModalOpen, setPatientModalOpen] = useState(false);
  const [patientModalTab, setPatientModalTab] = useState<PatientModalTab>('manage');
  const [patientModalFocusId, setPatientModalFocusId] = useState<string | null>(null);
  const [calendarModalOpen, setCalendarModalOpen] = useState(false);
  const [activeContactCaregiver, setActiveContactCaregiver] = useState<{
    caregiver: Caregiver;
    patientId?: string;
    patientName?: string;
  } | null>(null);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [scanPickerOpen, setScanPickerOpen] = useState(false);

  const handleGoHome = () => {
    setViewMode('list');
    setScanPickerOpen(false);
    setFormModalOpen(false);
    setMedFormModalOpen(false);
    setPatientModalOpen(false);
    setCalendarModalOpen(false);
    setDetailAppointmentRef(null);
    setActiveContactCaregiver(null);
    try {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      // ignore scroll errors
    }
  };

  // Guest LINE invite link (?join=XXXXXXXX)
  const [pendingJoinCode, setPendingJoinCode] = useState<string | null>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const fromUrl = (params.get('join') || '').trim().toUpperCase();
      if (fromUrl && LIMITS.SHARE_CODE_PATTERN.test(fromUrl)) {
        sessionStorage.setItem('nadmorpa_pending_join_code', fromUrl);
        return fromUrl;
      }
      const saved = (sessionStorage.getItem('nadmorpa_pending_join_code') || '').trim().toUpperCase();
      return saved && LIMITS.SHARE_CODE_PATTERN.test(saved) ? saved : null;
    } catch {
      return null;
    }
  });
  const [pendingAction, setPendingAction] = useState<'scan' | 'scan-med' | null>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const act = params.get('action');
      if (act === 'scan' || act === 'scan-med') {
        sessionStorage.setItem('nadmorpa_pending_action', act);
        return act;
      }
      const saved = sessionStorage.getItem('nadmorpa_pending_action');
      return saved === 'scan' || saved === 'scan-med' ? saved : null;
    } catch {
      return null;
    }
  });
  const [joiningFromLink, setJoiningFromLink] = useState(false);
  const [guestJoinError, setGuestJoinError] = useState<string | null>(null);

  if (fatalError) {
    throw fatalError;
  }

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 3200);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  // 1. Auth Readiness Gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setProfileReady(false);
        setUserSettings([]);
        setPatientProfilesMap({});
        setAppointmentsByPatient({});
        setHospitalsByPatient({});
        setCaregiversByPatient({});
        setMedicationsByPatient({});
        setMedicationLogsByPatient({});
        setMedicationSyncMap({});
        setResolvedProfiles({});
        setInitialLoadDone(false);
        setSelectedPatientId('all');
        setDetailAppointmentRef(null);
        setActiveContactCaregiver(null);
      }
    });
    return unsubscribe;
  }, []);

  // 1b. If opened via LINE invite link (?join=CODE) and not signed in yet, auto sign-in anonymously as Guest
  useEffect(() => {
    if (!authReady || user || !pendingJoinCode || joiningFromLink || guestJoinError) return;
    let active = true;
    setJoiningFromLink(true);
    signInAsGuest()
      .catch((err: unknown) => {
        if (!active) return;
        const code = (err as { code?: string })?.code ?? '';
        if (code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation') {
          setGuestJoinError(
            'กรุณาเปิดใช้งาน "Anonymous" ใน Firebase Console → Authentication → Sign-in method เพื่อให้กดลิงก์จาก LINE แล้วใช้งานได้โดยไม่ต้องล็อกอินครับ',
          );
        } else {
          setGuestJoinError('ไม่สามารถเข้าใช้งานผ่านลิงก์เชิญได้ กรุณาลองใหม่อีกครั้งหรือเข้าสู่ระบบด้วย Google');
        }
        setJoiningFromLink(false);
      });
    return () => {
      active = false;
    };
  }, [authReady, user, pendingJoinCode, joiningFromLink, guestJoinError]);

  // 1c. Once signed in (Guest or Google) with a pending ?join=CODE, automatically join that patient profile
  useEffect(() => {
    if (!authReady || !user || !profileReady || !pendingJoinCode) return;
    let active = true;
    setJoiningFromLink(true);
    joinPatientByShareCode(user, pendingJoinCode, '')
      .then((joined) => {
        if (!active) return;
        setSelectedPatientId(joined.patientId);
        setPendingJoinCode(null);
        setGuestJoinError(null);
        try {
          sessionStorage.removeItem('nadmorpa_pending_join_code');
          const url = new URL(window.location.href);
          let changed = false;
          if (url.searchParams.has('join')) {
            url.searchParams.delete('join');
            changed = true;
          }
          if (url.searchParams.has('action')) {
            url.searchParams.delete('action');
            changed = true;
          }
          if (changed) {
            window.history.replaceState({}, '', url.pathname + url.search + url.hash);
          }
        } catch {
          // ignore history errors
        }
        showToast(`เชื่อมต่อตารางนัดของ "${joined.fullName}" เรียบร้อยแล้ว`);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setPendingJoinCode(null);
        setPendingAction(null);
        try {
          sessionStorage.removeItem('nadmorpa_pending_join_code');
          sessionStorage.removeItem('nadmorpa_pending_action');
        } catch {
          // ignore
        }
        const msg = err instanceof Error ? err.message : 'ไม่พบรหัสเชิญนี้ หรือเจ้าของลบโปรไฟล์ไปแล้ว';
        showToast(msg);
      })
      .finally(() => {
        if (active) setJoiningFromLink(false);
      });
    return () => {
      active = false;
    };
  }, [authReady, user, profileReady, pendingJoinCode]);

  // 2. Ensure /users/{uid} exists before subscribing to personal patientSettings
  useEffect(() => {
    if (!authReady || !user) return;
    let active = true;
    setProfileReady(false);
    ensureUserProfile(user)
      .then(() => {
        if (active) setProfileReady(true);
      })
      .catch((err) => {
        if (!active) return;
        setFatalError(err instanceof Error ? err : new Error(String(err)));
      });
    return () => {
      active = false;
    };
  }, [authReady, user]);

  // 3. Subscribe to current user's personal patientSettings (links & private nicknames)
  useEffect(() => {
    if (!authReady || !user || !profileReady) return;
    setLoadingSettings(true);
    const unsubscribe = subscribeUserPatientSettings(
      user.uid,
      (settings) => {
        setUserSettings(settings);
        setLoadingSettings(false);
      },
      (err) => {
        setLoadingSettings(false);
        setFatalError(err);
      },
    );
    return unsubscribe;
  }, [authReady, user, profileReady]);

  // 3b. Subscribe to current user's personal Google Calendar medication reminder sync records
  useEffect(() => {
    if (!authReady || !user || !profileReady) return;
    const unsubscribe = subscribeUserMedicationCalendarSyncs(user.uid, (syncs) => {
      setMedicationSyncMap(syncs);
    });
    return unsubscribe;
  }, [authReady, user, profileReady]);

  // 4. Subscribe to each linked patient's profile + appointments (keyed only on patient IDs)
  const patientIdsKey = useMemo(
    () =>
      userSettings
        .map((s) => s.patientId)
        .sort()
        .join(','),
    [userSettings],
  );

  useEffect(() => {
    if (!authReady || !user || !profileReady) return;

    const ids = patientIdsKey ? patientIdsKey.split(',').filter(Boolean) : [];
    const activeSet = new Set(ids);

    // Prune maps for removed/deleted patients
    setPatientProfilesMap((prev) => {
      const next: Record<string, PatientProfile> = {};
      for (const id of ids) {
        if (prev[id]) next[id] = prev[id];
      }
      return next;
    });
    setAppointmentsByPatient((prev) => {
      const next: Record<string, Appointment[]> = {};
      for (const id of ids) {
        if (prev[id]) next[id] = prev[id];
      }
      return next;
    });
    setHospitalsByPatient((prev) => {
      const next: Record<string, PatientHospitalRecord[]> = {};
      for (const id of ids) {
        if (prev[id]) next[id] = prev[id];
      }
      return next;
    });
    setCaregiversByPatient((prev) => {
      const next: Record<string, Caregiver[]> = {};
      for (const id of ids) {
        if (prev[id]) next[id] = prev[id];
      }
      return next;
    });
    setMedicationsByPatient((prev) => {
      const next: Record<string, Medication[]> = {};
      for (const id of ids) {
        if (prev[id]) next[id] = prev[id];
      }
      return next;
    });
    setMedicationLogsByPatient((prev) => {
      const next: Record<string, Record<string, MedicationLog>> = {};
      for (const id of ids) {
        if (prev[id]) next[id] = prev[id];
      }
      return next;
    });
    setResolvedProfiles((prev) => {
      const next: Record<string, boolean> = {};
      for (const id of ids) {
        if (prev[id]) next[id] = prev[id];
      }
      return next;
    });

    if (ids.length === 0) return;

    const unsubscribers: (() => void)[] = [];

    for (const patientId of ids) {
      const unsubProfile = subscribePatientProfile(
        patientId,
        (profile) => {
          if (!activeSet.has(patientId)) return;
          setPatientProfilesMap((prev) => ({ ...prev, [patientId]: profile }));
          setResolvedProfiles((prev) => ({ ...prev, [patientId]: true }));
        },
        (missingId) => {
          // Owner permanently deleted this patient profile: clean up locally & remove stale user link
          setPatientProfilesMap((prev) => {
            const next = { ...prev };
            delete next[missingId];
            return next;
          });
          setAppointmentsByPatient((prev) => {
            const next = { ...prev };
            delete next[missingId];
            return next;
          });
          setHospitalsByPatient((prev) => {
            const next = { ...prev };
            delete next[missingId];
            return next;
          });
          setCaregiversByPatient((prev) => {
            const next = { ...prev };
            delete next[missingId];
            return next;
          });
          setMedicationsByPatient((prev) => {
            const next = { ...prev };
            delete next[missingId];
            return next;
          });
          setMedicationLogsByPatient((prev) => {
            const next = { ...prev };
            delete next[missingId];
            return next;
          });
          setResolvedProfiles((prev) => ({ ...prev, [missingId]: true }));
          void cleanupStalePatientSetting(user.uid, missingId);
        },
      );

      const unsubAppointments = subscribePatientAppointments(
        patientId,
        (list) => {
          if (!activeSet.has(patientId)) return;
          setAppointmentsByPatient((prev) => ({ ...prev, [patientId]: list }));
        },
        (err) => {
          setFatalError(err);
        },
      );

      const unsubHospitals = subscribePatientHospitals(patientId, (records) => {
        if (!activeSet.has(patientId)) return;
        setHospitalsByPatient((prev) => ({ ...prev, [patientId]: records }));
      });

      const unsubCaregivers = subscribePatientCaregivers(patientId, (list) => {
        if (!activeSet.has(patientId)) return;
        setCaregiversByPatient((prev) => ({ ...prev, [patientId]: list }));
      });

      const unsubMeds = subscribePatientMedications(patientId, (list) => {
        if (!activeSet.has(patientId)) return;
        setMedicationsByPatient((prev) => ({ ...prev, [patientId]: list }));
      });

      const unsubMedLogs = subscribePatientMedicationLogs(patientId, (logsMap) => {
        if (!activeSet.has(patientId)) return;
        setMedicationLogsByPatient((prev) => ({ ...prev, [patientId]: logsMap }));
      });

      unsubscribers.push(
        unsubProfile,
        unsubAppointments,
        unsubHospitals,
        unsubCaregivers,
        unsubMeds,
        unsubMedLogs,
      );
    }

    return () => {
      for (const unsub of unsubscribers) {
        unsub();
      }
    };
  }, [authReady, user, profileReady, patientIdsKey]);

  // Join personal settings (nickname) + central profile + merged multi-hospital/HN history
  const patients: PatientView[] = useMemo(() => {
    if (!user) return [];
    const list: PatientView[] = [];
    for (const setting of userSettings) {
      const profile = patientProfilesMap[setting.patientId];
      if (!profile) continue;

      const storedHospitals = hospitalsByPatient[setting.patientId] ?? [];
      const mergedMap = new Map<string, PatientHospitalRecord>();
      for (const rec of storedHospitals) {
        const key = normalizeHospitalName(rec.hospital);
        if (!key) continue;
        mergedMap.set(key, rec);
      }
      for (const appt of appointmentsByPatient[setting.patientId] ?? []) {
        const hosp = appt.hospital.trim();
        if (!hosp) continue;
        const key = normalizeHospitalName(hosp);
        const existing = mergedMap.get(key);
        if (!existing) {
          mergedMap.set(key, {
            id: `derived_${key}`,
            hospital: hosp,
            hn: (appt.patientHN || '').trim(),
          });
        } else if (!existing.hn && appt.patientHN?.trim()) {
          mergedMap.set(key, {
            ...existing,
            hn: appt.patientHN.trim(),
          });
        }
      }
      const hospitalRecords = Array.from(mergedMap.values()).sort((a, b) =>
        a.hospital.localeCompare(b.hospital, languageMeta.locale),
      );

      list.push({
        ...profile,
        nickname: setting.nickname,
        isOwner: profile.ownerUid === user.uid,
        hospitalRecords,
        caregivers: caregiversByPatient[setting.patientId] ?? [],
      });
    }
    return list.sort((a, b) => {
      if (a.isOwner !== b.isOwner) return a.isOwner ? -1 : 1;
      const aLabel = a.nickname || a.fullName;
      const bLabel = b.nickname || b.fullName;
      return aLabel.localeCompare(bLabel, languageMeta.locale);
    });
  }, [
    user,
    userSettings,
    patientProfilesMap,
    hospitalsByPatient,
    caregiversByPatient,
    appointmentsByPatient,
    languageMeta.locale,
  ]);

  const patientMap = useMemo(() => {
    const map: Record<string, PatientView> = {};
    for (const p of patients) {
      map[p.id] = p;
    }
    return map;
  }, [patients]);

  // Keep selectedPatientId in sync when patients are added/removed
  useEffect(() => {
    if (patients.length === 0) {
      if (selectedPatientId !== 'all') setSelectedPatientId('all');
      return;
    }
    if (patients.length === 1) {
      if (selectedPatientId !== patients[0].id) {
        setSelectedPatientId(patients[0].id);
      }
      return;
    }
    if (selectedPatientId !== 'all' && !patientMap[selectedPatientId]) {
      setSelectedPatientId('all');
    }
  }, [patients, patientMap, selectedPatientId]);

  const allAppointments = useMemo(() => {
    const merged: Appointment[] = [];
    for (const p of patients) {
      const list = appointmentsByPatient[p.id];
      if (list) merged.push(...list);
    }
    return sortAppointmentsByDateTime(merged);
  }, [patients, appointmentsByPatient]);

  // Filter by selected patient first, then by companion
  const filteredByPatient = useMemo(() => {
    if (selectedPatientId === 'all') return allAppointments;
    return allAppointments.filter((a) => a.patientId === selectedPatientId);
  }, [allAppointments, selectedPatientId]);

  const filteredAppointments = useMemo(() => {
    if (companionFilter === 'all') return filteredByPatient;
    if (companionFilter === 'unassigned') {
      return filteredByPatient.filter((a) => a.companions.length === 0);
    }
    return filteredByPatient.filter((a) => a.companions.includes(companionFilter));
  }, [filteredByPatient, companionFilter]);

  const availableCaregivers = useMemo(() => {
    const byId = new Map<string, Caregiver>();
    const targetPatients =
      selectedPatientId === 'all'
        ? patients
        : patientMap[selectedPatientId]
          ? [patientMap[selectedPatientId]]
          : [];
    for (const p of targetPatients) {
      for (const cg of p.caregivers) {
        if (!byId.has(cg.id)) byId.set(cg.id, cg);
      }
    }
    // Include any legacy companion IDs present on existing appointments
    for (const appt of filteredByPatient) {
      const p = patientMap[appt.patientId];
      for (const cid of appt.companions) {
        if (!byId.has(cid)) {
          const resolved = resolveCaregiverById(cid, p?.caregivers);
          if (resolved) byId.set(resolved.id, resolved);
        }
      }
    }
    return Array.from(byId.values());
  }, [patients, patientMap, selectedPatientId, filteredByPatient]);

  useEffect(() => {
    if (
      companionFilter !== 'all' &&
      companionFilter !== 'unassigned' &&
      !availableCaregivers.some((c) => c.id === companionFilter)
    ) {
      setCompanionFilter('all');
    }
  }, [companionFilter, availableCaregivers]);

  const nearestAppointment = useMemo(() => {
    const upcoming = sortAppointmentsByDateTime(
      filteredAppointments.filter(
        (a) => a.status === 'pending' && a.date >= referenceDate,
      ),
    );
    return upcoming[0] ?? null;
  }, [filteredAppointments, referenceDate]);

  const counts = useMemo(() => {
    return {
      total: filteredAppointments.length,
      pending: filteredAppointments.filter((a) => a.status === 'pending').length,
      completed: filteredAppointments.filter((a) => a.status === 'completed').length,
      postponed: filteredAppointments.filter((a) => a.status === 'postponed').length,
    };
  }, [filteredAppointments]);

  const detailAppointment = useMemo(() => {
    if (!detailAppointmentRef) return null;
    const list = appointmentsByPatient[detailAppointmentRef.patientId] ?? [];
    return list.find((a) => a.id === detailAppointmentRef.id) ?? null;
  }, [appointmentsByPatient, detailAppointmentRef]);

  const allMedications = useMemo(() => {
    const merged: Medication[] = [];
    for (const p of patients) {
      const list = medicationsByPatient[p.id];
      if (list) merged.push(...list);
    }
    return merged;
  }, [patients, medicationsByPatient]);

  const filteredMedications = useMemo(() => {
    if (selectedPatientId === 'all') return allMedications;
    return allMedications.filter((m) => m.patientId === selectedPatientId);
  }, [allMedications, selectedPatientId]);

  const orphanSyncs = useMemo(() => {
    if (!initialLoadDone) return [];
    const activeMedKeySet = new Set(
      allMedications
        .filter((m) => m.isActive)
        .map((m) => buildMedicationSyncId(m.patientId, m.id)),
    );
    return Object.values(medicationSyncMap).filter((sync) => {
      if (sync.googleCalendarEventIds.length === 0) return false;
      const patientExists = Boolean(patientMap[sync.patientId]);
      if (patientExists && medicationsByPatient[sync.patientId] === undefined) {
        // Still waiting for this patient's medications snapshot
        return false;
      }
      return !activeMedKeySet.has(sync.syncId);
    });
  }, [initialLoadDone, medicationSyncMap, allMedications, patientMap, medicationsByPatient]);

  const nextAppointmentByPatient = useMemo(() => {
    const map: Record<string, Appointment | null> = {};
    for (const p of patients) {
      const upcoming = sortAppointmentsByDateTime(
        (appointmentsByPatient[p.id] ?? []).filter(
          (a) => a.status === 'pending' && a.date >= referenceDate,
        ),
      );
      map[p.id] = upcoming[0] ?? null;
    }
    return map;
  }, [patients, appointmentsByPatient, referenceDate]);

  const waitingForInitialProfiles = useMemo(() => {
    if (loadingSettings) return true;
    if (userSettings.length === 0) return false;
    return userSettings.some((s) => !resolvedProfiles[s.patientId]);
  }, [loadingSettings, userSettings, resolvedProfiles]);

  useEffect(() => {
    if (profileReady && !waitingForInitialProfiles) {
      setInitialLoadDone(true);
    }
  }, [profileReady, waitingForInitialProfiles]);

  // Auto-open the Appointment Scan or Medication Scan modal when arriving via LINE ?join=CODE&action=...
  useEffect(() => {
    if (!pendingAction || !initialLoadDone || joiningFromLink || pendingJoinCode) return;
    if (patients.length === 0) return;
    const actionToRun = pendingAction;
    setPendingAction(null);
    try {
      sessionStorage.removeItem('nadmorpa_pending_action');
    } catch {
      // ignore storage errors
    }
    if (actionToRun === 'scan-med') {
      const targetPid =
        selectedPatientId !== 'all' && patientMap[selectedPatientId]
          ? selectedPatientId
          : patients[0]?.id || '';
      setViewMode('medications');
      setEditingMedication(null);
      setMedFormDefaultPatientId(targetPid);
      setMedFormLinkedApptId('');
      setMedFormDefaultStartDate(undefined);
      setMedFormModalOpen(true);
    } else {
      setEditingAppointment(null);
      setFormDefaultDate(undefined);
      setFormModalOpen(true);
    }
  }, [
    pendingAction,
    initialLoadDone,
    joiningFromLink,
    pendingJoinCode,
    patients,
    selectedPatientId,
    patientMap,
  ]);

  // Handlers
  const openPatientModal = (tab: PatientModalTab, focusPatientId?: string) => {
    setPatientModalTab(tab);
    setPatientModalFocusId(focusPatientId ?? null);
    setPatientModalOpen(true);
  };

  const handleCopyLine = async (
    appt: Appointment,
    translated?: Partial<TranslatedAppointmentFields> | null,
  ) => {
    const patient = patientMap[appt.patientId] ?? null;
    const summary = buildLineSummaryText(appt, referenceDate, patient, lang, translated);
    try {
      await navigator.clipboard.writeText(summary);
      setCopiedId(appt.id);
      showToast(t.copiedSummaryToast);
      setTimeout(() => {
        setCopiedId((prev) => (prev === appt.id ? null : prev));
      }, 2200);
    } catch {
      showToast(t.copyFailedToast);
    }
  };

  const handleOpenNewModal = (dateISO?: string) => {
    setEditingAppointment(null);
    setFormDefaultDate(dateISO);
    setFormModalOpen(true);
  };

  const handleOpenEditModal = (appt: Appointment) => {
    setEditingAppointment(appt);
    setFormDefaultDate(undefined);
    setFormModalOpen(true);
  };

  const handleSaveAppointment = async (
    values: AppointmentFormValues,
    options: {
      existingAppointment: Appointment | null;
      slipAction: 'keep' | 'replace' | 'remove';
      newSlipImage: CompressedSlipImage | null;
      newPatientDraft: NewPatientDraft | null;
      newAliasToAdd?: NewAliasDraft | null;
      onPatientCreated?: (patientId: string) => void;
    },
  ) => {
    if (!user) return;
    if (options.existingAppointment) {
      await updateAppointment(
        user.uid,
        options.existingAppointment.id,
        values,
        options.existingAppointment.hasSlipImage,
        options.slipAction,
        options.newSlipImage,
      );
      if (options.slipAction !== 'keep') {
        invalidateSlipCache(values.patientId, options.existingAppointment.id);
      }
      showToast(t.updatedToast);
    } else if (options.newPatientDraft) {
      if (user.isAnonymous) {
        throw new Error('โหมดลิงก์เชิญไม่สามารถเพิ่มผู้ป่วยใหม่ได้ กรุณาเข้าสู่ระบบด้วย Google ก่อนครับ');
      }
      const createdPatient = await createPatientProfile(user, options.newPatientDraft);
      setPatientProfilesMap((prev) => ({ ...prev, [createdPatient.id]: createdPatient }));
      setResolvedProfiles((prev) => ({ ...prev, [createdPatient.id]: true }));
      options.onPatientCreated?.(createdPatient.id);
      await createAppointment(
        user.uid,
        { ...values, patientId: createdPatient.id },
        options.newSlipImage,
      );
      setSelectedPatientId(createdPatient.id);
      showToast(
        `${t.savedToast} — ${createdPatient.fullName} (${t.shareCodeLabel}: ${createdPatient.shareCode})`,
      );
    } else {
      await createAppointment(user.uid, values, options.newSlipImage);
      let aliasAdded = false;
      if (
        options.newAliasToAdd &&
        options.newAliasToAdd.patientId === values.patientId &&
        options.newAliasToAdd.alias.trim()
      ) {
        const target = patientMap[values.patientId];
        if (target) {
          try {
            await updatePatientAltNames(
              target.id,
              [...(target.altNames ?? []), options.newAliasToAdd.alias.trim()],
              target.fullName,
            );
            aliasAdded = true;
          } catch {
            // Non-blocking: appointment is already saved even if alias update fails
          }
        }
      }
      showToast(
        aliasAdded && options.newAliasToAdd
          ? `${t.savedToast} (+${options.newAliasToAdd.alias})`
          : t.savedToast,
      );
    }
  };

  const handleQuickStatusChange = async (
    appt: Appointment,
    nextStatus: AppointmentStatus,
  ) => {
    try {
      await updateAppointmentStatus(appt.patientId, appt.id, nextStatus);
      showToast(t.statusUpdatedToast);
    } catch (err) {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleDeleteAppointment = async (appt: Appointment) => {
    await deleteAppointment(appt);
    showToast(t.deletedToast);
  };

  const handleSelectMonthFromYear = (year: number, monthIndex: number) => {
    setCalendarYear(year);
    setCalendarMonth(monthIndex);
    setSelectedCalendarDate(
      `${year}-${String(monthIndex + 1).padStart(2, '0')}-01`,
    );
    setViewMode('month');
  };

  const handleOpenCalendarSync = () => {
    if (allAppointments.length === 0) {
      showToast(t.calSyncNoUpcoming);
      return;
    }
    setCalendarModalOpen(true);
  };

  const handleQuickDownloadIcs = () => {
    if (allAppointments.length === 0) {
      showToast(t.calSyncNoUpcoming);
      return;
    }
    downloadIcsFile(allAppointments, patientMap, DEFAULT_REMINDER_MINUTES);
    showToast(`${t.calSyncIcsBtn} (${allAppointments.length} ${t.appointmentsShort})`);
  };

  const handleOpenAddMedication = (
    patientId?: string,
    linkedAppointmentId?: string,
    defaultStartDate?: string,
  ) => {
    if (patients.length === 0) {
      openPatientModal('create');
      return;
    }
    const resolvedPatientId =
      patientId && patientMap[patientId]
        ? patientId
        : selectedPatientId !== 'all' && patientMap[selectedPatientId]
          ? selectedPatientId
          : patients[0]?.id || '';
    setEditingMedication(null);
    setMedFormDefaultPatientId(resolvedPatientId);
    setMedFormLinkedApptId(linkedAppointmentId || '');
    setMedFormDefaultStartDate(defaultStartDate);
    setMedFormModalOpen(true);
  };

  const handleEditMedication = (med: Medication) => {
    setEditingMedication(med);
    setMedFormDefaultPatientId(med.patientId);
    setMedFormLinkedApptId(med.linkedAppointmentId || '');
    setMedFormDefaultStartDate(med.startDate);
    setMedFormModalOpen(true);
  };

  const handleSaveMedication = async (
    values: MedicationFormValues,
    existingMedication: Medication | null,
  ) => {
    if (!user) return;
    if (existingMedication) {
      await updateMedication(existingMedication.id, values);
      showToast(mt.medUpdatedToast);
    } else {
      await createMedication(user.uid, values);
      showToast(mt.medSavedToast);
    }
  };

  const runWithCalendarToken = async <T,>(
    task: (accessToken: string) => Promise<T>,
  ): Promise<T> => {
    let token = getCalendarAccessToken();
    if (!token) {
      // Single popup directly inside user click gesture (never chain a second popup after an await)
      token = await requestGoogleCalendarToken();
    }
    try {
      return await task(token);
    } catch (err) {
      if (err instanceof CalendarAuthError) {
        clearCalendarAccessToken();
        throw new Error(
          'สิทธิ์เชื่อมต่อ Google Calendar หมดอายุ กรุณากดสวิตช์ซิงก์อีกครั้ง หรือกดปุ่มเวลาด้านบนเพื่อเพิ่มลงปฏิทินมือถือโดยตรงครับ',
        );
      }
      throw err;
    }
  };

  const handleSyncMedicationToCalendar = async (med: Medication) => {
    if (!user) return;
    const syncId = buildMedicationSyncId(med.patientId, med.id);
    const existingSync = medicationSyncMap[syncId];
    setSyncingMedId(med.id);
    try {
      const { eventIds, untilDate } = await runWithCalendarToken((accessToken) =>
        syncMedicationToGoogleCalendar({
          accessToken,
          medication: med,
          patient: patientMap[med.patientId],
          existingEventIds: existingSync?.googleCalendarEventIds ?? [],
          lang,
        }),
      );
      await saveMedicationCalendarSync(user.uid, {
        patientId: med.patientId,
        medicationId: med.id,
        medicationName: med.name,
        googleCalendarEventIds: eventIds,
        untilDate,
      });
      showToast(`${ct.medCalSyncedToast} (${med.name})`);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      showToast(err instanceof Error ? err.message : t.errorGeneric);
      throw err;
    } finally {
      setSyncingMedId(null);
    }
  };

  const handleUnsyncMedicationFromCalendar = async (med: Medication) => {
    if (!user) return;
    const syncId = buildMedicationSyncId(med.patientId, med.id);
    const existingSync = medicationSyncMap[syncId];
    setSyncingMedId(med.id);
    try {
      if (existingSync && existingSync.googleCalendarEventIds.length > 0) {
        await runWithCalendarToken((accessToken) =>
          deleteMedicationEventsFromGoogleCalendar({
            accessToken,
            eventIds: existingSync.googleCalendarEventIds,
          }),
        );
      }
      await deleteMedicationCalendarSync(user.uid, med.patientId, med.id);
      showToast(`${ct.medCalUnsyncedToast} (${med.name})`);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      showToast(err instanceof Error ? err.message : t.errorGeneric);
      throw err;
    } finally {
      setSyncingMedId(null);
    }
  };

  const handleDeleteMedication = async (med: Medication) => {
    if (!user) return;
    const syncId = buildMedicationSyncId(med.patientId, med.id);
    const existingSync = medicationSyncMap[syncId];
    let calendarDeleted = false;
    let calendarDeleteFailed = false;

    if (existingSync && existingSync.googleCalendarEventIds.length > 0) {
      try {
        await runWithCalendarToken((accessToken) =>
          deleteMedicationEventsFromGoogleCalendar({
            accessToken,
            eventIds: existingSync.googleCalendarEventIds,
          }),
        );
        await deleteMedicationCalendarSync(user.uid, med.patientId, med.id);
        calendarDeleted = true;
      } catch {
        // Keep the sync doc so the 1-click orphan banner can clean Google Calendar later
        calendarDeleteFailed = true;
      }
    }

    await deleteMedication(med.patientId, med.id);
    if (calendarDeleted) {
      showToast(`${mt.medDeletedToast} · ${ct.medCalUnsyncedToast}`);
    } else if (calendarDeleteFailed) {
      showToast(`${mt.medDeletedToast} (${ct.medCalOrphanBannerTitle})`);
    } else {
      showToast(mt.medDeletedToast);
    }
  };

  const handleStopMedication = async (med: Medication) => {
    if (!user) return;
    const syncId = buildMedicationSyncId(med.patientId, med.id);
    const existingSync = medicationSyncMap[syncId];
    let calendarDeleted = false;
    let calendarDeleteFailed = false;

    if (existingSync && existingSync.googleCalendarEventIds.length > 0) {
      setSyncingMedId(med.id);
      try {
        await runWithCalendarToken((accessToken) =>
          deleteMedicationEventsFromGoogleCalendar({
            accessToken,
            eventIds: existingSync.googleCalendarEventIds,
          }),
        );
        await deleteMedicationCalendarSync(user.uid, med.patientId, med.id);
        calendarDeleted = true;
      } catch {
        // Keep the sync doc so the 1-click orphan banner can clean Google Calendar later
        calendarDeleteFailed = true;
      } finally {
        setSyncingMedId(null);
      }
    }

    await setMedicationActiveStatus(med.patientId, med.id, false);
    if (calendarDeleted) {
      showToast(`${mt.medStoppedToast} · ${ct.medCalUnsyncedToast}`);
    } else if (calendarDeleteFailed) {
      showToast(`${mt.medStoppedToast} (${ct.medCalOrphanBannerTitle})`);
    } else {
      showToast(mt.medStoppedToast);
    }
  };

  const handleResumeMedication = async (med: Medication) => {
    if (!user) return;
    await setMedicationActiveStatus(med.patientId, med.id, true);
    showToast(mt.medResumedToast);
  };

  const handleCleanOrphanSyncs = async () => {
    if (!user || orphanSyncs.length === 0) return;
    setCleaningOrphans(true);
    try {
      const allIds = orphanSyncs.flatMap((s) => s.googleCalendarEventIds);
      if (allIds.length > 0) {
        await runWithCalendarToken((accessToken) =>
          deleteMedicationEventsFromGoogleCalendar({
            accessToken,
            eventIds: allIds,
          }),
        );
      }
      for (const sync of orphanSyncs) {
        await deleteMedicationCalendarSync(user.uid, sync.patientId, sync.medicationId);
      }
      showToast(ct.medCalOrphanCleanedToast);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : t.errorGeneric);
    } finally {
      setCleaningOrphans(false);
    }
  };

  const handleDownloadMedicationIcs = (med: Medication) => {
    downloadMedicationIcsFile([med], patientMap, lang);
    showToast(`${ct.medCalIcsDownloadedToast} (${med.name})`);
  };

  const handleDownloadAllMedicationsIcs = (meds: Medication[]) => {
    if (meds.length === 0) return;
    downloadMedicationIcsFile(meds, patientMap, lang);
    showToast(`${ct.medCalIcsDownloadedToast} (${meds.length})`);
  };

  const handleOpenCaregiverContact = (
    caregiver: Caregiver,
    patientId?: string,
    patientName?: string,
  ) => {
    setActiveContactCaregiver({ caregiver, patientId, patientName });
  };

  const handleSaveMedicationSummary = async (
    med: Medication,
    summary: { what: string; purpose: string; effects: string; precautions: string; lang: string },
  ) => {
    await updateMedicationSummary(med.patientId, med.id, summary);
    showToast(mt.medUpdatedToast);
  };

  const handleToggleMedicationDose = async (
    patientId: string,
    dateISO: string,
    doseKey: string,
    currentTakenKeys: string[],
  ) => {
    if (!user) return;
    try {
      await toggleMedicationDoseTaken(
        user.uid,
        patientId,
        dateISO,
        doseKey,
        currentTakenKeys,
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.errorGeneric);
    }
  };

  const handleSignOut = async () => {
    setPatientModalOpen(false);
    setCalendarModalOpen(false);
    setMedFormModalOpen(false);
    setActiveContactCaregiver(null);
    await signOutUser();
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#E5F0ED] flex items-center justify-center">
        <div className="cozy-card px-6 py-4 flex items-center gap-3 text-sm text-[#008080] font-heading">
          <Loader2 className="w-5 h-5 animate-spin text-[#1ABC9C]" />
          <span>{t.loadingApp}</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <LoginScreen
        guestJoinError={guestJoinError}
        isJoiningGuest={Boolean(pendingJoinCode && joiningFromLink && !guestJoinError)}
      />
    );
  }

  if (!profileReady || joiningFromLink || (!initialLoadDone && waitingForInitialProfiles)) {
    return (
      <div className="min-h-screen bg-[#E5F0ED] flex items-center justify-center">
        <div className="cozy-card px-6 py-4 flex items-center gap-3 text-sm text-[#008080] font-heading">
          <Loader2 className="w-5 h-5 animate-spin text-[#1ABC9C]" />
          <span>
            {joiningFromLink ? 'กำลังเชื่อมต่อสมุดนัดหมอจากลิงก์เชิญ...' : t.loadingPatients}
          </span>
        </div>
      </div>
    );
  }

  const navItems: { id: ViewMode; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'list', label: t.viewList, shortLabel: 'หน้าแรก', icon: Home },
    { id: 'month', label: t.viewMonth, shortLabel: 'ปฏิทิน', icon: CalendarDays },
    { id: 'year', label: t.viewYear, shortLabel: 'รายปี', icon: CalendarRange },
    { id: 'medications', label: mt.navTabLabel, shortLabel: 'ยา', icon: Pill },
  ];

  const defaultFormPatientId =
    selectedPatientId !== 'all' && patientMap[selectedPatientId]
      ? selectedPatientId
      : patients[0]?.id || '';

  return (
    <>
      <div className="min-h-screen lg:h-screen bg-[#E5F0ED] text-[#2D3436] flex flex-col lg:flex-row lg:overflow-hidden">
      {/* Desktop Left Cozy Aqua-Mint to Deep Ocean-Teal Gradient Sidebar (lg+) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 xl:w-64 bg-[linear-gradient(168deg,#4CE2C5_0%,#1ABC9C_30%,#0B7E7E_65%,#044454_100%)] text-white shrink-0 shadow-[6px_0_28px_-8px_rgba(4,68,84,0.42)] z-30 relative overflow-hidden">
        {/* Soft luminous ambient glow at top for unmistakable gradient depth */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -left-16 w-56 h-56 rounded-full bg-[#A8FDE7]/40 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 -right-12 w-56 h-56 rounded-full bg-[#022C38]/45 blur-2xl"
        />
        {/* Horizontal In-App Brand Wordmark (clicking goes Home) */}
        <button
          type="button"
          onClick={handleGoHome}
          title="กลับหน้าแรก"
          className="relative z-10 px-5 pt-6 pb-5 flex items-center text-left hover:bg-white/12 transition-colors cursor-pointer"
        >
          <BrandWordmark
            variant="light"
            size="md"
            label={t.appName}
            subtitle="ตารางนัดครอบครัว"
          />
        </button>

        {/* Primary Coral CTA — opens choice to scan Appointment OR Medication */}
        <div className="relative z-10 px-4 pb-4">
          <button
            type="button"
            onClick={() => setScanPickerOpen(true)}
            className="w-full cozy-btn-coral inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>{t.addOrScan}</span>
          </button>
        </div>

        {/* Navigation Menu */}
        <nav className="relative z-10 flex-1 px-3 space-y-1 overflow-y-auto" aria-label={t.viewList}>
          {navItems.map((item) => {
            const active = viewMode === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setViewMode(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm rounded-2xl transition-all cursor-pointer font-heading ${
                  active
                    ? 'bg-white text-[#008080] font-bold shadow-sm'
                    : 'text-white/95 hover:bg-white/15 font-medium'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}

          <div className="my-3 border-t border-white/20" />

          <button
            type="button"
            onClick={() => openPatientModal('manage')}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 text-sm rounded-2xl text-white/95 hover:bg-white/15 transition-all cursor-pointer font-heading font-medium"
          >
            <Users className="w-4 h-4 shrink-0" />
            <span className="truncate">{t.managePatients}</span>
          </button>

          <button
            type="button"
            onClick={handleOpenCalendarSync}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 text-sm rounded-2xl text-white/95 hover:bg-white/15 transition-all cursor-pointer font-heading font-medium"
          >
            <CalendarCheck2 className="w-4 h-4 shrink-0" />
            <span className="truncate">{t.syncCalendar}</span>
          </button>
        </nav>

        {/* Sidebar Footer: Language + User Summary */}
        <div className="relative z-10 p-4 mt-auto border-t border-white/20 space-y-3 bg-[#022C38]/25 backdrop-blur-[2px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-white/85 truncate font-medium">
              {patients.length} {t.patientCountSuffix} · {allAppointments.length} {t.appointmentsShort}
            </span>
            <div className="bg-white/95 text-[#2D3436] rounded-xl shrink-0">
              <LanguageSwitcher variant="dropdown" />
            </div>
          </div>
          <div className="text-xs text-white/90 truncate">
            {user.displayName || user.email || 'สมาชิก (ลิงก์เชิญ)'}
          </div>
        </div>
      </aside>

      {/* Main Column (Top App Bar on mobile + Banners + Workspace) */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 lg:overflow-hidden">
      {user.isAnonymous && (
        <GuestBanner
          onNotify={showToast}
          hasPatients={patients.length > 0}
          onScanAppointment={() => handleOpenNewModal()}
          onScanMedication={() => handleOpenAddMedication(defaultFormPatientId)}
        />
      )}
      <InstallAppBanner />

      {/* Mobile Top Bar — Option 1 Pure White with Seamless Mint House-Heart Wordmark (< lg) */}
      <header className="lg:hidden sticky top-0 z-30 bg-white text-[#2D3436] border-b-2 border-[#9AD0C4] shadow-[0_3px_14px_-4px_rgba(14,98,81,0.18)] shrink-0">
        <div className="px-4 h-15 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleGoHome}
            title="กลับหน้าแรก"
            className="flex items-center min-w-0 cursor-pointer"
          >
            <BrandWordmark
              variant="dark"
              size="sm"
              label={t.appName}
            />
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <div className="bg-[#EEF5F3] border border-[#B2D1C9] text-[#2D3436] rounded-xl">
              <LanguageSwitcher variant="dropdown" />
            </div>
            <button
              type="button"
              onClick={() => setScanPickerOpen(true)}
              className="cozy-btn-coral inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>สแกน</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      {patients.length === 0 ? (
        <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-10 pb-24 lg:pb-10 overflow-y-auto bg-[#E5F0ED]">
          <section
            aria-label={t.welcomeTitle}
            className="cozy-card p-8 sm:p-10 max-w-2xl w-full text-center space-y-6 rounded-[24px]"
          >
            <img
              src="/hero-banner-13.png"
              alt="ภาพประกอบสมุดนัดหมอ 3D ปฏิทินและหูฟังแพทย์"
              className="w-full max-w-[320px] h-auto mx-auto object-contain"
            />
            <div className="space-y-2">
              <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#008080] tracking-tight">
                {t.welcomeTitle}
              </h1>
              <p className="text-sm text-[#636E72] leading-relaxed max-w-lg mx-auto">
                {t.welcomeDesc}
              </p>
              <p className="font-mono text-xs text-[#636E72]">
                {user.displayName || user.email}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => handleOpenNewModal()}
                className="w-full sm:w-auto cozy-btn-coral inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold whitespace-nowrap cursor-pointer"
              >
                <ScanText className="w-4 h-4" />
                {t.startImportSlip}
              </button>
              <button
                type="button"
                onClick={() => openPatientModal('join')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-[#008080] bg-[#E8F8F5] hover:bg-[#D1F2EB] border border-[#1ABC9C]/30 rounded-2xl transition-colors whitespace-nowrap cursor-pointer font-heading"
              >
                <KeyRound className="w-4 h-4 text-[#16A085]" />
                {t.joinByCodeBtn}
              </button>
            </div>

            <div className="pt-5 border-t border-[#C2DCD5] grid grid-cols-1 sm:grid-cols-2 gap-4 text-left text-xs text-[#57656A]">
              <div className="bg-[#EEF5F3] border border-[#C2DCD5] p-3.5 rounded-2xl">
                <p className="font-heading font-semibold text-[#2D3436]">{t.loginFeature2Title}</p>
                <p className="mt-1 leading-relaxed">{t.loginFeature2Desc}</p>
              </div>
              <div className="bg-[#EEF5F3] border border-[#C2DCD5] p-3.5 rounded-2xl">
                <p className="font-heading font-semibold text-[#2D3436]">{t.loginFeature4Title}</p>
                <p className="mt-1 leading-relaxed">{t.loginFeature4Desc}</p>
              </div>
            </div>
          </section>
        </main>
      ) : viewMode === 'list' ? (
        <main className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[380px_1fr] xl:grid-cols-[420px_1fr] lg:overflow-hidden pb-24 lg:pb-0 bg-[#E5F0ED]">
          {/* Home View: Patient Bar + Next Appointment Hero + Appointment List */}
          <aside className="bg-[#E5F0ED] lg:border-r-2 border-b-2 lg:border-b-0 border-[#B2D1C9] flex flex-col min-h-0 lg:overflow-hidden">
            <PatientBar
              patients={patients}
              selectedPatientId={selectedPatientId}
              currentUid={user.uid}
              onSelectPatient={setSelectedPatientId}
              onOpenImportSlip={() => handleOpenNewModal()}
              onOpenAddMedication={(pid) => handleOpenAddMedication(pid)}
              onOpenMedicationsTab={() => setViewMode('medications')}
              onOpenManage={openPatientModal}
              onNotify={showToast}
            />

            <UpcomingHero
              referenceDate={referenceDate}
              onReferenceDateChange={setReferenceDate}
              companionFilter={companionFilter}
              onCompanionFilterChange={setCompanionFilter}
              availableCaregivers={availableCaregivers}
              nearestAppointment={nearestAppointment}
              patientMap={patientMap}
              counts={counts}
              copiedId={copiedId}
              onCopyLine={(appt, translated) => void handleCopyLine(appt, translated)}
              onSelectAppointment={(appt) =>
                setDetailAppointmentRef({ patientId: appt.patientId, id: appt.id })
              }
              onOpenCaregiverContact={handleOpenCaregiverContact}
              onOpenNewModal={() => handleOpenNewModal()}
              onOpenCalendarSync={handleOpenCalendarSync}
              onQuickDownloadIcs={handleQuickDownloadIcs}
              onNotify={showToast}
            />
          </aside>

          {/* Right Main Content Pane */}
          <section className="flex flex-col min-w-0 min-h-0 bg-[#E5F0ED] lg:overflow-hidden">
            <AppointmentListView
              appointments={filteredAppointments}
              patientMap={patientMap}
              referenceDate={referenceDate}
              onReferenceDateChange={setReferenceDate}
              companionFilter={companionFilter}
              onCompanionFilterChange={setCompanionFilter}
              availableCaregivers={availableCaregivers}
              copiedId={copiedId}
              onCopyLine={(appt, translated) => void handleCopyLine(appt, translated)}
              onSelectAppointment={(appt) =>
                setDetailAppointmentRef({ patientId: appt.patientId, id: appt.id })
              }
              onEditAppointment={handleOpenEditModal}
              onQuickStatusChange={(appt, nextStatus) =>
                void handleQuickStatusChange(appt, nextStatus)
              }
              onOpenCaregiverContact={handleOpenCaregiverContact}
              onOpenNewModal={() => handleOpenNewModal()}
              onNotify={showToast}
            />
          </section>
        </main>
      ) : (
        <main className="flex-1 min-h-0 flex flex-col lg:overflow-hidden pb-24 lg:pb-0 bg-[#E5F0ED]">
          {/* Dedicated View (Month / Year / Medications): NO Upcoming Appointment Hero! */}
          <PatientBar
            patients={patients}
            selectedPatientId={selectedPatientId}
            currentUid={user.uid}
            onSelectPatient={setSelectedPatientId}
            onOpenImportSlip={() => handleOpenNewModal()}
            onOpenAddMedication={(pid) => handleOpenAddMedication(pid)}
            onOpenMedicationsTab={() => setViewMode('medications')}
            onOpenManage={openPatientModal}
            onNotify={showToast}
          />

          <section className="flex-1 min-h-0 lg:overflow-y-auto px-4 sm:px-7 py-5 bg-[#E5F0ED]">
            {viewMode === 'month' ? (
              <MonthCalendarView
                year={calendarYear}
                monthIndex={calendarMonth}
                selectedDate={selectedCalendarDate}
                referenceDate={referenceDate}
                appointments={filteredAppointments}
                patientMap={patientMap}
                copiedId={copiedId}
                onChangeMonth={(y, m) => {
                  setCalendarYear(y);
                  setCalendarMonth(m);
                }}
                onSelectDate={setSelectedCalendarDate}
                onSelectAppointment={(appt) =>
                  setDetailAppointmentRef({ patientId: appt.patientId, id: appt.id })
                }
                onOpenCaregiverContact={handleOpenCaregiverContact}
                onCopyLine={(appt, translated) => void handleCopyLine(appt, translated)}
                onAddOnDate={(iso) => handleOpenNewModal(iso)}
                onNotify={showToast}
              />
            ) : viewMode === 'year' ? (
              <YearCalendarView
                year={calendarYear}
                appointments={filteredAppointments}
                patientMap={patientMap}
                onChangeYear={setCalendarYear}
                onSelectMonth={handleSelectMonthFromYear}
              />
            ) : (
              <MedicationScheduleView
                medications={filteredMedications}
                appointments={filteredByPatient}
                medicationLogsByPatient={medicationLogsByPatient}
                medicationSyncMap={medicationSyncMap}
                orphanSyncs={orphanSyncs}
                syncingMedId={syncingMedId}
                cleaningOrphans={cleaningOrphans}
                patientMap={patientMap}
                selectedPatientId={selectedPatientId}
                referenceDate={referenceDate}
                nextAppointmentByPatient={nextAppointmentByPatient}
                onOpenAddMedication={(pid) => handleOpenAddMedication(pid)}
                onEditMedication={handleEditMedication}
                onDeleteMedication={handleDeleteMedication}
                onStopMedication={handleStopMedication}
                onResumeMedication={handleResumeMedication}
                onSaveSummary={handleSaveMedicationSummary}
                onToggleDose={handleToggleMedicationDose}
                onSyncMedicationToCalendar={handleSyncMedicationToCalendar}
                onUnsyncMedicationFromCalendar={handleUnsyncMedicationFromCalendar}
                onCleanOrphanSyncs={handleCleanOrphanSyncs}
                onDownloadMedicationIcs={handleDownloadMedicationIcs}
                onDownloadAllMedicationsIcs={handleDownloadAllMedicationsIcs}
              />
            )}
          </section>
        </main>
      )}

      {/* Subtle Desktop Utility Strip */}
      <footer className="hidden lg:flex h-9 bg-[#FFFFFF] border-t-2 border-[#B2D1C9] text-[#57656A] font-mono text-[11px] items-center justify-between gap-4 px-6 shrink-0">
        <div className="flex items-center gap-3 min-w-0 truncate">
          <span className="truncate text-[#2D3436] font-sans font-medium">{t.appName} · {user.displayName || user.email || 'โหมดลิงก์เชิญ'}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums whitespace-nowrap">
            {patients.length} {t.patientCountSuffix} · {allAppointments.length}{' '}
            {t.appointmentsShort}
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleOpenCalendarSync}
            className="text-[#008080] hover:text-[#1ABC9C] font-medium transition-colors whitespace-nowrap cursor-pointer"
          >
            {t.calSyncGoogleBtn}
          </button>
          <span aria-hidden="true" className="text-[#A3E4D7]">·</span>
          <button
            type="button"
            onClick={handleQuickDownloadIcs}
            className="text-[#008080] hover:text-[#1ABC9C] font-medium transition-colors whitespace-nowrap cursor-pointer"
          >
            .ics
          </button>
        </div>
      </footer>
      </div>

      {/* Mobile Bottom Navigation Bar (< lg) — Larger, inviting touch targets */}
      <nav
        aria-label="เมนูหลักมือถือ"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t-2 border-[#9AD0C4] shadow-[0_-6px_24px_-6px_rgba(14,98,81,0.22)] px-2 pt-2 pb-safe flex items-center justify-around"
      >
        {navItems.map((item) => {
          const active = viewMode === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setViewMode(item.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`flex-1 flex flex-col items-center justify-center gap-1 min-h-[58px] mx-0.5 py-2 px-1 rounded-2xl transition-all active:scale-95 cursor-pointer ${
                active
                  ? 'bg-[#E8F8F5] text-[#16A085] font-bold shadow-xs'
                  : 'text-[#57656A] hover:text-[#008080] hover:bg-[#EEF5F3]'
              }`}
            >
              <Icon className="w-6 h-6" />
              <span className="font-heading text-[11.5px] leading-none whitespace-nowrap">
                {item.shortLabel}
              </span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => openPatientModal('manage')}
          className="flex-1 flex flex-col items-center justify-center gap-1 min-h-[58px] mx-0.5 py-2 px-1 rounded-2xl text-[#57656A] hover:text-[#008080] hover:bg-[#EEF5F3] transition-all active:scale-95 cursor-pointer"
        >
          <Users className="w-6 h-6" />
          <span className="font-heading text-[11.5px] leading-none whitespace-nowrap">
            ผู้ป่วย
          </span>
        </button>
      </nav>
      </div>

      {/* Scan Picker Modal (choose Appointment OR Medication when tapping + สแกน) */}
      <ScanPickerModal
        isOpen={scanPickerOpen}
        onClose={() => setScanPickerOpen(false)}
        onPickAppointment={() => handleOpenNewModal()}
        onPickMedication={() => handleOpenAddMedication(defaultFormPatientId)}
      />

      {/* Modals (rendered outside overflow-hidden shell) */}
      <AppointmentFormModal
        isOpen={formModalOpen}
        onClose={() => {
          setFormModalOpen(false);
          setEditingAppointment(null);
        }}
        currentUid={user.uid}
        patients={patients}
        defaultPatientId={defaultFormPatientId}
        initialAppointment={editingAppointment}
        defaultDate={formDefaultDate}
        canCreatePatient={!user.isAnonymous}
        onNotify={showToast}
        onSave={handleSaveAppointment}
      />

      <MedicationFormModal
        isOpen={medFormModalOpen}
        onClose={() => {
          setMedFormModalOpen(false);
          setEditingMedication(null);
        }}
        patients={patients}
        defaultPatientId={medFormDefaultPatientId || defaultFormPatientId}
        initialMedication={editingMedication}
        linkedAppointmentId={medFormLinkedApptId}
        defaultStartDate={medFormDefaultStartDate}
        nextAppointmentByPatient={nextAppointmentByPatient}
        onSave={handleSaveMedication}
      />

      <AppointmentDetailModal
        appointment={detailAppointment}
        patient={detailAppointment ? patientMap[detailAppointment.patientId] ?? null : null}
        patientMedications={
          detailAppointment ? medicationsByPatient[detailAppointment.patientId] ?? [] : []
        }
        referenceDate={referenceDate}
        copiedId={copiedId}
        onClose={() => setDetailAppointmentRef(null)}
        onEdit={handleOpenEditModal}
        onOpenAddMedication={(pid, apptId, startDate) =>
          handleOpenAddMedication(pid, apptId, startDate)
        }
        onEditMedication={handleEditMedication}
        onOpenCaregiverContact={handleOpenCaregiverContact}
        onCopyLine={(appt, translated) => void handleCopyLine(appt, translated)}
        onQuickStatusChange={handleQuickStatusChange}
        onDelete={handleDeleteAppointment}
        onNotify={showToast}
      />

      <PatientManagerModal
        isOpen={patientModalOpen}
        initialTab={patientModalTab}
        focusPatientId={patientModalFocusId}
        onClose={() => setPatientModalOpen(false)}
        user={user}
        patients={patients}
        onSelectPatient={(pid) => setSelectedPatientId(pid)}
        onOpenImportSlip={() => handleOpenNewModal()}
        onOpenAddMedication={(pid) => handleOpenAddMedication(pid)}
        onViewPatientMedications={(pid) => {
          setSelectedPatientId(pid);
          setViewMode('medications');
        }}
        onOpenCaregiverContact={handleOpenCaregiverContact}
        onNotify={showToast}
        onSignOut={() => void handleSignOut()}
      />

      <CalendarSyncModal
        isOpen={calendarModalOpen}
        onClose={() => setCalendarModalOpen(false)}
        user={user}
        patients={patients}
        patientMap={patientMap}
        allAppointments={allAppointments}
        onNotify={showToast}
      />

      <CaregiverContactModal
        caregiver={activeContactCaregiver?.caregiver ?? null}
        patientName={activeContactCaregiver?.patientName}
        onClose={() => setActiveContactCaregiver(null)}
        onEditCaregiver={
          activeContactCaregiver?.patientId
            ? () => {
                const pid = activeContactCaregiver.patientId;
                setActiveContactCaregiver(null);
                openPatientModal('manage', pid);
              }
            : undefined
        }
      />

      {/* Quiet Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-[70] pointer-events-none bg-slate-900 text-white text-sm font-medium px-4 py-3 rounded-lg shadow-lg max-w-sm"
        >
          {toastMessage}
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <MedicalBookApp />
      </LanguageProvider>
    </ErrorBoundary>
  );
}
