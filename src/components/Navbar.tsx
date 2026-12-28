import { useState } from 'react';
import { ArrowUpRight, Globe, Menu, X } from 'lucide-react';
import { BRAND_LOGO_URL } from '../data/seedData';
import { UI_COPY } from '../data/i18n';
import { trackEvent } from '../lib/analytics';
import { sanitizeSafeUrl } from '../utils/portfolioLogic';
import type { Language } from '../types/portfolio';

interface NavbarProps {
  brandName: string;
  logoUrl?: string;
  lang: Language;
  activeSection: string;
  onToggleLanguage: () => void;
  onNavigateSection: (sectionId: string) => void;
}

export function Navbar({
  brandName,
  logoUrl,
  lang,
  activeSection,
  onToggleLanguage,
  onNavigateSection,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const copy = UI_COPY[lang].nav;
  const safeLogo = sanitizeSafeUrl(logoUrl) || BRAND_LOGO_URL;

  const navItems = [
    { id: 'story', label: copy.story },
    { id: 'work', label: copy.work },
    { id: 'about', label: copy.about },
    { id: 'services', label: copy.services },
    { id: 'showreel', label: copy.showreel },
    { id: 'game', label: copy.game },
  ];

  const handleLinkClick = (sectionId: string) => {
    setMobileOpen(false);
    if (sectionId === 'contact') {
      trackEvent('contact_click', { source: 'navbar' });
    }
    onNavigateSection(sectionId);
  };

  return (
    <header className="fixed top-0 inset-x-0 z-40 border-b border-[#F1E9D8]/[0.1] bg-[#070709]/92 backdrop-blur-sm">
      <div className="mx-auto max-w-[1360px] px-5 md:px-10 h-16 flex items-center justify-between gap-4 md:gap-8">
        {/* Original SE Brand Logo — displayed with exact aspect ratio */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('top');
          }}
          className="inline-flex items-center gap-3 text-[#F1E9D8] hover:text-white transition-colors whitespace-nowrap shrink-0"
        >
          {!logoFailed ? (
            <img
              src={safeLogo}
              alt="Samir Ehab logo"
              referrerPolicy="no-referrer"
              onError={() => setLogoFailed(true)}
              className="w-10 h-10 object-contain shrink-0"
            />
          ) : (
            <span className="font-display font-bold text-lg text-[#DC1E26]">SE</span>
          )}
          <span
            className={`font-semibold text-[#F1E9D8] whitespace-nowrap ${
              lang === 'ar'
                ? 'font-ar-display font-bold text-lg'
                : 'text-sm md:text-base tracking-[0.14em] uppercase font-bold'
            }`}
          >
            {brandName}
          </span>
        </a>

        {/* Concise navigation following editorial section order */}
        <nav
          aria-label={lang === 'ar' ? 'القائمة الرئيسية' : 'Primary navigation'}
          className="hidden lg:flex items-center gap-7"
        >
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(item.id);
                }}
                className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
                  isActive
                    ? 'text-[#F1E9D8] border-[#DC1E26]'
                    : 'text-[#B4AA9A] border-transparent hover:text-[#F1E9D8] hover:border-[#DC1E26]/60'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Language switcher + Primary CTA */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleLanguage}
            aria-label={copy.switchLangAria}
            data-testid="language-switcher"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#F1E9D8]/25 text-[#F1E9D8] bg-[#121114] rounded-full hover:border-[#DC1E26] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 text-[#DC1E26]" />
            <span>{copy.switchLang}</span>
          </button>

          <button
            type="button"
            onClick={() => handleLinkClick('contact')}
            className={`hidden sm:inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold bg-[#DC1E26] text-[#FBF7EF] editorial-btn-cut hover:bg-[#EF2A33] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              lang === 'ar' ? '' : 'tracking-[0.08em] uppercase'
            }`}
          >
            <span>{copy.cta}</span>
            <ArrowUpRight className={`w-3.5 h-3.5 ${lang === 'ar' ? '-scale-x-100' : ''}`} />
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? copy.closeMenu : copy.openMenu}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-md border border-[#F1E9D8]/20 text-[#F1E9D8] hover:border-[#DC1E26] transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <nav
          aria-label={lang === 'ar' ? 'قائمة الجوال' : 'Mobile navigation'}
          className="lg:hidden border-t border-[#F1E9D8]/[0.1] bg-[#0B0A0D] px-6 py-5 flex flex-col gap-3"
        >
          {navItems.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={(e) => {
                e.preventDefault();
                handleLinkClick(item.id);
              }}
              className={`text-base font-medium py-2 border-b border-[#F1E9D8]/[0.07] ${
                activeSection === item.id
                  ? 'text-[#DC1E26]'
                  : 'text-[#E3DAC8] hover:text-[#DC1E26]'
              }`}
            >
              {item.label}
            </a>
          ))}
          <a
            href="#contact"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('contact');
            }}
            className={`text-base font-medium py-2 border-b border-[#F1E9D8]/[0.07] ${
              activeSection === 'contact'
                ? 'text-[#DC1E26]'
                : 'text-[#E3DAC8] hover:text-[#DC1E26]'
            }`}
          >
            {copy.contact}
          </a>
          <button
            type="button"
            onClick={() => handleLinkClick('contact')}
            className="mt-2 w-full py-3 text-sm font-semibold bg-[#DC1E26] text-[#FBF7EF] editorial-btn-cut hover:bg-[#EF2A33] transition-colors cursor-pointer"
          >
            {copy.cta}
          </button>
        </nav>
      )}
    </header>
  );
}
