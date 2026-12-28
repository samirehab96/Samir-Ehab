import { useCallback, useEffect, useRef, useState } from 'react';
import { BRAND_LOGO_URL, DEFAULT_PORTFOLIO_STATE, DEFAULT_SERVICES } from './data/seedData';
import type { Language, PortfolioProject, PortfolioState } from './types/portfolio';
import { fetchPublicPortfolio } from './lib/dataService';
import { initAnalytics, trackEvent } from './lib/analytics';
import { pickLocalized, sanitizeSafeUrl } from './utils/portfolioLogic';
import { EditorialAtmosphere } from './components/EditorialAtmosphere';
import { FilmStripDivider } from './components/FilmStripDivider';
import { LoadingScreen } from './components/LoadingScreen';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { SelectedWorkSection } from './components/SelectedWorkSection';
import { AboutSkillsSection } from './components/AboutSkillsSection';
import { ServicesSection } from './components/ServicesSection';
import { ShowreelSection } from './components/ShowreelSection';
import { CinematicFilmSection } from './components/CinematicFilmSection';
import { CairoRunnerGame } from './components/CairoRunnerGame';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { ProjectModal } from './components/ProjectModal';
import { AdminDashboard } from './components/AdminDashboard';

const SECTION_IDS = ['top', 'story', 'work', 'about', 'services', 'skills', 'showreel', 'game', 'contact'];
const LANG_STORAGE_KEY = 'editing_universe_lang';
const LITE_MODE_STORAGE_KEY = 'editing_universe_lite_mode';

export default function App() {
  const [route, setRoute] = useState<'public' | 'admin'>(() =>
    typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')
      ? 'admin'
      : 'public'
  );
  const [lang, setLang] = useState<Language>(() => {
    if (typeof window === 'undefined') return 'en';
    const stored = window.localStorage.getItem(LANG_STORAGE_KEY);
    return stored === 'ar' ? 'ar' : 'en';
  });
  const [portfolio, setPortfolio] = useState<PortfolioState>(DEFAULT_PORTFOLIO_STATE);
  const [selectedProject, setSelectedProject] = useState<PortfolioProject | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeSection, setActiveSection] = useState('top');
  const [reducedMotion, setReducedMotion] = useState(false);
  const [liteMode, setLiteMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem(LITE_MODE_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [showLoader, setShowLoader] = useState(() => {
    if (typeof window === 'undefined') return false;
    if (window.location.pathname.startsWith('/admin')) return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') !== '1';
  });

  const publicRootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.body.dataset.lang = lang;
    document.title =
      lang === 'ar'
        ? 'سمير إيهاب — عالم المونتاج'
        : `${portfolio.profile.name} — ${portfolio.profile.brand}`;

    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors in restricted iframes
    }
  }, [lang, portfolio.profile.name, portfolio.profile.brand]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const safeLogo = sanitizeSafeUrl(portfolio.profile.logoUrl) || BRAND_LOGO_URL;
    let iconLink = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!iconLink) {
      iconLink = document.createElement('link');
      iconLink.rel = 'icon';
      document.head.appendChild(iconLink);
    }
    iconLink.href = safeLogo;
  }, [portfolio.profile.logoUrl]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    let active = true;
    initAnalytics();
    trackEvent('page_view', {
      page_path: window.location.pathname,
      page_title: document.title,
    });

    (async () => {
      const { state } = await fetchPublicPortfolio();
      if (active && state) {
        setPortfolio(state);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(window.location.pathname.startsWith('/admin') ? 'admin' : 'public');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateToRoute = useCallback((next: 'public' | 'admin') => {
    const targetPath = next === 'admin' ? '/admin' : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const scrollToSection = useCallback((sectionId: string) => {
    if (sectionId === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const toggleLanguage = useCallback(() => {
    setLang((prev) => (prev === 'en' ? 'ar' : 'en'));
  }, []);

  const toggleLiteMode = useCallback(() => {
    setLiteMode((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(LITE_MODE_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (route !== 'public') return;

    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const max = Math.max(
          document.documentElement.scrollHeight - window.innerHeight,
          1
        );
        const progress = Math.max(0, Math.min(1, window.scrollY / max));
        setScrollProgress(progress);

        const pivot = window.scrollY + window.innerHeight * 0.35;
        let current = 'top';
        for (const id of SECTION_IDS) {
          const el = document.getElementById(id);
          if (el && el.offsetTop <= pivot) {
            current = id;
          }
        }
        setActiveSection(current);
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [route, portfolio.projects.length]);

  if (route === 'admin') {
    return (
      <AdminDashboard
        onBackToSite={() => navigateToRoute('public')}
        onPortfolioPublished={(publishedState) => setPortfolio(publishedState)}
      />
    );
  }

  const brandWordmark = pickLocalized(lang, portfolio.profile.name, portfolio.profile.nameAr);
  const servicesList =
    portfolio.services && portfolio.services.length > 0 ? portfolio.services : DEFAULT_SERVICES;

  const showMiniGame = portfolio.profile.miniGameEnabled !== false;

  return (
    <div
      ref={publicRootRef}
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      className={`relative min-h-screen bg-[#070709] text-[#F1E9D8] overflow-x-clip ${
        liteMode ? 'lite-mode' : ''
      }`}
    >
      {showLoader && (
        <LoadingScreen
          logoUrl={portfolio.profile.logoUrl}
          lang={lang}
          reducedMotion={reducedMotion || liteMode}
          onComplete={() => setShowLoader(false)}
        />
      )}

      {/* Cohesive graphic-novel red-noir atmosphere */}
      <EditorialAtmosphere />

      <Navbar
        brandName={brandWordmark}
        logoUrl={portfolio.profile.logoUrl}
        lang={lang}
        activeSection={activeSection}
        onToggleLanguage={toggleLanguage}
        onNavigateSection={scrollToSection}
      />

      <main>
        <HeroSection
          profile={portfolio.profile}
          lang={lang}
          activeSection={activeSection}
          scrollProgress={scrollProgress}
          reducedMotion={reducedMotion || liteMode}
          onExploreWork={() => scrollToSection('work')}
          onOpenContact={() => scrollToSection('contact')}
          onNavigateSection={scrollToSection}
        />

        <FilmStripDivider tone="crimson" label="SHORT FILM · CAIRO AT NIGHT" />

        {/* Muted Cinematic Video Showcase with Directed Short-Film Ending */}
        <CinematicFilmSection
          lang={lang}
          reducedMotion={reducedMotion || liteMode}
        />

        <FilmStripDivider tone="cream" reverse label="THE EDITING UNIVERSE" />

        {/* 01. Selected Work — collectible comic issue gallery */}
        <SelectedWorkSection
          projects={portfolio.projects}
          lang={lang}
          onSelectProject={(project) => setSelectedProject(project)}
        />

        <FilmStripDivider tone="cream" reverse label="EVERY FRAME HAS A STORY" />

        {/* 02. About Me — warm cream manifesto panel & authentic journey */}
        <AboutSkillsSection
          about={portfolio.about}
          skills={portfolio.skills}
          lang={lang}
          section="about"
          onNavigateServices={() => scrollToSection('services')}
        />

        <FilmStripDivider tone="ink" label="CUT · DESIGN · STORYTELL" />

        {/* 03. My Services — living miniature cartoon scenes */}
        <ServicesSection
          services={servicesList}
          lang={lang}
          onStartProject={() => scrollToSection('contact')}
        />

        {/* 04. My Skills */}
        <AboutSkillsSection
          about={portfolio.about}
          skills={portfolio.skills}
          lang={lang}
          section="skills"
          onNavigateServices={() => scrollToSection('services')}
        />

        <FilmStripDivider tone="crimson" reverse label="DIRECTOR'S REEL" />

        {/* 05. Watch My Showreel */}
        <ShowreelSection
          showreel={portfolio.showreel}
          lang={lang}
          onOpenAdmin={() => navigateToRoute('admin')}
        />

        {/* Cairo Cinematic Run — Original 3-lane Endless Runner */}
        {showMiniGame && (
          <CairoRunnerGame
            lang={lang}
            reducedMotion={reducedMotion || liteMode}
            onExploreWork={() => scrollToSection('work')}
          />
        )}

        <FilmStripDivider tone="cream" label="LET'S CREATE" />

        {/* 06. Flexible Contact & Budget Inquiry */}
        <ContactSection contact={portfolio.contact} lang={lang} />
      </main>

      <Footer
        brandName={brandWordmark}
        logoUrl={portfolio.profile.logoUrl}
        lang={lang}
        contact={portfolio.contact}
        liteMode={liteMode}
        onToggleLiteMode={toggleLiteMode}
        onOpenAdmin={() => navigateToRoute('admin')}
      />

      <ProjectModal
        project={selectedProject}
        lang={lang}
        onClose={() => setSelectedProject(null)}
      />
    </div>
  );
}
