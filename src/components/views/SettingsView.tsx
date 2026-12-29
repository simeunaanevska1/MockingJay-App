import { useState } from 'react';
import { Download, Moon, RotateCcw, Sun, Upload } from 'lucide-react';
import { exportStateAsJson } from '../../services/storage';
import type { NexoraState } from '../../types/nexora';

interface SettingsViewProps {
  state: NexoraState;
  onUpdateTheme: (theme: 'dark' | 'light') => void;
  onUpdateDailyGoal: (minutes: number) => void;
  onImportState: (incoming: NexoraState) => void;
  onResetState: () => void;
}

export function SettingsView({
  state,
  onUpdateTheme,
  onUpdateDailyGoal,
  onImportState,
  onResetState,
}: SettingsViewProps) {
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
        showNotice('Backup imported successfully.');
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
          Customize your workspace appearance, study targets, and local data backup.
        </p>
      </div>

      {notice && (
        <div className="px-4 py-3 rounded-xl bg-[#DD8B26]/15 border border-[#DD8B26]/55 text-sm nx-text-accent font-medium">
          {notice}
        </div>
      )}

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
            <span>Mockingjay Dark</span>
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
            className="flex-1 accent-[#DD8B26] cursor-pointer"
          />
          <span className="font-mono tabular-nums text-base font-bold nx-text-primary w-24 text-right">
            {state.settings.dailyGoalMinutes} min
          </span>
        </div>
      </section>

      {/* Local Data & Backend Migration */}
      <section className="nx-surface rounded-2xl p-6 space-y-4">
        <div>
          <h2 className="text-lg font-bold nx-text-primary">Data Storage & Backup</h2>
          <p className="text-sm nx-text-secondary mt-1">
            All changes currently persist in your browser via <code className="font-mono text-xs">localStorage</code> through{' '}
            <code className="font-mono text-xs">src/services/storage.ts</code>, keeping the frontend ready for your own backend API.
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

          <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl nx-surface-elevated hover:border-[#DD8B26]/70 text-sm font-medium nx-text-primary cursor-pointer">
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
    </div>
  );
}
