import { useEffect, useState } from 'react';
import { ArrowDown, Play, Handshake } from 'lucide-react';
import { HERO_STUDIO_BG_FALLBACK_URL, HERO_STUDIO_BG_URL } from '../data/seedData';
import { UI_COPY } from '../data/i18n';
import { trackEvent } from '../lib/analytics';
import { pickLocalized, sanitizeSafeUrl } from '../utils/portfolioLogic';
import type { Language, PortfolioState } from '../types/portfolio';

interface HeroSectionProps {
  profile: PortfolioState['profile'];
  lang: Language;
  activeSection: string;
  scrollProgress: number;
  reducedMotion?: boolean;
  onExploreWork: () => void;
  onOpenContact: () => void;
  onNavigateSection: (sectionId: string) => void;
}

/** Highlights the final word in crimson red for bold graphic-novel poster rhythm. */
function renderAccentHeadline(raw: string, isAr: boolean) {
  const clean = (raw || '').trim();
  const parts = clean.split(/\s+/);
  if (parts.length <= 1) {
    return <span className="text-[#DC1E26]">{clean}</span>;
  }
  const last = parts.pop()!;
  const rest = parts.join(' ');
  return (
    <>
      <span>{rest} </span>
      <span
        className={`inline-block text-[#DC1E26] ${
          isAr ? '' : '-rotate-[1.5deg] origin-bottom-left'
        }`}
      >
        {last}
      </span>
    </>
  );
}

export function HeroSection({
  profile,
  lang,
  activeSection,
  scrollProgress,
  reducedMotion = false,
  onExploreWork,
  onOpenContact,
  onNavigateSection,
}: HeroSectionProps) {
  const [pointerOffset, setPointerOffset] = useState({ x: 0, y: 0 });
  const isAr = lang === 'ar';
  const copy = UI_COPY[lang].hero;

  const customBg = sanitizeSafeUrl(profile.heroBackgroundUrl);
  const usingDefaultBg = !customBg || customBg === HERO_STUDIO_BG_URL;
  const activeBgFallback = usingDefaultBg ? HERO_STUDIO_BG_FALLBACK_URL : customBg;

  const displayName = pickLocalized(lang, profile.name, profile.nameAr);
  const displayBrand = pickLocalized(lang, profile.brand, profile.brandAr);
  const displayHeadline = pickLocalized(lang, profile.heroHeadline, profile.heroHeadlineAr);
  const displaySub = pickLocalized(lang, profile.heroSubheadline, profile.heroSubheadlineAr);
  const displayRole = pickLocalized(lang, profile.title, profile.titleAr);

  const railSections = [
    { id: 'top', label: copy.rail.top },
    { id: 'work', label: copy.rail.work },
    { id: 'about', label: copy.rail.about },
    { id: 'services', label: copy.rail.services },
    { id: 'skills', label: copy.rail.skills },
    { id: 'showreel', label: copy.rail.showreel },
    { id: 'contact', label: copy.rail.contact },
  ];

  useEffect(() => {
    if (reducedMotion) {
      setPointerOffset({ x: 0, y: 0 });
      return;
    }
    const onMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      const ny = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
      setPointerOffset({ x: nx, y: ny });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [reducedMotion]);

  const parallaxTransform = reducedMotion
    ? 'none'
    : `scale(1.035) translate3d(${pointerOffset.x * -6}px, ${pointerOffset.y * -4}px, 0)`;

  return (
    <section
      id="top"
      className="relative z-10 min-h-[100svh] flex flex-col justify-between bg-[#070709] overflow-hidden"
    >
      {/* ===================== DESKTOP FULL-BLEED CINEMATIC ARTWORK ===================== */}
      <div
        aria-hidden="true"
        className="hidden lg:block absolute inset-0 z-0 pointer-events-none select-none overflow-hidden"
      >
        <picture
          className="block w-full h-full will-change-transform"
          style={{
            transform: parallaxTransform,
            transition: 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {usingDefaultBg && <source srcSet={HERO_STUDIO_BG_URL} type="image/webp" />}
          <img
            src={activeBgFallback}
            alt=""
            fetchPriority="high"
            decoding="async"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-[70%_28%]"
          />
        </picture>

        {/* Left-only subtle scrim so the illustrated character on the right stays 100% vibrant */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#070709]/92 via-[#070709]/62 to-transparent" />
        {/* Soft top bar tint for header legibility */}
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#070709]/85 to-transparent" />
        {/* Bottom editorial blend melting into Selected Work */}
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#070709] via-[#070709]/70 to-transparent" />
      </div>

      {/* ===================== MOBILE / TABLET FRAMED ARTWORK BAND ===================== */}
      <div className="lg:hidden relative w-full pt-16 bg-[#070709]">
        <div className="relative w-full aspect-[16/10] sm:aspect-[16/9] overflow-hidden">
          <picture className="block w-full h-full">
            {usingDefaultBg && <source srcSet={HERO_STUDIO_BG_URL} type="image/webp" />}
            <img
              src={activeBgFallback}
              alt={copy.portraitAlt}
              fetchPriority="high"
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-[68%_22%]"
            />
          </picture>
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#070709] via-[#070709]/75 to-transparent"
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-[#070709]/80 to-transparent"
          />
        </div>
      </div>

      {/* ===================== HTML EDITORIAL TEXT LAYER =====================
          Outer wrapper keeps dir="ltr" so copy sits over the open LEFT studio area on desktop
          while the illustrated Samir stays unobscured on the right in both EN and AR. */}
      <div
        dir="ltr"
        className="relative z-10 mx-auto w-full max-w-[1360px] flex-1 flex items-center px-5 md:px-10 pt-2 pb-6 lg:pt-28 lg:pb-10"
      >
        <div
          dir={isAr ? 'rtl' : 'ltr'}
          className={`w-full max-w-[600px] ${isAr ? 'text-right' : 'text-left'}`}
        >
          {/* Concept kicker — stamped graphic-novel issue banner */}
          <div className="flex items-center gap-3.5 mb-3.5 md:mb-4">
            <p
              className={`inline-flex items-center gap-2 px-3 py-1 bg-[#DC1E26] text-[#FBF7EF] border-2 border-[#070709] shadow-[3px_3px_0_#F1E9D8] whitespace-nowrap ${
                isAr
                  ? 'font-ar-display text-sm sm:text-base font-extrabold -rotate-[1deg]'
                  : 'text-[10px] sm:text-[11px] font-bold tracking-[0.26em] uppercase -rotate-[1.5deg]'
              }`}
            >
              {displayBrand}
            </p>
            <span aria-hidden="true" className="h-[2px] w-10 sm:w-16 bg-[#F1E9D8]/75" />
          </div>

          {/* Creator Name & Role */}
          <p
            className={`text-[#F1E9D8] mb-1.5 ${
              isAr
                ? 'font-ar-display text-2xl sm:text-3xl font-extrabold leading-[1.25]'
                : 'text-sm sm:text-base font-bold tracking-[0.34em] uppercase'
            }`}
          >
            {displayName}
          </p>
          <p
            className={`text-[#D8CEBC] mb-5 md:mb-6 ${
              isAr
                ? 'text-sm sm:text-base font-medium leading-relaxed'
                : 'text-xs sm:text-sm font-medium tracking-[0.2em] uppercase'
            }`}
          >
            {displayRole}
          </p>

          {/* Monumental Graphic-Novel HTML Headline */}
          <h1
            className={`text-[#F1E9D8] text-balance mb-5 md:mb-6 drop-shadow-[0_6px_0_rgba(7,7,9,0.9)] ${
              isAr
                ? 'font-ar-display font-black text-[clamp(2.55rem,5.4vw,4.8rem)] leading-[1.24]'
                : 'font-display uppercase text-[clamp(3rem,6.5vw,5.8rem)] leading-[0.92] tracking-[0.01em]'
            }`}
          >
            {renderAccentHeadline(displayHeadline, isAr)}
          </h1>

          {/* Description */}
          <p
            className={`text-[#E5DCCB] max-w-[44ch] mb-7 md:mb-9 drop-shadow-[0_2px_14px_rgba(0,0,0,0.7)] ${
              isAr
                ? 'font-ar-body text-base sm:text-lg leading-[1.9] font-normal'
                : 'text-sm sm:text-base leading-[1.72]'
            }`}
          >
            {displaySub}
          </p>

          {/* Primary & Secondary Tactile Graphic-Novel CTAs */}
          <div className="flex flex-wrap items-center gap-3.5 md:gap-4">
            <button
              type="button"
              onClick={onExploreWork}
              className={`comic-btn inline-flex items-center gap-2.5 px-6 md:px-7 py-3.5 text-xs sm:text-sm font-bold bg-[#DC1E26] text-[#FBF7EF] border-2 border-[#070709] hover:bg-[#EF2A33] whitespace-nowrap shrink-0 cursor-pointer ${
                isAr ? 'font-ar-body' : 'tracking-[0.08em] uppercase'
              }`}
            >
              <Play className={`w-3.5 h-3.5 fill-current ${isAr ? 'rotate-180' : ''}`} />
              <span>{copy.exploreWork}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                trackEvent('contact_click', { source: 'hero' });
                onOpenContact();
              }}
              className={`comic-btn inline-flex items-center gap-2.5 px-6 md:px-7 py-3.5 text-xs sm:text-sm font-bold border-2 border-[#F1E9D8] text-[#F1E9D8] bg-[#0B0A0D]/90 hover:bg-[#F1E9D8] hover:text-[#070709] whitespace-nowrap shrink-0 cursor-pointer ${
                isAr ? 'font-ar-body' : 'tracking-[0.06em] uppercase'
              }`}
            >
              <Handshake className="w-4 h-4 text-[#DC1E26]" />
              <span>{copy.letsWork}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom scroll cue & minimal film-progress hairline */}
      <div className="relative z-10 mx-auto w-full max-w-[1360px] px-5 md:px-10 pb-5 md:pb-7 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-4 text-xs">
          <button
            type="button"
            onClick={onExploreWork}
            className={`inline-flex items-center gap-2 text-[#D8CEBC] hover:text-[#F1E9D8] transition-colors cursor-pointer ${
              isAr ? 'font-medium' : 'uppercase tracking-[0.2em]'
            }`}
          >
            <ArrowDown className="w-3.5 h-3.5 text-[#DC1E26]" />
            <span>{copy.scrollDown}</span>
          </button>

          <p className="font-mono-tabular text-[#A89E8E] text-[11px]" dir="ltr">
            GIZA, EGYPT · EST. ~5 YRS
          </p>
        </div>

        <div aria-hidden="true" className="relative h-[1px] w-full bg-[#F1E9D8]/[0.14] overflow-hidden">
          <div
            className={`h-full bg-[#DC1E26] transition-transform duration-100 ${
              isAr ? 'origin-right' : 'origin-left'
            }`}
            style={{ transform: `scaleX(${Math.max(0.04, Math.min(1, scrollProgress))})` }}
          />
        </div>
      </div>

      {/* Minimal vertical section navigation rail */}
      <nav
        aria-label={isAr ? 'شريط التنقل السريع' : 'Section progress navigation'}
        className={`hidden xl:flex fixed top-1/2 -translate-y-1/2 z-30 flex-col items-center gap-3 px-1.5 py-3 rounded-full bg-[#0E0D10]/85 border border-[#F1E9D8]/[0.12] ${
          isAr ? 'left-4' : 'right-4'
        }`}
      >
        {railSections.map((sec) => {
          const active = activeSection === sec.id;
          return (
            <button
              key={sec.id}
              type="button"
              aria-label={sec.label}
              title={sec.label}
              onClick={() => onNavigateSection(sec.id)}
              className={`rounded-full transition-all cursor-pointer ${
                active
                  ? 'w-1.5 h-5 bg-[#DC1E26]'
                  : 'w-1.5 h-1.5 bg-[#F1E9D8]/30 hover:bg-[#F1E9D8]/75'
              }`}
            />
          );
        })}
      </nav>
    </section>
  );
}
