import React, { useState } from 'react';
import { Building2, Camera, Heart, Languages, Users } from 'lucide-react';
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

  const features = [
    { icon: Camera, title: t.loginFeature1Title, desc: t.loginFeature1Desc, tint: 'bg-[#E8F8F5] text-[#16A085]' },
    { icon: Users, title: t.loginFeature2Title, desc: t.loginFeature2Desc, tint: 'bg-[#FFF0F0] text-[#FF6B6B]' },
    { icon: Building2, title: t.loginFeature3Title, desc: t.loginFeature3Desc, tint: 'bg-[#E8F8F5] text-[#008080]' },
    { icon: Languages, title: t.loginFeature4Title, desc: t.loginFeature4Desc, tint: 'bg-[#FFF0F0] text-[#E74C3C]' },
  ];

  return (
    <div className="min-h-screen bg-[#FDFBF7] text-[#2D3436] flex flex-col">
      {/* Cozy Mint Top App Bar */}
      <header className="w-full bg-[#1ABC9C] text-white shadow-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/logo.png"
              alt="สมุดนัดหมอ"
              className="w-10 h-10 object-contain drop-shadow-sm shrink-0"
            />
            <div className="min-w-0">
              <span className="font-display text-lg sm:text-xl font-bold tracking-tight whitespace-nowrap block leading-tight">
                {t.appName}
              </span>
              <span className="text-[11px] text-white/90 hidden sm:block truncate leading-tight">
                {t.appSubtitle}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="bg-white/95 text-[#2D3436] rounded-xl">
              <LanguageSwitcher variant="dropdown" />
            </div>
            <button
              type="button"
              onClick={handleSignIn}
              disabled={loading}
              className="hidden sm:inline-flex font-display px-4 py-2 text-xs sm:text-sm font-semibold text-[#008080] bg-white hover:bg-[#E8F8F5] disabled:opacity-60 rounded-2xl shadow-sm transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              {loading ? t.loginSigningIn : t.loginButton}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-10 sm:py-14">
        <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Hero Column */}
          <div className="lg:col-span-7 space-y-6">
            <div className="flex items-center gap-4">
              <img
                src="/logo.png"
                alt="โลโก้สมุดนัดหมอ"
                className="w-20 h-20 sm:w-24 sm:h-24 object-contain drop-shadow-md shrink-0"
              />
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF0F0] text-[#FF6B6B] text-xs font-semibold mb-1.5">
                  <Heart className="w-3.5 h-3.5 fill-current" />
                  ดูแลสุขภาพคนในบ้านด้วยกัน
                </span>
                <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#008080] leading-tight">
                  {t.loginTitle}
                </h1>
              </div>
            </div>

            <p className="text-sm sm:text-base text-[#636E72] leading-relaxed max-w-xl">
              {t.loginSubtitle}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              {features.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="cozy-card p-4 flex items-start gap-3 transition-transform hover:-translate-y-0.5"
                  >
                    <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${item.tint}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-display text-sm font-semibold text-[#2D3436]">
                        {item.title}
                      </h2>
                      <p className="text-xs text-[#636E72] mt-1 leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Sign-In Card */}
          <div className="lg:col-span-5">
            <div className="cozy-card p-7 sm:p-8 rounded-[24px]">
              <h2 className="font-display text-xl font-bold text-[#008080] mb-2">
                {t.loginButton}
              </h2>
              <p className="text-sm text-[#636E72] leading-relaxed mb-6">
                {t.loginNotice}
              </p>

              <InAppBrowserBanner />

              {isJoiningGuest && (
                <div
                  role="status"
                  className="mb-5 p-3.5 text-sm text-[#008080] bg-[#E8F8F5] border border-[#A3E4D7] rounded-2xl"
                >
                  กำลังเชื่อมต่อสมุดนัดหมอจากลิงก์เชิญโดยไม่ต้องล็อกอิน...
                </div>
              )}

              {(guestJoinError || error) && (
                <div
                  role="alert"
                  className="mb-5 p-3.5 text-sm text-[#E74C3C] bg-[#FFF0F0] border border-[#FF6B6B]/40 rounded-2xl"
                >
                  {guestJoinError || error}
                </div>
              )}

              <button
                type="button"
                onClick={handleSignIn}
                disabled={loading}
                className="w-full cozy-btn-coral inline-flex items-center justify-center gap-3 px-5 py-3.5 text-sm font-semibold disabled:opacity-60 cursor-pointer"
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

              <p className="text-xs text-[#636E72] mt-5 leading-relaxed text-center">
                {t.appSubtitle}
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
