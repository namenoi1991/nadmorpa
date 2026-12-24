import React, { useEffect, useState } from 'react';
import { Check, Download, Share2, X } from 'lucide-react';
import {
  buildLineShareUrl,
  detectInAppBrowser,
  isIosDevice,
  isStandalonePwa,
} from '../utils/inAppBrowser';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'nadmorpa_install_banner_dismissed_v1';

export const InstallAppBanner: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [copiedLineLink, setCopiedLineLink] = useState(false);

  const isStandalone = isStandalonePwa();
  const isInApp = detectInAppBrowser() !== null;
  const isIos = isIosDevice();

  useEffect(() => {
    if (isStandalone || isInApp) return;

    const handler = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, [isStandalone, isInApp]);

  if (isStandalone || isInApp || dismissed) return null;

  const canShowInstall = Boolean(deferredPrompt) || isIos;
  if (!canShowInstall) return null;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // ignore storage errors
    }
  };

  const handleInstall = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      if (choice.outcome === 'accepted') {
        handleDismiss();
      }
      return;
    }
    if (isIos) {
      setShowIosGuide((prev) => !prev);
    }
  };

  const handleCopyLineLink = async () => {
    const shareUrl = buildLineShareUrl(window.location.origin + '/');
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      const input = document.createElement('input');
      input.value = shareUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
    }
    setCopiedLineLink(true);
    setTimeout(() => setCopiedLineLink(false), 2500);
  };

  return (
    <div className="bg-[#ECFDF5] border-b border-[#99F6E4] text-[#115E59] px-4 py-2 text-xs sm:text-sm">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <img
            src="/icon-192.png"
            alt="นัดหมอป๊า"
            className="w-6 h-6 rounded-md shrink-0"
          />
          <span className="font-medium truncate">
            ติดตั้ง <strong>นัดหมอป๊า</strong> ไว้หน้าจอมือถือ/คอม เพื่อเปิดใช้งานได้เหมือนแอป
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => void handleInstall()}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-[#0F766E] hover:bg-teal-800 rounded transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {isIos && !deferredPrompt ? 'วิธีติดตั้ง' : 'ติดตั้งแอป'}
          </button>
          <button
            type="button"
            onClick={() => void handleCopyLineLink()}
            title="คัดลอกลิงก์สำหรับส่งใน LINE (เปิดเบราว์เซอร์อัตโนมัติ)"
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#0F766E] bg-white hover:bg-teal-50 border border-[#99F6E4] rounded transition-colors cursor-pointer"
          >
            {copiedLineLink ? (
              <>
                <Check className="w-3.5 h-3.5" />
                คัดลอกแล้ว
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5" />
                ลิงก์ LINE
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="ปิดแถบแนะนำการติดตั้ง"
            className="p-1 text-[#0F766E] hover:bg-teal-100 rounded cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {showIosGuide && isIos && (
        <div className="max-w-7xl mx-auto mt-2 p-2.5 bg-white border border-[#99F6E4] rounded text-xs text-[#111827] leading-relaxed">
          บน iPhone/iPad (Safari): แตะปุ่ม <strong>แชร์ (Share)</strong> ด้านล่างจอ → เลื่อนลงแล้วเลือก{' '}
          <strong>“เพิ่มไปยังหน้าจอโฮม (Add to Home Screen)”</strong> → กด <strong>เพิ่ม</strong>
        </div>
      )}
    </div>
  );
};
