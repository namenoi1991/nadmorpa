import React, { useState } from 'react';
import {
  AlertTriangle,
  Car,
  Clock,
  ExternalLink,
  Loader2,
  MapPin,
  Navigation,
  Phone,
  RotateCw,
} from 'lucide-react';
import { buildGoogleMapsDirectionsUrl, buildTelHref } from '../utils/validation';
import {
  estimateTravelToHospital,
  launchRideHailingApp,
  TravelEstimateResult,
} from '../utils/travelUtils';
import { useLanguage } from '../i18n/LanguageContext';

interface HospitalActionRowProps {
  hospital: string;
  displayHospital?: string;
  patientHN?: string;
  departmentPhone?: string;
  doctorName?: string;
  size?: 'sm' | 'md';
  onNotify?: (message: string) => void;
}

export const HospitalActionRow: React.FC<HospitalActionRowProps> = ({
  hospital,
  displayHospital,
  patientHN = '',
  departmentPhone = '',
  doctorName = '',
  size = 'sm',
  onNotify,
}) => {
  const { t } = useLanguage();
  const [checkingTravel, setCheckingTravel] = useState(false);
  const [travelResult, setTravelResult] = useState<TravelEstimateResult | null>(null);
  const [localCopyFeedback, setLocalCopyFeedback] = useState<string | null>(null);

  const trimmedHospital = hospital.trim();
  const shownHospital = (displayHospital || hospital).trim();
  const mapsUrl = trimmedHospital ? buildGoogleMapsDirectionsUrl(trimmedHospital) : null;
  const telHref = buildTelHref(departmentPhone);

  const formatDurationLocalized = (minutes: number): string => {
    const mins = Math.max(1, Math.round(minutes));
    if (mins < 60) return `${mins} ${t.travelMinUnit}`;
    const hours = Math.floor(mins / 60);
    const rem = mins % 60;
    return rem === 0
      ? `${hours} ${t.travelHourUnit}`
      : `${hours} ${t.travelHourUnit} ${rem} ${t.travelMinUnit}`;
  };

  const handleCheckTravel = async (e: React.MouseEvent, forceRefresh = false) => {
    e.stopPropagation();
    if (!trimmedHospital || checkingTravel) return;
    setCheckingTravel(true);
    try {
      const result = await estimateTravelToHospital(trimmedHospital, forceRefresh);
      setTravelResult(result);
    } finally {
      setCheckingTravel(false);
    }
  };

  const handleRideClick = async (e: React.MouseEvent, provider: 'grab' | 'bolt') => {
    e.stopPropagation();
    if (!trimmedHospital) return;
    await launchRideHailingApp(provider, trimmedHospital, () => {
      const msg = `${t.copiedHospitalToast} (${trimmedHospital})`;
      if (onNotify) {
        onNotify(msg);
      } else {
        setLocalCopyFeedback(msg);
        setTimeout(() => setLocalCopyFeedback(null), 2600);
      }
    });
  };

  const getTravelErrorText = (res: TravelEstimateResult): string => {
    if (res.status === 'fallback') {
      if (res.reason === 'gps_denied') return t.travelErrorPermission;
      if (res.reason === 'not_found') return t.travelErrorNotFound;
    }
    return t.travelErrorUnavailable;
  };

  return (
    <div className="space-y-2">
      {/* Line 1: Hospital Name, HN metadata, Doctor Name */}
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span
          className={
            size === 'md'
              ? 'text-sm font-semibold text-slate-900'
              : 'text-sm font-medium text-slate-800'
          }
        >
          {shownHospital}
        </span>

        {patientHN.trim() && (
          <>
            <span aria-hidden="true" className="text-slate-300 text-xs">
              ·
            </span>
            <span className="font-mono text-xs font-medium text-teal-800 tabular-nums">
              {/^hn/i.test(patientHN.trim()) ? patientHN.trim() : `${t.hnLabel} ${patientHN.trim()}`}
            </span>
          </>
        )}

        {doctorName.trim() && (
          <>
            <span aria-hidden="true" className="text-slate-300 text-xs">
              ·
            </span>
            <span className="text-xs sm:text-sm text-slate-600">{doctorName.trim()}</span>
          </>
        )}
      </div>

      {/* Line 2: Action Controls — Navigate, Travel ETA, Grab, Bolt, Phone */}
      {(mapsUrl || telHref) && (
        <div className="flex flex-wrap items-center gap-1.5">
          {mapsUrl && (
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              title={`${t.travelDirectionsHint}: ${trimmedHospital}`}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Navigation className="w-3 h-3 shrink-0" />
              {t.navigateBtn}
            </a>
          )}

          {mapsUrl && (
            <button
              type="button"
              disabled={checkingTravel}
              onClick={(e) => void handleCheckTravel(e, false)}
              title={`${t.checkTravelBtn}: ${trimmedHospital}`}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {checkingTravel ? (
                <Loader2 className="w-3 h-3 animate-spin shrink-0 text-teal-700" />
              ) : (
                <Clock className="w-3 h-3 shrink-0 text-teal-700" />
              )}
              <span>{checkingTravel ? t.checkingTravelBtn : t.checkTravelBtn}</span>
            </button>
          )}

          {trimmedHospital && (
            <>
              <button
                type="button"
                onClick={(e) => void handleRideClick(e, 'grab')}
                title={`${t.callGrabBtn}: ${trimmedHospital}`}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Car className="w-3 h-3 shrink-0 text-emerald-700" />
                {t.callGrabBtn}
              </button>

              <button
                type="button"
                onClick={(e) => void handleRideClick(e, 'bolt')}
                title={`${t.callBoltBtn}: ${trimmedHospital}`}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-teal-900 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Car className="w-3 h-3 shrink-0 text-teal-700" />
                {t.callBoltBtn}
              </button>
            </>
          )}

          {telHref && (
            <a
              href={telHref}
              onClick={(e) => e.stopPropagation()}
              title={`${t.callHospitalBtn}: ${departmentPhone}`}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-800 bg-white hover:bg-slate-50 border border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Phone className="w-3 h-3 shrink-0 text-emerald-700" />
              <span>{t.callHospitalBtn}</span>
              {size === 'md' && departmentPhone.trim() && (
                <span className="font-mono text-[11px] font-medium text-slate-600 hidden sm:inline tabular-nums">
                  ({departmentPhone.trim()})
                </span>
              )}
            </a>
          )}
        </div>
      )}

      {/* Inline Travel Estimate Result / Fallback Strip */}
      {travelResult && (
        <div
          onClick={(e) => e.stopPropagation()}
          className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs ${
            travelResult.status === 'ok'
              ? 'bg-sky-50/70 border-sky-200 text-sky-950'
              : 'bg-slate-50 border-slate-200 text-slate-700'
          }`}
        >
          {travelResult.status === 'ok' ? (
            <>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="font-semibold text-sky-900">{t.travelApproxPrefix}</span>
                <span className="font-mono font-bold tabular-nums text-sky-950">
                  ~{travelResult.distanceKm.toFixed(1)} {t.travelKmUnit} ·{' '}
                  {formatDurationLocalized(travelResult.durationMin)}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={checkingTravel}
                  onClick={(e) => void handleCheckTravel(e, true)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-800 hover:text-sky-950 whitespace-nowrap cursor-pointer disabled:opacity-50"
                >
                  <RotateCw className="w-3 h-3" />
                  {t.retryBtn}
                </button>
                {mapsUrl && (
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-800 hover:text-sky-950 underline underline-offset-2 whitespace-nowrap"
                  >
                    Google Maps
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </>
          ) : (
            <>
              <span className="leading-snug">{getTravelErrorText(travelResult)}</span>
              {mapsUrl && (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-md whitespace-nowrap shrink-0"
                >
                  <Navigation className="w-3 h-3" />
                  {t.navigateBtn}
                </a>
              )}
            </>
          )}
        </div>
      )}

      {localCopyFeedback && (
        <p className="text-xs font-medium text-emerald-700">{localCopyFeedback}</p>
      )}
    </div>
  );
};

interface HospitalAlertBannerProps {
  clinicLocation?: string;
  instructions?: string;
  compact?: boolean;
}

export const HospitalAlertBanner: React.FC<HospitalAlertBannerProps> = ({
  clinicLocation = '',
  instructions = '',
  compact = false,
}) => {
  const { t } = useLanguage();
  const hasLocation = clinicLocation.trim().length > 0;
  const hasInstructions = instructions.trim().length > 0;

  if (!hasLocation && !hasInstructions) return null;

  return (
    <div
      role="note"
      className={`bg-amber-50 border border-amber-200 rounded-lg text-amber-950 ${
        compact ? 'px-3 py-2 text-xs space-y-1' : 'px-3.5 py-2.5 text-xs sm:text-sm space-y-1.5'
      }`}
    >
      {hasLocation && (
        <div className="flex items-start gap-2 leading-snug">
          <MapPin className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold text-amber-900">{t.clinicLocationLabel}: </span>
            <span className="font-medium text-amber-950">{clinicLocation.trim()}</span>
          </div>
        </div>
      )}

      {hasInstructions && (
        <div className="flex items-start gap-2 leading-snug">
          <AlertTriangle className="w-3.5 h-3.5 text-orange-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold text-orange-900">{t.preparationLabel}: </span>
            <span className="text-amber-950 whitespace-pre-wrap">{instructions.trim()}</span>
          </div>
        </div>
      )}
    </div>
  );
};
