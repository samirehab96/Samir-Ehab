import { useEffect, useState } from 'react';
import { UI_COPY } from '../data/i18n';
import type { Language } from '../types/portfolio';
import { BRAND_LOGO_URL } from '../data/seedData';
import { sanitizeSafeUrl } from '../utils/portfolioLogic';

interface LoadingScreenProps {
  logoUrl?: string;
  lang: Language;
  reducedMotion: boolean;
  onComplete: () => void;
}

export function LoadingScreen({
  logoUrl,
  lang,
  reducedMotion,
  onComplete,
}: LoadingScreenProps) {
  const [fading, setFading] = useState(false);
  const safeLogo = sanitizeSafeUrl(logoUrl) || BRAND_LOGO_URL;
  const copy = UI_COPY[lang].loading;

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (reducedMotion || params.get('autostart') === '1') {
      onComplete();
      return;
    }

    const fadeTimer = window.setTimeout(() => setFading(true), 880);
    const doneTimer = window.setTimeout(() => onComplete(), 1220);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [reducedMotion, onComplete]);

  return (
    <div
      role="status"
      aria-label={copy.sub}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#070709] px-6 transition-opacity duration-350 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="relative flex flex-col items-center">
        <div
          aria-hidden="true"
          className="w-28 h-28 rounded-full absolute -top-2 blur-3xl bg-[#DC1E26]/20 pointer-events-none"
        />
        <img
          src={safeLogo}
          alt="Samir Ehab logo"
          referrerPolicy="no-referrer"
          className="relative z-10 w-24 h-24 sm:w-28 sm:h-28 object-contain mb-5"
        />
        <p
          className={`text-[#F1E9D8] mb-1.5 ${
            lang === 'ar'
              ? 'font-ar-display font-bold text-xl'
              : 'text-xs sm:text-sm tracking-[0.34em] uppercase font-medium'
          }`}
        >
          {copy.tagline}
        </p>
        <p className="text-xs text-[#8F877B] mb-6">{copy.sub}</p>

        <div className="w-44 h-[2px] bg-[#F1E9D8]/15 overflow-hidden">
          <div className="h-full w-full bg-[#DC1E26] animate-shutter-progress" />
        </div>
      </div>
    </div>
  );
}
