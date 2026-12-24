import React, { useState } from 'react';
import { Loader2, LogIn, UserCheck } from 'lucide-react';
import { signInWithGoogle } from '../firebase';
import { detectInAppBrowser } from '../utils/inAppBrowser';

interface GuestBannerProps {
  onNotify: (msg: string) => void;
}

export const GuestBanner: React.FC<GuestBannerProps> = ({ onNotify }) => {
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
    <div className="bg-sky-50 border-b border-sky-200 text-sky-950 px-4 py-2 text-xs sm:text-sm shrink-0">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <UserCheck className="w-4 h-4 text-sky-700 shrink-0" />
          <span className="leading-snug">
            <strong>โหมดลิงก์เชิญ (ไม่ต้องล็อกอิน)</strong> — ดูและอัปโหลดใบนัด/ยาได้ • หากต้องการเพิ่มผู้ป่วยใหม่กรุณาเข้าสู่ระบบด้วย Google
          </span>
        </div>
        <button
          type="button"
          disabled={signingIn}
          onClick={() => void handleUpgradeLogin()}
          className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-white bg-[#0F766E] hover:bg-teal-800 disabled:opacity-60 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {signingIn ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <LogIn className="w-3.5 h-3.5" />
          )}
          เข้าสู่ระบบด้วย Google
        </button>
      </div>
    </div>
  );
};
