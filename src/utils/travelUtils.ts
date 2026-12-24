export interface TravelEstimateSuccess {
  status: 'ok';
  distanceKm: number;
  durationMin: number;
  source: 'osrm' | 'approx';
}

export interface TravelEstimateFallback {
  status: 'fallback';
  reason: 'gps_denied' | 'gps_unavailable' | 'not_found' | 'error';
  message: string;
}

export type TravelEstimateResult = TravelEstimateSuccess | TravelEstimateFallback;

// Short-lived in-memory cache so checking the same hospital across cards/modal is instant
const estimateCache = new Map<string, { result: TravelEstimateSuccess; expiresAt: number }>();
const CACHE_TTL_MS = 5 * 60 * 1000;

export function formatTravelDurationThai(minutes: number): string {
  const safeMin = Math.max(1, Math.round(minutes));
  if (safeMin < 60) {
    return `${safeMin} นาที`;
  }
  const hrs = Math.floor(safeMin / 60);
  const rem = safeMin % 60;
  return rem > 0 ? `${hrs} ชม. ${rem} นาที` : `${hrs} ชม.`;
}

function getCurrentBrowserPosition(): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('GPS_UNSUPPORTED'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(new Error('GPS_DENIED'));
        } else {
          reject(new Error('GPS_UNAVAILABLE'));
        }
      },
      {
        enableHighAccuracy: false,
        timeout: 10_000,
        maximumAge: 180_000,
      },
    );
  });
}

export async function estimateTravelToHospital(
  hospital: string,
  forceRefresh = false,
): Promise<TravelEstimateResult> {
  const cleaned = hospital.trim();
  if (!cleaned) {
    return {
      status: 'fallback',
      reason: 'not_found',
      message: 'ไม่มีชื่อโรงพยาบาลสำหรับคำนวณเส้นทาง',
    };
  }

  const cacheKey = cleaned.toLowerCase();
  if (!forceRefresh) {
    const cached = estimateCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.result;
    }
  }

  let coords: { lat: number; lng: number };
  try {
    coords = await getCurrentBrowserPosition();
  } catch (err: unknown) {
    const code = err instanceof Error ? err.message : '';
    if (code === 'GPS_DENIED') {
      return {
        status: 'fallback',
        reason: 'gps_denied',
        message: 'ไม่ได้อนุญาตเข้าถึงพิกัด GPS — กดดูเวลาเดินทางจริงใน Google Maps ได้เลย',
      };
    }
    return {
      status: 'fallback',
      reason: 'gps_unavailable',
      message: 'ไม่สามารถอ่านพิกัดปัจจุบันจากอุปกรณ์นี้ได้ — ดูเวลาเดินทางจริงใน Google Maps แทน',
    };
  }

  try {
    const res = await fetch('/api/estimate-travel', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        originLat: coords.lat,
        originLng: coords.lng,
        hospital: cleaned,
      }),
    });

    const rawText = await res.text();
    let data: {
      found?: boolean;
      distanceKm?: number;
      durationMin?: number;
      source?: 'osrm' | 'approx';
    };

    try {
      data = JSON.parse(rawText);
    } catch {
      return {
        status: 'fallback',
        reason: 'error',
        message: 'ไม่สามารถคำนวณเส้นทางอัตโนมัติได้ขณะนี้ — ดูเวลาจริงใน Google Maps แทน',
      };
    }

    if (
      res.ok &&
      data.found &&
      typeof data.distanceKm === 'number' &&
      typeof data.durationMin === 'number'
    ) {
      const success: TravelEstimateSuccess = {
        status: 'ok',
        distanceKm: data.distanceKm,
        durationMin: data.durationMin,
        source: data.source === 'osrm' ? 'osrm' : 'approx',
      };
      estimateCache.set(cacheKey, {
        result: success,
        expiresAt: Date.now() + CACHE_TTL_MS,
      });
      return success;
    }

    return {
      status: 'fallback',
      reason: 'not_found',
      message: 'ยังไม่พบพิกัดโรงพยาบาลนี้ในแผนที่ OpenStreetMap — กดดูเวลาจริงใน Google Maps แทน',
    };
  } catch {
    return {
      status: 'fallback',
      reason: 'error',
      message: 'เชื่อมต่อบริการคำนวณระยะทางไม่สำเร็จ — กดดูเวลาจริงใน Google Maps แทน',
    };
  }
}

export async function copyTextReliable(text: string): Promise<boolean> {
  const value = text.trim();
  if (!value) return false;
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    // Fall back to execCommand below
  }

  try {
    const ta = document.createElement('textarea');
    ta.value = value;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    ta.style.pointerEvents = 'none';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

function isMobileDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

function triggerExternalLink(url: string, newTab: boolean): void {
  const a = document.createElement('a');
  a.href = url;
  if (newTab) {
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  }
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

/**
 * Copies the hospital name to clipboard, notifies the user via callback,
 * and opens Grab or Bolt (deep link on mobile with web fallback, web link on desktop).
 */
export async function launchRideHailingApp(
  provider: 'grab' | 'bolt',
  hospital: string,
  onNotify?: (message: string) => void,
): Promise<void> {
  const cleaned = hospital.trim();
  if (cleaned) {
    await copyTextReliable(cleaned);
    onNotify?.('คัดลอกชื่อ รพ. แล้ว พร้อมวางในแอป');
  }

  const deepLink = provider === 'grab' ? 'grab://open' : 'bolt://';
  const webFallback =
    provider === 'grab' ? 'https://grab.onelink.me/2695613898' : 'https://m.bolt.eu/';

  if (isMobileDevice()) {
    // Attempt native mobile app deep link first, then fall back to universal web link if app did not open
    const startedAt = Date.now();
    triggerExternalLink(deepLink, false);
    setTimeout(() => {
      if (document.visibilityState === 'visible' && Date.now() - startedAt < 2500) {
        triggerExternalLink(webFallback, true);
      }
    }, 950);
  } else {
    triggerExternalLink(webFallback, true);
  }
}
