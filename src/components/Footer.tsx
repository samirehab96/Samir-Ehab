import { ArrowUp, Lock, Sparkles } from 'lucide-react';
import type { ContactInfo, Language } from '../types/portfolio';
import { BRAND_LOGO_URL } from '../data/seedData';
import { UI_COPY } from '../data/i18n';
import { sanitizeSafeUrl } from '../utils/portfolioLogic';

interface FooterProps {
  brandName: string;
  logoUrl?: string;
  lang: Language;
  contact: ContactInfo;
  liteMode?: boolean;
  onToggleLiteMode?: () => void;
  onOpenAdmin: () => void;
}

export function Footer({
  brandName,
  logoUrl,
  lang,
  contact,
  liteMode = false,
  onToggleLiteMode,
  onOpenAdmin,
}: FooterProps) {
  const isAr = lang === 'ar';
  const copy = UI_COPY[lang].footer;
  const safeLogo = sanitizeSafeUrl(logoUrl) || BRAND_LOGO_URL;
  const activeSocials = contact.socials.filter((s) => Boolean(sanitizeSafeUrl(s.url)));

  return (
    <footer className="relative z-10 border-t-4 border-[#DC1E26] bg-[#070709] py-10 px-5 md:px-10">
      <div className="mx-auto max-w-[1360px] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 text-xs text-[#8F877B]">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <img
            src={safeLogo}
            alt="Samir Ehab logo"
            referrerPolicy="no-referrer"
            className="w-9 h-9 object-contain shrink-0"
          />
          <span
            className={`font-semibold text-[#F1E9D8] ${
              isAr ? 'font-ar-display font-bold text-lg' : 'text-sm tracking-[0.12em] uppercase'
            }`}
          >
            {brandName}
          </span>
          <span aria-hidden="true" className="hidden sm:inline">·</span>
          <span>
            © {new Date().getFullYear()} {copy.rights}
          </span>
          <span aria-hidden="true" className="hidden md:inline">·</span>
          <span className="hidden md:inline">{copy.location}</span>
        </div>

        <div className="flex flex-wrap items-center gap-4 sm:gap-5">
          {activeSocials.map((social) => (
            <a
              key={social.label}
              href={sanitizeSafeUrl(social.url)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#CFC5B3] hover:text-[#DC1E26] transition-colors"
            >
              {social.label}
            </a>
          ))}

          {onToggleLiteMode && (
            <button
              type="button"
              onClick={onToggleLiteMode}
              aria-pressed={liteMode}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 border-2 text-[11px] font-bold transition-colors cursor-pointer ${
                liteMode
                  ? 'bg-[#F1E9D8] text-[#070709] border-[#070709]'
                  : 'bg-[#121115] text-[#CFC5B3] border-[#F1E9D8]/25 hover:border-[#DC1E26] hover:text-[#F1E9D8]'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              <span>{liteMode ? copy.motionLite : copy.motionOn}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenAdmin}
            className="inline-flex items-center gap-1.5 text-[#CFC5B3] hover:text-[#DC1E26] transition-colors cursor-pointer"
          >
            <Lock className="w-3 h-3" />
            <span>{copy.admin}</span>
          </button>

          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex items-center gap-1 text-[#CFC5B3] hover:text-[#F1E9D8] transition-colors cursor-pointer"
          >
            <ArrowUp className="w-3.5 h-3.5" />
            <span>{copy.top}</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
