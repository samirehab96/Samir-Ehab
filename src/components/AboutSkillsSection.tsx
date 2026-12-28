import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Clapperboard,
  Film,
  Palette,
  Sparkles,
  Video,
} from 'lucide-react';
import { UI_COPY } from '../data/i18n';
import { pickLocalized } from '../utils/portfolioLogic';
import type { AboutContent, Language, SkillItem } from '../types/portfolio';

interface AboutSkillsSectionProps {
  about: AboutContent;
  skills: SkillItem[];
  lang: Language;
  onNavigateServices: () => void;
  section?: 'both' | 'about' | 'skills';
}

const SOFTWARE_ACCENTS: Record<string, { border: string; text: string; bg: string }> = {
  Pr: {
    border: 'border-violet-400/50 hover:border-violet-300',
    text: 'text-violet-200',
    bg: 'bg-violet-950/35',
  },
  Ps: {
    border: 'border-sky-400/50 hover:border-sky-300',
    text: 'text-sky-200',
    bg: 'bg-sky-950/35',
  },
  Ai: {
    border: 'border-amber-400/50 hover:border-amber-300',
    text: 'text-amber-200',
    bg: 'bg-amber-950/35',
  },
  Cc: {
    border: 'border-[#F1E9D8]/35 hover:border-[#F1E9D8]/75',
    text: 'text-[#F1E9D8]',
    bg: 'bg-[#F1E9D8]/[0.06]',
  },
};

function DisciplineIcon({ name }: { name: string }) {
  const lower = name.toLowerCase();
  if (lower.includes('video')) return <Clapperboard className="w-5 h-5" />;
  if (lower.includes('graphic')) return <Palette className="w-5 h-5" />;
  if (lower.includes('story')) return <Sparkles className="w-5 h-5" />;
  if (lower.includes('cinematic')) return <Film className="w-5 h-5" />;
  return <Video className="w-5 h-5" />;
}

export function AboutSkillsSection({
  about,
  skills,
  lang,
  onNavigateServices,
  section = 'both',
}: AboutSkillsSectionProps) {
  const isAr = lang === 'ar';
  const aboutCopy = UI_COPY[lang].about;
  const skillsCopy = UI_COPY[lang].skills;

  const orderedSkills = [...skills].sort((a, b) => a.displayOrder - b.displayOrder);
  const softwareSkills = orderedSkills.filter((s) => s.group === 'Software Suite');
  const disciplineSkills = orderedSkills.filter((s) => s.group === 'Creative Discipline');
  const [selectedId, setSelectedId] = useState<string>(orderedSkills[0]?.id ?? '');

  const activeIndex = Math.max(
    0,
    orderedSkills.findIndex((s) => s.id === selectedId)
  );
  const activeSkill = orderedSkills[activeIndex] ?? orderedSkills[0];
  const ringCircumference = 2 * Math.PI * 52;
  const ringFraction = orderedSkills.length > 0 ? (activeIndex + 1) / orderedSkills.length : 1;

  const leadText = pickLocalized(lang, about.leadParagraph, about.leadParagraphAr);
  const storyText = pickLocalized(lang, about.storyParagraph, about.storyParagraphAr);
  const nationalityText = pickLocalized(lang, about.nationality, about.nationalityAr);
  const locationText = pickLocalized(
    lang,
    about.location || 'Giza, Egypt',
    about.locationAr || 'الجيزة، مصر'
  );
  const rolesText =
    isAr && about.rolesAr && about.rolesAr.length > 0
      ? about.rolesAr.join(' · ')
      : about.roles.join(' · ');

  return (
    <>
      {/* 02. ABOUT ME — Pure editorial typography & journey, ZERO duplicate portrait */}
      {section !== 'skills' && (
      <section
        id="about"
        className="relative z-10 scroll-mt-16 py-24 md:py-28 px-5 md:px-10 overflow-hidden bg-[#0A090C]"
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 comic-halftone opacity-35 pointer-events-none"
        />

        <div className="relative z-10 mx-auto w-full max-w-[1360px] grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Biography & authentic creative facts */}
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-baseline gap-4 mb-6">
              <h2
                className={`font-bold text-[#F1E9D8] flex items-baseline gap-3 ${
                  isAr
                    ? 'font-ar-display font-black text-[clamp(2.2rem,3.8vw,3.3rem)] leading-[1.28]'
                    : 'font-display uppercase text-[clamp(2.3rem,4vw,3.6rem)] leading-none'
                }`}
              >
                <span className="text-[#DC1E26] font-mono-tabular text-xl sm:text-2xl">
                  {aboutCopy.index}
                </span>
                <span>{aboutCopy.title}</span>
              </h2>

              <span
                aria-hidden="true"
                className={`text-[#DC1E26] ${
                  isAr
                    ? 'font-signature text-3xl sm:text-4xl'
                    : 'font-ar-display font-bold text-2xl sm:text-3xl'
                }`}
              >
                {aboutCopy.artAccent}
              </span>
            </div>

            <p
              className={`font-semibold text-[#F1E9D8] mb-4 max-w-[36ch] ${
                isAr ? 'text-xl md:text-2xl leading-[1.75]' : 'text-xl md:text-2xl leading-[1.45]'
              }`}
            >
              {leadText}
            </p>

            <p
              className={`text-[#CFC5B3] mb-9 max-w-[58ch] ${
                isAr ? 'text-base leading-[1.9]' : 'text-sm md:text-base leading-[1.75]'
              }`}
            >
              {storyText}
            </p>

            {/* Accurate facts only — ink-stamped graphic-novel ledger */}
            <div className="mb-8 grid grid-cols-2 sm:grid-cols-3 gap-3.5 text-sm">
              <div className="p-3.5 bg-[#121115] border-2 border-[#F1E9D8]/20 shadow-[3px_3px_0_#000]">
                <p className="text-[11px] font-mono-tabular text-[#8F877B] mb-1 uppercase">{aboutCopy.ageLabel}</p>
                <p className="text-[#F1E9D8] font-bold tabular-nums">{about.age}</p>
              </div>
              <div className="p-3.5 bg-[#121115] border-2 border-[#F1E9D8]/20 shadow-[3px_3px_0_#000]">
                <p className="text-[11px] font-mono-tabular text-[#8F877B] mb-1 uppercase">{aboutCopy.locationLabel}</p>
                <p className="text-[#F1E9D8] font-bold">{locationText}</p>
              </div>
              <div className="p-3.5 bg-[#121115] border-2 border-[#F1E9D8]/20 shadow-[3px_3px_0_#000]">
                <p className="text-[11px] font-mono-tabular text-[#8F877B] mb-1 uppercase">{aboutCopy.nationalityLabel}</p>
                <p className="text-[#F1E9D8] font-bold">{nationalityText}</p>
              </div>
              <div className="p-3.5 bg-[#121115] border-2 border-[#F1E9D8]/20 shadow-[3px_3px_0_#000]">
                <p className="text-[11px] font-mono-tabular text-[#8F877B] mb-1 uppercase">{aboutCopy.experienceLabel}</p>
                <p className="text-[#F1E9D8] font-bold">{aboutCopy.experienceValue}</p>
              </div>
              <div className="p-3.5 bg-[#DC1E26] border-2 border-[#070709] shadow-[3px_3px_0_#F1E9D8]">
                <p className="text-[11px] font-mono-tabular text-[#FBF7EF]/85 mb-1 uppercase">{aboutCopy.milestoneLabel}</p>
                <p className="text-[#FBF7EF] font-bold tabular-nums">
                  {aboutCopy.milestoneValue}
                </p>
              </div>
              <div className="p-3.5 bg-[#121115] border-2 border-[#F1E9D8]/20 shadow-[3px_3px_0_#000] col-span-2 sm:col-span-1">
                <p className="text-[11px] font-mono-tabular text-[#8F877B] mb-1 uppercase">{aboutCopy.rolesLabel}</p>
                <p className="text-[#F1E9D8] font-semibold leading-snug text-xs sm:text-sm">{rolesText}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={onNavigateServices}
              className={`comic-btn inline-flex items-center gap-2 px-6 py-3 text-xs font-bold bg-[#F1E9D8] text-[#070709] border-2 border-[#070709] hover:bg-[#DC1E26] hover:text-[#FBF7EF] cursor-pointer ${
                isAr ? '' : 'tracking-[0.06em] uppercase'
              }`}
            >
              <span>{aboutCopy.cta}</span>
              {isAr ? <ArrowLeft className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
            </button>
          </div>

          {/* Warm Cream Newsprint Manifesto Comic Panel — breaks dark monotony dramatically */}
          <div className="lg:col-span-5 flex flex-col gap-8">
            <div className="comic-panel-cream relative p-8 sm:p-10 overflow-hidden -rotate-[0.6deg]">
              <div
                aria-hidden="true"
                className="absolute inset-0 comic-halftone-cream opacity-70 pointer-events-none"
              />
              <span
                aria-hidden="true"
                className={`absolute top-3 ${isAr ? 'left-3' : 'right-3'} px-2 py-0.5 bg-[#070709] text-[#F1E9D8] font-mono-tabular text-[10px] font-bold tracking-[0.14em] uppercase`}
              >
                NO. 02
              </span>
              <div className="relative z-10">
                <p
                  className={`text-[11px] font-mono-tabular font-bold text-[#DC1E26] mb-4 ${
                    isAr ? '' : 'tracking-[0.2em] uppercase'
                  }`}
                >
                  {aboutCopy.statementKicker}
                </p>
                <blockquote
                  className={`text-[#070709] mb-5 ${
                    isAr
                      ? 'font-ar-display font-black text-3xl sm:text-4xl leading-[1.3]'
                      : 'font-display uppercase text-4xl sm:text-5xl leading-[0.95]'
                  }`}
                >
                  {aboutCopy.statementQuote}
                </blockquote>
                <p className="text-sm font-medium text-[#2A2421] leading-relaxed border-t-2 border-[#070709]/25 pt-5">
                  {aboutCopy.statementSub}
                </p>
              </div>
            </div>

            <div className="border-t border-[#F1E9D8]/[0.12] pt-6">
              <p
                className={`text-xs text-[#8F877B] mb-4 ${
                  isAr ? 'font-semibold' : 'uppercase tracking-[0.16em]'
                }`}
              >
                {aboutCopy.interestsLabel}
              </p>
              <p className="text-sm sm:text-base text-[#E3DAC8] leading-[2.1]">
                {aboutCopy.interests.map((interest, idx) => (
                  <span key={interest}>
                    <span className="hover:text-[#DC1E26] transition-colors">{interest}</span>
                    {idx < aboutCopy.interests.length - 1 && (
                      <span aria-hidden="true" className="mx-2.5 text-[#DC1E26]">
                        /
                      </span>
                    )}
                  </span>
                ))}
              </p>
            </div>
          </div>
        </div>
      </section>
      )}

      {/* 04. MY SKILLS — Interactive software suite & discipline inspector */}
      {section !== 'about' && (
      <section
        id="skills"
        className="relative z-10 scroll-mt-16 py-20 md:py-24 px-5 md:px-10 bg-[#070709] overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 comic-halftone opacity-25 pointer-events-none"
        />
        <div className="relative z-10 mx-auto max-w-[1360px]">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <h2
                className={`font-bold text-[#F1E9D8] flex items-baseline gap-3 ${
                  isAr
                    ? 'font-ar-display font-black text-[clamp(2.2rem,3.8vw,3.3rem)] leading-[1.28]'
                    : 'font-display uppercase text-[clamp(2.3rem,4vw,3.6rem)] leading-none'
                }`}
              >
                <span className="text-[#DC1E26] font-mono-tabular text-xl sm:text-2xl">
                  {skillsCopy.index}
                </span>
                <span>{skillsCopy.title}</span>
              </h2>
              <p className="mt-2 text-sm text-[#CFC5B3] max-w-[52ch]">{skillsCopy.subtitle}</p>
            </div>
            <p className="text-xs font-mono-tabular text-[#8F877B]">
              {softwareSkills.length} {skillsCopy.toolsUnit} · {disciplineSkills.length}{' '}
              {skillsCopy.disciplinesUnit}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-7 space-y-10">
              <div>
                <h3
                  className={`text-xs font-semibold text-[#8F877B] mb-4 ${
                    isAr ? '' : 'tracking-[0.14em] uppercase'
                  }`}
                >
                  {skillsCopy.softwareTitle}
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {softwareSkills.map((skill) => {
                    const isSelected = activeSkill?.id === skill.id;
                    const accent = SOFTWARE_ACCENTS[skill.tag] ?? SOFTWARE_ACCENTS.Cc;
                    const label = pickLocalized(lang, skill.name, skill.nameAr);
                    return (
                      <button
                        key={skill.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setSelectedId(skill.id)}
                        className={`comic-card p-4 text-center flex flex-col items-center justify-center gap-2 cursor-pointer ${
                          isSelected
                            ? 'bg-[#DC1E26] !border-[#070709] shadow-[5px_5px_0_#F1E9D8]'
                            : `bg-[#121115] ${accent.border}`
                        }`}
                      >
                        <span
                          className={`w-12 h-12 border-2 flex items-center justify-center font-display text-2xl font-bold ${
                            isSelected
                              ? 'bg-[#070709] text-[#F1E9D8] border-[#070709]'
                              : `${accent.bg} ${accent.text} border-[#F1E9D8]/25`
                          }`}
                        >
                          {skill.tag}
                        </span>
                        <span
                          className={`text-xs font-bold leading-tight ${
                            isSelected ? 'text-[#FBF7EF]' : 'text-[#F1E9D8]'
                          }`}
                        >
                          {label.replace('Adobe ', '')}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3
                  className={`text-xs font-semibold text-[#8F877B] mb-4 ${
                    isAr ? '' : 'tracking-[0.14em] uppercase'
                  }`}
                >
                  {skillsCopy.disciplinesTitle}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {disciplineSkills.map((skill) => {
                    const isSelected = activeSkill?.id === skill.id;
                    const label = pickLocalized(lang, skill.name, skill.nameAr);
                    return (
                      <button
                        key={skill.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setSelectedId(skill.id)}
                        className={`comic-card px-4 py-4 flex items-center gap-3 cursor-pointer ${
                          isAr ? 'text-right' : 'text-left'
                        } ${
                          isSelected
                            ? 'bg-[#DC1E26] !border-[#070709] text-[#FBF7EF]'
                            : 'bg-[#121115] text-[#CFC5B3] hover:text-[#F1E9D8]'
                        }`}
                      >
                        <span
                          className={`shrink-0 ${
                            isSelected ? 'text-[#F1E9D8]' : 'text-[#DC1E26]'
                          }`}
                        >
                          <DisciplineIcon name={skill.name} />
                        </span>
                        <span className="text-xs font-bold leading-snug">{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {activeSkill && (
              <div className="lg:col-span-5 lg:pt-6">
                <div className="comic-panel p-8 bg-[#121115] flex flex-col sm:flex-row lg:flex-col items-center sm:items-start gap-6">
                  <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
                      <circle
                        cx="60"
                        cy="60"
                        r="52"
                        fill="none"
                        stroke="rgba(241,233,216,0.1)"
                        strokeWidth="6"
                      />
                      <circle
                        cx="60"
                        cy="60"
                        r="52"
                        fill="none"
                        stroke="#DC1E26"
                        strokeWidth="6"
                        strokeLinecap="round"
                        strokeDasharray={ringCircumference}
                        strokeDashoffset={ringCircumference * (1 - ringFraction)}
                        className="transition-all duration-500 ease-out"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="font-mono-tabular text-lg font-semibold text-[#F1E9D8]" dir="ltr">
                        {String(activeIndex + 1).padStart(2, '0')}
                        <span className="text-[#8F877B] text-xs">
                          /{String(orderedSkills.length).padStart(2, '0')}
                        </span>
                      </span>
                      <span className="text-[10px] text-[#8F877B]">
                        {skillsCopy.selectedLabel}
                      </span>
                    </div>
                  </div>

                  <div>
                    <p
                      className={`text-xs text-[#DC1E26] mb-1.5 ${
                        isAr ? 'font-medium' : 'font-mono-tabular tracking-[0.14em] uppercase'
                      }`}
                    >
                      {activeSkill.group === 'Software Suite'
                        ? skillsCopy.softwareTag
                        : skillsCopy.disciplineTag}
                    </p>
                    <h4
                      className={`font-bold text-[#F1E9D8] mb-3 ${
                        isAr ? 'font-ar-display font-bold text-2xl leading-[1.3]' : 'font-display text-3xl uppercase'
                      }`}
                    >
                      {pickLocalized(lang, activeSkill.name, activeSkill.nameAr)}
                    </h4>
                    <p className="text-sm text-[#CFC5B3] leading-relaxed max-w-[38ch]">
                      {pickLocalized(lang, activeSkill.shortNote, activeSkill.shortNoteAr)}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
      )}
    </>
  );
}
