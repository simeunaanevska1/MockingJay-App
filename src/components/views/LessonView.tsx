import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Circle,
  Copy,
  Download,
  ExternalLink,
  FlaskConical,
  NotebookPen,
  PlayCircle,
  Save,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { downloadTextFile } from '../../services/storage';
import type { LearningPath, Lesson, LessonUserState, Module } from '../../types/nexora';

interface LessonViewProps {
  lesson: Lesson;
  module: Module;
  path: LearningPath;
  prevLesson?: Lesson;
  nextLesson?: Lesson;
  progress?: LessonUserState;
  onBackToRoadmap: () => void;
  onOpenLesson: (lessonId: string) => void;
  onUpdateProgress: (lessonId: string, patch: Partial<LessonUserState>) => void;
  onSaveToNotesDatabase: (title: string, content: string, path: LearningPath, module: Module, lesson: Lesson) => void;
}

type LessonTab = 'lecture' | 'notes' | 'practice';

export function LessonView({
  lesson,
  module,
  path,
  prevLesson,
  nextLesson,
  progress,
  onBackToRoadmap,
  onOpenLesson,
  onUpdateProgress,
  onSaveToNotesDatabase,
}: LessonViewProps) {
  const { isOwner } = useAuth();
  const [tab, setTab] = useState<LessonTab>('lecture');
  const [notesDraft, setNotesDraft] = useState(progress?.notes ?? '');
  const [learnedDraft, setLearnedDraft] = useState(progress?.whatILearned ?? '');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  useEffect(() => {
    setNotesDraft(progress?.notes ?? '');
    setLearnedDraft(progress?.whatILearned ?? '');
    setTab('lecture');
    setSelectedAnswers({});
    setQuizSubmitted(false);
    setSavedNotice(null);
  }, [lesson.id]);

  const completed = Boolean(progress?.completed);
  const completedTaskIds = progress?.completedTaskIds ?? [];

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const flashNotice = (msg: string) => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(null), 2200);
  };

  const handleSaveNotes = () => {
    onUpdateProgress(lesson.id, { notes: notesDraft });
    flashNotice('Lesson notes saved');
  };

  const handleSyncToLibrary = () => {
    onUpdateProgress(lesson.id, { notes: notesDraft });
    onSaveToNotesDatabase(lesson.title, notesDraft || lesson.summary, path, module, lesson);
    flashNotice('Saved copy to My Notes library');
  };

  const handleSaveLearned = () => {
    onUpdateProgress(lesson.id, { whatILearned: learnedDraft });
    flashNotice('Summary saved');
  };

  const handleToggleTask = (taskId: string) => {
    const exists = completedTaskIds.includes(taskId);
    const next = exists
      ? completedTaskIds.filter((t) => t !== taskId)
      : [...completedTaskIds, taskId];
    onUpdateProgress(lesson.id, { completedTaskIds: next });
  };

  const handleSubmitQuiz = () => {
    setQuizSubmitted(true);
    const correct = lesson.quiz.filter((q, idx) => selectedAnswers[q.id] === q.correctIndex).length;
    onUpdateProgress(lesson.id, {
      quizScore: {
        correct,
        total: lesson.quiz.length,
        completedAt: new Date().toISOString().slice(0, 10),
      },
    });
  };

  const handleDownloadStudySheet = () => {
    const md = [
      `# ${lesson.title}`,
      `Path: ${path.title} | Module: ${module.title} | Level: ${lesson.level}`,
      '',
      '## Summary',
      lesson.summary,
      '',
      '## Objectives',
      ...lesson.objectives.map((o) => `- ${o}`),
      '',
      ...lesson.sections.flatMap((s) => [
        `## ${s.heading}`,
        s.body,
        ...(s.codeSnippet ? ['', `\`\`\`${s.codeSnippet.language}`, s.codeSnippet.code, '```'] : []),
        '',
      ]),
      '## My Notes',
      notesDraft || '_No personal notes yet._',
      '',
      '## What I Learned',
      learnedDraft || '_Add your reflection here._',
    ].join('\n');
    downloadTextFile(`${lesson.id}-study-sheet.md`, md);
  };

  const quizCorrectCount = lesson.quiz.filter((q) => selectedAnswers[q.id] === q.correctIndex).length;

  return (
    <div className="space-y-6 nx-fade-in">
      {/* Breadcrumb + completion toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToRoadmap}
          className="inline-flex items-center gap-2 text-sm font-medium nx-text-secondary hover:nx-text-primary cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>
            {path.shortTitle} · {module.title}
          </span>
        </button>

        <div className="flex items-center gap-3">
          {savedNotice && (
            <span className="text-xs font-medium nx-text-accent">{savedNotice}</span>
          )}
          {isOwner && (
            <button
              type="button"
              onClick={() => onUpdateProgress(lesson.id, { completed: !completed })}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                completed
                  ? 'bg-[#E5D854]/16 nx-text-gold border border-[#E5D854]/50'
                  : 'nx-btn-primary'
              }`}
            >
              {completed ? (
                <>
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>Completed</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>Mark as Complete</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Lesson Title Header */}
      <section className="nx-surface rounded-2xl p-6 sm:p-8 space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-xs nx-text-muted">
          <span style={{ color: path.accentHex }} className="font-medium">
            {path.title}
          </span>
          <span aria-hidden="true">·</span>
          <span>{module.title}</span>
          <span aria-hidden="true">·</span>
          <span>{lesson.level}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{lesson.durationMinutes} min</span>
        </div>
        <h1
          className="text-2xl sm:text-3xl font-bold tracking-tight nx-text-primary"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {lesson.title}
        </h1>
        <p className="text-sm sm:text-base nx-text-secondary max-w-3xl leading-relaxed">
          {lesson.summary}
        </p>

        {/* Three Main Tabs: Lecture / My Notes / Practice */}
        <div className="pt-2">
          <div
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#2C2C2E]/55"
            role="tablist"
            aria-label="Lesson workspace tabs"
          >
            {(
              [
                { id: 'lecture', label: 'Lecture', icon: BookOpen },
                { id: 'notes', label: 'My Notes', icon: NotebookPen },
                { id: 'practice', label: 'Practice', icon: FlaskConical },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'nx-btn-primary font-semibold'
                      : 'nx-text-secondary hover:nx-text-primary'
                  }`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Tab Content */}
      {tab === 'lecture' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <article className="xl:col-span-8 nx-surface rounded-2xl p-6 sm:p-8 space-y-7">
            <div className="space-y-2.5">
              <h2 className="text-lg font-bold nx-text-primary">Learning Objectives</h2>
              <ul className="space-y-2">
                {lesson.objectives.map((obj) => (
                  <li key={obj} className="text-sm nx-text-secondary flex items-start gap-2.5">
                    <span
                      className="w-1.5 h-1.5 rounded-full mt-2 shrink-0"
                      style={{ backgroundColor: path.accentHex }}
                    />
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </div>

            {lesson.sections.map((section) => (
              <div key={section.heading} className="space-y-3 border-t nx-divider pt-6">
                <h2 className="text-lg font-bold nx-text-primary">{section.heading}</h2>
                <p className="text-[15px] nx-text-secondary leading-relaxed">{section.body}</p>
                {section.codeSnippet && (
                  <div className="rounded-xl overflow-hidden border border-[#2C2C2E] bg-[#121212]">
                    <div className="flex items-center justify-between px-4 py-2 border-b border-[#2C2C2E] text-xs text-[#A1A1AA]">
                      <span>{section.codeSnippet.caption || section.codeSnippet.language}</span>
                      <button
                        type="button"
                        onClick={() => handleCopy(section.heading, section.codeSnippet!.code)}
                        className="inline-flex items-center gap-1 hover:text-[#F4F4F5] cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{copiedId === section.heading ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <pre className="p-4 text-xs sm:text-sm font-mono text-[#F4F4F5] overflow-x-auto leading-relaxed">
                      <code>{section.codeSnippet.code}</code>
                    </pre>
                  </div>
                )}
              </div>
            ))}

            {/* Visual Flow Diagram */}
            {lesson.diagram && (
              <div className="space-y-4 border-t nx-divider pt-6">
                <h2 className="text-lg font-bold nx-text-primary">{lesson.diagram.title}</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {lesson.diagram.nodes.map((node, idx) => (
                    <div
                      key={node.label}
                      className="rounded-xl p-4 nx-surface-elevated space-y-1 relative"
                    >
                      <div className="text-xs font-mono tabular-nums" style={{ color: path.accentHex }}>
                        Step {idx + 1}
                      </div>
                      <div className="text-sm font-semibold nx-text-primary">{node.label}</div>
                      <div className="text-xs nx-text-muted leading-snug">{node.detail}</div>
                    </div>
                  ))}
                </div>
                <p className="text-xs nx-text-muted">{lesson.diagram.caption}</p>
              </div>
            )}
          </article>

          {/* Right Sidebar Materials */}
          <aside className="xl:col-span-4 space-y-5">
            {lesson.videoTutorial && (
              <div className="nx-surface rounded-2xl p-5 space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold nx-text-primary">
                  <PlayCircle className="w-4 h-4 nx-text-gold" aria-hidden="true" />
                  <span>Video Reference</span>
                </div>
                <div className="rounded-xl p-4 bg-[#121212] border border-[#2C2C2E] space-y-1.5">
                  <p className="text-sm font-medium text-[#F4F4F5]">{lesson.videoTutorial.title}</p>
                  <p className="text-xs text-[#A1A1AA]">
                    {lesson.videoTutorial.channel} · {lesson.videoTutorial.duration}
                  </p>
                  <a
                    href={lesson.videoTutorial.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 pt-2 text-xs font-medium text-[#E5D854] hover:underline"
                  >
                    <span>Open external resource</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            )}

            <div className="nx-surface rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-semibold nx-text-primary">Study Materials</h3>
              <button
                type="button"
                onClick={handleDownloadStudySheet}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#DD8B26]/14 hover:bg-[#DD8B26]/24 text-sm font-medium nx-text-accent transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Download Study Sheet</span>
              </button>
              <div className="divide-y nx-divider pt-1">
                {lesson.externalTutorials.map((link) => (
                  <a
                    key={link.label}
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="py-2.5 flex items-center justify-between gap-2 text-sm nx-text-secondary hover:nx-text-primary transition-colors"
                  >
                    <span className="truncate">{link.label}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0 nx-text-muted" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>
          </aside>
        </div>
      )}

      {tab === 'notes' && (
        <section className="nx-surface rounded-2xl p-6 sm:p-8 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold nx-text-primary">Personal Lesson Notes</h2>
              <p className="text-xs nx-text-muted mt-0.5">
                Record commands, explanations, edge cases, and links specific to this lesson.
              </p>
            </div>
            {isOwner && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSyncToLibrary}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl nx-surface-elevated hover:border-[#DD8B26]/70 text-xs font-medium nx-text-primary cursor-pointer"
                >
                  <NotebookPen className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy to My Notes</span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveNotes}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl nx-btn-primary text-xs font-semibold cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Save Notes</span>
                </button>
              </div>
            )}
          </div>

          <textarea
            value={notesDraft}
            readOnly={!isOwner}
            onChange={(e) => isOwner && setNotesDraft(e.target.value)}
            rows={12}
            placeholder={isOwner ? 'Write your explanations, key commands, troubleshooting clues, and questions here...' : 'No notes published for this lesson yet.'}
            className="w-full p-4 rounded-xl nx-input text-sm leading-relaxed font-mono resize-y"
          />
        </section>
      )}

      {tab === 'practice' && (
        <div className="space-y-6">
          {/* Lab Tasks Checklist */}
          <section className="nx-surface rounded-2xl p-6 sm:p-8 space-y-4">
            <h2 className="text-lg font-bold nx-text-primary">Hands-On Lab Tasks</h2>
            {lesson.practiceTasks.length === 0 ? (
              <p className="text-sm nx-text-muted">No lab tasks added to this lesson yet.</p>
            ) : (
            <div className="divide-y nx-divider">
              {lesson.practiceTasks.map((task) => {
                const done = completedTaskIds.includes(task.id);
                return (
                  <div key={task.id} className="py-4 flex items-start gap-3.5">
                    <button
                      type="button"
                      disabled={!isOwner}
                      onClick={() => isOwner && handleToggleTask(task.id)}
                      aria-label={`Toggle task ${task.title}`}
                      className={`mt-0.5 shrink-0 ${isOwner ? 'cursor-pointer' : 'cursor-default'}`}
                    >
                      {done ? (
                        <span className="w-5 h-5 rounded-full bg-[#E5D854] text-[#121212] flex items-center justify-center">
                          <Check className="w-3.5 h-3.5 stroke-[2.75]" />
                        </span>
                      ) : (
                        <Circle className={`w-5 h-5 nx-text-muted ${isOwner ? 'hover:text-[#DD8B26]' : ''}`} />
                      )}
                    </button>
                    <div className="space-y-2 flex-1 min-w-0">
                      <p className={`text-sm font-semibold ${done ? 'nx-text-muted line-through' : 'nx-text-primary'}`}>
                        {task.title}
                      </p>
                      <p className="text-sm nx-text-secondary">{task.instructions}</p>
                      {task.commandHint && (
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#121212] border border-[#2C2C2E] text-xs font-mono text-[#F4F4F5] max-w-full overflow-x-auto">
                          <code>{task.commandHint}</code>
                          <button
                            type="button"
                            onClick={() => handleCopy(task.id, task.commandHint!)}
                            className="text-[#A1A1AA] hover:text-[#F4F4F5] shrink-0 cursor-pointer"
                            aria-label="Copy command hint"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            )}
          </section>

          {/* Technical Challenge */}
          <section className="nx-surface rounded-2xl p-6 sm:p-8 space-y-2">
            <h2 className="text-lg font-bold nx-text-primary">Technical Challenge</h2>
            <p className="text-sm sm:text-[15px] nx-text-secondary leading-relaxed">
              {lesson.challengePrompt}
            </p>
          </section>

          {/* Interactive Quiz */}
          <section className="nx-surface rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-lg font-bold nx-text-primary">Knowledge Check Quiz</h2>
              {quizSubmitted && (
                <span className="text-sm font-mono font-semibold nx-text-gold tabular-nums">
                  Score: {quizCorrectCount}/{lesson.quiz.length}
                </span>
              )}
            </div>

            {lesson.quiz.length === 0 ? (
              <p className="text-sm nx-text-muted">No quiz questions added to this lesson yet.</p>
            ) : (
            <>
            <div className="space-y-6">
              {lesson.quiz.map((q, qIdx) => {
                const chosen = selectedAnswers[q.id];
                return (
                  <div key={q.id} className="space-y-3">
                    <p className="text-sm font-semibold nx-text-primary">
                      {qIdx + 1}. {q.question}
                    </p>
                    <div className="grid grid-cols-1 gap-2">
                      {q.options.map((opt, oIdx) => {
                        const isPicked = chosen === oIdx;
                        const isRight = oIdx === q.correctIndex;
                        let styleClass = 'nx-surface-elevated nx-text-secondary hover:border-[#DD8B26]/65';
                        if (quizSubmitted) {
                          if (isRight) styleClass = 'bg-[#E5D854]/16 border border-[#E5D854]/60 nx-text-primary';
                          else if (isPicked) styleClass = 'bg-[#B22626]/20 border border-[#B22626]/70 nx-text-primary';
                        } else if (isPicked) {
                          styleClass = 'bg-[#DD8B26]/16 border border-[#DD8B26] nx-text-primary';
                        }
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => {
                              if (!quizSubmitted) {
                                setSelectedAnswers((prev) => ({ ...prev, [q.id]: oIdx }));
                              }
                            }}
                            className={`text-left px-4 py-3 rounded-xl text-sm transition-colors cursor-pointer ${styleClass}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {quizSubmitted && (
                      <p className="text-xs nx-text-secondary pt-1">{q.explanation}</p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex items-center gap-3 pt-2">
              {!quizSubmitted ? (
                <button
                  type="button"
                  onClick={handleSubmitQuiz}
                  disabled={Object.keys(selectedAnswers).length < lesson.quiz.length}
                  className="px-5 py-2.5 rounded-xl nx-btn-primary disabled:opacity-45 text-sm font-semibold transition-all cursor-pointer disabled:cursor-not-allowed"
                >
                  Check Answers
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAnswers({});
                    setQuizSubmitted(false);
                  }}
                  className="px-4 py-2 rounded-xl nx-surface-elevated text-sm font-medium nx-text-primary cursor-pointer"
                >
                  Retake Quiz
                </button>
              )}
            </div>
            </>
            )}
          </section>
        </div>
      )}

      {/* Always-accessible "What I Learned" Reflection Section */}
      <section className="nx-surface rounded-2xl p-6 sm:p-8 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold nx-text-primary">What I Learned</h2>
            <p className="text-xs nx-text-muted mt-0.5">
              Summarize the most important concepts in your own words to lock in understanding.
            </p>
          </div>
          {isOwner && (
            <button
              type="button"
              onClick={handleSaveLearned}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#DD8B26]/14 hover:bg-[#DD8B26]/24 text-xs font-semibold nx-text-accent cursor-pointer whitespace-nowrap shrink-0"
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Save Summary</span>
            </button>
          )}
        </div>
        <textarea
          value={learnedDraft}
          readOnly={!isOwner}
          onChange={(e) => isOwner && setLearnedDraft(e.target.value)}
          rows={3}
          placeholder={isOwner ? 'Three key takeaways I now understand from this lesson...' : 'No summary published yet.'}
          className="w-full p-4 rounded-xl nx-input text-sm leading-relaxed resize-y"
        />
      </section>

      {/* Previous / Next Lesson Navigation */}
      <div className="flex items-center justify-between gap-4 pt-2">
        {prevLesson ? (
          <button
            type="button"
            onClick={() => onOpenLesson(prevLesson.id)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl nx-surface text-sm font-medium nx-text-secondary hover:nx-text-primary cursor-pointer min-w-0"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{prevLesson.title}</span>
          </button>
        ) : (
          <span />
        )}

        {nextLesson && (
          <button
            type="button"
            onClick={() => onOpenLesson(nextLesson.id)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl nx-btn-primary text-sm font-semibold cursor-pointer min-w-0"
          >
            <span className="truncate">{nextLesson.title}</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
