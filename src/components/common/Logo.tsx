import React from 'react';
import { getAssetUrl } from '../../utils/assetUrl';

interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  theme?: 'dark' | 'light'; // dark = for dark backgrounds (white text), light = for light backgrounds (navy text)
  brand?: 'shiftora' | 'toter';
}

export const Logo: React.FC<LogoProps> = ({
  className = '',
  size = 'md',
  theme = 'light',
  brand = 'shiftora',
}) => {
  // Dimension scales
  const dimensions = {
    sm: {
      image: 'w-8 h-8 sm:w-9 sm:h-9',
      title: 'text-xl sm:text-2xl',
      subtitle: 'text-[9px] sm:text-[10px]',
      gap: 'gap-2 sm:gap-2.5',
    },
    md: {
      image: 'w-10 h-10 sm:w-12 sm:h-12',
      title: 'text-2xl sm:text-3xl',
      subtitle: 'text-[10px] sm:text-[11px]',
      gap: 'gap-2.5 sm:gap-3',
    },
    lg: {
      image: 'w-12 h-12 sm:w-14 sm:h-14',
      title: 'text-3xl sm:text-4xl',
      subtitle: 'text-xs sm:text-sm',
      gap: 'gap-3 sm:gap-3.5',
    },
  };

  const currentDim = dimensions[size];
  const mainTextColor = theme === 'dark' ? 'text-white' : 'text-slate-900';
  const subTextColor = theme === 'dark' ? 'text-slate-300' : 'text-slate-600';

  if (brand === 'toter') {
    return (
      <div className={`inline-flex items-center ${currentDim.gap} select-none group ${className}`}>
        {/* Official Toter Moving Logistics Symbol */}
        <img
          src={getAssetUrl('/images/dynamic-t-logistics-logo.png')}
          alt="Toter Logo Symbol"
          className={`${currentDim.image} object-contain rounded-full shrink-0 group-hover:scale-105 transition-transform duration-200 drop-shadow-sm`}
          loading="eager"
        />

        {/* Brand Text: Bold modern TOTER with PACKERS & MOVERS subtitle */}
        <div className="flex flex-col justify-center leading-none">
          <span
            className={`${currentDim.title} font-black italic tracking-wider uppercase font-sans ${mainTextColor} flex items-baseline`}
          >
            TOT<span className="text-[#FF6B00]">ER</span>
          </span>
          <span
            className={`${currentDim.subtitle} uppercase font-extrabold tracking-[0.2em] ${subTextColor} mt-1`}
          >
            PACKERS &amp; MOVERS
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center ${currentDim.gap} select-none group ${className}`}>
      {/* Shiftora Logistics Speed Emblem preserving Navy Blue, Orange & White identity */}
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={`${currentDim.image} rounded-full shrink-0 group-hover:scale-105 transition-transform duration-200 drop-shadow-sm`}
      >
        <circle cx="32" cy="32" r="30" fill="#081426" stroke="#FF6B00" strokeWidth="3" />
        {/* Dynamic Orange Speed Arc */}
        <path
          d="M15 21C22 12 41 11 49 20"
          stroke="#FF6B00"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M49 43C42 52 23 53 15 44"
          stroke="#FF6B00"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        {/* Motion Speed Lines */}
        <path d="M10 27H18" stroke="#FF6B00" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M8 32H16" stroke="#FF6B00" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M11 37H18" stroke="#FF6B00" strokeWidth="2.5" strokeLinecap="round" />
        {/* Stylized Bold Italic "S" Moving Arrow */}
        <path
          d="M43 22H28.5C24.5 22 22 24.4 22 27.6C22 30.8 24.5 32.5 29.2 33.4L34.5 34.4C37.2 34.9 38.4 35.9 38.4 37.5C38.4 39.2 36.8 40.3 34 40.3H21.5L23.5 45H35.5C41.5 45 45 41.9 45 37.3C45 33.4 42.2 31.1 36.6 30L31.4 29C29.1 28.5 28 27.7 28 26.5C28 25.1 29.5 24.2 32.2 24.2H41.5L43 22Z"
          fill="#FFFFFF"
        />
        <path d="M41.5 22L48.5 24.5L42.5 28.2L41.5 22Z" fill="#FF6B00" />
      </svg>

      {/* Brand Text: Bold modern SHIFTORA with LOGISTICS subtitle */}
      <div className="flex flex-col justify-center leading-none">
        <span
          className={`${currentDim.title} font-black italic tracking-wider uppercase font-sans ${mainTextColor} flex items-baseline`}
        >
          SHIFT<span className="text-[#FF6B00]">ORA</span>
        </span>
        <span
          className={`${currentDim.subtitle} uppercase font-extrabold tracking-[0.22em] ${subTextColor} mt-1`}
        >
          LOGISTICS
        </span>
      </div>
    </div>
  );
};
