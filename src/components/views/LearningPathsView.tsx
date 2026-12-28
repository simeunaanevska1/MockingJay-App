import { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { LEARNING_PATHS } from '../../data/curriculum';
import { MediaBanner } from '../MediaBanner';
import { PathIcon } from '../PathIcon';
import { getPathProgress } from '../../utils/progress';
import type { LessonUserState, Module, PathId } from '../../types/nexora';

interface LearningPathsViewProps {
  pathModules: Record<PathId, Module[]>;
  lessonProgress: Record<string, LessonUserState>;
  onOpenPath: (pathId: PathId) => void;
}

export function LearningPathsView({
  pathModules,
  lessonProgress,
  onOpenPath,
}: LearningPathsViewProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return LEARNING_PATHS;
    return LEARNING_PATHS.filter((p) => {
      const mods = pathModules[p.id] ?? [];
      return (
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        mods.some((m) => m.title.toLowerCase().includes(q))
      );
    });
  }, [query, pathModules]);

  return (
    <div className="space-y-8 nx-fade-in">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1
            className="text-3xl font-bold tracking-tight nx-text-primary"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Learning Paths
          </h1>
          <p className="mt-1 text-sm sm:text-base nx-text-secondary">
            Four technology tracks ready for your own custom modules and lessons.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 nx-text-muted absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter tracks or modules..."
            className="w-full h-10 pl-10 pr-4 rounded-xl nx-input text-sm"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="nx-surface rounded-2xl p-12 text-center">
          <p className="text-base font-semibold nx-text-primary">No matching learning paths</p>
          <p className="text-sm nx-text-muted mt-1">Try searching for Cybersecurity, Cloud, DevOps, or Programming.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filtered.map((path) => {
            const mods = pathModules[path.id] ?? [];
            const stats = getPathProgress(path, lessonProgress, mods);
            return (
              <div
                key={path.id}
                className="nx-surface rounded-2xl overflow-hidden flex flex-col hover:border-[#F4A7D3]/55 transition-all"
              >
                <div className="relative h-48 w-full">
                  <MediaBanner
                    src={path.imageUrl}
                    alt={`${path.title} illustration`}
                    pathId={path.id}
                    accentHex={path.accentHex}
                    className="h-full w-full"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#29213B] via-[#29213B]/35 to-transparent" />
                  <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#29213B]/85 border border-[#FFF0F7]/15 flex items-center justify-center">
                        <PathIcon pathId={path.id} className="w-5 h-5" style={{ color: path.accentHex }} />
                      </div>
                      <div>
                        <h2 className="text-xl font-bold text-[#FFF0F7]">{path.title}</h2>
                        <p className="text-xs text-[#D8B4FE] tabular-nums">
                          {stats.totalModules} modules · {stats.totalLessons} lessons
                        </p>
                      </div>
                    </div>
                    <span className="text-lg font-mono font-bold text-[#FFF0F7] tabular-nums">
                      {stats.percent}%
                    </span>
                  </div>
                </div>

                <div className="p-6 flex-1 flex flex-col gap-5">
                  <p className="text-sm nx-text-secondary leading-relaxed">{path.description}</p>

                  <div className="space-y-2">
                    <div className="h-2 rounded-full bg-[#D8B4FE]/20 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${stats.percent}%`, backgroundColor: path.accentHex }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs nx-text-muted tabular-nums">
                      <span>{stats.status}</span>
                      <span>
                        {stats.completedModules}/{stats.totalModules} modules completed
                      </span>
                    </div>
                  </div>

                  <div className="border-t nx-divider pt-4 space-y-1.5">
                    <p className="text-xs font-medium nx-text-muted mb-2">Modules</p>
                    {mods.length === 0 ? (
                      <p className="text-xs nx-text-muted">
                        No modules yet. Open the roadmap to create your first module.
                      </p>
                    ) : (
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5">
                        {mods.map((m) => (
                          <li key={m.id} className="text-xs nx-text-secondary truncate tabular-nums">
                            {String(m.order).padStart(2, '0')}. {m.title}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="mt-auto pt-2">
                    <button
                      type="button"
                      onClick={() => onOpenPath(path.id)}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-[#29213B] hover:brightness-105 transition-all cursor-pointer"
                      style={{
                        backgroundColor: path.accentHex,
                      }}
                    >
                      <span>Open roadmap</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
