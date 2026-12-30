import {
  Award,
  Bookmark,
  BookOpen,
  Calendar,
  CheckCircle2,
  Cloud,
  Cpu,
  Edit3,
  Flame,
  FlaskConical,
  LogIn,
  LogOut,
  Plus,
  StickyNote,
  Target,
  Trash2,
  Trophy,
  Wrench,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useStudent } from '../context/StudentContext';
import { COMPONENTS_DATA } from '../data/componentsData';
import { EXPLORE_CATEGORIES } from '../data/knowledgeCategories';
import { LAWS_AND_THEOREMS } from '../data/lawsData';
import { LEARNING_PATHS, LESSONS } from '../data/lessons';
import { ACHIEVEMENT_BADGES } from '../data/practiceData';
import { PROJECTS_DATA } from '../data/projectsData';
import { VIRTUAL_LAB_EXPERIMENTS } from '../data/virtualLabPresets';
import { computeStreaksFromActivity, extractWeakTopics } from '../lib/theveninMath';
import type { DifficultyLevel, NavRoute, StudentBookmark } from '../types/electolearn';

interface MyLearningPageProps {
  onNavigate: (route: NavRoute, targetId?: string) => void;
  onOpenAuth: () => void;
}

type DashboardTab = 'overview' | 'saved-notes' | 'quizzes-lab';

function buildLast84Days(): string[] {
  const days: string[] = [];
  const today = new Date();
  for (let i = 83; i >= 0; i--) {
    const dt = new Date(today);
    dt.setUTCDate(today.getUTCDate() - i);
    days.push(dt.toISOString().slice(0, 10));
  }
  return days;
}

function resolveTopicMeta(topicId: string): { title: string; route: NavRoute; targetId: string; kind: string } | null {
  const lesson = LESSONS.find((l) => l.id === topicId);
  if (lesson) return { title: lesson.title, route: 'learn', targetId: lesson.id, kind: 'Lesson' };
  const comp = COMPONENTS_DATA.find((c) => c.id === topicId);
  if (comp) return { title: comp.name, route: 'components', targetId: comp.id, kind: 'Component' };
  const law = LAWS_AND_THEOREMS.find((l) => l.id === topicId);
  if (law) return { title: law.name, route: 'laws', targetId: law.id, kind: 'Law & Theorem' };
  const cat = EXPLORE_CATEGORIES.find((c) => c.id === topicId);
  if (cat) return { title: cat.title, route: 'explore', targetId: cat.id, kind: 'Domain' };
  return null;
}

function bookmarkRoute(b: StudentBookmark): { route: NavRoute; targetId: string } {
  switch (b.itemType) {
    case 'lesson':
      return { route: 'learn', targetId: b.itemId };
    case 'project':
      return { route: 'learn', targetId: `project:${b.itemId}` };
    case 'component':
      return { route: 'components', targetId: b.itemId };
    case 'law':
      return { route: 'laws', targetId: b.itemId };
    case 'topic':
      return { route: 'explore', targetId: b.itemId };
  }
}

export function MyLearningPage({ onNavigate, onOpenAuth }: MyLearningPageProps) {
  const {
    user,
    progress,
    isSyncing,
    loginWithGoogle,
    logout,
    updatePreferences,
    toggleBookmark,
    saveNote,
    deleteNote,
    deleteBreadboardCircuit,
    toggleProjectStatus,
  } = useStudent();

  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(progress.displayName);

  // Notes editor state
  const [noteTopicId, setNoteTopicId] = useState(LESSONS[0].id);
  const [noteContent, setNoteContent] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | undefined>(undefined);

  const todayKey = new Date().toISOString().slice(0, 10);
  const streakStats = useMemo(
    () => computeStreaksFromActivity(progress.activityDays, todayKey),
    [progress.activityDays, todayKey],
  );

  const calendarDays = useMemo(() => buildLast84Days(), []);
  const weakTopics = useMemo(() => extractWeakTopics(progress.quizAttempts), [progress.quizAttempts]);

  const avgQuizScore = useMemo(() => {
    if (progress.quizAttempts.length === 0) return 0;
    const sum = progress.quizAttempts.reduce((acc, a) => acc + a.accuracy, 0);
    return Math.round(sum / progress.quizAttempts.length);
  }, [progress.quizAttempts]);

  const recommendedLessons = useMemo(() => {
    const uncompleted = LESSONS.filter((l) => !progress.completedLessonIds.includes(l.id));
    const levelMatch = uncompleted.filter((l) => l.difficulty === progress.level);
    return (levelMatch.length > 0 ? levelMatch : uncompleted).slice(0, 4);
  }, [progress.completedLessonIds, progress.level]);

  const motivationalMessage = useMemo(() => {
    if (streakStats.currentStreak >= 7) return 'Full continuity: 7+ consecutive study days!';
    if (streakStats.currentStreak >= 3) return 'Steady current: keep your daily momentum alive.';
    if (streakStats.currentStreak >= 1) return 'Circuit energized today! Come back tomorrow to extend your streak.';
    return 'Complete a quick lesson, quiz, or breadboard experiment today to start your streak.';
  }, [streakStats.currentStreak]);

  const handleSaveName = () => {
    if (nameDraft.trim()) {
      updatePreferences({ displayName: nameDraft.trim() });
    }
    setEditingName(false);
  };

  const handleSaveNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteContent.trim()) return;
    const lesson = LESSONS.find((l) => l.id === noteTopicId);
    saveNote(noteTopicId, lesson?.title ?? 'General Study Note', noteContent, editingNoteId);
    setNoteContent('');
    setEditingNoteId(undefined);
  };

  return (
    <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-8 lg:px-6">
      {/* Student Profile Banner */}
      <section className="rounded-2xl border border-[#D6ADAD]/45 bg-white/95 p-6 shadow-sm backdrop-blur-md">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="flex min-w-0 flex-1 items-start gap-4">
            {progress.photoURL ? (
              <img
                src={progress.photoURL}
                alt={progress.displayName}
                referrerPolicy="no-referrer"
                className="h-14 w-14 shrink-0 rounded-2xl border border-[#D6ADAD] object-cover sm:h-16 sm:w-16"
              />
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#5F4E4A] to-[#493632] font-display text-2xl font-bold text-[#FAF7F5] sm:h-16 sm:w-16">
                {progress.displayName.slice(0, 1).toUpperCase()}
              </div>
            )}

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                {editingName ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      aria-label="Student display name"
                      value={nameDraft}
                      onChange={(e) => setNameDraft(e.target.value)}
                      className="rounded-lg border border-[#5F4E4A] bg-white px-2.5 py-1 text-sm text-[#241F1E] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleSaveName}
                      className="aurora-btn-primary rounded-lg px-3 py-1 text-xs font-semibold"
                    >
                      Save
                    </button>
                  </div>
                ) : (
                  <>
                    <h1 className="font-display text-2xl font-bold text-[#241F1E]">{progress.displayName}</h1>
                    <button
                      type="button"
                      onClick={() => {
                        setNameDraft(progress.displayName);
                        setEditingName(true);
                      }}
                      aria-label="Edit display name"
                      className="rounded-lg p-1 text-[#7A6660] hover:bg-[#F4EAE7] hover:text-[#241F1E]"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                  </>
                )}
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5F4E4A]">
                <span>{user ? `Signed in (${progress.email ?? 'Google Account'})` : 'Local Guest Workspace'}</span>
                <span aria-hidden="true">·</span>
                <span>Joined {new Date(progress.joinedAt).toLocaleDateString()}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-medium text-[#493632]">
                  <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
                  {user ? (isSyncing ? 'Syncing...' : 'Cloud Synced') : 'Browser Storage'}
                </span>
              </div>

              {/* Level & Daily Goal Selectors */}
              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs">
                <label className="flex items-center gap-2 text-[#493632]">
                  <span>Level:</span>
                  <select
                    aria-label="Target study level"
                    value={progress.level}
                    onChange={(e) => updatePreferences({ level: e.target.value as DifficultyLevel })}
                    className="rounded-lg border border-[#D6ADAD]/70 bg-white px-2.5 py-1 text-xs text-[#241F1E] focus:border-[#5F4E4A] focus:outline-none"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </label>

                <label className="flex items-center gap-2 text-[#493632]">
                  <Target className="h-3.5 w-3.5 text-[#5F4E4A]" aria-hidden="true" />
                  <span>Daily Goal:</span>
                  <select
                    aria-label="Daily learning goal minutes"
                    value={progress.dailyGoalMinutes}
                    onChange={(e) => updatePreferences({ dailyGoalMinutes: Number(e.target.value) })}
                    className="rounded-lg border border-[#D6ADAD]/70 bg-white px-2.5 py-1 text-xs text-[#241F1E] focus:border-[#5F4E4A] focus:outline-none"
                  >
                    <option value={15}>15 min / day</option>
                    <option value={30}>30 min / day</option>
                    <option value={45}>45 min / day</option>
                    <option value={60}>60 min / day</option>
                  </select>
                </label>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {user ? (
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-2 rounded-xl border border-[#D6ADAD]/70 bg-[#FAF7F5] px-4 py-2.5 text-xs font-semibold text-[#493632] hover:border-[#7A2E33] hover:text-[#7A2E33]"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign Out
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void loginWithGoogle()}
                className="aurora-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                Sign In with Google to Sync
              </button>
            )}
            <button
              type="button"
              onClick={onOpenAuth}
              className="rounded-xl border border-[#D6ADAD]/70 bg-[#FAF7F5] px-3.5 py-2.5 text-xs font-medium text-[#493632] hover:border-[#5F4E4A] hover:text-[#241F1E]"
            >
              Account Status
            </button>
          </div>
        </div>

        {/* Overview KPI Grid */}
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="rounded-xl border border-[#EBD5D2] bg-[#FCF9F7] p-3.5">
            <div className="text-xs text-[#7A6660]">Completed Lessons</div>
            <div className="mt-1 font-mono text-xl font-bold text-[#241F1E] tabular-nums">
              {progress.completedLessonIds.length} / {LESSONS.length}
            </div>
          </div>
          <div className="rounded-xl border border-[#EBD5D2] bg-[#FCF9F7] p-3.5">
            <div className="text-xs text-[#7A6660]">Topics Explored</div>
            <div className="mt-1 font-mono text-xl font-bold text-[#241F1E] tabular-nums">
              {progress.recentTopicIds.length}
            </div>
          </div>
          <div className="rounded-xl border border-[#EBD5D2] bg-[#FCF9F7] p-3.5">
            <div className="text-xs text-[#7A6660]">Learning Hours</div>
            <div className="mt-1 font-mono text-xl font-bold text-[#5F4E4A] tabular-nums">
              {(progress.totalLearningMinutes / 60).toFixed(1)} hrs
            </div>
          </div>
          <div className="rounded-xl border border-[#EBD5D2] bg-[#FCF9F7] p-3.5">
            <div className="text-xs text-[#7A6660]">Lab &amp; Projects</div>
            <div className="mt-1 font-mono text-xl font-bold text-[#241F1E] tabular-nums">
              {progress.completedExperimentIds.length + progress.completedProjectIds.length}
            </div>
          </div>
          <div className="rounded-xl border border-[#EBD5D2] bg-[#FCF9F7] p-3.5">
            <div className="text-xs text-[#7A6660]">Avg Quiz Accuracy</div>
            <div className="mt-1 font-mono text-xl font-bold text-[#26533D] tabular-nums">
              {progress.quizAttempts.length > 0 ? `${avgQuizScore}%` : '—'}
            </div>
          </div>
          <div className="rounded-xl border border-[#EBD5D2] bg-[#FCF9F7] p-3.5">
            <div className="text-xs text-[#7A6660]">Current Streak</div>
            <div className="mt-1 flex items-center gap-1.5 font-mono text-xl font-bold text-[#704A22] tabular-nums">
              <Flame className="h-4 w-4" aria-hidden="true" />
              {streakStats.currentStreak}d
            </div>
          </div>
        </div>
      </section>

      {/* Learning Activity Heatmap Calendar & Achievement Badges */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 rounded-2xl border border-[#D6ADAD]/45 bg-white/95 p-5 shadow-sm backdrop-blur-md sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#5F4E4A]" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-[#241F1E]">Learning Activity Calendar (Last 12 Weeks)</h2>
            </div>
            <div className="font-mono text-xs text-[#5F4E4A] tabular-nums">
              Active Days: {streakStats.activeDaysCount} · Best Streak: {Math.max(progress.longestStreak, streakStats.longestStreak)}d
            </div>
          </div>

          <p className="mt-1.5 text-xs text-[#5F4E4A]">{motivationalMessage}</p>

          <div className="mt-4 grid grid-cols-12 gap-1.5 sm:grid-cols-[repeat(21,minmax(0,1fr))]">
            {calendarDays.map((dayKey) => {
              const rec = progress.activityDays[dayKey];
              const mins = rec?.minutes ?? 0;
              let cellColor = 'bg-[#F4EAE7] border-[#EBD5D2]';
              if (mins >= 30) cellColor = 'bg-[#493632] border-[#241F1E]';
              else if (mins >= 15) cellColor = 'bg-[#9E7F79] border-[#7E625D]';
              else if (mins >= 5) cellColor = 'bg-[#D6ADAD] border-[#C49393]';
              else if (mins > 0) cellColor = 'bg-[#EBD5D2] border-[#D6ADAD]';

              return (
                <div
                  key={dayKey}
                  title={`${dayKey}: ${mins} min`}
                  className={`aspect-square rounded border ${cellColor}`}
                />
              );
            })}
          </div>

          <div className="mt-3 flex items-center justify-between text-[11px] text-[#7A6660]">
            <span>Daily goal: {progress.dailyGoalMinutes} min</span>
            <div className="flex items-center gap-1.5">
              <span>Less</span>
              <span className="h-3 w-3 rounded border border-[#EBD5D2] bg-[#F4EAE7]" />
              <span className="h-3 w-3 rounded border border-[#D6ADAD] bg-[#EBD5D2]" />
              <span className="h-3 w-3 rounded border border-[#C49393] bg-[#D6ADAD]" />
              <span className="h-3 w-3 rounded border border-[#7E625D] bg-[#9E7F79]" />
              <span className="h-3 w-3 rounded border border-[#241F1E] bg-[#493632]" />
              <span>More</span>
            </div>
          </div>
        </div>

        {/* Achievement Badges */}
        <div className="min-w-0 rounded-2xl border border-[#D6ADAD]/45 bg-white/95 p-5 shadow-sm backdrop-blur-md sm:p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#241F1E]">
              <Award className="h-4 w-4 text-[#704A22]" aria-hidden="true" />
              Achievement Badges
            </h2>
            <span className="font-mono text-xs text-[#5F4E4A] tabular-nums">
              {progress.unlockedBadgeIds.length} / {ACHIEVEMENT_BADGES.length}
            </span>
          </div>
          <div className="mt-4 space-y-2.5">
            {ACHIEVEMENT_BADGES.map((badge) => {
              const unlocked = progress.unlockedBadgeIds.includes(badge.id);
              return (
                <div
                  key={badge.id}
                  className={`flex items-start justify-between gap-3 rounded-xl border p-3 ${
                    unlocked ? 'border-[#E4CBA9] bg-[#FAF1E5]' : 'border-[#EBD5D2] bg-[#FCF9F7] opacity-80'
                  }`}
                >
                  <div>
                    <div className="text-sm font-semibold text-[#241F1E]">{badge.title}</div>
                    <div className="text-xs text-[#5F4E4A]">{badge.description}</div>
                  </div>
                  <span
                    className={`shrink-0 text-[11px] font-semibold ${
                      unlocked ? 'text-[#704A22]' : 'text-[#7A6660]'
                    }`}
                  >
                    {unlocked ? 'Unlocked' : badge.criteriaLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Dashboard Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#EBD5D2] pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('overview')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
            activeTab === 'overview' ? 'aurora-btn-primary' : 'border border-[#EBD5D2] bg-white/90 text-[#493632] hover:border-[#D6ADAD] hover:text-[#241F1E]'
          }`}
        >
          Learning Paths &amp; Lessons
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('saved-notes')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
            activeTab === 'saved-notes' ? 'aurora-btn-primary' : 'border border-[#EBD5D2] bg-white/90 text-[#493632] hover:border-[#D6ADAD] hover:text-[#241F1E]'
          }`}
        >
          Bookmarks &amp; Personal Notes ({progress.bookmarks.length + progress.notes.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('quizzes-lab')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
            activeTab === 'quizzes-lab' ? 'aurora-btn-primary' : 'border border-[#EBD5D2] bg-white/90 text-[#493632] hover:border-[#D6ADAD] hover:text-[#241F1E]'
          }`}
        >
          Quiz Analytics, Projects &amp; Saved Circuits
        </button>
      </div>

      {/* TAB 1: Enrolled Paths, Recommended Lessons, Recently Viewed, Completed */}
      {activeTab === 'overview' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            {/* Enrolled Learning Paths */}
            <div className="rounded-2xl border border-[#D6ADAD]/45 bg-white/95 p-6 shadow-sm backdrop-blur-md">
              <h2 className="font-display text-lg font-bold text-[#241F1E]">Enrolled Learning Paths</h2>
              <div className="mt-4 space-y-4">
                {LEARNING_PATHS.map((path) => {
                  const doneCount = path.lessonIds.filter((id) => progress.completedLessonIds.includes(id)).length;
                  const pct = Math.round((doneCount / path.lessonIds.length) * 100);
                  const isEnrolled = progress.enrolledPathIds.includes(path.id);
                  return (
                    <div key={path.id} className="rounded-xl border border-[#EBD5D2] bg-[#FCF9F7] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-xs text-[#5F4E4A]">
                            {path.difficulty} · {isEnrolled ? 'Enrolled' : 'Available'}
                          </div>
                          <div className="font-display text-base font-bold text-[#241F1E]">{path.title}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onNavigate('learn', path.lessonIds[0])}
                          className="rounded-lg border border-[#D6ADAD] bg-[#F4EAE7] px-3 py-1.5 text-xs font-semibold text-[#493632] hover:border-[#5F4E4A] hover:text-[#241F1E]"
                        >
                          Open Path
                        </button>
                      </div>
                      <div className="mt-3 flex items-center justify-between text-xs text-[#5F4E4A]">
                        <span>
                          {doneCount} / {path.lessonIds.length} lessons completed
                        </span>
                        <span className="font-mono font-semibold text-[#241F1E] tabular-nums">{pct}%</span>
                      </div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#EBD5D2]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#D6ADAD] via-[#5F4E4A] to-[#493632]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Completed Lessons */}
            <div className="rounded-2xl border border-[#D6ADAD]/45 bg-white/95 p-6 shadow-sm backdrop-blur-md">
              <h2 className="font-display text-lg font-bold text-[#241F1E]">Completed Lessons</h2>
              {progress.completedLessonIds.length === 0 ? (
                <p className="mt-3 text-sm text-[#5F4E4A]">
                  No lessons completed yet. Finish any lesson in the Learn section to log it here.
                </p>
              ) : (
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {progress.completedLessonIds.map((id) => {
                    const lesson = LESSONS.find((l) => l.id === id);
                    if (!lesson) return null;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onNavigate('learn', id)}
                        className="flex items-center gap-2 rounded-xl border border-[#B6D4C2] bg-[#ECF4EF] px-3.5 py-2.5 text-left text-xs text-[#26533D] hover:border-[#26533D]"
                      >
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#26533D]" aria-hidden="true" />
                        <span className="truncate font-medium">{lesson.title}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-6 lg:col-span-5">
            {/* Recommended Next Lessons */}
            <div className="rounded-2xl border border-[#D6ADAD]/45 bg-white/95 p-6 shadow-sm backdrop-blur-md">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#241F1E]">
                <BookOpen className="h-4 w-4 text-[#5F4E4A]" aria-hidden="true" />
                Recommended Next Lessons ({progress.level})
              </h2>
              <div className="mt-3 space-y-2.5">
                {recommendedLessons.map((lesson) => (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => onNavigate('learn', lesson.id)}
                    className="w-full rounded-xl border border-[#EBD5D2] bg-[#FCF9F7] p-3.5 text-left transition-colors hover:border-[#D6ADAD]"
                  >
                    <div className="text-xs text-[#5F4E4A]">
                      {lesson.category} · {lesson.durationMinutes} min
                    </div>
                    <div className="mt-0.5 font-semibold text-[#241F1E]">{lesson.title}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Recently Viewed Topics */}
            <div className="rounded-2xl border border-[#D6ADAD]/45 bg-white/95 p-6 shadow-sm backdrop-blur-md">
              <h2 className="font-display text-lg font-bold text-[#241F1E]">Recently Viewed Concepts</h2>
              {progress.recentTopicIds.length === 0 ? (
                <p className="mt-2 text-xs text-[#5F4E4A]">Browse lessons, components, or laws to build your history.</p>
              ) : (
                <div className="mt-3 space-y-2">
                  {progress.recentTopicIds.slice(0, 6).map((tid) => {
                    const meta = resolveTopicMeta(tid);
                    if (!meta) return null;
                    return (
                      <button
                        key={tid}
                        type="button"
                        onClick={() => onNavigate(meta.route, meta.targetId)}
                        className="flex w-full items-center justify-between rounded-xl border border-[#EBD5D2] bg-[#FCF9F7] px-3.5 py-2.5 text-left text-xs hover:border-[#D6ADAD]"
                      >
                        <span className="truncate font-medium text-[#241F1E]">{meta.title}</span>
                        <span className="shrink-0 text-[#7A6660]">{meta.kind}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Bookmarks & Personal Notes */}
      {activeTab === 'saved-notes' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Bookmarked Concepts */}
          <div className="rounded-2xl border border-[#D6ADAD]/45 bg-white/95 p-6 shadow-sm backdrop-blur-md lg:col-span-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#241F1E]">
              <Bookmark className="h-4 w-4 text-[#5F4E4A]" aria-hidden="true" />
              Saved &amp; Bookmarked Concepts
            </h2>
            {progress.bookmarks.length === 0 ? (
              <p className="mt-3 text-sm text-[#5F4E4A]">
                Click the Save / Bookmark button on any lesson, component, law, or project to pin it here.
              </p>
            ) : (
              <div className="mt-4 space-y-2.5">
                {progress.bookmarks.map((bm) => {
                  const dest = bookmarkRoute(bm);
                  return (
                    <div
                      key={bm.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#EBD5D2] bg-[#FCF9F7] p-3.5"
                    >
                      <button
                        type="button"
                        onClick={() => onNavigate(dest.route, dest.targetId)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="text-xs text-[#5F4E4A]">{bm.category}</div>
                        <div className="truncate text-sm font-semibold text-[#241F1E] hover:text-[#5F4E4A]">{bm.title}</div>
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove bookmark ${bm.title}`}
                        onClick={() =>
                          toggleBookmark({
                            itemId: bm.itemId,
                            itemType: bm.itemType,
                            title: bm.title,
                            category: bm.category,
                          })
                        }
                        className="rounded-lg p-1.5 text-[#7A6660] hover:bg-[#FBECEE] hover:text-[#7A2E33]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Personal Notes Manager */}
          <div className="rounded-2xl border border-[#D6ADAD]/45 bg-white/95 p-6 shadow-sm backdrop-blur-md lg:col-span-7">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#241F1E]">
              <StickyNote className="h-4 w-4 text-[#704A22]" aria-hidden="true" />
              Personal Study Notes
            </h2>

            <form onSubmit={handleSaveNoteSubmit} className="mt-4 space-y-3 rounded-xl border border-[#EBD5D2] bg-[#FCF9F7] p-4">
              <div className="flex flex-wrap items-center gap-3">
                <label className="text-xs font-medium text-[#493632]">
                  Topic:
                  <select
                    aria-label="Note topic"
                    value={noteTopicId}
                    onChange={(e) => setNoteTopicId(e.target.value)}
                    className="ml-2 rounded-lg border border-[#D6ADAD]/70 bg-white px-2.5 py-1.5 text-xs text-[#241F1E] focus:border-[#5F4E4A] focus:outline-none"
                  >
                    {LESSONS.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.title}
                      </option>
                    ))}
                  </select>
                </label>
                {editingNoteId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingNoteId(undefined);
                      setNoteContent('');
                    }}
                    className="text-xs text-[#5F4E4A] hover:text-[#241F1E]"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
              <textarea
                rows={3}
                aria-label="Personal engineering study note"
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Write a formula reminder, lab measurement observation, or exam tip..."
                className="w-full rounded-xl border border-[#D6ADAD]/70 bg-white p-3 text-sm text-[#241F1E] placeholder:text-[#7A6660] focus:border-[#5F4E4A] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!noteContent.trim()}
                className="aurora-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                {editingNoteId ? 'Update Note' : 'Save Note'}
              </button>
            </form>

            <div className="mt-4 space-y-3">
              {progress.notes.length === 0 ? (
                <p className="text-xs text-[#5F4E4A]">No personal notes saved yet.</p>
              ) : (
                progress.notes.map((note) => (
                  <div key={note.id} className="rounded-xl border border-[#EBD5D2] bg-[#FCF9F7] p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold text-[#5F4E4A]">{note.topicTitle}</div>
                        <div className="text-[11px] text-[#7A6660]">
                          Updated {new Date(note.updatedAt).toLocaleString()}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNoteId(note.id);
                            setNoteTopicId(note.topicId);
                            setNoteContent(note.content);
                          }}
                          className="rounded-lg p-1.5 text-[#7A6660] hover:bg-[#F4EAE7] hover:text-[#241F1E]"
                          aria-label="Edit note"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteNote(note.id)}
                          className="rounded-lg p-1.5 text-[#7A6660] hover:bg-[#FBECEE] hover:text-[#7A2E33]"
                          aria-label="Delete note"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-sm text-[#493632]">{note.content}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Quiz Scores, Weak Topics, Projects & Saved Virtual Lab Circuits */}
      {activeTab === 'quizzes-lab' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Quiz Scores & Weak Topics */}
          <div className="space-y-6 lg:col-span-6">
            <div className="rounded-2xl border border-[#D6ADAD]/45 bg-white/95 p-6 shadow-sm backdrop-blur-md">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#241F1E]">
                <Trophy className="h-4 w-4 text-[#704A22]" aria-hidden="true" />
                Quiz Scores &amp; Weak Topics
              </h2>

              {weakTopics.length > 0 && (
                <div className="mt-4 rounded-xl border border-[#E4CBA9] bg-[#FAF1E5] p-4">
                  <div className="text-xs font-semibold text-[#704A22]">Topics to Review (&lt; 80% accuracy)</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {weakTopics.map((wt) => (
                      <button
                        key={wt.topic}
                        type="button"
                        onClick={() => onNavigate('practice')}
                        className="rounded-lg border border-[#E4CBA9] bg-white px-2.5 py-1 text-xs text-[#704A22] hover:border-[#704A22]"
                      >
                        {wt.topic} ({wt.avgAccuracy}%)
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {progress.quizAttempts.length === 0 ? (
                <p className="mt-4 text-sm text-[#5F4E4A]">
                  No quiz attempts recorded yet. Visit Practice to take a Topic-wise, Numerical, or Semester Prep test.
                </p>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {progress.quizAttempts.slice(0, 8).map((att) => (
                    <div
                      key={att.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#EBD5D2] bg-[#FCF9F7] p-3.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-[#241F1E]">{att.topicTitle}</div>
                        <div className="text-[#5F4E4A]">
                          {att.mode} · {new Date(att.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      <div className="text-right font-mono tabular-nums">
                        <div className={att.accuracy >= 80 ? 'font-bold text-[#26533D]' : 'font-bold text-[#704A22]'}>
                          {att.accuracy}%
                        </div>
                        <div className="text-[#7A6660]">
                          {att.score}/{att.totalQuestions}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Completed & Active Projects */}
            <div className="rounded-2xl border border-[#D6ADAD]/45 bg-white/95 p-6 shadow-sm backdrop-blur-md">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#241F1E]">
                <Wrench className="h-4 w-4 text-[#5F4E4A]" aria-hidden="true" />
                Engineering Projects Progress
              </h2>
              <div className="mt-3 space-y-2.5">
                {PROJECTS_DATA.map((proj) => {
                  const done = progress.completedProjectIds.includes(proj.id);
                  const started = progress.startedProjectIds.includes(proj.id);
                  return (
                    <div
                      key={proj.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#EBD5D2] bg-[#FCF9F7] p-3.5"
                    >
                      <button
                        type="button"
                        onClick={() => onNavigate('learn', `project:${proj.id}`)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="truncate text-sm font-semibold text-[#241F1E] hover:text-[#5F4E4A]">{proj.title}</div>
                        <div className="text-xs text-[#5F4E4A]">
                          {proj.difficulty} · {done ? 'Completed' : started ? 'In Progress' : 'Not Started'}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleProjectStatus(proj.id, 'completed')}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                          done ? 'border border-[#B6D4C2] bg-[#ECF4EF] text-[#26533D]' : 'border border-[#D6ADAD]/70 bg-white text-[#493632] hover:border-[#5F4E4A]'
                        }`}
                      >
                        {done ? 'Completed' : 'Mark Done'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Saved Virtual Lab Circuits & Experiments */}
          <div className="space-y-6 lg:col-span-6">
            <div className="rounded-2xl border border-[#D6ADAD]/45 bg-white/95 p-6 shadow-sm backdrop-blur-md">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#241F1E]">
                  <Cpu className="h-4 w-4 text-[#5F4E4A]" aria-hidden="true" />
                  Saved Virtual Breadboard Circuits
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('virtual-lab')}
                  className="text-xs font-semibold text-[#5F4E4A] hover:text-[#241F1E]"
                >
                  Open Lab
                </button>
              </div>

              {progress.savedCircuits.length === 0 ? (
                <p className="mt-4 text-sm text-[#5F4E4A]">
                  Build and save a circuit inside the Virtual Lab to reopen and iterate on it anytime.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {progress.savedCircuits.map((sc) => (
                    <div
                      key={sc.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#EBD5D2] bg-[#FCF9F7] p-4"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-[#241F1E]">{sc.name}</div>
                        <div className="truncate text-xs text-[#5F4E4A]">{sc.description}</div>
                        <div className="mt-1 font-mono text-[11px] text-[#5F4E4A]">
                          {sc.supplyVoltage} V · {sc.components.length} components · {sc.wires.length} wires
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onNavigate('virtual-lab', `saved:${sc.id}`)}
                          className="aurora-btn-primary rounded-lg px-3 py-1.5 text-xs font-semibold"
                        >
                          Load in Lab
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete circuit ${sc.name}`}
                          onClick={() => deleteBreadboardCircuit(sc.id)}
                          className="rounded-lg p-1.5 text-[#7A6660] hover:bg-[#FBECEE] hover:text-[#7A2E33]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-[#D6ADAD]/45 bg-white/95 p-6 shadow-sm backdrop-blur-md">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#241F1E]">
                <FlaskConical className="h-4 w-4 text-[#5F4E4A]" aria-hidden="true" />
                Guided Lab Experiments
              </h2>
              <div className="mt-3 space-y-2.5">
                {VIRTUAL_LAB_EXPERIMENTS.map((exp) => {
                  const done = progress.completedExperimentIds.includes(exp.id);
                  return (
                    <button
                      key={exp.id}
                      type="button"
                      onClick={() => onNavigate('virtual-lab', exp.id)}
                      className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#EBD5D2] bg-[#FCF9F7] p-3.5 text-left hover:border-[#D6ADAD]"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-[#241F1E]">{exp.title}</div>
                        <div className="text-xs text-[#5F4E4A]">{exp.difficulty}</div>
                      </div>
                      <span className={`text-xs font-semibold ${done ? 'text-[#26533D]' : 'text-[#5F4E4A]'}`}>
                        {done ? 'Completed' : 'Launch'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
