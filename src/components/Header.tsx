import { Menu, Search, User as UserIcon, X, Zap } from 'lucide-react';
import { useState } from 'react';
import { useStudent } from '../context/StudentContext';
import type { NavRoute } from '../types/electolearn';

export const NAV_ITEMS: { id: NavRoute; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'learn', label: 'Learn' },
  { id: 'explore', label: 'Explore' },
  { id: 'components', label: 'Components' },
  { id: 'laws', label: 'Laws and Theorems' },
  { id: 'practice', label: 'Practice' },
  { id: 'virtual-lab', label: 'Virtual Lab' },
  { id: 'my-learning', label: 'My Learning' },
];

interface HeaderProps {
  activeRoute: NavRoute;
  onNavigate: (route: NavRoute) => void;
  onOpenSearch: () => void;
  onOpenAuth: () => void;
}

export function Header({ activeRoute, onNavigate, onOpenSearch, onOpenAuth }: HeaderProps) {
  const { user, progress } = useStudent();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (route: NavRoute) => {
    onNavigate(route);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#EBD5D2] bg-[#FAF7F5]/92 backdrop-blur-md shadow-[0_4px_20px_rgba(73,54,50,0.05)]">
      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-4 py-3 lg:px-6">
        {/* Zone 1: Single-line ElectoLearn logo & wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 rounded-lg focus-visible:outline-2 focus-visible:outline-[#5F4E4A]"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#5F4E4A] to-[#493632] text-[#FAF7F5] shadow-[0_3px_10px_rgba(73,54,50,0.2)]">
            <Zap className="h-4 w-4 stroke-[2.2]" aria-hidden="true" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-[#241F1E]">ElectoLearn</span>
        </button>

        {/* Zone 2: Exact 8 navigation items in required order */}
        <nav aria-label="Main navigation" className="hidden xl:flex items-center gap-5">
          {NAV_ITEMS.map((item) => {
            const active = activeRoute === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#5F4E4A] ${
                  active ? 'text-[#241F1E] font-semibold' : 'text-[#5F4E4A] hover:text-[#241F1E]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-gradient-to-r from-[#D6ADAD] via-[#5F4E4A] to-[#493632]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Search trigger & Student account action */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Open global concept search"
            className="flex items-center gap-2 rounded-lg border border-[#D6ADAD]/80 bg-white/85 px-3 py-2 text-xs font-medium text-[#493632] hover:bg-[#EBD5D2]/55 hover:border-[#5F4E4A]/45 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#5F4E4A]"
          >
            <Search className="h-3.5 w-3.5 text-[#5F4E4A]" aria-hidden="true" />
            <span className="hidden sm:inline">Search</span>
          </button>

          <button
            type="button"
            onClick={onOpenAuth}
            className="aurora-btn-primary flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#493632]"
          >
            <UserIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="max-w-[120px] truncate">
              {user ? progress.displayName.split(' ')[0] : 'Sign In'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#D6ADAD]/70 text-[#493632] hover:bg-[#EBD5D2]/50 xl:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Tablet / Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-[#EBD5D2] bg-[#FAF7F5]/96 px-4 py-3 backdrop-blur-md xl:hidden"
        >
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {NAV_ITEMS.map((item) => {
              const active = activeRoute === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`min-h-[44px] rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[#EBD5D2]/75 text-[#241F1E] border border-[#D6ADAD] font-semibold'
                      : 'text-[#5F4E4A] hover:bg-[#EBD5D2]/40 hover:text-[#241F1E] border border-transparent'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
