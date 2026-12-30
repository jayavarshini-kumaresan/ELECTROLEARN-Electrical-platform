import { Cloud, LogOut, ShieldCheck, X } from 'lucide-react';
import { useStudent } from '../context/StudentContext';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

export function AuthModal({ open, onClose }: AuthModalProps) {
  const { user, progress, authError, isSyncing, loginWithGoogle, logout, clearAuthError } = useStudent();

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Student Account"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#241F1E]/55 px-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[#D6ADAD]/70 bg-[#FAF7F5] p-6 shadow-[0_24px_64px_rgba(36,31,30,0.22)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#241F1E]">
              {user ? 'Student Account' : 'Sign In to ElectoLearn'}
            </h2>
            <p className="mt-1 text-sm text-[#5F4E4A]">
              {user
                ? 'Your progress, notes, circuits, and streaks sync automatically to the cloud.'
                : 'Explore lessons freely as a guest, or sign in with Google to sync progress across devices.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account modal"
            className="rounded-lg p-1.5 text-[#5F4E4A] hover:bg-[#EBD5D2]/70 hover:text-[#241F1E] transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {authError && (
          <div className="mt-4 rounded-xl border border-[#DFB6B9] bg-[#FBECEE] p-3 text-xs text-[#7A2E33]">
            <p>{authError}</p>
            <button
              type="button"
              onClick={clearAuthError}
              className="mt-1 font-medium underline hover:text-[#241F1E]"
            >
              Dismiss
            </button>
          </div>
        )}

        {user ? (
          <div className="mt-6 space-y-4">
            <div className="flex items-center gap-3.5 rounded-xl border border-[#EBD5D2] bg-white p-4 shadow-[0_2px_10px_rgba(73,54,50,0.04)]">
              {progress.photoURL ? (
                <img
                  src={progress.photoURL}
                  alt={progress.displayName}
                  referrerPolicy="no-referrer"
                  className="h-12 w-12 rounded-full border border-[#D6ADAD]/70 object-cover"
                />
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#5F4E4A] to-[#493632] font-display text-lg font-bold text-[#FAF7F5]">
                  {progress.displayName.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate font-semibold text-[#241F1E]">{progress.displayName}</p>
                <p className="truncate text-xs text-[#5F4E4A]">{progress.email}</p>
                <p className="mt-0.5 text-xs font-medium text-[#493632]">
                  {isSyncing ? 'Syncing cloud profile...' : 'Cloud sync active'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-[#EBD5D2] bg-white p-3">
                <div className="font-mono text-lg font-semibold text-[#241F1E] tabular-nums">
                  {progress.completedLessonIds.length}
                </div>
                <div className="text-xs text-[#5F4E4A]">Lessons</div>
              </div>
              <div className="rounded-xl border border-[#EBD5D2] bg-white p-3">
                <div className="font-mono text-lg font-semibold text-[#241F1E] tabular-nums">
                  {progress.currentStreak}d
                </div>
                <div className="text-xs text-[#5F4E4A]">Streak</div>
              </div>
              <div className="rounded-xl border border-[#EBD5D2] bg-white p-3">
                <div className="font-mono text-lg font-semibold text-[#241F1E] tabular-nums">
                  {progress.savedCircuits.length}
                </div>
                <div className="text-xs text-[#5F4E4A]">Circuits</div>
              </div>
            </div>

            <button
              type="button"
              onClick={async () => {
                await logout();
                onClose();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#D6ADAD] bg-white px-4 py-2.5 text-sm font-medium text-[#241F1E] hover:bg-[#EBD5D2]/50 transition-colors"
            >
              <LogOut className="h-4 w-4 text-[#5F4E4A]" aria-hidden="true" />
              Sign Out
            </button>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            <div className="space-y-2.5 rounded-xl border border-[#EBD5D2] bg-white p-4 text-xs text-[#493632]">
              <div className="flex items-center gap-2">
                <Cloud className="h-4 w-4 text-[#5F4E4A] shrink-0" aria-hidden="true" />
                <span>Sync completed lessons, quiz accuracy, bookmarks &amp; notes across devices.</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#5F4E4A] shrink-0" aria-hidden="true" />
                <span>Save custom Virtual Lab breadboard circuits securely to your account.</span>
              </div>
            </div>

            <button
              type="button"
              onClick={loginWithGoogle}
              className="aurora-btn-primary flex w-full items-center justify-center gap-2.5 rounded-xl px-4 py-3 text-sm font-semibold"
            >
              Continue with Google
            </button>

            <p className="text-center text-xs text-[#5F4E4A]">
              Without signing in, your progress stays saved locally in this browser.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
