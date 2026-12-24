import React, { useState } from 'react';
import {
  Check,
  Copy,
  KeyRound,
  Pill,
  ScanText,
  Settings2,
} from 'lucide-react';
import {
  formatPatientShortName,
  PatientView,
} from '../types/appointment';
import { useLanguage } from '../i18n/LanguageContext';
import { getMedT } from '../i18n/medicationTranslations';

interface PatientBarProps {
  patients: PatientView[];
  selectedPatientId: 'all' | string;
  currentUid: string;
  onSelectPatient: (id: 'all' | string) => void;
  onOpenImportSlip: () => void;
  onOpenAddMedication: (patientId?: string) => void;
  onOpenMedicationsTab?: () => void;
  onOpenManage: (tab: 'manage' | 'create' | 'join', focusPatientId?: string) => void;
  onNotify: (msg: string) => void;
}

export const PatientBar: React.FC<PatientBarProps> = ({
  patients,
  selectedPatientId,
  currentUid,
  onSelectPatient,
  onOpenImportSlip,
  onOpenAddMedication,
  onOpenManage,
  onNotify,
}) => {
  const { lang, t } = useLanguage();
  const mt = getMedT(lang);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const selectedPatient =
    selectedPatientId === 'all'
      ? patients.length === 1
        ? patients[0]
        : null
      : patients.find((p) => p.id === selectedPatientId) ?? null;

  const primaryHN = selectedPatient?.hospitalRecords.find((r) => r.hn.trim())?.hn.trim() || '';

  const handleCopyShareCode = async (patient: PatientView) => {
    try {
      await navigator.clipboard.writeText(patient.shareCode);
      setCopiedId(patient.id);
      onNotify(`${t.copiedShareCodeToast} (${patient.shareCode})`);
      setTimeout(() => setCopiedId((prev) => (prev === patient.id ? null : prev)), 2000);
    } catch {
      onNotify(t.copyFailedToast);
    }
  };

  return (
    <section
      aria-label={t.selectPatientLabel}
      className="px-5 py-4 border-b border-[#E5E7EB] bg-[#F4F6F8] shrink-0"
    >
      {/* Top Row: Label + Active Profile Chip */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <span className="font-mono text-[11px] font-semibold tracking-wider text-[#6B7280]">
          {t.patientLabel}
        </span>

        {selectedPatient ? (
          <button
            type="button"
            onClick={() => onOpenManage('manage', selectedPatient.id)}
            title={t.yourNicknameLabel}
            className="inline-flex items-center gap-1.5 bg-[#111827] hover:bg-slate-800 text-white px-2.5 py-1 rounded text-xs font-semibold transition-colors max-w-full cursor-pointer"
          >
            <span className="truncate">{formatPatientShortName(selectedPatient)}</span>
            {selectedPatient.nickname && (
              <span className="opacity-75 text-[11px] font-normal truncate">
                ({selectedPatient.fullName})
              </span>
            )}
          </button>
        ) : (
          <span className="inline-flex items-center bg-[#111827] text-white px-2.5 py-1 rounded text-xs font-semibold">
            {t.allPatients} ({patients.length})
          </span>
        )}
      </div>

      {/* Multi-Patient Switcher (shown when 2+ profiles exist) */}
      {patients.length > 1 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 mb-2">
          <button
            type="button"
            onClick={() => onSelectPatient('all')}
            className={`px-2.5 py-1 text-xs font-semibold rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedPatientId === 'all'
                ? 'bg-[#111827] text-white border-[#111827]'
                : 'bg-white text-[#4B5563] border-[#E5E7EB] hover:border-[#111827] hover:text-[#111827]'
            }`}
          >
            {t.allPatients} ({patients.length})
          </button>

          {patients.map((patient) => {
            const active = selectedPatientId === patient.id;
            return (
              <button
                key={patient.id}
                type="button"
                onClick={() => onSelectPatient(patient.id)}
                className={`px-2.5 py-1 text-xs font-semibold rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#0F766E] text-white border-[#0F766E]'
                    : 'bg-white text-[#111827] border-[#E5E7EB] hover:border-[#111827]'
                }`}
              >
                {formatPatientShortName(patient)}
              </button>
            );
          })}
        </div>
      )}

      {/* Compact Monospace Metadata Row */}
      {selectedPatient && (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#4B5563] font-mono tabular-nums mt-1">
          {primaryHN && (
            <>
              <span>
                {/^hn/i.test(primaryHN) ? primaryHN : `${t.hnLabel}: ${primaryHN}`}
              </span>
              <span aria-hidden="true" className="text-[#9CA3AF]">
                ·
              </span>
            </>
          )}
          {selectedPatient.altNames && selectedPatient.altNames.length > 0 && (
            <>
              <span className="font-sans truncate max-w-[200px]">
                {selectedPatient.altNames[0]}
                {selectedPatient.altNames.length > 1
                  ? ` +${selectedPatient.altNames.length - 1}`
                  : ''}
              </span>
              <span aria-hidden="true" className="text-[#9CA3AF]">
                ·
              </span>
            </>
          )}
          <span
            className={`font-sans font-semibold ${
              selectedPatient.ownerUid === currentUid ? 'text-[#0F766E]' : 'text-sky-700'
            }`}
          >
            {selectedPatient.ownerUid === currentUid ? t.ownerBadge : t.sharedBadge}
          </span>
        </div>
      )}

      {/* Compact Action Row */}
      <div className="flex flex-wrap items-center gap-1.5 mt-3">
        <button
          type="button"
          onClick={onOpenImportSlip}
          className="inline-flex items-center gap-1 bg-white hover:border-[#111827] border border-[#E5E7EB] text-[11px] font-semibold px-2 py-1 rounded text-[#111827] transition-colors whitespace-nowrap cursor-pointer"
        >
          <ScanText className="w-3 h-3 text-[#0F766E] shrink-0" />
          {t.importSlip}
        </button>

        <button
          type="button"
          onClick={() =>
            onOpenAddMedication(selectedPatientId !== 'all' ? selectedPatientId : undefined)
          }
          className="inline-flex items-center gap-1 bg-white hover:border-[#111827] border border-[#E5E7EB] text-[11px] font-semibold px-2 py-1 rounded text-[#111827] transition-colors whitespace-nowrap cursor-pointer"
        >
          <Pill className="w-3 h-3 text-[#0F766E] shrink-0" />
          {mt.addOrScanBtn}
        </button>

        <button
          type="button"
          onClick={() => onOpenManage('join')}
          className="inline-flex items-center gap-1 bg-white hover:border-[#111827] border border-[#E5E7EB] text-[11px] font-medium px-2 py-1 rounded text-[#4B5563] hover:text-[#111827] transition-colors whitespace-nowrap cursor-pointer"
        >
          <KeyRound className="w-3 h-3 text-[#0F766E] shrink-0" />
          {t.tabJoinCode}
        </button>

        {selectedPatient ? (
          <button
            type="button"
            onClick={() => void handleCopyShareCode(selectedPatient)}
            className="inline-flex items-center gap-1 bg-white hover:border-[#111827] border border-[#E5E7EB] font-mono text-[11px] font-semibold px-2 py-1 rounded text-[#4B5563] hover:text-[#111827] transition-colors whitespace-nowrap tabular-nums cursor-pointer"
          >
            {copiedId === selectedPatient.id ? (
              <Check className="w-3 h-3 text-emerald-600 shrink-0" />
            ) : (
              <Copy className="w-3 h-3 shrink-0" />
            )}
            {t.shareCodeLabel}: {selectedPatient.shareCode}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onOpenManage('manage')}
            className="inline-flex items-center gap-1 bg-white hover:border-[#111827] border border-[#E5E7EB] text-[11px] font-medium px-2 py-1 rounded text-[#4B5563] hover:text-[#111827] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Settings2 className="w-3 h-3 shrink-0" />
            {t.managePatients}
          </button>
        )}
      </div>
    </section>
  );
};
