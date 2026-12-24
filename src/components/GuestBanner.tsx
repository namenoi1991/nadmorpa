import React, { useState } from 'react';
import { Camera, Loader2, LogIn, Pill, UserCheck } from 'lucide-react';
import { signInWithGoogle } from '../firebase';
import { detectInAppBrowser } from '../utils/inAppBrowser';

interface GuestBannerProps {
  onNotify: (msg: string) => void;
  onScanAppointment?: () => void;
  onScanMedication?: () => void;
  hasPatients?: boolean;
}

export const GuestBanner: React.FC<GuestBannerProps> = ({
  onNotify,
  onScanAppointment,
  onScanMedication,
  hasPatients = false,
}) => {
  const [signingIn, setSigningIn] = useState(false);
  const inApp = detectInAppBrowser();

  const handleUpgradeLogin = async () => {
    if (inApp) {
      onNotify('กรุณาเปิดใน Chrome หรือ Safari เพื่อเข้าสู่ระบบด้วย Google ครับ');
      return;
    }
    setSigningIn(true);
    try {
      await signInWithGoogle();
      onNotify('เข้าสู่ระบบด้วย Google เรียบร้อยแล้ว');
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user') return;
      onNotify('เข้าสู่ระบบด้วย Google ไม่สำเร็จ กรุณาลองเปิดใน Chrome/Safari');
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="bg-[#FFF0F0] border-b border-[#FF6B6B]/25 text-[#2D3436] px-4 py-2 text-xs sm:text-sm shrink-0">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <UserCheck className="w-4 h-4 text-[#FF6B6B] shrink-0" />
          <span className="leading-snug">
            <strong className="font-heading text-[#E74C3C]">โหมดลิงก์เชิญ</strong> — ถ่ายรูปใบนัดและใบยาได้ทันที (ไม่ต้องล็อกอิน)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {hasPatients && onScanAppointment && (
            <button
              type="button"
              onClick={onScanAppointment}
              className="cozy-btn-coral inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              ถ่ายรูปใบนัด
            </button>
          )}
          {hasPatients && onScanMedication && (
            <button
              type="button"
              onClick={onScanMedication}
              className="cozy-btn-mint inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              <Pill className="w-3.5 h-3.5" />
              ถ่ายรูปใบยา
            </button>
          )}
          <button
            type="button"
            disabled={signingIn}
            onClick={() => void handleUpgradeLogin()}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#008080] bg-white hover:bg-[#E8F8F5] border border-[#1ABC9C]/35 disabled:opacity-60 rounded-2xl transition-colors whitespace-nowrap cursor-pointer"
          >
            {signingIn ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <LogIn className="w-3.5 h-3.5" />
            )}
            ล็อกอิน Google
          </button>
        </div>
      </div>
    </div>
  );
};
