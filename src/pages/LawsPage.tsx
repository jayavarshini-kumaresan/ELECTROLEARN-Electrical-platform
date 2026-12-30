import { Bookmark, CheckCircle2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { InteractiveTheoremDemo } from '../components/InteractiveTheoremDemo';
import { useStudent } from '../context/StudentContext';
import { LAWS_AND_THEOREMS } from '../data/lawsData';
import type { LawCategory, LawTheoremData } from '../types/electolearn';

interface LawsPageProps {
  initialLawId?: string;
}

const LAW_CATEGORIES: LawCategory[] = [
  'Electrical Laws',
  'Magnetic Laws',
  'Semiconductor Laws',
  'Network Theorems',
  'Network Principles',
];

export function LawsPage({ initialLawId }: LawsPageProps) {
  const { toggleBookmark, isBookmarked, markTopicViewed, recordQuizAttempt } = useStudent();
  const [selectedCategory, setSelectedCategory] = useState<'All' | LawCategory>('All');
  const [selectedLawId, setSelectedLawId] = useState<string>(() => {
    if (initialLawId && LAWS_AND_THEOREMS.some((l) => l.id === initialLawId)) return initialLawId;
    return 'thevenin-theorem';
  });
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (initialLawId && LAWS_AND_THEOREMS.some((l) => l.id === initialLawId)) {
      setSelectedLawId(initialLawId);
      setSelectedCategory('All');
    }
  }, [initialLawId]);

  const filteredLaws = useMemo(() => {
    if (selectedCategory === 'All') return LAWS_AND_THEOREMS;
    return LAWS_AND_THEOREMS.filter((l) => l.category === selectedCategory);
  }, [selectedCategory]);

  const law: LawTheoremData = useMemo(
    () => LAWS_AND_THEOREMS.find((l) => l.id === selectedLawId) ?? LAWS_AND_THEOREMS[0],
    [selectedLawId],
  );

  useEffect(() => {
    markTopicViewed(law.id);
    setAnswers({});
    setChecked(false);
  }, [law.id, markTopicViewed]);

  const handleCheckLawQuiz = () => {
    setChecked(true);
    let score = 0;
    law.practice.forEach((q) => {
      if (answers[q.id] === q.correctIndex) score += 1;
    });
    const total = law.practice.length;
    recordQuizAttempt({
      mode: 'Laws & Theorems',
      topicId: law.id,
      topicTitle: law.name,
      score,
      totalQuestions: total,
      accuracy: total > 0 ? Math.round((score / total) * 100) : 100,
      durationSeconds: 35,
      weakTopics: score < total ? [law.name] : [],
    });
  };

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 px-4 py-8 lg:px-6">
      <div className="border-b border-[#EBD5D2] pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#5F4E4A]">Dedicated Reference Library</p>
        <h1 className="mt-1 font-display text-3xl font-bold text-[#241F1E]">Laws and Theorems</h1>
        <p className="mt-1 text-sm text-[#5F4E4A]">
          Independent engineering reference for fundamental electrical, magnetic, semiconductor laws, and network analysis theorems.
        </p>
      </div>

      {/* 5 Category Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-xl border border-[#EBD5D2] bg-white/92 p-1.5 shadow-[0_4px_14px_rgba(73,54,50,0.04)]">
        <button
          type="button"
          onClick={() => setSelectedCategory('All')}
          className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${selectedCategory === 'All' ? 'aurora-btn-primary font-semibold' : 'text-[#493632] hover:bg-[#EBD5D2]/45 hover:text-[#241F1E]'}`}
        >
          All Categories ({LAWS_AND_THEOREMS.length})
        </button>
        {LAW_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              selectedCategory === cat ? 'aurora-btn-primary font-semibold' : 'text-[#493632] hover:bg-[#EBD5D2]/45 hover:text-[#241F1E]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <aside className="space-y-2.5 lg:col-span-4">
          {filteredLaws.map((item) => {
            const active = item.id === law.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedLawId(item.id)}
                className={`w-full rounded-2xl border p-4 text-left transition-colors ${
                  active ? 'border-[#5F4E4A]/55 bg-[#EBD5D2]/65 shadow-[0_4px_14px_rgba(73,54,50,0.06)]' : 'border-[#EBD5D2] bg-white/92 hover:border-[#D6ADAD] hover:bg-[#FCF9F7]'
                }`}
              >
                <div className="text-xs font-medium text-[#5F4E4A]">{item.category}</div>
                <div className="mt-0.5 font-display text-base font-bold text-[#241F1E]">{item.name}</div>
                <p className="mt-1 line-clamp-2 text-xs text-[#493632]">{item.shortIdea}</p>
              </button>
            );
          })}
        </aside>

        {/* 11-Section Law / Theorem Template */}
        <article className="space-y-6 rounded-2xl border border-[#D6ADAD]/65 bg-white/92 p-6 text-[#241F1E] shadow-[0_6px_22px_rgba(73,54,50,0.05)] sm:p-8 lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EBD5D2] pb-5">
            <div>
              <div className="text-xs font-medium text-[#5F4E4A]">{law.category}</div>
              <h2 className="mt-1 font-display text-2xl font-bold text-[#241F1E] sm:text-3xl">{law.name}</h2>
            </div>
            <button
              type="button"
              onClick={() =>
                toggleBookmark({
                  itemId: law.id,
                  itemType: 'law',
                  title: law.name,
                  category: law.category,
                })
              }
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                isBookmarked(law.id)
                  ? 'border-[#B6D4C2] bg-[#ECF4EF] text-[#26533D]'
                  : 'border-[#D6ADAD] bg-[#FAF7F5] text-[#241F1E] hover:border-[#5F4E4A]/55 hover:bg-[#EBD5D2]/45'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
              {isBookmarked(law.id) ? 'Saved' : 'Save Law'}
            </button>
          </div>

          {/* 1. Statement & 2. Simple Explanation */}
          <section className="space-y-3">
            <h3 className="font-display text-lg font-bold text-[#241F1E]">1. Formal Statement</h3>
            <div className="rounded-xl border border-[#D6ADAD] bg-[#F4EAE7] p-4 text-sm font-medium text-[#241F1E]">
              {law.statement}
            </div>
            <h3 className="font-display text-lg font-bold text-[#241F1E]">2. Simple Beginner Explanation</h3>
            <p className="text-sm leading-relaxed text-[#493632]">{law.simpleExplanation}</p>
          </section>

          {/* Interactive Theorem Demonstration (when available) */}
          {law.interactiveDemoType !== 'none' && (
            <section className="space-y-2">
              <h3 className="font-display text-lg font-bold text-[#241F1E]">Interactive Circuit Demonstration</h3>
              <InteractiveTheoremDemo law={law} />
            </section>
          )}

          {/* 3 & 4. Mathematical Formula & Symbol Meanings */}
          <section className="space-y-3">
            <h3 className="font-display text-lg font-bold text-[#241F1E]">3. Mathematical Formula &amp; Symbol Meanings</h3>
            <div data-cursor-theme="dark" className="rounded-xl border border-[#493632] bg-[#241F1E] p-4 font-mono text-base font-semibold text-[#FAF7F5]">
              {law.formula}
            </div>
            <div className="overflow-x-auto rounded-xl border border-[#EBD5D2] bg-white">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F4EAE7] text-[#241F1E]">
                  <tr>
                    <th className="px-4 py-2.5 font-mono">Symbol</th>
                    <th className="px-4 py-2.5">Meaning</th>
                    <th className="px-4 py-2.5">Unit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EBD5D2]">
                  {law.symbolMeanings.map((s) => (
                    <tr key={s.symbol}>
                      <td className="px-4 py-2 font-mono font-semibold text-[#241F1E]">{s.symbol}</td>
                      <td className="px-4 py-2 text-[#493632]">{s.meaning}</td>
                      <td className="px-4 py-2 font-mono text-[#5F4E4A]">{s.unit}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 5, 6, 7. Circuit Diagram, Conditions, Derivation */}
          <section className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-[#EBD5D2] bg-[#FAF7F5] p-4">
              <h3 className="font-display text-sm font-bold text-[#241F1E]">4. Conditions for Application</h3>
              <ul className="mt-2 space-y-1.5 text-xs text-[#493632]">
                {law.conditions.map((c, i) => <li key={i}>• {c}</li>)}
              </ul>
            </div>
            <div className="rounded-xl border border-[#EBD5D2] bg-[#FAF7F5] p-4">
              <h3 className="font-display text-sm font-bold text-[#241F1E]">5. Step-by-Step Derivation</h3>
              <ol className="mt-2 space-y-1.5 text-xs text-[#493632]">
                {law.derivationSteps.map((d, i) => <li key={i}>{i + 1}. {d}</li>)}
              </ol>
            </div>
          </section>

          {/* 8. Solved Numerical Example */}
          <section className="rounded-2xl border border-[#EBD5D2] bg-[#FAF7F5] p-5">
            <h3 className="font-display text-lg font-bold text-[#241F1E]">6. Solved Numerical Example</h3>
            <p className="mt-2 text-sm font-semibold text-[#241F1E]">{law.solvedExample.problem}</p>
            <div className="mt-2 font-mono text-xs text-[#5F4E4A]">
              Given: {law.solvedExample.given.join(' · ')}
            </div>
            <ol className="mt-3 space-y-1.5 text-xs text-[#493632]">
              {law.solvedExample.steps.map((s, i) => <li key={i}>{i + 1}. {s}</li>)}
            </ol>
            <div className="mt-3 rounded-lg border border-[#B6D4C2] bg-[#ECF4EF] px-3 py-2 font-mono text-xs font-bold text-[#26533D]">
              Result: {law.solvedExample.answer}
            </div>
          </section>

          {/* 9 & 10. Real-world Application & Common Mistakes */}
          <section className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-[#EBD5D2] bg-[#FAF7F5] p-4">
              <h3 className="font-display text-sm font-bold text-[#241F1E]">7. Real-World Application</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#493632]">{law.realWorldApplication}</p>
            </div>
            <div className="rounded-xl border border-[#EBD5D2] bg-[#FAF7F5] p-4">
              <h3 className="font-display text-sm font-bold text-[#241F1E]">8. Common Beginner Mistakes</h3>
              <ul className="mt-1.5 space-y-1 text-xs text-[#493632]">
                {law.commonMistakes.map((m, i) => <li key={i}>• {m}</li>)}
              </ul>
            </div>
          </section>

          {/* 11. Practice Questions */}
          <section className="rounded-2xl border border-[#EBD5D2] bg-[#FAF7F5] p-5">
            <h3 className="font-display text-lg font-bold text-[#241F1E]">9. Practice Check</h3>
            {law.practice.map((q) => (
              <div key={q.id} className="mt-3 space-y-2">
                <p className="text-sm font-semibold text-[#241F1E]">{q.question}</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {q.options.map((opt, idx) => {
                    const selected = answers[q.id] === idx;
                    const right = q.correctIndex === idx;
                    let cls = 'border-[#EBD5D2] bg-white text-[#241F1E] hover:border-[#D6ADAD]';
                    if (checked) {
                      if (right) cls = 'border-[#B6D4C2] bg-[#ECF4EF] text-[#26533D] font-semibold';
                      else if (selected) cls = 'border-[#DFB6B9] bg-[#FBECEE] text-[#7A2E33]';
                    } else if (selected) {
                      cls = 'border-[#5F4E4A] bg-[#EBD5D2]/70 text-[#241F1E] font-semibold';
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={checked}
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: idx }))}
                        className={`rounded-xl border px-3 py-2 text-left text-xs transition-colors ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {checked && (
                  <p className="flex items-start gap-1.5 text-xs text-[#493632]">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#26533D]" aria-hidden="true" />
                    <span>{q.explanation}</span>
                  </p>
                )}
              </div>
            ))}
            {!checked && (
              <button
                type="button"
                onClick={handleCheckLawQuiz}
                className="aurora-btn-primary mt-3 rounded-xl px-4 py-2 text-xs font-semibold"
              >
                Submit Answer
              </button>
            )}
          </section>
        </article>
      </div>
    </div>
  );
}
