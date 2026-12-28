import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { UI_COPY } from '../data/i18n';
import type { Language } from '../types/portfolio';

const FILM_VIDEO_SRC = '/assets/aistudio/web_90b5ef25.mp4';

interface CinematicFilmSectionProps {
  lang: Language;
  reducedMotion?: boolean;
}

export function CinematicFilmSection({
  lang,
  reducedMotion = false,
}: CinematicFilmSectionProps) {
  const isAr = lang === 'ar';
  const copy = UI_COPY[lang].story;

  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [hasEnded, setHasEnded] = useState(false);
  const [needsInteraction, setNeedsInteraction] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const [endingKey, setEndingKey] = useState(0);
  const hasEndedRef = useRef(false);

  useEffect(() => {
    hasEndedRef.current = hasEnded;
  }, [hasEnded]);

  // Hard-lock audio completely off under all circumstances.
  const lockMuted = useCallback((el: HTMLVideoElement | null) => {
    if (!el) return;
    el.defaultMuted = true;
    if (!el.muted) el.muted = true;
    if (el.volume !== 0) el.volume = 0;
  }, []);

  const attemptPlay = useCallback(async () => {
    const el = videoRef.current;
    if (!el || hasEndedRef.current) return;
    lockMuted(el);
    try {
      await el.play();
      setNeedsInteraction(false);
    } catch {
      // Autoplay blocked by browser policy — surface minimal quiet play trigger
      setNeedsInteraction(true);
    }
  }, [lockMuted]);

  // Mount-time mute enforcement & autoplay visibility observer
  useEffect(() => {
    const el = videoRef.current;
    const section = sectionRef.current;
    if (!el || !section) return;

    lockMuted(el);

    if (typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      void attemptPlay();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const inView = entry.isIntersecting && entry.intersectionRatio >= 0.2;
        setIsVisible(inView);
        if (inView) {
          if (!hasEndedRef.current) {
            void attemptPlay();
          }
        } else if (!el.paused && !hasEndedRef.current) {
          el.pause();
        }
      },
      { threshold: [0, 0.2, 0.5] }
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, [attemptPlay, lockMuted]);

  const handleTimeUpdate = () => {
    const el = videoRef.current;
    if (!el || !Number.isFinite(el.duration) || el.duration <= 0) return;
    setProgress(Math.min(1, Math.max(0, el.currentTime / el.duration)));
  };

  const handleEnded = () => {
    setProgress(1);
    setNeedsInteraction(false);
    setHasEnded(true);
    setEndingKey((k) => k + 1);
  };

  const handleReplay = useCallback(() => {
    const el = videoRef.current;
    if (!el) return;
    hasEndedRef.current = false;
    setHasEnded(false);
    setProgress(0);
    setNeedsInteraction(false);
    el.currentTime = 0;
    lockMuted(el);
    void attemptPlay();
  }, [attemptPlay, lockMuted]);

  const handleManualStart = useCallback(() => {
    void attemptPlay();
  }, [attemptPlay]);

  return (
    <section
      id="story"
      ref={sectionRef}
      aria-label={copy.sectionAria}
      data-testid="cinematic-film-section"
      data-film-state={hasEnded ? 'ended' : needsInteraction ? 'awaiting-play' : isVisible ? 'playing' : 'idle'}
      className="relative z-10 scroll-mt-16 bg-[#070709] py-10 sm:py-12 md:py-14 px-4 sm:px-8 md:px-10 overflow-hidden"
    >
      {/* Quiet deep atmospheric glow behind the cinema frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 70% 55% at 50% 52%, rgba(220,30,38,0.08) 0%, rgba(7,7,9,0) 72%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-[1220px]">
        {/* Restrained film intro label above frame */}
        <div
          className={`flex items-baseline justify-between gap-4 mb-4 transition-opacity duration-700 ${
            hasEnded ? 'opacity-45' : 'opacity-100'
          }`}
        >
          <p
            className={`text-[11px] font-medium text-[#A39A8B] ${
              isAr ? '' : 'font-mono-tabular uppercase tracking-[0.26em]'
            }`}
          >
            {copy.kicker}
          </p>
          <p
            className={`hidden sm:block text-[11px] text-[#7D7569] ${
              isAr ? '' : 'font-mono-tabular uppercase tracking-[0.22em]'
            }`}
            dir="ltr"
          >
            {copy.metaRight}
          </p>
        </div>

        {/* Seamless 16:9 Cinema Stage */}
        <div className="relative w-full aspect-video min-h-[220px] overflow-hidden bg-[#070709] border border-[#F1E9D8]/[0.12] shadow-[0_32px_90px_rgba(0,0,0,0.75)]">
          {/* Subtle cinema corner marks */}
          <span aria-hidden="true" className="pointer-events-none absolute top-0 left-0 w-4 h-[1px] bg-[#DC1E26]/75 z-30" />
          <span aria-hidden="true" className="pointer-events-none absolute top-0 left-0 w-[1px] h-4 bg-[#DC1E26]/75 z-30" />
          <span aria-hidden="true" className="pointer-events-none absolute top-0 right-0 w-4 h-[1px] bg-[#DC1E26]/75 z-30" />
          <span aria-hidden="true" className="pointer-events-none absolute top-0 right-0 w-[1px] h-4 bg-[#DC1E26]/75 z-30" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-0 w-4 h-[1px] bg-[#DC1E26]/75 z-30" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-0 w-[1px] h-4 bg-[#DC1E26]/75 z-30" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 w-4 h-[1px] bg-[#DC1E26]/75 z-30" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 w-[1px] h-4 bg-[#DC1E26]/75 z-30" />

          {/* Native muted HTML5 video — zero controls, zero audio, zero external branding */}
          <video
            ref={videoRef}
            src={FILM_VIDEO_SRC}
            muted
            autoPlay
            playsInline
            preload="auto"
            controls={false}
            disablePictureInPicture
            disableRemotePlayback
            controlsList="nodownload noplaybackrate noremoteplayback"
            data-testid="cinematic-film-video"
            onPlay={(e) => lockMuted(e.currentTarget)}
            onLoadedMetadata={(e) => lockMuted(e.currentTarget)}
            onVolumeChange={(e) => lockMuted(e.currentTarget)}
            onTimeUpdate={handleTimeUpdate}
            onEnded={handleEnded}
            onContextMenu={(e) => e.preventDefault()}
            className={`absolute inset-0 w-full h-full object-cover transition-all duration-[1400ms] ease-out ${
              hasEnded
                ? 'opacity-0 scale-[1.025] blur-[2px] pointer-events-none'
                : 'opacity-100 scale-100'
            }`}
          />

          {/* Ultra-subtle edge vignette during playback so the film seats into the dark canvas */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 transition-opacity duration-1000 z-10 ${
              hasEnded ? 'opacity-0' : 'opacity-100'
            }`}
            style={{
              background:
                'radial-gradient(ellipse 92% 88% at 50% 50%, rgba(7,7,9,0) 58%, rgba(7,7,9,0.48) 100%)',
            }}
          />

          {/* Quiet fallback play button only if browser blocks muted autoplay */}
          {needsInteraction && !hasEnded && (
            <button
              type="button"
              onClick={handleManualStart}
              aria-label={copy.playAria}
              data-testid="film-manual-play-btn"
              className="absolute inset-0 z-20 flex items-center justify-center bg-[#070709]/35 transition-colors hover:bg-[#070709]/25 cursor-pointer"
            >
              <span className="inline-flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 rounded-full border border-[#F1E9D8]/55 bg-[#070709]/55 text-[#F1E9D8] backdrop-blur-[2px] transition-all duration-300 hover:border-[#DC1E26] hover:bg-[#DC1E26]/85">
                <Play className="w-6 h-6 sm:w-7 sm:h-7 fill-current translate-x-[2px]" />
              </span>
            </button>
          )}

          {/* Hairline crimson playback progress along bottom edge — disappears at ending */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-[#F1E9D8]/[0.08] z-20 transition-opacity duration-700 ${
              hasEnded ? 'opacity-0' : 'opacity-80'
            }`}
          >
            <div
              className="h-full bg-[#DC1E26] transition-[width] duration-150 ease-linear"
              style={{ width: `${(progress * 100).toFixed(2)}%` }}
            />
          </div>

          {/* Cinematic Ending Composition — revealed strictly when natural playback ends */}
          <div
            key={endingKey}
            dir="ltr"
            role="region"
            aria-label="The Editing Universe — Film Ending"
            aria-hidden={!hasEnded}
            data-testid="film-ending-overlay"
            className={`absolute inset-0 z-30 flex flex-col items-center justify-center px-4 py-3 sm:px-10 sm:py-10 text-center transition-opacity duration-[1200ms] ease-out ${
              hasEnded
                ? 'opacity-100 pointer-events-auto'
                : 'opacity-0 pointer-events-none'
            }`}
            style={{
              background:
                'radial-gradient(ellipse 68% 62% at 50% 48%, rgba(44,10,13,0.52) 0%, rgba(11,9,11,0.95) 55%, #070709 100%)',
            }}
          >
            {hasEnded && (
              <div className="relative z-10 flex flex-col items-center justify-center max-w-3xl w-full">
                {/* Subtle ambient red flare behind title */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -top-10 w-64 sm:w-96 h-24 sm:h-36 rounded-full bg-[#DC1E26]/[0.14] blur-3xl ${
                    reducedMotion ? '' : 'animate-cinema-glow'
                  }`}
                />

                {/* Top crimson rule */}
                <span
                  aria-hidden="true"
                  className={`block h-[1px] bg-[#DC1E26] mb-2 sm:mb-5 ${
                    reducedMotion ? 'w-14 opacity-100' : 'animate-cinema-line'
                  }`}
                />

                {/* Title 1: THE EDITING UNIVERSE */}
                <p
                  className={`relative font-mono-tabular text-[9px] sm:text-xs font-medium tracking-[0.34em] sm:tracking-[0.46em] text-[#DC1E26] uppercase mb-1.5 sm:mb-4 ${
                    reducedMotion ? 'opacity-100' : 'opacity-0 animate-cinema-reveal'
                  }`}
                  style={reducedMotion ? undefined : { animationDelay: '220ms' }}
                >
                  THE EDITING UNIVERSE
                </p>

                {/* Title 2: Every Frame Has a Story. */}
                <h2
                  className={`relative font-display font-normal text-[#F1E9D8] text-[clamp(1.45rem,5.2vw,4.35rem)] leading-[1.03] tracking-[0.02em] mb-1 sm:mb-3.5 ${
                    reducedMotion ? 'opacity-100' : 'opacity-0 animate-cinema-reveal'
                  }`}
                  style={reducedMotion ? undefined : { animationDelay: '520ms' }}
                >
                  Every Frame Has a Story.
                </h2>

                {/* Title 3: And this is only the beginning. */}
                <p
                  className={`relative font-light text-[#CFC5B3] text-[11px] sm:text-base md:text-lg tracking-[0.04em] mb-2 sm:mb-7 ${
                    reducedMotion ? 'opacity-100' : 'opacity-0 animate-cinema-reveal'
                  }`}
                  style={reducedMotion ? undefined : { animationDelay: '980ms' }}
                >
                  And this is only the beginning.
                </p>

                {/* Subtle cream separator hairline */}
                <span
                  aria-hidden="true"
                  className={`block h-[1px] bg-[#F1E9D8]/25 mb-2 sm:mb-6 ${
                    reducedMotion ? 'w-20 opacity-100' : 'animate-cinema-line'
                  }`}
                  style={reducedMotion ? undefined : { animationDelay: '1280ms' }}
                />

                {/* Title 4: SAMIR EHAB */}
                <p
                  className={`relative text-xs sm:text-lg md:text-xl font-semibold tracking-[0.32em] sm:tracking-[0.42em] text-[#F1E9D8] uppercase mb-1 sm:mb-2.5 pl-[0.32em] sm:pl-[0.42em] ${
                    reducedMotion ? 'opacity-100' : 'opacity-0 animate-cinema-reveal'
                  }`}
                  style={reducedMotion ? undefined : { animationDelay: '1500ms' }}
                >
                  SAMIR EHAB
                </p>

                {/* Title 5: Role signature */}
                <p
                  className={`relative font-mono-tabular text-[8px] sm:text-[11px] tracking-[0.16em] sm:tracking-[0.26em] text-[#A39A8B] uppercase mb-2.5 sm:mb-8 ${
                    reducedMotion ? 'opacity-100' : 'opacity-0 animate-cinema-reveal'
                  }`}
                  style={reducedMotion ? undefined : { animationDelay: '1760ms' }}
                >
                  VIDEO EDITOR · VISUAL STORYTELLER · CREATIVE
                </p>

                {/* Subtle Replay Video button */}
                <button
                  type="button"
                  data-testid="film-replay-btn"
                  onClick={handleReplay}
                  className={`group relative inline-flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-5 py-1.5 sm:py-2.5 text-[9px] sm:text-xs font-medium text-[#F1E9D8]/85 border border-[#F1E9D8]/25 bg-[#0B0A0D]/70 hover:border-[#DC1E26] hover:text-[#FBF7EF] hover:bg-[#DC1E26]/15 transition-all duration-300 cursor-pointer ${
                    isAr ? 'font-ar-body' : 'font-mono-tabular uppercase tracking-[0.22em]'
                  } ${reducedMotion ? 'opacity-100' : 'opacity-0 animate-cinema-reveal'}`}
                  style={reducedMotion ? undefined : { animationDelay: '2100ms' }}
                >
                  <RotateCcw className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#DC1E26] transition-transform duration-500 group-hover:-rotate-180" />
                  <span>{copy.replayBtn}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
