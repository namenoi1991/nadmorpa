import React from 'react';

interface HeroBannerIllustrationProps {
  className?: string;
}

/**
 * Clean, zero-text Cozy Mint & Coral editorial vector illustration
 * depicting a family appointment calendar, pill bottle, capsule, stethoscope, and coral heart.
 * Separate from the 3D square launcher app icon so no logo is repeated inside the app.
 */
export const HeroBannerIllustration: React.FC<HeroBannerIllustrationProps> = ({
  className = '',
}) => {
  return (
    <svg
      viewBox="0 0 320 260"
      fill="none"
      role="img"
      aria-label="ภาพประกอบสมุดนัดหมอและตารางยาครอบครัว"
      className={className}
    >
      {/* Soft organic Mint background blobs */}
      <circle cx="195" cy="135" r="108" fill="#E8F8F5" />
      <circle cx="110" cy="185" r="56" fill="#D1F2EB" fillOpacity="0.65" />
      <circle cx="268" cy="64" r="24" fill="#FFF0F0" />

      {/* Subtle stethoscope curve */}
      <path
        d="M52 135C44 185 88 220 132 204C162 193 166 156 196 152"
        stroke="#008080"
        strokeWidth="6"
        strokeLinecap="round"
        strokeOpacity="0.22"
      />
      <circle cx="52" cy="128" r="9" fill="#FFFFFF" stroke="#008080" strokeWidth="4" />
      <circle cx="52" cy="128" r="3" fill="#1ABC9C" />

      {/* Cozy Spiral Appointment Notebook / Calendar Card */}
      <g>
        <rect x="96" y="54" width="150" height="162" rx="22" fill="#008080" fillOpacity="0.08" transform="translate(0,8)" />
        <rect x="96" y="54" width="150" height="162" rx="22" fill="#FFFFFF" stroke="#A3E4D7" strokeWidth="2.5" />
        {/* Mint Header Band */}
        <path
          d="M96 76C96 63.85 105.85 54 118 54H224C236.15 54 246 63.85 246 76V96H96V76Z"
          fill="#1ABC9C"
        />
        {/* Binding Rings */}
        <rect x="128" y="42" width="12" height="24" rx="6" fill="#FFFFFF" stroke="#16A085" strokeWidth="2.5" />
        <rect x="165" y="42" width="12" height="24" rx="6" fill="#FFFFFF" stroke="#16A085" strokeWidth="2.5" />
        <rect x="202" y="42" width="12" height="24" rx="6" fill="#FFFFFF" stroke="#16A085" strokeWidth="2.5" />

        {/* Subtle header lines */}
        <rect x="116" y="74" width="66" height="8" rx="4" fill="#FFFFFF" fillOpacity="0.88" />
        <circle cx="222" cy="78" r="6" fill="#FFF0F0" />

        {/* Calendar Grid Slots */}
        <rect x="116" y="114" width="24" height="20" rx="6" fill="#E8F8F5" />
        <rect x="148" y="114" width="24" height="20" rx="6" fill="#E8F8F5" />
        <rect x="180" y="114" width="24" height="20" rx="6" fill="#FF6B6B" />
        <rect x="212" y="114" width="18" height="20" rx="6" fill="#F4F6F8" />

        <rect x="116" y="144" width="24" height="20" rx="6" fill="#1ABC9C" />
        <rect x="148" y="144" width="24" height="20" rx="6" fill="#E8F8F5" />
        <rect x="180" y="144" width="24" height="20" rx="6" fill="#E8F8F5" />
        <rect x="212" y="144" width="18" height="20" rx="6" fill="#FFF0F0" />

        <rect x="116" y="174" width="24" height="20" rx="6" fill="#F4F6F8" />
        <rect x="148" y="174" width="24" height="20" rx="6" fill="#E8F8F5" />
        <rect x="180" y="174" width="50" height="20" rx="10" fill="#E8F8F5" />
        <path
          d="M196 184L201 189L212 179"
          stroke="#16A085"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* Cozy Pill Bottle (bottom-left foreground) */}
      <g transform="translate(52, 138)">
        <rect x="8" y="18" width="44" height="58" rx="12" fill="#FFFFFF" stroke="#16A085" strokeWidth="2.5" />
        <rect x="12" y="0" width="36" height="18" rx="5" fill="#1ABC9C" />
        <rect x="8" y="34" width="44" height="22" fill="#E8F8F5" />
        <path d="M30 39V51M24 45H36" stroke="#16A085" strokeWidth="2.8" strokeLinecap="round" />
      </g>

      {/* Cute Coral & Cream Capsule (bottom-right foreground) */}
      <g transform="translate(222, 178) rotate(-24)">
        <rect x="0" y="0" width="54" height="26" rx="13" fill="#FFFFFF" stroke="#E74C3C" strokeWidth="2.2" />
        <path d="M27 0H41C48.18 0 54 5.82 54 13C54 20.18 48.18 26 41 26H27V0Z" fill="#FF6B6B" />
        <rect x="8" y="6" width="12" height="5" rx="2.5" fill="#E8F8F5" />
      </g>

      {/* Floating Coral Heart Badge */}
      <g transform="translate(248, 36)">
        <circle cx="20" cy="20" r="20" fill="#FFFFFF" stroke="#FFE0E0" strokeWidth="2" />
        <path
          d="M20 28.5C12.5 23.8 10 19.8 10 16.4C10 13.4 12.3 11.2 15.1 11.2C17.1 11.2 18.9 12.3 20 14C21.1 12.3 22.9 11.2 24.9 11.2C27.7 11.2 30 13.4 30 16.4C30 19.8 27.5 23.8 20 28.5Z"
          fill="#FF6B6B"
        />
      </g>

      {/* Tiny Accent Dots */}
      <circle cx="72" cy="82" r="5" fill="#1ABC9C" fillOpacity="0.45" />
      <circle cx="282" cy="128" r="4" fill="#FF6B6B" fillOpacity="0.55" />
      <circle cx="80" cy="54" r="3" fill="#FF6B6B" fillOpacity="0.4" />
    </svg>
  );
};
