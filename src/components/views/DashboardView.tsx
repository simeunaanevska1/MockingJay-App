import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Flame,
  NotebookPen,
  Play,
  Plus,
  Target,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { LEARNING_PATHS } from '../../data/curriculum';
import { MediaBanner } from '../MediaBanner';
import { PathIcon } from '../PathIcon';
import {
  findLessonContext,
  formatShortDate,
  getGlobalProgress,
  getPathProgress,
} from '../../utils/progress';
import type { NexoraState, PathId, ToolsTab, ViewRoute } from '../../types/nexora';

interface DashboardViewProps {
  state: NexoraState;
  onOpenPath: (pathId: PathId) => void;
  onOpenLesson: (lessonId: string) => void;
  onNavigate: (view: ViewRoute, toolsTab?: ToolsTab) => void;
  onLogStudyMinutes: (minutes: number) => void;
}

export function DashboardView({
  state,
  onOpenPath,
  onOpenLesson,
  onNavigate,
  onLogStudyMinutes,
}: DashboardViewProps) {
  const { isOwner } = useAuth();
  const globalProgress = getGlobalProgress(state.lessonProgress, state.pathModules);
  const lastLesson = state.lastVisitedLessonId
    ? findLessonContext(state.lastVisitedLessonId, state.pathModules)
    : null;

  const dailyPct = Math.min(
    100,
    Math.round((state.settings.todayMinutesLogged / Math.max(1, state.settings.dailyGoalMinutes)) * 100)
  );

  const recentResources = state.resources.slice(0, 4);
  const activeGoals = state.goals.filter((g) => !g.completed).slice(0, 3);

  return (
    <div className="space-y-8 nx-fade-in">
      {/* Hero Heading */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1
            className="text-3xl sm:text-4xl font-bold tracking-tight nx-text-primary"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Your Learning Universe
          </h1>
          <p className="mt-1.5 text-base nx-text-secondary">
            Explore. Learn. Build. Repeat.
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm nx-text-muted tabular-nums">
          <span>{globalProgress.completedLessons} of {globalProgress.totalLessons} lessons complete</span>
          <span aria-hidden="true">·</span>
          <span className="font-medium nx-text-primary">{globalProgress.percent}%</span>
        </div>
      </div>

      {/* Inspirational Quote Banner (Single Focal Anchor) */}
      <section className="relative overflow-hidden rounded-2xl border border-[#2C2C2E] bg-[#121212] min-h-[210px] flex items-center">
        <img
          src="/src/assets/images/hero_quote_banner_1798479258607.jpg"
          alt="Fiery ember aurora over a calm night forest lake"
          className="nx-hero-ember absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#121212]/94 via-[#121212]/72 to-[#121212]/28" />
        <div className="relative w-full p-6 sm:p-9 lg:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <blockquote
              className="text-xl sm:text-2xl lg:text-[26px] font-semibold text-[#F4F4F5] tracking-tight leading-snug"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              &ldquo;Small, consistent steps every day quietly build extraordinary skill.&rdquo;
            </blockquote>
            <p className="text-sm text-[#B8B8BE]">
              {lastLesson
                ? `Continue in ${lastLesson.path.shortTitle}: ${lastLesson.lesson.title}`
                : 'Choose a learning path below and build something meaningful today.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('paths')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl nx-btn-primary text-sm font-semibold transition-all shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Explore paths</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            {lastLesson && (
              <button
                type="button"
                onClick={() => onOpenLesson(lastLesson.lesson.id)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1A1A1A]/85 hover:bg-[#292929] border border-[#2C2C2E] text-[#F4F4F5] text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Continue lesson</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Compact Daily Progress Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="nx-surface rounded-2xl p-5 flex items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium nx-text-muted">Study Streak</p>
            <p className="text-2xl font-bold font-mono tabular-nums nx-text-primary">
              {state.settings.streakDays} days
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#E5D854]/14 flex items-center justify-center nx-text-gold shrink-0">
            <Flame className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>

        <div className="nx-surface rounded-2xl p-5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-medium nx-text-muted">Daily Goal</p>
              <p className="text-lg font-bold font-mono tabular-nums nx-text-primary">
                {state.settings.todayMinutesLogged}/{state.settings.dailyGoalMinutes} min
              </p>
            </div>
            {isOwner && (
              <button
                type="button"
                onClick={() => onLogStudyMinutes(15)}
                title="Log 15 minutes of study"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#B22626]/20 border border-[#B22626] hover:bg-[#B22626] text-xs font-semibold text-[#F4F4F5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>15m</span>
              </button>
            )}
          </div>
          <div className="h-1.5 rounded-full bg-[#2C2C2E] overflow-hidden">
            <div
              className="h-full rounded-full nx-progress-fill transition-all duration-300"
              style={{ width: `${dailyPct}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('tools', 'stats')}
          className="nx-surface rounded-2xl p-5 flex items-center justify-between gap-4 text-left hover:border-[#DD8B26]/70 transition-colors cursor-pointer"
        >
          <div className="space-y-1">
            <p className="text-xs font-medium nx-text-muted">Completed Lessons</p>
            <p className="text-2xl font-bold font-mono tabular-nums nx-text-primary">
              {globalProgress.completedLessons}/{globalProgress.totalLessons}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#E5D854]/14 flex items-center justify-center nx-text-gold shrink-0">
            <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('notes')}
          className="nx-surface rounded-2xl p-5 flex items-center justify-between gap-4 text-left hover:border-[#DD8B26]/70 transition-colors cursor-pointer"
        >
          <div className="space-y-1">
            <p className="text-xs font-medium nx-text-muted">Knowledge Base</p>
            <p className="text-2xl font-bold font-mono tabular-nums nx-text-primary">
              {state.notes.length} notes · {state.projects.length} labs
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#E5D854]/14 flex items-center justify-center nx-text-gold shrink-0">
            <NotebookPen className="w-5 h-5" aria-hidden="true" />
          </div>
        </button>
      </section>

      {/* Your Learning Paths (2x2 Grid with Artwork + Category Progress Bars) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-xl font-bold nx-text-primary">Your learning paths</h2>
          <button
            type="button"
            onClick={() => onNavigate('paths')}
            className="text-sm font-medium nx-text-accent hover:opacity-80 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
          >
            View all paths
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {LEARNING_PATHS.map((path) => {
            const stats = getPathProgress(path, state.lessonProgress, state.pathModules[path.id]);
            return (
              <button
                key={path.id}
                type="button"
                onClick={() => onOpenPath(path.id)}
                className="group text-left nx-surface rounded-2xl overflow-hidden hover:border-[#DD8B26]/80 transition-all duration-200 cursor-pointer flex flex-col"
              >
                <div className="relative h-40 w-full">
                  <MediaBanner
                    src={path.imageUrl}
                    alt={`${path.title} learning path illustration`}
                    pathId={path.id}
                    accentHex="#E5D854"
                    className="h-full w-full"
                    imgClassName="group-hover:scale-[1.03] transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1A1A1A] via-[#1A1A1A]/35 to-transparent" />
                  <div className="absolute top-3.5 left-4 w-9 h-9 rounded-xl bg-[#121212]/85 backdrop-blur-sm border border-[#E5D854]/40 flex items-center justify-center">
                    <PathIcon pathId={path.id} className="w-5 h-5 text-[#E5D854]" />
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4 w-full">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-lg font-bold nx-text-primary">{path.title}</h3>
                      <span className="text-sm font-mono tabular-nums font-semibold nx-text-gold shrink-0">
                        {stats.percent}%
                      </span>
                    </div>
                    <p className="text-sm nx-text-muted line-clamp-2">{path.description}</p>
                    <p className="text-xs nx-text-muted pt-1 tabular-nums">
                      {stats.totalModules} learning modules · {stats.completedLessons}/{stats.totalLessons} lessons done
                    </p>
                  </div>

                  <div className="h-2 rounded-full bg-[#2C2C2E] overflow-hidden w-full">
                    <div
                      className="h-full rounded-full nx-progress-fill transition-all duration-300"
                      style={{
                        width: `${stats.percent}%`,
                      }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Bottom 2-Column Activity Overview */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Recently Accessed Lessons & Notes */}
        <div className="nx-surface rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold nx-text-primary">Recently accessed</h2>
            <button
              type="button"
              onClick={() => onNavigate('notes')}
              className="text-xs font-medium nx-text-accent hover:opacity-80 cursor-pointer whitespace-nowrap"
            >
              Open notes
            </button>
          </div>
          {state.recentActivity.length === 0 ? (
            <div className="py-10 text-center space-y-1.5 border-t nx-divider">
              <p className="text-sm font-medium nx-text-primary">No recent activity yet</p>
              <p className="text-xs nx-text-muted">
                Open a lesson or add your first note to see your activity here.
              </p>
            </div>
          ) : (
            <div className="divide-y nx-divider">
              {state.recentActivity.slice(0, 5).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.kind === 'lesson') onOpenLesson(item.targetId);
                    else if (item.kind === 'note') onNavigate('notes');
                    else onNavigate('resources');
                  }}
                  className="w-full py-3 flex items-center justify-between gap-3 text-left hover:opacity-90 transition-opacity cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#E5D854]/14 flex items-center justify-center nx-text-gold shrink-0">
                      {item.kind === 'lesson' ? (
                        <Play className="w-4 h-4" aria-hidden="true" />
                      ) : item.kind === 'note' ? (
                        <NotebookPen className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <BookOpen className="w-4 h-4" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium nx-text-primary truncate">{item.title}</p>
                      <p className="text-xs nx-text-muted truncate">{item.subtitle}</p>
                    </div>
                  </div>
                  <span className="text-xs nx-text-muted shrink-0 flex items-center gap-1">
                    <Clock className="w-3 h-3" aria-hidden="true" />
                    {item.timestamp}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Recently Added Resources + Active Study Goals */}
        <div className="nx-surface rounded-2xl p-6 space-y-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold nx-text-primary">Recently added resources</h2>
              <button
                type="button"
                onClick={() => onNavigate('resources')}
                className="text-xs font-medium nx-text-accent hover:opacity-80 cursor-pointer whitespace-nowrap"
              >
                Browse library
              </button>
            </div>
            <div className="divide-y nx-divider">
              {recentResources.slice(0, 3).map((res) => (
                <button
                  key={res.id}
                  type="button"
                  onClick={() => onNavigate('resources')}
                  className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:opacity-90 cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium nx-text-primary truncate">{res.title}</p>
                    <p className="text-xs nx-text-muted truncate">
                      {res.type} · {res.category}
                    </p>
                  </div>
                  <span className="text-xs nx-text-muted shrink-0 tabular-nums">
                    {formatShortDate(res.addedAt)}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t nx-divider space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold nx-text-primary flex items-center gap-2">
                <Target className="w-4 h-4 nx-text-gold" aria-hidden="true" />
                Active study goals
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('tools', 'goals')}
                className="text-xs font-medium nx-text-accent hover:opacity-80 cursor-pointer whitespace-nowrap"
              >
                Manage goals
              </button>
            </div>
            {activeGoals.length === 0 ? (
              <p className="text-xs nx-text-muted py-2">
                No study goals yet. Add one in Learning Tools to track your progress here.
              </p>
            ) : (
              <div className="space-y-3">
                {activeGoals.map((goal) => (
                  <div key={goal.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium nx-text-primary truncate">{goal.title}</span>
                      <span className="font-mono tabular-nums nx-text-gold shrink-0">
                        {goal.progressPercent}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#2C2C2E] overflow-hidden">
                      <div
                        className="h-full rounded-full nx-progress-fill"
                        style={{ width: `${goal.progressPercent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
