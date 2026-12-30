import { useMemo, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Download,
  ExternalLink,
  FileText,
  Globe,
  GraduationCap,
  PlayCircle,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { formatShortDate, generateId } from '../../utils/progress';
import type { ResourceItem, ResourceType } from '../../types/nexora';

const RESOURCE_TYPES: ResourceType[] = [
  'PDF / Document',
  'Video Tutorial',
  'Documentation',
  'Online Course',
  'Article',
  'Website',
];

const CATEGORIES = [
  'All',
  'Cybersecurity',
  'Networking',
  'Cloud Computing',
  'DevOps',
  'Programming',
  'Databases',
  'Linux',
];

interface ResourcesViewProps {
  resources: ResourceItem[];
  onAddResource: (res: ResourceItem) => void;
  onDeleteResource: (id: string) => void;
  onToggleBookmark: (id: string) => void;
}

function getTypeIcon(type: ResourceType) {
  switch (type) {
    case 'PDF / Document':
      return FileText;
    case 'Video Tutorial':
      return PlayCircle;
    case 'Documentation':
      return BookOpen;
    case 'Online Course':
      return GraduationCap;
    case 'Website':
      return Globe;
    default:
      return FileText;
  }
}

export function ResourcesView({
  resources,
  onAddResource,
  onDeleteResource,
  onToggleBookmark,
}: ResourcesViewProps) {
  const { isOwner } = useAuth();
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'All' | ResourceType>('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [showModal, setShowModal] = useState(false);

  const [title, setTitle] = useState('');
  const [type, setType] = useState<ResourceType>('PDF / Document');
  const [category, setCategory] = useState('Cybersecurity');
  const [author, setAuthor] = useState('');
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [durationOrPages, setDurationOrPages] = useState('');
  const [fileName, setFileName] = useState<string | undefined>();
  const [fileSize, setFileSize] = useState<string | undefined>();
  const [localFileDataUrl, setLocalFileDataUrl] = useState<string | undefined>();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return resources.filter((r) => {
      const tOk = typeFilter === 'All' || r.type === typeFilter;
      const cOk = categoryFilter === 'All' || r.category === categoryFilter;
      const qOk =
        !q ||
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        (r.author?.toLowerCase().includes(q) ?? false);
      return tOk && cOk && qOk;
    });
  }, [resources, query, typeFilter, categoryFilter]);

  const handleFilePick = (file?: File) => {
    if (!file) return;
    setFileName(file.name);
    setFileSize(`${(file.size / 1024).toFixed(0)} KB`);
    if (!title.trim()) setTitle(file.name.replace(/\.[^/.]+$/, ''));
    if (file.size <= 1.5 * 1024 * 1024) {
      const reader = new FileReader();
      reader.onload = () => setLocalFileDataUrl(typeof reader.result === 'string' ? reader.result : undefined);
      reader.readAsDataURL(file);
    } else {
      setLocalFileDataUrl(undefined);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddResource({
      id: generateId('res'),
      title: title.trim(),
      type,
      category,
      description: description.trim() || 'Added to personal study library.',
      url: url.trim() || undefined,
      fileName,
      fileSize,
      localFileDataUrl,
      author: author.trim() || undefined,
      durationOrPages: durationOrPages.trim() || fileSize || undefined,
      bookmarked: false,
      addedAt: new Date().toISOString().slice(0, 10),
    });
    setTitle('');
    setAuthor('');
    setUrl('');
    setDescription('');
    setDurationOrPages('');
    setFileName(undefined);
    setFileSize(undefined);
    setLocalFileDataUrl(undefined);
    setShowModal(false);
  };

  return (
    <div className="space-y-6 nx-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1
            className="text-3xl font-bold tracking-tight nx-text-primary"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Lectures & Library
          </h1>
          <p className="mt-1 text-sm sm:text-base nx-text-secondary">
            PDFs, recorded lectures, documentation, online courses, and technical articles.
          </p>
        </div>

        {isOwner && (
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl nx-btn-primary text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Resource</span>
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="nx-surface rounded-2xl p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 nx-text-muted absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search library resources..."
            className="w-full h-10 pl-10 pr-4 rounded-xl nx-input text-sm"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by category"
          className="h-10 px-3 rounded-xl nx-input text-sm"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c === 'All' ? 'All Categories' : c}</option>
          ))}
        </select>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'All' | ResourceType)}
          aria-label="Filter by resource type"
          className="h-10 px-3 rounded-xl nx-input text-sm"
        >
          <option value="All">All Types</option>
          {RESOURCE_TYPES.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="nx-surface rounded-2xl p-12 text-center">
          <p className="text-sm font-medium nx-text-primary">No matching resources</p>
          <p className="text-xs nx-text-muted mt-1">Upload a document or add a tutorial link to build your library.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((res) => {
            const Icon = getTypeIcon(res.type);
            return (
              <article
                key={res.id}
                className="nx-surface rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[#E0A44D]/65 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#D8B878]/14 flex items-center justify-center nx-text-gold shrink-0">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    {isOwner && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onToggleBookmark(res.id)}
                          aria-label={res.bookmarked ? 'Remove bookmark' : 'Bookmark resource'}
                          className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                            res.bookmarked ? 'nx-text-gold' : 'nx-text-muted hover:nx-text-primary'
                          }`}
                        >
                          <Bookmark className={`w-4 h-4 ${res.bookmarked ? 'fill-current' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteResource(res.id)}
                          aria-label="Delete resource"
                          className="p-1.5 rounded-lg nx-text-muted hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div>
                    <p className="text-xs nx-text-muted mb-1">
                      {res.type} · {res.category}
                    </p>
                    <h3 className="text-base font-bold nx-text-primary leading-snug">{res.title}</h3>
                    <p className="text-sm nx-text-secondary mt-1.5 line-clamp-2">{res.description}</p>
                  </div>
                </div>

                <div className="pt-3 border-t nx-divider flex items-center justify-between gap-3 text-xs">
                  <span className="nx-text-muted truncate tabular-nums">
                    {[res.durationOrPages, formatShortDate(res.addedAt)].filter(Boolean).join(' · ')}
                  </span>

                  {res.localFileDataUrl && res.fileName ? (
                    <a
                      href={res.localFileDataUrl}
                      download={res.fileName}
                      className="inline-flex items-center gap-1 nx-text-gold font-medium hover:underline shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Download</span>
                    </a>
                  ) : res.url ? (
                    <a
                      href={res.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 nx-text-accent font-medium hover:underline shrink-0"
                    >
                      <span>Open</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="nx-text-muted shrink-0">{res.fileName ?? 'Saved'}</span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add Resource Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-black/65 backdrop-blur-sm" onClick={() => setShowModal(false)} />
          <form
            onSubmit={handleSubmit}
            className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl nx-surface p-6 space-y-4 shadow-2xl nx-fade-in"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold nx-text-primary">Add Educational Resource</h2>
              <button type="button" onClick={() => setShowModal(false)} className="p-1.5 nx-text-muted hover:nx-text-primary cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <label className="flex flex-col items-center justify-center gap-1.5 p-5 rounded-xl border border-dashed border-[#E0A44D]/50 bg-[#E0A44D]/8 hover:bg-[#E0A44D]/14 cursor-pointer text-center">
              <Upload className="w-5 h-5 nx-text-accent" aria-hidden="true" />
              <span className="text-sm font-medium nx-text-primary">
                {fileName ? `${fileName} (${fileSize})` : 'Attach PDF or document (optional)'}
              </span>
              <span className="text-xs nx-text-muted">Stored locally in browser for quick demo access</span>
              <input
                type="file"
                accept=".pdf,.doc,.docx,.md,.txt,.ppt,.pptx"
                className="sr-only"
                onChange={(e) => handleFilePick(e.target.files?.[0])}
              />
            </label>

            <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
              <span>Title</span>
              <input
                required
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Linux Command Line Handbook"
                className="w-full h-10 px-3 rounded-xl nx-input text-sm font-normal"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
                <span>Type</span>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as ResourceType)}
                  className="w-full h-10 px-3 rounded-xl nx-input text-sm font-normal"
                >
                  {RESOURCE_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
                <span>Category</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl nx-input text-sm font-normal"
                >
                  {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
                <span>Author / Source</span>
                <input
                  type="text"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder="Optional"
                  className="w-full h-10 px-3 rounded-xl nx-input text-sm font-normal"
                />
              </label>
              <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
                <span>Length / Pages</span>
                <input
                  type="text"
                  value={durationOrPages}
                  onChange={(e) => setDurationOrPages(e.target.value)}
                  placeholder="e.g., 42 min or 120 pages"
                  className="w-full h-10 px-3 rounded-xl nx-input text-sm font-normal"
                />
              </label>
            </div>

            <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
              <span>URL (optional)</span>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://..."
                className="w-full h-10 px-3 rounded-xl nx-input text-sm font-normal"
              />
            </label>

            <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
              <span>Description</span>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Why this resource is useful..."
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
                Save Resource
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
