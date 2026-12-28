import type { PlaceholderArtStyle } from '../types/portfolio';

interface PlaceholderArtworkProps {
  styleType: PlaceholderArtStyle;
  accentTone: 'silver' | 'amber' | 'slate';
  title: string;
  category: string;
  durationLabel?: string;
  isPlaceholder?: boolean;
  compact?: boolean;
}

export function PlaceholderArtwork({
  styleType,
  accentTone,
  title,
  category,
  durationLabel,
  isPlaceholder = true,
  compact = false,
}: PlaceholderArtworkProps) {
  const accentHex =
    accentTone === 'amber'
      ? '#DC1E26'
      : accentTone === 'silver'
      ? '#F1E9D8'
      : '#CBBFA9';

  const bgGradient =
    accentTone === 'amber'
      ? 'linear-gradient(150deg, #1d0c0e 0%, #0d0c0f 58%, #220b0d 100%)'
      : accentTone === 'silver'
      ? 'linear-gradient(150deg, #1a1815 0%, #0c0b0e 60%, #161412 100%)'
      : 'linear-gradient(150deg, #141317 0%, #0a090c 60%, #191513 100%)';

  return (
    <div
      className="relative w-full h-full overflow-hidden select-none"
      style={{ background: bgGradient }}
      aria-label={`${title} artwork preview`}
    >
      <div className="absolute inset-0 editorial-grain opacity-75" />

      <svg
        className="absolute inset-0 w-full h-full"
        viewBox="0 0 640 400"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        {styleType === 'timeline-edit' && (
          <g>
            <rect x="44" y="72" width="552" height="210" rx="4" fill="none" stroke="rgba(241,233,216,0.12)" />
            <rect x="64" y="108" width="180" height="28" rx="2" fill={accentHex} fillOpacity="0.28" stroke={accentHex} strokeOpacity="0.55" />
            <rect x="254" y="108" width="210" height="28" rx="2" fill="rgba(241,233,216,0.08)" stroke="rgba(241,233,216,0.18)" />
            <rect x="474" y="108" width="102" height="28" rx="2" fill={accentHex} fillOpacity="0.18" stroke={accentHex} strokeOpacity="0.4" />
            <rect x="110" y="150" width="160" height="26" rx="2" fill="rgba(241,233,216,0.06)" stroke="rgba(241,233,216,0.16)" />
            <rect x="280" y="150" width="248" height="26" rx="2" fill={accentHex} fillOpacity="0.18" stroke={accentHex} strokeOpacity="0.38" />
            {Array.from({ length: 54 }).map((_, idx) => {
              const h = 8 + Math.abs(Math.sin(idx * 0.55) * 26 + Math.cos(idx * 1.1) * 14);
              return (
                <rect
                  key={idx}
                  x={66 + idx * 9.4}
                  y={228 - h / 2}
                  width="3.5"
                  height={h}
                  rx="1"
                  fill={idx > 18 && idx < 38 ? accentHex : 'rgba(241,233,216,0.28)'}
                  fillOpacity={idx > 18 && idx < 38 ? 0.7 : 0.45}
                />
              );
            })}
            <line x1="316" y1="54" x2="316" y2="296" stroke="#DC1E26" strokeWidth="2" />
            <polygon points="308,54 324,54 316,66" fill="#DC1E26" />
          </g>
        )}

        {styleType === 'cinema-frame' && (
          <g>
            <rect x="44" y="42" width="552" height="316" fill="none" stroke="rgba(241,233,216,0.1)" />
            <path d="M84 102 L84 74 L112 74" stroke="#DC1E26" strokeWidth="2.5" fill="none" />
            <path d="M556 102 L556 74 L528 74" stroke="#DC1E26" strokeWidth="2.5" fill="none" />
            <path d="M84 298 L84 326 L112 326" stroke="#DC1E26" strokeWidth="2.5" fill="none" />
            <path d="M556 298 L556 326 L528 326" stroke="#DC1E26" strokeWidth="2.5" fill="none" />
            <circle cx="320" cy="200" r="88" stroke="rgba(241,233,216,0.18)" strokeWidth="1" fill="none" />
            <circle cx="320" cy="200" r="40" stroke="#DC1E26" strokeOpacity="0.65" strokeWidth="1.5" fill="none" />
            <circle cx="320" cy="200" r="5" fill="#DC1E26" />
          </g>
        )}

        {styleType === 'poster-grid' && (
          <g>
            {/* Artistic collage composition representing Graphic Design & Key Art */}
            <rect x="130" y="54" width="190" height="260" transform="rotate(-6 225 184)" fill="#DC1E26" fillOpacity="0.82" />
            <rect x="210" y="48" width="210" height="270" transform="rotate(3 315 183)" fill="#161519" stroke="rgba(241,233,216,0.45)" strokeWidth="1.5" />
            <rect x="236" y="76" width="158" height="128" transform="rotate(3 315 140)" fill="rgba(241,233,216,0.1)" stroke="rgba(241,233,216,0.22)" />
            <line x1="236" y1="228" x2="368" y2="235" stroke="#F1E9D8" strokeWidth="7" strokeOpacity="0.7" />
            <line x1="234" y1="252" x2="328" y2="257" stroke="#F1E9D8" strokeWidth="3.5" strokeOpacity="0.35" />
            <line x1="232" y1="274" x2="358" y2="281" stroke="#DC1E26" strokeWidth="3" strokeOpacity="0.85" />
            <circle cx="465" cy="110" r="24" fill="none" stroke="rgba(241,233,216,0.3)" strokeWidth="1.2" />
            <line x1="465" y1="74" x2="465" y2="146" stroke="rgba(241,233,216,0.2)" />
            <line x1="429" y1="110" x2="501" y2="110" stroke="rgba(241,233,216,0.2)" />
          </g>
        )}

        {styleType === 'thumbnail-pair' && (
          <g>
            <rect x="52" y="74" width="268" height="156" rx="4" transform="rotate(-3 186 152)" fill="rgba(241,233,216,0.06)" stroke="#DC1E26" strokeOpacity="0.75" strokeWidth="1.8" />
            <rect x="320" y="138" width="268" height="156" rx="4" transform="rotate(3 454 216)" fill="rgba(241,233,216,0.05)" stroke="rgba(241,233,216,0.25)" strokeWidth="1.2" />
            <circle cx="140" cy="152" r="38" fill="#DC1E26" fillOpacity="0.28" stroke="#DC1E26" strokeOpacity="0.7" />
            <rect x="192" y="124" width="96" height="14" rx="2" fill="#F1E9D8" fillOpacity="0.6" />
            <rect x="192" y="150" width="70" height="8" rx="2" fill="#F1E9D8" fillOpacity="0.3" />
            <polygon points="444,196 444,236 480,216" fill="#F1E9D8" fillOpacity="0.35" />
          </g>
        )}

        {styleType === 'film-reel' && (
          <g>
            <rect x="0" y="106" width="640" height="184" fill="rgba(241,233,216,0.03)" stroke="rgba(241,233,216,0.14)" />
            {Array.from({ length: 16 }).map((_, idx) => (
              <g key={idx}>
                <rect x={16 + idx * 40} y="120" width="18" height="12" rx="1" fill="rgba(241,233,216,0.18)" />
                <rect x={16 + idx * 40} y="264" width="18" height="12" rx="1" fill="rgba(241,233,216,0.18)" />
              </g>
            ))}
            <rect x="64" y="146" width="156" height="104" fill="rgba(241,233,216,0.05)" stroke="rgba(241,233,216,0.2)" />
            <rect x="242" y="146" width="156" height="104" fill="#DC1E26" fillOpacity="0.22" stroke="#DC1E26" strokeOpacity="0.7" />
            <rect x="420" y="146" width="156" height="104" fill="rgba(241,233,216,0.05)" stroke="rgba(241,233,216,0.2)" />
            <polygon points="308,180 308,216 338,198" fill="#F1E9D8" fillOpacity="0.7" />
          </g>
        )}

        {styleType === 'grade-scope' && (
          <g>
            <circle cx="205" cy="195" r="96" fill="none" stroke="rgba(241,233,216,0.14)" />
            <circle cx="205" cy="195" r="56" fill="none" stroke="#DC1E26" strokeOpacity="0.45" />
            <rect x="330" y="98" width="246" height="186" fill="none" stroke="rgba(241,233,216,0.15)" />
            <path d="M338 268 C400 250, 444 148, 566 112" fill="none" stroke="#DC1E26" strokeWidth="3" />
            <path d="M338 268 C410 232, 464 190, 566 144" fill="none" stroke="#F1E9D8" strokeOpacity="0.4" strokeWidth="1.5" strokeDasharray="5 5" />
          </g>
        )}
      </svg>

      {!compact && (
        <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-[#070709]/92 via-[#070709]/50 to-transparent">
          <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular text-[#CFC5B3]">
            <span>
              {isPlaceholder ? 'Demo Placeholder' : category}
              {durationLabel ? ` · ${durationLabel}` : ''}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
