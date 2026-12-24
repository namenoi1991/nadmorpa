import React from 'react';

interface BrandWordmarkProps {
  /** 'dark' sits on White/Cream header (Mint emblem + Soft Teal text); 'light' sits on Mint sidebar (White emblem + White text) */
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  subtitle?: string;
  className?: string;
}

/**
 * Option 1 Horizontal Header Logo Lockup ("สมุดนัดหมอ").
 * Seamless line-art house roof flowing into a heart/stethoscope outline (no square box!)
 * paired with Playpen Sans Thai strictly for the brand wordmark.
 */
export const BrandWordmark: React.FC<BrandWordmarkProps> = ({
  variant = 'dark',
  size = 'md',
  label = 'สมุดนัดหมอ',
  subtitle,
  className = '',
}) => {
  const isLight = variant === 'light';
  const strokeColor = isLight ? '#FFFFFF' : '#1ABC9C';
  const heartColor = isLight ? '#FFFFFF' : '#1ABC9C';
  const textColor = isLight ? 'text-white' : 'text-[#008080]';

  const emblemSize =
    size === 'sm' ? 'w-9 h-8' : size === 'lg' ? 'w-12 h-11' : 'w-10 h-9';
  const textSize =
    size === 'sm'
      ? 'text-[19px]'
      : size === 'lg'
        ? 'text-[26px]'
        : 'text-[22px]';

  return (
    <div className={`inline-flex items-center gap-2 min-w-0 select-none ${className}`}>
      {/* Seamless Line-Art House + Continuous Heart/Stethoscope Mark (Option 1 — NO box!) */}
      <svg
        viewBox="0 0 48 42"
        fill="none"
        aria-hidden="true"
        className={`${emblemSize} shrink-0`}
      >
        {/* Outer cozy house roof & walls (open rounded stroke) */}
        <path
          d="M5.5 21.5L22.2 6.8C23.2 5.9 24.8 5.9 25.8 6.8L42.5 21.5"
          stroke={strokeColor}
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M11 17.8V31.5C11 34.5 13.5 37 16.5 37H31.5C34.5 37 37 34.5 37 31.5V17.8"
          stroke={strokeColor}
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Integrated continuous heart curve echoing a stethoscope inside the house */}
        <path
          d="M24 31.8C24 31.8 16.4 26.8 16.4 21.5C16.4 18.8 18.4 17 20.8 17C22.2 17 23.4 17.8 24 19C24.6 17.8 25.8 17 27.2 17C29.6 17 31.6 18.8 31.6 21.5C31.6 26.8 24 31.8 24 31.8Z"
          stroke={heartColor}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <div className="min-w-0 leading-none">
        <span
          className={`font-logo font-bold tracking-tight block whitespace-nowrap leading-none ${textSize} ${textColor}`}
        >
          {label}
        </span>
        {subtitle && (
          <span
            className={`font-sans text-[11px] block truncate mt-1 leading-tight ${
              isLight ? 'text-white/85' : 'text-[#636E72]'
            }`}
          >
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
};
