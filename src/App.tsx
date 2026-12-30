import { useEffect, useMemo, useRef, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { EditProfileModal } from './components/EditProfileModal';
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
import { SettingsView } from './components/views/SettingsView';
import { useAuth } from './contexts/AuthContext';
import { SEED_STATE } from './data/seedData';
import { clearNexoraState, loadNexoraState, saveNexoraState } from './services/storage';
import {
  clearPrivateCloudData,
  deleteBookmarkDoc,
  deleteCommandDoc,
  deleteCustomModuleDoc,
  deleteFlashcardDoc,
  deleteGlossaryDoc,
  deleteGoalDoc,
  deleteJournalDoc,
  deleteLessonProgressDoc,
  deleteNoteDoc,
  deleteProjectDoc,
  deleteResourceDoc,
  loadPrivateWorkspace,
  saveActivityDoc,
  saveBookmarkDoc,
  saveCommandDoc,
  saveCustomModuleDoc,
  saveFlashcardDoc,
  saveGlossaryDoc,
  saveGoalDoc,
  saveJournalDoc,
  saveLessonProgressDoc,
  saveNoteDoc,
  saveProfileDoc,
  saveProjectDoc,
  saveResourceDoc,
  saveSettingsDoc,
  uploadWorkspaceToCloud,
} from './services/firestoreSync';
import {
  findLessonContext,
  generateId,
  getActiveLearningPaths,
  getGlobalProgress,
  getPathById,
} from './utils/progress';
import type {
  AppSettings,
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
  RecentActivityItem,
  ResourceItem,
  StudyGoal,
  ToolsTab,
  UserProfile,
  ViewRoute,
} from './types/nexora';

export default function App() {
  const { user, authReady } = useAuth();
  const [state, setState] = useState<NexoraState>(() => loadNexoraState(SEED_STATE));
  const [activeView, setActiveView] = useState<ViewRoute>('dashboard');
  const [activeToolsTab, setActiveToolsTab] = useState<ToolsTab>('stats');
  const [selectedPathId, setSelectedPathId] = useState<PathId>('cybersecurity');
  const [selectedLessonId, setSelectedLessonId] = useState<string>('cyb-net-3');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [cloudBusy, setCloudBusy] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const deletedModuleIdsRef = useRef<string[]>([]);
  const deletedLessonIdsRef = useRef<string[]>([]);
  const activeUidRef = useRef<string | null>(null);
  const dailyGoalTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (dailyGoalTimerRef.current) clearTimeout(dailyGoalTimerRef.current);
    };
  }, []);

  const activeUid = authReady && user ? user.uid : null;
  activeUidRef.current = activeUid;

  // Load strictly private workspace when a user signs in; revert to local browser data on sign-out.
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      deletedModuleIdsRef.current = [];
      deletedLessonIdsRef.current = [];
      setSyncError(null);
      setCloudLoading(false);
      setState(loadNexoraState(SEED_STATE));
      return;
    }

    let cancelled = false;
    setCloudLoading(true);
    setSyncError(null);
    setActiveView((prev) => (prev === 'home' ? 'dashboard' : prev));

    const preferredTheme = state.settings.theme;
    void loadPrivateWorkspace(user.uid, user.displayName, user.photoURL, preferredTheme)
      .then((loaded) => {
        if (cancelled) return;
        deletedModuleIdsRef.current = loaded.deletedModuleIds;
        deletedLessonIdsRef.current = loaded.deletedLessonIds;
        setState(loaded.state);
        if (loaded.state.lastVisitedLessonId) {
          setSelectedLessonId(loaded.state.lastVisitedLessonId);
        }
      })
      .catch((error) => {
        if (cancelled) return;
        const msg = error instanceof Error ? error.message : 'Could not load your private workspace.';
        if (msg.includes('Quota exceeded')) {
          setSyncError('Daily cloud database quota reached. It resets at midnight Pacific time.');
        } else {
          setSyncError('Could not load your private cloud workspace. Please refresh and try again.');
        }
      })
      .finally(() => {
        if (!cancelled) setCloudLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user?.uid]);

  // Persist workspace locally in the browser ONLY when signed out so private cloud data never leaks to shared browsers.
  useEffect(() => {
    if (!authReady || user) return;
    saveNexoraState(state);
  }, [authReady, user, state]);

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

  const runCloud = (fn: (uid: string) => Promise<void>) => {
    const uid = activeUidRef.current;
    if (!uid) return;
    void fn(uid).catch((error) => {
      const msg = error instanceof Error ? error.message : '';
      if (msg.includes('Quota exceeded')) {
        setSyncError('Daily cloud database quota reached. It resets at midnight Pacific time.');
      } else {
        setSyncError('A change could not be synced to your private cloud account.');
      }
    });
  };

  const persistSettings = (
    uid: string,
    nextSettings: AppSettings,
    nextCollections: string[],
    nextLastVisitedLessonId?: string,
    nextCustomPaths?: LearningPath[],
    nextDeletedPathIds?: string[]
  ) => {
    void saveSettingsDoc(
      uid,
      nextSettings,
      nextCollections,
      deletedModuleIdsRef.current,
      deletedLessonIdsRef.current,
      nextLastVisitedLessonId,
      nextCustomPaths ?? state.customPaths ?? [],
      nextDeletedPathIds ?? state.deletedPathIds ?? []
    ).catch((error) => {
      const msg = error instanceof Error ? error.message : '';
      if (msg.includes('Quota exceeded')) {
        setSyncError('Daily cloud database quota reached. It resets at midnight Pacific time.');
      } else {
        setSyncError('Could not save your workspace settings to the cloud.');
      }
    });
  };

  const activePaths = useMemo(
    () => getActiveLearningPaths(state.customPaths, state.deletedPathIds),
    [state.customPaths, state.deletedPathIds]
  );

  const globalProgress = useMemo(
    () => getGlobalProgress(state.lessonProgress, state.pathModules, activePaths),
    [state.lessonProgress, state.pathModules, activePaths]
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
    const ctx = findLessonContext(lessonId, state.pathModules, activePaths);
    if (!ctx) return;
    setSelectedPathId(ctx.path.id);
    setSelectedLessonId(lessonId);

    const existing: LessonUserState = state.lessonProgress[lessonId] ?? {
      completed: false,
      notes: '',
      whatILearned: '',
      completedTaskIds: [],
    };
    const nextProgress: LessonUserState = {
      ...existing,
      lastAccessedAt: new Date().toISOString(),
    };
    const activityItem: RecentActivityItem = {
      id: generateId('act'),
      kind: 'lesson',
      targetId: lessonId,
      title: ctx.lesson.title,
      subtitle: `${ctx.path.shortTitle} · ${ctx.module.title}`,
      timestamp: 'Just now',
    };

    setState((prev) => {
      const filteredActivity = prev.recentActivity.filter(
        (a) => !(a.kind === 'lesson' && a.targetId === lessonId)
      );
      return {
        ...prev,
        lastVisitedLessonId: lessonId,
        lessonProgress: {
          ...prev.lessonProgress,
          [lessonId]: nextProgress,
        },
        recentActivity: [activityItem, ...filteredActivity].slice(0, 8),
      };
    });

    runCloud(async (uid) => {
      await Promise.all([
        saveLessonProgressDoc(uid, lessonId, nextProgress),
        saveActivityDoc(uid, activityItem),
        saveSettingsDoc(
          uid,
          state.settings,
          state.collections,
          deletedModuleIdsRef.current,
          deletedLessonIdsRef.current,
          lessonId,
          state.customPaths ?? [],
          state.deletedPathIds ?? []
        ),
      ]);
    });

    navigate('lesson');
  };

  const updateLessonProgress = (lessonId: string, patch: Partial<LessonUserState>) => {
    const existing: LessonUserState = state.lessonProgress[lessonId] ?? {
      completed: false,
      notes: '',
      whatILearned: '',
      completedTaskIds: [],
    };
    const updated: LessonUserState = { ...existing, ...patch };
    setState((prev) => ({
      ...prev,
      lessonProgress: {
        ...prev.lessonProgress,
        [lessonId]: updated,
      },
    }));
    runCloud((uid) => saveLessonProgressDoc(uid, lessonId, updated));
  };

  const toggleLessonComplete = (lessonId: string) => {
    const cur = Boolean(state.lessonProgress[lessonId]?.completed);
    updateLessonProgress(lessonId, { completed: !cur });
  };

  const logStudyMinutes = (minutes: number) => {
    const nextSettings: AppSettings = {
      ...state.settings,
      todayMinutesLogged: state.settings.todayMinutesLogged + minutes,
      weeklyMinutes: state.settings.weeklyMinutes.map((w, i, arr) =>
        i === arr.length - 1 ? { ...w, minutes: w.minutes + minutes } : w
      ),
    };
    setState((prev) => ({ ...prev, settings: nextSettings }));
    runCloud((uid) =>
      Promise.resolve(persistSettings(uid, nextSettings, state.collections, state.lastVisitedLessonId))
    );
  };

  const saveNote = (note: NoteItem) => {
    const activityItem: RecentActivityItem = {
      id: generateId('act'),
      kind: 'note',
      targetId: note.id,
      title: note.title,
      subtitle: `Notes · ${note.category}`,
      timestamp: 'Just now',
    };
    setState((prev) => {
      const exists = prev.notes.some((n) => n.id === note.id);
      const nextNotes = exists
        ? prev.notes.map((n) => (n.id === note.id ? note : n))
        : [note, ...prev.notes];
      return {
        ...prev,
        notes: nextNotes,
        recentActivity: [
          activityItem,
          ...prev.recentActivity.filter((a) => !(a.kind === 'note' && a.targetId === note.id)),
        ].slice(0, 8),
      };
    });
    runCloud(async (uid) => {
      await Promise.all([saveNoteDoc(uid, note), saveActivityDoc(uid, activityItem)]);
    });
  };

  const deleteNote = (id: string) => {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== id),
    }));
    runCloud((uid) => deleteNoteDoc(uid, id));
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
    const activityItem: RecentActivityItem = {
      id: generateId('act'),
      kind: 'resource',
      targetId: res.id,
      title: res.title,
      subtitle: `${res.type} · ${res.category}`,
      timestamp: 'Just now',
    };
    setState((prev) => ({
      ...prev,
      resources: [res, ...prev.resources],
      recentActivity: [activityItem, ...prev.recentActivity].slice(0, 8),
    }));
    runCloud(async (uid) => {
      await Promise.all([saveResourceDoc(uid, res), saveActivityDoc(uid, activityItem)]);
    });
  };

  const toggleResourceBookmark = (id: string) => {
    const current = state.resources.find((r) => r.id === id);
    if (!current) return;
    const updated = { ...current, bookmarked: !current.bookmarked };
    setState((prev) => ({
      ...prev,
      resources: prev.resources.map((r) => (r.id === id ? updated : r)),
    }));
    runCloud((uid) => saveResourceDoc(uid, updated));
  };

  const deleteResource = (id: string) => {
    setState((prev) => ({
      ...prev,
      resources: prev.resources.filter((r) => r.id !== id),
    }));
    runCloud((uid) => deleteResourceDoc(uid, id));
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
    runCloud((uid) => saveProjectDoc(uid, proj));
  };

  const deleteProject = (id: string) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== id),
    }));
    runCloud((uid) => deleteProjectDoc(uid, id));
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
    runCloud((uid) => saveBookmarkDoc(uid, bm));
  };

  const deleteBookmark = (id: string) => {
    setState((prev) => ({
      ...prev,
      bookmarks: prev.bookmarks.filter((b) => b.id !== id),
    }));
    runCloud((uid) => deleteBookmarkDoc(uid, id));
  };

  const addCollection = (name: string) => {
    if (state.collections.includes(name)) return;
    const nextCollections = [...state.collections, name];
    setState((prev) => ({ ...prev, collections: nextCollections }));
    runCloud((uid) =>
      Promise.resolve(
        persistSettings(uid, state.settings, nextCollections, state.lastVisitedLessonId)
      )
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
    runCloud((uid) => saveCustomModuleDoc(uid, mod));
  };

  const deleteModule = (pathId: PathId, moduleId: string) => {
    const targetMod = (state.pathModules[pathId] ?? []).find((m) => m.id === moduleId);
    const removedLessonIds = targetMod?.lessons.map((l) => l.id) ?? [];

    if (!deletedModuleIdsRef.current.includes(moduleId)) {
      deletedModuleIdsRef.current = [...deletedModuleIdsRef.current, moduleId];
    }

    setState((prev) => {
      const remaining = (prev.pathModules[pathId] ?? []).filter((m) => m.id !== moduleId);
      const removedSet = new Set(removedLessonIds);
      const nextProgress = { ...prev.lessonProgress };
      for (const lid of removedSet) {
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
          prev.lastVisitedLessonId && removedSet.has(prev.lastVisitedLessonId)
            ? undefined
            : prev.lastVisitedLessonId,
      };
    });

    runCloud(async (uid) => {
      await Promise.all([
        deleteCustomModuleDoc(uid, moduleId),
        ...removedLessonIds.map((lid) => deleteLessonProgressDoc(uid, lid)),
        saveSettingsDoc(
          uid,
          state.settings,
          state.collections,
          deletedModuleIdsRef.current,
          deletedLessonIdsRef.current,
          removedLessonIds.includes(state.lastVisitedLessonId ?? '')
            ? undefined
            : state.lastVisitedLessonId,
          state.customPaths ?? [],
          state.deletedPathIds ?? []
        ),
      ]);
    });
  };

  const addLesson = (pathId: PathId, moduleId: string, lesson: Lesson) => {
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
    runCloud((uid) => saveCustomModuleDoc(uid, updatedMod));
  };

  const deleteLesson = (pathId: PathId, moduleId: string, lessonId: string) => {
    const targetMod = (state.pathModules[pathId] ?? []).find((m) => m.id === moduleId);
    if (!targetMod) return;
    const updatedMod: Module = {
      ...targetMod,
      lessons: targetMod.lessons.filter((l) => l.id !== lessonId),
    };
    if (!deletedLessonIdsRef.current.includes(lessonId)) {
      deletedLessonIdsRef.current = [...deletedLessonIdsRef.current, lessonId];
    }

    setState((prev) => {
      const nextProgress = { ...prev.lessonProgress };
      delete nextProgress[lessonId];
      return {
        ...prev,
        pathModules: {
          ...prev.pathModules,
          [pathId]: (prev.pathModules[pathId] ?? []).map((m) =>
            m.id === moduleId ? updatedMod : m
          ),
        },
        lessonProgress: nextProgress,
        lastVisitedLessonId:
          prev.lastVisitedLessonId === lessonId ? undefined : prev.lastVisitedLessonId,
      };
    });

    runCloud(async (uid) => {
      await Promise.all([
        saveCustomModuleDoc(uid, updatedMod),
        deleteLessonProgressDoc(uid, lessonId),
        saveSettingsDoc(
          uid,
          state.settings,
          state.collections,
          deletedModuleIdsRef.current,
          deletedLessonIdsRef.current,
          state.lastVisitedLessonId === lessonId ? undefined : state.lastVisitedLessonId,
          state.customPaths ?? [],
          state.deletedPathIds ?? []
        ),
      ]);
    });
  };

  const handleToggleTheme = () => {
    const nextSettings: AppSettings = {
      ...state.settings,
      theme: state.settings.theme === 'dark' ? 'light' : 'dark',
    };
    setState((prev) => ({ ...prev, settings: nextSettings }));
    runCloud((uid) =>
      Promise.resolve(persistSettings(uid, nextSettings, state.collections, state.lastVisitedLessonId))
    );
  };

  const handleCopyLocalToCloud = async () => {
    if (!user) return;
    setCloudBusy(true);
    setSyncError(null);
    try {
      const localState = loadNexoraState(SEED_STATE);
      await uploadWorkspaceToCloud(
        user.uid,
        localState,
        deletedModuleIdsRef.current,
        deletedLessonIdsRef.current
      );
      setState(localState);
    } catch {
      setSyncError('Could not copy local browser data to your private cloud workspace.');
    } finally {
      setCloudBusy(false);
    }
  };

  const handleImportState = async (incoming: NexoraState) => {
    const merged: NexoraState = {
      ...SEED_STATE,
      ...incoming,
      pathModules: { ...SEED_STATE.pathModules, ...(incoming.pathModules ?? {}) },
      settings: { ...SEED_STATE.settings, ...(incoming.settings ?? {}) },
      profile: { ...SEED_STATE.profile, ...(incoming.profile ?? {}) },
    };
    setState(merged);
    if (user) {
      setCloudBusy(true);
      try {
        await uploadWorkspaceToCloud(
          user.uid,
          merged,
          deletedModuleIdsRef.current,
          deletedLessonIdsRef.current
        );
      } catch {
        setSyncError('Could not import backup into your private cloud workspace.');
      } finally {
        setCloudBusy(false);
      }
    }
  };

  const handleResetState = async () => {
    if (user) {
      setCloudBusy(true);
      setSyncError(null);
      try {
        await clearPrivateCloudData(user.uid);
        deletedModuleIdsRef.current = [];
        deletedLessonIdsRef.current = [];
        const fresh = await loadPrivateWorkspace(
          user.uid,
          user.displayName,
          user.photoURL,
          state.settings.theme
        );
        setState(fresh.state);
      } catch {
        setSyncError('Could not clear your private cloud workspace.');
      } finally {
        setCloudBusy(false);
      }
      return;
    }
    clearNexoraState();
    setState(SEED_STATE);
  };

  const addLearningPath = (path: LearningPath) => {
    const nextCustomPaths = [...(state.customPaths ?? []), path];
    setState((prev) => ({
      ...prev,
      customPaths: nextCustomPaths,
      pathModules: {
        ...prev.pathModules,
        [path.id]: [],
      },
    }));
    runCloud((uid) =>
      Promise.resolve(
        persistSettings(
          uid,
          state.settings,
          state.collections,
          state.lastVisitedLessonId,
          nextCustomPaths,
          state.deletedPathIds ?? []
        )
      )
    );
  };

  const deleteLearningPath = (pathId: PathId) => {
    const modsToRemove = state.pathModules[pathId] ?? [];
    const removedLessonIds = modsToRemove.flatMap((m) => m.lessons.map((l) => l.id));
    const nextCustomPaths = (state.customPaths ?? []).filter((p) => p.id !== pathId);
    const nextDeletedPathIds = Array.from(new Set([...(state.deletedPathIds ?? []), pathId]));
    const removedLessonSet = new Set(removedLessonIds);

    setState((prev) => {
      const nextModules = { ...prev.pathModules };
      delete nextModules[pathId];
      const nextProgress = { ...prev.lessonProgress };
      for (const lid of removedLessonSet) delete nextProgress[lid];
      return {
        ...prev,
        customPaths: nextCustomPaths,
        deletedPathIds: nextDeletedPathIds,
        pathModules: nextModules,
        lessonProgress: nextProgress,
        lastVisitedLessonId:
          prev.lastVisitedLessonId && removedLessonSet.has(prev.lastVisitedLessonId)
            ? undefined
            : prev.lastVisitedLessonId,
      };
    });

    if (selectedPathId === pathId) {
      const nextPath = activePaths.find((p) => p.id !== pathId);
      setSelectedPathId(nextPath?.id ?? '');
    }

    runCloud(async (uid) => {
      await Promise.all([
        ...modsToRemove.map((m) => deleteCustomModuleDoc(uid, m.id)),
        ...removedLessonIds.map((lid) => deleteLessonProgressDoc(uid, lid)),
        saveSettingsDoc(
          uid,
          state.settings,
          state.collections,
          deletedModuleIdsRef.current,
          deletedLessonIdsRef.current,
          state.lastVisitedLessonId && removedLessonSet.has(state.lastVisitedLessonId)
            ? undefined
            : state.lastVisitedLessonId,
          nextCustomPaths,
          nextDeletedPathIds
        ),
      ]);
    });
  };

  const activePath = getPathById(selectedPathId, activePaths);
  const activeLessonCtx = findLessonContext(selectedLessonId, state.pathModules, activePaths);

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
          onOpenProfile={() => setProfileModalOpen(true)}
          onNavigate={navigate}
          avatarUrl={state.profile.avatarUrl}
          userName={state.profile.name}
        />

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 py-8 space-y-6">
          {syncError && (
            <div className="px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/40 text-sm text-rose-300 flex items-center justify-between gap-3">
              <span>{syncError}</span>
              <button
                type="button"
                onClick={() => setSyncError(null)}
                className="text-xs underline cursor-pointer shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {cloudLoading ? (
            <div className="nx-surface rounded-2xl p-10 text-center space-y-2">
              <p className="text-base font-semibold nx-text-primary">
                Loading your private workspace...
              </p>
              <p className="text-xs nx-text-muted">
                Only you can see and edit entries saved to your account.
              </p>
            </div>
          ) : (
            <>
              {activeView === 'home' && (
                <LandingView
                  state={state}
                  theme={state.settings.theme}
                  onNavigate={navigate}
                  onOpenPath={openPath}
                  onSaveProfile={(profile: UserProfile) => {
                    setState((prev) => ({ ...prev, profile }));
                    runCloud((uid) => saveProfileDoc(uid, profile));
                  }}
                />
              )}

              {activeView === 'dashboard' && (
                <DashboardView
                  state={state}
                  paths={activePaths}
                  onOpenPath={openPath}
                  onOpenLesson={openLesson}
                  onNavigate={navigate}
                  onLogStudyMinutes={logStudyMinutes}
                />
              )}

              {activeView === 'paths' && (
                <LearningPathsView
                  paths={activePaths}
                  pathModules={state.pathModules}
                  lessonProgress={state.lessonProgress}
                  onOpenPath={openPath}
                  onAddPath={addLearningPath}
                  onDeletePath={deleteLearningPath}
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
                  paths={activePaths}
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
                  paths={activePaths}
                  onAddJournal={(entry: JournalEntry) => {
                    setState((prev) => ({ ...prev, journal: [entry, ...prev.journal] }));
                    runCloud((uid) => saveJournalDoc(uid, entry));
                  }}
                  onDeleteJournal={(id) => {
                    setState((prev) => ({
                      ...prev,
                      journal: prev.journal.filter((j) => j.id !== id),
                    }));
                    runCloud((uid) => deleteJournalDoc(uid, id));
                  }}
                  onAddGlossary={(term: GlossaryTerm) => {
                    setState((prev) => ({ ...prev, glossary: [term, ...prev.glossary] }));
                    runCloud((uid) => saveGlossaryDoc(uid, term));
                  }}
                  onDeleteGlossary={(id) => {
                    setState((prev) => ({
                      ...prev,
                      glossary: prev.glossary.filter((g) => g.id !== id),
                    }));
                    runCloud((uid) => deleteGlossaryDoc(uid, id));
                  }}
                  onAddCommand={(cmd: CommandSnippet) => {
                    setState((prev) => ({ ...prev, commands: [cmd, ...prev.commands] }));
                    runCloud((uid) => saveCommandDoc(uid, cmd));
                  }}
                  onDeleteCommand={(id) => {
                    setState((prev) => ({
                      ...prev,
                      commands: prev.commands.filter((c) => c.id !== id),
                    }));
                    runCloud((uid) => deleteCommandDoc(uid, id));
                  }}
                  onAddFlashcard={(card: FlashcardItem) => {
                    setState((prev) => ({ ...prev, flashcards: [...prev.flashcards, card] }));
                    runCloud((uid) => saveFlashcardDoc(uid, card));
                  }}
                  onToggleFlashcardMastered={(id) => {
                    const current = state.flashcards.find((f) => f.id === id);
                    if (!current) return;
                    const updated = { ...current, mastered: !current.mastered };
                    setState((prev) => ({
                      ...prev,
                      flashcards: prev.flashcards.map((f) => (f.id === id ? updated : f)),
                    }));
                    runCloud((uid) => saveFlashcardDoc(uid, updated));
                  }}
                  onDeleteFlashcard={(id) => {
                    setState((prev) => ({
                      ...prev,
                      flashcards: prev.flashcards.filter((f) => f.id !== id),
                    }));
                    runCloud((uid) => deleteFlashcardDoc(uid, id));
                  }}
                  onAddGoal={(goal: StudyGoal) => {
                    setState((prev) => ({ ...prev, goals: [goal, ...prev.goals] }));
                    runCloud((uid) => saveGoalDoc(uid, goal));
                  }}
                  onUpdateGoal={(id, patch) => {
                    const current = state.goals.find((g) => g.id === id);
                    if (!current) return;
                    const updated = { ...current, ...patch };
                    setState((prev) => ({
                      ...prev,
                      goals: prev.goals.map((g) => (g.id === id ? updated : g)),
                    }));
                    runCloud((uid) => saveGoalDoc(uid, updated));
                  }}
                  onDeleteGoal={(id) => {
                    setState((prev) => ({
                      ...prev,
                      goals: prev.goals.filter((g) => g.id !== id),
                    }));
                    runCloud((uid) => deleteGoalDoc(uid, id));
                  }}
                />
              )}

              {activeView === 'settings' && (
                <SettingsView
                  state={state}
                  cloudBusy={cloudBusy}
                  onUpdateTheme={(theme) => {
                    const nextSettings: AppSettings = { ...state.settings, theme };
                    setState((prev) => ({ ...prev, settings: nextSettings }));
                    runCloud((uid) =>
                      Promise.resolve(
                        persistSettings(uid, nextSettings, state.collections, state.lastVisitedLessonId)
                      )
                    );
                  }}
                  onUpdateDailyGoal={(dailyGoalMinutes) => {
                    const nextSettings: AppSettings = { ...state.settings, dailyGoalMinutes };
                    setState((prev) => ({ ...prev, settings: nextSettings }));
                    if (dailyGoalTimerRef.current) clearTimeout(dailyGoalTimerRef.current);
                    dailyGoalTimerRef.current = setTimeout(() => {
                      runCloud((uid) =>
                        Promise.resolve(
                          persistSettings(uid, nextSettings, state.collections, state.lastVisitedLessonId)
                        )
                      );
                    }, 1000);
                  }}
                  onImportState={handleImportState}
                  onCopyLocalToCloud={handleCopyLocalToCloud}
                  onResetState={handleResetState}
                />
              )}
            </>
          )}
        </main>

        <footer className="px-6 lg:px-10 py-5 border-t nx-divider text-xs nx-text-muted flex flex-col sm:flex-row items-center justify-between gap-2 max-w-[1280px] w-full mx-auto">
          <span>Mockingjay · Personal Learning &amp; Knowledge Hub</span>
          <span>
            {user ? 'Private cloud workspace (visible only to you)' : 'Saved locally in this browser'}
          </span>
        </footer>
      </div>

      <GlobalSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        state={state}
        paths={activePaths}
        onSelectLesson={openLesson}
        onNavigate={navigate}
      />

      <EditProfileModal
        open={profileModalOpen && Boolean(user)}
        profile={state.profile}
        fallbackAvatarUrl={user?.photoURL ?? undefined}
        userEmail={user?.email}
        onClose={() => setProfileModalOpen(false)}
        onSave={(profile: UserProfile) => {
          setState((prev) => ({ ...prev, profile }));
          runCloud((uid) => saveProfileDoc(uid, profile));
        }}
      />
    </div>
  );
}
