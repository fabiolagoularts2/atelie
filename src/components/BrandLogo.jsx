import React from 'react';

export default function BrandLogo({ size = 'md' }) {
  const boxClass =
    size === 'sm'
      ? 'w-9 h-9 rounded-xl'
      : 'w-10 h-10 sm:w-11 sm:h-11 rounded-2xl';
  const svgClass = size === 'sm' ? 'w-5 h-5' : 'w-6 h-6';

  return (
    <div
      className={`${boxClass} bg-gradient-to-br from-brand-500 to-brand-800 text-cream-50 flex items-center justify-center shrink-0 shadow-sm ring-1 ring-brand-200/80`}
    >
      <svg viewBox="0 0 64 64" className={svgClass} fill="none" aria-hidden="true">
        <path
          d="M23 19c3-4 6.2-6 9-6s6 2 9 6"
          stroke="#ebd2dd"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M32 50c-1.2 0-2.2-.4-3-1.2C21.2 41.3 15 35.8 15 28.4c0-4.9 3.9-8.8 8.8-8.8 3.2 0 6.1 1.6 8.2 4.1 2.1-2.5 5-4.1 8.2-4.1 4.9 0 8.8 3.9 8.8 8.8 0 7.4-6.2 12.9-14 20.4-.8.8-1.8 1.2-3 1.2z"
          fill="#fdfcfb"
        />
      </svg>
    </div>
  );
}
