import { LEARNING_PATHS } from '../data/curriculum';
import type {
  LearningPath,
  Lesson,
  LessonUserState,
  Module,
  PathId,
  ProgressStatus,
} from '../types/nexora';

export function getActiveLearningPaths(
  customPaths?: LearningPath[],
  deletedPathIds?: string[]
): LearningPath[] {
  const deletedSet = new Set(deletedPathIds ?? []);
  const out: LearningPath[] = LEARNING_PATHS.filter((p) => !deletedSet.has(p.id));
  for (const cp of customPaths ?? []) {
    if (!deletedSet.has(cp.id) && !out.some((p) => p.id === cp.id)) {
      out.push(cp);
    }
  }
  return out;
}

export function getModuleProgress(
  mod: Module,
  lessonProgress: Record<string, LessonUserState>
): { completed: number; total: number; percent: number; status: ProgressStatus } {
  const total = mod.lessons.length;
  const completed = mod.lessons.filter((l) => lessonProgress[l.id]?.completed).length;
  const anyStarted = mod.lessons.some((l) => {
    const p = lessonProgress[l.id];
    return p && (p.completed || (p.completedTaskIds?.length ?? 0) > 0 || p.notes?.trim() || p.whatILearned?.trim());
  });
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  let status: ProgressStatus = 'Not Started';
  if (total > 0 && completed === total) status = 'Completed';
  else if (completed > 0 || anyStarted) status = 'In Progress';
  return { completed, total, percent, status };
}

export function getPathProgress(
  path: LearningPath,
  lessonProgress: Record<string, LessonUserState>,
  modulesOverride?: Module[]
): {
  completedLessons: number;
  totalLessons: number;
  completedModules: number;
  totalModules: number;
  percent: number;
  status: ProgressStatus;
} {
  const modules = modulesOverride ?? path.modules;
  let completedLessons = 0;
  let totalLessons = 0;
  let completedModules = 0;
  let anyInProgress = false;

  for (const mod of modules) {
    const mp = getModuleProgress(mod, lessonProgress);
    completedLessons += mp.completed;
    totalLessons += mp.total;
    if (mp.status === 'Completed') completedModules += 1;
    if (mp.status === 'In Progress') anyInProgress = true;
  }

  const percent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
  let status: ProgressStatus = 'Not Started';
  if (totalLessons > 0 && completedLessons === totalLessons) status = 'Completed';
  else if (completedLessons > 0 || anyInProgress) status = 'In Progress';

  return {
    completedLessons,
    totalLessons,
    completedModules,
    totalModules: modules.length,
    percent,
    status,
  };
}

export function getAllLessons(
  pathModules?: Record<PathId, Module[]>,
  paths: LearningPath[] = LEARNING_PATHS
): { lesson: Lesson; module: Module; path: LearningPath }[] {
  const rows: { lesson: Lesson; module: Module; path: LearningPath }[] = [];
  for (const path of paths) {
    const mods = pathModules?.[path.id] ?? path.modules;
    for (const module of mods) {
      for (const lesson of module.lessons) {
        rows.push({ lesson, module, path });
      }
    }
  }
  return rows;
}

export function findLessonContext(
  lessonId: string,
  pathModules?: Record<PathId, Module[]>,
  paths: LearningPath[] = LEARNING_PATHS
): { lesson: Lesson; module: Module; path: LearningPath; prev?: Lesson; next?: Lesson } | null {
  const all = getAllLessons(pathModules, paths);
  const idx = all.findIndex((item) => item.lesson.id === lessonId);
  if (idx === -1) return null;
  const current = all[idx];
  const prev = idx > 0 && all[idx - 1].path.id === current.path.id ? all[idx - 1].lesson : undefined;
  const next = idx < all.length - 1 && all[idx + 1].path.id === current.path.id ? all[idx + 1].lesson : undefined;
  return { ...current, prev, next };
}

export function getPathById(
  pathId: PathId,
  paths: LearningPath[] = LEARNING_PATHS
): LearningPath | undefined {
  return paths.find((p) => p.id === pathId);
}

export function getGlobalProgress(
  lessonProgress: Record<string, LessonUserState>,
  pathModules?: Record<PathId, Module[]>,
  paths: LearningPath[] = LEARNING_PATHS
) {
  let completedLessons = 0;
  let totalLessons = 0;
  let completedModules = 0;
  let totalModules = 0;
  for (const path of paths) {
    const pp = getPathProgress(path, lessonProgress, pathModules?.[path.id]);
    completedLessons += pp.completedLessons;
    totalLessons += pp.totalLessons;
    completedModules += pp.completedModules;
    totalModules += pp.totalModules;
  }
  const percent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
  return { completedLessons, totalLessons, completedModules, totalModules, percent };
}

export function formatShortDate(isoOrDate: string): string {
  if (!isoOrDate) return '';
  const d = new Date(isoOrDate.includes('T') ? isoOrDate : `${isoOrDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return isoOrDate;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
