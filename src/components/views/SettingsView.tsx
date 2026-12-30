import { useState } from 'react';
import { CloudUpload, Download, Lock, LogIn, LogOut, Moon, RotateCcw, ShieldCheck, Sun, Upload } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { exportStateAsJson } from '../../services/storage';
import type { NexoraState } from '../../types/nexora';

interface SettingsViewProps {
  state: NexoraState;
  activeTheme: 'dark' | 'light';
  cloudInitialized: boolean;
  publishingCloud: boolean;
  onPublishToCloud: () => Promise<void>;
  onUpdateTheme: (theme: 'dark' | 'light') => void;
  onUpdateDailyGoal: (minutes: number) => void;
  onImportState: (incoming: NexoraState) => void;
  onResetState: () => void;
}

export function SettingsView({
  state,
  activeTheme,
  cloudInitialized,
  publishingCloud,
  onPublishToCloud,
  onUpdateTheme,
  onUpdateDailyGoal,
  onImportState,
  onResetState,
}: SettingsViewProps) {
  const { user, isOwner, authError, signIn, signOut } = useAuth();
  const [confirmReset, setConfirmReset] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 2600);
  };

  const handleImportFile = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as NexoraState;
        if (!parsed || typeof parsed !== 'object' || !parsed.lessonProgress) {
          showNotice('Invalid backup file format.');
          return;
        }
        onImportState(parsed);
        showNotice('Backup imported and synced.');
      } catch {
        showNotice('Could not parse JSON file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6 max-w-3xl nx-fade-in">
      <div>
        <h1
          className="text-3xl font-bold tracking-tight nx-text-primary"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Settings
        </h1>
        <p className="mt-1 text-sm sm:text-base nx-text-secondary">
          Manage access control, cloud sync, appearance, and workspace backups.
        </p>
      </div>

      {(notice || authError) && (
        <div className="px-4 py-3 rounded-xl bg-[#E0A44D]/15 border border-[#E0A44D]/55 text-sm nx-text-accent font-medium">
          {notice || authError}
        </div>
      )}

      {/* Owner Access & Cloud Sync */}
      <section className="nx-surface rounded-2xl p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              {isOwner ? (
                <ShieldCheck className="w-5 h-5 nx-text-gold" aria-hidden="true" />
              ) : (
                <Lock className="w-5 h-5 nx-text-gold" aria-hidden="true" />
              )}
              <h2 className="text-lg font-bold nx-text-primary">
                {isOwner ? 'Owner Access Active' : 'Read-Only Access'}
              </h2>
            </div>
            <p className="text-sm nx-text-secondary">
              {isOwner
                ? `Signed in as ${user?.email}. You have full permission to create, edit, and delete content, and changes save to Firestore.`
                : user
                ? `Signed in as ${user.email}, which is not the owner account. You can browse everything in read-only mode.`
                : 'Visitors can browse published paths, notes, resources, and labs in read-only mode. Only the owner account can make edits.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          {user ? (
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl nx-surface-elevated hover:border-[#E0A44D]/70 text-sm font-medium nx-text-primary cursor-pointer"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void signIn()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl nx-btn-primary text-sm font-semibold cursor-pointer"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>Owner Sign In with Google</span>
            </button>
          )}

          {isOwner && !cloudInitialized && (
            <button
              type="button"
              disabled={publishingCloud}
              onClick={() => void onPublishToCloud()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl nx-btn-primary text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              <CloudUpload className="w-4 h-4" aria-hidden="true" />
              <span>{publishingCloud ? 'Publishing...' : 'Publish Workspace to Cloud'}</span>
            </button>
          )}
        </div>
      </section>

      {/* Appearance (available locally for everyone) */}
      <section className="nx-surface rounded-2xl p-6 space-y-4">
        <h2 className="text-lg font-bold nx-text-primary">Appearance</h2>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onUpdateTheme('dark')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold cursor-pointer transition-colors ${
              activeTheme === 'dark'
                ? 'nx-btn-primary'
                : 'nx-surface-elevated nx-text-secondary hover:nx-text-primary'
            }`}
          >
            <Moon className="w-4 h-4" aria-hidden="true" />
            <span>Mockingjay Dark</span>
          </button>

          <button
            type="button"
            onClick={() => onUpdateTheme('light')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold cursor-pointer transition-colors ${
              activeTheme === 'light'
                ? 'nx-btn-primary'
                : 'nx-surface-elevated nx-text-secondary hover:nx-text-primary'
            }`}
          >
            <Sun className="w-4 h-4" aria-hidden="true" />
            <span>Light</span>
          </button>
        </div>
      </section>

      {/* Study Goal Target (Owner only) */}
      {isOwner && (
        <section className="nx-surface rounded-2xl p-6 space-y-4">
          <div>
            <h2 className="text-lg font-bold nx-text-primary">Daily Learning Goal</h2>
            <p className="text-xs nx-text-muted mt-0.5">
              Target study duration shown on your dashboard and weekly activity chart.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <input
              type="range"
              min={15}
              max={240}
              step={15}
              value={state.settings.dailyGoalMinutes}
              onChange={(e) => onUpdateDailyGoal(Number(e.target.value))}
              aria-label="Daily learning goal minutes"
              className="flex-1 accent-[#E0A44D] cursor-pointer"
            />
            <span className="font-mono tabular-nums text-base font-bold nx-text-primary w-24 text-right">
              {state.settings.dailyGoalMinutes} min
            </span>
          </div>
        </section>
      )}

      {/* Cloud Backup & Data Management (Owner only) */}
      {isOwner && (
        <section className="nx-surface rounded-2xl p-6 space-y-4">
          <div>
            <h2 className="text-lg font-bold nx-text-primary">Data Storage & Backup</h2>
            <p className="text-sm nx-text-secondary mt-1">
              {cloudInitialized
                ? 'Your workspace is synced to Cloud Firestore with writes restricted exclusively to your verified Google account.'
                : 'Publish your workspace to Cloud Firestore above to enable cross-device sync and public read-only browsing.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                exportStateAsJson(state);
                showNotice('Exported JSON backup.');
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl nx-btn-primary text-sm font-semibold cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Export JSON Backup</span>
            </button>

            <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl nx-surface-elevated hover:border-[#E0A44D]/70 text-sm font-medium nx-text-primary cursor-pointer">
              <Upload className="w-4 h-4" aria-hidden="true" />
              <span>Import JSON</span>
              <input
                type="file"
                accept="application/json"
                className="sr-only"
                onChange={(e) => handleImportFile(e.target.files?.[0])}
              />
            </label>
          </div>

          <div className="border-t nx-divider pt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs nx-text-muted">Restore the default starter dataset at any time.</p>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl nx-surface-elevated text-xs font-medium text-rose-400 hover:bg-rose-500/10 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset Starter Data</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-1.5 rounded-lg nx-surface-elevated text-xs nx-text-secondary cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetState();
                    setConfirmReset(false);
                    showNotice('Workspace reset to starter data.');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white cursor-pointer"
                >
                  Confirm Reset
                </button>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
