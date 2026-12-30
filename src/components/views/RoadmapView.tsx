import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { MediaBanner } from '../MediaBanner';
import { PathIcon } from '../PathIcon';
import { generateId, getModuleProgress, getPathProgress } from '../../utils/progress';
import type {
  LearningPath,
  Lesson,
  LessonUserState,
  Module,
  ProgressStatus,
} from '../../types/nexora';

interface RoadmapViewProps {
  path: LearningPath;
  modules: Module[];
  lessonProgress: Record<string, LessonUserState>;
  onBack: () => void;
  onOpenLesson: (lessonId: string) => void;
  onToggleLessonComplete: (lessonId: string) => void;
  onCreateModule: (mod: Module) => void;
  onDeleteModule: (moduleId: string) => void;
  onAddLesson: (moduleId: string, lesson: Lesson) => void;
  onDeleteLesson: (moduleId: string, lessonId: string) => void;
}

const STATUS_FILTERS: ('All' | ProgressStatus)[] = [
  'All',
  'Not Started',
  'In Progress',
  'Completed',
];

export function RoadmapView({
  path,
  modules,
  lessonProgress,
  onBack,
  onOpenLesson,
  onToggleLessonComplete,
  onCreateModule,
  onDeleteModule,
  onAddLesson,
  onDeleteLesson,
}: RoadmapViewProps) {
  const { isOwner } = useAuth();
  const [statusFilter, setStatusFilter] = useState<'All' | ProgressStatus>('All');
  const [showModuleModal, setShowModuleModal] = useState(false);
  const [modTitle, setModTitle] = useState('');
  const [modDesc, setModDesc] = useState('');

  const [lessonTargetModule, setLessonTargetModule] = useState<Module | null>(null);
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonSummary, setLessonSummary] = useState('');
  const [lessonDuration, setLessonDuration] = useState('30');
  const [lessonLevel, setLessonLevel] = useState<Lesson['level']>('Foundation');

  const stats = getPathProgress(path, lessonProgress, modules);

  const visibleModules = modules.filter((m) => {
    if (statusFilter === 'All') return true;
    return getModuleProgress(m, lessonProgress).status === statusFilter;
  });

  const handleCreateModuleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modTitle.trim()) return;
    const newMod: Module = {
      id: generateId('mod'),
      pathId: path.id,
      order: modules.length + 1,
      title: modTitle.trim(),
      description: modDesc.trim(),
      lessons: [],
    };
    onCreateModule(newMod);
    setModTitle('');
    setModDesc('');
    setShowModuleModal(false);
  };

  const handleAddLessonSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lessonTargetModule || !lessonTitle.trim()) return;
    const id = generateId('les');
    const summary =
      lessonSummary.trim() || `Personal lesson notes and practice for ${lessonTitle.trim()}.`;
    const newLesson: Lesson = {
      id,
      moduleId: lessonTargetModule.id,
      pathId: path.id,
      title: lessonTitle.trim(),
      durationMinutes: Math.max(5, Number(lessonDuration) || 30),
      level: lessonLevel,
      summary,
      objectives: [`Understand core concepts behind ${lessonTitle.trim()}.`],
      sections: [
        {
          heading: 'Overview',
          body: summary,
        },
      ],
      externalTutorials: [],
      downloadableDocTitle: `${lessonTitle.trim()} — Notes.md`,
      practiceTasks: [],
      challengePrompt: `Summarize what you practiced in ${lessonTitle.trim()} inside the My Notes or What I Learned section.`,
      quiz: [],
    };
    onAddLesson(lessonTargetModule.id, newLesson);
    setLessonTitle('');
    setLessonSummary('');
    setLessonDuration('30');
    setLessonLevel('Foundation');
    setLessonTargetModule(null);
  };

  return (
    <div className="space-y-8 nx-fade-in">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium nx-text-secondary hover:nx-text-primary transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Back to Learning Paths</span>
      </button>

      {/* Path Hero Header */}
      <section className="nx-surface rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center border border-white/10"
                style={{ backgroundColor: `${path.accentHex}22` }}
              >
                <PathIcon pathId={path.id} className="w-5 h-5" style={{ color: path.accentHex }} />
              </div>
              <span className="text-xs font-medium nx-text-muted tabular-nums">
                {stats.totalModules} modules · {stats.totalLessons} lessons · {stats.status}
              </span>
            </div>
            <h1
              className="text-3xl font-bold tracking-tight nx-text-primary"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {path.title} Roadmap
            </h1>
            <p className="text-sm sm:text-base nx-text-secondary leading-relaxed max-w-2xl">
              {path.description}
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-sm tabular-nums">
              <span className="nx-text-secondary font-medium">
                {stats.completedLessons} of {stats.totalLessons} lessons completed
              </span>
              <span className="font-mono font-bold nx-text-primary">{stats.percent}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-[#262D38] overflow-hidden">
              <div
                className="h-full rounded-full nx-progress-fill transition-all duration-300"
                style={{ width: `${stats.percent}%` }}
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 min-h-[190px] lg:min-h-0">
          <MediaBanner
            src={path.imageUrl}
            alt={`${path.title} roadmap artwork`}
            pathId={path.id}
            accentHex={path.accentHex}
            className="w-full h-full"
          />
        </div>
      </section>

      {/* Modules Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-xl font-bold nx-text-primary">Modules</h2>
          {isOwner && (
            <button
              type="button"
              onClick={() => setShowModuleModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold text-[#0D1117] hover:brightness-105 transition-all whitespace-nowrap shrink-0 cursor-pointer"
              style={{ backgroundColor: path.accentHex }}
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Create Module</span>
            </button>
          )}
        </div>

        {modules.length > 0 && (
          <div className="inline-flex items-center gap-1 p-1 rounded-xl nx-surface overflow-x-auto">
            {STATUS_FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setStatusFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === f
                    ? 'nx-btn-primary font-semibold'
                    : 'nx-text-secondary hover:nx-text-primary'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Empty State or Module Sequence */}
      {modules.length === 0 ? (
        <div className="nx-surface rounded-2xl p-12 text-center space-y-4">
          <div className="space-y-1.5 max-w-md mx-auto">
            <p className="text-base font-semibold nx-text-primary">No modules yet</p>
            <p className="text-sm nx-text-muted">
              {isOwner
                ? `Build your own ${path.title} roadmap by creating your first module.`
                : `No ${path.title} modules have been published yet.`}
            </p>
          </div>
          {isOwner && (
            <button
              type="button"
              onClick={() => setShowModuleModal(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-[#0D1117] hover:brightness-105 cursor-pointer"
              style={{ backgroundColor: path.accentHex }}
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Create First Module</span>
            </button>
          )}
        </div>
      ) : visibleModules.length === 0 ? (
        <div className="nx-surface rounded-2xl p-10 text-center">
          <p className="text-sm font-medium nx-text-primary">
            No modules match &ldquo;{statusFilter}&rdquo;
          </p>
          <button
            type="button"
            onClick={() => setStatusFilter('All')}
            className="mt-3 text-sm font-medium nx-text-accent hover:opacity-80 cursor-pointer"
          >
            Show all modules
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {visibleModules.map((mod) => {
            const mp = getModuleProgress(mod, lessonProgress);
            return (
              <section key={mod.id} className="nx-surface rounded-2xl p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1.5 max-w-3xl">
                    <div className="flex items-center gap-2 text-xs nx-text-muted tabular-nums">
                      <span>Module {String(mod.order).padStart(2, '0')}</span>
                      <span aria-hidden="true">·</span>
                      <span>{mp.status}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {mp.completed}/{mp.total} lessons
                      </span>
                    </div>
                    <h3 className="text-lg font-bold nx-text-primary">{mod.title}</h3>
                    {mod.description && (
                      <p className="text-sm nx-text-secondary">{mod.description}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="w-36 space-y-1.5">
                      <div className="flex justify-between text-xs tabular-nums">
                        <span className="nx-text-muted">Progress</span>
                        <span className="font-mono font-semibold nx-text-primary">{mp.percent}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#262D38] overflow-hidden">
                        <div
                          className="h-full rounded-full nx-progress-fill transition-all duration-300"
                          style={{ width: `${mp.percent}%` }}
                        />
                      </div>
                    </div>

                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => onDeleteModule(mod.id)}
                        aria-label={`Delete module ${mod.title}`}
                        className="p-2 rounded-lg nx-text-muted hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Lessons inside module */}
                <div className="border-t nx-divider pt-3 space-y-2">
                  {mod.lessons.length === 0 ? (
                    <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-xs nx-text-muted">
                        No lessons in this module yet.
                      </p>
                      {isOwner && (
                        <button
                          type="button"
                          onClick={() => setLessonTargetModule(mod)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg nx-surface-elevated hover:border-[#E0A44D]/70 text-xs font-medium nx-text-primary cursor-pointer self-start sm:self-auto"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Add Lesson</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="divide-y nx-divider">
                        {mod.lessons.map((lesson) => {
                          const completed = Boolean(lessonProgress[lesson.id]?.completed);
                          return (
                            <div
                              key={lesson.id}
                              className="py-3 flex items-center justify-between gap-4"
                            >
                              <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                                <button
                                  type="button"
                                  disabled={!isOwner}
                                  onClick={() => isOwner && onToggleLessonComplete(lesson.id)}
                                  aria-label={
                                    completed
                                      ? `Mark ${lesson.title} as incomplete`
                                      : `Mark ${lesson.title} as complete`
                                  }
                                  className={`mt-0.5 sm:mt-0 shrink-0 ${isOwner ? 'cursor-pointer transition-transform active:scale-95' : 'cursor-default'}`}
                                >
                                  {completed ? (
                                    <span
                                      className="w-6 h-6 rounded-full flex items-center justify-center text-[#0D1117]"
                                      style={{ backgroundColor: path.accentHex }}
                                    >
                                      <Check className="w-3.5 h-3.5 stroke-[2.75]" />
                                    </span>
                                  ) : (
                                    <Circle className={`w-6 h-6 nx-text-muted ${isOwner ? 'hover:text-[#E0A44D]' : ''}`} />
                                  )}
                                </button>

                                <button
                                  type="button"
                                  onClick={() => onOpenLesson(lesson.id)}
                                  className="text-left min-w-0 flex-1 group cursor-pointer"
                                >
                                  <div
                                    className={`text-sm sm:text-[15px] font-medium group-hover:text-[#E0A44D] transition-colors truncate ${
                                      completed ? 'nx-text-muted line-through decoration-[#262D38]' : 'nx-text-primary'
                                    }`}
                                  >
                                    {lesson.title}
                                  </div>
                                  <div className="text-xs nx-text-muted flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                                    <span>{lesson.level}</span>
                                    <span aria-hidden="true">·</span>
                                    <span className="inline-flex items-center gap-1 tabular-nums">
                                      <Clock className="w-3 h-3" aria-hidden="true" />
                                      {lesson.durationMinutes} min
                                    </span>
                                    {completed && (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span className="inline-flex items-center gap-1 nx-text-gold">
                                          <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                                          Completed
                                        </span>
                                      </>
                                    )}
                                  </div>
                                </button>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => onOpenLesson(lesson.id)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium nx-surface-elevated hover:border-[#E0A44D]/70 nx-text-primary transition-colors whitespace-nowrap cursor-pointer"
                                >
                                  <span>{completed ? 'Review' : 'Open lesson'}</span>
                                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                                {isOwner && (
                                  <button
                                    type="button"
                                    onClick={() => onDeleteLesson(mod.id, lesson.id)}
                                    aria-label={`Delete lesson ${lesson.title}`}
                                    className="p-1.5 rounded-lg nx-text-muted hover:text-rose-400 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {isOwner && (
                        <div className="pt-2">
                          <button
                            type="button"
                            onClick={() => setLessonTargetModule(mod)}
                            className="inline-flex items-center gap-1.5 text-xs font-medium nx-text-accent hover:opacity-80 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Add another lesson</span>
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Create Module Modal */}
      {showModuleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-black/65 backdrop-blur-sm" onClick={() => setShowModuleModal(false)} />
          <form
            onSubmit={handleCreateModuleSubmit}
            className="relative z-10 w-full max-w-lg rounded-2xl nx-surface p-6 space-y-4 shadow-2xl nx-fade-in"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold nx-text-primary">New {path.shortTitle} Module</h2>
              <button
                type="button"
                onClick={() => setShowModuleModal(false)}
                className="p-1.5 nx-text-muted hover:nx-text-primary cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
              <span>Module Title</span>
              <input
                required
                autoFocus
                type="text"
                value={modTitle}
                onChange={(e) => setModTitle(e.target.value)}
                placeholder="e.g., Networking Fundamentals"
                className="w-full h-10 px-3 rounded-xl nx-input text-sm font-normal"
              />
            </label>

            <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
              <span>Description (optional)</span>
              <textarea
                rows={3}
                value={modDesc}
                onChange={(e) => setModDesc(e.target.value)}
                placeholder="What topics and skills will this module cover?"
                className="w-full p-3 rounded-xl nx-input text-sm font-normal resize-y"
              />
            </label>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowModuleModal(false)}
                className="px-4 py-2 rounded-xl nx-surface-elevated text-sm font-medium nx-text-secondary cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl text-[#0D1117] hover:brightness-105 text-sm font-semibold cursor-pointer"
                style={{ backgroundColor: path.accentHex }}
              >
                Create Module
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Lesson Modal */}
      {lessonTargetModule && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-black/65 backdrop-blur-sm" onClick={() => setLessonTargetModule(null)} />
          <form
            onSubmit={handleAddLessonSubmit}
            className="relative z-10 w-full max-w-lg rounded-2xl nx-surface p-6 space-y-4 shadow-2xl nx-fade-in"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs nx-text-muted">{lessonTargetModule.title}</p>
                <h2 className="text-xl font-bold nx-text-primary">Add Lesson</h2>
              </div>
              <button
                type="button"
                onClick={() => setLessonTargetModule(null)}
                className="p-1.5 nx-text-muted hover:nx-text-primary cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
              <span>Lesson Title</span>
              <input
                required
                autoFocus
                type="text"
                value={lessonTitle}
                onChange={(e) => setLessonTitle(e.target.value)}
                placeholder="e.g., OSI Model & TCP/IP"
                className="w-full h-10 px-3 rounded-xl nx-input text-sm font-normal"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
                <span>Level</span>
                <select
                  value={lessonLevel}
                  onChange={(e) => setLessonLevel(e.target.value as Lesson['level'])}
                  className="w-full h-10 px-3 rounded-xl nx-input text-sm font-normal"
                >
                  <option value="Foundation">Foundation</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Applied">Applied</option>
                </select>
              </label>

              <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
                <span>Est. Minutes</span>
                <input
                  type="number"
                  min={5}
                  max={300}
                  value={lessonDuration}
                  onChange={(e) => setLessonDuration(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl nx-input text-sm font-mono font-normal"
                />
              </label>
            </div>

            <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
              <span>Summary (optional)</span>
              <textarea
                rows={3}
                value={lessonSummary}
                onChange={(e) => setLessonSummary(e.target.value)}
                placeholder="Brief overview of what you want to learn in this lesson..."
                className="w-full p-3 rounded-xl nx-input text-sm font-normal resize-y"
              />
            </label>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setLessonTargetModule(null)}
                className="px-4 py-2 rounded-xl nx-surface-elevated text-sm font-medium nx-text-secondary cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl text-[#0D1117] hover:brightness-105 text-sm font-semibold cursor-pointer"
                style={{ backgroundColor: path.accentHex }}
              >
                Add Lesson
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
