import { useEffect, useMemo, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { LandingView } from './components/views/LandingView';
import { DashboardView } from './components/views/DashboardView';
import { LearningPathsView } from './components/views/LearningPathsView';
import { RoadmapView } from './components/views/RoadmapView';
import { LessonView } from './components/views/LessonView';
import { NotesView } from './components/views/NotesView';
import { ResourcesView } from './components/views/ResourcesView';
import { ProjectsView } from './components/views/ProjectsView';
import { BookmarksView } from './components/views/BookmarksView';
import { ToolsView } from './components/views/ToolsView';
import { AboutView } from './components/views/AboutView';
import { SettingsView } from './components/views/SettingsView';
import { SEED_STATE } from './data/seedData';
import { clearNexoraState, loadNexoraState, saveNexoraState } from './services/storage';
import {
  findLessonContext,
  generateId,
  getGlobalProgress,
  getPathById,
} from './utils/progress';
import type {
  BookmarkItem,
  CommandSnippet,
  FlashcardItem,
  GlossaryTerm,
  JournalEntry,
  LearningPath,
  Lesson,
  LessonUserState,
  Module,
  NexoraState,
  NoteCategory,
  NoteItem,
  PathId,
  ProjectItem,
  ResourceItem,
  StudyGoal,
  ToolsTab,
  UserProfile,
  ViewRoute,
} from './types/nexora';

export default function App() {
  const [state, setState] = useState<NexoraState>(() => loadNexoraState(SEED_STATE));
  const [activeView, setActiveView] = useState<ViewRoute>('dashboard');
  const [activeToolsTab, setActiveToolsTab] = useState<ToolsTab>('stats');
  const [selectedPathId, setSelectedPathId] = useState<PathId>('cybersecurity');
  const [selectedLessonId, setSelectedLessonId] = useState<string>('cyb-net-3');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  // Persist workspace locally in the browser
  useEffect(() => {
    saveNexoraState(state);
  }, [state]);

  // Sync Tailwind v4 dark class with theme setting
  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
  }, [state.settings.theme]);

  // Global keyboard shortcut (Ctrl/Cmd + K) for search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const globalProgress = useMemo(
    () => getGlobalProgress(state.lessonProgress, state.pathModules),
    [state.lessonProgress, state.pathModules]
  );

  const navigate = (view: ViewRoute, toolsTab?: ToolsTab) => {
    setActiveView(view);
    if (toolsTab) setActiveToolsTab(toolsTab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openPath = (pathId: PathId) => {
    setSelectedPathId(pathId);
    navigate('roadmap');
  };

  const openLesson = (lessonId: string) => {
    const ctx = findLessonContext(lessonId, state.pathModules);
    if (!ctx) return;
    setSelectedPathId(ctx.path.id);
    setSelectedLessonId(lessonId);

    setState((prev) => {
      const existing = prev.lessonProgress[lessonId] ?? {
        completed: false,
        notes: '',
        whatILearned: '',
        completedTaskIds: [],
      };
      const filteredActivity = prev.recentActivity.filter(
        (a) => !(a.kind === 'lesson' && a.targetId === lessonId)
      );
      return {
        ...prev,
        lastVisitedLessonId: lessonId,
        lessonProgress: {
          ...prev.lessonProgress,
          [lessonId]: {
            ...existing,
            lastAccessedAt: new Date().toISOString(),
          },
        },
        recentActivity: [
          {
            id: generateId('act'),
            kind: 'lesson' as const,
            targetId: lessonId,
            title: ctx.lesson.title,
            subtitle: `${ctx.path.shortTitle} · ${ctx.module.title}`,
            timestamp: 'Just now',
          },
          ...filteredActivity,
        ].slice(0, 8),
      };
    });

    navigate('lesson');
  };

  const updateLessonProgress = (lessonId: string, patch: Partial<LessonUserState>) => {
    setState((prev) => {
      const existing: LessonUserState = prev.lessonProgress[lessonId] ?? {
        completed: false,
        notes: '',
        whatILearned: '',
        completedTaskIds: [],
      };
      return {
        ...prev,
        lessonProgress: {
          ...prev.lessonProgress,
          [lessonId]: { ...existing, ...patch },
        },
      };
    });
  };

  const toggleLessonComplete = (lessonId: string) => {
    const cur = Boolean(state.lessonProgress[lessonId]?.completed);
    updateLessonProgress(lessonId, { completed: !cur });
  };

  const logStudyMinutes = (minutes: number) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        todayMinutesLogged: prev.settings.todayMinutesLogged + minutes,
        weeklyMinutes: prev.settings.weeklyMinutes.map((w, i, arr) =>
          i === arr.length - 1 ? { ...w, minutes: w.minutes + minutes } : w
        ),
      },
    }));
  };

  const saveNote = (note: NoteItem) => {
    setState((prev) => {
      const exists = prev.notes.some((n) => n.id === note.id);
      const nextNotes = exists
        ? prev.notes.map((n) => (n.id === note.id ? note : n))
        : [note, ...prev.notes];
      return {
        ...prev,
        notes: nextNotes,
        recentActivity: [
          {
            id: generateId('act'),
            kind: 'note' as const,
            targetId: note.id,
            title: note.title,
            subtitle: `Notes · ${note.category}`,
            timestamp: 'Just now',
          },
          ...prev.recentActivity.filter((a) => !(a.kind === 'note' && a.targetId === note.id)),
        ].slice(0, 8),
      };
    });
  };

  const deleteNote = (id: string) => {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== id),
    }));
  };

  const saveLessonNoteToLibrary = (
    title: string,
    content: string,
    path: LearningPath,
    module: Module,
    lesson: Lesson
  ) => {
    const categoryMap: Record<PathId, NoteCategory> = {
      cybersecurity: 'Cybersecurity',
      cloud: 'Cloud Computing',
      devops: 'Docker and Kubernetes',
      programming: 'Programming',
    };
    const today = new Date().toISOString().slice(0, 10);
    saveNote({
      id: generateId('note'),
      title: `${title} — Lesson Notes`,
      category: categoryMap[path.id],
      description: `Captured from ${path.shortTitle} · ${module.title}`,
      content,
      links: lesson.externalTutorials.slice(0, 1).map((l) => ({ label: l.label, url: l.url })),
      linkedPathId: path.id,
      linkedModuleId: module.id,
      linkedLessonId: lesson.id,
      createdAt: today,
      updatedAt: today,
    });
  };

  const addResource = (res: ResourceItem) => {
    setState((prev) => ({
      ...prev,
      resources: [res, ...prev.resources],
      recentActivity: [
        {
          id: generateId('act'),
          kind: 'resource' as const,
          targetId: res.id,
          title: res.title,
          subtitle: `${res.type} · ${res.category}`,
          timestamp: 'Just now',
        },
        ...prev.recentActivity,
      ].slice(0, 8),
    }));
  };

  const toggleResourceBookmark = (id: string) => {
    setState((prev) => ({
      ...prev,
      resources: prev.resources.map((r) =>
        r.id === id ? { ...r, bookmarked: !r.bookmarked } : r
      ),
    }));
  };

  const deleteResource = (id: string) => {
    setState((prev) => ({
      ...prev,
      resources: prev.resources.filter((r) => r.id !== id),
    }));
  };

  const saveProject = (proj: ProjectItem) => {
    setState((prev) => {
      const exists = prev.projects.some((p) => p.id === proj.id);
      return {
        ...prev,
        projects: exists
          ? prev.projects.map((p) => (p.id === proj.id ? proj : p))
          : [proj, ...prev.projects],
      };
    });
  };

  const deleteProject = (id: string) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== id),
    }));
  };

  const saveBookmark = (bm: BookmarkItem) => {
    setState((prev) => {
      const exists = prev.bookmarks.some((b) => b.id === bm.id);
      return {
        ...prev,
        bookmarks: exists
          ? prev.bookmarks.map((b) => (b.id === bm.id ? bm : b))
          : [bm, ...prev.bookmarks],
      };
    });
  };

  const deleteBookmark = (id: string) => {
    setState((prev) => ({
      ...prev,
      bookmarks: prev.bookmarks.filter((b) => b.id !== id),
    }));
  };

  const addCollection = (name: string) => {
    setState((prev) =>
      prev.collections.includes(name)
        ? prev
        : { ...prev, collections: [...prev.collections, name] }
    );
  };

  const createModule = (pathId: PathId, mod: Module) => {
    setState((prev) => ({
      ...prev,
      pathModules: {
        ...prev.pathModules,
        [pathId]: [...(prev.pathModules[pathId] ?? []), mod],
      },
    }));
  };

  const deleteModule = (pathId: PathId, moduleId: string) => {
    setState((prev) => {
      const remaining = (prev.pathModules[pathId] ?? []).filter((m) => m.id !== moduleId);
      const removedLessonIds = new Set(
        (prev.pathModules[pathId] ?? [])
          .find((m) => m.id === moduleId)
          ?.lessons.map((l) => l.id) ?? []
      );
      const nextProgress = { ...prev.lessonProgress };
      for (const lid of removedLessonIds) {
        delete nextProgress[lid];
      }
      return {
        ...prev,
        pathModules: {
          ...prev.pathModules,
          [pathId]: remaining.map((m, idx) => ({ ...m, order: idx + 1 })),
        },
        lessonProgress: nextProgress,
        lastVisitedLessonId:
          prev.lastVisitedLessonId && removedLessonIds.has(prev.lastVisitedLessonId)
            ? undefined
            : prev.lastVisitedLessonId,
      };
    });
  };

  const addLesson = (pathId: PathId, moduleId: string, lesson: Lesson) => {
    setState((prev) => ({
      ...prev,
      pathModules: {
        ...prev.pathModules,
        [pathId]: (prev.pathModules[pathId] ?? []).map((m) =>
          m.id === moduleId ? { ...m, lessons: [...m.lessons, lesson] } : m
        ),
      },
    }));
  };

  const deleteLesson = (pathId: PathId, moduleId: string, lessonId: string) => {
    setState((prev) => {
      const nextProgress = { ...prev.lessonProgress };
      delete nextProgress[lessonId];
      return {
        ...prev,
        pathModules: {
          ...prev.pathModules,
          [pathId]: (prev.pathModules[pathId] ?? []).map((m) =>
            m.id === moduleId
              ? { ...m, lessons: m.lessons.filter((l) => l.id !== lessonId) }
              : m
          ),
        },
        lessonProgress: nextProgress,
        lastVisitedLessonId:
          prev.lastVisitedLessonId === lessonId ? undefined : prev.lastVisitedLessonId,
      };
    });
  };

  const handleToggleTheme = () => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        theme: prev.settings.theme === 'dark' ? 'light' : 'dark',
      },
    }));
  };

  const activePath = getPathById(selectedPathId);
  const activeLessonCtx = findLessonContext(selectedLessonId, state.pathModules);

  return (
    <div className="min-h-screen flex">
      <Sidebar
        activeView={activeView}
        activeToolsTab={activeToolsTab}
        onNavigate={navigate}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        overallPercent={globalProgress.percent}
        dueFlashcardsCount={state.flashcards.filter((f) => !f.mastered).length}
        activeGoalsCount={state.goals.filter((g) => !g.completed).length}
      />

      <div className="flex-1 flex flex-col min-w-0 lg:pl-[256px]">
        <TopBar
          theme={state.settings.theme}
          onToggleTheme={handleToggleTheme}
          onOpenSearch={() => setSearchOpen(true)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onNavigate={navigate}
          avatarUrl={state.profile.avatarUrl}
          userName={state.profile.name}
        />

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 py-8 space-y-6">
          {activeView === 'home' && (
            <LandingView
              state={state}
              theme={state.settings.theme}
              onNavigate={navigate}
              onOpenPath={openPath}
            />
          )}

          {activeView === 'dashboard' && (
            <DashboardView
              state={state}
              onOpenPath={openPath}
              onOpenLesson={openLesson}
              onNavigate={navigate}
              onLogStudyMinutes={logStudyMinutes}
            />
          )}

          {activeView === 'paths' && (
            <LearningPathsView
              pathModules={state.pathModules}
              lessonProgress={state.lessonProgress}
              onOpenPath={openPath}
            />
          )}

          {activeView === 'roadmap' && activePath && (
            <RoadmapView
              path={activePath}
              modules={state.pathModules[activePath.id] ?? []}
              lessonProgress={state.lessonProgress}
              onBack={() => navigate('paths')}
              onOpenLesson={openLesson}
              onToggleLessonComplete={toggleLessonComplete}
              onCreateModule={(mod) => createModule(activePath.id, mod)}
              onDeleteModule={(moduleId) => deleteModule(activePath.id, moduleId)}
              onAddLesson={(moduleId, lesson) => addLesson(activePath.id, moduleId, lesson)}
              onDeleteLesson={(moduleId, lessonId) =>
                deleteLesson(activePath.id, moduleId, lessonId)
              }
            />
          )}

          {activeView === 'lesson' && activeLessonCtx && (
            <LessonView
              lesson={activeLessonCtx.lesson}
              module={activeLessonCtx.module}
              path={activeLessonCtx.path}
              prevLesson={activeLessonCtx.prev}
              nextLesson={activeLessonCtx.next}
              progress={state.lessonProgress[activeLessonCtx.lesson.id]}
              onBackToRoadmap={() => openPath(activeLessonCtx.path.id)}
              onOpenLesson={openLesson}
              onUpdateProgress={updateLessonProgress}
              onSaveToNotesDatabase={saveLessonNoteToLibrary}
            />
          )}

          {activeView === 'notes' && (
            <NotesView
              notes={state.notes}
              pathModules={state.pathModules}
              onSaveNote={saveNote}
              onDeleteNote={deleteNote}
              onOpenLesson={openLesson}
            />
          )}

          {activeView === 'resources' && (
            <ResourcesView
              resources={state.resources}
              onAddResource={addResource}
              onDeleteResource={deleteResource}
              onToggleBookmark={toggleResourceBookmark}
            />
          )}

          {activeView === 'projects' && (
            <ProjectsView
              projects={state.projects}
              onSaveProject={saveProject}
              onDeleteProject={deleteProject}
            />
          )}

          {activeView === 'bookmarks' && (
            <BookmarksView
              bookmarks={state.bookmarks}
              collections={state.collections}
              onSaveBookmark={saveBookmark}
              onDeleteBookmark={deleteBookmark}
              onAddCollection={addCollection}
            />
          )}

          {activeView === 'tools' && (
            <ToolsView
              activeTab={activeToolsTab}
              state={state}
              onAddJournal={(entry: JournalEntry) =>
                setState((prev) => ({ ...prev, journal: [entry, ...prev.journal] }))
              }
              onDeleteJournal={(id) =>
                setState((prev) => ({
                  ...prev,
                  journal: prev.journal.filter((j) => j.id !== id),
                }))
              }
              onAddGlossary={(term: GlossaryTerm) =>
                setState((prev) => ({ ...prev, glossary: [term, ...prev.glossary] }))
              }
              onDeleteGlossary={(id) =>
                setState((prev) => ({
                  ...prev,
                  glossary: prev.glossary.filter((g) => g.id !== id),
                }))
              }
              onAddCommand={(cmd: CommandSnippet) =>
                setState((prev) => ({ ...prev, commands: [cmd, ...prev.commands] }))
              }
              onDeleteCommand={(id) =>
                setState((prev) => ({
                  ...prev,
                  commands: prev.commands.filter((c) => c.id !== id),
                }))
              }
              onAddFlashcard={(card: FlashcardItem) =>
                setState((prev) => ({ ...prev, flashcards: [...prev.flashcards, card] }))
              }
              onToggleFlashcardMastered={(id) =>
                setState((prev) => ({
                  ...prev,
                  flashcards: prev.flashcards.map((f) =>
                    f.id === id ? { ...f, mastered: !f.mastered } : f
                  ),
                }))
              }
              onDeleteFlashcard={(id) =>
                setState((prev) => ({
                  ...prev,
                  flashcards: prev.flashcards.filter((f) => f.id !== id),
                }))
              }
              onAddGoal={(goal: StudyGoal) =>
                setState((prev) => ({ ...prev, goals: [goal, ...prev.goals] }))
              }
              onUpdateGoal={(id, patch) =>
                setState((prev) => ({
                  ...prev,
                  goals: prev.goals.map((g) => (g.id === id ? { ...g, ...patch } : g)),
                }))
              }
              onDeleteGoal={(id) =>
                setState((prev) => ({
                  ...prev,
                  goals: prev.goals.filter((g) => g.id !== id),
                }))
              }
            />
          )}

          {activeView === 'about' && (
            <AboutView
              profile={state.profile}
              projects={state.projects}
              goals={state.goals}
              onSaveProfile={(profile: UserProfile) =>
                setState((prev) => ({ ...prev, profile }))
              }
            />
          )}

          {activeView === 'settings' && (
            <SettingsView
              state={state}
              onUpdateTheme={(theme) =>
                setState((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, theme },
                }))
              }
              onUpdateDailyGoal={(dailyGoalMinutes) =>
                setState((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, dailyGoalMinutes },
                }))
              }
              onImportState={(incoming) =>
                setState({
                  ...SEED_STATE,
                  ...incoming,
                  pathModules: { ...SEED_STATE.pathModules, ...(incoming.pathModules ?? {}) },
                  settings: { ...SEED_STATE.settings, ...(incoming.settings ?? {}) },
                  profile: { ...SEED_STATE.profile, ...(incoming.profile ?? {}) },
                })
              }
              onResetState={() => {
                clearNexoraState();
                setState(SEED_STATE);
              }}
            />
          )}
        </main>

        <footer className="px-6 lg:px-10 py-5 border-t nx-divider text-xs nx-text-muted flex flex-col sm:flex-row items-center justify-between gap-2 max-w-[1280px] w-full mx-auto">
          <span>Mockingjay · Personal Learning &amp; Knowledge Hub</span>
          <span>Saved locally in this browser</span>
        </footer>
      </div>

      <GlobalSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        state={state}
        onSelectLesson={openLesson}
        onNavigate={navigate}
      />
    </div>
  );
}
