import { useEffect, useState } from 'react';
import { ExternalLink, X } from 'lucide-react';
import type { Language, PortfolioProject } from '../types/portfolio';
import { CATEGORY_LABELS, UI_COPY } from '../data/i18n';
import {
  extractVideoEmbedUrl,
  pickLocalized,
  sanitizeSafeUrl,
} from '../utils/portfolioLogic';
import { PlaceholderArtwork } from './PlaceholderArtwork';

interface ProjectModalProps {
  project: PortfolioProject | null;
  lang: Language;
  onClose: () => void;
}

export function ProjectModal({ project, lang, onClose }: ProjectModalProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [project?.id]);

  useEffect(() => {
    if (!project) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [project, onClose]);

  if (!project) return null;

  const isAr = lang === 'ar';
  const copy = UI_COPY[lang].modal;
  const categoryLabel = CATEGORY_LABELS[lang][project.category] ?? project.category;
  const displayTitle = pickLocalized(lang, project.title, project.titleAr);
  const displayShort = pickLocalized(lang, project.shortDescription, project.shortDescriptionAr);
  const displayDetails = pickLocalized(lang, project.details, project.detailsAr);
  const displayDuration = pickLocalized(lang, project.durationLabel, project.durationLabelAr);

  const embed = extractVideoEmbedUrl(project.mediaUrl);
  const safeThumb = sanitizeSafeUrl(project.thumbnailUrl);
  const safeMediaImg = project.mediaType === 'image' ? sanitizeSafeUrl(project.mediaUrl) : '';
  const safeExternal = sanitizeSafeUrl(project.externalUrl);
  const activeImageSrc = safeMediaImg || safeThumb;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8 bg-[#070709]/92"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-md border border-[#F1E9D8]/[0.16] bg-[#100F12] shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 py-4 border-b border-[#F1E9D8]/[0.1] bg-[#100F12]">
          <div className="text-xs text-[#CFC5B3]">
            <span>{categoryLabel}</span>
            {displayDuration && (
              <>
                <span aria-hidden="true" className="mx-2 text-[#8F877B]">·</span>
                <span className="font-mono-tabular">{displayDuration}</span>
              </>
            )}
            {project.isPlaceholder && (
              <>
                <span aria-hidden="true" className="mx-2 text-[#8F877B]">·</span>
                <span className="text-[#DC1E26]">{copy.demoBadge}</span>
              </>
            )}
          </div>

          <button
            type="button"
            aria-label={copy.closeAria}
            onClick={onClose}
            className="inline-flex items-center justify-center w-9 h-9 rounded-md border border-[#F1E9D8]/20 text-[#F1E9D8] hover:border-[#DC1E26] hover:text-[#DC1E26] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="w-full aspect-video bg-[#070709] border-b border-[#F1E9D8]/[0.1]">
          {project.mediaType === 'video' && embed.kind === 'iframe' ? (
            <iframe
              src={embed.url}
              title={displayTitle}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
              className="w-full h-full border-0"
            />
          ) : project.mediaType === 'video' && embed.kind === 'direct' ? (
            <video
              src={embed.url}
              poster={safeThumb || undefined}
              controls
              playsInline
              className="w-full h-full object-contain bg-black"
            />
          ) : activeImageSrc && !imgFailed ? (
            <img
              src={activeImageSrc}
              alt={displayTitle}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-contain bg-black"
            />
          ) : (
            <PlaceholderArtwork
              styleType={project.artStyle}
              accentTone={project.accentTone}
              title={displayTitle}
              category={categoryLabel}
              durationLabel={displayDuration}
              isPlaceholder={project.isPlaceholder}
            />
          )}
        </div>

        <div className="p-6 md:p-8 flex flex-col gap-5">
          <div>
            <h3
              id="project-modal-title"
              className={`font-bold text-[#F1E9D8] ${
                isAr
                  ? 'font-ar-display font-extrabold text-2xl md:text-3xl leading-[1.3]'
                  : 'font-display text-3xl md:text-4xl uppercase tracking-[0.01em]'
              }`}
            >
              {displayTitle}
            </h3>
            <p className="mt-3 text-base text-[#D8CEBC] leading-relaxed">{displayShort}</p>
          </div>

          {displayDetails && (
            <p className="text-sm leading-[1.8] text-[#CFC5B3] border-t border-[#F1E9D8]/[0.1] pt-5">
              {displayDetails}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#F1E9D8]/[0.1]">
            <div className="text-xs text-[#A89E8E]">
              {project.toolsUsed && project.toolsUsed.length > 0 ? (
                <span>
                  {copy.toolsPrefix} · {project.toolsUsed.join(' / ')}
                </span>
              ) : (
                <span>{copy.replaceHint}</span>
              )}
            </div>

            {safeExternal && (
              <a
                href={safeExternal}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-[#DC1E26] text-[#FBF7EF] editorial-btn-cut hover:bg-[#EF2A33] transition-colors ${
                  isAr ? '' : 'tracking-[0.06em] uppercase'
                }`}
              >
                <span>{copy.openExternal}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
