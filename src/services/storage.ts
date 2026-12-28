import type { NexoraState } from '../types/nexora';

const STORAGE_KEY = 'nexora_workspace_state_v3';

/**
 * Persistence Repository Layer
 * ----------------------------
 * Currently stores state in localStorage so the frontend is fully interactive
 * with zero backend required. When you connect your own backend (REST/SQL/GraphQL),
 * replace the bodies of loadNexoraState() and saveNexoraState() with API calls.
 */

export function loadNexoraState(fallback: NexoraState): NexoraState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<NexoraState>;
    if (!parsed || typeof parsed !== 'object') return fallback;
    return {
      ...fallback,
      ...parsed,
      pathModules: {
        ...fallback.pathModules,
        ...(parsed.pathModules ?? {}),
      },
      settings: {
        ...fallback.settings,
        ...(parsed.settings ?? {}),
      },
      profile: {
        ...fallback.profile,
        ...(parsed.profile ?? {}),
        hobbies: (parsed.profile?.hobbies ?? fallback.profile.hobbies).filter(
          (hobby) => hobby.trim().toLowerCase() !== 'romance'
        ),
      },
    };
  } catch {
    return fallback;
  }
}

export function saveNexoraState(state: NexoraState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Handle storage quota gracefully without interrupting the user's session
  }
}

export function clearNexoraState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage removal errors
  }
}

export function exportStateAsJson(state: NexoraState): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `nexora-backup-${stamp}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadTextFile(filename: string, content: string, mime = 'text/markdown'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
