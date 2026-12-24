import React from 'react';

interface BrandWordmarkProps {
  /** 'light' sits on Mint (#1ABC9C) header/sidebar; 'dark' sits on Cream/White surfaces */
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  subtitle?: string;
  className?: string;
}

/**
 * Horizontal in-app wordmark logo ("สมุดนัดหมอ").
 * Uses a minimal house + medical-cross + coral-heart emblem (no text inside the emblem)
 * paired with Playpen Sans Thai strictly for the brand wordmark.
 */
export const BrandWordmark: React.FC<BrandWordmarkProps> = ({
  variant = 'light',
  size = 'md',
  label = 'สมุดนัดหมอ',
  subtitle,
  className = '',
}) => {
  const isLight = variant === 'light';

  const emblemSize =
    size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-11 h-11' : 'w-9 h-9';
  const textSize =
    size === 'sm'
      ? 'text-[17px]'
      : size === 'lg'
        ? 'text-[22px]'
        : 'text-[19px]';

  return (
    <div className={`inline-flex items-center gap-2.5 min-w-0 select-none ${className}`}>
      {/* Minimal House + Cross + Coral Heart Emblem (separate from the 3D launcher app icon) */}
      <svg
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
        className={`${emblemSize} shrink-0`}
      >
        <rect
          x="1"
          y="1"
          width="38"
          height="38"
          rx="12"
          fill={isLight ? '#FFFFFF' : '#E8F8F5'}
          fillOpacity={isLight ? 0.96 : 1}
        />
        {/* Cozy house roof */}
        <path
          d="M9.5 20.5L20 11.5L30.5 20.5"
          stroke={isLight ? '#008080' : '#16A085'}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* House body */}
        <path
          d="M12.5 19V29C12.5 30.1 13.4 31 14.5 31H25.5C26.6 31 27.5 30.1 27.5 29V19"
          stroke={isLight ? '#008080' : '#16A085'}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Medical plus inside house */}
        <path
          d="M20 20.2V26.8M16.7 23.5H23.3"
          stroke="#1ABC9C"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        {/* Warm coral heart accent floating top-right */}
        <path
          d="M28.5 11.8C27.5 10.6 25.8 10.7 25.2 12C24.6 13.2 25.7 14.3 28.5 16C31.3 14.3 32.4 13.2 31.8 12C31.2 10.7 29.5 10.6 28.5 11.8Z"
          fill="#FF6B6B"
        />
      </svg>

      <div className="min-w-0 leading-none">
        <span
          className={`font-logo font-bold tracking-tight block whitespace-nowrap leading-tight ${textSize} ${
            isLight ? 'text-white' : 'text-[#008080]'
          }`}
        >
          {label}
        </span>
        {subtitle && (
          <span
            className={`font-sans text-[11px] block truncate mt-0.5 leading-tight ${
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
