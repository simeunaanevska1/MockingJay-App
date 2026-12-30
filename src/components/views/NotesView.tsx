import { useMemo, useState } from 'react';
import {
  Copy,
  ExternalLink,
  Link2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { LEARNING_PATHS } from '../../data/curriculum';
import { formatShortDate, generateId } from '../../utils/progress';
import type { Module, NoteCategory, NoteItem, PathId } from '../../types/nexora';

const NOTE_CATEGORIES: NoteCategory[] = [
  'Networking',
  'Linux',
  'Cybersecurity',
  'Cryptography',
  'Cloud Computing',
  'Docker and Kubernetes',
  'Programming',
  'Databases',
];

interface NotesViewProps {
  notes: NoteItem[];
  pathModules: Record<PathId, Module[]>;
  onSaveNote: (note: NoteItem) => void;
  onDeleteNote: (noteId: string) => void;
  onOpenLesson: (lessonId: string) => void;
}

export function NotesView({ notes, pathModules, onSaveNote, onDeleteNote, onOpenLesson }: NotesViewProps) {
  const { isOwner } = useAuth();
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | NoteCategory>('All');
  const [activeNoteId, setActiveNoteId] = useState<string | null>(notes[0]?.id ?? null);
  const [editing, setEditing] = useState<NoteItem | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [linkLabel, setLinkLabel] = useState('');
  const [linkUrl, setLinkUrl] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes.filter((n) => {
      const catMatch = selectedCategory === 'All' || n.category === selectedCategory;
      const qMatch =
        !q ||
        n.title.toLowerCase().includes(q) ||
        n.description.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.category.toLowerCase().includes(q);
      return catMatch && qMatch;
    });
  }, [notes, query, selectedCategory]);

  const activeNote = filtered.find((n) => n.id === activeNoteId) ?? filtered[0] ?? null;

  const openNewEditor = () => {
    const today = new Date().toISOString().slice(0, 10);
    setEditing({
      id: generateId('note'),
      title: '',
      category: selectedCategory === 'All' ? 'Networking' : selectedCategory,
      description: '',
      content: '',
      codeSnippet: { language: 'bash', code: '' },
      links: [],
      createdAt: today,
      updatedAt: today,
    });
    setLinkLabel('');
    setLinkUrl('');
  };

  const openEditEditor = (note: NoteItem) => {
    setEditing({
      ...note,
      codeSnippet: note.codeSnippet ? { ...note.codeSnippet } : { language: 'bash', code: '' },
      links: [...note.links],
    });
    setLinkLabel('');
    setLinkUrl('');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.title.trim()) return;
    const cleaned: NoteItem = {
      ...editing,
      title: editing.title.trim(),
      description: editing.description.trim(),
      codeSnippet:
        editing.codeSnippet && editing.codeSnippet.code.trim()
          ? { language: editing.codeSnippet.language || 'text', code: editing.codeSnippet.code }
          : undefined,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    onSaveNote(cleaned);
    setActiveNoteId(cleaned.id);
    setEditing(null);
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const selectedPathModules = editing?.linkedPathId ? pathModules[editing.linkedPathId] ?? [] : [];
  const selectedModuleObj = selectedPathModules.find((m) => m.id === editing?.linkedModuleId);

  const getLinkedLabel = (note: NoteItem): string | null => {
    if (!note.linkedPathId) return null;
    const p = LEARNING_PATHS.find((item) => item.id === note.linkedPathId);
    if (!p) return null;
    const m = (pathModules[p.id] ?? []).find((item) => item.id === note.linkedModuleId);
    const l = m?.lessons.find((item) => item.id === note.linkedLessonId);
    return [p.shortTitle, m?.title, l?.title].filter(Boolean).join(' · ');
  };

  return (
    <div className="space-y-6 nx-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1
            className="text-3xl font-bold tracking-tight nx-text-primary"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            My Notes
          </h1>
          <p className="mt-1 text-sm sm:text-base nx-text-secondary">
            Centralized knowledge library linked directly to your learning paths and lessons.
          </p>
        </div>

        {isOwner && (
          <button
            type="button"
            onClick={openNewEditor}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl nx-btn-primary text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>New Note</span>
          </button>
        )}
      </div>

      {/* Search + Category Filter */}
      <div className="flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 nx-text-muted absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes, commands, topics..."
            className="w-full h-10 pl-10 pr-4 rounded-xl nx-input text-sm"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(['All', ...NOTE_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? 'nx-btn-primary font-semibold'
                  : 'nx-surface nx-text-secondary hover:nx-text-primary'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Split List + Reader */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-2.5">
          {filtered.length === 0 ? (
            <div className="nx-surface rounded-2xl p-8 text-center">
              <p className="text-sm font-medium nx-text-primary">No notes found</p>
              <p className="text-xs nx-text-muted mt-1">Create a note or clear your filters.</p>
            </div>
          ) : (
            filtered.map((note) => {
              const selected = activeNote?.id === note.id;
              return (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => setActiveNoteId(note.id)}
                  className={`w-full text-left p-4 rounded-2xl transition-all cursor-pointer ${
                    selected
                      ? 'bg-[#E0A44D]/12 border border-[#E0A44D]/65'
                      : 'nx-surface hover:border-[#E0A44D]/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs nx-text-muted mb-1">
                    <span className="truncate">{note.category}</span>
                    <span className="tabular-nums shrink-0">{formatShortDate(note.updatedAt)}</span>
                  </div>
                  <h3 className="text-sm font-semibold nx-text-primary truncate">{note.title}</h3>
                  {note.description && (
                    <p className="text-xs nx-text-secondary line-clamp-2 mt-1">{note.description}</p>
                  )}
                </button>
              );
            })
          )}
        </div>

        <div className="lg:col-span-7">
          {activeNote ? (
            <article className="nx-surface rounded-2xl p-6 sm:p-8 space-y-6">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1.5 min-w-0">
                  <div className="text-xs nx-text-muted tabular-nums">
                    {activeNote.category} · Updated {formatShortDate(activeNote.updatedAt)}
                  </div>
                  <h2 className="text-2xl font-bold nx-text-primary">{activeNote.title}</h2>
                  {activeNote.description && (
                    <p className="text-sm nx-text-secondary">{activeNote.description}</p>
                  )}
                </div>

                {isOwner && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditEditor(activeNote)}
                      aria-label="Edit note"
                      className="p-2 rounded-lg nx-surface-elevated nx-text-secondary hover:nx-text-primary cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteNote(activeNote.id);
                        setActiveNoteId(null);
                      }}
                      aria-label="Delete note"
                      className="p-2 rounded-lg nx-surface-elevated nx-text-secondary hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Linked Path / Module / Lesson */}
              {getLinkedLabel(activeNote) && (
                <div className="flex flex-wrap items-center gap-2 text-xs nx-text-secondary border-y nx-divider py-3">
                  <Link2 className="w-3.5 h-3.5 nx-text-gold" aria-hidden="true" />
                  <span>Linked to:</span>
                  {activeNote.linkedLessonId ? (
                    <button
                      type="button"
                      onClick={() => onOpenLesson(activeNote.linkedLessonId!)}
                      className="nx-text-gold hover:underline font-medium cursor-pointer"
                    >
                      {getLinkedLabel(activeNote)}
                    </button>
                  ) : (
                    <span>{getLinkedLabel(activeNote)}</span>
                  )}
                </div>
              )}

              <div className="whitespace-pre-wrap text-sm sm:text-[15px] nx-text-secondary leading-relaxed">
                {activeNote.content}
              </div>

              {activeNote.codeSnippet && (
                <div className="rounded-xl overflow-hidden border border-[#262D38] bg-[#0D1117]">
                  <div className="flex items-center justify-between px-4 py-2 border-b border-[#262D38] text-xs text-[#A1A1AA]">
                    <span>{activeNote.codeSnippet.language}</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(activeNote.id, activeNote.codeSnippet!.code)}
                      className="inline-flex items-center gap-1 hover:text-[#F0F3F6] cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{copiedId === activeNote.id ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <pre className="p-4 text-xs sm:text-sm font-mono text-[#F0F3F6] overflow-x-auto leading-relaxed">
                    <code>{activeNote.codeSnippet.code}</code>
                  </pre>
                </div>
              )}

              {activeNote.links.length > 0 && (
                <div className="space-y-2 border-t nx-divider pt-4">
                  <h3 className="text-xs font-medium nx-text-muted">Related Links</h3>
                  <div className="space-y-1.5">
                    {activeNote.links.map((lk) => (
                      <a
                        key={lk.url}
                        href={lk.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm nx-text-gold hover:underline mr-5"
                      >
                        <span>{lk.label}</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </article>
          ) : (
            <div className="nx-surface rounded-2xl p-12 text-center">
              <p className="text-sm nx-text-muted">Select a note to read, or create your first entry.</p>
            </div>
          )}
        </div>
      </div>

      {/* Create / Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-black/65 backdrop-blur-sm" onClick={() => setEditing(null)} />
          <form
            onSubmit={handleSave}
            className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl nx-surface p-6 space-y-4 shadow-2xl nx-fade-in"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold nx-text-primary">
                {notes.some((n) => n.id === editing.id) ? 'Edit Note' : 'New Note'}
              </h2>
              <button type="button" onClick={() => setEditing(null)} className="p-1.5 nx-text-muted hover:nx-text-primary cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
                <span>Title</span>
                <input
                  required
                  type="text"
                  value={editing.title}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  placeholder="e.g., Wireshark Display Filters"
                  className="w-full h-10 px-3 rounded-xl nx-input text-sm font-normal"
                />
              </label>

              <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
                <span>Category</span>
                <select
                  value={editing.category}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value as NoteCategory })}
                  className="w-full h-10 px-3 rounded-xl nx-input text-sm font-normal"
                >
                  {NOTE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
              <span>Short Description</span>
              <input
                type="text"
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                placeholder="One-line summary of what this note covers"
                className="w-full h-10 px-3 rounded-xl nx-input text-sm font-normal"
              />
            </label>

            <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
              <span>Note Body</span>
              <textarea
                rows={5}
                value={editing.content}
                onChange={(e) => setEditing({ ...editing, content: e.target.value })}
                placeholder="Write key concepts, explanations, bullet points, or checklists..."
                className="w-full p-3 rounded-xl nx-input text-sm font-normal resize-y"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
                <span>Snippet Language</span>
                <input
                  type="text"
                  value={editing.codeSnippet?.language ?? 'bash'}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      codeSnippet: { language: e.target.value, code: editing.codeSnippet?.code ?? '' },
                    })
                  }
                  className="w-full h-10 px-3 rounded-xl nx-input text-sm font-mono font-normal"
                />
              </label>
              <label className="block sm:col-span-3 space-y-1.5 text-xs font-medium nx-text-secondary">
                <span>Code or Command Snippet (optional)</span>
                <textarea
                  rows={2}
                  value={editing.codeSnippet?.code ?? ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      codeSnippet: { language: editing.codeSnippet?.language ?? 'bash', code: e.target.value },
                    })
                  }
                  placeholder="ss -tulnp"
                  className="w-full p-3 rounded-xl nx-input text-xs font-mono font-normal resize-y"
                />
              </label>
            </div>

            {/* Link to Learning Path / Module / Lesson */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-t nx-divider pt-4">
              <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
                <span>Link Learning Path</span>
                <select
                  value={editing.linkedPathId ?? ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      linkedPathId: (e.target.value || undefined) as PathId | undefined,
                      linkedModuleId: undefined,
                      linkedLessonId: undefined,
                    })
                  }
                  className="w-full h-9 px-2.5 rounded-lg nx-input text-xs font-normal"
                >
                  <option value="">None</option>
                  {LEARNING_PATHS.map((p) => (
                    <option key={p.id} value={p.id}>{p.shortTitle}</option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
                <span>Module</span>
                <select
                  value={editing.linkedModuleId ?? ''}
                  disabled={!editing.linkedPathId || selectedPathModules.length === 0}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      linkedModuleId: e.target.value || undefined,
                      linkedLessonId: undefined,
                    })
                  }
                  className="w-full h-9 px-2.5 rounded-lg nx-input text-xs font-normal disabled:opacity-50"
                >
                  <option value="">None</option>
                  {selectedPathModules.map((m) => (
                    <option key={m.id} value={m.id}>{m.title}</option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
                <span>Lesson</span>
                <select
                  value={editing.linkedLessonId ?? ''}
                  disabled={!selectedModuleObj}
                  onChange={(e) =>
                    setEditing({ ...editing, linkedLessonId: e.target.value || undefined })
                  }
                  className="w-full h-9 px-2.5 rounded-lg nx-input text-xs font-normal disabled:opacity-50"
                >
                  <option value="">None</option>
                  {selectedModuleObj?.lessons.map((l) => (
                    <option key={l.id} value={l.id}>{l.title}</option>
                  ))}
                </select>
              </label>
            </div>

            {/* External links */}
            <div className="space-y-2 border-t nx-divider pt-4">
              <div className="text-xs font-medium nx-text-secondary">Reference Links</div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={linkLabel}
                  onChange={(e) => setLinkLabel(e.target.value)}
                  placeholder="Label"
                  className="flex-1 h-9 px-3 rounded-lg nx-input text-xs"
                />
                <input
                  type="url"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder="https://..."
                  className="flex-[1.5] h-9 px-3 rounded-lg nx-input text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!linkUrl.trim()) return;
                    setEditing({
                      ...editing,
                      links: [
                        ...editing.links,
                        { label: linkLabel.trim() || linkUrl.trim(), url: linkUrl.trim() },
                      ],
                    });
                    setLinkLabel('');
                    setLinkUrl('');
                  }}
                  className="px-3 h-9 rounded-lg nx-surface-elevated text-xs font-medium nx-text-primary cursor-pointer"
                >
                  Add
                </button>
              </div>
              {editing.links.length > 0 && (
                <div className="flex flex-wrap gap-3 text-xs nx-text-muted pt-1">
                  {editing.links.map((lk, idx) => (
                    <span key={`${lk.url}-${idx}`} className="inline-flex items-center gap-1">
                      <span>{lk.label}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setEditing({
                            ...editing,
                            links: editing.links.filter((_, i) => i !== idx),
                          })
                        }
                        className="text-rose-400 cursor-pointer"
                        aria-label={`Remove ${lk.label}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-xl nx-surface-elevated text-sm font-medium nx-text-secondary cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl nx-btn-primary text-sm font-semibold cursor-pointer"
              >
                Save Note
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
