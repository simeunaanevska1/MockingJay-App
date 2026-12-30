import { useMemo, useState } from 'react';
import { ArrowRight, Plus, Search, Trash2, X } from 'lucide-react';
import { MediaBanner } from '../MediaBanner';
import { PathIcon } from '../PathIcon';
import { generateId, getPathProgress } from '../../utils/progress';
import type { LearningPath, LessonUserState, Module, PathId } from '../../types/nexora';

interface LearningPathsViewProps {
  paths: LearningPath[];
  pathModules: Record<PathId, Module[]>;
  lessonProgress: Record<string, LessonUserState>;
  onOpenPath: (pathId: PathId) => void;
  onAddPath: (path: LearningPath) => void;
  onDeletePath: (pathId: PathId) => void;
}

const ACCENT_PRESETS = [
  { hex: '#E0A44D', name: 'Soft Gold' },
  { hex: '#D8B878', name: 'Champagne' },
  { hex: '#9E3A3E', name: 'Muted Crimson' },
  { hex: '#6B8BA4', name: 'Slate Blue' },
];

export function LearningPathsView({
  paths,
  pathModules,
  lessonProgress,
  onOpenPath,
  onAddPath,
  onDeletePath,
}: LearningPathsViewProps) {
  const [query, setQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [shortTitle, setShortTitle] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [accentIdx, setAccentIdx] = useState(0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return paths;
    return paths.filter((p) => {
      const mods = pathModules[p.id] ?? [];
      return (
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        mods.some((m) => m.title.toLowerCase().includes(q))
      );
    });
  }, [query, paths, pathModules]);

  const resetForm = () => {
    setTitle('');
    setShortTitle('');
    setDescription('');
    setImageUrl('');
    setAccentIdx(0);
    setShowAddForm(false);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;
    const preset = ACCENT_PRESETS[accentIdx] ?? ACCENT_PRESETS[0];
    onAddPath({
      id: generateId('path'),
      title: cleanTitle,
      shortTitle: shortTitle.trim() || cleanTitle,
      description:
        description.trim() || 'Custom learning track ready for your modules and lessons.',
      accentHex: preset.hex,
      accentName: preset.name,
      imageUrl: imageUrl.trim(),
      modules: [],
    });
    resetForm();
  };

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
            {paths.length} {paths.length === 1 ? 'track' : 'tracks'} ready for your custom modules and lessons.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 nx-text-muted absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter tracks or modules..."
              className="w-full h-10 pl-10 pr-4 rounded-xl nx-input text-sm"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl nx-btn-primary text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Path</span>
          </button>
        </div>
      </div>

      {showAddForm && (
        <form onSubmit={handleCreate} className="nx-surface rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold nx-text-primary">Create Learning Path</h2>
            <button
              type="button"
              onClick={resetForm}
              aria-label="Close new path form"
              className="p-1.5 rounded-lg nx-text-muted hover:nx-text-primary cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
              <span>Title *</span>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Networking & Protocols"
                className="w-full h-10 px-3 rounded-xl nx-input text-sm font-normal"
              />
            </label>

            <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
              <span>Short label (optional)</span>
              <input
                type="text"
                value={shortTitle}
                onChange={(e) => setShortTitle(e.target.value)}
                placeholder="e.g., Networking"
                className="w-full h-10 px-3 rounded-xl nx-input text-sm font-normal"
              />
            </label>
          </div>

          <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
            <span>Description</span>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What topics, labs, or goals belong in this learning path?"
              className="w-full p-3 rounded-xl nx-input text-sm font-normal leading-relaxed"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
              <span>Banner image URL (optional)</span>
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://..."
                className="w-full h-10 px-3 rounded-xl nx-input text-sm font-normal"
              />
            </label>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium nx-text-secondary">Accent</span>
              <div className="flex flex-wrap items-center gap-2 h-10">
                {ACCENT_PRESETS.map((preset, idx) => (
                  <button
                    key={preset.hex}
                    type="button"
                    onClick={() => setAccentIdx(idx)}
                    title={preset.name}
                    aria-label={`Select ${preset.name} accent`}
                    className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                      accentIdx === idx ? 'border-[#F0F3F6] scale-110' : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: preset.hex }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2 rounded-xl nx-surface-elevated text-xs font-medium nx-text-secondary hover:nx-text-primary cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl nx-btn-primary text-xs font-semibold cursor-pointer"
            >
              Create Path
            </button>
          </div>
        </form>
      )}

      {filtered.length === 0 ? (
        <div className="nx-surface rounded-2xl p-12 text-center space-y-2">
          <p className="text-base font-semibold nx-text-primary">
            {paths.length === 0 ? 'No learning paths yet' : 'No matching learning paths'}
          </p>
          <p className="text-sm nx-text-muted">
            {paths.length === 0
              ? 'Click "Add Path" above to create your first learning track.'
              : 'Try a different filter or create a new learning path.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filtered.map((path) => {
            const mods = pathModules[path.id] ?? [];
            const stats = getPathProgress(path, lessonProgress, mods);
            const accent = path.accentHex || '#D8B878';
            const confirming = confirmDeleteId === path.id;

            return (
              <div
                key={path.id}
                className="nx-surface rounded-2xl overflow-hidden flex flex-col hover:border-[#E0A44D]/80 transition-all"
              >
                <div className="relative h-48 w-full">
                  <MediaBanner
                    src={path.imageUrl}
                    alt={`${path.title} illustration`}
                    pathId={path.id}
                    accentHex={accent}
                    className="h-full w-full"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#161B22] via-[#161B22]/35 to-transparent" />

                  <div className="absolute top-3.5 right-3.5 flex items-center gap-2">
                    {confirming ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#0D1117]/90 border border-[#262D38] text-xs font-medium text-[#F0F3F6] cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDeletePath(path.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white cursor-pointer"
                        >
                          Delete
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(path.id)}
                        aria-label={`Delete ${path.title}`}
                        title={`Delete ${path.title}`}
                        className="w-8 h-8 rounded-lg bg-[#0D1117]/80 border border-[#262D38] flex items-center justify-center text-[#A7B1BC] hover:text-rose-400 hover:border-rose-500/50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#0D1117]/85 border border-[#D8B878]/45 flex items-center justify-center">
                        <PathIcon pathId={path.id} className="w-5 h-5" style={{ color: accent }} />
                      </div>
                      <div>
                        <h2 className="text-xl font-bold text-[#F0F3F6]">{path.title}</h2>
                        <p className="text-xs text-[#A7B1BC] tabular-nums">
                          {stats.totalModules} modules · {stats.totalLessons} lessons
                        </p>
                      </div>
                    </div>
                    <span className="text-lg font-mono font-bold text-[#D8B878] tabular-nums">
                      {stats.percent}%
                    </span>
                  </div>
                </div>

                <div className="p-6 flex-1 flex flex-col gap-5">
                  <p className="text-sm nx-text-secondary leading-relaxed">{path.description}</p>

                  <div className="space-y-2">
                    <div className="h-2 rounded-full bg-[#262D38] overflow-hidden">
                      <div
                        className="h-full rounded-full nx-progress-fill transition-all duration-300"
                        style={{ width: `${stats.percent}%` }}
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
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold nx-btn-primary transition-all cursor-pointer"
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
