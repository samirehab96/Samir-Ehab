interface FilmStripDividerProps {
  label?: string;
  tone?: 'crimson' | 'ink' | 'cream';
  reverse?: boolean;
}

/** Stylized 35mm film-strip / graphic-novel chapter divider connecting sections seamlessly. */
export function FilmStripDivider({
  label,
  tone = 'crimson',
  reverse = false,
}: FilmStripDividerProps) {
  const bg =
    tone === 'crimson'
      ? 'bg-[#DC1E26] text-[#FBF7EF]'
      : tone === 'cream'
      ? 'bg-[#F1E9D8] text-[#0B0A0D]'
      : 'bg-[#121115] text-[#CFC5B3]';

  return (
    <div
      aria-hidden="true"
      className="relative z-20 -my-3 w-full overflow-hidden pointer-events-none select-none"
    >
      <div
        className={`w-[104%] -ms-[2%] py-1.5 border-y-2 border-[#070709] shadow-[0_8px_24px_rgba(0,0,0,0.65)] ${bg} ${
          reverse ? 'rotate-[0.7deg]' : '-rotate-[0.7deg]'
        }`}
      >
        <div className="h-[6px] w-full film-sprockets opacity-75" />
        {label && (
          <div className="py-1 flex items-center justify-center gap-8 overflow-hidden whitespace-nowrap font-mono-tabular text-[10px] font-bold tracking-[0.28em] uppercase opacity-90">
            {Array.from({ length: 8 }).map((_, i) => (
              <span key={i} className="flex items-center gap-6 shrink-0">
                <span>{label}</span>
                <span>◆</span>
              </span>
            ))}
          </div>
        )}
        <div className="h-[6px] w-full film-sprockets opacity-75" />
      </div>
    </div>
  );
}
