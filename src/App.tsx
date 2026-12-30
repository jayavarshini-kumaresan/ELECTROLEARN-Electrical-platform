import React, { Component, useCallback, useEffect, useState } from 'react';
import { AuroraCursor } from './components/AuroraCursor';
import { AuthModal } from './components/AuthModal';
import { Header } from './components/Header';
import { SearchOverlay } from './components/SearchOverlay';
import { StudentProvider } from './context/StudentContext';
import type { SearchResultItem } from './lib/searchEngine';
import { ComponentsPage } from './pages/ComponentsPage';
import { ExplorePage } from './pages/ExplorePage';
import { HomePage } from './pages/HomePage';
import { LawsPage } from './pages/LawsPage';
import { LearnPage } from './pages/LearnPage';
import { MyLearningPage } from './pages/MyLearningPage';
import { PracticePage } from './pages/PracticePage';
import { VirtualLabPage } from './pages/VirtualLabPage';
import type { NavRoute } from './types/electolearn';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'An unexpected application error occurred.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#FAF7F5] px-6 text-[#241F1E]">
          <div className="max-w-md rounded-2xl border border-[#D6ADAD] bg-white p-6 text-center shadow-[0_12px_32px_rgba(73,54,50,0.08)]">
            <h1 className="font-display text-xl font-bold text-[#241F1E]">Something went wrong</h1>
            <p className="mt-2 text-sm text-[#5F4E4A]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="aurora-btn-primary mt-4 rounded-xl px-4 py-2 text-xs font-semibold"
            >
              Reload ElectoLearn
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function ElectoLearnShell() {
  const [activeRoute, setActiveRoute] = useState<NavRoute>('home');
  const [routeTargetId, setRouteTargetId] = useState<string | undefined>(undefined);
  const [searchOpen, setSearchOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);

  const navigate = useCallback((route: NavRoute, targetId?: string) => {
    setActiveRoute(route);
    setRouteTargetId(targetId);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleSelectSearchResult = useCallback(
    (item: SearchResultItem) => {
      setSearchOpen(false);
      navigate(item.route, item.targetId);
    },
    [navigate],
  );

  // Global Cmd/Ctrl + K shortcut for search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#FAF7F5] text-[#241F1E] antialiased selection:bg-[#EBD5D2] selection:text-[#241F1E]">
      {/* Warm White Minimalist Canvas with Subtle Pale Rose & Soft Blush Washes */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="studio-blue-base absolute inset-0" />
        <div className="studio-eng-grid absolute inset-0" />
        <div className="studio-glow-turquoise absolute -inset-x-[10%] -top-[10%] h-[78vh]" />
        <div className="studio-glow-blue absolute -inset-x-[10%] top-[8%] h-[88vh]" />
        <div className="studio-glow-cyan absolute -inset-x-[10%] -top-[8%] h-[58vh]" />
      </div>

      <div className="relative z-10">
        <AuroraCursor />
        <Header
          activeRoute={activeRoute}
          onNavigate={(route) => navigate(route)}
          onOpenSearch={() => setSearchOpen(true)}
          onOpenAuth={() => setAuthOpen(true)}
        />

        <main id="main-content">
        {activeRoute === 'home' && (
          <HomePage onNavigate={navigate} onSelectSearchResult={handleSelectSearchResult} />
        )}
        {activeRoute === 'learn' && <LearnPage initialTarget={routeTargetId} onNavigate={navigate} />}
        {activeRoute === 'explore' && (
          <ExplorePage
            initialCategoryId={routeTargetId}
            onNavigate={navigate}
            onSelectSearchResult={handleSelectSearchResult}
          />
        )}
        {activeRoute === 'components' && <ComponentsPage initialComponentId={routeTargetId} />}
        {activeRoute === 'laws' && <LawsPage initialLawId={routeTargetId} />}
        {activeRoute === 'practice' && <PracticePage initialMode={routeTargetId} onNavigate={navigate} />}
        {activeRoute === 'virtual-lab' && <VirtualLabPage initialTarget={routeTargetId} />}
        {activeRoute === 'my-learning' && (
          <MyLearningPage onNavigate={navigate} onOpenAuth={() => setAuthOpen(true)} />
        )}
      </main>

      <SearchOverlay
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectResult={handleSelectSearchResult}
      />
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <StudentProvider>
        <ElectoLearnShell />
      </StudentProvider>
    </AppErrorBoundary>
  );
}
