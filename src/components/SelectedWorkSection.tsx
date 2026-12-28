import { useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  GalleryHorizontal,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Play,
} from 'lucide-react';
import {
  FILTER_CATEGORIES,
  type FilterCategory,
  type Language,
  type PortfolioProject,
} from '../types/portfolio';
import { CATEGORY_LABELS, UI_COPY } from '../data/i18n';
import {
  countByCategory,
  filterProjects,
  pickLocalized,
  sanitizeSafeUrl,
} from '../utils/portfolioLogic';
import { PlaceholderArtwork } from './PlaceholderArtwork';
import { trackEvent } from '../lib/analytics';

interface SelectedWorkSectionProps {
  projects: PortfolioProject[];
  lang: Language;
  onSelectProject: (project: PortfolioProject) => void;
}

type ViewMode = 'exhibition' | 'grid' | 'strip';

function ProjectCard({
  project,
  issueIndex,
  lang,
  onSelect,
  variant,
}: {
  project: PortfolioProject;
  issueIndex: number;
  lang: Language;
  onSelect: (project: PortfolioProject) => void;
  variant: 'poster' | 'video' | 'editorial' | 'strip' | 'grid';
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const isAr = lang === 'ar';
  const copy = UI_COPY[lang].work;
  const safeThumb = sanitizeSafeUrl(project.thumbnailUrl);
  const displayTitle = pickLocalized(lang, project.title, project.titleAr);
  const displayShort = pickLocalized(lang, project.shortDescription, project.shortDescriptionAr);
  const displayCategory = CATEGORY_LABELS[lang][project.category] ?? project.category;
  const displayDuration = pickLocalized(lang, project.durationLabel, project.durationLabelAr);
  const isVideo = project.mediaType === 'video' || project.category === 'Video Editing';
  const isPoster = project.category === 'Movie Posters' || project.aspectRatio === '3:4';
  const issueLabel = `#${String(issueIndex + 1).padStart(2, '0')}`;

  let sizeClasses = 'w-full aspect-[16/10]';
  if (variant === 'strip') {
    sizeClasses = 'w-[84vw] sm:w-[360px] lg:w-[400px] aspect-[16/10] flex-shrink-0';
  } else if (variant === 'poster') {
    sizeClasses = 'w-full lg:col-span-4 aspect-[3/4]';
  } else if (variant === 'video') {
    sizeClasses = 'w-full lg:col-span-8 aspect-[16/9]';
  } else if (variant === 'editorial') {
    sizeClasses = 'w-full md:col-span-6 lg:col-span-4 aspect-[4/3]';
  }

  return (
    <article
      className={`comic-card group relative overflow-hidden bg-[#100F12] ${sizeClasses}`}
    >
      <button
        type="button"
        onClick={() => {
          trackEvent('project_view', {
            project_id: project.id,
            title: project.title,
            category: project.category,
          });
          onSelect(project);
        }}
        className={`relative w-full h-full block cursor-pointer focus-visible:outline-offset-[-2px] ${
          isAr ? 'text-right' : 'text-left'
        }`}
      >
        {safeThumb && !imgFailed ? (
          <img
            src={safeThumb}
            alt={displayTitle}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
          />
        ) : (
          <div className="w-full h-full transition-transform duration-700 ease-out group-hover:scale-[1.04]">
            <PlaceholderArtwork
              styleType={project.artStyle}
              accentTone={project.accentTone}
              title={displayTitle}
              category={displayCategory}
              durationLabel={displayDuration}
              isPlaceholder={project.isPlaceholder}
              compact
            />
          </div>
        )}

        {/* Editorial poster top-edge accent bar on hover */}
        <div
          aria-hidden="true"
          className={`absolute inset-x-0 top-0 h-[3px] bg-[#DC1E26] scale-x-0 group-hover:scale-x-100 transition-transform duration-300 z-20 ${
            isAr ? 'origin-right' : 'origin-left'
          }`}
        />

        {/* Collectible graphic-novel issue stamp */}
        <span
          dir="ltr"
          className={`absolute top-3.5 ${
            isAr ? 'right-3.5' : 'left-3.5'
          } z-20 px-2.5 py-0.5 font-mono-tabular text-[11px] font-bold bg-[#F1E9D8] text-[#070709] border-2 border-[#070709] shadow-[2px_2px_0_#DC1E26]`}
        >
          {issueLabel}
        </span>

        {/* Subtle comic halftone sheen along top */}
        <div
          aria-hidden="true"
          className="absolute inset-0 comic-halftone opacity-[0.16] pointer-events-none z-10 mix-blend-screen"
        />

        {/* Format badge — poster frame vs video play icon */}
        <div
          className={`absolute top-3.5 ${isAr ? 'left-3.5' : 'right-3.5'} z-20 flex items-center gap-2`}
        >
          {isPoster && (
            <span className="px-2.5 py-0.5 text-[10px] font-bold tracking-[0.14em] uppercase bg-[#070709] border-2 border-[#F1E9D8]/85 text-[#F1E9D8]">
              {copy.posterBadge}
            </span>
          )}
          {isVideo && !isPoster && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[10px] font-bold tracking-[0.12em] uppercase bg-[#DC1E26] border-2 border-[#070709] text-[#FBF7EF]">
              <Play className="w-2.5 h-2.5 fill-current" />
              <span>{copy.videoBadge}</span>
            </span>
          )}
        </div>

        {/* Center play ring on featured video exhibition card */}
        {isVideo && variant === 'video' && (
          <span
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center pointer-events-none z-10"
          >
            <span className="w-16 h-16 sm:w-20 sm:h-20 rounded-full border border-[#F1E9D8]/60 bg-[#070709]/65 flex items-center justify-center text-[#F1E9D8] group-hover:bg-[#DC1E26] group-hover:border-[#DC1E26] group-hover:scale-110 transition-all duration-300">
              <Play className={`w-6 h-6 sm:w-7 sm:h-7 fill-current ${isAr ? 'mr-0.5 rotate-180' : 'ml-0.5'}`} />
            </span>
          </span>
        )}

        {/* Measured warm-obsidian contrast scrim */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#070709] via-[#070709]/48 to-transparent"
        />

        {/* Editorial Card Metadata */}
        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 flex items-end justify-between gap-4 z-20">
          <div className="min-w-0">
            <p
              className={`text-[11px] font-medium text-[#D5CBB8] mb-1.5 truncate ${
                isAr ? '' : 'tracking-[0.08em] uppercase'
              }`}
            >
              {displayCategory}
              {project.isPlaceholder ? ` · ${copy.demoLabel}` : ''}
            </p>
            <h3
              className={`font-bold text-[#F1E9D8] group-hover:text-white leading-tight ${
                variant === 'video'
                  ? isAr
                    ? 'font-ar-display font-extrabold text-2xl sm:text-3xl leading-[1.3]'
                    : 'font-display text-3xl sm:text-4xl uppercase tracking-[0.01em]'
                  : isAr
                  ? 'font-ar-display font-bold text-xl sm:text-2xl leading-[1.3]'
                  : 'font-display text-xl sm:text-2xl uppercase tracking-[0.01em]'
              }`}
            >
              {displayTitle}
            </h3>
            {(variant === 'video' || variant === 'poster') && displayShort && (
              <p className="mt-2 text-xs sm:text-sm text-[#CFC5B3] line-clamp-2 max-w-[46ch]">
                {displayShort}
              </p>
            )}
          </div>

          <span
            aria-hidden="true"
            className="w-9 h-9 rounded-full border border-[#F1E9D8]/35 bg-[#070709]/75 flex items-center justify-center text-[#F1E9D8] group-hover:bg-[#DC1E26] group-hover:border-[#DC1E26] transition-colors shrink-0"
          >
            {isAr ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
          </span>
        </div>
      </button>
    </article>
  );
}

export function SelectedWorkSection({
  projects,
  lang,
  onSelectProject,
}: SelectedWorkSectionProps) {
  const [activeCategory, setActiveCategory] = useState<FilterCategory>('All Work');
  const [viewMode, setViewMode] = useState<ViewMode>('exhibition');
  const railRef = useRef<HTMLDivElement>(null);
  const isAr = lang === 'ar';
  const copy = UI_COPY[lang].work;
  const labels = CATEGORY_LABELS[lang];

  const counts = countByCategory(projects, false);
  const filtered = filterProjects(projects, activeCategory, false);
  const marqueeItems = filterProjects(projects, 'All Work', false);

  const scrollRail = (direction: 'prev' | 'next') => {
    const el = railRef.current;
    if (!el) return;
    const sign = isAr ? -1 : 1;
    const offset = (direction === 'next' ? 400 : -400) * sign;
    el.scrollBy({ left: offset, behavior: 'smooth' });
  };

  return (
    <section
      id="work"
      className={`relative z-10 scroll-mt-16 py-20 md:py-24 px-5 md:px-10 bg-[#0A090C] overflow-hidden ${
        isAr ? 'xl:pl-16' : 'xl:pr-16'
      }`}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 comic-halftone opacity-25 pointer-events-none"
      />
      {/* Subtle exhibition marquee index */}
      {marqueeItems.length > 0 && (
        <div
          dir="ltr"
          aria-label={copy.marqueeLabel}
          className="mx-auto max-w-[1360px] mb-12 overflow-hidden border-y border-[#F1E9D8]/[0.1] py-3"
        >
          <div className="flex w-max gap-8 animate-filmstrip">
            {[...marqueeItems, ...marqueeItems].map((item, idx) => (
              <button
                key={`${item.id}-m-${idx}`}
                type="button"
                onClick={() => onSelectProject(item)}
                className="flex items-center gap-3 text-left text-xs text-[#A89E8E] hover:text-[#DC1E26] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="font-mono-tabular text-[#DC1E26]">
                  {String((idx % marqueeItems.length) + 1).padStart(2, '0')}
                </span>
                <span className="font-medium text-[#F1E9D8]">
                  {pickLocalized(lang, item.title, item.titleAr)}
                </span>
                <span aria-hidden="true" className="text-[#8F877B]">/</span>
                <span>{labels[item.category]}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mx-auto max-w-[1360px]">
        <div className="flex flex-col gap-6 mb-10">
          <div className="shrink-0">
            <h2
              className={`font-bold text-[#F1E9D8] flex items-baseline gap-3 ${
                isAr
                  ? 'font-ar-display font-black text-[clamp(2.2rem,3.8vw,3.3rem)] leading-[1.28]'
                  : 'font-display uppercase text-[clamp(2.3rem,4vw,3.6rem)] leading-none tracking-[0.01em]'
              }`}
            >
              <span className="text-[#DC1E26] font-mono-tabular text-xl sm:text-2xl">
                {copy.index}
              </span>
              <span>{copy.title}</span>
            </h2>
            <p className="mt-2.5 text-xs sm:text-sm text-[#CFC5B3] max-w-[56ch] leading-relaxed">
              {copy.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Flexible category tabs */}
            <div
              role="tablist"
              aria-label={copy.filterAria}
              className="flex flex-wrap items-center gap-1.5"
            >
              {FILTER_CATEGORIES.map((category) => {
                const isActive = activeCategory === category;
                return (
                  <button
                    key={category}
                    role="tab"
                    type="button"
                    aria-selected={isActive}
                    onClick={() => setActiveCategory(category)}
                    className={`px-3.5 py-1.5 text-xs font-bold border-2 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-[#DC1E26] text-[#FBF7EF] border-[#070709] shadow-[3px_3px_0_#F1E9D8]'
                        : 'bg-[#121114] text-[#CFC5B3] border-[#F1E9D8]/25 hover:border-[#DC1E26] hover:text-[#F1E9D8]'
                    }`}
                  >
                    <span>{labels[category]}</span>
                    <span
                      className={`font-mono-tabular ${isAr ? 'mr-1.5' : 'ml-1.5'} ${
                        isActive ? 'text-white/80' : 'text-[#8F877B]'
                      }`}
                    >
                      {counts[category]}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Layout switch: Curated Exhibition / Uniform Grid / Horizontal Strip */}
            <div className="inline-flex items-center border border-[#F1E9D8]/[0.14] rounded-full p-0.5 bg-[#121114] shrink-0">
              <button
                type="button"
                aria-label={copy.exhibitionToggle}
                title={copy.exhibitionToggle}
                onClick={() => setViewMode('exhibition')}
                className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                  viewMode === 'exhibition'
                    ? 'bg-[#DC1E26] text-[#FBF7EF]'
                    : 'text-[#CFC5B3] hover:text-white'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label={copy.gridToggle}
                title={copy.gridToggle}
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-[#DC1E26] text-[#FBF7EF]'
                    : 'text-[#CFC5B3] hover:text-white'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label={copy.stripToggle}
                title={copy.stripToggle}
                onClick={() => setViewMode('strip')}
                className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                  viewMode === 'strip'
                    ? 'bg-[#DC1E26] text-[#FBF7EF]'
                    : 'text-[#CFC5B3] hover:text-white'
                }`}
              >
                <GalleryHorizontal className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="comic-panel-dark py-16 px-6 text-center">
            <p
              className={`font-semibold text-[#F1E9D8] mb-2 ${
                isAr ? 'font-ar-display font-bold text-2xl' : 'font-display text-2xl'
              }`}
            >
              {copy.emptyTitle(labels[activeCategory])}
            </p>
            <p className="text-sm text-[#CFC5B3] mb-5">{copy.emptyNote}</p>
            <button
              type="button"
              onClick={() => setActiveCategory('All Work')}
              className={`comic-btn px-5 py-2.5 text-xs font-bold bg-[#DC1E26] text-[#FBF7EF] border-2 border-[#070709] hover:bg-[#EF2A33] cursor-pointer ${
                isAr ? '' : 'uppercase tracking-[0.06em]'
              }`}
            >
              {copy.showAll}
            </button>
          </div>
        ) : viewMode === 'exhibition' ? (
          /* Curated varied-format exhibition gallery: Poster (3:4), Featured Video (16:9), Editorial Visual Cards (4:3) */
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-7 items-stretch">
            {filtered.map((project, idx) => {
              let variant: 'poster' | 'video' | 'editorial' = 'editorial';
              if (filtered.length >= 2) {
                if (project.category === 'Movie Posters' || project.aspectRatio === '3:4') {
                  variant = 'poster';
                } else if (project.category === 'Video Editing' && project.mediaType === 'video') {
                  variant = 'video';
                }
              }
              return (
                <ProjectCard
                  key={project.id}
                  project={project}
                  issueIndex={idx}
                  lang={lang}
                  onSelect={onSelectProject}
                  variant={variant}
                />
              );
            })}
          </div>
        ) : viewMode === 'strip' ? (
          <div className="relative">
            <div
              ref={railRef}
              className="flex gap-5 sm:gap-6 overflow-x-auto no-scrollbar pb-4 pt-1 scroll-smooth"
            >
              {filtered.map((project, idx) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  issueIndex={idx}
                  lang={lang}
                  onSelect={onSelectProject}
                  variant="strip"
                />
              ))}
            </div>

            {filtered.length > 3 && (
              <div className="mt-5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  aria-label={copy.scrollPrev}
                  onClick={() => scrollRail('prev')}
                  className="comic-btn inline-flex items-center justify-center w-10 h-10 border-2 border-[#F1E9D8]/35 bg-[#121114] text-[#F1E9D8] hover:border-[#DC1E26] hover:text-[#DC1E26] cursor-pointer"
                >
                  {isAr ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
                </button>
                <button
                  type="button"
                  aria-label={copy.scrollNext}
                  onClick={() => scrollRail('next')}
                  className="comic-btn inline-flex items-center justify-center w-10 h-10 border-2 border-[#F1E9D8]/35 bg-[#121114] text-[#F1E9D8] hover:border-[#DC1E26] hover:text-[#DC1E26] cursor-pointer"
                >
                  {isAr ? <ChevronLeft className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7">
            {filtered.map((project, idx) => (
              <ProjectCard
                key={project.id}
                project={project}
                issueIndex={idx}
                lang={lang}
                onSelect={onSelectProject}
                variant="grid"
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
