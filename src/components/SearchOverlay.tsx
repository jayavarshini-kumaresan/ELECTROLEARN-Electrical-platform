import { ArrowRight, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { searchElectoLearn, type SearchResultItem } from '../lib/searchEngine';

const SUGGESTED_QUERIES = [
  'What is a capacitor?',
  'How does a transistor work?',
  "What is Ohm's Law?",
  'Difference between AC and DC',
  "What is Thevenin's theorem?",
];

interface SearchOverlayProps {
  open: boolean;
  onClose: () => void;
  onSelectResult: (item: SearchResultItem) => void;
}

export function SearchOverlay({ open, onClose, onSelectResult }: SearchOverlayProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const results = useMemo(() => searchElectoLearn(query), [query]);

  const groupedResults = useMemo(() => {
    const map = new Map<string, SearchResultItem[]>();
    for (const r of results) {
      const list = map.get(r.group) ?? [];
      list.push(r);
      map.set(r.group, list);
    }
    return Array.from(map.entries());
  }, [results]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global ElectoLearn Search"
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#241F1E]/55 px-4 pt-16 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl overflow-hidden rounded-2xl border border-[#D6ADAD]/75 bg-[#FAF7F5] shadow-[0_24px_64px_rgba(36,31,30,0.22)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative flex items-center border-b border-[#EBD5D2] bg-white px-4 py-3.5">
          <Search className="mr-3 h-5 w-5 text-[#5F4E4A] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask anything: What is a capacitor? How does a transistor work? Thevenin..."
            className="w-full bg-transparent text-base text-[#241F1E] placeholder:text-[#5F4E4A]/65 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="ml-2 rounded-lg p-1.5 text-[#5F4E4A] hover:bg-[#EBD5D2]/70 hover:text-[#241F1E] transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-4">
          {!query.trim() ? (
            <div>
              <p className="mb-3 text-xs font-medium text-[#5F4E4A]">Popular Student Searches</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {SUGGESTED_QUERIES.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setQuery(q)}
                    className="flex items-center justify-between rounded-xl border border-[#EBD5D2] bg-white px-3.5 py-2.5 text-left text-sm text-[#241F1E] hover:border-[#5F4E4A]/50 hover:bg-[#EBD5D2]/35 transition-colors"
                  >
                    <span>{q}</span>
                    <ArrowRight className="h-4 w-4 text-[#5F4E4A] shrink-0" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          ) : groupedResults.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-[#241F1E]">No matching electrical concepts found for &ldquo;{query}&rdquo;.</p>
              <p className="mt-1 text-xs text-[#5F4E4A]">Try searching &ldquo;capacitor&rdquo;, &ldquo;transistor&rdquo;, &ldquo;Ohm&apos;s Law&rdquo;, or &ldquo;AC&rdquo;.</p>
            </div>
          ) : (
            <div className="space-y-5">
              {groupedResults.map(([groupName, items]) => (
                <div key={groupName}>
                  <h3 className="mb-2 text-xs font-semibold tracking-wide text-[#5F4E4A]">{groupName}</h3>
                  <div className="divide-y divide-[#EBD5D2] overflow-hidden rounded-xl border border-[#EBD5D2] bg-white">
                    {items.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSelectResult(item);
                          onClose();
                        }}
                        className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left hover:bg-[#EBD5D2]/40 transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-[#241F1E]">{item.title}</div>
                          <div className="truncate text-xs text-[#5F4E4A]">{item.subtitle}</div>
                        </div>
                        <ArrowRight className="h-4 w-4 text-[#5F4E4A] shrink-0" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
