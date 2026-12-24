import React, { useEffect } from 'react';
import { CalendarPlus, Pill, ScanText, X } from 'lucide-react';

interface ScanPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPickAppointment: () => void;
  onPickMedication: () => void;
}

export const ScanPickerModal: React.FC<ScanPickerModalProps> = ({
  isOpen,
  onClose,
  onPickAppointment,
  onPickMedication,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="เลือกประเภทที่ต้องการสแกน"
      onClick={onClose}
      className="fixed inset-0 z-[60] bg-[#2D3436]/45 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md bg-[#D4E5E0] rounded-t-[28px] sm:rounded-[28px] p-6 pb-8 sm:pb-6 shadow-2xl border-[1.5px] border-[#9AD0C4] space-y-5"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-[#FFF0F0] text-[#FF6B6B] flex items-center justify-center">
              <ScanText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-heading text-lg font-bold text-[#008080] leading-tight">
                สแกนด้วย AI
              </h2>
              <p className="text-xs text-[#636E72]">
                เลือกว่าต้องการถ่ายรูปหรืออัปโหลดอะไร
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="p-2 text-[#636E72] hover:text-[#2D3436] hover:bg-white rounded-2xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              onPickAppointment();
            }}
            className="cozy-card p-4 flex items-center gap-4 text-left hover:border-[#FF6B6B] active:scale-[0.99] transition-all cursor-pointer"
          >
            <div className="w-14 h-14 rounded-2xl bg-[#FFF0F0] text-[#FF6B6B] flex items-center justify-center shrink-0">
              <CalendarPlus className="w-7 h-7" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-heading text-base font-bold text-[#2D3436]">
                สแกน / ถ่ายรูปใบนัดหมอ
              </p>
              <p className="text-xs text-[#636E72] mt-0.5 leading-relaxed">
                AI อ่านวันที่ เวลา โรงพยาบาล แผนก ชื่อคุณหมอ และคำแนะนำการเตรียมตัว
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onPickMedication();
            }}
            className="cozy-card p-4 flex items-center gap-4 text-left hover:border-[#1ABC9C] active:scale-[0.99] transition-all cursor-pointer"
          >
            <div className="w-14 h-14 rounded-2xl bg-[#E8F8F5] text-[#16A085] flex items-center justify-center shrink-0">
              <Pill className="w-7 h-7" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-heading text-base font-bold text-[#2D3436]">
                สแกน / ถ่ายรูปใบยา-ซองยา
              </p>
              <p className="text-xs text-[#636E72] mt-0.5 leading-relaxed">
                AI อ่านชื่อยา วิธีทาน มื้อเวลา และสรุปสรรพคุณให้อัตโนมัติ
              </p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
