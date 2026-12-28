import { useRef, useState } from 'react';
import { Maximize2, Pause, Play, Volume2, VolumeX, Settings2 } from 'lucide-react';
import type { Language, ShowreelConfig } from '../types/portfolio';
import { UI_COPY } from '../data/i18n';
import {
  extractVideoEmbedUrl,
  formatTimecode,
  pickLocalized,
  sanitizeSafeUrl,
} from '../utils/portfolioLogic';
import { trackEvent } from '../lib/analytics';

interface ShowreelSectionProps {
  showreel: ShowreelConfig;
  lang: Language;
  onOpenAdmin: () => void;
}

export function ShowreelSection({ showreel, lang, onOpenAdmin }: ShowreelSectionProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [videoError, setVideoError] = useState(false);

  const isAr = lang === 'ar';
  const copy = UI_COPY[lang].showreel;
  const embed = extractVideoEmbedUrl(showreel.videoUrl);
  const safePoster = sanitizeSafeUrl(showreel.posterUrl);
  const hasRealVideo = embed.kind !== 'none' && !videoError;

  const displayTitle = pickLocalized(lang, showreel.title, showreel.titleAr) || copy.titleFallback;
  const displaySubtitle = pickLocalized(lang, showreel.subtitle, showreel.subtitleAr);
  const displayDuration = pickLocalized(lang, showreel.durationLabel, showreel.durationLabelAr);
  const displayNote = pickLocalized(lang, showreel.note, showreel.noteAr);

  const handleTogglePlay = async () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      try {
        await vid.play();
        setIsPlaying(true);
        trackEvent('showreel_play', { title: showreel.title });
      } catch {
        setVideoError(true);
      }
    } else {
      vid.pause();
      setIsPlaying(false);
      trackEvent('showreel_pause', { seconds: Math.round(vid.currentTime) });
    }
  };

  const handleToggleMute = () => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = !vid.muted;
    setIsMuted(vid.muted);
  };

  const handleScrub = (value: number) => {
    const vid = videoRef.current;
    if (!vid || !Number.isFinite(vid.duration)) return;
    vid.currentTime = value;
    setCurrentTime(value);
  };

  const handleFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (el.requestFullscreen) {
      el.requestFullscreen().catch(() => {});
    }
  };

  return (
    <section
      id="showreel"
      className="relative z-10 scroll-mt-16 py-20 md:py-24 px-5 md:px-10 bg-[#0B0A0D] overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 comic-halftone opacity-35 pointer-events-none"
      />
      <div className="relative z-10 mx-auto max-w-[1360px]">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <h2
              className={`font-bold text-[#F1E9D8] flex items-baseline gap-3 ${
                isAr
                  ? 'font-ar-display font-black text-[clamp(2.2rem,3.8vw,3.3rem)] leading-[1.28]'
                  : 'font-display uppercase text-[clamp(2.3rem,4vw,3.6rem)] leading-none'
              }`}
            >
              <span className="text-[#DC1E26] font-mono-tabular text-xl sm:text-2xl">
                {copy.index}
              </span>
              <span>{displayTitle}</span>
            </h2>
            <p className="mt-2 text-sm text-[#CFC5B3] max-w-[52ch]">{displaySubtitle}</p>
          </div>
          <span className="text-xs font-mono-tabular text-[#8F877B]">{displayDuration}</span>
        </div>

        {/* 35mm Graphic-Novel Screening Frame */}
        <div className="comic-panel bg-[#070709] p-0 overflow-hidden">
          <div aria-hidden="true" className="h-6 bg-[#121115] border-b-2 border-[#070709] film-sprockets" />
          <div
            ref={containerRef}
            className="relative w-full aspect-video overflow-hidden bg-[#100F12]"
          >
            {hasRealVideo && embed.kind === 'iframe' ? (
              <iframe
                src={embed.url}
                title={displayTitle}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
                className="w-full h-full border-0"
                onLoad={() => trackEvent('showreel_play', { mode: 'embed' })}
              />
            ) : hasRealVideo && embed.kind === 'direct' ? (
              <>
                <video
                  ref={videoRef}
                  src={embed.url}
                  poster={safePoster || undefined}
                  playsInline
                  preload="metadata"
                  onTimeUpdate={() => setCurrentTime(videoRef.current?.currentTime ?? 0)}
                  onLoadedMetadata={() => setDuration(videoRef.current?.duration ?? 0)}
                  onEnded={() => {
                    setIsPlaying(false);
                    trackEvent('showreel_complete', { title: showreel.title });
                  }}
                  onError={() => setVideoError(true)}
                  onClick={handleTogglePlay}
                  className="w-full h-full object-cover cursor-pointer"
                />

                {!isPlaying && (
                  <button
                    type="button"
                    aria-label={copy.play}
                    onClick={handleTogglePlay}
                    className="absolute inset-0 flex items-center justify-center bg-[#070709]/40 hover:bg-[#070709]/25 transition-colors cursor-pointer"
                  >
                    <span className="w-20 h-20 rounded-full bg-[#DC1E26] text-[#FBF7EF] flex items-center justify-center shadow-[0_0_40px_rgba(220,30,38,0.45)]">
                      <Play className="w-8 h-8 fill-current ml-1" />
                    </span>
                  </button>
                )}

                <div
                  dir="ltr"
                  className="absolute inset-x-0 bottom-0 px-5 py-4 bg-gradient-to-t from-[#070709]/95 via-[#070709]/70 to-transparent flex flex-col gap-2.5"
                >
                  <input
                    type="range"
                    aria-label={copy.timelineAria}
                    min={0}
                    max={duration || 100}
                    step={0.1}
                    value={currentTime}
                    onChange={(e) => handleScrub(Number(e.target.value))}
                    className="w-full h-1 accent-[#DC1E26] cursor-pointer"
                  />
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        aria-label={isPlaying ? copy.pause : copy.play}
                        onClick={handleTogglePlay}
                        className="inline-flex items-center gap-2 text-xs font-medium text-[#F1E9D8] hover:text-[#DC1E26] transition-colors cursor-pointer"
                      >
                        {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                        <span>{isPlaying ? copy.pause : copy.play}</span>
                      </button>

                      <button
                        type="button"
                        aria-label={isMuted ? copy.unmute : copy.mute}
                        onClick={handleToggleMute}
                        className="text-[#CFC5B3] hover:text-[#DC1E26] transition-colors cursor-pointer"
                      >
                        {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                      </button>

                      <span className="text-[11px] font-mono-tabular text-[#CFC5B3]">
                        {formatTimecode(currentTime, 24)} / {formatTimecode(duration, 24)}
                      </span>
                    </div>

                    <button
                      type="button"
                      aria-label={copy.fullscreen}
                      onClick={handleFullscreen}
                      className="text-[#CFC5B3] hover:text-[#DC1E26] transition-colors cursor-pointer"
                    >
                      <Maximize2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="relative w-full h-full flex flex-col items-center justify-center p-6 sm:p-10 text-center">
                {safePoster ? (
                  <img
                    src={safePoster}
                    alt={copy.posterAlt}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover opacity-50"
                  />
                ) : null}

                <div aria-hidden="true" className="absolute inset-0 bg-[#070709]/68" />

                <div className="relative z-10 max-w-lg flex flex-col items-center">
                  <span className="w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 border-[#DC1E26] bg-[#070709]/75 flex items-center justify-center text-[#F1E9D8] mb-5 shadow-[0_0_40px_rgba(220,30,38,0.3)]">
                    <Play className="w-7 h-7 fill-current ml-1" />
                  </span>

                  <p
                    className={`text-xs text-[#DC1E26] mb-2 ${
                      isAr ? 'font-medium' : 'font-mono-tabular tracking-[0.14em] uppercase'
                    }`}
                  >
                    {copy.slotKicker}
                  </p>

                  <h3
                    className={`font-bold text-[#F1E9D8] mb-3 ${
                      isAr
                        ? 'font-ar-display font-extrabold text-2xl sm:text-3xl leading-[1.3]'
                        : 'font-display text-2xl sm:text-4xl uppercase'
                    }`}
                  >
                    {videoError ? copy.slotError : copy.slotHeadline}
                  </h3>

                  <p className="text-xs sm:text-sm leading-relaxed text-[#D8CEBC] mb-6">
                    {displayNote}
                  </p>

                  <button
                    type="button"
                    onClick={onOpenAdmin}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold border border-[#F1E9D8]/30 text-[#F1E9D8] bg-[#121115]/90 rounded-full hover:border-[#DC1E26] hover:text-white transition-colors cursor-pointer ${
                      isAr ? '' : 'tracking-[0.06em] uppercase'
                    }`}
                  >
                    <Settings2 className="w-3.5 h-3.5" />
                    <span>{copy.manageBtn}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
          <div aria-hidden="true" className="h-6 bg-[#121115] border-t-2 border-[#070709] film-sprockets" />
        </div>
      </div>
    </section>
  );
}
