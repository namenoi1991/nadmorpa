import React from 'react';

interface BrandWordmarkProps {
  /** 'dark' sits directly on pure White header; 'light' sits inside a crisp white pill on the Mint sidebar */
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  subtitle?: string;
  className?: string;
}

/**
 * Horizontal Soft 3D Tactile Brand Logo ("สมุดนัดหมอ").
 * Renders the user-selected transparent 3D emblem + Mint/Coral wordmark (/navbar-logo.png).
 */
export const BrandWordmark: React.FC<BrandWordmarkProps> = ({
  variant = 'dark',
  size = 'md',
  label = 'สมุดนัดหมอ',
  className = '',
}) => {
  const isLight = variant === 'light';

  const imgHeight =
    size === 'sm'
      ? 'h-8 xs:h-9'
      : size === 'lg'
        ? 'h-12'
        : 'h-10 sm:h-11';

  if (isLight) {
    return (
      <div
        className={`inline-flex items-center justify-center bg-white rounded-2xl px-3 py-2 shadow-[0_4px_14px_-4px_rgba(0,0,0,0.18)] w-full select-none ${className}`}
      >
        <img
          src="/navbar-logo.png"
          alt={label}
          className="h-9 w-auto max-w-full object-contain"
        />
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center min-w-0 select-none ${className}`}>
      <img
        src="/navbar-logo.png"
        alt={label}
        className={`${imgHeight} w-auto max-w-full object-contain shrink-0`}
      />
    </div>
  );
};
