import { useMemo, useState } from 'react';
import { ExternalLink, FolderPlus, Plus, Search, Trash2, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { generateId } from '../../utils/progress';
import type { BookmarkItem } from '../../types/nexora';

interface BookmarksViewProps {
  bookmarks: BookmarkItem[];
  collections: string[];
  onSaveBookmark: (bm: BookmarkItem) => void;
  onDeleteBookmark: (id: string) => void;
  onAddCollection: (name: string) => void;
}

export function BookmarksView({
  bookmarks,
  collections,
  onSaveBookmark,
  onDeleteBookmark,
  onAddCollection,
}: BookmarksViewProps) {
  const { isOwner } = useAuth();
  const [query, setQuery] = useState('');
  const [activeCollection, setActiveCollection] = useState<string>('All');
  const [showModal, setShowModal] = useState(false);
  const [newCollection, setNewCollection] = useState('');
  const [showCollectionInput, setShowCollectionInput] = useState(false);

  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Cybersecurity');
  const [collection, setCollection] = useState(collections[0] ?? 'Reading List');
  const [comment, setComment] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bookmarks.filter((b) => {
      const colOk = activeCollection === 'All' || b.collection === activeCollection;
      const qOk =
        !q ||
        b.title.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q) ||
        b.comment.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q);
      return colOk && qOk;
    });
  }, [bookmarks, query, activeCollection]);

  const handleAddBookmark = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !url.trim()) return;
    onSaveBookmark({
      id: generateId('bm'),
      title: title.trim(),
      url: url.trim(),
      description: description.trim(),
      category: category.trim() || 'General',
      collection,
      comment: comment.trim(),
      addedAt: new Date().toISOString().slice(0, 10),
    });
    setTitle('');
    setUrl('');
    setDescription('');
    setComment('');
    setShowModal(false);
  };

  const handleCreateCollection = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCollection.trim();
    if (!trimmed) return;
    onAddCollection(trimmed);
    setCollection(trimmed);
    setActiveCollection(trimmed);
    setNewCollection('');
    setShowCollectionInput(false);
  };

  return (
    <div className="space-y-6 nx-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1
            className="text-3xl font-bold tracking-tight nx-text-primary"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Bookmarks & Discoveries
          </h1>
          <p className="mt-1 text-sm sm:text-base nx-text-secondary">
            Useful tools, docs, websites, and notes organized into collections.
          </p>
        </div>

        {isOwner && (
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setShowCollectionInput((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl nx-surface text-sm font-medium nx-text-primary hover:border-[#E0A44D]/70 whitespace-nowrap cursor-pointer"
            >
              <FolderPlus className="w-4 h-4" aria-hidden="true" />
              <span>New Collection</span>
            </button>
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl nx-btn-primary text-sm font-semibold whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Save Bookmark</span>
            </button>
          </div>
        )}
      </div>

      {showCollectionInput && (
        <form onSubmit={handleCreateCollection} className="nx-surface rounded-2xl p-4 flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={newCollection}
            onChange={(e) => setNewCollection(e.target.value)}
            placeholder="Collection name (e.g., Homelab Inspiration)"
            className="flex-1 h-10 px-3 rounded-xl nx-input text-sm"
            autoFocus
          />
          <button
            type="submit"
            className="px-4 h-10 rounded-xl nx-btn-primary text-sm font-semibold cursor-pointer"
          >
            Create
          </button>
        </form>
      )}

      {/* Search + Collection Tabs */}
      <div className="flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 nx-text-muted absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search saved discoveries..."
            className="w-full h-10 pl-10 pr-4 rounded-xl nx-input text-sm"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {['All', ...collections].map((col) => (
            <button
              key={col}
              type="button"
              onClick={() => setActiveCollection(col)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                activeCollection === col
                  ? 'nx-btn-primary font-semibold'
                  : 'nx-surface nx-text-secondary hover:nx-text-primary'
              }`}
            >
              {col}
            </button>
          ))}
        </div>
      </div>

      {/* Bookmarks List */}
      {filtered.length === 0 ? (
        <div className="nx-surface rounded-2xl p-12 text-center">
          <p className="text-sm font-medium nx-text-primary">No bookmarks in this view</p>
          <p className="text-xs nx-text-muted mt-1">Save a useful website or tool to keep it organized here.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((bm) => (
            <article key={bm.id} className="nx-surface rounded-2xl p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="text-xs nx-text-muted">
                    {bm.collection} · {bm.category}
                  </div>
                  {isOwner && (
                    <button
                      type="button"
                      onClick={() => onDeleteBookmark(bm.id)}
                      aria-label="Delete bookmark"
                      className="p-1 nx-text-muted hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <h3 className="text-base font-bold nx-text-primary">{bm.title}</h3>
                {bm.description && (
                  <p className="text-sm nx-text-secondary">{bm.description}</p>
                )}
                {bm.comment && (
                  <p className="text-xs nx-text-muted italic pt-1">Note: {bm.comment}</p>
                )}
              </div>

              <div className="pt-3 border-t nx-divider flex items-center justify-between gap-3 text-xs">
                <span className="nx-text-muted truncate">{bm.url.replace(/^https?:\/\//, '')}</span>
                <a
                  href={bm.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 nx-text-gold font-medium hover:underline shrink-0"
                >
                  <span>Visit</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Add Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-black/65 backdrop-blur-sm" onClick={() => setShowModal(false)} />
          <form
            onSubmit={handleAddBookmark}
            className="relative z-10 w-full max-w-lg rounded-2xl nx-surface p-6 space-y-4 shadow-2xl nx-fade-in"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold nx-text-primary">Save Bookmark</h2>
              <button type="button" onClick={() => setShowModal(false)} className="p-1.5 nx-text-muted hover:nx-text-primary cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
              <span>Title</span>
              <input
                required
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Regex101"
                className="w-full h-10 px-3 rounded-xl nx-input text-sm font-normal"
              />
            </label>

            <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
              <span>URL</span>
              <input
                required
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://..."
                className="w-full h-10 px-3 rounded-xl nx-input text-sm font-normal"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
                <span>Collection</span>
                <select
                  value={collection}
                  onChange={(e) => setCollection(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl nx-input text-sm font-normal"
                >
                  {collections.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
                <span>Category</span>
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl nx-input text-sm font-normal"
                />
              </label>
            </div>

            <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
              <span>Description</span>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full h-10 px-3 rounded-xl nx-input text-sm font-normal"
              />
            </label>

            <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
              <span>Personal Comment</span>
              <textarea
                rows={2}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Why I saved this..."
                className="w-full p-3 rounded-xl nx-input text-sm font-normal resize-y"
              />
            </label>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-2 rounded-xl nx-surface-elevated text-sm font-medium nx-text-secondary cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl nx-btn-primary text-sm font-semibold cursor-pointer"
              >
                Save Bookmark
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
