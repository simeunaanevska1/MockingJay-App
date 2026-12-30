import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookMarked,
  BookOpen,
  Compass,
  FolderGit2,
  NotebookPen,
  Search,
  Terminal,
  X,
} from 'lucide-react';
import { getAllLessons } from '../utils/progress';
import type { LearningPath, NexoraState, ToolsTab, ViewRoute } from '../types/nexora';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
  state: NexoraState;
  paths: LearningPath[];
  onSelectLesson: (lessonId: string) => void;
  onNavigate: (view: ViewRoute, toolsTab?: ToolsTab) => void;
}

interface SearchResult {
  id: string;
  kind: string;
  title: string;
  subtitle: string;
  icon: typeof Compass;
  onOpen: () => void;
}

export function GlobalSearchModal({
  open,
  onClose,
  state,
  paths,
  onSelectLesson,
  onNavigate,
}: GlobalSearchModalProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const allLessons = useMemo(() => getAllLessons(state.pathModules, paths), [state.pathModules, paths]);

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    const out: SearchResult[] = [];

    for (const { lesson, module, path } of allLessons) {
      if (
        !q ||
        lesson.title.toLowerCase().includes(q) ||
        lesson.summary.toLowerCase().includes(q) ||
        module.title.toLowerCase().includes(q) ||
        path.title.toLowerCase().includes(q)
      ) {
        out.push({
          id: `l-${lesson.id}`,
          kind: 'Lesson',
          title: lesson.title,
          subtitle: `${path.shortTitle} · ${module.title}`,
          icon: Compass,
          onOpen: () => {
            onSelectLesson(lesson.id);
            onClose();
          },
        });
      }
    }

    for (const note of state.notes) {
      if (
        !q ||
        note.title.toLowerCase().includes(q) ||
        note.category.toLowerCase().includes(q) ||
        note.description.toLowerCase().includes(q) ||
        note.content.toLowerCase().includes(q)
      ) {
        out.push({
          id: `n-${note.id}`,
          kind: 'Note',
          title: note.title,
          subtitle: `Notes · ${note.category}`,
          icon: NotebookPen,
          onOpen: () => {
            onNavigate('notes');
            onClose();
          },
        });
      }
    }

    for (const res of state.resources) {
      if (
        !q ||
        res.title.toLowerCase().includes(q) ||
        res.category.toLowerCase().includes(q) ||
        res.description.toLowerCase().includes(q)
      ) {
        out.push({
          id: `r-${res.id}`,
          kind: 'Resource',
          title: res.title,
          subtitle: `${res.type} · ${res.category}`,
          icon: BookOpen,
          onOpen: () => {
            onNavigate('resources');
            onClose();
          },
        });
      }
    }

    for (const proj of state.projects) {
      if (
        !q ||
        proj.title.toLowerCase().includes(q) ||
        proj.description.toLowerCase().includes(q) ||
        proj.technologies.some((t) => t.toLowerCase().includes(q))
      ) {
        out.push({
          id: `p-${proj.id}`,
          kind: 'Project',
          title: proj.title,
          subtitle: `${proj.category} · ${proj.status}`,
          icon: FolderGit2,
          onOpen: () => {
            onNavigate('projects');
            onClose();
          },
        });
      }
    }

    for (const bm of state.bookmarks) {
      if (
        !q ||
        bm.title.toLowerCase().includes(q) ||
        bm.collection.toLowerCase().includes(q) ||
        bm.description.toLowerCase().includes(q)
      ) {
        out.push({
          id: `b-${bm.id}`,
          kind: 'Bookmark',
          title: bm.title,
          subtitle: `${bm.collection} · ${bm.category}`,
          icon: Bookmark,
          onOpen: () => {
            onNavigate('bookmarks');
            onClose();
          },
        });
      }
    }

    for (const cmd of state.commands) {
      if (
        !q ||
        cmd.title.toLowerCase().includes(q) ||
        cmd.command.toLowerCase().includes(q) ||
        cmd.category.toLowerCase().includes(q)
      ) {
        out.push({
          id: `c-${cmd.id}`,
          kind: 'Command',
          title: cmd.title,
          subtitle: `${cmd.category} · ${cmd.command}`,
          icon: Terminal,
          onOpen: () => {
            onNavigate('tools', 'commands');
            onClose();
          },
        });
      }
    }

    for (const term of state.glossary) {
      if (
        !q ||
        term.term.toLowerCase().includes(q) ||
        term.definition.toLowerCase().includes(q)
      ) {
        out.push({
          id: `g-${term.id}`,
          kind: 'Glossary',
          title: term.term,
          subtitle: `${term.category} · Definition`,
          icon: BookMarked,
          onOpen: () => {
            onNavigate('tools', 'glossary');
            onClose();
          },
        });
      }
    }

    return q ? out.slice(0, 24) : out.slice(0, 12);
  }, [query, allLessons, state, onSelectLesson, onNavigate, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Global search"
    >
      <div
        className="fixed inset-0 bg-black/65 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-2xl rounded-2xl nx-surface shadow-2xl overflow-hidden nx-fade-in">
        <div className="flex items-center gap-3 px-4 h-14 border-b nx-divider">
          <Search className="w-5 h-5 nx-text-muted shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type to search lessons, notes, resources, projects, commands..."
            className="flex-1 bg-transparent text-sm sm:text-base nx-text-primary placeholder:nx-text-muted focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="p-1.5 rounded-lg nx-text-muted hover:nx-text-primary cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="py-12 px-4 text-center">
              <p className="text-sm font-medium nx-text-primary">No matches found</p>
              <p className="text-xs nx-text-muted mt-1">
                Try searching for Networking, Docker, IAM, SQL, or a note title.
              </p>
            </div>
          ) : (
            <div className="space-y-0.5">
              {results.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={item.onOpen}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left nx-hover transition-colors cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-lg bg-[#D8B878]/14 flex items-center justify-center nx-text-gold shrink-0">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium nx-text-primary truncate">
                        {item.title}
                      </div>
                      <div className="text-xs nx-text-muted truncate">{item.subtitle}</div>
                    </div>
                    <span className="text-xs nx-text-muted shrink-0">{item.kind}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
