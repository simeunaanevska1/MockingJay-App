import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  FolderGit2,
  ImagePlus,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { formatShortDate, generateId } from '../../utils/progress';
import type { ProjectCategory, ProjectItem, ProjectStatus } from '../../types/nexora';

const PROJECT_CATEGORIES: ProjectCategory[] = [
  'Programming Project',
  'Virtual Machine Lab',
  'Linux Administration',
  'Cybersecurity Exercise',
  'CTF Challenge',
  'Docker & Kubernetes',
  'Cloud Infrastructure',
  'Technical Achievement',
];

const PROJECT_STATUSES: ProjectStatus[] = ['Planned', 'In Progress', 'Completed', 'Archived'];

interface ProjectsViewProps {
  projects: ProjectItem[];
  onSaveProject: (project: ProjectItem) => void;
  onDeleteProject: (id: string) => void;
}

export function ProjectsView({ projects, onSaveProject, onDeleteProject }: ProjectsViewProps) {
  const { isOwner } = useAuth();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ProjectStatus>('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ProjectCategory>('All');
  const [selected, setSelected] = useState<ProjectItem | null>(null);
  const [editing, setEditing] = useState<ProjectItem | null>(null);
  const [techDraft, setTechDraft] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      const sOk = statusFilter === 'All' || p.status === statusFilter;
      const cOk = categoryFilter === 'All' || p.category === categoryFilter;
      const qOk =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.technologies.some((t) => t.toLowerCase().includes(q));
      return sOk && cOk && qOk;
    });
  }, [projects, query, statusFilter, categoryFilter]);

  const openNew = () => {
    const today = new Date().toISOString().slice(0, 10);
    setEditing({
      id: generateId('proj'),
      title: '',
      category: 'Cybersecurity Exercise',
      status: 'In Progress',
      description: '',
      technologies: [],
      documentation: '',
      createdAt: today,
      updatedAt: today,
    });
    setTechDraft('');
  };

  const openEdit = (p: ProjectItem) => {
    setEditing({ ...p, technologies: [...p.technologies] });
    setTechDraft(p.technologies.join(', '));
  };

  const handleImageAttach = (file?: File) => {
    if (!file || !editing) return;
    const reader = new FileReader();
    reader.onload = () => {
      setEditing((prev) =>
        prev
          ? {
              ...prev,
              attachmentName: file.name,
              attachmentPreviewUrl: typeof reader.result === 'string' ? reader.result : undefined,
            }
          : prev
      );
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.title.trim()) return;
    const saved: ProjectItem = {
      ...editing,
      title: editing.title.trim(),
      description: editing.description.trim(),
      technologies: techDraft
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    onSaveProject(saved);
    setSelected(saved);
    setEditing(null);
  };

  const statusColor = (status: ProjectStatus) => {
    switch (status) {
      case 'Completed':
        return 'nx-text-gold';
      case 'In Progress':
        return 'nx-text-accent';
      case 'Planned':
        return 'nx-text-secondary';
      default:
        return 'nx-text-muted';
    }
  };

  return (
    <div className="space-y-6 nx-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1
            className="text-3xl font-bold tracking-tight nx-text-primary"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Projects & Labs
          </h1>
          <p className="mt-1 text-sm sm:text-base nx-text-secondary">
            Document experiments, virtual machine builds, CTF write-ups, and personal achievements.
          </p>
        </div>

        {isOwner && (
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl nx-btn-primary text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>New Project / Lab</span>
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
            placeholder="Search projects or technologies..."
            className="w-full h-10 pl-10 pr-4 rounded-xl nx-input text-sm"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'All' | ProjectCategory)}
          aria-label="Filter by project category"
          className="h-10 px-3 rounded-xl nx-input text-sm"
        >
          <option value="All">All Categories</option>
          {PROJECT_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'All' | ProjectStatus)}
          aria-label="Filter by status"
          className="h-10 px-3 rounded-xl nx-input text-sm"
        >
          <option value="All">All Statuses</option>
          {PROJECT_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {/* Project Cards */}
      {filtered.length === 0 ? (
        <div className="nx-surface rounded-2xl p-12 text-center">
          <p className="text-sm font-medium nx-text-primary">No projects match your filters</p>
          <p className="text-xs nx-text-muted mt-1">Start documenting a lab experiment or CTF write-up.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((proj) => (
            <article
              key={proj.id}
              onClick={() => setSelected(proj)}
              className="nx-surface rounded-2xl p-6 space-y-4 hover:border-[#E0A44D]/70 transition-all cursor-pointer flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-xs nx-text-muted">
                    <FolderGit2 className="w-4 h-4 nx-text-gold" aria-hidden="true" />
                    <span>{proj.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className={`font-medium ${statusColor(proj.status)}`}>
                      {proj.status === 'Completed' && (
                        <CheckCircle2 className="w-3.5 h-3.5 inline mr-1 -mt-0.5" aria-hidden="true" />
                      )}
                      {proj.status}
                    </span>
                  </div>
                  {isOwner && (
                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => openEdit(proj)}
                        aria-label="Edit project"
                        className="p-1.5 rounded-lg nx-text-muted hover:nx-text-primary cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteProject(proj.id);
                          if (selected?.id === proj.id) setSelected(null);
                        }}
                        aria-label="Delete project"
                        className="p-1.5 rounded-lg nx-text-muted hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <h3 className="text-lg font-bold nx-text-primary">{proj.title}</h3>
                  <p className="text-sm nx-text-secondary mt-1.5 line-clamp-2">{proj.description}</p>
                </div>

                {proj.attachmentPreviewUrl && (
                  <img
                    src={proj.attachmentPreviewUrl}
                    alt={`${proj.title} screenshot`}
                    className="w-full h-36 object-cover rounded-xl border nx-divider"
                  />
                )}
              </div>

              <div className="pt-3 border-t nx-divider flex items-center justify-between gap-3 text-xs">
                <span className="nx-text-muted truncate">
                  {proj.technologies.join(' · ') || 'No stack listed'}
                </span>
                <span className="nx-text-muted shrink-0 tabular-nums">
                  {formatShortDate(proj.updatedAt)}
                </span>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      {selected && !editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-black/65 backdrop-blur-sm" onClick={() => setSelected(null)} />
          <div className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl nx-surface p-6 sm:p-8 space-y-5 shadow-2xl nx-fade-in">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs nx-text-muted mb-1">
                  {selected.category} · <span className={statusColor(selected.status)}>{selected.status}</span>
                </p>
                <h2 className="text-2xl font-bold nx-text-primary">{selected.title}</h2>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="p-1.5 nx-text-muted hover:nx-text-primary cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {selected.attachmentPreviewUrl && (
              <img
                src={selected.attachmentPreviewUrl}
                alt={`${selected.title} attachment`}
                className="w-full max-h-72 object-cover rounded-xl border nx-divider"
              />
            )}

            <p className="text-sm sm:text-base nx-text-secondary leading-relaxed">{selected.description}</p>

            <div className="border-t nx-divider pt-4 space-y-2">
              <h3 className="text-xs font-medium nx-text-muted">Technologies Used</h3>
              <p className="text-sm nx-text-primary">{selected.technologies.join(' · ') || '—'}</p>
            </div>

            <div className="border-t nx-divider pt-4 space-y-2">
              <h3 className="text-xs font-medium nx-text-muted">Documentation & Notes</h3>
              <p className="text-sm nx-text-secondary whitespace-pre-wrap leading-relaxed">
                {selected.documentation || 'No documentation added yet.'}
              </p>
            </div>

            <div className="flex items-center justify-between pt-3 border-t nx-divider">
              {selected.repoUrl ? (
                <a
                  href={selected.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm nx-text-gold hover:underline"
                >
                  <span>Open repository</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              ) : (
                <span className="text-xs nx-text-muted">Updated {formatShortDate(selected.updatedAt)}</span>
              )}
              {isOwner && (
                <button
                  type="button"
                  onClick={() => openEdit(selected)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl nx-btn-primary text-sm font-semibold cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Edit</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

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
                {projects.some((p) => p.id === editing.id) ? 'Edit Project / Lab' : 'New Project / Lab'}
              </h2>
              <button type="button" onClick={() => setEditing(null)} className="p-1.5 nx-text-muted hover:nx-text-primary cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
              <span>Title</span>
              <input
                required
                type="text"
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                placeholder="e.g., Home SIEM Log Lab with Wazuh"
                className="w-full h-10 px-3 rounded-xl nx-input text-sm font-normal"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
                <span>Category</span>
                <select
                  value={editing.category}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value as ProjectCategory })}
                  className="w-full h-10 px-3 rounded-xl nx-input text-sm font-normal"
                >
                  {PROJECT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
                <span>Status</span>
                <select
                  value={editing.status}
                  onChange={(e) => setEditing({ ...editing, status: e.target.value as ProjectStatus })}
                  className="w-full h-10 px-3 rounded-xl nx-input text-sm font-normal"
                >
                  {PROJECT_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
              <span>Technologies Used (comma separated)</span>
              <input
                type="text"
                value={techDraft}
                onChange={(e) => setTechDraft(e.target.value)}
                placeholder="Docker, Ubuntu, Python, Terraform"
                className="w-full h-10 px-3 rounded-xl nx-input text-sm font-normal"
              />
            </label>

            <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
              <span>Description</span>
              <textarea
                rows={2}
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className="w-full p-3 rounded-xl nx-input text-sm font-normal resize-y"
              />
            </label>

            <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
              <span>Documentation & Lessons Learned</span>
              <textarea
                rows={4}
                value={editing.documentation}
                onChange={(e) => setEditing({ ...editing, documentation: e.target.value })}
                placeholder="Architecture notes, setup commands, challenges solved..."
                className="w-full p-3 rounded-xl nx-input text-sm font-normal resize-y"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
                <span>Repository / Write-up URL (optional)</span>
                <input
                  type="url"
                  value={editing.repoUrl ?? ''}
                  onChange={(e) => setEditing({ ...editing, repoUrl: e.target.value || undefined })}
                  placeholder="https://github.com/..."
                  className="w-full h-10 px-3 rounded-xl nx-input text-sm font-normal"
                />
              </label>

              <label className="flex items-center justify-center gap-2 h-10 mt-auto rounded-xl nx-surface-elevated border-dashed hover:border-[#E0A44D]/70 text-xs font-medium nx-text-secondary cursor-pointer px-3">
                <ImagePlus className="w-4 h-4 nx-text-accent shrink-0" aria-hidden="true" />
                <span className="truncate">{editing.attachmentName || 'Attach screenshot'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => handleImageAttach(e.target.files?.[0])}
                />
              </label>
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
                Save Project
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
