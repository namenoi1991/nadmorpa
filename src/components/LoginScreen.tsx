import React, { useState } from 'react';
import { Building2, Camera, Languages, Users } from 'lucide-react';
import { signInWithGoogle } from '../firebase';
import { useLanguage } from '../i18n/LanguageContext';
import { LanguageSwitcher } from './LanguageSwitcher';
import { InAppBrowserBanner } from './InAppBrowserBanner';

interface LoginScreenProps {
  guestJoinError?: string | null;
  isJoiningGuest?: boolean;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  guestJoinError = null,
  isJoiningGuest = false,
}) => {
  const { t } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      const msg = err instanceof Error ? err.message : '';
      if (code === 'auth/popup-closed-by-user' || msg.includes('popup-closed-by-user')) {
        setError('ปิดหน้าต่างเข้าสู่ระบบก่อนเสร็จ กรุณากดปุ่มเข้าสู่ระบบใหม่อีกครั้งครับ');
      } else if (code === 'auth/popup-blocked' || msg.includes('popup-blocked')) {
        setError('เบราว์เซอร์บล็อกหน้าต่างเข้าสู่ระบบ กรุณาอนุญาตป๊อปอัป หรือเปิดลิงก์นี้ใน Chrome/Safari');
      } else if (code === 'auth/unauthorized-domain' || msg.includes('unauthorized-domain')) {
        setError('โดเมนนี้ยังไม่ได้เพิ่มใน Firebase Authorized Domains กรุณาเพิ่มโดเมนใน Firebase Console ก่อนครับ');
      } else if (msg.includes('disallowed_useragent') || code === 'auth/web-storage-unsupported') {
        setError('กรุณาเปิดลิงก์นี้ใน Chrome หรือ Safari เพื่อเข้าสู่ระบบด้วย Google ครับ');
      } else {
        setError(t.errorGeneric);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6F8] text-[#111827] flex flex-col">
      <header className="w-full border-b-2 border-[#111827] bg-white">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <span className="text-lg sm:text-xl font-bold tracking-tight text-[#111827] whitespace-nowrap shrink-0">
            {t.appName}
          </span>
          <span className="text-xs sm:text-sm text-[#4B5563] hidden md:inline whitespace-nowrap truncate">
            {t.appSubtitle}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <LanguageSwitcher variant="dropdown" />
            <button
              type="button"
              onClick={handleSignIn}
              disabled={loading}
              className="px-4 py-1.5 text-xs sm:text-sm font-semibold text-white bg-[#0F766E] hover:bg-teal-800 disabled:opacity-60 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {loading ? t.loginSigningIn : t.loginButton}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#111827] leading-tight [text-wrap:balance]">
              {t.loginTitle}
            </h1>
            <p className="text-base text-[#4B5563] leading-relaxed max-w-xl">
              {t.loginSubtitle}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5 pt-4 border-t border-[#E5E7EB]">
              <div className="flex items-start gap-3">
                <Camera className="w-5 h-5 text-[#0F766E] shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-sm font-semibold text-[#111827]">
                    {t.loginFeature1Title}
                  </h2>
                  <p className="text-sm text-[#4B5563] mt-0.5">{t.loginFeature1Desc}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Users className="w-5 h-5 text-[#0F766E] shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-sm font-semibold text-[#111827]">
                    {t.loginFeature2Title}
                  </h2>
                  <p className="text-sm text-[#4B5563] mt-0.5">{t.loginFeature2Desc}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Building2 className="w-5 h-5 text-[#0F766E] shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-sm font-semibold text-[#111827]">
                    {t.loginFeature3Title}
                  </h2>
                  <p className="text-sm text-[#4B5563] mt-0.5">{t.loginFeature3Desc}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Languages className="w-5 h-5 text-[#0F766E] shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-sm font-semibold text-[#111827]">
                    {t.loginFeature4Title}
                  </h2>
                  <p className="text-sm text-[#4B5563] mt-0.5">{t.loginFeature4Desc}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-white border border-[#E5E7EB] rounded-lg p-8">
              <h2 className="text-xl font-bold text-[#111827] mb-2">
                {t.loginButton}
              </h2>
              <p className="text-sm text-[#4B5563] leading-relaxed mb-6">
                {t.loginNotice}
              </p>

              <InAppBrowserBanner />

              {isJoiningGuest && (
                <div
                  role="status"
                  className="mb-5 p-3.5 text-sm text-teal-900 bg-teal-50 border border-teal-200 rounded-md"
                >
                  กำลังเชื่อมต่อสมุดนัดหมอจากลิงก์เชิญโดยไม่ต้องล็อกอิน...
                </div>
              )}

              {(guestJoinError || error) && (
                <div
                  role="alert"
                  className="mb-5 p-3.5 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-md"
                >
                  {guestJoinError || error}
                </div>
              )}

              <button
                type="button"
                onClick={handleSignIn}
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-3 px-5 py-3 text-sm font-semibold text-white bg-[#0F766E] hover:bg-teal-800 disabled:opacity-60 rounded transition-colors cursor-pointer"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.24-.94 2.29-2 2.99v2.48h3.23c1.89-1.74 2.98-4.3 2.98-7.35 0-.71-.06-1.4-.3-2.1z"
                  />
                  <path
                    fill="currentColor"
                    d="M12.17 22c2.7 0 4.96-.9 6.62-2.45l-3.23-2.48c-.9.6-2.05.96-3.39.96-2.6 0-4.8-1.76-5.59-4.12H3.24v2.56C4.9 19.77 8.27 22 12.17 22z"
                  />
                  <path
                    fill="currentColor"
                    d="M6.58 13.91a5.96 5.96 0 0 1 0-3.82V7.53H3.24a9.99 9.99 0 0 0 0 8.94l3.34-2.56z"
                  />
                  <path
                    fill="currentColor"
                    d="M12.17 5.97c1.47 0 2.79.51 3.83 1.5l2.87-2.87C17.13 2.98 14.87 2 12.17 2 8.27 2 4.9 4.23 3.24 7.53l3.34 2.56c.79-2.36 2.99-4.12 5.59-4.12z"
                  />
                </svg>
                {loading ? t.loginSigningIn : t.loginButton}
              </button>

              <p className="text-xs text-[#6B7280] mt-5 leading-relaxed">
                {t.appSubtitle}
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
