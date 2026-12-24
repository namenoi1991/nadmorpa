import React, { useRef, useState } from 'react';
import {
  Contact,
  Edit3,
  Loader2,
  MessageCircle,
  Phone,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import {
  CAREGIVER_COLORS,
  Caregiver,
  getCaregiverColorTheme,
  MAX_CAREGIVERS_PER_PATIENT,
} from '../types/appointment';
import {
  createPatientCaregiver,
  deletePatientCaregiver,
  updatePatientCaregiver,
} from '../services/firestoreService';
import { LIMITS } from '../utils/validation';
import { useLanguage } from '../i18n/LanguageContext';
import { getCaregiverSyncT } from '../i18n/caregiverSyncTranslations';

interface ContactPickerEntry {
  name?: string[];
  tel?: string[];
}

interface NavigatorWithContacts extends Navigator {
  contacts?: {
    select: (
      properties: string[],
      options?: { multiple?: boolean },
    ) => Promise<ContactPickerEntry[]>;
  };
}

interface CaregiverManagerSectionProps {
  patientId: string;
  currentUid: string;
  caregivers: Caregiver[];
  onNotify?: (msg: string) => void;
  onContactCaregiver?: (caregiver: Caregiver) => void;
  onCaregiverCreated?: (caregiver: Caregiver) => void;
  compact?: boolean;
}

export const CaregiverManagerSection: React.FC<CaregiverManagerSectionProps> = ({
  patientId,
  currentUid,
  caregivers,
  onNotify,
  onContactCaregiver,
  onCaregiverCreated,
  compact = false,
}) => {
  const { lang, t } = useLanguage();
  const ct = getCaregiverSyncT(lang);

  const phoneInputRef = useRef<HTMLInputElement>(null);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState('');
  const [phoneDraft, setPhoneDraft] = useState('');
  const [lineDraft, setLineDraft] = useState('');
  const [colorDraft, setColorDraft] = useState<number>(0);

  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [inlineNotice, setInlineNotice] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const canAddMore = caregivers.length < MAX_CAREGIVERS_PER_PATIENT;

  const openAddForm = () => {
    setFormError(null);
    setInlineNotice(null);
    setEditingId(null);
    setNameDraft('');
    setPhoneDraft('');
    setLineDraft('');
    const used = new Set(caregivers.map((c) => c.colorIndex));
    let nextColor = 0;
    for (let i = 0; i < CAREGIVER_COLORS.length; i++) {
      if (!used.has(i)) {
        nextColor = i;
        break;
      }
    }
    setColorDraft(nextColor);
    setIsFormOpen(true);
  };

  const openEditForm = (cg: Caregiver) => {
    setFormError(null);
    setInlineNotice(null);
    setEditingId(cg.id);
    setNameDraft(cg.name);
    setPhoneDraft(cg.phone);
    setLineDraft(cg.lineContact);
    setColorDraft(cg.colorIndex);
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingId(null);
    setFormError(null);
    setInlineNotice(null);
  };

  const handlePickFromContacts = async () => {
    setInlineNotice(null);
    const nav = navigator as NavigatorWithContacts;
    const supported =
      typeof window !== 'undefined' &&
      'ContactsManager' in window &&
      typeof nav.contacts?.select === 'function';

    if (!supported || !nav.contacts) {
      setInlineNotice(ct.contactPickerUnsupported);
      phoneInputRef.current?.focus();
      return;
    }

    try {
      const selected = await nav.contacts.select(['name', 'tel'], { multiple: false });
      const first = selected?.[0];
      if (!first) return;

      const tel = first.tel?.[0]?.trim() || '';
      const pickedName = first.name?.[0]?.trim() || '';

      if (!tel) {
        setInlineNotice(ct.contactPickerNoPhone);
        phoneInputRef.current?.focus();
        return;
      }

      setPhoneDraft(tel.slice(0, LIMITS.CAREGIVER_PHONE_MAX));
      if (!nameDraft.trim() && pickedName) {
        setNameDraft(pickedName.slice(0, LIMITS.CAREGIVER_NAME_MAX));
      }
    } catch {
      // User cancelled or picker blocked inside iframe — gracefully focus phone input
      setInlineNotice(ct.contactPickerUnsupported);
      phoneInputRef.current?.focus();
    }
  };

  const handleSave = async () => {
    setFormError(null);
    const trimmedName = nameDraft.trim();
    if (!trimmedName) {
      setFormError(t.requiredFieldNotice);
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await updatePatientCaregiver(currentUid, patientId, editingId, {
          name: trimmedName,
          phone: phoneDraft,
          lineContact: lineDraft,
          colorIndex: colorDraft,
        });
      } else {
        const created = await createPatientCaregiver(
          currentUid,
          patientId,
          {
            name: trimmedName,
            phone: phoneDraft,
            lineContact: lineDraft,
            colorIndex: colorDraft,
          },
          caregivers,
        );
        onCaregiverCreated?.(created);
      }
      onNotify?.(ct.caregiverSavedToast);
      closeForm();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : t.errorGeneric);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (caregiverId: string) => {
    setDeletingId(caregiverId);
    setFormError(null);
    try {
      await deletePatientCaregiver(patientId, caregiverId);
      setConfirmDeleteId(null);
      if (editingId === caregiverId) closeForm();
      onNotify?.(ct.caregiverDeletedToast);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : t.errorGeneric);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-2.5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <Users className="w-3.5 h-3.5 text-teal-700 shrink-0" />
            <span>
              {ct.caregiversTitle}{' '}
              <span className="font-mono text-slate-400 tabular-nums">
                ({caregivers.length}/{MAX_CAREGIVERS_PER_PATIENT})
              </span>
            </span>
          </div>
          {!compact && (
            <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
              {ct.caregiversSubtitle}
            </p>
          )}
        </div>

        {canAddMore && !isFormOpen && (
          <button
            type="button"
            onClick={openAddForm}
            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-900 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {ct.addCaregiverBtn}
          </button>
        )}
      </div>

      {/* Caregiver List */}
      {caregivers.length === 0 ? (
        !isFormOpen && <p className="text-xs text-slate-500">{ct.caregiversEmpty}</p>
      ) : (
        <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg bg-slate-50/50">
          {caregivers.map((cg) => {
            const theme = getCaregiverColorTheme(cg.colorIndex);
            const isDeleting = deletingId === cg.id;
            const isConfirming = confirmDeleteId === cg.id;

            return (
              <div
                key={cg.id}
                className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <button
                    type="button"
                    onClick={() => onContactCaregiver?.(cg)}
                    className={`inline-flex items-center gap-1.5 font-semibold ${theme.textClass} ${
                      onContactCaregiver ? 'hover:underline cursor-pointer' : ''
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`w-2 h-2 rounded-full shrink-0 ${theme.dotClass}`}
                    />
                    <span>{cg.name}</span>
                  </button>

                  {cg.phone && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-600 font-mono tabular-nums">
                      <Phone className="w-3 h-3 text-slate-400" />
                      {cg.phone}
                    </span>
                  )}

                  {cg.lineContact && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700">
                      <MessageCircle className="w-3 h-3" />
                      LINE
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {isConfirming ? (
                    <>
                      <span className="text-[11px] font-medium text-rose-700">
                        {ct.caregiverDeleteConfirm}
                      </span>
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => void handleDelete(cg.id)}
                        className="px-2 py-0.5 text-[11px] font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 rounded transition-colors cursor-pointer"
                      >
                        {isDeleting ? t.deleting : t.confirmDeleteBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-200 rounded transition-colors cursor-pointer"
                      >
                        {t.cancelBtn}
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => openEditForm(cg)}
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-teal-800 hover:bg-teal-50 rounded transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" />
                        {t.editBtn}
                      </button>
                      <button
                        type="button"
                        title={`${t.deleteBtn} ${cg.name}`}
                        onClick={() => setConfirmDeleteId(cg.id)}
                        className="p-1 text-slate-400 hover:text-rose-700 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!canAddMore && !isFormOpen && (
        <p className="text-[11px] text-amber-700">{ct.caregiversLimitReached}</p>
      )}

      {/* Inline Add / Edit Form */}
      {isFormOpen && (
        <div className="bg-teal-50/50 border border-teal-200 rounded-lg p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs font-bold text-slate-900">
              {editingId ? ct.editCaregiverTitle : ct.newCaregiverTitle}
            </h4>
            {/* Color picker */}
            <div className="flex items-center gap-1.5" role="radiogroup" aria-label={ct.caregiverColorLabel}>
              {CAREGIVER_COLORS.map((c, idx) => (
                <button
                  key={c.colorHex}
                  type="button"
                  onClick={() => setColorDraft(idx)}
                  aria-label={`${ct.caregiverColorLabel} ${idx + 1}`}
                  className={`w-4 h-4 rounded-full transition-transform cursor-pointer ${c.dotClass} ${
                    colorDraft === idx ? 'ring-2 ring-offset-1 ring-slate-900 scale-110' : 'opacity-65 hover:opacity-100'
                  }`}
                />
              ))}
            </div>
          </div>

          {formError && (
            <p role="alert" className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-2.5 py-1.5">
              {formError}
            </p>
          )}

          {/* Nickname */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              {ct.caregiverNameLabel} *
            </label>
            <input
              type="text"
              maxLength={LIMITS.CAREGIVER_NAME_MAX}
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              placeholder={ct.caregiverNamePlaceholder}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          {/* Phone + Contact Picker API */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1">
              <label className="text-[11px] font-semibold text-slate-700">
                {ct.caregiverPhoneLabel}
              </label>
              <button
                type="button"
                onClick={() => void handlePickFromContacts()}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:text-teal-900 whitespace-nowrap cursor-pointer"
              >
                <Contact className="w-3 h-3" />
                {ct.pickFromContactsBtn}
              </button>
            </div>
            <input
              ref={phoneInputRef}
              type="tel"
              maxLength={LIMITS.CAREGIVER_PHONE_MAX}
              value={phoneDraft}
              onChange={(e) => setPhoneDraft(e.target.value)}
              placeholder={ct.caregiverPhonePlaceholder}
              className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
            {inlineNotice && (
              <p className="text-[11px] text-amber-700 mt-1 leading-snug">{inlineNotice}</p>
            )}
          </div>

          {/* LINE Contact */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              {ct.caregiverLineLabel}
            </label>
            <input
              type="text"
              maxLength={LIMITS.CAREGIVER_LINE_MAX}
              value={lineDraft}
              onChange={(e) => setLineDraft(e.target.value)}
              placeholder={ct.caregiverLinePlaceholder}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
            <p className="text-[11px] text-slate-500 mt-1 leading-snug">
              {ct.caregiverLineHelper}
            </p>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 pt-0.5">
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              {saving && <Loader2 className="w-3 h-3 animate-spin" />}
              {saving ? t.savingBtn : ct.caregiverSaveBtn}
            </button>
            <button
              type="button"
              onClick={closeForm}
              className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-white rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              {t.cancelBtn}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
