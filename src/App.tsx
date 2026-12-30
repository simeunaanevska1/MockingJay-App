import { useEffect, useMemo, useRef, useState } from 'react';
import { CloudUpload } from 'lucide-react';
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
import { useAuth } from './contexts/AuthContext';
import { SEED_STATE } from './data/seedData';
import {
  deleteBookmarkDoc,
  deleteCommandDoc,
  deleteFlashcardDoc,
  deleteGlossaryDoc,
  deleteGoalDoc,
  deleteJournalDoc,
  deleteModuleDoc,
  deleteNoteDoc,
  deleteProjectDoc,
  deleteResourceDoc,
  loadCloudWorkspace,
  pushFullStateToCloud,
  saveBookmarkDoc,
  saveCommandDoc,
  saveFlashcardDoc,
  saveGlossaryDoc,
  saveGoalDoc,
  saveJournalDoc,
  saveModuleDoc,
  saveNoteDoc,
  saveProgressDoc,
  saveProjectDoc,
  saveResourceDoc,
  saveWorkspaceMeta,
} from './services/firestoreSync';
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

const THEME_PREF_KEY = 'mockingjay_theme_pref';

export default function App() {
  const { user, authReady, isOwner } = useAuth();
  const [state, setState] = useState<NexoraState>(() => loadNexoraState(SEED_STATE));
  const [localTheme, setLocalTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem(THEME_PREF_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // ignore
    }
    return state.settings.theme;
  });
  const [cloudReady, setCloudReady] = useState(false);
  const [cloudInitialized, setCloudInitialized] = useState(false);
  const [publishingCloud, setPublishingCloud] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<ViewRoute>('dashboard');
  const [activeToolsTab, setActiveToolsTab] = useState<ToolsTab>('stats');
  const [selectedPathId, setSelectedPathId] = useState<PathId>('cybersecurity');
  const [selectedLessonId, setSelectedLessonId] = useState<string>('cyb-net-3');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const loadedForRef = useRef<string | null>(null);

  const showNotice = (msg: string) => {
    setSyncNotice(msg);
    setTimeout(() => setSyncNotice(null), 2800);
  };

  // Load workspace from Firestore once Auth readiness resolves (and refresh when owner logs in/out)
  useEffect(() => {
    if (!authReady) return;
    const key = isOwner ? `owner:${user?.uid}` : 'visitor';
    if (loadedForRef.current === key) return;
    loadedForRef.current = key;

    let cancelled = false;
    (async () => {
      try {
        const localFallback = isOwner ? loadNexoraState(SEED_STATE) : SEED_STATE;
        const { state: cloudState, metaExists } = await loadCloudWorkspace(localFallback);
        if (cancelled) return;
        setCloudInitialized(metaExists);
        if (metaExists) {
          setState(cloudState);
          if (isOwner) {
            saveNexoraState(cloudState);
          }
        } else {
          setState(isOwner ? localFallback : SEED_STATE);
        }
      } catch (err) {
        console.error('Failed to load cloud workspace:', err);
        if (!cancelled) {
          setState(isOwner ? loadNexoraState(SEED_STATE) : SEED_STATE);
        }
      } finally {
        if (!cancelled) setCloudReady(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authReady, isOwner, user?.uid]);

  // Keep owner's browser cache warm (visitors never overwrite localStorage with seed/cloud data)
  useEffect(() => {
    if (isOwner && cloudReady) {
      saveNexoraState(state);
    }
  }, [state, isOwner, cloudReady]);

  // Sync Tailwind v4 dark class with effective theme setting
  const activeTheme = isOwner ? state.settings.theme : localTheme;
  useEffect(() => {
    const root = document.documentElement;
    if (activeTheme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem(THEME_PREF_KEY, activeTheme);
    } catch {
      // ignore
    }
  }, [activeTheme]);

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

  const requireOwnerUid = (): string | null => {
    if (!isOwner || !user) return null;
    return user.uid;
  };

  const persistMeta = (nextState: NexoraState) => {
    const uid = requireOwnerUid();
    if (!uid || !cloudInitialized) return;
    void saveWorkspaceMeta(nextState, uid).catch(() => {
      showNotice('Could not sync settings to cloud.');
    });
  };

  const handlePublishToCloud = async () => {
    const uid = requireOwnerUid();
    if (!uid || publishingCloud) return;
    setPublishingCloud(true);
    try {
      await pushFullStateToCloud(state, uid);
      setCloudInitialized(true);
      showNotice('Workspace published to cloud. Visitors now see your read-only hub.');
    } catch {
      showNotice('Failed to publish workspace to cloud.');
    } finally {
      setPublishingCloud(false);
    }
  };

  const openLesson = (lessonId: string) => {
    const ctx = findLessonContext(lessonId, state.pathModules);
    if (!ctx) return;
    setSelectedPathId(ctx.path.id);
    setSelectedLessonId(lessonId);

    const uid = requireOwnerUid();
    if (uid) {
      const existing = state.lessonProgress[lessonId] ?? {
        completed: false,
        notes: '',
        whatILearned: '',
        completedTaskIds: [],
      };
      const updatedProg: LessonUserState = {
        ...existing,
        lastAccessedAt: new Date().toISOString(),
      };
      const filteredActivity = state.recentActivity.filter(
        (a) => !(a.kind === 'lesson' && a.targetId === lessonId)
      );
      const nextState: NexoraState = {
        ...state,
        lastVisitedLessonId: lessonId,
        lessonProgress: {
          ...state.lessonProgress,
          [lessonId]: updatedProg,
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
      setState(nextState);
      if (cloudInitialized) {
        void saveProgressDoc(lessonId, updatedProg, uid);
        void saveWorkspaceMeta(nextState, uid);
      }
    }
    navigate('lesson');
  };

  const updateLessonProgress = (lessonId: string, patch: Partial<LessonUserState>) => {
    const uid = requireOwnerUid();
    if (!uid) return;
    const existing: LessonUserState = state.lessonProgress[lessonId] ?? {
      completed: false,
      notes: '',
      whatILearned: '',
      completedTaskIds: [],
    };
    const nextProg: LessonUserState = { ...existing, ...patch };
    setState((prev) => ({
      ...prev,
      lessonProgress: {
        ...prev.lessonProgress,
        [lessonId]: nextProg,
      },
    }));
    if (cloudInitialized) {
      void saveProgressDoc(lessonId, nextProg, uid);
    }
  };

  const toggleLessonComplete = (lessonId: string) => {
    const cur = Boolean(state.lessonProgress[lessonId]?.completed);
    updateLessonProgress(lessonId, { completed: !cur });
  };

  const logStudyMinutes = (minutes: number) => {
    const uid = requireOwnerUid();
    if (!uid) return;
    const updatedWeekly = state.settings.weeklyMinutes.map((w, i, arr) =>
      i === arr.length - 1 ? { ...w, minutes: w.minutes + minutes } : w
    );
    const nextState: NexoraState = {
      ...state,
      settings: {
        ...state.settings,
        todayMinutesLogged: state.settings.todayMinutesLogged + minutes,
        weeklyMinutes: updatedWeekly,
      },
    };
    setState(nextState);
    persistMeta(nextState);
  };

  const saveNote = (note: NoteItem) => {
    const uid = requireOwnerUid();
    if (!uid) return;
    const exists = state.notes.some((n) => n.id === note.id);
    const nextNotes = exists
      ? state.notes.map((n) => (n.id === note.id ? note : n))
      : [note, ...state.notes];
    const nextState: NexoraState = {
      ...state,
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
        ...state.recentActivity.filter((a) => !(a.kind === 'note' && a.targetId === note.id)),
      ].slice(0, 8),
    };
    setState(nextState);
    if (cloudInitialized) {
      void saveNoteDoc(note, uid);
      void saveWorkspaceMeta(nextState, uid);
    }
  };

  const deleteNote = (id: string) => {
    const uid = requireOwnerUid();
    if (!uid) return;
    setState((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== id),
    }));
    if (cloudInitialized) void deleteNoteDoc(id);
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
    const uid = requireOwnerUid();
    if (!uid) return;
    const nextState: NexoraState = {
      ...state,
      resources: [res, ...state.resources],
      recentActivity: [
        {
          id: generateId('act'),
          kind: 'resource' as const,
          targetId: res.id,
          title: res.title,
          subtitle: `${res.type} · ${res.category}`,
          timestamp: 'Just now',
        },
        ...state.recentActivity,
      ].slice(0, 8),
    };
    setState(nextState);
    if (cloudInitialized) {
      void saveResourceDoc(res, uid);
      void saveWorkspaceMeta(nextState, uid);
    }
  };

  const toggleResourceBookmark = (id: string) => {
    const uid = requireOwnerUid();
    if (!uid) return;
    const target = state.resources.find((r) => r.id === id);
    if (!target) return;
    const updated: ResourceItem = { ...target, bookmarked: !target.bookmarked };
    setState((prev) => ({
      ...prev,
      resources: prev.resources.map((r) => (r.id === id ? updated : r)),
    }));
    if (cloudInitialized) void saveResourceDoc(updated, uid);
  };

  const deleteResource = (id: string) => {
    const uid = requireOwnerUid();
    if (!uid) return;
    setState((prev) => ({
      ...prev,
      resources: prev.resources.filter((r) => r.id !== id),
    }));
    if (cloudInitialized) void deleteResourceDoc(id);
  };

  const saveProject = (proj: ProjectItem) => {
    const uid = requireOwnerUid();
    if (!uid) return;
    setState((prev) => {
      const exists = prev.projects.some((p) => p.id === proj.id);
      return {
        ...prev,
        projects: exists
          ? prev.projects.map((p) => (p.id === proj.id ? proj : p))
          : [proj, ...prev.projects],
      };
    });
    if (cloudInitialized) void saveProjectDoc(proj, uid);
  };

  const deleteProject = (id: string) => {
    const uid = requireOwnerUid();
    if (!uid) return;
    setState((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== id),
    }));
    if (cloudInitialized) void deleteProjectDoc(id);
  };

  const saveBookmark = (bm: BookmarkItem) => {
    const uid = requireOwnerUid();
    if (!uid) return;
    setState((prev) => ({ ...prev, bookmarks: [bm, ...prev.bookmarks] }));
    if (cloudInitialized) void saveBookmarkDoc(bm, uid);
  };

  const deleteBookmark = (id: string) => {
    const uid = requireOwnerUid();
    if (!uid) return;
    setState((prev) => ({
      ...prev,
      bookmarks: prev.bookmarks.filter((b) => b.id !== id),
    }));
    if (cloudInitialized) void deleteBookmarkDoc(id);
  };

  const addCollection = (name: string) => {
    const uid = requireOwnerUid();
    if (!uid || state.collections.includes(name)) return;
    const nextState: NexoraState = {
      ...state,
      collections: [...state.collections, name],
    };
    setState(nextState);
    persistMeta(nextState);
  };

  const createModule = (pathId: PathId, mod: Module) => {
    const uid = requireOwnerUid();
    if (!uid) return;
    setState((prev) => ({
      ...prev,
      pathModules: {
        ...prev.pathModules,
        [pathId]: [...(prev.pathModules[pathId] ?? []), mod],
      },
    }));
    if (cloudInitialized) void saveModuleDoc(mod, uid);
  };

  const deleteModule = (pathId: PathId, moduleId: string) => {
    const uid = requireOwnerUid();
    if (!uid) return;
    const remaining = (state.pathModules[pathId] ?? [])
      .filter((m) => m.id !== moduleId)
      .map((m, idx) => ({ ...m, order: idx + 1 }));
    setState((prev) => ({
      ...prev,
      pathModules: {
        ...prev.pathModules,
        [pathId]: remaining,
      },
    }));
    if (cloudInitialized) {
      void deleteModuleDoc(moduleId);
      for (const m of remaining) {
        void saveModuleDoc(m, uid);
      }
    }
  };

  const addLesson = (pathId: PathId, moduleId: string, lesson: Lesson) => {
    const uid = requireOwnerUid();
    if (!uid) return;
    const targetMod = (state.pathModules[pathId] ?? []).find((m) => m.id === moduleId);
    if (!targetMod) return;
    const updatedMod: Module = { ...targetMod, lessons: [...targetMod.lessons, lesson] };
    setState((prev) => ({
      ...prev,
      pathModules: {
        ...prev.pathModules,
        [pathId]: (prev.pathModules[pathId] ?? []).map((m) =>
          m.id === moduleId ? updatedMod : m
        ),
      },
    }));
    if (cloudInitialized) void saveModuleDoc(updatedMod, uid);
  };

  const deleteLesson = (pathId: PathId, moduleId: string, lessonId: string) => {
    const uid = requireOwnerUid();
    if (!uid) return;
    const targetMod = (state.pathModules[pathId] ?? []).find((m) => m.id === moduleId);
    if (!targetMod) return;
    const updatedMod: Module = {
      ...targetMod,
      lessons: targetMod.lessons.filter((l) => l.id !== lessonId),
    };
    setState((prev) => ({
      ...prev,
      pathModules: {
        ...prev.pathModules,
        [pathId]: (prev.pathModules[pathId] ?? []).map((m) =>
          m.id === moduleId ? updatedMod : m
        ),
      },
    }));
    if (cloudInitialized) void saveModuleDoc(updatedMod, uid);
  };

  const handleToggleTheme = () => {
    const nextTheme: 'dark' | 'light' = activeTheme === 'dark' ? 'light' : 'dark';
    setLocalTheme(nextTheme);
    if (isOwner) {
      const nextState: NexoraState = {
        ...state,
        settings: { ...state.settings, theme: nextTheme },
      };
      setState(nextState);
      persistMeta(nextState);
    }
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
          theme={activeTheme}
          onToggleTheme={handleToggleTheme}
          onOpenSearch={() => setSearchOpen(true)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onNavigate={navigate}
          avatarUrl={state.profile.avatarUrl}
          userName={state.profile.name}
        />

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 py-8 space-y-6">
          {syncNotice && (
            <div className="px-4 py-3 rounded-xl bg-[#E0A44D]/15 border border-[#E0A44D]/55 text-sm nx-text-accent font-medium">
              {syncNotice}
            </div>
          )}

          {isOwner && cloudReady && !cloudInitialized && (
            <div className="nx-surface rounded-2xl p-4 sm:p-5 border border-[#E0A44D]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-0.5">
                <p className="text-sm font-semibold nx-text-primary">
                  Your cloud database is ready
                </p>
                <p className="text-xs nx-text-secondary">
                  Publish your current workspace to Firestore so visitors can browse read-only and your edits sync across devices.
                </p>
              </div>
              <button
                type="button"
                disabled={publishingCloud}
                onClick={() => void handlePublishToCloud()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl nx-btn-primary text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <CloudUpload className="w-4 h-4" aria-hidden="true" />
                <span>{publishingCloud ? 'Publishing...' : 'Publish to Cloud'}</span>
              </button>
            </div>
          )}

          {activeView === 'home' && (
            <LandingView
              state={state}
              theme={activeTheme}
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
              onAddJournal={(entry: JournalEntry) => {
                const uid = requireOwnerUid();
                if (!uid) return;
                setState((prev) => ({ ...prev, journal: [entry, ...prev.journal] }));
                if (cloudInitialized) void saveJournalDoc(entry, uid);
              }}
              onDeleteJournal={(id) => {
                const uid = requireOwnerUid();
                if (!uid) return;
                setState((prev) => ({
                  ...prev,
                  journal: prev.journal.filter((j) => j.id !== id),
                }));
                if (cloudInitialized) void deleteJournalDoc(id);
              }}
              onAddGlossary={(term: GlossaryTerm) => {
                const uid = requireOwnerUid();
                if (!uid) return;
                setState((prev) => ({ ...prev, glossary: [term, ...prev.glossary] }));
                if (cloudInitialized) void saveGlossaryDoc(term, uid);
              }}
              onDeleteGlossary={(id) => {
                const uid = requireOwnerUid();
                if (!uid) return;
                setState((prev) => ({
                  ...prev,
                  glossary: prev.glossary.filter((g) => g.id !== id),
                }));
                if (cloudInitialized) void deleteGlossaryDoc(id);
              }}
              onAddCommand={(cmd: CommandSnippet) => {
                const uid = requireOwnerUid();
                if (!uid) return;
                setState((prev) => ({ ...prev, commands: [cmd, ...prev.commands] }));
                if (cloudInitialized) void saveCommandDoc(cmd, uid);
              }}
              onDeleteCommand={(id) => {
                const uid = requireOwnerUid();
                if (!uid) return;
                setState((prev) => ({
                  ...prev,
                  commands: prev.commands.filter((c) => c.id !== id),
                }));
                if (cloudInitialized) void deleteCommandDoc(id);
              }}
              onAddFlashcard={(card: FlashcardItem) => {
                const uid = requireOwnerUid();
                if (!uid) return;
                setState((prev) => ({ ...prev, flashcards: [...prev.flashcards, card] }));
                if (cloudInitialized) void saveFlashcardDoc(card, uid);
              }}
              onToggleFlashcardMastered={(id) => {
                const uid = requireOwnerUid();
                if (!uid) return;
                const target = state.flashcards.find((f) => f.id === id);
                if (!target) return;
                const updated: FlashcardItem = { ...target, mastered: !target.mastered };
                setState((prev) => ({
                  ...prev,
                  flashcards: prev.flashcards.map((f) => (f.id === id ? updated : f)),
                }));
                if (cloudInitialized) void saveFlashcardDoc(updated, uid);
              }}
              onDeleteFlashcard={(id) => {
                const uid = requireOwnerUid();
                if (!uid) return;
                setState((prev) => ({
                  ...prev,
                  flashcards: prev.flashcards.filter((f) => f.id !== id),
                }));
                if (cloudInitialized) void deleteFlashcardDoc(id);
              }}
              onAddGoal={(goal: StudyGoal) => {
                const uid = requireOwnerUid();
                if (!uid) return;
                setState((prev) => ({ ...prev, goals: [goal, ...prev.goals] }));
                if (cloudInitialized) void saveGoalDoc(goal, uid);
              }}
              onUpdateGoal={(id, patch) => {
                const uid = requireOwnerUid();
                if (!uid) return;
                const target = state.goals.find((g) => g.id === id);
                if (!target) return;
                const updated: StudyGoal = { ...target, ...patch };
                setState((prev) => ({
                  ...prev,
                  goals: prev.goals.map((g) => (g.id === id ? updated : g)),
                }));
                if (cloudInitialized) void saveGoalDoc(updated, uid);
              }}
              onDeleteGoal={(id) => {
                const uid = requireOwnerUid();
                if (!uid) return;
                setState((prev) => ({
                  ...prev,
                  goals: prev.goals.filter((g) => g.id !== id),
                }));
                if (cloudInitialized) void deleteGoalDoc(id);
              }}
            />
          )}

          {activeView === 'about' && (
            <AboutView
              profile={state.profile}
              projects={state.projects}
              goals={state.goals}
              onSaveProfile={(profile: UserProfile) => {
                const uid = requireOwnerUid();
                if (!uid) return;
                const nextState: NexoraState = { ...state, profile };
                setState(nextState);
                persistMeta(nextState);
              }}
            />
          )}

          {activeView === 'settings' && (
            <SettingsView
              state={state}
              activeTheme={activeTheme}
              cloudInitialized={cloudInitialized}
              publishingCloud={publishingCloud}
              onPublishToCloud={handlePublishToCloud}
              onUpdateTheme={(theme) => {
                setLocalTheme(theme);
                if (isOwner) {
                  const nextState: NexoraState = {
                    ...state,
                    settings: { ...state.settings, theme },
                  };
                  setState(nextState);
                  persistMeta(nextState);
                }
              }}
              onUpdateDailyGoal={(dailyGoalMinutes) => {
                const uid = requireOwnerUid();
                if (!uid) return;
                const nextState: NexoraState = {
                  ...state,
                  settings: { ...state.settings, dailyGoalMinutes },
                };
                setState(nextState);
                persistMeta(nextState);
              }}
              onImportState={(incoming) => {
                const uid = requireOwnerUid();
                if (!uid) return;
                const nextState: NexoraState = {
                  ...SEED_STATE,
                  ...incoming,
                  pathModules: { ...SEED_STATE.pathModules, ...(incoming.pathModules ?? {}) },
                  settings: { ...SEED_STATE.settings, ...(incoming.settings ?? {}) },
                  profile: { ...SEED_STATE.profile, ...(incoming.profile ?? {}) },
                };
                setState(nextState);
                if (cloudInitialized) {
                  void pushFullStateToCloud(nextState, uid);
                }
              }}
              onResetState={() => {
                const uid = requireOwnerUid();
                if (!uid) return;
                clearNexoraState();
                setState(SEED_STATE);
                if (cloudInitialized) {
                  void pushFullStateToCloud(SEED_STATE, uid);
                }
              }}
            />
          )}
        </main>

        <footer className="px-6 lg:px-10 py-5 border-t nx-divider text-xs nx-text-muted flex flex-col sm:flex-row items-center justify-between gap-2 max-w-[1280px] w-full mx-auto">
          <span>Mockingjay · Personal Learning & Knowledge Hub</span>
          <span>
            {isOwner
              ? cloudInitialized
                ? 'Owner mode · Cloud sync active'
                : 'Owner mode · Ready to publish to cloud'
              : 'Read-only view · Owner account required to edit'}
          </span>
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
