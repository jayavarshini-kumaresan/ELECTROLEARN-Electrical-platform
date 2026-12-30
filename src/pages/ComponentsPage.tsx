import { Bookmark, CheckCircle2, Search, Wrench } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ConceptAnimation } from '../components/animations/ConceptAnimation';
import { useStudent } from '../context/StudentContext';
import { COMPONENTS_DATA } from '../data/componentsData';
import { resolveComponentPhoto } from '../lib/componentPhotos';
import type { ComponentData } from '../types/electolearn';

interface ComponentsPageProps {
  initialComponentId?: string;
}

const COMPONENT_CATEGORIES = [
  'All',
  'Passive Components',
  'Semiconductor Components',
  'Electromechanical & Switching',
  'Electromagnetic Components',
] as const;

export function ComponentsPage({ initialComponentId }: ComponentsPageProps) {
  const { toggleBookmark, isBookmarked, markTopicViewed, recordQuizAttempt } = useStudent();
  const [catFilter, setCatFilter] = useState<(typeof COMPONENT_CATEGORIES)[number]>('All');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string>(() => {
    if (initialComponentId && COMPONENTS_DATA.some((c) => c.id === initialComponentId)) {
      return initialComponentId;
    }
    return COMPONENTS_DATA[0].id;
  });
  const [quizSelection, setQuizSelection] = useState<Record<string, number>>({});
  const [quizChecked, setQuizChecked] = useState(false);

  useEffect(() => {
    if (initialComponentId && COMPONENTS_DATA.some((c) => c.id === initialComponentId)) {
      setSelectedId(initialComponentId);
      setCatFilter('All');
    }
  }, [initialComponentId]);

  const filteredComponents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return COMPONENTS_DATA.filter((c) => {
      const catOk = catFilter === 'All' || c.category === catFilter;
      const qOk =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.subcategory.toLowerCase().includes(q) ||
        c.keywords.some((k) => k.toLowerCase().includes(q));
      return catOk && qOk;
    });
  }, [catFilter, search]);

  const component: ComponentData = useMemo(
    () => COMPONENTS_DATA.find((c) => c.id === selectedId) ?? COMPONENTS_DATA[0],
    [selectedId],
  );

  useEffect(() => {
    markTopicViewed(component.id);
    setQuizSelection({});
    setQuizChecked(false);
  }, [component.id, markTopicViewed]);

  // SVG Characteristic Curve scaling
  const curvePolyline = useMemo(() => {
    const pts = component.characteristics.curvePoints;
    if (pts.length === 0) return '';
    const minX = Math.min(...pts.map((p) => p.x));
    const maxX = Math.max(...pts.map((p) => p.x)) || 1;
    const minY = Math.min(...pts.map((p) => p.y));
    const maxY = Math.max(...pts.map((p) => p.y)) || 1;
    const spanX = maxX - minX || 1;
    const spanY = maxY - minY || 1;

    return pts
      .map((p) => {
        const px = 42 + ((p.x - minX) / spanX) * 238;
        const py = 128 - ((p.y - minY) / spanY) * 102;
        return `${px.toFixed(1)},${py.toFixed(1)}`;
      })
      .join(' ');
  }, [component]);

  const handleSubmitPractice = () => {
    setQuizChecked(true);
    let score = 0;
    component.practice.forEach((q) => {
      if (quizSelection[q.id] === q.correctIndex) score += 1;
    });
    const total = component.practice.length;
    recordQuizAttempt({
      mode: 'Component Practice',
      topicId: component.id,
      topicTitle: component.name,
      score,
      totalQuestions: total,
      accuracy: total > 0 ? Math.round((score / total) * 100) : 100,
      durationSeconds: 30,
      weakTopics: score < total ? [component.name] : [],
    });
  };

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 px-4 py-8 lg:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#EBD5D2] pb-6">
        <div>
          <p className="text-xs font-medium text-[#5F4E4A]">Interactive Component Explorer</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#241F1E]">Electrical &amp; Electronic Components</h1>
          <p className="mt-1 text-sm text-[#5F4E4A]">
            Inspect physical packages, internal semiconductor layers, working animations, characteristic curves, and DMM testing.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-[#D6ADAD]/60 bg-white/90 px-3 py-2 shadow-sm backdrop-blur-md">
          <Search className="h-4 w-4 text-[#5F4E4A]" aria-hidden="true" />
          <input
            type="search"
            aria-label="Filter components"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search resistor, MOSFET, LED..."
            className="w-56 bg-transparent text-xs text-[#241F1E] placeholder:text-[#7A6660] focus:outline-none"
          />
        </div>
      </div>

      {/* Category Filter Buttons */}
      <div className="flex flex-wrap gap-1.5 rounded-xl border border-[#EBD5D2] bg-white/90 p-1.5 shadow-sm backdrop-blur-md">
        {COMPONENT_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCatFilter(cat)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              catFilter === cat ? 'aurora-btn-primary font-semibold' : 'text-[#5F4E4A] hover:bg-[#F4EAE7] hover:text-[#241F1E]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Component List */}
        <aside className="space-y-2.5 lg:col-span-4">
          {filteredComponents.length === 0 ? (
            <div className="rounded-2xl border border-[#D6ADAD]/45 bg-white/90 p-5 text-xs text-[#5F4E4A] shadow-sm backdrop-blur-md">
              No components match &ldquo;{search}&rdquo;.
            </div>
          ) : (
            filteredComponents.map((item) => {
              const active = item.id === component.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-cursor="view"
                  onClick={() => setSelectedId(item.id)}
                  className={`w-full rounded-2xl border p-4 text-left shadow-sm backdrop-blur-md transition-colors ${
                    active
                      ? 'border-[#5F4E4A]/60 bg-[#F4EAE7]'
                      : 'border-[#D6ADAD]/45 bg-white/90 hover:border-[#D6ADAD]'
                  }`}
                >
                  <div className="text-xs font-medium text-[#5F4E4A]">{item.subcategory}</div>
                  <div className="mt-0.5 font-display text-base font-bold text-[#241F1E]">{item.name}</div>
                  <p className="mt-1 line-clamp-2 text-xs text-[#5F4E4A]">{item.summary}</p>
                </button>
              );
            })
          )}
        </aside>

        {/* Detailed 8-Section Component Learning Page */}
        <article className="space-y-7 rounded-2xl border border-[#D6ADAD]/45 bg-white/95 p-6 text-[#241F1E] shadow-sm backdrop-blur-md sm:p-8 lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EBD5D2] pb-5">
            <div>
              <div className="text-xs font-medium text-[#5F4E4A]">
                {component.category} · {component.subcategory}
              </div>
              <h2 className="mt-1 font-display text-2xl font-bold text-[#241F1E] sm:text-3xl">{component.name}</h2>
              <p className="mt-1 text-sm text-[#493632]">{component.summary}</p>
            </div>

            <button
              type="button"
              onClick={() =>
                toggleBookmark({
                  itemId: component.id,
                  itemType: 'component',
                  title: component.name,
                  category: component.category,
                })
              }
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                isBookmarked(component.id)
                  ? 'border-[#B6D4C2] bg-[#ECF4EF] text-[#26533D]'
                  : 'border-[#D6ADAD]/70 bg-[#FAF7F5] text-[#493632] hover:border-[#5F4E4A] hover:text-[#241F1E]'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
              {isBookmarked(component.id) ? 'Saved' : 'Save Component'}
            </button>
          </div>

          {/* 1. Introduction */}
          <section className="space-y-3">
            <h3 className="font-display text-lg font-bold text-[#241F1E]">1. Introduction</h3>
            <p className="text-sm leading-relaxed text-[#493632]">{component.introduction.whatIsIt}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[#EBD5D2] bg-[#FCF9F7] p-4 text-xs">
                <div className="font-semibold text-[#241F1E]">Why It Is Used &amp; Problem Solved</div>
                <p className="mt-1 text-[#493632]">{component.introduction.whyUsed} {component.introduction.problemSolved}</p>
              </div>
              <div className="rounded-xl border border-[#EBD5D2] bg-[#FCF9F7] p-4 text-xs">
                <div className="font-semibold text-[#241F1E]">Where Found in Real Life</div>
                <ul className="mt-1 space-y-1 text-[#493632]">
                  {component.introduction.realLifeLocations.map((loc) => <li key={loc}>• {loc}</li>)}
                </ul>
              </div>
            </div>
          </section>

          {/* 2. Physical Identification */}
          <section className="space-y-3">
            <h3 className="font-display text-lg font-bold text-[#241F1E]">2. Physical Identification &amp; Symbol</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="overflow-hidden rounded-xl border border-[#D6ADAD]/60 bg-[#241F1E]" data-cursor-theme="dark">
                {component.photoUrl ? (
                  <img
                    src={resolveComponentPhoto(component.id, component.photoUrl)}
                    alt={`Real ${component.name} hardware packages`}
                    className="h-48 w-full object-cover"
                  />
                ) : (
                  <div className="flex h-48 items-center justify-center bg-[#241F1E] p-4">
                    <ComponentSchematicSvg type={component.symbolType} />
                  </div>
                )}
              </div>
              <div className="flex flex-col justify-between rounded-xl border border-[#493632] bg-[#241F1E] p-4 text-[#FAF7F5]" data-cursor-theme="dark">
                <div className="text-xs font-semibold text-[#EBD5D2]">Schematic Symbol &amp; Terminals</div>
                <div className="my-2 flex justify-center">
                  <ComponentSchematicSvg type={component.symbolType} />
                </div>
                <p className="text-xs text-[#EBD5D2]">{component.physicalIdentification.symbolDescription}</p>
              </div>
            </div>

            <div className="grid gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-xl border border-[#EBD5D2] bg-[#FCF9F7] p-4">
                <div className="font-semibold text-[#241F1E]">Common Physical Packages</div>
                <ul className="mt-1.5 space-y-1 text-[#493632]">
                  {component.physicalIdentification.packages.map((pkg) => <li key={pkg}>• {pkg}</li>)}
                </ul>
              </div>
              <div className="rounded-xl border border-[#EBD5D2] bg-[#FCF9F7] p-4">
                <div className="font-semibold text-[#241F1E]">Pin &amp; Terminal Identification</div>
                <ul className="mt-1.5 space-y-1 text-[#493632]">
                  {component.physicalIdentification.pinIdentification.map((pin) => <li key={pin}>• {pin}</li>)}
                </ul>
                <div className="mt-2 font-mono font-semibold text-[#5F4E4A]">
                  Pins: {component.physicalIdentification.terminalLabels.join(' · ')}
                </div>
              </div>
            </div>
          </section>

          {/* 3. Internal Construction */}
          <section className="space-y-3">
            <h3 className="font-display text-lg font-bold text-[#241F1E]">3. Internal Construction &amp; Layers</h3>
            <p className="text-sm text-[#493632]">{component.internalConstruction.summary}</p>
            <div className="grid gap-3 sm:grid-cols-3">
              {component.internalConstruction.layers.map((layer) => (
                <div key={layer.label} className="rounded-xl border border-[#EBD5D2] bg-[#FCF9F7] p-4">
                  <div className="font-display text-sm font-bold text-[#241F1E]">{layer.label}</div>
                  <p className="mt-1 text-xs text-[#493632]">{layer.detail}</p>
                </div>
              ))}
            </div>
            <div className="text-xs text-[#493632]">
              <strong className="text-[#241F1E]">Materials:</strong> {component.internalConstruction.materials.join(' · ')}
            </div>
          </section>

          {/* 4. Working Principle + Interactive Component Animation */}
          <section className="space-y-3">
            <h3 className="font-display text-lg font-bold text-[#241F1E]">4. Working Principle</h3>
            <ol className="space-y-2 text-sm text-[#493632]">
              {component.workingPrinciple.steps.map((step, i) => (
                <li key={i} className="flex gap-2.5">
                  <span className="mt-0.5 font-mono text-xs font-semibold text-[#5F4E4A]">0{i + 1}.</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
            <p className="rounded-xl border border-[#D6ADAD] bg-[#F4EAE7] p-3 text-xs font-medium text-[#241F1E]">
              Input Change Behavior: {component.workingPrinciple.inputChangeBehavior}
            </p>
            <ConceptAnimation kind={component.animationKind} />
          </section>

          {/* 5. Characteristics & Graph */}
          <section className="space-y-3">
            <h3 className="font-display text-lg font-bold text-[#241F1E]">5. Characteristics &amp; Operating Curve</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-[#EBD5D2] bg-[#FCF9F7] p-4">
                <div className="text-xs font-semibold text-[#241F1E]">Key Specifications</div>
                <dl className="mt-2 divide-y divide-[#EBD5D2] text-xs">
                  {component.characteristics.parameters.map((p) => (
                    <div key={p.name} className="py-2">
                      <dt className="font-semibold text-[#241F1E]">{p.name}: <span className="font-mono text-[#5F4E4A]">{p.typicalValue}</span></dt>
                      <dd className="text-[#493632]">{p.meaning}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-2 text-xs text-[#493632]">
                  <strong className="text-[#241F1E]">Regions:</strong> {component.characteristics.operatingRegions.join(' · ')}
                </div>
              </div>

              <div className="rounded-xl border border-[#493632] bg-[#241F1E] p-4 text-[#FAF7F5]" data-cursor-theme="dark">
                <div className="text-xs font-semibold text-[#EBD5D2]">{component.characteristics.curveTitle}</div>
                <svg viewBox="0 0 300 155" className="mt-2 w-full" role="img" aria-label={component.characteristics.curveTitle}>
                  <line x1="40" y1="20" x2="40" y2="130" stroke="#7A6660" strokeWidth="1.5" />
                  <line x1="40" y1="130" x2="285" y2="130" stroke="#7A6660" strokeWidth="1.5" />
                  <polyline fill="none" stroke="#D6ADAD" strokeWidth="2.5" points={curvePolyline} />
                  <text x="160" y="148" textAnchor="middle" fill="#EBD5D2" fontSize="9">{component.characteristics.curveXLabel}</text>
                  <text x="14" y="80" textAnchor="middle" fill="#EBD5D2" fontSize="9" transform="rotate(-90 14 80)">{component.characteristics.curveYLabel}</text>
                </svg>
              </div>
            </div>
          </section>

          {/* 6. Practical Applications */}
          <section className="space-y-2">
            <h3 className="font-display text-lg font-bold text-[#241F1E]">6. Practical Applications</h3>
            <ul className="grid gap-2 text-sm text-[#493632] sm:grid-cols-2">
              {component.practicalApplications.map((app) => (
                <li key={app} className="rounded-xl border border-[#EBD5D2] bg-[#FCF9F7] px-3.5 py-2.5 text-xs">
                  • {app}
                </li>
              ))}
            </ul>
          </section>

          {/* 7. Testing */}
          <section className="space-y-3 rounded-2xl border border-[#EBD5D2] bg-[#FCF9F7] p-5">
            <div className="flex items-center gap-2">
              <Wrench className="h-4 w-4 text-[#5F4E4A]" aria-hidden="true" />
              <h3 className="font-display text-lg font-bold text-[#241F1E]">7. Multimeter Testing Procedure</h3>
            </div>
            <p className="text-xs font-medium text-[#5F4E4A]">Instrument: {component.testing.instrument}</p>
            <ol className="space-y-1.5 text-xs text-[#493632]">
              {component.testing.procedure.map((step, i) => (
                <li key={i}>{i + 1}. {step}</li>
              ))}
            </ol>
            <div className="grid gap-3 pt-2 text-xs sm:grid-cols-2">
              <div className="rounded-lg border border-[#B6D4C2] bg-[#ECF4EF] p-3 text-[#26533D]">
                <strong>Expected Reading:</strong> {component.testing.expectedReadings}
              </div>
              <div className="rounded-lg border border-[#DFB6B9] bg-[#FBECEE] p-3 text-[#7A2E33]">
                <strong>Common Mistake:</strong> {component.testing.commonMistakes[0]}
              </div>
            </div>
          </section>

          {/* 8. Practice */}
          <section className="rounded-2xl border border-[#EBD5D2] bg-[#FCF9F7] p-5">
            <h3 className="font-display text-lg font-bold text-[#241F1E]">8. Component Practice Check</h3>
            {component.practice.map((q) => (
              <div key={q.id} className="mt-3 space-y-2">
                <p className="text-sm font-semibold text-[#241F1E]">{q.question}</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {q.options.map((opt, idx) => {
                    const selected = quizSelection[q.id] === idx;
                    const right = q.correctIndex === idx;
                    let cls = 'border-[#EBD5D2] bg-white text-[#493632] hover:border-[#D6ADAD]';
                    if (quizChecked) {
                      if (right) cls = 'border-[#B6D4C2] bg-[#ECF4EF] text-[#26533D] font-semibold';
                      else if (selected) cls = 'border-[#DFB6B9] bg-[#FBECEE] text-[#7A2E33]';
                    } else if (selected) {
                      cls = 'border-[#5F4E4A] bg-[#F4EAE7] text-[#241F1E] font-semibold';
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={quizChecked}
                        onClick={() => setQuizSelection((prev) => ({ ...prev, [q.id]: idx }))}
                        className={`rounded-xl border px-3 py-2 text-left text-xs ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {quizChecked && (
                  <p className="flex items-start gap-1.5 text-xs text-[#493632]">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#26533D]" aria-hidden="true" />
                    <span>{q.explanation}</span>
                  </p>
                )}
              </div>
            ))}
            {!quizChecked && (
              <button
                type="button"
                onClick={handleSubmitPractice}
                className="aurora-btn-primary mt-3 rounded-xl px-4 py-2 text-xs font-semibold"
              >
                Check Answer
              </button>
            )}
          </section>
        </article>
      </div>
    </div>
  );
}

function ComponentSchematicSvg({ type }: { type: ComponentData['symbolType'] }) {
  return (
    <svg viewBox="0 0 180 70" className="h-16 w-40" aria-hidden="true">
      {type === 'resistor' && (
        <g stroke="#EBD5D2" strokeWidth="3" fill="none">
          <line x1="15" y1="35" x2="45" y2="35" />
          <polyline points="45,35 55,20 70,50 85,20 100,50 115,20 130,50 135,35" />
          <line x1="135" y1="35" x2="165" y2="35" />
        </g>
      )}
      {type === 'capacitor' && (
        <g stroke="#EBD5D2" strokeWidth="3" fill="none">
          <line x1="15" y1="35" x2="78" y2="35" />
          <line x1="78" y1="14" x2="78" y2="56" />
          <line x1="102" y1="14" x2="102" y2="56" />
          <line x1="102" y1="35" x2="165" y2="35" />
        </g>
      )}
      {type === 'inductor' && (
        <g stroke="#E0B68A" strokeWidth="3" fill="none">
          <line x1="15" y1="42" x2="40" y2="42" />
          <path d="M 40 42 A 12 16 0 0 1 64 42 A 12 16 0 0 1 88 42 A 12 16 0 0 1 112 42 A 12 16 0 0 1 136 42" />
          <line x1="136" y1="42" x2="165" y2="42" />
        </g>
      )}
      {(type === 'diode' || type === 'led') && (
        <g stroke="#EBD5D2" strokeWidth="3" fill="none">
          <line x1="20" y1="38" x2="70" y2="38" />
          <polygon points="70,22 70,54 106,38" fill="#D6ADAD" fillOpacity="0.28" />
          <line x1="106" y1="20" x2="106" y2="56" />
          <line x1="106" y1="38" x2="160" y2="38" />
          {type === 'led' && (
            <>
              <line x1="94" y1="16" x2="112" y2="4" stroke="#E0B68A" strokeWidth="2" />
              <line x1="108" y1="20" x2="126" y2="8" stroke="#E0B68A" strokeWidth="2" />
            </>
          )}
        </g>
      )}
      {(type === 'transistor' || type === 'mosfet') && (
        <g stroke="#EBD5D2" strokeWidth="2.8" fill="none">
          <circle cx="90" cy="35" r="26" stroke="#7A6660" strokeWidth="2" />
          <line x1="28" y1="35" x2="78" y2="35" />
          <line x1="78" y1="18" x2="78" y2="52" strokeWidth="4" />
          <line x1="78" y1="25" x2="115" y2="10" />
          <line x1="78" y1="45" x2="115" y2="60" />
        </g>
      )}
      {type === 'switch' && (
        <g stroke="#EBD5D2" strokeWidth="3" fill="none">
          <line x1="20" y1="44" x2="64" y2="44" />
          <circle cx="66" cy="44" r="4" fill="#D6ADAD" />
          <line x1="68" y1="42" x2="112" y2="20" />
          <circle cx="116" cy="44" r="4" fill="#D6ADAD" />
          <line x1="120" y1="44" x2="160" y2="44" />
        </g>
      )}
      {type === 'transformer' && (
        <g stroke="#EBD5D2" strokeWidth="2.8" fill="none">
          <path d="M 55 15 A 10 10 0 0 1 55 35 A 10 10 0 0 1 55 55" />
          <line x1="84" y1="14" x2="84" y2="56" stroke="#A89690" />
          <line x1="94" y1="14" x2="94" y2="56" stroke="#A89690" />
          <path d="M 125 15 A 10 10 0 0 0 125 35 A 10 10 0 0 0 125 55" />
        </g>
      )}
      {type === 'ic' && (
        <g stroke="#EBD5D2" strokeWidth="2.5" fill="none">
          <rect x="52" y="14" width="76" height="42" rx="4" fill="#3B312E" />
          <text x="90" y="39" textAnchor="middle" fill="#FAF7F5" fontSize="12" fontWeight="700" stroke="none">NE555</text>
        </g>
      )}
    </svg>
  );
}
