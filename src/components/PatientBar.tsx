import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  KeyRound,
  Menu,
  Pill,
  ScanText,
  Settings2,
  X,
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
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const selectedPatient =
    selectedPatientId === 'all'
      ? patients.length === 1
        ? patients[0]
        : null
      : patients.find((p) => p.id === selectedPatientId) ?? null;

  const primaryHN = selectedPatient?.hospitalRecords.find((r) => r.hn.trim())?.hn.trim() || '';

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen]);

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
      className="px-4 sm:px-5 py-3.5 border-b-2 border-[#B2D1C9] bg-white shadow-[0_2px_10px_-4px_rgba(14,98,81,0.12)] shrink-0 relative z-20"
    >
      {/* Top Row: Active Patient Chip + Hamburger 3-Line Menu */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto min-w-0 py-0.5">
          {patients.length > 1 ? (
            <>
              <button
                type="button"
                onClick={() => onSelectPatient('all')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-2xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer font-heading ${
                  selectedPatientId === 'all'
                    ? 'bg-[#008080] text-white border-[#008080] shadow-xs'
                    : 'bg-[#F1F7F5] text-[#455459] border-[#A7CFC6] hover:border-[#1ABC9C] hover:text-[#008080]'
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
                    className={`px-3 py-1.5 text-xs font-semibold rounded-2xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer font-heading ${
                      active
                        ? 'bg-[#1ABC9C] text-white border-[#1ABC9C] shadow-xs'
                        : 'bg-[#F1F7F5] text-[#2D3436] border-[#A7CFC6] hover:border-[#1ABC9C] hover:text-[#008080]'
                    }`}
                  >
                    {formatPatientShortName(patient)}
                  </button>
                );
              })}
            </>
          ) : (
            selectedPatient && (
              <span className="inline-flex items-center gap-1.5 bg-[#1ABC9C] text-white px-3 py-1.5 rounded-2xl text-xs font-semibold font-heading whitespace-nowrap">
                {formatPatientShortName(selectedPatient)}
              </span>
            )
          )}
        </div>

        {/* Clean 3-Line Menu Toggle */}
        <div ref={menuRef} className="relative shrink-0">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="เมนูตัวเลือกผู้ป่วย"
            aria-expanded={menuOpen}
                className={`w-9 h-9 rounded-2xl border-[1.5px] inline-flex items-center justify-center transition-colors cursor-pointer ${
                  menuOpen
                    ? 'bg-[#1ABC9C] text-white border-[#1ABC9C]'
                    : 'bg-[#F1F7F5] text-[#008080] border-[#8EC6BA] hover:bg-[#DDF0EB]'
                }`}
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl border-[1.5px] border-[#9AD0C4] shadow-2xl z-40 p-2 space-y-1">
              {/* Selected patient brief info */}
              {selectedPatient && (
                <div className="px-3 py-2 rounded-xl bg-[#EEF5F3] border border-[#C2DCD5] mb-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-heading text-xs font-bold text-[#2D3436] truncate">
                      {formatPatientShortName(selectedPatient)}
                    </span>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${
                        selectedPatient.ownerUid === currentUid
                          ? 'bg-[#E8F8F5] text-[#008080]'
                          : 'bg-sky-50 text-sky-700'
                      }`}
                    >
                      {selectedPatient.ownerUid === currentUid ? t.ownerBadge : t.sharedBadge}
                    </span>
                  </div>
                  {(primaryHN || (selectedPatient.altNames && selectedPatient.altNames.length > 0)) && (
                    <p className="text-[11px] text-[#636E72] font-mono tabular-nums mt-1 truncate">
                      {primaryHN ? `${/^hn/i.test(primaryHN) ? primaryHN : `${t.hnLabel}: ${primaryHN}`}` : ''}
                      {primaryHN && selectedPatient.altNames && selectedPatient.altNames.length > 0 ? ' · ' : ''}
                      {selectedPatient.altNames?.[0] || ''}
                    </p>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenImportSlip();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold text-[#2D3436] hover:bg-[#E8F8F5] rounded-xl transition-colors cursor-pointer"
              >
                <ScanText className="w-4 h-4 text-[#FF6B6B] shrink-0" />
                <span>{t.importSlip}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenAddMedication(selectedPatientId !== 'all' ? selectedPatientId : undefined);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold text-[#2D3436] hover:bg-[#E8F8F5] rounded-xl transition-colors cursor-pointer"
              >
                <Pill className="w-4 h-4 text-[#16A085] shrink-0" />
                <span>{mt.addOrScanBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenManage('join');
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-medium text-[#2D3436] hover:bg-[#E8F8F5] rounded-xl transition-colors cursor-pointer"
              >
                <KeyRound className="w-4 h-4 text-[#16A085] shrink-0" />
                <span>{t.tabJoinCode}</span>
              </button>

              {selectedPatient && (
                <button
                  type="button"
                  onClick={() => void handleCopyShareCode(selectedPatient)}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2.5 text-xs font-medium text-[#2D3436] hover:bg-[#E8F8F5] rounded-xl transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5 truncate">
                    {copiedId === selectedPatient.id ? (
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <Copy className="w-4 h-4 text-[#008080] shrink-0" />
                    )}
                    <span className="truncate">{t.shareCodeLabel}</span>
                  </span>
                  <code className="font-mono font-bold text-[#008080] bg-[#E8F8F5] px-2 py-0.5 rounded-lg text-[11px]">
                    {selectedPatient.shareCode}
                  </code>
                </button>
              )}

              <div className="my-1 border-t border-[#1ABC9C]/15" />

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenManage('manage', selectedPatient?.id);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold text-[#008080] hover:bg-[#E8F8F5] rounded-xl transition-colors cursor-pointer"
              >
                <Settings2 className="w-4 h-4 shrink-0" />
                <span>{t.managePatients} / ส่งลิงก์ LINE</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Subtle single-line HN & role meta when a patient is active */}
      {selectedPatient && (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#636E72] mt-1.5 px-0.5">
          <span className="font-heading font-semibold text-[#2D3436]">
            {selectedPatient.nickname ? `${selectedPatient.nickname} (${selectedPatient.fullName})` : selectedPatient.fullName}
          </span>
          {primaryHN && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {/^hn/i.test(primaryHN) ? primaryHN : `${t.hnLabel}: ${primaryHN}`}
              </span>
            </>
          )}
        </div>
      )}
    </section>
  );
};
