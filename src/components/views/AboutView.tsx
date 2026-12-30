import { useState } from 'react';
import { ExternalLink, GraduationCap, MapPin, Pencil, Save, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import type { ProjectItem, StudyGoal, UserProfile } from '../../types/nexora';

interface AboutViewProps {
  profile: UserProfile;
  projects: ProjectItem[];
  goals: StudyGoal[];
  onSaveProfile: (profile: UserProfile) => void;
}

function renderBoldText(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold nx-text-primary">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function AboutView({ profile, projects, goals, onSaveProfile }: AboutViewProps) {
  const { isOwner } = useAuth();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<UserProfile>(profile);
  const [interestsText, setInterestsText] = useState(profile.interests.join(', '));
  const [hobbiesText, setHobbiesText] = useState(profile.hobbies.join(', '));
  const [techText, setTechText] = useState(profile.favoriteTech.join(', '));

  const startEdit = () => {
    setDraft(profile);
    setInterestsText(profile.interests.join(', '));
    setHobbiesText(profile.hobbies.join(', '));
    setTechText(profile.favoriteTech.join(', '));
    setEditing(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanList = (val: string) =>
      val
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    onSaveProfile({
      ...draft,
      interests: cleanList(interestsText),
      hobbies: cleanList(hobbiesText),
      favoriteTech: cleanList(techText),
    });
    setEditing(false);
  };

  return (
    <div className="space-y-8 nx-fade-in">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1
            className="text-3xl font-bold tracking-tight nx-text-primary"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            About Me
          </h1>
          <p className="mt-1 text-sm sm:text-base nx-text-secondary">
            Academic background, curiosity beyond code, and my journey as an independent learner.
          </p>
        </div>

        {isOwner && !editing && (
          <button
            type="button"
            onClick={startEdit}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl nx-surface hover:border-[#E0A44D]/70 text-sm font-medium nx-text-primary cursor-pointer whitespace-nowrap shrink-0"
          >
            <Pencil className="w-4 h-4" aria-hidden="true" />
            <span>Edit Profile</span>
          </button>
        )}
      </div>

      {editing ? (
        <form onSubmit={handleSave} className="nx-surface rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold nx-text-primary">Edit Personal Profile</h2>
            <button type="button" onClick={() => setEditing(false)} className="p-1.5 nx-text-muted hover:nx-text-primary cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
              <span>Name</span>
              <input
                type="text"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                className="w-full h-10 px-3 rounded-xl nx-input text-sm font-normal"
              />
            </label>
            <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
              <span>Headline</span>
              <input
                type="text"
                value={draft.headline}
                onChange={(e) => setDraft({ ...draft, headline: e.target.value })}
                className="w-full h-10 px-3 rounded-xl nx-input text-sm font-normal"
              />
            </label>
            <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
              <span>Academic Background</span>
              <input
                type="text"
                value={draft.university}
                onChange={(e) => setDraft({ ...draft, university: e.target.value })}
                className="w-full h-10 px-3 rounded-xl nx-input text-sm font-normal"
              />
            </label>
            <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
              <span>Location</span>
              <input
                type="text"
                value={draft.location}
                onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                className="w-full h-10 px-3 rounded-xl nx-input text-sm font-normal"
              />
            </label>
          </div>

          <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
            <span>Bio</span>
            <textarea
              rows={8}
              value={draft.bio}
              onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
              className="w-full p-3 rounded-xl nx-input text-sm font-normal resize-y"
            />
          </label>

          <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
            <span>Learning Philosophy</span>
            <input
              type="text"
              value={draft.learningPhilosophy}
              onChange={(e) => setDraft({ ...draft, learningPhilosophy: e.target.value })}
              className="w-full h-10 px-3 rounded-xl nx-input text-sm font-normal"
            />
          </label>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
              <span>Interests (comma separated)</span>
              <textarea
                rows={2}
                value={interestsText}
                onChange={(e) => setInterestsText(e.target.value)}
                className="w-full p-3 rounded-xl nx-input text-sm font-normal"
              />
            </label>
            <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
              <span>Hobbies Beyond Tech</span>
              <textarea
                rows={2}
                value={hobbiesText}
                onChange={(e) => setHobbiesText(e.target.value)}
                className="w-full p-3 rounded-xl nx-input text-sm font-normal"
              />
            </label>
            <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
              <span>Technologies I Enjoy</span>
              <textarea
                rows={2}
                value={techText}
                onChange={(e) => setTechText(e.target.value)}
                className="w-full p-3 rounded-xl nx-input text-sm font-normal"
              />
            </label>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="px-4 py-2 rounded-xl nx-surface-elevated text-sm font-medium nx-text-secondary cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl nx-btn-primary text-sm font-semibold cursor-pointer"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>Save Profile</span>
            </button>
          </div>
        </form>
      ) : (
        <>
          {/* Hero Profile Card */}
          <section className="nx-surface rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row gap-7 items-start">
            <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-2xl overflow-hidden border border-[#D8B878]/45 shrink-0 bg-[#161B22]">
              <img
                src={profile.avatarUrl}
                alt={profile.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="space-y-3 flex-1 min-w-0">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold nx-text-primary">{profile.name}</h2>
                <p className="text-sm sm:text-base nx-text-accent font-medium mt-0.5">
                  {profile.headline}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs nx-text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
                  {profile.university}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                  {profile.location}
                </span>
              </div>
              <div className="space-y-3 text-sm sm:text-[15px] nx-text-secondary leading-relaxed max-w-3xl pt-1">
                {profile.bio
                  .split(/\n{2,}/)
                  .map((p) => p.trim())
                  .filter(Boolean)
                  .map((paragraph, idx) => (
                    <p key={idx}>{renderBoldText(paragraph)}</p>
                  ))}
              </div>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                {profile.socialLinks.map((lk) => (
                  <a
                    key={lk.label}
                    href={lk.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-medium nx-text-gold hover:underline"
                  >
                    <span>{lk.label}</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>
          </section>

          {/* Philosophy + 3-column lists */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="nx-surface rounded-2xl p-6 space-y-3">
              <h3 className="text-base font-bold nx-text-primary">Technical Interests</h3>
              <ul className="space-y-2 text-sm nx-text-secondary">
                {profile.interests.map((item) => (
                  <li key={item}>· {item}</li>
                ))}
              </ul>
            </div>
            <div className="nx-surface rounded-2xl p-6 space-y-3">
              <h3 className="text-base font-bold nx-text-primary">Beyond Technology</h3>
              <ul className="space-y-2 text-sm nx-text-secondary">
                {profile.hobbies.map((item) => (
                  <li key={item}>· {item}</li>
                ))}
              </ul>
            </div>
            <div className="nx-surface rounded-2xl p-6 space-y-3">
              <h3 className="text-base font-bold nx-text-primary">Technologies I Enjoy</h3>
              <p className="text-sm nx-text-secondary leading-relaxed">
                {profile.favoriteTech.join(' · ')}
              </p>
              <div className="pt-3 border-t nx-divider">
                <p className="text-xs nx-text-muted italic">&ldquo;{profile.learningPhilosophy}&rdquo;</p>
              </div>
            </div>
          </section>

          {/* Learning Journey + Highlights */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 nx-surface rounded-2xl p-6 space-y-4">
              <h3 className="text-lg font-bold nx-text-primary">Learning Journey</h3>
              <div className="divide-y nx-divider">
                {profile.journeyMilestones.map((m) => (
                  <div key={m.title} className="py-3.5 flex gap-4">
                    <span className="text-sm font-mono font-semibold nx-text-accent tabular-nums shrink-0 w-12">
                      {m.year}
                    </span>
                    <div>
                      <p className="text-sm font-semibold nx-text-primary">{m.title}</p>
                      <p className="text-xs nx-text-secondary mt-0.5">{m.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 nx-surface rounded-2xl p-6 space-y-4">
              <h3 className="text-lg font-bold nx-text-primary">Current Focus & Projects</h3>
              <div className="space-y-3">
                {projects.slice(0, 3).map((p) => (
                  <div key={p.id} className="pb-3 border-b nx-divider last:border-b-0 last:pb-0">
                    <p className="text-sm font-semibold nx-text-primary">{p.title}</p>
                    <p className="text-xs nx-text-muted mt-0.5">
                      {p.category} · {p.status}
                    </p>
                  </div>
                ))}
              </div>
              <div className="pt-3 border-t nx-divider text-xs nx-text-muted tabular-nums">
                {goals.filter((g) => g.completed).length} of {goals.length} study goals completed
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
