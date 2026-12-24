import React, { useMemo, useState } from 'react';
import { Check, Copy, ExternalLink, AlertTriangle } from 'lucide-react';
import {
  buildExternalBrowserUrl,
  detectInAppBrowser,
} from '../utils/inAppBrowser';

export const InAppBrowserBanner: React.FC = () => {
  const browserKind = useMemo(() => detectInAppBrowser(), []);
  const [copied, setCopied] = useState(false);

  if (!browserKind) return null;

  const externalUrl = buildExternalBrowserUrl();

  const handleOpenExternal = () => {
    window.location.href = externalUrl;
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(externalUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      const input = document.createElement('input');
      input.value = externalUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const isLine = browserKind === 'line';

  return (
    <div
      role="alert"
      className="mb-5 p-4 bg-amber-50 border border-amber-300 rounded-lg text-amber-950 space-y-3"
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm leading-relaxed space-y-1">
          <p className="font-semibold">
            {isLine
              ? 'กำลังเปิดในเบราว์เซอร์ของ LINE'
              : 'กำลังเปิดในเบราว์เซอร์ภายในแอป'}
          </p>
          <p className="text-amber-900">
            {isLine
              ? 'Google ไม่อนุญาตให้เข้าสู่ระบบผ่านเบราว์เซอร์ใน LINE กรุณากดปุ่มด้านล่างเพื่อเปิดใน Chrome หรือ Safari แทนครับ'
              : 'ระบบเข้าสู่ระบบด้วย Google อาจถูกบล็อกในแอปนี้ กรุณากดเมนู ⋯ แล้วเลือก "เปิดในเบราว์เซอร์ภายนอก" หรือคัดลอกลิงก์ไปเปิดใน Chrome/Safari'}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {isLine && (
          <button
            type="button"
            onClick={handleOpenExternal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-amber-700 hover:bg-amber-800 rounded transition-colors cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            เปิดใน Safari / Chrome
          </button>
        )}
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-amber-950 bg-white hover:bg-amber-100 border border-amber-300 rounded transition-colors cursor-pointer"
        >
          {copied ? (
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
      </div>
    </div>
  );
};
