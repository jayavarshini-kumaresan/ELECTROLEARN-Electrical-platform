import { ArrowRight, BookOpen, Cpu, FlaskConical, Play, Scale, Search, Sparkles, Trophy, Wrench } from 'lucide-react';
import { useMemo, useState } from 'react';
import { COMPONENTS_DATA } from '../data/componentsData';
import { EXPLORE_CATEGORIES } from '../data/knowledgeCategories';
import { LAWS_AND_THEOREMS } from '../data/lawsData';
import { LEARNING_PATHS, LESSONS } from '../data/lessons';
import { PROJECTS_DATA } from '../data/projectsData';
import { VIRTUAL_LAB_EXPERIMENTS } from '../data/virtualLabPresets';
import { searchElectoLearn, type SearchResultItem } from '../lib/searchEngine';
import { useStudent } from '../context/StudentContext';
import { HERO_ELECTOLEARN_IMAGE, resolveComponentPhoto } from '../lib/componentPhotos';
import type { NavRoute } from '../types/electolearn';

interface HomePageProps {
  onNavigate: (route: NavRoute, targetId?: string) => void;
  onSelectSearchResult: (item: SearchResultItem) => void;
}

const QUICK_SEARCH_CHIPS = [
  'What is a capacitor?',
  'How does a transistor work?',
  "What is Ohm's Law?",
  'Difference between AC and DC',
  "What is Thevenin's theorem?",
];

export function HomePage({ onNavigate, onSelectSearchResult }: HomePageProps) {
  const { progress } = useStudent();
  const [heroQuery, setHeroQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const liveResults = useMemo(() => searchElectoLearn(heroQuery), [heroQuery]);

  const nextLesson = useMemo(() => {
    return LESSONS.find((l) => !progress.completedLessonIds.includes(l.id)) ?? LESSONS[0];
  }, [progress.completedLessonIds]);

  const overallPercent = Math.round((progress.completedLessonIds.length / LESSONS.length) * 100);

  return (
    <div className="space-y-14 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[#D6ADAD]/45 bg-gradient-to-b from-transparent via-[#F4EAE7]/45 to-[#EBD5D2]/30">
        <div className="mx-auto grid max-w-[1400px] items-center gap-8 px-4 py-10 sm:py-14 lg:grid-cols-12 lg:px-6">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#5F4E4A]">
              ElectoLearn · Understand. Experiment. Innovate.
            </p>
            <h1 className="mt-3 max-w-2xl font-display text-3xl font-extrabold tracking-tight text-[#241F1E] [text-wrap:balance] sm:text-5xl">
              Explore Electrical Engineering Beyond Textbooks.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#493632]">
              Master electrical and electronics concepts from atomic charge to circuit theorems through
              clear explanations, interactive physics animations, real component tear-downs, and a working virtual breadboard.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('learn', nextLesson.id)}
                className="aurora-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold whitespace-nowrap"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                Start Learning
              </button>
              <button
                type="button"
                onClick={() => onNavigate('components')}
                className="inline-flex items-center gap-2 rounded-xl border border-[#D6ADAD] bg-white/90 px-5 py-3 text-sm font-semibold text-[#241F1E] shadow-[0_4px_14px_rgba(73,54,50,0.06)] hover:border-[#5F4E4A]/60 hover:bg-[#EBD5D2]/45 transition-colors whitespace-nowrap"
              >
                <Cpu className="h-4 w-4 text-[#5F4E4A]" aria-hidden="true" />
                Explore Components
              </button>
            </div>
          </div>

          <div
            data-cursor-theme="dark"
            className="hero-showcase-frame relative flex flex-col overflow-hidden rounded-2xl border border-[#5F4E4A]/60 lg:col-span-6"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#FAF7F5]/12 bg-[#241F1E]/75 px-4 py-2.5 backdrop-blur-sm">
              <div className="flex min-w-0 items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#FAF7F5]">
                <span className="h-2 w-2 shrink-0 rounded-full bg-[#D6ADAD] shadow-[0_0_8px_rgba(214,173,173,0.75)]" aria-hidden="true" />
                <span className="truncate">Interactive Engineering Ecosystem</span>
              </div>
              <span className="shrink-0 whitespace-nowrap rounded-md border border-[#FAF7F5]/20 bg-[#493632]/70 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#FAF7F5] tabular-nums">
                {LESSONS.length} · {COMPONENTS_DATA.length}
              </span>
            </div>

            <div className="relative overflow-hidden bg-[#241F1E] p-2.5 sm:p-3">
              <img
                src={HERO_ELECTOLEARN_IMAGE}
                alt="3D electrical engineering circuit board with glowing blue microchips, capacitors, inductor coil, LED, and DC motor"
                loading="eager"
                decoding="sync"
                className="aspect-[16/10] w-full rounded-xl border border-[#FAF7F5]/15 object-cover object-center opacity-100"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#FAF7F5]/12 bg-[#241F1E]/85 px-4 py-3">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#EBD5D2]">
                {LESSONS.length} Structured Lessons · {COMPONENTS_DATA.length} Component Guides
              </p>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#FAF7F5]">
                Live Breadboard Ready
              </p>
            </div>
          </div>
        </div>

        {/* Prominent Global Search Bar */}
        <div className="mx-auto max-w-[1400px] px-4 pb-10 lg:px-6">
          <div className="relative rounded-2xl border border-[#D6ADAD]/70 bg-white/92 p-4 shadow-[0_10px_28px_rgba(73,54,50,0.07)] backdrop-blur-md">
            <div className="flex items-center gap-3">
              <Search className="h-5 w-5 text-[#5F4E4A] shrink-0" aria-hidden="true" />
              <input
                type="search"
                aria-label="Search ElectoLearn concepts"
                value={heroQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => setHeroQuery(e.target.value)}
                placeholder="Search any concept: What is a capacitor? How does a transistor work? What is Ohm's Law?"
                className="w-full bg-transparent text-sm text-[#241F1E] placeholder:text-[#5F4E4A]/65 focus:outline-none sm:text-base"
              />
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#EBD5D2] pt-3">
              <span className="text-xs text-[#5F4E4A]">Try:</span>
              {QUICK_SEARCH_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => {
                    setHeroQuery(chip);
                    setSearchFocused(true);
                  }}
                  className="rounded-lg border border-[#EBD5D2] bg-[#FAF7F5] px-2.5 py-1 text-xs text-[#493632] hover:border-[#5F4E4A]/50 hover:bg-[#EBD5D2]/50 hover:text-[#241F1E] transition-colors"
                >
                  {chip}
                </button>
              ))}
            </div>

            {heroQuery.trim() && (searchFocused || liveResults.length > 0) && (
              <div className="mt-3 max-h-80 overflow-y-auto rounded-xl border border-[#D6ADAD]/60 bg-[#FAF7F5] divide-y divide-[#EBD5D2] shadow-[0_8px_24px_rgba(73,54,50,0.08)]">
                {liveResults.length === 0 ? (
                  <p className="p-4 text-sm text-[#5F4E4A]">
                    No matching topics for &ldquo;{heroQuery}&rdquo;. Try &ldquo;capacitor&rdquo;, &ldquo;transistor&rdquo;, or &ldquo;Thevenin&rdquo;.
                  </p>
                ) : (
                  liveResults.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => onSelectSearchResult(item)}
                      className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left hover:bg-[#EBD5D2]/45 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-[#241F1E]">{item.title}</div>
                        <div className="truncate text-xs text-[#5F4E4A]">
                          {item.group} · {item.subtitle}
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-[#5F4E4A] shrink-0" aria-hidden="true" />
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1400px] space-y-14 px-4 lg:px-6">
        {/* Continue Learning & Progress Preview */}
        <section className="grid gap-6 lg:grid-cols-3">
          <div className="flex flex-col justify-between rounded-2xl border border-[#D6ADAD]/65 bg-white/92 p-6 shadow-[0_6px_22px_rgba(73,54,50,0.05)] lg:col-span-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#5F4E4A]">Continue Learning</p>
              <h2 className="mt-1 font-display text-xl font-bold text-[#241F1E]">{nextLesson.title}</h2>
              <p className="mt-2 text-sm text-[#493632]">{nextLesson.introduction}</p>
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[#EBD5D2] pt-4">
              <div className="text-xs text-[#5F4E4A]">
                {nextLesson.category} · {nextLesson.difficulty} · {nextLesson.durationMinutes} min
              </div>
              <button
                type="button"
                onClick={() => onNavigate('learn', nextLesson.id)}
                className="aurora-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold"
              >
                Open Lesson
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-[#D6ADAD]/65 bg-white/92 p-6 shadow-[0_6px_22px_rgba(73,54,50,0.05)]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#5F4E4A]">Learning Progress Preview</p>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="font-mono text-3xl font-bold text-[#241F1E] tabular-nums">{overallPercent}%</span>
                <span className="font-mono text-xs text-[#5F4E4A] tabular-nums">
                  {progress.completedLessonIds.length} / {LESSONS.length} lessons
                </span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#EBD5D2]/80">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#D6ADAD] via-[#5F4E4A] to-[#493632] transition-all"
                  style={{ width: `${overallPercent}%` }}
                />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-[#EBD5D2] bg-[#FAF7F5] p-3">
                  <div className="font-mono text-lg font-semibold text-[#241F1E] tabular-nums">{progress.currentStreak}d</div>
                  <div className="text-[#5F4E4A]">Current Streak</div>
                </div>
                <div className="rounded-xl border border-[#EBD5D2] bg-[#FAF7F5] p-3">
                  <div className="font-mono text-lg font-semibold text-[#241F1E] tabular-nums">{progress.quizAttempts.length}</div>
                  <div className="text-[#5F4E4A]">Quizzes Taken</div>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('my-learning')}
              className="mt-4 flex items-center justify-between rounded-xl border border-[#D6ADAD] bg-[#FAF7F5] px-4 py-2.5 text-xs font-semibold text-[#241F1E] hover:border-[#5F4E4A]/55 hover:bg-[#EBD5D2]/45 transition-colors"
            >
              <span>Open My Learning Dashboard</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#5F4E4A]" aria-hidden="true" />
            </button>
          </div>
        </section>

        {/* Daily Concept + Popular Learning Categories */}
        <section className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-[#D6ADAD] bg-gradient-to-br from-[#FAF7F5] via-[#F2E3E0] to-[#EBD5D2]/85 p-6 shadow-[0_6px_22px_rgba(73,54,50,0.06)] lg:col-span-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#493632]">
              <Sparkles className="h-4 w-4 text-[#5F4E4A]" aria-hidden="true" />
              <span>Daily Concept</span>
            </div>
            <h3 className="mt-2 font-display text-lg font-bold text-[#241F1E]">RC Time Constant (τ = R × C)</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#493632]">
              In one time constant τ, a charging capacitor reaches 63.2% of supply voltage—and after 5τ it reaches 99.3% full charge.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('learn', 'lesson-capacitor-charging')}
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#493632] underline decoration-[#D6ADAD] underline-offset-4 hover:text-[#241F1E] hover:decoration-[#5F4E4A]"
            >
              Explore interactive RC simulation
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="lg:col-span-8">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#241F1E]">Popular Learning Categories</h2>
              <button
                type="button"
                onClick={() => onNavigate('explore')}
                className="text-xs font-semibold text-[#5F4E4A] hover:text-[#241F1E] underline decoration-[#D6ADAD] underline-offset-4"
              >
                View all {EXPLORE_CATEGORIES.length} categories
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {EXPLORE_CATEGORIES.slice(0, 6).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onNavigate('explore', cat.id)}
                  className="rounded-xl border border-[#EBD5D2] bg-white/92 p-4 text-left shadow-[0_4px_14px_rgba(73,54,50,0.04)] hover:border-[#D6ADAD] hover:bg-[#FCF9F7] hover:-translate-y-0.5 transition-all"
                >
                  <div className="text-xs text-[#5F4E4A]">{cat.partReference}</div>
                  <div className="mt-1 font-display text-sm font-semibold text-[#241F1E]">{cat.title}</div>
                  <p className="mt-1 line-clamp-2 text-xs text-[#5F4E4A]">{cat.summary}</p>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Explore Components */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-xl font-bold text-[#241F1E]">Explore Components</h2>
              <p className="text-xs text-[#5F4E4A]">Physical identification, internal construction, I-V curves, and multimeter testing.</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('components')}
              className="text-xs font-semibold text-[#5F4E4A] hover:text-[#241F1E] underline decoration-[#D6ADAD] underline-offset-4"
            >
              Open Component Explorer
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {COMPONENTS_DATA.slice(0, 4).map((comp) => (
              <button
                key={comp.id}
                type="button"
                data-cursor="view"
                onClick={() => onNavigate('components', comp.id)}
                className="group overflow-hidden rounded-2xl border border-[#D6ADAD]/60 bg-white text-left shadow-[0_6px_22px_rgba(73,54,50,0.05)] hover:border-[#5F4E4A]/55 hover:-translate-y-0.5 hover:shadow-[0_14px_32px_rgba(73,54,50,0.1)] transition-all"
              >
                <div className="h-36 w-full overflow-hidden bg-[#EBD5D2]/40">
                  {comp.photoUrl ? (
                    <img
                      src={resolveComponentPhoto(comp.id, comp.photoUrl)}
                      alt={comp.name}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-[#5F4E4A]">
                      <Cpu className="h-10 w-10" />
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <div className="text-xs font-medium text-[#5F4E4A]">{comp.subcategory}</div>
                  <div className="mt-1 font-display text-base font-semibold text-[#241F1E]">{comp.name}</div>
                  <p className="mt-1 line-clamp-2 text-xs text-[#493632]">{comp.summary}</p>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Laws and Theorems Highlights + Featured Virtual Lab */}
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-[#D6ADAD]/65 bg-white/92 p-6 shadow-[0_6px_22px_rgba(73,54,50,0.05)]">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Scale className="h-4 w-4 text-[#5F4E4A]" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-[#241F1E]">Laws and Theorems Highlights</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('laws')}
                className="text-xs font-semibold text-[#5F4E4A] hover:text-[#241F1E] underline decoration-[#D6ADAD] underline-offset-4"
              >
                All laws
              </button>
            </div>
            <div className="space-y-3">
              {LAWS_AND_THEOREMS.filter((l) => ['ohms-law', 'thevenin-theorem', 'kcl', 'faradays-law'].includes(l.id)).map(
                (law) => (
                  <button
                    key={law.id}
                    type="button"
                    onClick={() => onNavigate('laws', law.id)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#EBD5D2] bg-[#FAF7F5] p-3.5 text-left hover:border-[#D6ADAD] hover:bg-[#F4EAE7]/80 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs text-[#5F4E4A]">{law.category}</div>
                      <div className="font-semibold text-[#241F1E]">{law.name}</div>
                      <div className="truncate font-mono text-xs text-[#493632]">{law.formula}</div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-[#5F4E4A] shrink-0" aria-hidden="true" />
                  </button>
                ),
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-[#D6ADAD]/65 bg-white/92 p-6 shadow-[0_6px_22px_rgba(73,54,50,0.05)]">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FlaskConical className="h-4 w-4 text-[#5F4E4A]" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-[#241F1E]">Featured Virtual Lab Experiments</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('virtual-lab')}
                className="text-xs font-semibold text-[#5F4E4A] hover:text-[#241F1E] underline decoration-[#D6ADAD] underline-offset-4"
              >
                Open Breadboard Lab
              </button>
            </div>
            <div className="space-y-3">
              {VIRTUAL_LAB_EXPERIMENTS.map((exp) => (
                <button
                  key={exp.id}
                  type="button"
                  onClick={() => onNavigate('virtual-lab', exp.id)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#EBD5D2] bg-[#FAF7F5] p-3.5 text-left hover:border-[#D6ADAD] hover:bg-[#F4EAE7]/80 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-xs text-[#5F4E4A]">{exp.difficulty} · {exp.supplyVoltage} V Supply</div>
                    <div className="font-semibold text-[#241F1E]">{exp.title}</div>
                    <div className="truncate text-xs text-[#493632]">{exp.objective}</div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#5F4E4A] shrink-0" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Popular Projects + Practice Your Knowledge */}
        <section className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-[#D6ADAD]/65 bg-white/92 p-6 shadow-[0_6px_22px_rgba(73,54,50,0.05)] lg:col-span-7">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wrench className="h-4 w-4 text-[#5F4E4A]" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-[#241F1E]">Popular Projects — Learn by Building</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('learn', 'projects')}
                className="text-xs font-semibold text-[#5F4E4A] hover:text-[#241F1E] underline decoration-[#D6ADAD] underline-offset-4"
              >
                All projects
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {PROJECTS_DATA.slice(0, 4).map((proj) => (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => onNavigate('learn', `project:${proj.id}`)}
                  className="rounded-xl border border-[#EBD5D2] bg-[#FAF7F5] p-4 text-left hover:border-[#D6ADAD] hover:bg-[#F4EAE7]/80 transition-colors"
                >
                  <div className="text-xs text-[#5F4E4A]">{proj.difficulty} · {proj.estimatedTime}</div>
                  <div className="mt-1 font-semibold text-[#241F1E]">{proj.title}</div>
                  <p className="mt-1 line-clamp-2 text-xs text-[#493632]">{proj.introduction}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-[#D6ADAD]/65 bg-white/92 p-6 shadow-[0_6px_22px_rgba(73,54,50,0.05)] lg:col-span-5">
            <div>
              <div className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-[#704A22]" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-[#241F1E]">Practice Your Knowledge</h2>
              </div>
              <p className="mt-2 text-sm text-[#493632]">
                Test yourself across 7 specialized modes: Topic MCQs, Numericals, Component ID, Find the Mistake,
                Formula Challenges, Timed Quizzes, and Semester Exam Prep.
              </p>
              <div className="mt-4 grid grid-cols-2 gap-2 text-xs font-medium text-[#493632]">
                <div className="rounded-lg border border-[#EBD5D2] bg-[#FAF7F5] px-3 py-2">Topic-wise MCQs</div>
                <div className="rounded-lg border border-[#EBD5D2] bg-[#FAF7F5] px-3 py-2">Numerical Problems</div>
                <div className="rounded-lg border border-[#EBD5D2] bg-[#FAF7F5] px-3 py-2">Find the Mistake</div>
                <div className="rounded-lg border border-[#EBD5D2] bg-[#FAF7F5] px-3 py-2">Semester Prep</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('practice')}
              className="aurora-btn-primary mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              Start Practice Session
            </button>
          </div>
        </section>

        {/* Footer */}
        <footer
          data-cursor-theme="dark"
          className="rounded-2xl border border-[#493632] bg-[#241F1E] px-6 py-7 text-xs text-[#EBD5D2] shadow-[0_12px_32px_rgba(36,31,30,0.14)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="font-display text-sm font-bold text-[#FAF7F5]">ElectoLearn</span>
              <span className="mx-2 text-[#D6ADAD]" aria-hidden="true">·</span>
              <span className="text-[#EBD5D2]">Understand. Experiment. Innovate.</span>
            </div>
            <div className="flex flex-wrap gap-4">
              {LEARNING_PATHS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onNavigate('learn', p.lessonIds[0])}
                  className="text-[#FAF7F5]/90 hover:text-[#D6ADAD] transition-colors"
                >
                  {p.title}
                </button>
              ))}
              <button type="button" onClick={() => onNavigate('virtual-lab')} className="text-[#FAF7F5]/90 hover:text-[#D6ADAD] transition-colors">
                Virtual Lab
              </button>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
