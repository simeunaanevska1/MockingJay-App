import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { LEARNING_PATHS } from '../data/curriculum';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  AppSettings,
  BookmarkItem,
  CommandSnippet,
  FlashcardItem,
  GlossaryTerm,
  JournalEntry,
  LearningPath,
  LessonUserState,
  Module,
  NexoraState,
  NoteItem,
  PathId,
  ProjectItem,
  RecentActivityItem,
  ResourceItem,
  StudyGoal,
  UserProfile,
} from '../types/nexora';

const ID_REGEX = /^[a-zA-Z0-9_\-]+$/;

// Cache immutable server createdAt timestamps per document path so updates
// always satisfy `incoming().createdAt == existing().createdAt`.
const createdAtCache = new Map<string, Timestamp>();

function sanitizeId(raw: string, fallbackPrefix = 'item'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 128);
  if (cleaned && ID_REGEX.test(cleaned)) return cleaned;
  return `${fallbackPrefix}-${Date.now().toString(36)}`;
}

function cap(val: string | undefined | null, maxLen: number): string {
  if (!val) return '';
  return String(val).slice(0, maxLen);
}

function safeRemoteUrl(val: string | undefined | null, maxLen = 2048): string | undefined {
  if (!val) return undefined;
  const trimmed = val.trim();
  if (!trimmed || trimmed.startsWith('data:')) return undefined;
  return trimmed.slice(0, maxLen);
}

function safeStringArray(arr: string[] | undefined, maxItems: number, maxItemLen = 120): string[] {
  if (!Array.isArray(arr)) return [];
  return arr
    .filter((item): item is string => typeof item === 'string')
    .slice(0, maxItems)
    .map((item) => item.slice(0, maxItemLen));
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

function recordCreatedAt(path: string, data: Record<string, unknown>) {
  if (data.createdAt instanceof Timestamp) {
    createdAtCache.set(path, data.createdAt);
  }
}

export function clearSyncCache() {
  createdAtCache.clear();
}

function getBasePath(uid: string) {
  return `users/${uid}`;
}

function sanitizeCustomPaths(paths?: LearningPath[]): Array<Record<string, unknown>> {
  if (!Array.isArray(paths)) return [];
  return paths.slice(0, 30).map((p) => ({
    id: sanitizeId(p.id, 'path'),
    title: cap(p.title.trim() || 'Untitled Path', 120),
    shortTitle: cap(p.shortTitle?.trim() || p.title.trim() || 'Path', 60),
    description: cap(p.description, 600),
    accentHex: cap(p.accentHex || '#E0A44D', 16),
    accentName: cap(p.accentName || 'Soft Gold', 40),
    imageUrl: safeRemoteUrl(p.imageUrl, 2048) ?? '',
  }));
}

function buildSettingsPayload(
  uid: string,
  settings: AppSettings,
  collections: string[],
  deletedModuleIds: string[],
  deletedLessonIds: string[],
  lastVisitedLessonId: string | undefined,
  existingCreatedAt?: Timestamp,
  customPaths: LearningPath[] = [],
  deletedPathIds: string[] = []
) {
  return stripUndefined({
    ownerId: uid,
    theme: settings.theme === 'light' ? 'light' : 'dark',
    dailyGoalMinutes: Math.min(600, Math.max(15, Number(settings.dailyGoalMinutes) || 60)),
    todayMinutesLogged: Math.min(10000, Math.max(0, Number(settings.todayMinutesLogged) || 0)),
    streakDays: Math.min(100000, Math.max(0, Number(settings.streakDays) || 0)),
    lastStudyDate: cap(settings.lastStudyDate, 40),
    weeklyMinutes: (settings.weeklyMinutes ?? []).slice(0, 7).map((w) => ({
      day: cap(w.day, 16),
      date: cap(w.date, 40),
      minutes: Math.max(0, Number(w.minutes) || 0),
    })),
    collections: safeStringArray(collections, 50, 100),
    lastVisitedLessonId: lastVisitedLessonId ? sanitizeId(lastVisitedLessonId, 'lesson') : undefined,
    deletedModuleIds: safeStringArray(deletedModuleIds, 200, 128),
    deletedLessonIds: safeStringArray(deletedLessonIds, 500, 128),
    customPaths: sanitizeCustomPaths(customPaths),
    deletedPathIds: safeStringArray(deletedPathIds, 50, 128),
    createdAt: existingCreatedAt ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

function buildProfilePayload(uid: string, profile: UserProfile, existingCreatedAt?: Timestamp) {
  const safeAvatar = profile.avatarUrl?.startsWith('data:')
    ? ''
    : cap(profile.avatarUrl, 2048);
  return {
    ownerId: uid,
    name: cap(profile.name, 120),
    headline: cap(profile.headline, 200),
    location: cap(profile.location, 120),
    university: cap(profile.university, 200),
    bio: cap(profile.bio, 5000),
    avatarUrl: safeAvatar,
    interests: safeStringArray(profile.interests, 30, 100),
    hobbies: safeStringArray(profile.hobbies, 30, 100),
    favoriteTech: safeStringArray(profile.favoriteTech, 40, 100),
    learningPhilosophy: cap(profile.learningPhilosophy, 2000),
    journeyMilestones: (profile.journeyMilestones ?? []).slice(0, 30).map((m) => ({
      year: cap(m.year, 40),
      title: cap(m.title, 200),
      detail: cap(m.detail, 1000),
    })),
    socialLinks: (profile.socialLinks ?? []).slice(0, 20).map((l) => ({
      label: cap(l.label, 80),
      url: cap(l.url, 2048),
    })),
    createdAt: existingCreatedAt ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function buildLessonProgressPayload(
  uid: string,
  progress: LessonUserState,
  existingCreatedAt?: Timestamp
) {
  return stripUndefined({
    ownerId: uid,
    completed: Boolean(progress.completed),
    notes: cap(progress.notes, 50000),
    whatILearned: cap(progress.whatILearned, 10000),
    completedTaskIds: safeStringArray(progress.completedTaskIds, 100, 128),
    quizScore: progress.quizScore
      ? {
          correct: Number(progress.quizScore.correct) || 0,
          total: Number(progress.quizScore.total) || 0,
          completedAt: cap(progress.quizScore.completedAt, 64),
        }
      : undefined,
    lastAccessedAt: progress.lastAccessedAt ? cap(progress.lastAccessedAt, 64) : undefined,
    createdAt: existingCreatedAt ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

function buildNotePayload(uid: string, note: NoteItem, existingCreatedAt?: Timestamp) {
  const validCategories = new Set([
    'Networking',
    'Linux',
    'Cybersecurity',
    'Cryptography',
    'Cloud Computing',
    'Docker and Kubernetes',
    'Programming',
    'Databases',
  ]);
  const validPaths = new Set(['cybersecurity', 'cloud', 'devops', 'programming']);
  return stripUndefined({
    ownerId: uid,
    title: cap(note.title.trim() || 'Untitled Note', 200),
    category: validCategories.has(note.category) ? note.category : 'Cybersecurity',
    description: cap(note.description, 1000),
    content: cap(note.content, 100000),
    codeSnippet: note.codeSnippet
      ? {
          language: cap(note.codeSnippet.language, 40),
          code: cap(note.codeSnippet.code, 20000),
        }
      : undefined,
    links: (note.links ?? []).slice(0, 30).map((l) => ({
      label: cap(l.label, 200),
      url: cap(l.url, 2048),
      ...(l.type ? { type: cap(l.type, 80) } : {}),
    })),
    linkedPathId:
      note.linkedPathId && validPaths.has(note.linkedPathId) ? note.linkedPathId : undefined,
    linkedModuleId: note.linkedModuleId ? cap(note.linkedModuleId, 128) : undefined,
    linkedLessonId: note.linkedLessonId ? cap(note.linkedLessonId, 128) : undefined,
    displayCreatedAt: cap(note.createdAt, 40),
    displayUpdatedAt: cap(note.updatedAt, 40),
    createdAt: existingCreatedAt ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

function buildResourcePayload(uid: string, res: ResourceItem, existingCreatedAt?: Timestamp) {
  const validTypes = new Set([
    'PDF / Document',
    'Video Tutorial',
    'Documentation',
    'Online Course',
    'Article',
    'Website',
  ]);
  return stripUndefined({
    ownerId: uid,
    title: cap(res.title.trim() || 'Untitled Resource', 200),
    type: validTypes.has(res.type) ? res.type : 'Article',
    category: cap(res.category, 100),
    description: cap(res.description, 2000),
    url: safeRemoteUrl(res.url, 2048),
    fileName: res.fileName ? cap(res.fileName, 255) : undefined,
    fileSize: res.fileSize ? cap(res.fileSize, 64) : undefined,
    author: res.author ? cap(res.author, 120) : undefined,
    durationOrPages: res.durationOrPages ? cap(res.durationOrPages, 80) : undefined,
    bookmarked: Boolean(res.bookmarked),
    addedAt: cap(res.addedAt, 40),
    createdAt: existingCreatedAt ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

function buildProjectPayload(uid: string, proj: ProjectItem, existingCreatedAt?: Timestamp) {
  const validCategories = new Set([
    'Programming Project',
    'Virtual Machine Lab',
    'Linux Administration',
    'Cybersecurity Exercise',
    'CTF Challenge',
    'Docker & Kubernetes',
    'Cloud Infrastructure',
    'Technical Achievement',
  ]);
  const validStatuses = new Set(['Planned', 'In Progress', 'Completed', 'Archived']);
  return stripUndefined({
    ownerId: uid,
    title: cap(proj.title.trim() || 'Untitled Project', 200),
    category: validCategories.has(proj.category) ? proj.category : 'Programming Project',
    status: validStatuses.has(proj.status) ? proj.status : 'Planned',
    description: cap(proj.description, 2000),
    technologies: safeStringArray(proj.technologies, 30, 80),
    documentation: cap(proj.documentation, 50000),
    repoUrl: safeRemoteUrl(proj.repoUrl, 2048),
    attachmentName: proj.attachmentName ? cap(proj.attachmentName, 255) : undefined,
    displayCreatedAt: cap(proj.createdAt, 40),
    displayUpdatedAt: cap(proj.updatedAt, 40),
    createdAt: existingCreatedAt ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

function buildBookmarkPayload(uid: string, bm: BookmarkItem, existingCreatedAt?: Timestamp) {
  return {
    ownerId: uid,
    title: cap(bm.title.trim() || 'Untitled Bookmark', 200),
    url: cap(bm.url.trim() || 'https://example.com', 2048),
    description: cap(bm.description, 1000),
    category: cap(bm.category, 100),
    collection: cap(bm.collection, 100),
    comment: cap(bm.comment, 2000),
    addedAt: cap(bm.addedAt, 40),
    createdAt: existingCreatedAt ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function buildJournalPayload(uid: string, entry: JournalEntry, existingCreatedAt?: Timestamp) {
  return {
    ownerId: uid,
    date: cap(entry.date || new Date().toISOString().slice(0, 10), 40),
    title: cap(entry.title.trim() || 'Study Session', 200),
    studyMinutes: Math.min(1440, Math.max(0, Number(entry.studyMinutes) || 0)),
    focusArea: cap(entry.focusArea, 120),
    summary: cap(entry.summary, 10000),
    discoveries: cap(entry.discoveries, 10000),
    createdAt: existingCreatedAt ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function buildGlossaryPayload(uid: string, term: GlossaryTerm, existingCreatedAt?: Timestamp) {
  return stripUndefined({
    ownerId: uid,
    term: cap(term.term.trim() || 'Term', 160),
    category: cap(term.category, 100),
    definition: cap(term.definition.trim() || '-', 5000),
    example: term.example ? cap(term.example, 2000) : undefined,
    createdAt: existingCreatedAt ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

function buildCommandPayload(uid: string, cmd: CommandSnippet, existingCreatedAt?: Timestamp) {
  const validCategories = new Set([
    'Linux',
    'Networking',
    'Docker',
    'Kubernetes',
    'Git',
    'Cloud',
    'SQL',
  ]);
  return stripUndefined({
    ownerId: uid,
    title: cap(cmd.title.trim() || 'Command', 200),
    category: validCategories.has(cmd.category) ? cmd.category : 'Linux',
    command: cap(cmd.command.trim() || '#', 5000),
    explanation: cap(cmd.explanation, 3000),
    exampleOutput: cmd.exampleOutput ? cap(cmd.exampleOutput, 5000) : undefined,
    createdAt: existingCreatedAt ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

function buildFlashcardPayload(uid: string, card: FlashcardItem, existingCreatedAt?: Timestamp) {
  return {
    ownerId: uid,
    deck: cap(card.deck.trim() || 'General', 120),
    front: cap(card.front.trim() || 'Question', 2000),
    back: cap(card.back.trim() || 'Answer', 5000),
    mastered: Boolean(card.mastered),
    createdAt: existingCreatedAt ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function buildGoalPayload(uid: string, goal: StudyGoal, existingCreatedAt?: Timestamp) {
  return stripUndefined({
    ownerId: uid,
    title: cap(goal.title.trim() || 'Goal', 200),
    category: cap(goal.category, 100),
    targetDate: cap(goal.targetDate, 40),
    progressPercent: Math.min(100, Math.max(0, Number(goal.progressPercent) || 0)),
    completed: Boolean(goal.completed),
    notes: goal.notes ? cap(goal.notes, 2000) : undefined,
    createdAt: existingCreatedAt ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

function buildActivityPayload(
  uid: string,
  item: RecentActivityItem,
  existingCreatedAt?: Timestamp
) {
  const validKinds = new Set(['lesson', 'note', 'resource']);
  return {
    ownerId: uid,
    kind: validKinds.has(item.kind) ? item.kind : 'lesson',
    targetId: sanitizeId(item.targetId, 'target'),
    title: cap(item.title, 200),
    subtitle: cap(item.subtitle, 200),
    timestamp: cap(item.timestamp, 64),
    createdAt: existingCreatedAt ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function buildCustomModulePayload(uid: string, mod: Module, existingCreatedAt?: Timestamp) {
  return {
    ownerId: uid,
    pathId: mod.pathId,
    order: Math.min(200, Math.max(1, Number(mod.order) || 1)),
    title: cap(mod.title.trim() || 'Untitled Module', 200),
    description: cap(mod.description, 2000),
    lessons: (mod.lessons ?? []).slice(0, 50),
    createdAt: existingCreatedAt ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

async function upsertDocWithCreatedAt(
  fullPath: string,
  buildFn: (existingCreatedAt?: Timestamp) => Record<string, unknown>
) {
  const ref = doc(db, fullPath);
  const cached = createdAtCache.get(fullPath);
  let existingCreatedAt = cached;

  if (!existingCreatedAt) {
    try {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const data = snap.data() as Record<string, unknown>;
        if (data.createdAt instanceof Timestamp) {
          existingCreatedAt = data.createdAt;
          createdAtCache.set(fullPath, existingCreatedAt);
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, fullPath);
    }
  }

  try {
    await setDoc(ref, buildFn(existingCreatedAt));
    if (!existingCreatedAt) {
      // Populate cache on next read or keep lightweight by fetching server timestamp lazily
      const createdSnap = await getDoc(ref);
      if (createdSnap.exists()) {
        recordCreatedAt(fullPath, createdSnap.data() as Record<string, unknown>);
      }
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existingCreatedAt ? OperationType.UPDATE : OperationType.CREATE,
      fullPath
    );
  }
}

async function removeDoc(fullPath: string) {
  try {
    await deleteDoc(doc(db, fullPath));
    createdAtCache.delete(fullPath);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, fullPath);
  }
}

async function fetchOwnedCollection<T>(
  uid: string,
  subcollection: string,
  maxDocs: number
): Promise<Array<{ id: string; data: T }>> {
  const path = `${getBasePath(uid)}/${subcollection}`;
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(maxDocs));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      recordCreatedAt(`${path}/${d.id}`, data);
      return { id: d.id, data: data as T };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface LoadedPrivateWorkspace {
  state: NexoraState;
  hasCloudData: boolean;
  deletedModuleIds: string[];
  deletedLessonIds: string[];
  customPaths: LearningPath[];
  deletedPathIds: string[];
}

function buildDefaultPrivateProfile(displayName: string | null, photoURL: string | null): UserProfile {
  return {
    name: displayName?.trim() || 'My Workspace',
    headline: 'Lifelong Learner · Private Study Space',
    location: '',
    university: '',
    bio: 'Write about your learning goals, favorite technologies, and projects here. Everything you save in your signed-in workspace is strictly private to your account.',
    avatarUrl: photoURL || '',
    interests: [],
    hobbies: [],
    favoriteTech: [],
    learningPhilosophy: '',
    journeyMilestones: [],
    socialLinks: [],
  };
}

function buildDefaultSettings(theme: 'dark' | 'light'): AppSettings {
  const today = new Date();
  const weeklyMinutes = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (6 - i));
    return {
      day: d.toLocaleDateString('en-US', { weekday: 'short' }),
      date: d.toISOString().slice(0, 10),
      minutes: 0,
    };
  });
  return {
    theme,
    dailyGoalMinutes: 60,
    todayMinutesLogged: 0,
    streakDays: 0,
    lastStudyDate: today.toISOString().slice(0, 10),
    weeklyMinutes,
  };
}

function baseCurriculumModules(): Record<PathId, Module[]> {
  const result = {} as Record<PathId, Module[]>;
  for (const path of LEARNING_PATHS) {
    result[path.id] = path.modules.map((m) => ({
      ...m,
      lessons: [...m.lessons],
    }));
  }
  return result;
}

function mergeModulesWithCloud(
  customModules: Array<{ id: string; data: Record<string, unknown> }>,
  deletedModuleIds: string[],
  deletedLessonIds: string[],
  customPaths: LearningPath[] = []
): Record<PathId, Module[]> {
  const deletedModSet = new Set(deletedModuleIds);
  const deletedLessonSet = new Set(deletedLessonIds);
  const base = baseCurriculumModules();

  for (const cp of customPaths) {
    if (!base[cp.id]) {
      base[cp.id] = [];
    }
  }

  for (const pathId of Object.keys(base) as PathId[]) {
    base[pathId] = base[pathId]
      .filter((m) => !deletedModSet.has(m.id))
      .map((m) => ({
        ...m,
        lessons: m.lessons.filter((l) => !deletedLessonSet.has(l.id)),
      }));
  }

  for (const entry of customModules) {
    const raw = entry.data;
    const pathId = raw.pathId as PathId;
    if (!base[pathId]) continue;
    if (deletedModSet.has(entry.id)) continue;
    const mod: Module = {
      id: entry.id,
      pathId,
      order: Number(raw.order) || base[pathId].length + 1,
      title: String(raw.title ?? 'Module'),
      description: String(raw.description ?? ''),
      lessons: Array.isArray(raw.lessons)
        ? (raw.lessons as Module['lessons']).filter((l) => !deletedLessonSet.has(l.id))
        : [],
    };
    const existingIdx = base[pathId].findIndex((m) => m.id === mod.id);
    if (existingIdx >= 0) {
      base[pathId][existingIdx] = mod;
    } else {
      base[pathId].push(mod);
    }
  }

  for (const pathId of Object.keys(base) as PathId[]) {
    base[pathId].sort((a, b) => a.order - b.order);
  }

  return base;
}

export async function loadPrivateWorkspace(
  uid: string,
  displayName: string | null,
  photoURL: string | null,
  preferredTheme: 'dark' | 'light'
): Promise<LoadedPrivateWorkspace> {
  const base = getBasePath(uid);
  const settingsPath = `${base}/meta/settings`;
  const profilePath = `${base}/meta/profile`;

  const [
    settingsSnap,
    profileSnap,
    lessonProgressDocs,
    noteDocs,
    resourceDocs,
    projectDocs,
    bookmarkDocs,
    journalDocs,
    glossaryDocs,
    commandDocs,
    flashcardDocs,
    goalDocs,
    activityDocs,
    customModuleDocs,
  ] = await Promise.all([
    getDoc(doc(db, settingsPath)).catch((e) =>
      handleFirestoreError(e, OperationType.GET, settingsPath)
    ),
    getDoc(doc(db, profilePath)).catch((e) =>
      handleFirestoreError(e, OperationType.GET, profilePath)
    ),
    fetchOwnedCollection<Record<string, unknown>>(uid, 'lessonProgress', 500),
    fetchOwnedCollection<Record<string, unknown>>(uid, 'notes', 500),
    fetchOwnedCollection<Record<string, unknown>>(uid, 'resources', 500),
    fetchOwnedCollection<Record<string, unknown>>(uid, 'projects', 300),
    fetchOwnedCollection<Record<string, unknown>>(uid, 'bookmarks', 500),
    fetchOwnedCollection<Record<string, unknown>>(uid, 'journal', 500),
    fetchOwnedCollection<Record<string, unknown>>(uid, 'glossary', 500),
    fetchOwnedCollection<Record<string, unknown>>(uid, 'commands', 500),
    fetchOwnedCollection<Record<string, unknown>>(uid, 'flashcards', 500),
    fetchOwnedCollection<Record<string, unknown>>(uid, 'goals', 300),
    fetchOwnedCollection<Record<string, unknown>>(uid, 'activity', 20),
    fetchOwnedCollection<Record<string, unknown>>(uid, 'customModules', 200),
  ]);

  let deletedModuleIds: string[] = [];
  let deletedLessonIds: string[] = [];
  let customPaths: LearningPath[] = [];
  let deletedPathIds: string[] = [];
  let collections: string[] = ['General', 'Documentation', 'Security', 'Cloud'];
  let lastVisitedLessonId: string | undefined;
  let settings = buildDefaultSettings(preferredTheme);

  if (settingsSnap.exists()) {
    const d = settingsSnap.data() as Record<string, unknown>;
    recordCreatedAt(settingsPath, d);
    settings = {
      theme: d.theme === 'light' ? 'light' : 'dark',
      dailyGoalMinutes: Number(d.dailyGoalMinutes) || 60,
      todayMinutesLogged: Number(d.todayMinutesLogged) || 0,
      streakDays: Number(d.streakDays) || 0,
      lastStudyDate: String(d.lastStudyDate ?? new Date().toISOString().slice(0, 10)),
      weeklyMinutes: Array.isArray(d.weeklyMinutes)
        ? (d.weeklyMinutes as AppSettings['weeklyMinutes'])
        : settings.weeklyMinutes,
    };
    if (Array.isArray(d.collections)) {
      collections = d.collections.map(String);
    }
    if (typeof d.lastVisitedLessonId === 'string') {
      lastVisitedLessonId = d.lastVisitedLessonId;
    }
    if (Array.isArray(d.deletedModuleIds)) {
      deletedModuleIds = d.deletedModuleIds.map(String);
    }
    if (Array.isArray(d.deletedLessonIds)) {
      deletedLessonIds = d.deletedLessonIds.map(String);
    }
    if (Array.isArray(d.customPaths)) {
      customPaths = (d.customPaths as Array<Record<string, unknown>>).map((cp) => ({
        id: String(cp.id ?? ''),
        title: String(cp.title ?? 'Learning Path'),
        shortTitle: String(cp.shortTitle ?? cp.title ?? 'Path'),
        description: String(cp.description ?? ''),
        accentHex: String(cp.accentHex ?? '#E0A44D'),
        accentName: String(cp.accentName ?? 'Soft Gold'),
        imageUrl: String(cp.imageUrl ?? ''),
        modules: [],
      })).filter((cp) => Boolean(cp.id));
    }
    if (Array.isArray(d.deletedPathIds)) {
      deletedPathIds = d.deletedPathIds.map(String);
    }
  }

  let profile = buildDefaultPrivateProfile(displayName, photoURL);
  if (profileSnap.exists()) {
    const d = profileSnap.data() as Record<string, unknown>;
    recordCreatedAt(profilePath, d);
    profile = {
      name: String(d.name ?? profile.name),
      headline: String(d.headline ?? ''),
      location: String(d.location ?? ''),
      university: String(d.university ?? ''),
      bio: String(d.bio ?? ''),
      avatarUrl: String(d.avatarUrl ?? profile.avatarUrl),
      interests: Array.isArray(d.interests) ? d.interests.map(String) : [],
      hobbies: Array.isArray(d.hobbies) ? d.hobbies.map(String) : [],
      favoriteTech: Array.isArray(d.favoriteTech) ? d.favoriteTech.map(String) : [],
      learningPhilosophy: String(d.learningPhilosophy ?? ''),
      journeyMilestones: Array.isArray(d.journeyMilestones)
        ? (d.journeyMilestones as UserProfile['journeyMilestones'])
        : [],
      socialLinks: Array.isArray(d.socialLinks)
        ? (d.socialLinks as UserProfile['socialLinks'])
        : [],
    };
  }

  const lessonProgress: Record<string, LessonUserState> = {};
  for (const item of lessonProgressDocs) {
    lessonProgress[item.id] = {
      completed: Boolean(item.data.completed),
      notes: String(item.data.notes ?? ''),
      whatILearned: String(item.data.whatILearned ?? ''),
      completedTaskIds: Array.isArray(item.data.completedTaskIds)
        ? item.data.completedTaskIds.map(String)
        : [],
      ...(item.data.quizScore ? { quizScore: item.data.quizScore as LessonUserState['quizScore'] } : {}),
      ...(typeof item.data.lastAccessedAt === 'string'
        ? { lastAccessedAt: item.data.lastAccessedAt }
        : {}),
    };
  }

  const notes: NoteItem[] = noteDocs.map((n) => ({
    id: n.id,
    title: String(n.data.title ?? ''),
    category: n.data.category as NoteItem['category'],
    description: String(n.data.description ?? ''),
    content: String(n.data.content ?? ''),
    ...(n.data.codeSnippet ? { codeSnippet: n.data.codeSnippet as NoteItem['codeSnippet'] } : {}),
    links: Array.isArray(n.data.links) ? (n.data.links as NoteItem['links']) : [],
    ...(n.data.linkedPathId ? { linkedPathId: n.data.linkedPathId as PathId } : {}),
    ...(typeof n.data.linkedModuleId === 'string' ? { linkedModuleId: n.data.linkedModuleId } : {}),
    ...(typeof n.data.linkedLessonId === 'string' ? { linkedLessonId: n.data.linkedLessonId } : {}),
    createdAt: String(n.data.displayCreatedAt ?? ''),
    updatedAt: String(n.data.displayUpdatedAt ?? ''),
  }));

  const resources: ResourceItem[] = resourceDocs.map((r) => ({
    id: r.id,
    title: String(r.data.title ?? ''),
    type: r.data.type as ResourceItem['type'],
    category: String(r.data.category ?? ''),
    description: String(r.data.description ?? ''),
    ...(typeof r.data.url === 'string' ? { url: r.data.url } : {}),
    ...(typeof r.data.fileName === 'string' ? { fileName: r.data.fileName } : {}),
    ...(typeof r.data.fileSize === 'string' ? { fileSize: r.data.fileSize } : {}),
    ...(typeof r.data.author === 'string' ? { author: r.data.author } : {}),
    ...(typeof r.data.durationOrPages === 'string'
      ? { durationOrPages: r.data.durationOrPages }
      : {}),
    bookmarked: Boolean(r.data.bookmarked),
    addedAt: String(r.data.addedAt ?? ''),
  }));

  const projects: ProjectItem[] = projectDocs.map((p) => ({
    id: p.id,
    title: String(p.data.title ?? ''),
    category: p.data.category as ProjectItem['category'],
    status: p.data.status as ProjectItem['status'],
    description: String(p.data.description ?? ''),
    technologies: Array.isArray(p.data.technologies) ? p.data.technologies.map(String) : [],
    documentation: String(p.data.documentation ?? ''),
    ...(typeof p.data.repoUrl === 'string' ? { repoUrl: p.data.repoUrl } : {}),
    ...(typeof p.data.attachmentName === 'string' ? { attachmentName: p.data.attachmentName } : {}),
    createdAt: String(p.data.displayCreatedAt ?? ''),
    updatedAt: String(p.data.displayUpdatedAt ?? ''),
  }));

  const bookmarks: BookmarkItem[] = bookmarkDocs.map((b) => ({
    id: b.id,
    title: String(b.data.title ?? ''),
    url: String(b.data.url ?? ''),
    description: String(b.data.description ?? ''),
    category: String(b.data.category ?? ''),
    collection: String(b.data.collection ?? 'General'),
    comment: String(b.data.comment ?? ''),
    addedAt: String(b.data.addedAt ?? ''),
  }));

  const journal: JournalEntry[] = journalDocs
    .map((j) => ({
      id: j.id,
      date: String(j.data.date ?? ''),
      title: String(j.data.title ?? ''),
      studyMinutes: Number(j.data.studyMinutes) || 0,
      focusArea: String(j.data.focusArea ?? ''),
      summary: String(j.data.summary ?? ''),
      discoveries: String(j.data.discoveries ?? ''),
    }))
    .sort((a, b) => b.date.localeCompare(a.date));

  const glossary: GlossaryTerm[] = glossaryDocs.map((g) => ({
    id: g.id,
    term: String(g.data.term ?? ''),
    category: String(g.data.category ?? ''),
    definition: String(g.data.definition ?? ''),
    ...(typeof g.data.example === 'string' ? { example: g.data.example } : {}),
  }));

  const commands: CommandSnippet[] = commandDocs.map((c) => ({
    id: c.id,
    title: String(c.data.title ?? ''),
    category: c.data.category as CommandSnippet['category'],
    command: String(c.data.command ?? ''),
    explanation: String(c.data.explanation ?? ''),
    ...(typeof c.data.exampleOutput === 'string' ? { exampleOutput: c.data.exampleOutput } : {}),
  }));

  const flashcards: FlashcardItem[] = flashcardDocs.map((f) => ({
    id: f.id,
    deck: String(f.data.deck ?? 'General'),
    front: String(f.data.front ?? ''),
    back: String(f.data.back ?? ''),
    mastered: Boolean(f.data.mastered),
  }));

  const goals: StudyGoal[] = goalDocs.map((g) => ({
    id: g.id,
    title: String(g.data.title ?? ''),
    category: String(g.data.category ?? ''),
    targetDate: String(g.data.targetDate ?? ''),
    progressPercent: Number(g.data.progressPercent) || 0,
    completed: Boolean(g.data.completed),
    ...(typeof g.data.notes === 'string' ? { notes: g.data.notes } : {}),
  }));

  const recentActivity: RecentActivityItem[] = activityDocs.map((a) => ({
    id: a.id,
    kind: a.data.kind as RecentActivityItem['kind'],
    targetId: String(a.data.targetId ?? ''),
    title: String(a.data.title ?? ''),
    subtitle: String(a.data.subtitle ?? ''),
    timestamp: String(a.data.timestamp ?? ''),
  }));

  const pathModules = mergeModulesWithCloud(
    customModuleDocs,
    deletedModuleIds,
    deletedLessonIds,
    customPaths
  );

  const hasCloudData =
    settingsSnap.exists() ||
    profileSnap.exists() ||
    lessonProgressDocs.length > 0 ||
    noteDocs.length > 0 ||
    resourceDocs.length > 0 ||
    projectDocs.length > 0 ||
    bookmarkDocs.length > 0 ||
    journalDocs.length > 0 ||
    glossaryDocs.length > 0 ||
    commandDocs.length > 0 ||
    flashcardDocs.length > 0 ||
    goalDocs.length > 0 ||
    customModuleDocs.length > 0;

  return {
    state: {
      version: 3,
      pathModules,
      lessonProgress,
      notes,
      resources,
      projects,
      bookmarks,
      collections,
      journal,
      glossary,
      commands,
      flashcards,
      goals,
      profile,
      settings,
      recentActivity,
      lastVisitedLessonId,
      customPaths,
      deletedPathIds,
    },
    hasCloudData,
    deletedModuleIds,
    deletedLessonIds,
    customPaths,
    deletedPathIds,
  };
}

// Individual private save/delete operations
export async function saveSettingsDoc(
  uid: string,
  settings: AppSettings,
  collections: string[],
  deletedModuleIds: string[],
  deletedLessonIds: string[],
  lastVisitedLessonId?: string,
  customPaths: LearningPath[] = [],
  deletedPathIds: string[] = []
) {
  const path = `${getBasePath(uid)}/meta/settings`;
  await upsertDocWithCreatedAt(path, (createdAt) =>
    buildSettingsPayload(
      uid,
      settings,
      collections,
      deletedModuleIds,
      deletedLessonIds,
      lastVisitedLessonId,
      createdAt,
      customPaths,
      deletedPathIds
    )
  );
}

export async function saveProfileDoc(uid: string, profile: UserProfile) {
  const path = `${getBasePath(uid)}/meta/profile`;
  await upsertDocWithCreatedAt(path, (createdAt) =>
    buildProfilePayload(uid, profile, createdAt)
  );
}

export async function saveLessonProgressDoc(
  uid: string,
  lessonId: string,
  progress: LessonUserState
) {
  const id = sanitizeId(lessonId, 'lesson');
  const path = `${getBasePath(uid)}/lessonProgress/${id}`;
  await upsertDocWithCreatedAt(path, (createdAt) =>
    buildLessonProgressPayload(uid, progress, createdAt)
  );
}

export async function deleteLessonProgressDoc(uid: string, lessonId: string) {
  await removeDoc(`${getBasePath(uid)}/lessonProgress/${sanitizeId(lessonId, 'lesson')}`);
}

export async function saveNoteDoc(uid: string, note: NoteItem) {
  const id = sanitizeId(note.id, 'note');
  const path = `${getBasePath(uid)}/notes/${id}`;
  await upsertDocWithCreatedAt(path, (createdAt) => buildNotePayload(uid, note, createdAt));
}

export async function deleteNoteDoc(uid: string, noteId: string) {
  await removeDoc(`${getBasePath(uid)}/notes/${sanitizeId(noteId, 'note')}`);
}

export async function saveResourceDoc(uid: string, res: ResourceItem) {
  const id = sanitizeId(res.id, 'res');
  const path = `${getBasePath(uid)}/resources/${id}`;
  await upsertDocWithCreatedAt(path, (createdAt) => buildResourcePayload(uid, res, createdAt));
}

export async function deleteResourceDoc(uid: string, resourceId: string) {
  await removeDoc(`${getBasePath(uid)}/resources/${sanitizeId(resourceId, 'res')}`);
}

export async function saveProjectDoc(uid: string, proj: ProjectItem) {
  const id = sanitizeId(proj.id, 'proj');
  const path = `${getBasePath(uid)}/projects/${id}`;
  await upsertDocWithCreatedAt(path, (createdAt) => buildProjectPayload(uid, proj, createdAt));
}

export async function deleteProjectDoc(uid: string, projectId: string) {
  await removeDoc(`${getBasePath(uid)}/projects/${sanitizeId(projectId, 'proj')}`);
}

export async function saveBookmarkDoc(uid: string, bm: BookmarkItem) {
  const id = sanitizeId(bm.id, 'bm');
  const path = `${getBasePath(uid)}/bookmarks/${id}`;
  await upsertDocWithCreatedAt(path, (createdAt) => buildBookmarkPayload(uid, bm, createdAt));
}

export async function deleteBookmarkDoc(uid: string, bookmarkId: string) {
  await removeDoc(`${getBasePath(uid)}/bookmarks/${sanitizeId(bookmarkId, 'bm')}`);
}

export async function saveJournalDoc(uid: string, entry: JournalEntry) {
  const id = sanitizeId(entry.id, 'jrn');
  const path = `${getBasePath(uid)}/journal/${id}`;
  await upsertDocWithCreatedAt(path, (createdAt) => buildJournalPayload(uid, entry, createdAt));
}

export async function deleteJournalDoc(uid: string, entryId: string) {
  await removeDoc(`${getBasePath(uid)}/journal/${sanitizeId(entryId, 'jrn')}`);
}

export async function saveGlossaryDoc(uid: string, term: GlossaryTerm) {
  const id = sanitizeId(term.id, 'gls');
  const path = `${getBasePath(uid)}/glossary/${id}`;
  await upsertDocWithCreatedAt(path, (createdAt) => buildGlossaryPayload(uid, term, createdAt));
}

export async function deleteGlossaryDoc(uid: string, termId: string) {
  await removeDoc(`${getBasePath(uid)}/glossary/${sanitizeId(termId, 'gls')}`);
}

export async function saveCommandDoc(uid: string, cmd: CommandSnippet) {
  const id = sanitizeId(cmd.id, 'cmd');
  const path = `${getBasePath(uid)}/commands/${id}`;
  await upsertDocWithCreatedAt(path, (createdAt) => buildCommandPayload(uid, cmd, createdAt));
}

export async function deleteCommandDoc(uid: string, commandId: string) {
  await removeDoc(`${getBasePath(uid)}/commands/${sanitizeId(commandId, 'cmd')}`);
}

export async function saveFlashcardDoc(uid: string, card: FlashcardItem) {
  const id = sanitizeId(card.id, 'fc');
  const path = `${getBasePath(uid)}/flashcards/${id}`;
  await upsertDocWithCreatedAt(path, (createdAt) => buildFlashcardPayload(uid, card, createdAt));
}

export async function deleteFlashcardDoc(uid: string, cardId: string) {
  await removeDoc(`${getBasePath(uid)}/flashcards/${sanitizeId(cardId, 'fc')}`);
}

export async function saveGoalDoc(uid: string, goal: StudyGoal) {
  const id = sanitizeId(goal.id, 'goal');
  const path = `${getBasePath(uid)}/goals/${id}`;
  await upsertDocWithCreatedAt(path, (createdAt) => buildGoalPayload(uid, goal, createdAt));
}

export async function deleteGoalDoc(uid: string, goalId: string) {
  await removeDoc(`${getBasePath(uid)}/goals/${sanitizeId(goalId, 'goal')}`);
}

export async function saveActivityDoc(uid: string, item: RecentActivityItem) {
  const id = sanitizeId(item.id, 'act');
  const path = `${getBasePath(uid)}/activity/${id}`;
  await upsertDocWithCreatedAt(path, (createdAt) => buildActivityPayload(uid, item, createdAt));
}

export async function saveCustomModuleDoc(uid: string, mod: Module) {
  const id = sanitizeId(mod.id, 'mod');
  const path = `${getBasePath(uid)}/customModules/${id}`;
  await upsertDocWithCreatedAt(path, (createdAt) =>
    buildCustomModulePayload(uid, mod, createdAt)
  );
}

export async function deleteCustomModuleDoc(uid: string, moduleId: string) {
  await removeDoc(`${getBasePath(uid)}/customModules/${sanitizeId(moduleId, 'mod')}`);
}

// Explicit bulk upload (for copying local browser data or importing a JSON backup into the signed-in user's private cloud space)
export async function uploadWorkspaceToCloud(
  uid: string,
  state: NexoraState,
  deletedModuleIds: string[] = [],
  deletedLessonIds: string[] = []
) {
  const base = getBasePath(uid);
  const ops: Array<{ path: string; data: Record<string, unknown> }> = [
    {
      path: `${base}/meta/settings`,
      data: buildSettingsPayload(
        uid,
        state.settings,
        state.collections,
        deletedModuleIds,
        deletedLessonIds,
        state.lastVisitedLessonId,
        createdAtCache.get(`${base}/meta/settings`),
        state.customPaths ?? [],
        state.deletedPathIds ?? []
      ),
    },
    {
      path: `${base}/meta/profile`,
      data: buildProfilePayload(uid, state.profile, createdAtCache.get(`${base}/meta/profile`)),
    },
  ];

  for (const [lessonId, prog] of Object.entries(state.lessonProgress)) {
    const p = `${base}/lessonProgress/${sanitizeId(lessonId, 'lesson')}`;
    ops.push({ path: p, data: buildLessonProgressPayload(uid, prog, createdAtCache.get(p)) });
  }
  for (const note of state.notes.slice(0, 200)) {
    const p = `${base}/notes/${sanitizeId(note.id, 'note')}`;
    ops.push({ path: p, data: buildNotePayload(uid, note, createdAtCache.get(p)) });
  }
  for (const res of state.resources.slice(0, 200)) {
    const p = `${base}/resources/${sanitizeId(res.id, 'res')}`;
    ops.push({ path: p, data: buildResourcePayload(uid, res, createdAtCache.get(p)) });
  }
  for (const proj of state.projects.slice(0, 150)) {
    const p = `${base}/projects/${sanitizeId(proj.id, 'proj')}`;
    ops.push({ path: p, data: buildProjectPayload(uid, proj, createdAtCache.get(p)) });
  }
  for (const bm of state.bookmarks.slice(0, 200)) {
    const p = `${base}/bookmarks/${sanitizeId(bm.id, 'bm')}`;
    ops.push({ path: p, data: buildBookmarkPayload(uid, bm, createdAtCache.get(p)) });
  }
  for (const entry of state.journal.slice(0, 200)) {
    const p = `${base}/journal/${sanitizeId(entry.id, 'jrn')}`;
    ops.push({ path: p, data: buildJournalPayload(uid, entry, createdAtCache.get(p)) });
  }
  for (const term of state.glossary.slice(0, 200)) {
    const p = `${base}/glossary/${sanitizeId(term.id, 'gls')}`;
    ops.push({ path: p, data: buildGlossaryPayload(uid, term, createdAtCache.get(p)) });
  }
  for (const cmd of state.commands.slice(0, 200)) {
    const p = `${base}/commands/${sanitizeId(cmd.id, 'cmd')}`;
    ops.push({ path: p, data: buildCommandPayload(uid, cmd, createdAtCache.get(p)) });
  }
  for (const card of state.flashcards.slice(0, 200)) {
    const p = `${base}/flashcards/${sanitizeId(card.id, 'fc')}`;
    ops.push({ path: p, data: buildFlashcardPayload(uid, card, createdAtCache.get(p)) });
  }
  for (const goal of state.goals.slice(0, 150)) {
    const p = `${base}/goals/${sanitizeId(goal.id, 'goal')}`;
    ops.push({ path: p, data: buildGoalPayload(uid, goal, createdAtCache.get(p)) });
  }
  for (const item of state.recentActivity.slice(0, 8)) {
    const p = `${base}/activity/${sanitizeId(item.id, 'act')}`;
    ops.push({ path: p, data: buildActivityPayload(uid, item, createdAtCache.get(p)) });
  }

  for (let i = 0; i < ops.length; i += 350) {
    const batch = writeBatch(db);
    for (const op of ops.slice(i, i + 350)) {
      batch.set(doc(db, op.path), op.data);
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${base} (batch)`);
    }
  }
}

export async function clearPrivateCloudData(uid: string) {
  const base = getBasePath(uid);
  const subcollections = [
    'lessonProgress',
    'notes',
    'resources',
    'projects',
    'bookmarks',
    'journal',
    'glossary',
    'commands',
    'flashcards',
    'goals',
    'activity',
    'customModules',
  ];

  const pathsToDelete: string[] = [`${base}/meta/settings`, `${base}/meta/profile`];
  for (const sub of subcollections) {
    const items = await fetchOwnedCollection(uid, sub, 500);
    for (const item of items) {
      pathsToDelete.push(`${base}/${sub}/${item.id}`);
    }
  }

  for (let i = 0; i < pathsToDelete.length; i += 350) {
    const batch = writeBatch(db);
    for (const p of pathsToDelete.slice(i, i + 350)) {
      batch.delete(doc(db, p));
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${base} (batch delete)`);
    }
  }
  createdAtCache.clear();
}
