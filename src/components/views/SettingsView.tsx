import { useState } from 'react';
import { Cloud, Download, Lock, LogIn, LogOut, Moon, RotateCcw, Sun, Upload } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { exportStateAsJson } from '../../services/storage';
import type { NexoraState } from '../../types/nexora';

interface SettingsViewProps {
  state: NexoraState;
  cloudBusy: boolean;
  onUpdateTheme: (theme: 'dark' | 'light') => void;
  onUpdateDailyGoal: (minutes: number) => void;
  onImportState: (incoming: NexoraState) => Promise<void> | void;
  onCopyLocalToCloud: () => Promise<void>;
  onResetState: () => Promise<void> | void;
}

export function SettingsView({
  state,
  cloudBusy,
  onUpdateTheme,
  onUpdateDailyGoal,
  onImportState,
  onCopyLocalToCloud,
  onResetState,
}: SettingsViewProps) {
  const { user, authReady, authError, signingIn, signInWithGoogle, signOutUser, clearAuthError } =
    useAuth();
  const [confirmReset, setConfirmReset] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3000);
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
        void Promise.resolve(onImportState(parsed)).then(() => {
          showNotice(
            user ? 'Backup imported into your private cloud workspace.' : 'Backup imported successfully.'
          );
        });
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
          Manage your private cloud account, appearance, daily study targets, and backups.
        </p>
      </div>

      {notice && (
        <div className="px-4 py-3 rounded-xl bg-[#E0A44D]/15 border border-[#E0A44D]/55 text-sm nx-text-accent font-medium">
          {notice}
        </div>
      )}

      {authError && (
        <div className="px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/40 text-sm text-rose-300 flex items-center justify-between gap-3">
          <span>{authError}</span>
          <button
            type="button"
            onClick={clearAuthError}
            className="text-xs underline cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Private Cloud Sync */}
      <section className="nx-surface rounded-2xl p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-lg font-bold nx-text-primary inline-flex items-center gap-2">
              <Cloud className="w-5 h-5 text-[#E0A44D]" aria-hidden="true" />
              <span>Private Cloud Sync</span>
            </h2>
            <p className="text-sm nx-text-secondary">
              Everyone who signs in gets their own completely isolated workspace. Only you can read
              or edit what you write—nobody else, including the site owner, can see your entries.
            </p>
          </div>
          <Lock className="w-4 h-4 nx-text-muted shrink-0 mt-1" aria-hidden="true" />
        </div>

        {authReady && !user && (
          <div className="pt-1 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              disabled={signingIn}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl nx-btn-primary text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>{signingIn ? 'Signing in...' : 'Sign in with Google'}</span>
            </button>
            <span className="text-xs nx-text-muted">
              Without signing in, your changes stay in this browser only.
            </span>
          </div>
        )}

        {authReady && user && (
          <div className="space-y-4 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl nx-surface-elevated">
              <div className="flex items-center gap-3 min-w-0">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Account avatar'}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-full object-cover border border-[#262D38] shrink-0"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-[#E0A44D]/20 text-[#E0A44D] flex items-center justify-center text-sm font-bold shrink-0">
                    {(user.displayName || user.email || 'U').charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-sm font-semibold nx-text-primary truncate">
                    {user.displayName || 'Signed in'}
                  </div>
                  <div className="text-xs nx-text-muted truncate">{user.email}</div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => void signOutUser()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl nx-surface text-xs font-medium nx-text-secondary hover:nx-text-primary hover:border-[#E0A44D]/70 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={cloudBusy}
                onClick={() => {
                  void onCopyLocalToCloud().then(() => {
                    showNotice('Copied your local browser workspace to your private cloud.');
                  });
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl nx-surface-elevated hover:border-[#E0A44D]/70 text-xs font-semibold nx-text-primary cursor-pointer disabled:opacity-60"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{cloudBusy ? 'Syncing...' : 'Copy Local Browser Data to Cloud'}</span>
              </button>
              <span className="text-xs nx-text-muted">
                All edits save automatically to your private account.
              </span>
            </div>
          </div>
        )}
      </section>

      {/* Appearance */}
      <section className="nx-surface rounded-2xl p-6 space-y-4">
        <h2 className="text-lg font-bold nx-text-primary">Appearance</h2>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onUpdateTheme('dark')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold cursor-pointer transition-colors ${
              state.settings.theme === 'dark'
                ? 'nx-btn-primary'
                : 'nx-surface-elevated nx-text-secondary hover:nx-text-primary'
            }`}
          >
            <Moon className="w-4 h-4" aria-hidden="true" />
            <span>Midnight Slate Dark</span>
          </button>

          <button
            type="button"
            onClick={() => onUpdateTheme('light')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold cursor-pointer transition-colors ${
              state.settings.theme === 'light'
                ? 'nx-btn-primary'
                : 'nx-surface-elevated nx-text-secondary hover:nx-text-primary'
            }`}
          >
            <Sun className="w-4 h-4" aria-hidden="true" />
            <span>Light</span>
          </button>
        </div>
      </section>

      {/* Study Goal Target */}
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

      {/* Local Backup & Data Management */}
      <section className="nx-surface rounded-2xl p-6 space-y-4">
        <div>
          <h2 className="text-lg font-bold nx-text-primary">Data Storage & Backup</h2>
          <p className="text-sm nx-text-secondary mt-1">
            {user
              ? 'Your entries are synced privately to your Google account. Export a JSON backup anytime to keep an extra offline copy.'
              : 'Your entries are saved locally in this browser. Export a JSON backup anytime or sign in above to sync across devices.'}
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
          <p className="text-xs nx-text-muted">
            {user
              ? 'Clear all entries stored in your private cloud workspace.'
              : 'Restore the default starter dataset in this browser.'}
          </p>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl nx-surface-elevated text-xs font-medium text-rose-400 hover:bg-rose-500/10 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{user ? 'Clear My Cloud Data' : 'Reset Starter Data'}</span>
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
                disabled={cloudBusy}
                onClick={() => {
                  void Promise.resolve(onResetState()).then(() => {
                    setConfirmReset(false);
                    showNotice(
                      user
                        ? 'Your private cloud workspace has been cleared.'
                        : 'Workspace reset to starter data.'
                    );
                  });
                }}
                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
              >
                Confirm Reset
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
