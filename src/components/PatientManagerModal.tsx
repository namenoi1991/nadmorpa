import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertTriangle,
  Building2,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Edit3,
  Globe,
  KeyRound,
  Languages,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  Pill,
  Plus,
  ScanText,
  Share2,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  Caregiver,
  formatPatientDisplay,
  PatientHospitalRecord,
  PatientMember,
  PatientView,
} from '../types/appointment';
import {
  createPatientProfile,
  deletePatientHospitalRecord,
  joinPatientByShareCode,
  listPatientMembers,
  permanentlyDeletePatientProfile,
  removePatientFromMyScreen,
  updateMyPatientNickname,
  updatePatientAltNames,
  updatePatientProfile,
  upsertPatientHospitalRecord,
} from '../services/firestoreService';
import { LIMITS } from '../utils/validation';
import { signInWithGoogle } from '../firebase';
import { buildLineShareMessageUrl, buildPatientJoinUrl } from '../utils/inAppBrowser';
import { useLanguage } from '../i18n/LanguageContext';
import { getMedT } from '../i18n/medicationTranslations';
import { LanguageSwitcher } from './LanguageSwitcher';
import { CaregiverManagerSection } from './CaregiverManagerSection';

export type PatientModalTab = 'manage' | 'create' | 'join';

interface PatientManagerModalProps {
  isOpen: boolean;
  initialTab: PatientModalTab;
  focusPatientId?: string | null;
  onClose: () => void;
  user: User;
  patients: PatientView[];
  onSelectPatient: (patientId: string) => void;
  onOpenImportSlip: () => void;
  onOpenAddMedication: (patientId: string) => void;
  onViewPatientMedications: (patientId: string) => void;
  onOpenCaregiverContact?: (caregiver: Caregiver, patientId: string, patientName: string) => void;
  onNotify: (message: string) => void;
  onSignOut: () => void;
}

export const PatientManagerModal: React.FC<PatientManagerModalProps> = ({
  isOpen,
  initialTab,
  focusPatientId,
  onClose,
  user,
  patients,
  onSelectPatient,
  onOpenImportSlip,
  onOpenAddMedication,
  onViewPatientMedications,
  onOpenCaregiverContact,
  onNotify,
  onSignOut,
}) => {
  const { lang, t } = useLanguage();
  const mt = getMedT(lang);
  const [tab, setTab] = useState<PatientModalTab>(initialTab);

  // Create form state
  const [newFullName, setNewFullName] = useState('');
  const [newNickname, setNewNickname] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [creating, setCreating] = useState(false);

  // Join form state
  const [joinCode, setJoinCode] = useState('');
  const [joinNickname, setJoinNickname] = useState('');
  const [joining, setJoining] = useState(false);

  // Inline nickname / owner profile editing
  const [editingNicknameId, setEditingNicknameId] = useState<string | null>(null);
  const [nicknameDraft, setNicknameDraft] = useState('');
  const [savingNickname, setSavingNickname] = useState(false);

  const [editingOwnerProfileId, setEditingOwnerProfileId] = useState<string | null>(null);
  const [ownerFullNameDraft, setOwnerFullNameDraft] = useState('');
  const [ownerNotesDraft, setOwnerNotesDraft] = useState('');
  const [savingOwnerProfile, setSavingOwnerProfile] = useState(false);

  // Alternative names / aliases per patient
  const [altNameDraftByPatient, setAltNameDraftByPatient] = useState<Record<string, string>>({});
  const [savingAltNamesId, setSavingAltNamesId] = useState<string | null>(null);

  // Share code & LINE invite link copy & member preview
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null);
  const [expandedDetailsByPatient, setExpandedDetailsByPatient] = useState<Record<string, boolean>>({});
  const isGuest = user.isAnonymous;
  const [expandedMembersId, setExpandedMembersId] = useState<string | null>(null);
  const [membersByPatient, setMembersByPatient] = useState<Record<string, PatientMember[]>>({});
  const [loadingMembersId, setLoadingMembersId] = useState<string | null>(null);

  // Remove from screen (member) & Permanent delete (owner) confirmations
  const [confirmRemovePatient, setConfirmRemovePatient] = useState<PatientView | null>(null);
  const [removingFromScreen, setRemovingFromScreen] = useState(false);

  const [confirmPermanentDelete, setConfirmPermanentDelete] = useState<PatientView | null>(null);
  const [deletingPermanently, setDeletingPermanently] = useState(false);

  // Per-patient hospital & HN history inline add/edit
  const [editingHospitalTarget, setEditingHospitalTarget] = useState<{
    patientId: string;
    recordId: string | null;
  } | null>(null);
  const [hospitalNameDraft, setHospitalNameDraft] = useState('');
  const [hospitalHnDraft, setHospitalHnDraft] = useState('');
  const [savingHospital, setSavingHospital] = useState(false);
  const [copiedHnKey, setCopiedHnKey] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setTab(initialTab);
    setError(null);
    setConfirmRemovePatient(null);
    setConfirmPermanentDelete(null);
    setEditingNicknameId(null);
    setEditingOwnerProfileId(null);
    setEditingHospitalTarget(null);
    if (focusPatientId && initialTab === 'manage') {
      const target = patients.find((p) => p.id === focusPatientId);
      if (target) {
        setEditingNicknameId(target.id);
        setNicknameDraft(target.nickname);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialTab, focusPatientId]);

  if (!isOpen) return null;

  const handleCopyInviteLink = async (patient: PatientView) => {
    const inviteUrl = buildPatientJoinUrl(patient.shareCode, undefined, { action: 'scan' });
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedLinkId(patient.id);
      onNotify(`คัดลอกลิงก์ถ่ายใบนัด/ใบยาสำหรับส่ง LINE แล้ว (ไม่ต้องล็อกอิน)`);
      setTimeout(() => setCopiedLinkId((prev) => (prev === patient.id ? null : prev)), 2500);
    } catch {
      setError(t.copyFailedToast);
    }
  };

  const handleShareLineInvite = (patient: PatientView, mode: 'scan' | 'scan-med' = 'scan') => {
    const inviteUrl = buildPatientJoinUrl(patient.shareCode, undefined, { action: mode });
    const label = formatPatientDisplay(patient);
    const message =
      mode === 'scan-med'
        ? `กดลิงก์นี้เพื่อถ่ายรูปซองยา/ใบยาของ "${label}" ได้เลยครับ (ไม่ต้องล็อกอินอีเมล)\n${inviteUrl}`
        : `กดลิงก์นี้เพื่อถ่ายรูปบัตรนัดหรือใบยาของ "${label}" ได้เลยครับ (ไม่ต้องล็อกอินอีเมล)\n${inviteUrl}`;
    window.open(buildLineShareMessageUrl(message), '_blank', 'noopener,noreferrer');
  };

  const handleUpgradeGoogle = async () => {
    setError(null);
    try {
      await signInWithGoogle();
      onNotify('เข้าสู่ระบบด้วย Google เรียบร้อยแล้ว');
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user') return;
      setError('เข้าสู่ระบบด้วย Google ไม่สำเร็จ กรุณาลองเปิดใน Chrome หรือ Safari');
    }
  };

  const handleCopyShareCode = async (patient: PatientView) => {
    try {
      await navigator.clipboard.writeText(patient.shareCode);
      setCopiedCodeId(patient.id);
      onNotify(`${t.copiedShareCodeToast} (${patient.shareCode})`);
      setTimeout(() => setCopiedCodeId((prev) => (prev === patient.id ? null : prev)), 2200);
    } catch {
      setError(t.copyFailedToast);
    }
  };

  const handleToggleMembers = async (patientId: string) => {
    if (expandedMembersId === patientId) {
      setExpandedMembersId(null);
      return;
    }
    setExpandedMembersId(patientId);
    setLoadingMembersId(patientId);
    try {
      const list = await listPatientMembers(patientId);
      setMembersByPatient((prev) => ({ ...prev, [patientId]: list }));
    } catch {
      setMembersByPatient((prev) => ({ ...prev, [patientId]: [] }));
    } finally {
      setLoadingMembersId(null);
    }
  };

  const handleCreatePatient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isGuest) {
      setError('โหมดลิงก์เชิญไม่สามารถเพิ่มผู้ป่วยใหม่ได้ กรุณาเข้าสู่ระบบด้วย Google ก่อนครับ');
      return;
    }
    setError(null);
    setCreating(true);
    try {
      const created = await createPatientProfile(user, {
        fullName: newFullName,
        nickname: newNickname,
        notes: newNotes,
      });
      setNewFullName('');
      setNewNickname('');
      setNewNotes('');
      onSelectPatient(created.id);
      onNotify(`${t.savedToast}: ${created.fullName}`);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t.errorGeneric);
    } finally {
      setCreating(false);
    }
  };

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setJoining(true);
    try {
      const joined = await joinPatientByShareCode(user, joinCode, joinNickname);
      setJoinCode('');
      setJoinNickname('');
      onSelectPatient(joined.patientId);
      onNotify(`${t.savedToast}: ${joined.fullName}`);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t.errorGeneric);
    } finally {
      setJoining(false);
    }
  };

  const handleSaveNickname = async (patientId: string) => {
    setError(null);
    setSavingNickname(true);
    try {
      await updateMyPatientNickname(user.uid, patientId, nicknameDraft);
      setEditingNicknameId(null);
      onNotify(t.updatedToast);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t.errorGeneric);
    } finally {
      setSavingNickname(false);
    }
  };

  const handleSaveOwnerProfile = async (patientId: string) => {
    setError(null);
    setSavingOwnerProfile(true);
    try {
      await updatePatientProfile(patientId, {
        fullName: ownerFullNameDraft,
        notes: ownerNotesDraft,
      });
      setEditingOwnerProfileId(null);
      onNotify(t.updatedToast);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t.errorGeneric);
    } finally {
      setSavingOwnerProfile(false);
    }
  };

  const handleAddAltName = async (patient: PatientView) => {
    const draft = (altNameDraftByPatient[patient.id] || '').trim();
    if (!draft) return;
    if ((patient.altNames ?? []).length >= LIMITS.ALT_NAMES_MAX) {
      setError(t.altNamesLimitReached);
      return;
    }
    setError(null);
    setSavingAltNamesId(patient.id);
    try {
      const next = [...(patient.altNames ?? []), draft];
      await updatePatientAltNames(patient.id, next, patient.fullName);
      setAltNameDraftByPatient((prev) => ({ ...prev, [patient.id]: '' }));
      onNotify(t.updatedToast);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t.errorGeneric);
    } finally {
      setSavingAltNamesId(null);
    }
  };

  const handleRemoveAltName = async (patient: PatientView, aliasToRemove: string) => {
    setError(null);
    setSavingAltNamesId(patient.id);
    try {
      const next = (patient.altNames ?? []).filter((name) => name !== aliasToRemove);
      await updatePatientAltNames(patient.id, next, patient.fullName);
      onNotify(t.deletedToast);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t.errorGeneric);
    } finally {
      setSavingAltNamesId(null);
    }
  };

  const handleConfirmRemoveFromScreen = async () => {
    if (!confirmRemovePatient) return;
    setError(null);
    setRemovingFromScreen(true);
    try {
      await removePatientFromMyScreen(user.uid, confirmRemovePatient.id);
      onNotify(t.deletedToast);
      setConfirmRemovePatient(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t.errorGeneric);
    } finally {
      setRemovingFromScreen(false);
    }
  };

  const handleCopyHn = async (key: string, hospital: string, hn: string) => {
    try {
      await navigator.clipboard.writeText(hn);
      setCopiedHnKey(key);
      onNotify(`${t.hnLabel} ${hospital}: ${hn}`);
      setTimeout(() => setCopiedHnKey((prev) => (prev === key ? null : prev)), 2200);
    } catch {
      setError(t.copyFailedToast);
    }
  };

  const handleStartAddHospital = (patientId: string) => {
    setError(null);
    setEditingHospitalTarget({ patientId, recordId: null });
    setHospitalNameDraft('');
    setHospitalHnDraft('');
  };

  const handleStartEditHospital = (patientId: string, rec: PatientHospitalRecord) => {
    setError(null);
    setEditingHospitalTarget({
      patientId,
      recordId: rec.id.startsWith('derived_') ? null : rec.id,
    });
    setHospitalNameDraft(rec.hospital);
    setHospitalHnDraft(rec.hn);
  };

  const handleSaveHospitalRecord = async () => {
    if (!editingHospitalTarget) return;
    const hospital = hospitalNameDraft.trim();
    if (!hospital) {
      setError(t.requiredFieldNotice);
      return;
    }
    setError(null);
    setSavingHospital(true);
    try {
      await upsertPatientHospitalRecord(
        user.uid,
        editingHospitalTarget.patientId,
        hospital,
        hospitalHnDraft,
        {
          allowEmptyHnOverwrite: true,
          existingDocId: editingHospitalTarget.recordId ?? undefined,
        },
      );
      setEditingHospitalTarget(null);
      setHospitalNameDraft('');
      setHospitalHnDraft('');
      onNotify(t.savedToast);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t.errorGeneric);
    } finally {
      setSavingHospital(false);
    }
  };

  const handleDeleteHospitalRecord = async (patientId: string, rec: PatientHospitalRecord) => {
    if (rec.id.startsWith('derived_')) return;
    setError(null);
    try {
      await deletePatientHospitalRecord(patientId, rec.id);
      onNotify(t.deletedToast);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t.errorGeneric);
    }
  };

  const handleConfirmPermanentDelete = async () => {
    if (!confirmPermanentDelete) return;
    if (confirmPermanentDelete.ownerUid !== user.uid) {
      setError(t.errorGeneric);
      return;
    }
    setError(null);
    setDeletingPermanently(true);
    try {
      await permanentlyDeletePatientProfile(user.uid, confirmPermanentDelete);
      onNotify(t.deletedToast);
      setConfirmPermanentDelete(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t.errorGeneric);
    } finally {
      setDeletingPermanently(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.managerTitle}
    >
      <div className="bg-[#FDFBF7] border border-[#A3E4D7]/60 rounded-[24px] w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Clean Header */}
        <div className="px-5 py-4 bg-white border-b border-[#1ABC9C]/15 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-[#E8F8F5] text-[#16A085] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-heading text-base sm:text-lg font-bold text-[#008080] leading-tight whitespace-nowrap">
                {t.managerTitle}
              </h2>
              <p className="text-xs text-[#636E72] truncate">
                {user.displayName || user.email || 'โหมดลิงก์เชิญ'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onSignOut}
              title={t.signOut}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-[#E74C3C] hover:bg-[#FFF0F0] border border-[#FF6B6B]/30 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">{t.signOut}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.closeBtn}
              className="p-2 text-[#636E72] hover:text-[#2D3436] hover:bg-[#FDFBF7] rounded-xl transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 sm:px-6 pt-3 pb-0 bg-white border-b border-[#1ABC9C]/15 flex items-center gap-4 sm:gap-6 shrink-0 overflow-x-auto">
          {(
            [
              { id: 'manage', label: `${t.tabMyPatients} (${patients.length})`, icon: Users },
              { id: 'create', label: 'สแกนใบนัด/ใบยา', icon: ScanText },
              { id: 'join', label: 'รหัสเชิญ', icon: KeyRound },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setError(null);
                }}
                className={`font-heading inline-flex items-center gap-1.5 pb-3 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-[#1ABC9C] text-[#008080]'
                    : 'border-transparent text-[#636E72] hover:text-[#2D3436]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
          {error && (
            <div
              role="alert"
              className="p-3.5 text-sm text-[#E74C3C] bg-[#FFF0F0] border border-[#FF6B6B]/40 rounded-2xl"
            >
              {error}
            </div>
          )}

          {/* TAB 1: Manage Existing Patients + Compact Single-Button Language Switcher */}
          {tab === 'manage' && (
            <div className="space-y-4">
              {/* Compact Language Setting Bar (1 button dropdown instead of bulky 6-button grid) */}
              <div className="bg-white border border-[#A3E4D7]/55 rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-[#E8F8F5] text-[#16A085] flex items-center justify-center shrink-0">
                    <Globe className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-heading text-xs sm:text-sm font-semibold text-[#2D3436] leading-tight">
                      ภาษาในแอป
                    </h3>
                    <p className="text-[11px] text-[#636E72] truncate">
                      กดปุ่มเพื่อเลือกภาษาเมนูและปฏิทิน
                    </p>
                  </div>
                </div>
                <div className="shrink-0">
                  <LanguageSwitcher variant="dropdown" />
                </div>
              </div>

              {patients.length === 0 ? (
                <div className="py-10 text-center border border-slate-200 rounded-xl bg-slate-50/50 px-6">
                  <p className="text-sm font-semibold text-slate-800">{t.welcomeTitle}</p>
                  <p className="text-xs text-slate-500 mt-1 mb-4">{t.welcomeDesc}</p>
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenImportSlip();
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <ScanText className="w-3.5 h-3.5" />
                      {t.importSlip}
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('join')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      {t.joinByCodeBtn}
                    </button>
                  </div>
                </div>
              ) : (
                patients.map((patient) => {
                  const isOwner = patient.ownerUid === user.uid;
                  const isEditingNick = editingNicknameId === patient.id;
                  const isEditingOwner = editingOwnerProfileId === patient.id;
                  const members = membersByPatient[patient.id];
                  const altNames = patient.altNames ?? [];
                  const altDraft = altNameDraftByPatient[patient.id] || '';
                  const isSavingAlt = savingAltNamesId === patient.id;

                  const isDetailsExpanded = Boolean(expandedDetailsByPatient[patient.id]) || isEditingNick || isEditingOwner;
                  const primaryHN = patient.hospitalRecords.find((r) => r.hn.trim())?.hn.trim() || '';

                  return (
                    <div
                      key={patient.id}
                      className="cozy-card p-4 sm:p-5 bg-white space-y-3.5"
                    >
                      {/* Clean Card Headline & Role Pill */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-heading text-lg font-bold text-[#2D3436] leading-snug">
                            {patient.nickname ? patient.nickname : patient.fullName}
                          </h3>
                          {patient.nickname && (
                            <p className="text-xs text-[#636E72] mt-0.5 truncate">
                              {patient.fullName}
                            </p>
                          )}
                          {(primaryHN || patient.notes) && (
                            <p className="text-xs text-[#636E72] mt-1 font-mono tabular-nums">
                              {primaryHN ? (/^hn/i.test(primaryHN) ? primaryHN : `HN ${primaryHN}`) : ''}
                              {primaryHN && patient.notes ? ' · ' : ''}
                              {patient.notes ? <span className="font-sans">{patient.notes}</span> : null}
                            </p>
                          )}
                        </div>
                        <span
                          className={`text-[11px] font-semibold px-2.5 py-1 rounded-full whitespace-nowrap shrink-0 ${
                            isOwner
                              ? 'bg-[#E8F8F5] text-[#008080]'
                              : 'bg-sky-50 text-sky-700'
                          }`}
                        >
                          {isOwner ? t.ownerBadge : t.sharedBadge}
                        </span>
                      </div>

                      {/* Clean 3-Button Primary Actions */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectPatient(patient.id);
                            onClose();
                            onOpenImportSlip();
                          }}
                          className="cozy-btn-coral inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer"
                        >
                          <ScanText className="w-3.5 h-3.5 shrink-0" />
                          สแกนใบนัด
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenAddMedication(patient.id);
                          }}
                          className="cozy-btn-mint inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer"
                        >
                          <Pill className="w-3.5 h-3.5 shrink-0" />
                          สแกนใบยา
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectPatient(patient.id);
                            onClose();
                          }}
                          className="col-span-2 sm:col-span-1 px-3 py-2 text-xs font-semibold text-[#008080] bg-[#E8F8F5] hover:bg-[#D1F2EB] border border-[#A3E4D7] rounded-2xl transition-colors whitespace-nowrap cursor-pointer font-heading"
                        >
                          ดูตารางนัด
                        </button>
                      </div>

                      {/* Collapsible Advanced Settings (Nickname, Aliases, Hospitals/HN, Caregivers) */}
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedDetailsByPatient((prev) => ({
                            ...prev,
                            [patient.id]: !isDetailsExpanded,
                          }))
                        }
                        className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-[#FDFBF7] hover:bg-[#E8F8F5]/70 border border-[#A3E4D7]/45 text-xs font-semibold text-[#008080] transition-colors cursor-pointer"
                      >
                        <span className="font-heading">
                          ตั้งค่าเพิ่มเติม (ชื่อเล่น · ภาษาอื่น · รพ. · ผู้ดูแล)
                        </span>
                        {isDetailsExpanded ? (
                          <ChevronUp className="w-4 h-4 shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 shrink-0" />
                        )}
                      </button>

                      {isDetailsExpanded && (
                        <div className="space-y-3 pt-1">
                      {/* Per-user Nickname Section */}
                      <div className="pt-3 border-t border-slate-100">
                        {isEditingNick ? (
                          <div className="space-y-2">
                            <label className="block text-xs font-semibold text-slate-700">
                              {t.yourNicknameLabel}
                            </label>
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                maxLength={LIMITS.NICKNAME_MAX}
                                value={nicknameDraft}
                                onChange={(e) => setNicknameDraft(e.target.value)}
                                placeholder={t.nicknamePlaceholder}
                                className="flex-1 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                              />
                              <button
                                type="button"
                                disabled={savingNickname}
                                onClick={() => void handleSaveNickname(patient.id)}
                                className="px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                              >
                                {savingNickname ? t.savingBtn : t.saveNicknameBtn}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingNicknameId(null)}
                                className="px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                              >
                                {t.cancelBtn}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <div className="text-slate-600">
                              <span className="font-medium text-slate-500">
                                {t.yourNicknameLabel}:{' '}
                              </span>
                              <span className="font-semibold text-slate-900">
                                {patient.nickname || '—'}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingNicknameId(patient.id);
                                setNicknameDraft(patient.nickname);
                              }}
                              className="inline-flex items-center gap-1 text-teal-700 hover:text-teal-900 font-semibold whitespace-nowrap cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              {t.editBtn}
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Multi-language Alternative Names / Aliases Section */}
                      <div className="pt-3 border-t border-slate-100 space-y-2.5">
                        <div>
                          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                            <Languages className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                            <span>
                              {t.altNamesTitle}{' '}
                              <span className="font-mono text-slate-400 tabular-nums">
                                ({altNames.length}/{LIMITS.ALT_NAMES_MAX})
                              </span>
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                            {t.altNamesDesc}
                          </p>
                        </div>

                        {altNames.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {altNames.map((alias) => (
                              <span
                                key={alias}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-800 bg-slate-100 border border-slate-200 rounded-md"
                              >
                                <span>{alias}</span>
                                <button
                                  type="button"
                                  disabled={isSavingAlt}
                                  onClick={() => void handleRemoveAltName(patient, alias)}
                                  aria-label={`${t.deleteBtn} ${alias}`}
                                  className="text-slate-400 hover:text-rose-600 transition-colors cursor-pointer disabled:opacity-40"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </span>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-400">{t.altNamesEmpty}</p>
                        )}

                        {altNames.length < LIMITS.ALT_NAMES_MAX ? (
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              maxLength={LIMITS.PATIENT_FULL_NAME_MAX}
                              value={altDraft}
                              onChange={(e) =>
                                setAltNameDraftByPatient((prev) => ({
                                  ...prev,
                                  [patient.id]: e.target.value,
                                }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  void handleAddAltName(patient);
                                }
                              }}
                              placeholder={t.altNamesPlaceholder}
                              className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600"
                            />
                            <button
                              type="button"
                              disabled={isSavingAlt || !altDraft.trim()}
                              onClick={() => void handleAddAltName(patient)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              {isSavingAlt ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <Plus className="w-3 h-3" />
                              )}
                              {t.addAltNameBtn}
                            </button>
                          </div>
                        ) : (
                          <p className="text-[11px] text-amber-700">{t.altNamesLimitReached}</p>
                        )}
                      </div>

                      {/* Multi-Hospital & Per-Hospital HN History */}
                      <div className="pt-3 border-t border-slate-100 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                            <Building2 className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                            <span>
                              {t.hospitalsHistoryTitle}{' '}
                              <span className="font-mono text-slate-400 tabular-nums">
                                ({patient.hospitalRecords.length})
                              </span>
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleStartAddHospital(patient.id)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-900 whitespace-nowrap cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            {t.addHospitalBtn}
                          </button>
                        </div>

                        {patient.hospitalRecords.length === 0 ? (
                          <p className="text-xs text-slate-500">{t.hospitalsHistoryEmpty}</p>
                        ) : (
                          <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg bg-slate-50/50">
                            {patient.hospitalRecords.map((rec) => {
                              const copyKey = `${patient.id}_${rec.id}`;
                              return (
                                <div
                                  key={rec.id}
                                  className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                                >
                                  <div className="min-w-0 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                    <span className="font-semibold text-slate-900">
                                      {rec.hospital}
                                    </span>
                                    <span aria-hidden="true" className="text-slate-300">
                                      ·
                                    </span>
                                    {rec.hn ? (
                                      <span className="font-mono font-semibold text-teal-800 tabular-nums">
                                        {/^hn/i.test(rec.hn) ? rec.hn : `${t.hnLabel} ${rec.hn}`}
                                      </span>
                                    ) : (
                                      <span className="text-slate-400">—</span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    {rec.hn && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          void handleCopyHn(copyKey, rec.hospital, rec.hn)
                                        }
                                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-white border border-slate-200 rounded transition-colors whitespace-nowrap cursor-pointer"
                                      >
                                        {copiedHnKey === copyKey ? (
                                          <Check className="w-3 h-3 text-emerald-600" />
                                        ) : (
                                          <Copy className="w-3 h-3" />
                                        )}
                                        {t.hnLabel}
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => handleStartEditHospital(patient.id, rec)}
                                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-teal-800 hover:bg-teal-50 rounded transition-colors whitespace-nowrap cursor-pointer"
                                    >
                                      <Edit3 className="w-3 h-3" />
                                      {t.editBtn}
                                    </button>
                                    {!rec.id.startsWith('derived_') && (
                                      <button
                                        type="button"
                                        title={`${t.deleteBtn} ${rec.hospital}`}
                                        onClick={() =>
                                          void handleDeleteHospitalRecord(patient.id, rec)
                                        }
                                        className="p-1 text-slate-400 hover:text-rose-700 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {editingHospitalTarget?.patientId === patient.id && (
                          <div className="bg-teal-50/50 border border-teal-200 rounded-lg p-3 space-y-2.5">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <div>
                                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                                  {t.hospitalLabel}
                                </label>
                                <input
                                  type="text"
                                  maxLength={LIMITS.HOSPITAL_MAX}
                                  value={hospitalNameDraft}
                                  onChange={(e) => setHospitalNameDraft(e.target.value)}
                                  placeholder={t.hospitalNameInputPlaceholder}
                                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                                  {t.hnLabel}
                                </label>
                                <input
                                  type="text"
                                  maxLength={LIMITS.PATIENT_HN_MAX}
                                  value={hospitalHnDraft}
                                  onChange={(e) => setHospitalHnDraft(e.target.value)}
                                  placeholder={t.hnInputPlaceholder}
                                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600"
                                />
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={savingHospital}
                                onClick={() => void handleSaveHospitalRecord()}
                                className="px-3 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                              >
                                {savingHospital ? t.savingBtn : t.saveProfileBtn}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingHospitalTarget(null)}
                                className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-white rounded-md transition-colors whitespace-nowrap cursor-pointer"
                              >
                                {t.cancelBtn}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Caregivers (max 5 per patient) */}
                      <div className="pt-3 border-t border-slate-100">
                        <CaregiverManagerSection
                          patientId={patient.id}
                          currentUid={user.uid}
                          caregivers={patient.caregivers}
                          onNotify={onNotify}
                          onContactCaregiver={(cg) =>
                            onOpenCaregiverContact?.(
                              cg,
                              patient.id,
                              formatPatientDisplay(patient),
                            )
                          }
                        />
                      </div>
                        </div>
                      )}

                      {/* Share Code + Direct LINE Guest Invite Link + Members */}
                      <div className="pt-3 border-t border-slate-100 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs text-slate-500">{t.shareCodeLabel}:</span>
                            <code className="px-2.5 py-1 bg-slate-100 text-slate-900 font-mono text-xs font-bold tracking-widest rounded-md select-all">
                              {patient.shareCode}
                            </code>
                            <button
                              type="button"
                              onClick={() => void handleCopyShareCode(patient)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                            >
                              {copiedCodeId === patient.id ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              {t.copyShareCodeBtn}
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => void handleToggleMembers(patient.id)}
                            className="text-xs font-medium text-slate-600 hover:text-slate-900 underline underline-offset-2 cursor-pointer"
                          >
                            {expandedMembersId === patient.id ? t.hideMembersBtn : t.viewMembersBtn}
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 bg-emerald-50/70 border border-emerald-200 rounded-lg px-3 py-2">
                          <span className="text-xs text-emerald-900 font-medium">
                            ส่งให้ครอบครัวกดถ่ายรูปใบนัด/ใบยาได้เลย (ไม่ต้องล็อกอิน):
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5 ml-auto">
                            <button
                              type="button"
                              onClick={() => void handleCopyInviteLink(patient)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-emerald-900 bg-white hover:bg-emerald-100 border border-emerald-300 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                            >
                              {copiedLinkId === patient.id ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                                  คัดลอกลิงก์แล้ว
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  คัดลอกลิงก์
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleShareLineInvite(patient, 'scan')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-[#06C755] hover:bg-emerald-600 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <Share2 className="w-3.5 h-3.5" />
                              ส่งลิงก์ใบนัด (LINE)
                            </button>
                            <button
                              type="button"
                              onClick={() => handleShareLineInvite(patient, 'scan-med')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <Pill className="w-3.5 h-3.5" />
                              ส่งลิงก์ใบยา (LINE)
                            </button>
                          </div>
                        </div>
                      </div>

                      {expandedMembersId === patient.id && (
                        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1.5">
                          {loadingMembersId === patient.id ? (
                            <p className="text-xs text-slate-500">{t.loadingPatients}</p>
                          ) : !members || members.length === 0 ? (
                            <p className="text-xs text-slate-500">—</p>
                          ) : (
                            members.map((m) => (
                              <div
                                key={m.uid}
                                className="flex items-center justify-between text-xs text-slate-700"
                              >
                                <span className="font-medium">{m.displayName}</span>
                                <span className="text-slate-500">
                                  {m.role === 'owner' ? t.ownerBadge : t.sharedBadge}
                                </span>
                              </div>
                            ))
                          )}
                        </div>
                      )}

                      {/* Owner-only edit full name & notes (inline right above action footer) */}
                      {isOwner && isEditingOwner && (
                        <div className="pt-3 border-t border-slate-100 bg-teal-50/40 rounded-lg p-3.5 space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1">
                                {t.primaryNameLabel}
                              </label>
                              <input
                                type="text"
                                autoFocus
                                maxLength={LIMITS.PATIENT_FULL_NAME_MAX}
                                value={ownerFullNameDraft}
                                onChange={(e) => setOwnerFullNameDraft(e.target.value)}
                                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1">
                                {t.patientNotesLabel}
                              </label>
                              <input
                                type="text"
                                maxLength={LIMITS.PATIENT_NOTES_MAX}
                                value={ownerNotesDraft}
                                onChange={(e) => setOwnerNotesDraft(e.target.value)}
                                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                              />
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={savingOwnerProfile}
                              onClick={() => void handleSaveOwnerProfile(patient.id)}
                              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                            >
                              {savingOwnerProfile ? t.savingBtn : t.saveProfileBtn}
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingOwnerProfileId(null)}
                              className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                            >
                              {t.cancelBtn}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Ownership-strict Action Footer */}
                      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                        {isOwner ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                if (isEditingOwner) {
                                  setEditingOwnerProfileId(null);
                                } else {
                                  setEditingOwnerProfileId(patient.id);
                                  setOwnerFullNameDraft(patient.fullName);
                                  setOwnerNotesDraft(patient.notes);
                                }
                              }}
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              {t.editProfileBtn}
                            </button>

                            <button
                              type="button"
                              onClick={() => setConfirmPermanentDelete(patient)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              {t.permanentDeleteBtn}
                            </button>
                          </>
                        ) : (
                          <>
                            <span className="text-[11px] text-slate-500">{t.sharedBadge}</span>
                            <button
                              type="button"
                              onClick={() => setConfirmRemovePatient(patient)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <UserMinus className="w-3.5 h-3.5" />
                              {t.removeFromMyScreenBtn}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* TAB 2: Import Slip + Manual Profile Create */}
          {tab === 'create' && (
            <div className="space-y-5">
              {isGuest ? (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 text-center space-y-3">
                  <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-slate-900">
                      โหมดลิงก์เชิญไม่สามารถเพิ่มผู้ป่วยใหม่ได้
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed max-w-md mx-auto">
                      คุณสามารถอัปโหลดใบนัด แก้ไขนัดหมาย และดู/เพิ่มยาของผู้ป่วยที่ได้รับแชร์ได้เลยครับ หากต้องการเพิ่มโปรไฟล์ผู้ป่วยคนใหม่ กรุณาเข้าสู่ระบบด้วย Google ก่อน
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => void handleUpgradeGoogle()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      เข้าสู่ระบบด้วย Google
                    </button>
                    {patients.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenImportSlip();
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-teal-800 bg-white hover:bg-teal-50 border border-teal-300 rounded-lg transition-colors cursor-pointer"
                      >
                        <ScanText className="w-3.5 h-3.5" />
                        อัปโหลดใบนัดให้ผู้ป่วยที่มีอยู่
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <>
              <div className="bg-[#E8F8F5] border border-[#A3E4D7] rounded-2xl p-5 space-y-4">
                <div className="space-y-1">
                  <h3 className="font-heading text-base font-bold text-[#008080]">
                    สแกนใบนัด / ใบยาด้วย AI
                  </h3>
                  <p className="text-xs text-[#636E72] leading-relaxed">{t.scanPromptDesc}</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenImportSlip();
                    }}
                    className="cozy-btn-coral inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold whitespace-nowrap cursor-pointer"
                  >
                    <ScanText className="w-4 h-4 shrink-0" />
                    สแกนใบนัด
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAddMedication(patients[0]?.id || '');
                    }}
                    className="cozy-btn-mint inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold whitespace-nowrap cursor-pointer"
                  >
                    <Pill className="w-4 h-4 shrink-0" />
                    สแกนใบยา/ซองยา
                  </button>
                </div>
              </div>

              <div className="relative py-1">
                <div className="absolute inset-0 flex items-center" aria-hidden="true">
                  <div className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center">
                  <span className="bg-white px-3 text-xs text-slate-400">
                    {t.createManualTitle}
                  </span>
                </div>
              </div>

              <form onSubmit={handleCreatePatient} className="space-y-4">
                <div>
                  <label
                    htmlFor="new-patient-fullname"
                    className="block text-sm font-semibold text-slate-800 mb-1.5"
                  >
                    {t.primaryNameLabel} <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="new-patient-fullname"
                    type="text"
                    required
                    maxLength={LIMITS.PATIENT_FULL_NAME_MAX}
                    value={newFullName}
                    onChange={(e) => setNewFullName(e.target.value)}
                    placeholder={t.newPatientFullNamePlaceholder}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-patient-nickname"
                    className="block text-sm font-semibold text-slate-800 mb-1.5"
                  >
                    {t.yourNicknameLabel}
                  </label>
                  <input
                    id="new-patient-nickname"
                    type="text"
                    maxLength={LIMITS.NICKNAME_MAX}
                    value={newNickname}
                    onChange={(e) => setNewNickname(e.target.value)}
                    placeholder={t.nicknamePlaceholder}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-patient-notes"
                    className="block text-sm font-semibold text-slate-800 mb-1.5"
                  >
                    {t.patientNotesLabel}
                  </label>
                  <input
                    id="new-patient-notes"
                    type="text"
                    maxLength={LIMITS.PATIENT_NOTES_MAX}
                    value={newNotes}
                    onChange={(e) => setNewNotes(e.target.value)}
                    placeholder={t.patientNotesPlaceholder}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={creating || !newFullName.trim()}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {creating ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <UserPlus className="w-4 h-4" />
                    )}
                    {creating ? t.creatingBtn : t.createManualSubmitBtn}
                  </button>
                </div>
              </form>
                </>
              )}
            </div>
          )}

          {/* TAB 3: Join via Share Code */}
          {tab === 'join' && (
            <form onSubmit={handleJoinByCode} className="space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-xs text-slate-600 leading-relaxed">
                {t.joinCodeDesc}
              </div>

              <div>
                <label
                  htmlFor="join-share-code"
                  className="block text-sm font-semibold text-slate-800 mb-1.5"
                >
                  {t.joinCodeInputLabel} <span className="text-rose-600">*</span>
                </label>
                <input
                  id="join-share-code"
                  type="text"
                  required
                  maxLength={12}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder={t.joinCodeInputPlaceholder}
                  className="w-full px-3.5 py-2.5 text-sm font-mono uppercase tracking-widest bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <div>
                <label
                  htmlFor="join-nickname"
                  className="block text-sm font-semibold text-slate-800 mb-1.5"
                >
                  {t.joinNicknameLabel}
                </label>
                <input
                  id="join-nickname"
                  type="text"
                  maxLength={LIMITS.NICKNAME_MAX}
                  value={joinNickname}
                  onChange={(e) => setJoinNickname(e.target.value)}
                  placeholder={t.nicknamePlaceholder}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={joining || joinCode.trim().length < 6}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  {joining ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <KeyRound className="w-4 h-4" />
                  )}
                  {joining ? t.joiningBtn : t.joinSubmitBtn}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Confirmation Dialog 1: Remove from my screen (Joined Member) */}
      {confirmRemovePatient && (
        <div
          className="fixed inset-0 z-60 bg-slate-900/50 flex items-center justify-center p-4"
          role="alertdialog"
          aria-modal="true"
          aria-label={t.removeFromMyScreenBtn}
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              {t.removeFromMyScreenBtn}: {formatPatientDisplay(confirmRemovePatient)}
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">{t.removeFromMyScreenConfirm}</p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={removingFromScreen}
                onClick={() => setConfirmRemovePatient(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg cursor-pointer"
              >
                {t.cancelBtn}
              </button>
              <button
                type="button"
                disabled={removingFromScreen}
                onClick={() => void handleConfirmRemoveFromScreen()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-lg cursor-pointer"
              >
                {removingFromScreen && <Loader2 className="w-4 h-4 animate-spin" />}
                {t.removeFromMyScreenBtn}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog 2: Permanent Delete Patient Profile (Owner ONLY) */}
      {confirmPermanentDelete && (
        <div
          className="fixed inset-0 z-60 bg-slate-900/60 flex items-center justify-center p-4"
          role="alertdialog"
          aria-modal="true"
          aria-label={t.permanentDeleteBtn}
        >
          <div className="bg-white border border-rose-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {t.permanentDeleteBtn}: {formatPatientDisplay(confirmPermanentDelete)}
                </h3>
                <p className="text-sm text-rose-800 font-medium leading-relaxed mt-2">
                  {t.permanentDeleteWarning}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={deletingPermanently}
                onClick={() => setConfirmPermanentDelete(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg cursor-pointer"
              >
                {t.cancelBtn}
              </button>
              <button
                type="button"
                disabled={deletingPermanently}
                onClick={() => void handleConfirmPermanentDelete()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-60 rounded-lg cursor-pointer"
              >
                {deletingPermanently && <Loader2 className="w-4 h-4 animate-spin" />}
                {deletingPermanently ? t.deleting : t.permanentDeleteConfirmBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
