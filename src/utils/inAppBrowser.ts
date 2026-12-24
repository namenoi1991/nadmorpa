export type InAppBrowserKind = 'line' | 'facebook' | 'instagram' | 'other' | null;

export function detectInAppBrowser(): InAppBrowserKind {
  if (typeof navigator === 'undefined') return null;
  const ua = navigator.userAgent || '';

  if (/Line\//i.test(ua)) return 'line';
  if (/FBAN|FBAV|FB_IAB|Messenger/i.test(ua)) return 'facebook';
  if (/Instagram/i.test(ua)) return 'instagram';
  if (/BytedanceWebview|Twitter|MicroMessenger|WeChat/i.test(ua)) return 'other';

  return null;
}

export function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    nav.standalone === true
  );
}

export function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return (
    /iPad|iPhone|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

export function buildExternalBrowserUrl(rawUrl?: string): string {
  const base = rawUrl ?? (typeof window !== 'undefined' ? window.location.href : '/');
  try {
    const parsed = new URL(base);
    parsed.searchParams.set('openExternalBrowser', '1');
    return parsed.toString();
  } catch {
    const separator = base.includes('?') ? '&' : '?';
    return `${base}${separator}openExternalBrowser=1`;
  }
}

export function buildLineShareUrl(rawUrl?: string): string {
  return buildExternalBrowserUrl(rawUrl);
}

export function buildPatientJoinUrl(
  shareCode: string,
  origin?: string,
  options?: { scan?: boolean; action?: 'scan' | 'scan-med' },
): string {
  const base = (
    origin ?? (typeof window !== 'undefined' ? window.location.origin : '')
  ).replace(/\/+$/, '');
  const code = shareCode.trim().toUpperCase();
  const params = new URLSearchParams({ join: code });
  if (options?.action) {
    params.set('action', options.action);
  } else if (options?.scan) {
    params.set('action', 'scan');
  }
  return `${base}/?${params.toString()}`;
}

export function buildLineShareMessageUrl(message: string): string {
  return `https://line.me/R/msg/text/?${encodeURIComponent(message)}`;
}
