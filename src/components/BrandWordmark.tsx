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
 * Uses the text-free 3D clay home+calendar+heart emblem (/brand-icon-3d.png)
 * paired horizontally with Playpen Sans Thai strictly for the brand wordmark.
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
    size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-12 h-12' : 'w-10 h-10';
  const textSize =
    size === 'sm'
      ? 'text-[17px]'
      : size === 'lg'
        ? 'text-[22px]'
        : 'text-[19px]';

  return (
    <div className={`inline-flex items-center gap-2.5 min-w-0 select-none ${className}`}>
      <div
        className={`${emblemSize} shrink-0 rounded-[12px] flex items-center justify-center ${
          isLight
            ? 'bg-white/95 p-0.5 shadow-[0_3px_10px_-2px_rgba(0,0,0,0.18)]'
            : 'drop-shadow-[0_3px_8px_rgba(0,128,128,0.18)]'
        }`}
      >
        <img
          src="/brand-icon-3d.png"
          alt=""
          aria-hidden="true"
          className="w-full h-full object-contain"
        />
      </div>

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
