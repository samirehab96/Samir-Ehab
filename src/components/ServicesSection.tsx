import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Clapperboard,
  Film,
  Image as ImageIcon,
  Layers,
  Palette,
  PlaySquare,
} from 'lucide-react';
import { UI_COPY } from '../data/i18n';
import { pickLocalized } from '../utils/portfolioLogic';
import type { Language, ServiceItem } from '../types/portfolio';

interface ServicesSectionProps {
  services: ServiceItem[];
  lang: Language;
  onStartProject?: () => void;
}

function ServiceIcon({ icon, className = 'w-5 h-5' }: { icon: ServiceItem['icon']; className?: string }) {
  switch (icon) {
    case 'video':
      return <Clapperboard className={className} />;
    case 'design':
      return <Palette className={className} />;
    case 'poster':
      return <ImageIcon className={className} />;
    case 'social':
      return <Layers className={className} />;
    case 'thumbnail':
      return <PlaySquare className={className} />;
    default:
      return <Film className={className} />;
  }
}

/**
 * Lightweight animated cartoon red-noir miniature scene for each service.
 * Built strictly with CSS/SVG so it matches Samir's illustrated world at ~0KB cost.
 */
function ServiceScene({ icon }: { icon: ServiceItem['icon'] }) {
  return (
    <div
      dir="ltr"
      aria-hidden="true"
      className="relative w-full h-44 sm:h-48 mb-6 bg-[#070709] border-2 border-[#F1E9D8]/25 overflow-hidden select-none"
    >
      {/* Subtle halftone dot sky + diagonal crimson ink beam */}
      <div className="absolute inset-0 comic-halftone opacity-55" />
      <div
        className="absolute -right-8 -top-8 w-40 h-56 bg-[#DC1E26]/18 -rotate-12 pointer-events-none"
      />

      {icon === 'video' && (
        <div className="relative z-10 h-full w-full p-4 flex flex-col justify-between">
          {/* Top monitor preview */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex-1 h-16 bg-[#131217] border-2 border-[#F1E9D8]/30 relative overflow-hidden flex items-center justify-center">
              <div className="absolute inset-x-0 bottom-0 h-5 bg-[#DC1E26]/35" />
              <div className="w-8 h-8 rounded-full bg-[#DC1E26] border-2 border-[#070709] shadow-[2px_2px_0_#F1E9D8]" />
              <div className="w-4 h-7 bg-[#070709] -ml-6 mt-4 relative z-10 rounded-t-sm" />
              <span className="absolute top-1.5 left-2 w-2 h-2 rounded-full bg-[#DC1E26] animate-pulse" />
            </div>
            <div className="flex flex-col gap-1.5 w-14">
              <div className="h-3 bg-[#DC1E26] border border-[#070709]" />
              <div className="h-3 bg-[#F1E9D8]/75 border border-[#070709]" />
              <div className="h-3 bg-[#F1E9D8]/25 border border-[#070709]" />
              <div className="h-3 bg-[#DC1E26]/55 border border-[#070709]" />
            </div>
          </div>

          {/* Animated editing timeline tracks + moving playhead */}
          <div className="relative h-16 border-t-2 border-[#F1E9D8]/20 pt-2.5 flex flex-col gap-2">
            <div className="flex gap-1.5 h-3.5">
              <div className="w-[26%] bg-[#DC1E26] border border-[#070709]" />
              <div className="w-[38%] bg-[#F1E9D8] border border-[#070709]" />
              <div className="w-[24%] bg-[#DC1E26]/85 border border-[#070709]" />
            </div>
            <div className="flex gap-1.5 h-3">
              <div className="w-[14%] bg-[#3A3430] border border-[#F1E9D8]/25" />
              <div className="w-[46%] bg-[#8B1217] border border-[#070709]" />
              <div className="w-[32%] bg-[#3A3430] border border-[#F1E9D8]/25" />
            </div>
            <div className="flex gap-1 h-2 items-end opacity-75">
              {[40, 75, 55, 95, 65, 85, 45, 70, 90, 50, 80, 60, 100, 55, 72, 48, 88].map((h, i) => (
                <div
                  key={i}
                  className="flex-1 bg-[#F1E9D8]/65"
                  style={{ height: `${h}%` }}
                />
              ))}
            </div>
            {/* Moving crimson playhead */}
            <div
              className="animate-playhead absolute top-0 bottom-0 w-[2px] bg-[#DC1E26] shadow-[0_0_8px_#DC1E26]"
            >
              <div className="absolute -top-1 -left-[5px] w-3 h-3 bg-[#DC1E26] border border-[#070709] rotate-45" />
            </div>
          </div>
        </div>
      )}

      {icon === 'design' && (
        <div className="relative z-10 h-full w-full flex items-center justify-center p-4">
          {/* Comic artboard sheet */}
          <div className="relative w-44 h-32 bg-[#F1E9D8] border-2 border-[#070709] shadow-[6px_6px_0_#DC1E26] -rotate-2 p-3 flex flex-col justify-between animate-float-gentle">
            <div className="flex items-center justify-between">
              <div className="flex gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[#DC1E26] border border-[#070709]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#070709]" />
              </div>
              <div className="w-12 h-2 bg-[#070709]/80" />
            </div>
            <div className="flex items-end gap-2">
              <div className="w-12 h-14 bg-[#DC1E26] border-2 border-[#070709] -rotate-3" />
              <div className="flex-1 flex flex-col gap-1.5 pb-1">
                <div className="h-3 bg-[#070709] w-full" />
                <div className="h-2 bg-[#070709]/60 w-4/5" />
                <div className="h-2 bg-[#DC1E26] w-2/3" />
              </div>
            </div>
            {/* Vector corner handles */}
            <span className="absolute -top-1.5 -left-1.5 w-3 h-3 bg-[#F1E9D8] border-2 border-[#070709]" />
            <span className="absolute -top-1.5 -right-1.5 w-3 h-3 bg-[#F1E9D8] border-2 border-[#070709]" />
            <span className="absolute -bottom-1.5 -left-1.5 w-3 h-3 bg-[#F1E9D8] border-2 border-[#070709]" />
            <span className="absolute -bottom-1.5 -right-1.5 w-3 h-3 bg-[#F1E9D8] border-2 border-[#070709]" />
          </div>

          {/* Floating swatch cards */}
          <div className="absolute right-6 top-5 flex flex-col gap-1.5 rotate-6">
            <div className="w-9 h-7 bg-[#DC1E26] border-2 border-[#070709] shadow-[2px_2px_0_#000]" />
            <div className="w-9 h-7 bg-[#F1E9D8] border-2 border-[#070709] shadow-[2px_2px_0_#000]" />
            <div className="w-9 h-7 bg-[#17161A] border-2 border-[#F1E9D8]/60 shadow-[2px_2px_0_#000]" />
          </div>

          {/* Stylized pen nib SVG */}
          <svg
            viewBox="0 0 64 64"
            className="absolute left-6 bottom-4 w-11 h-11 drop-shadow-[3px_3px_0_#000] -rotate-12"
          >
            <path d="M12 52 L28 14 L52 38 Z" fill="#F1E9D8" stroke="#070709" strokeWidth="3" />
            <path d="M28 14 L36 30 L52 38" fill="#DC1E26" stroke="#070709" strokeWidth="2.5" />
            <circle cx="32" cy="34" r="4" fill="#070709" />
          </svg>
        </div>
      )}

      {icon === 'poster' && (
        <div className="relative z-10 h-full w-full flex items-center justify-center gap-3 px-4">
          {/* Left poster */}
          <div className="w-20 h-32 bg-[#16151B] border-2 border-[#F1E9D8]/50 shadow-[4px_4px_0_#000] -rotate-6 p-2 flex flex-col justify-between transition-transform">
            <div className="w-full h-16 bg-gradient-to-b from-[#DC1E26] to-[#2B090C] border border-[#070709] relative overflow-hidden">
              <div className="w-8 h-8 rounded-full bg-[#F1E9D8] mx-auto mt-2" />
            </div>
            <div className="space-y-1">
              <div className="h-2 bg-[#F1E9D8] w-4/5 mx-auto" />
              <div className="h-1.5 bg-[#DC1E26] w-1/2 mx-auto" />
            </div>
          </div>

          {/* Center hero poster */}
          <div className="w-24 h-36 bg-[#F1E9D8] border-2 border-[#070709] shadow-[6px_6px_0_#DC1E26] p-2 flex flex-col justify-between animate-float-gentle relative z-10">
            <div className="w-full h-22 bg-[#070709] border border-[#070709] relative overflow-hidden flex items-center justify-center">
              <div className="w-14 h-14 rounded-full bg-[#DC1E26] -mb-4" />
              <div className="w-5 h-10 bg-[#070709] absolute bottom-0 rounded-t-sm" />
            </div>
            <div className="space-y-1 pt-1">
              <div className="h-2.5 bg-[#070709] w-full" />
              <div className="h-1.5 bg-[#DC1E26] w-2/3 mx-auto" />
            </div>
          </div>

          {/* Right poster */}
          <div className="w-20 h-32 bg-[#210A0D] border-2 border-[#F1E9D8]/50 shadow-[4px_4px_0_#000] rotate-6 p-2 flex flex-col justify-between">
            <div className="w-full h-16 bg-[#070709] border border-[#DC1E26]/60 relative flex items-center justify-center">
              <div className="w-10 h-10 border-2 border-[#F1E9D8]/70 rotate-45" />
            </div>
            <div className="space-y-1">
              <div className="h-2 bg-[#DC1E26] w-5/6 mx-auto" />
              <div className="h-1.5 bg-[#F1E9D8]/75 w-1/2 mx-auto" />
            </div>
          </div>
        </div>
      )}

      {icon === 'film' && (
        <div className="relative z-10 h-full w-full flex flex-col justify-between">
          {/* Top perforated strip */}
          <div className="h-4 w-full bg-[#121115] border-b border-[#F1E9D8]/20 film-sprockets" />

          <div className="flex-1 flex items-center justify-center gap-6 px-4">
            {/* Spinning illustrated film reel */}
            <svg
              viewBox="0 0 100 100"
              className="w-24 h-24 shrink-0 animate-[spin_14s_linear_infinite] drop-shadow-[4px_4px_0_#000]"
            >
              <circle cx="50" cy="50" r="44" fill="#17161A" stroke="#F1E9D8" strokeWidth="4" />
              <circle cx="50" cy="50" r="34" fill="none" stroke="#DC1E26" strokeWidth="3" strokeDasharray="8 6" />
              <circle cx="50" cy="24" r="10" fill="#070709" stroke="#F1E9D8" strokeWidth="2.5" />
              <circle cx="75" cy="50" r="10" fill="#070709" stroke="#F1E9D8" strokeWidth="2.5" />
              <circle cx="50" cy="76" r="10" fill="#070709" stroke="#F1E9D8" strokeWidth="2.5" />
              <circle cx="25" cy="50" r="10" fill="#070709" stroke="#F1E9D8" strokeWidth="2.5" />
              <circle cx="50" cy="50" r="8" fill="#DC1E26" stroke="#F1E9D8" strokeWidth="2" />
            </svg>

            {/* Clapperboard */}
            <div className="w-28 animate-float-gentle">
              <div className="h-5 bg-[#F1E9D8] border-2 border-[#070709] -rotate-6 origin-bottom-left flex overflow-hidden shadow-[2px_2px_0_#000]">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className={`flex-1 -skew-x-12 ${i % 2 === 0 ? 'bg-[#070709]' : 'bg-[#DC1E26]'}`}
                  />
                ))}
              </div>
              <div className="h-16 bg-[#17161A] border-2 border-[#F1E9D8]/80 shadow-[4px_4px_0_#DC1E26] p-2 flex flex-col justify-between">
                <div className="flex gap-1.5">
                  <div className="h-2 w-8 bg-[#DC1E26]" />
                  <div className="h-2 w-10 bg-[#F1E9D8]/70" />
                </div>
                <div className="h-1.5 w-full bg-[#F1E9D8]/30" />
                <div className="h-1.5 w-2/3 bg-[#F1E9D8]/30" />
              </div>
            </div>
          </div>

          {/* Bottom perforated strip */}
          <div className="h-4 w-full bg-[#121115] border-t border-[#F1E9D8]/20 film-sprockets" />
        </div>
      )}

      {icon === 'social' && (
        <div className="relative z-10 h-full w-full flex items-center justify-center px-4">
          {/* Three fanned vertical comic feed cards */}
          <div className="relative flex items-center justify-center w-64 h-36">
            <div className="absolute left-3 w-20 h-32 bg-[#16151A] border-2 border-[#F1E9D8]/45 shadow-[3px_3px_0_#000] -rotate-12 p-1.5 flex flex-col justify-between">
              <div className="w-full h-20 bg-[#DC1E26]/75 border border-[#070709]" />
              <div className="space-y-1">
                <div className="h-1.5 bg-[#F1E9D8]/80 w-full" />
                <div className="h-1.5 bg-[#F1E9D8]/35 w-2/3" />
              </div>
            </div>

            <div className="absolute right-3 w-20 h-32 bg-[#16151A] border-2 border-[#F1E9D8]/45 shadow-[3px_3px_0_#000] rotate-12 p-1.5 flex flex-col justify-between">
              <div className="w-full h-20 bg-[#2C2826] border border-[#070709] flex items-center justify-center">
                <div className="w-7 h-7 rounded-full bg-[#DC1E26]" />
              </div>
              <div className="space-y-1">
                <div className="h-1.5 bg-[#F1E9D8]/80 w-4/5" />
                <div className="h-1.5 bg-[#DC1E26] w-1/2" />
              </div>
            </div>

            <div className="relative z-10 w-24 h-36 bg-[#F1E9D8] border-2 border-[#070709] shadow-[5px_5px_0_#DC1E26] p-2 flex flex-col justify-between animate-float-gentle">
              <div className="flex items-center gap-1">
                <span className="w-3 h-3 rounded-full bg-[#DC1E26] border border-[#070709]" />
                <span className="h-1.5 flex-1 bg-[#070709]/80" />
              </div>
              <div className="w-full h-20 bg-[#070709] border border-[#070709] relative overflow-hidden flex items-center justify-center">
                <div className="w-10 h-10 rounded-full bg-[#DC1E26]" />
                <div className="w-0 h-0 border-l-[9px] border-l-[#F1E9D8] border-y-[6px] border-y-transparent absolute ml-0.5" />
              </div>
              <div className="flex items-center justify-between">
                <span className="w-6 h-2 bg-[#DC1E26]" />
                <span className="w-4 h-2 bg-[#070709]/50" />
              </div>
            </div>
          </div>
        </div>
      )}

      {icon === 'thumbnail' && (
        <div className="relative z-10 h-full w-full flex items-center justify-center p-4">
          <div className="relative w-64 aspect-video bg-[#141113] border-2 border-[#F1E9D8] shadow-[6px_6px_0_#DC1E26] overflow-hidden p-3 flex items-end justify-between animate-float-gentle">
            {/* High-contrast red diagonal split */}
            <div className="absolute inset-0 bg-gradient-to-tr from-[#DC1E26] via-[#DC1E26]/70 to-transparent w-2/5 -skew-x-12 -ml-4" />
            {/* Silhouette portrait block */}
            <div className="relative z-10 flex flex-col gap-1.5 mb-1">
              <div className="h-3.5 w-20 bg-[#F1E9D8] border border-[#070709] -rotate-2" />
              <div className="h-4 w-24 bg-[#070709] border border-[#F1E9D8] rotate-1" />
            </div>
            {/* Big dramatic moon + play icon */}
            <div className="relative z-10 w-16 h-16 rounded-full bg-[#DC1E26] border-2 border-[#070709] flex items-center justify-center shadow-[3px_3px_0_#000]">
              <div className="w-0 h-0 border-l-[14px] border-l-[#F1E9D8] border-y-[9px] border-y-transparent ml-1" />
            </div>
            {/* Corner CTR accent badge */}
            <span className="absolute top-2 right-2 px-1.5 py-0.5 text-[9px] font-mono-tabular font-bold bg-[#F1E9D8] text-[#070709] border border-[#070709]">
              16:9
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

export function ServicesSection({ services, lang, onStartProject }: ServicesSectionProps) {
  const isAr = lang === 'ar';
  const copy = UI_COPY[lang].services;
  const ordered = [...services].sort((a, b) => a.displayOrder - b.displayOrder);
  const [activeId, setActiveId] = useState<string>(ordered[0]?.id ?? '');

  const activeIndex = Math.max(
    0,
    ordered.findIndex((s) => s.id === activeId)
  );
  const activeService = ordered[activeIndex] ?? ordered[0];

  const activeTitle = activeService
    ? pickLocalized(lang, activeService.title, activeService.titleAr)
    : '';
  const activeDesc = activeService
    ? pickLocalized(lang, activeService.description, activeService.descriptionAr)
    : '';
  const activeDeliverables =
    activeService && isAr && activeService.deliverablesAr.length > 0
      ? activeService.deliverablesAr
      : activeService?.deliverables ?? [];

  return (
    <section
      id="services"
      className="relative z-10 scroll-mt-16 py-24 md:py-28 px-5 md:px-10 bg-[#0B0A0D] overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 comic-halftone opacity-35 pointer-events-none"
      />

      <div className="relative z-10 mx-auto max-w-[1360px]">
        {/* Editorial header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <div>
            <h2
              className={`font-bold text-[#F1E9D8] flex items-baseline gap-3 ${
                isAr
                  ? 'font-ar-display text-[clamp(2.3rem,4vw,3.5rem)] font-black leading-[1.28]'
                  : 'font-display uppercase text-[clamp(2.3rem,4vw,3.6rem)] leading-none'
              }`}
            >
              <span className="text-[#DC1E26] font-mono-tabular text-xl sm:text-2xl">
                {copy.index}
              </span>
              <span>{copy.title}</span>
            </h2>
            <p
              className={`mt-3 text-[#CFC5B3] max-w-[58ch] ${
                isAr ? 'text-sm sm:text-base leading-[1.9]' : 'text-sm sm:text-base leading-relaxed'
              }`}
            >
              {copy.subtitle}
            </p>
          </div>

          <p className="inline-flex items-center px-3 py-1 bg-[#141317] border-2 border-[#F1E9D8]/20 font-mono-tabular text-xs text-[#CFC5B3]">
            {String(ordered.length).padStart(2, '0')} · {copy.hint}
          </p>
        </div>

        {/* Asymmetric Comic Chapter Ledger + Living Miniature Spotlight Stage */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Interactive oversized numbered comic ledger */}
          <div
            role="tablist"
            aria-label={copy.title}
            className="lg:col-span-7 flex flex-col gap-3"
          >
            {ordered.map((service, idx) => {
              const isSelected = activeService?.id === service.id;
              const title = pickLocalized(lang, service.title, service.titleAr);
              return (
                <button
                  key={service.id}
                  role="tab"
                  type="button"
                  aria-selected={isSelected}
                  onClick={() => setActiveId(service.id)}
                  onMouseEnter={() => setActiveId(service.id)}
                  className={`group w-full flex items-center justify-between gap-4 py-4 sm:py-5 px-4 sm:px-6 border-2 transition-all cursor-pointer ${
                    isAr ? 'text-right' : 'text-left'
                  } ${
                    isSelected
                      ? 'bg-[#DC1E26] text-[#FBF7EF] border-[#070709] shadow-[6px_6px_0_#F1E9D8] -translate-y-0.5'
                      : 'bg-[#121115] text-[#CFC5B3] border-[#F1E9D8]/20 shadow-[4px_4px_0_#000] hover:border-[#DC1E26] hover:text-[#F1E9D8]'
                  }`}
                >
                  <div className="flex items-center gap-4 sm:gap-5 min-w-0">
                    <span
                      className={`font-mono-tabular text-xs sm:text-sm font-bold px-2 py-0.5 border shrink-0 ${
                        isSelected
                          ? 'bg-[#070709] text-[#F1E9D8] border-[#070709]'
                          : 'bg-[#070709]/80 text-[#DC1E26] border-[#DC1E26]/40'
                      }`}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </span>

                    <span
                      className={`truncate ${
                        isAr
                          ? 'font-ar-display text-xl sm:text-2xl font-extrabold leading-[1.3]'
                          : 'font-display uppercase text-2xl sm:text-[2.15rem] leading-none tracking-[0.01em]'
                      }`}
                    >
                      {title}
                    </span>
                  </div>

                  <span
                    className={`shrink-0 transition-transform duration-200 ${
                      isSelected
                        ? isAr
                          ? '-translate-x-1 text-[#F1E9D8]'
                          : 'translate-x-1 text-[#F1E9D8]'
                        : 'text-[#8F877B] group-hover:text-[#DC1E26]'
                    }`}
                  >
                    {isAr ? <ArrowLeft className="w-5 h-5" /> : <ArrowRight className="w-5 h-5" />}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Graphic-Novel Film-Slate Spotlight Panel with Living Cartoon Scene */}
          {activeService && (
            <div className="lg:col-span-5 lg:sticky lg:top-24">
              <div className="comic-panel relative p-6 sm:p-8 bg-[#121115] overflow-hidden">
                {/* Watermark giant index number */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none select-none font-display text-[6.5rem] leading-none text-[#DC1E26]/[0.08] absolute -bottom-4 ${
                    isAr ? 'left-4' : 'right-4'
                  }`}
                >
                  {String(activeIndex + 1).padStart(2, '0')}
                </span>

                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-4 mb-5">
                    <span className="w-11 h-11 bg-[#DC1E26] border-2 border-[#070709] shadow-[3px_3px_0_#F1E9D8] text-[#FBF7EF] flex items-center justify-center">
                      <ServiceIcon icon={activeService.icon} className="w-5 h-5" />
                    </span>
                    <span
                      className="px-2.5 py-0.5 bg-[#F1E9D8] text-[#070709] border-2 border-[#070709] font-mono-tabular text-xs font-bold"
                      dir="ltr"
                    >
                      {String(activeIndex + 1).padStart(2, '0')} / {String(ordered.length).padStart(2, '0')}
                    </span>
                  </div>

                  {/* Animated miniature illustrated world matching the selected craft */}
                  <ServiceScene icon={activeService.icon} />

                  <h3
                    className={`font-bold text-[#F1E9D8] mb-3 ${
                      isAr
                        ? 'font-ar-display text-2xl sm:text-3xl font-black leading-[1.28]'
                        : 'font-display uppercase text-3xl sm:text-4xl leading-[0.98]'
                    }`}
                  >
                    {activeTitle}
                  </h3>

                  <p
                    className={`text-[#CFC5B3] mb-6 ${
                      isAr ? 'text-sm sm:text-base leading-[1.9]' : 'text-sm leading-[1.72]'
                    }`}
                  >
                    {activeDesc}
                  </p>

                  {activeDeliverables.length > 0 && (
                    <div className="pt-4 border-t-2 border-[#F1E9D8]/[0.14] mb-6">
                      <p
                        className={`text-[11px] text-[#DC1E26] mb-3 ${
                          isAr ? 'font-bold' : 'font-mono-tabular uppercase tracking-[0.18em]'
                        }`}
                      >
                        {copy.deliverablesLabel}
                      </p>
                      <ul className="space-y-2 text-sm text-[#E8DFCE]">
                        {activeDeliverables.map((item) => (
                          <li key={item} className="flex items-start gap-2.5">
                            <span aria-hidden="true" className="text-[#DC1E26] font-bold">
                              /
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {onStartProject && (
                    <button
                      type="button"
                      onClick={onStartProject}
                      className={`comic-btn inline-flex items-center gap-2.5 px-6 py-3 text-xs font-bold bg-[#DC1E26] text-[#FBF7EF] border-2 border-[#070709] hover:bg-[#EF2A33] cursor-pointer ${
                        isAr ? 'font-ar-body' : 'uppercase tracking-[0.08em]'
                      }`}
                    >
                      <span>{copy.inquireBtn}</span>
                      {isAr ? <ArrowLeft className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
