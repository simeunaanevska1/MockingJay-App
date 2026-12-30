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
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  BookmarkItem,
  CommandSnippet,
  FlashcardItem,
  GlossaryTerm,
  JournalEntry,
  LessonUserState,
  Module,
  NexoraState,
  NoteItem,
  PathId,
  ProjectItem,
  ResourceItem,
  StudyGoal,
} from '../types/nexora';

const MAX_LIST_FETCH = 100;
const PATH_IDS: PathId[] = ['cybersecurity', 'cloud', 'devops', 'programming'];
const knownExistingPaths = new Set<string>();

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  return cleaned || `doc-${Date.now()}`;
}

function clamp(val: string | undefined, max: number): string {
  return (val ?? '').slice(0, max);
}

function optClamp(val: string | undefined, max: number): string | undefined {
  if (val === undefined || val === null || val === '') return undefined;
  return val.slice(0, max);
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

function markExisting(col: string, id: string) {
  knownExistingPaths.add(`${col}/${id}`);
}

function hasExisting(col: string, id: string): boolean {
  return knownExistingPaths.has(`${col}/${id}`);
}

function buildMetaPayload(state: NexoraState, ownerUid?: string, isCreate = false): Record<string, unknown> {
  const profile = stripUndefined({
    name: clamp(state.profile.name, 160),
    headline: optClamp(state.profile.headline, 240),
    location: optClamp(state.profile.location, 120),
    university: optClamp(state.profile.university, 300),
    bio: optClamp(state.profile.bio, 4000),
    avatarUrl: optClamp(state.profile.avatarUrl, 2000),
    interests: state.profile.interests.slice(0, 30).map((s) => clamp(s, 100)),
    hobbies: state.profile.hobbies
      .filter((h) => h.trim().toLowerCase() !== 'romance')
      .slice(0, 30)
      .map((s) => clamp(s, 100)),
    favoriteTech: state.profile.favoriteTech.slice(0, 30).map((s) => clamp(s, 100)),
    learningPhilosophy: optClamp(state.profile.learningPhilosophy, 2000),
    journeyMilestones: state.profile.journeyMilestones.slice(0, 30).map((m) => ({
      year: clamp(m.year, 20),
      title: clamp(m.title, 200),
      detail: clamp(m.detail, 1000),
    })),
    socialLinks: state.profile.socialLinks.slice(0, 20).map((l) => ({
      label: clamp(l.label, 80),
      url: clamp(l.url, 500),
    })),
  });

  const settings = stripUndefined({
    theme: state.settings.theme === 'light' ? 'light' : 'dark',
    dailyGoalMinutes: Math.min(720, Math.max(5, Math.round(state.settings.dailyGoalMinutes || 60))),
    todayMinutesLogged: Math.min(1440, Math.max(0, Math.round(state.settings.todayMinutesLogged || 0))),
    streakDays: Math.min(10000, Math.max(0, Math.round(state.settings.streakDays || 0))),
    lastStudyDate: clamp(state.settings.lastStudyDate, 32),
    weeklyMinutes: state.settings.weeklyMinutes.slice(0, 14).map((w) => ({
      day: clamp(w.day, 16),
      date: clamp(w.date, 32),
      minutes: Math.min(1440, Math.max(0, Math.round(w.minutes || 0))),
    })),
  });

  const base: Record<string, unknown> = stripUndefined({
    version: Math.min(100, Math.max(1, state.version || 3)),
    profile,
    settings,
    collections: state.collections.slice(0, 50).map((c) => clamp(c, 100)),
    recentActivity: state.recentActivity.slice(0, 20).map((a) => ({
      id: sanitizeId(a.id),
      kind: a.kind,
      targetId: clamp(a.targetId, 128),
      title: clamp(a.title, 200),
      subtitle: clamp(a.subtitle, 200),
      timestamp: clamp(a.timestamp, 64),
    })),
    lastVisitedLessonId: optClamp(state.lastVisitedLessonId, 128),
    updatedAt: serverTimestamp(),
  });

  if (isCreate && ownerUid) {
    base.ownerId = ownerUid;
    base.isPublic = true;
    base.createdAt = serverTimestamp();
  }
  return base;
}

function buildModulePayload(mod: Module, ownerUid?: string, isCreate = false): Record<string, unknown> {
  const id = sanitizeId(mod.id);
  const base: Record<string, unknown> = {
    pathId: PATH_IDS.includes(mod.pathId) ? mod.pathId : 'cybersecurity',
    order: Math.min(500, Math.max(1, Math.round(mod.order || 1))),
    title: clamp(mod.title, 200) || 'Untitled Module',
    description: clamp(mod.description, 2000),
    lessons: mod.lessons.slice(0, 100),
    updatedAt: serverTimestamp(),
  };
  if (isCreate && ownerUid) {
    base.id = id;
    base.ownerId = ownerUid;
    base.isPublic = true;
    base.createdAt = serverTimestamp();
  }
  return base;
}

function buildProgressPayload(lessonId: string, prog: LessonUserState, ownerUid?: string, isCreate = false): Record<string, unknown> {
  const id = sanitizeId(lessonId);
  const base: Record<string, unknown> = stripUndefined({
    completed: Boolean(prog.completed),
    notes: clamp(prog.notes, 50000),
    whatILearned: clamp(prog.whatILearned, 20000),
    completedTaskIds: prog.completedTaskIds.slice(0, 100).map((t) => clamp(t, 128)),
    quizScore: prog.quizScore,
    lastAccessedAt: optClamp(prog.lastAccessedAt, 64),
    updatedAt: serverTimestamp(),
  });
  if (isCreate && ownerUid) {
    base.id = id;
    base.ownerId = ownerUid;
    base.isPublic = true;
    base.createdAt = serverTimestamp();
  }
  return base;
}

function buildNotePayload(note: NoteItem, ownerUid?: string, isCreate = false): Record<string, unknown> {
  const id = sanitizeId(note.id);
  const base: Record<string, unknown> = stripUndefined({
    title: clamp(note.title, 240) || 'Untitled Note',
    category: note.category,
    description: clamp(note.description, 1000),
    content: clamp(note.content, 100000),
    codeSnippet: note.codeSnippet
      ? {
          language: clamp(note.codeSnippet.language, 40),
          code: clamp(note.codeSnippet.code, 40000),
        }
      : undefined,
    links: note.links.slice(0, 30).map((l) => ({
      label: clamp(l.label, 200),
      url: clamp(l.url, 2000),
    })),
    linkedPathId: optClamp(note.linkedPathId, 40),
    linkedModuleId: optClamp(note.linkedModuleId, 128),
    linkedLessonId: optClamp(note.linkedLessonId, 128),
    updatedDate: clamp(note.updatedAt, 32),
    updatedAt: serverTimestamp(),
  });
  if (isCreate && ownerUid) {
    base.id = id;
    base.ownerId = ownerUid;
    base.isPublic = true;
    base.createdDate = clamp(note.createdAt, 32);
    base.createdAt = serverTimestamp();
  }
  return base;
}

function buildResourcePayload(res: ResourceItem, ownerUid?: string, isCreate = false): Record<string, unknown> {
  const id = sanitizeId(res.id);
  const base: Record<string, unknown> = stripUndefined({
    title: clamp(res.title, 240) || 'Untitled Resource',
    type: res.type,
    category: clamp(res.category, 80),
    description: clamp(res.description, 2000),
    url: optClamp(res.url, 2000),
    fileName: optClamp(res.fileName, 240),
    fileSize: optClamp(res.fileSize, 64),
    author: optClamp(res.author, 160),
    durationOrPages: optClamp(res.durationOrPages, 80),
    bookmarked: Boolean(res.bookmarked),
    addedAt: clamp(res.addedAt, 32),
    updatedAt: serverTimestamp(),
  });
  if (isCreate && ownerUid) {
    base.id = id;
    base.ownerId = ownerUid;
    base.isPublic = true;
    base.createdAt = serverTimestamp();
  }
  return base;
}

function buildProjectPayload(proj: ProjectItem, ownerUid?: string, isCreate = false): Record<string, unknown> {
  const id = sanitizeId(proj.id);
  const base: Record<string, unknown> = stripUndefined({
    title: clamp(proj.title, 240) || 'Untitled Project',
    category: clamp(proj.category, 80),
    status: proj.status,
    description: clamp(proj.description, 4000),
    technologies: proj.technologies.slice(0, 40).map((t) => clamp(t, 80)),
    documentation: clamp(proj.documentation, 50000),
    repoUrl: optClamp(proj.repoUrl, 2000),
    attachmentName: optClamp(proj.attachmentName, 240),
    updatedDate: clamp(proj.updatedAt, 32),
    updatedAt: serverTimestamp(),
  });
  if (isCreate && ownerUid) {
    base.id = id;
    base.ownerId = ownerUid;
    base.isPublic = true;
    base.createdDate = clamp(proj.createdAt, 32);
    base.createdAt = serverTimestamp();
  }
  return base;
}

function buildBookmarkPayload(bm: BookmarkItem, ownerUid?: string, isCreate = false): Record<string, unknown> {
  const id = sanitizeId(bm.id);
  const base: Record<string, unknown> = {
    title: clamp(bm.title, 240) || 'Untitled Bookmark',
    url: clamp(bm.url, 2000) || 'https://example.com',
    description: clamp(bm.description, 2000),
    category: clamp(bm.category, 80),
    collection: clamp(bm.collection, 100),
    comment: clamp(bm.comment, 2000),
    addedAt: clamp(bm.addedAt, 32),
    updatedAt: serverTimestamp(),
  };
  if (isCreate && ownerUid) {
    base.id = id;
    base.ownerId = ownerUid;
    base.isPublic = true;
    base.createdAt = serverTimestamp();
  }
  return base;
}

function buildJournalPayload(entry: JournalEntry, ownerUid?: string, isCreate = false): Record<string, unknown> {
  const id = sanitizeId(entry.id);
  const base: Record<string, unknown> = {
    date: clamp(entry.date, 32),
    title: clamp(entry.title, 240) || 'Study Entry',
    studyMinutes: Math.min(1440, Math.max(1, Math.round(entry.studyMinutes || 30))),
    focusArea: clamp(entry.focusArea, 120),
    summary: clamp(entry.summary, 10000),
    discoveries: clamp(entry.discoveries, 5000),
    updatedAt: serverTimestamp(),
  };
  if (isCreate && ownerUid) {
    base.id = id;
    base.ownerId = ownerUid;
    base.isPublic = true;
    base.createdAt = serverTimestamp();
  }
  return base;
}

function buildGlossaryPayload(term: GlossaryTerm, ownerUid?: string, isCreate = false): Record<string, unknown> {
  const id = sanitizeId(term.id);
  const base: Record<string, unknown> = stripUndefined({
    term: clamp(term.term, 160) || 'Term',
    category: clamp(term.category, 80),
    definition: clamp(term.definition, 4000) || 'Definition',
    example: optClamp(term.example, 2000),
    updatedAt: serverTimestamp(),
  });
  if (isCreate && ownerUid) {
    base.id = id;
    base.ownerId = ownerUid;
    base.isPublic = true;
    base.createdAt = serverTimestamp();
  }
  return base;
}

function buildCommandPayload(cmd: CommandSnippet, ownerUid?: string, isCreate = false): Record<string, unknown> {
  const id = sanitizeId(cmd.id);
  const base: Record<string, unknown> = stripUndefined({
    title: clamp(cmd.title, 200) || 'Command',
    category: cmd.category,
    command: clamp(cmd.command, 4000) || 'ls',
    explanation: clamp(cmd.explanation, 2000),
    exampleOutput: optClamp(cmd.exampleOutput, 4000),
    updatedAt: serverTimestamp(),
  });
  if (isCreate && ownerUid) {
    base.id = id;
    base.ownerId = ownerUid;
    base.isPublic = true;
    base.createdAt = serverTimestamp();
  }
  return base;
}

function buildFlashcardPayload(card: FlashcardItem, ownerUid?: string, isCreate = false): Record<string, unknown> {
  const id = sanitizeId(card.id);
  const base: Record<string, unknown> = {
    deck: clamp(card.deck, 100) || 'General',
    front: clamp(card.front, 2000) || 'Question',
    back: clamp(card.back, 4000) || 'Answer',
    mastered: Boolean(card.mastered),
    updatedAt: serverTimestamp(),
  };
  if (isCreate && ownerUid) {
    base.id = id;
    base.ownerId = ownerUid;
    base.isPublic = true;
    base.createdAt = serverTimestamp();
  }
  return base;
}

function buildGoalPayload(goal: StudyGoal, ownerUid?: string, isCreate = false): Record<string, unknown> {
  const id = sanitizeId(goal.id);
  const base: Record<string, unknown> = stripUndefined({
    title: clamp(goal.title, 240) || 'Study Goal',
    category: clamp(goal.category, 80),
    targetDate: clamp(goal.targetDate, 32),
    progressPercent: Math.min(100, Math.max(0, Math.round(goal.progressPercent || 0))),
    completed: Boolean(goal.completed),
    notes: optClamp(goal.notes, 2000),
    updatedAt: serverTimestamp(),
  });
  if (isCreate && ownerUid) {
    base.id = id;
    base.ownerId = ownerUid;
    base.isPublic = true;
    base.createdAt = serverTimestamp();
  }
  return base;
}

async function listPublic(colName: string): Promise<DocumentData[]> {
  try {
    const q = query(
      collection(db, colName),
      where('isPublic', '==', true),
      limit(MAX_LIST_FETCH)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      markExisting(colName, d.id);
      return { id: d.id, ...d.data() };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colName);
  }
}

export async function loadCloudWorkspace(fallback: NexoraState): Promise<{
  state: NexoraState;
  metaExists: boolean;
}> {
  knownExistingPaths.clear();
  let metaData: DocumentData | null = null;

  try {
    const metaSnap = await getDoc(doc(db, 'workspace', 'meta'));
    if (metaSnap.exists()) {
      markExisting('workspace', 'meta');
      metaData = metaSnap.data();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'workspace/meta');
  }

  if (!metaData) {
    return { state: fallback, metaExists: false };
  }

  const [
    modulesRaw,
    progressRaw,
    notesRaw,
    resourcesRaw,
    projectsRaw,
    bookmarksRaw,
    journalRaw,
    glossaryRaw,
    commandsRaw,
    flashcardsRaw,
    goalsRaw,
  ] = await Promise.all([
    listPublic('modules'),
    listPublic('lessonProgress'),
    listPublic('notes'),
    listPublic('resources'),
    listPublic('projects'),
    listPublic('bookmarks'),
    listPublic('journal'),
    listPublic('glossary'),
    listPublic('commands'),
    listPublic('flashcards'),
    listPublic('goals'),
  ]);

  const pathModules: Record<PathId, Module[]> = {
    cybersecurity: [],
    cloud: [],
    devops: [],
    programming: [],
  };

  for (const m of modulesRaw) {
    const pid = (m.pathId as PathId) in pathModules ? (m.pathId as PathId) : 'cybersecurity';
    pathModules[pid].push({
      id: m.id as string,
      pathId: pid,
      order: Number(m.order ?? 1),
      title: String(m.title ?? ''),
      description: String(m.description ?? ''),
      lessons: Array.isArray(m.lessons) ? m.lessons : [],
    });
  }
  for (const pid of PATH_IDS) {
    pathModules[pid].sort((a, b) => a.order - b.order);
  }

  const lessonProgress: Record<string, LessonUserState> = {};
  for (const p of progressRaw) {
    lessonProgress[p.id as string] = {
      completed: Boolean(p.completed),
      notes: String(p.notes ?? ''),
      whatILearned: String(p.whatILearned ?? ''),
      completedTaskIds: Array.isArray(p.completedTaskIds) ? p.completedTaskIds : [],
      quizScore: p.quizScore as LessonUserState['quizScore'],
      lastAccessedAt: p.lastAccessedAt as string | undefined,
    };
  }

  const notes: NoteItem[] = notesRaw.map((n) => ({
    id: n.id as string,
    title: String(n.title ?? ''),
    category: n.category as NoteItem['category'],
    description: String(n.description ?? ''),
    content: String(n.content ?? ''),
    codeSnippet: n.codeSnippet as NoteItem['codeSnippet'],
    links: Array.isArray(n.links) ? n.links : [],
    linkedPathId: n.linkedPathId as PathId | undefined,
    linkedModuleId: n.linkedModuleId as string | undefined,
    linkedLessonId: n.linkedLessonId as string | undefined,
    createdAt: String(n.createdDate ?? ''),
    updatedAt: String(n.updatedDate ?? ''),
  }));

  const resources: ResourceItem[] = resourcesRaw.map((r) => ({
    id: r.id as string,
    title: String(r.title ?? ''),
    type: r.type as ResourceItem['type'],
    category: String(r.category ?? ''),
    description: String(r.description ?? ''),
    url: r.url as string | undefined,
    fileName: r.fileName as string | undefined,
    fileSize: r.fileSize as string | undefined,
    author: r.author as string | undefined,
    durationOrPages: r.durationOrPages as string | undefined,
    bookmarked: Boolean(r.bookmarked),
    addedAt: String(r.addedAt ?? ''),
  }));

  const projects: ProjectItem[] = projectsRaw.map((p) => ({
    id: p.id as string,
    title: String(p.title ?? ''),
    category: p.category as ProjectItem['category'],
    status: p.status as ProjectItem['status'],
    description: String(p.description ?? ''),
    technologies: Array.isArray(p.technologies) ? p.technologies : [],
    documentation: String(p.documentation ?? ''),
    repoUrl: p.repoUrl as string | undefined,
    attachmentName: p.attachmentName as string | undefined,
    createdAt: String(p.createdDate ?? ''),
    updatedAt: String(p.updatedDate ?? ''),
  }));

  const bookmarks: BookmarkItem[] = bookmarksRaw.map((b) => ({
    id: b.id as string,
    title: String(b.title ?? ''),
    url: String(b.url ?? ''),
    description: String(b.description ?? ''),
    category: String(b.category ?? ''),
    collection: String(b.collection ?? ''),
    comment: String(b.comment ?? ''),
    addedAt: String(b.addedAt ?? ''),
  }));

  const journal: JournalEntry[] = journalRaw
    .map((j) => ({
      id: j.id as string,
      date: String(j.date ?? ''),
      title: String(j.title ?? ''),
      studyMinutes: Number(j.studyMinutes ?? 0),
      focusArea: String(j.focusArea ?? ''),
      summary: String(j.summary ?? ''),
      discoveries: String(j.discoveries ?? ''),
    }))
    .sort((a, b) => b.date.localeCompare(a.date));

  const glossary: GlossaryTerm[] = glossaryRaw.map((g) => ({
    id: g.id as string,
    term: String(g.term ?? ''),
    category: String(g.category ?? ''),
    definition: String(g.definition ?? ''),
    example: g.example as string | undefined,
  }));

  const commands: CommandSnippet[] = commandsRaw.map((c) => ({
    id: c.id as string,
    title: String(c.title ?? ''),
    category: c.category as CommandSnippet['category'],
    command: String(c.command ?? ''),
    explanation: String(c.explanation ?? ''),
    exampleOutput: c.exampleOutput as string | undefined,
  }));

  const flashcards: FlashcardItem[] = flashcardsRaw.map((f) => ({
    id: f.id as string,
    deck: String(f.deck ?? ''),
    front: String(f.front ?? ''),
    back: String(f.back ?? ''),
    mastered: Boolean(f.mastered),
  }));

  const goals: StudyGoal[] = goalsRaw.map((g) => ({
    id: g.id as string,
    title: String(g.title ?? ''),
    category: String(g.category ?? ''),
    targetDate: String(g.targetDate ?? ''),
    progressPercent: Number(g.progressPercent ?? 0),
    completed: Boolean(g.completed),
    notes: g.notes as string | undefined,
  }));

  const rawProfile = (metaData.profile ?? {}) as Partial<NexoraState['profile']>;
  const rawSettings = (metaData.settings ?? {}) as Partial<NexoraState['settings']>;

  return {
    metaExists: true,
    state: {
      version: Number(metaData.version ?? fallback.version),
      pathModules,
      lessonProgress,
      notes,
      resources,
      projects,
      bookmarks,
      collections: Array.isArray(metaData.collections) ? metaData.collections : fallback.collections,
      journal,
      glossary,
      commands,
      flashcards,
      goals,
      profile: {
        ...fallback.profile,
        ...rawProfile,
        bio:
          !rawProfile.bio ||
          rawProfile.bio.startsWith('I built Mockingjay as my personal corner of the web') ||
          rawProfile.bio.startsWith('I built NEXORA as my personal corner of the web')
            ? fallback.profile.bio
            : rawProfile.bio,
        hobbies: (rawProfile.hobbies ?? fallback.profile.hobbies).filter(
          (h) => h.trim().toLowerCase() !== 'romance'
        ),
      },
      settings: {
        ...fallback.settings,
        ...rawSettings,
      },
      recentActivity: Array.isArray(metaData.recentActivity) ? metaData.recentActivity : [],
      lastVisitedLessonId: metaData.lastVisitedLessonId as string | undefined,
    },
  };
}

async function upsertDoc(
  col: string,
  rawId: string,
  buildPayload: (ownerUid: string | undefined, isCreate: boolean) => Record<string, unknown>,
  ownerUid: string
): Promise<void> {
  const id = sanitizeId(rawId);
  const path = `${col}/${id}`;
  const ref = doc(db, col, id);
  try {
    if (hasExisting(col, id)) {
      await updateDoc(ref, buildPayload(ownerUid, false));
    } else {
      await setDoc(ref, buildPayload(ownerUid, true));
      markExisting(col, id);
    }
  } catch (error) {
    handleFirestoreError(error, hasExisting(col, id) ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

async function removeDoc(col: string, rawId: string): Promise<void> {
  const id = sanitizeId(rawId);
  const path = `${col}/${id}`;
  try {
    await deleteDoc(doc(db, col, id));
    knownExistingPaths.delete(path);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export const saveWorkspaceMeta = (state: NexoraState, ownerUid: string) =>
  upsertDoc('workspace', 'meta', (uid, isCreate) => buildMetaPayload(state, uid, isCreate), ownerUid);

export const saveModuleDoc = (mod: Module, ownerUid: string) =>
  upsertDoc('modules', mod.id, (uid, isCreate) => buildModulePayload(mod, uid, isCreate), ownerUid);

export const deleteModuleDoc = (moduleId: string) => removeDoc('modules', moduleId);

export const saveProgressDoc = (lessonId: string, prog: LessonUserState, ownerUid: string) =>
  upsertDoc('lessonProgress', lessonId, (uid, isCreate) => buildProgressPayload(lessonId, prog, uid, isCreate), ownerUid);

export const saveNoteDoc = (note: NoteItem, ownerUid: string) =>
  upsertDoc('notes', note.id, (uid, isCreate) => buildNotePayload(note, uid, isCreate), ownerUid);

export const deleteNoteDoc = (noteId: string) => removeDoc('notes', noteId);

export const saveResourceDoc = (res: ResourceItem, ownerUid: string) =>
  upsertDoc('resources', res.id, (uid, isCreate) => buildResourcePayload(res, uid, isCreate), ownerUid);

export const deleteResourceDoc = (id: string) => removeDoc('resources', id);

export const saveProjectDoc = (proj: ProjectItem, ownerUid: string) =>
  upsertDoc('projects', proj.id, (uid, isCreate) => buildProjectPayload(proj, uid, isCreate), ownerUid);

export const deleteProjectDoc = (id: string) => removeDoc('projects', id);

export const saveBookmarkDoc = (bm: BookmarkItem, ownerUid: string) =>
  upsertDoc('bookmarks', bm.id, (uid, isCreate) => buildBookmarkPayload(bm, uid, isCreate), ownerUid);

export const deleteBookmarkDoc = (id: string) => removeDoc('bookmarks', id);

export const saveJournalDoc = (entry: JournalEntry, ownerUid: string) =>
  upsertDoc('journal', entry.id, (uid, isCreate) => buildJournalPayload(entry, uid, isCreate), ownerUid);

export const deleteJournalDoc = (id: string) => removeDoc('journal', id);

export const saveGlossaryDoc = (term: GlossaryTerm, ownerUid: string) =>
  upsertDoc('glossary', term.id, (uid, isCreate) => buildGlossaryPayload(term, uid, isCreate), ownerUid);

export const deleteGlossaryDoc = (id: string) => removeDoc('glossary', id);

export const saveCommandDoc = (cmd: CommandSnippet, ownerUid: string) =>
  upsertDoc('commands', cmd.id, (uid, isCreate) => buildCommandPayload(cmd, uid, isCreate), ownerUid);

export const deleteCommandDoc = (id: string) => removeDoc('commands', id);

export const saveFlashcardDoc = (card: FlashcardItem, ownerUid: string) =>
  upsertDoc('flashcards', card.id, (uid, isCreate) => buildFlashcardPayload(card, uid, isCreate), ownerUid);

export const deleteFlashcardDoc = (id: string) => removeDoc('flashcards', id);

export const saveGoalDoc = (goal: StudyGoal, ownerUid: string) =>
  upsertDoc('goals', goal.id, (uid, isCreate) => buildGoalPayload(goal, uid, isCreate), ownerUid);

export const deleteGoalDoc = (id: string) => removeDoc('goals', id);

/**
 * Uploads an entire local NexoraState snapshot to Firestore in batches.
 * Used for first-time cloud publishing or importing a JSON backup.
 */
export async function pushFullStateToCloud(state: NexoraState, ownerUid: string): Promise<void> {
  try {
    const ops: Array<{ col: string; id: string; data: Record<string, unknown> }> = [];
    ops.push({
      col: 'workspace',
      id: 'meta',
      data: buildMetaPayload(state, ownerUid, !hasExisting('workspace', 'meta')),
    });
    for (const pid of PATH_IDS) {
      for (const m of state.pathModules[pid] ?? []) {
        const id = sanitizeId(m.id);
        ops.push({ col: 'modules', id, data: buildModulePayload(m, ownerUid, !hasExisting('modules', id)) });
      }
    }
    for (const [lessonId, prog] of Object.entries(state.lessonProgress)) {
      const id = sanitizeId(lessonId);
      ops.push({ col: 'lessonProgress', id, data: buildProgressPayload(id, prog, ownerUid, !hasExisting('lessonProgress', id)) });
    }
    for (const n of state.notes) {
      const id = sanitizeId(n.id);
      ops.push({ col: 'notes', id, data: buildNotePayload(n, ownerUid, !hasExisting('notes', id)) });
    }
    for (const r of state.resources) {
      const id = sanitizeId(r.id);
      ops.push({ col: 'resources', id, data: buildResourcePayload(r, ownerUid, !hasExisting('resources', id)) });
    }
    for (const p of state.projects) {
      const id = sanitizeId(p.id);
      ops.push({ col: 'projects', id, data: buildProjectPayload(p, ownerUid, !hasExisting('projects', id)) });
    }
    for (const b of state.bookmarks) {
      const id = sanitizeId(b.id);
      ops.push({ col: 'bookmarks', id, data: buildBookmarkPayload(b, ownerUid, !hasExisting('bookmarks', id)) });
    }
    for (const j of state.journal) {
      const id = sanitizeId(j.id);
      ops.push({ col: 'journal', id, data: buildJournalPayload(j, ownerUid, !hasExisting('journal', id)) });
    }
    for (const g of state.glossary) {
      const id = sanitizeId(g.id);
      ops.push({ col: 'glossary', id, data: buildGlossaryPayload(g, ownerUid, !hasExisting('glossary', id)) });
    }
    for (const c of state.commands) {
      const id = sanitizeId(c.id);
      ops.push({ col: 'commands', id, data: buildCommandPayload(c, ownerUid, !hasExisting('commands', id)) });
    }
    for (const f of state.flashcards) {
      const id = sanitizeId(f.id);
      ops.push({ col: 'flashcards', id, data: buildFlashcardPayload(f, ownerUid, !hasExisting('flashcards', id)) });
    }
    for (const goal of state.goals) {
      const id = sanitizeId(goal.id);
      ops.push({ col: 'goals', id, data: buildGoalPayload(goal, ownerUid, !hasExisting('goals', id)) });
    }

    const CHUNK = 400;
    for (let i = 0; i < ops.length; i += CHUNK) {
      const batch = writeBatch(db);
      for (const op of ops.slice(i, i + CHUNK)) {
        const ref = doc(db, op.col, op.id);
        if (hasExisting(op.col, op.id)) batch.update(ref, op.data);
        else batch.set(ref, op.data);
      }
      await batch.commit();
      for (const op of ops.slice(i, i + CHUNK)) {
        markExisting(op.col, op.id);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'workspace/meta');
  }
}
