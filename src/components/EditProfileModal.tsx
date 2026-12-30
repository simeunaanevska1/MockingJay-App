import { useEffect, useState } from 'react';
import { Save, X } from 'lucide-react';
import type { UserProfile } from '../types/nexora';

interface EditProfileModalProps {
  open: boolean;
  profile: UserProfile;
  fallbackAvatarUrl?: string;
  userEmail?: string | null;
  onClose: () => void;
  onSave: (profile: UserProfile) => void;
}

export function EditProfileModal({
  open,
  profile,
  fallbackAvatarUrl,
  userEmail,
  onClose,
  onSave,
}: EditProfileModalProps) {
  const [draft, setDraft] = useState<UserProfile>(profile);
  const [interestsText, setInterestsText] = useState(profile.interests.join(', '));
  const [hobbiesText, setHobbiesText] = useState(profile.hobbies.join(', '));
  const [techText, setTechText] = useState(profile.favoriteTech.join(', '));

  useEffect(() => {
    if (!open) return;
    setDraft(profile);
    setInterestsText(profile.interests.join(', '));
    setHobbiesText(profile.hobbies.join(', '));
    setTechText(profile.favoriteTech.join(', '));
  }, [open, profile]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const cleanList = (val: string) =>
    val
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...draft,
      name: draft.name.trim() || profile.name,
      interests: cleanList(interestsText),
      hobbies: cleanList(hobbiesText),
      favoriteTech: cleanList(techText),
    });
    onClose();
  };

  const avatar = draft.avatarUrl || fallbackAvatarUrl || '';
  const initial = (draft.name || userEmail || 'U').charAt(0).toUpperCase();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/65 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-profile-title"
        className="relative z-10 w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl nx-surface p-6 sm:p-7 space-y-5 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-full overflow-hidden border border-[#262D38] bg-[#1C2128] flex items-center justify-center text-sm font-bold nx-text-accent shrink-0">
              {avatar ? (
                <img
                  src={avatar}
                  alt={draft.name || 'Profile avatar'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{initial}</span>
              )}
            </div>
            <div className="min-w-0">
              <h2
                id="edit-profile-title"
                className="text-lg font-bold nx-text-primary leading-tight"
              >
                Edit Profile
              </h2>
              {userEmail && (
                <p className="text-xs nx-text-muted truncate">{userEmail}</p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit profile dialog"
            className="p-1.5 rounded-lg nx-text-muted hover:nx-text-primary cursor-pointer"
          >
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
          <span>About Me Bio</span>
          <textarea
            rows={5}
            value={draft.bio}
            onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
            placeholder="Supports **bold** text and blank lines between paragraphs."
            className="w-full p-3 rounded-xl nx-input text-sm font-normal leading-relaxed"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
            <span>Interests (comma-separated)</span>
            <input
              type="text"
              value={interestsText}
              onChange={(e) => setInterestsText(e.target.value)}
              className="w-full h-10 px-3 rounded-xl nx-input text-sm font-normal"
            />
          </label>

          <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
            <span>Hobbies (comma-separated)</span>
            <input
              type="text"
              value={hobbiesText}
              onChange={(e) => setHobbiesText(e.target.value)}
              className="w-full h-10 px-3 rounded-xl nx-input text-sm font-normal"
            />
          </label>
        </div>

        <label className="block space-y-1.5 text-xs font-medium nx-text-secondary">
          <span>Favorite Technologies (comma-separated)</span>
          <input
            type="text"
            value={techText}
            onChange={(e) => setTechText(e.target.value)}
            className="w-full h-10 px-3 rounded-xl nx-input text-sm font-normal"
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

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t nx-divider">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl nx-surface-elevated text-xs font-medium nx-text-secondary hover:nx-text-primary cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl nx-btn-primary text-xs font-semibold cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Save Profile</span>
          </button>
        </div>
      </form>
    </div>
  );
}
