import { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  BookMarked,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Layers,
  Plus,
  RotateCw,
  Search,
  Target,
  Terminal,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { LEARNING_PATHS } from '../../data/curriculum';
import { formatShortDate, generateId, getGlobalProgress, getPathProgress } from '../../utils/progress';
import type {
  CommandSnippet,
  FlashcardItem,
  GlossaryTerm,
  JournalEntry,
  NexoraState,
  StudyGoal,
  ToolsTab,
} from '../../types/nexora';

interface ToolsViewProps {
  activeTab: ToolsTab;
  onChangeTab: (tab: ToolsTab) => void;
  state: NexoraState;
  onAddJournal: (entry: JournalEntry) => void;
  onDeleteJournal: (id: string) => void;
  onAddGlossary: (term: GlossaryTerm) => void;
  onDeleteGlossary: (id: string) => void;
  onAddCommand: (cmd: CommandSnippet) => void;
  onDeleteCommand: (id: string) => void;
  onAddFlashcard: (card: FlashcardItem) => void;
  onToggleFlashcardMastered: (id: string) => void;
  onDeleteFlashcard: (id: string) => void;
  onAddGoal: (goal: StudyGoal) => void;
  onUpdateGoal: (id: string, patch: Partial<StudyGoal>) => void;
  onDeleteGoal: (id: string) => void;
}

const TABS: { id: ToolsTab; label: string; icon: typeof BarChart3 }[] = [
  { id: 'stats', label: 'Statistics', icon: BarChart3 },
  { id: 'journal', label: 'Daily Journal', icon: CalendarDays },
  { id: 'glossary', label: 'Glossary', icon: BookMarked },
  { id: 'commands', label: 'Commands', icon: Terminal },
  { id: 'revision', label: 'Revision Mode', icon: Layers },
  { id: 'goals', label: 'Study Goals', icon: Target },
];

export function ToolsView({
  activeTab,
  onChangeTab,
  state,
  onAddJournal,
  onDeleteJournal,
  onAddGlossary,
  onDeleteGlossary,
  onAddCommand,
  onDeleteCommand,
  onAddFlashcard,
  onToggleFlashcardMastered,
  onDeleteFlashcard,
  onAddGoal,
  onUpdateGoal,
  onDeleteGoal,
}: ToolsViewProps) {
  const { isOwner } = useAuth();
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Journal form
  const [jTitle, setJTitle] = useState('');
  const [jFocus, setJFocus] = useState('Cybersecurity');
  const [jMinutes, setJMinutes] = useState('45');
  const [jSummary, setJSummary] = useState('');
  const [jDiscoveries, setJDiscoveries] = useState('');

  // Glossary form
  const [glTerm, setGlTerm] = useState('');
  const [glCat, setGlCat] = useState('Networking');
  const [glDef, setGlDef] = useState('');
  const [glEx, setGlEx] = useState('');

  // Command form
  const [cmdTitle, setCmdTitle] = useState('');
  const [cmdCat, setCmdCat] = useState<CommandSnippet['category']>('Linux');
  const [cmdText, setCmdText] = useState('');
  const [cmdExp, setCmdExp] = useState('');
  const [cmdFilterCat, setCmdFilterCat] = useState<'All' | CommandSnippet['category']>('All');

  // Revision flashcards
  const [deckFilter, setDeckFilter] = useState('All');
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [fcDeck, setFcDeck] = useState('Networking');
  const [fcFront, setFcFront] = useState('');
  const [fcBack, setFcBack] = useState('');

  // Goals form
  const [gTitle, setGTitle] = useState('');
  const [gCat, setGCat] = useState('Cybersecurity');
  const [gDate, setGDate] = useState('2027-01-31');

  const globalProg = getGlobalProgress(state.lessonProgress, state.pathModules);
  const maxWeekMin = Math.max(60, ...state.settings.weeklyMinutes.map((w) => w.minutes));
  const totalWeekMin = state.settings.weeklyMinutes.reduce((sum, w) => sum + w.minutes, 0);

  const decks = useMemo(
    () => ['All', ...Array.from(new Set(state.flashcards.map((c) => c.deck)))],
    [state.flashcards]
  );

  const visibleCards = useMemo(
    () =>
      deckFilter === 'All'
        ? state.flashcards
        : state.flashcards.filter((c) => c.deck === deckFilter),
    [state.flashcards, deckFilter]
  );

  const activeCard = visibleCards.length > 0 ? visibleCards[cardIndex % visibleCards.length] : null;

  const achievements = useMemo(
    () => [
      {
        title: 'First Lesson Complete',
        detail: 'Finished your first roadmap lesson.',
        unlocked: globalProg.completedLessons >= 1,
      },
      {
        title: 'Consistent Learner',
        detail: 'Maintained a study streak of 5 or more days.',
        unlocked: state.settings.streakDays >= 5,
      },
      {
        title: 'Knowledge Builder',
        detail: 'Created 5 or more linked notes in My Notes.',
        unlocked: state.notes.length >= 5,
      },
      {
        title: 'Hands-On Practitioner',
        detail: 'Completed at least 2 projects or lab builds.',
        unlocked: state.projects.filter((p) => p.status === 'Completed').length >= 2,
      },
    ],
    [globalProg.completedLessons, state.settings.streakDays, state.notes.length, state.projects]
  );

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const filteredGlossary = state.glossary
    .filter(
      (g) =>
        !search.trim() ||
        g.term.toLowerCase().includes(search.toLowerCase()) ||
        g.definition.toLowerCase().includes(search.toLowerCase()) ||
        g.category.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => a.term.localeCompare(b.term));

  const filteredCommands = state.commands.filter((c) => {
    const catOk = cmdFilterCat === 'All' || c.category === cmdFilterCat;
    const qOk =
      !search.trim() ||
      c.title.toLowerCase().includes(search.toLowerCase()) ||
      c.command.toLowerCase().includes(search.toLowerCase()) ||
      c.explanation.toLowerCase().includes(search.toLowerCase());
    return catOk && qOk;
  });

  return (
    <div className="space-y-6 nx-fade-in">
      <div>
        <h1
          className="text-3xl font-bold tracking-tight nx-text-primary"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Learning Tools
        </h1>
        <p className="mt-1 text-sm sm:text-base nx-text-secondary">
          Track study statistics, write daily reflections, review commands, and revise with flashcards.
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                onChangeTab(t.id);
                setSearch('');
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'nx-btn-primary font-semibold'
                  : 'nx-surface nx-text-secondary hover:nx-text-primary'
              }`}
            >
              <Icon
                className={`w-4 h-4 ${active ? 'text-[#121212]' : 'nx-text-secondary'}`}
                aria-hidden="true"
              />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* STATISTICS */}
      {activeTab === 'stats' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="nx-surface rounded-2xl p-5 space-y-1">
              <p className="text-xs nx-text-muted">Lessons Completed</p>
              <p className="text-2xl font-bold font-mono tabular-nums nx-text-primary">
                {globalProg.completedLessons}/{globalProg.totalLessons}
              </p>
            </div>
            <div className="nx-surface rounded-2xl p-5 space-y-1">
              <p className="text-xs nx-text-muted">Modules Completed</p>
              <p className="text-2xl font-bold font-mono tabular-nums nx-text-primary">
                {globalProg.completedModules}/{globalProg.totalModules}
              </p>
            </div>
            <div className="nx-surface rounded-2xl p-5 space-y-1">
              <p className="text-xs nx-text-muted">Study Time This Week</p>
              <p className="text-2xl font-bold font-mono tabular-nums nx-text-primary">
                {totalWeekMin} min
              </p>
            </div>
            <div className="nx-surface rounded-2xl p-5 space-y-1">
              <p className="text-xs nx-text-muted">Flashcards Mastered</p>
              <p className="text-2xl font-bold font-mono tabular-nums nx-text-primary">
                {state.flashcards.filter((f) => f.mastered).length}/{state.flashcards.length}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Weekly SVG Activity Chart */}
            <section className="lg:col-span-7 nx-surface rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-bold nx-text-primary">Weekly Study Activity</h2>
                <span className="text-xs nx-text-muted tabular-nums">
                  Goal: {state.settings.dailyGoalMinutes} min/day
                </span>
              </div>

              <div className="grid grid-cols-7 gap-3 items-end h-48 pt-4">
                {state.settings.weeklyMinutes.map((day) => {
                  const pct = day.minutes > 0 ? Math.max(6, Math.round((day.minutes / maxWeekMin) * 100)) : 0;
                  const hitGoal = day.minutes > 0 && day.minutes >= state.settings.dailyGoalMinutes;
                  return (
                    <div key={day.day} className="flex flex-col items-center gap-2 h-full justify-end">
                      <span className="text-[11px] font-mono tabular-nums nx-text-muted">
                        {day.minutes}m
                      </span>
                      <div className="w-full max-w-[44px] flex-1 bg-[#2C2C2E]/65 rounded-xl flex items-end overflow-hidden">
                        <div
                          className="w-full rounded-xl transition-all duration-300"
                          style={{
                            height: `${pct}%`,
                            backgroundColor: hitGoal ? '#DD8B26' : '#B22626',
                          }}
                        />
                      </div>
                      <span className="text-xs font-medium nx-text-secondary">{day.day}</span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Path Progress Breakdown */}
            <section className="lg:col-span-5 nx-surface rounded-2xl p-6 space-y-5">
              <h2 className="text-lg font-bold nx-text-primary">Progress by Path</h2>
              <div className="space-y-4">
                {LEARNING_PATHS.map((p) => {
                  const st = getPathProgress(p, state.lessonProgress, state.pathModules[p.id]);
                  return (
                    <div key={p.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium nx-text-primary">{p.shortTitle}</span>
                        <span className="font-mono tabular-nums nx-text-muted">
                          {st.percent}% ({st.completedLessons}/{st.totalLessons})
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#2C2C2E] overflow-hidden">
                        <div
                          className="h-full rounded-full nx-progress-fill"
                          style={{ width: `${st.percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Achievements */}
          <section className="nx-surface rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold nx-text-primary">Milestones & Achievements</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {achievements.map((a) => (
                <div
                  key={a.title}
                  className={`p-4 rounded-xl border ${
                    a.unlocked
                      ? 'bg-[#E5D854]/12 border-[#E5D854]/50'
                      : 'nx-surface-elevated opacity-65'
                  } space-y-1.5`}
                >
                  <div className="flex items-center gap-2">
                    <Award
                      className={`w-4 h-4 ${a.unlocked ? 'nx-text-gold' : 'nx-text-muted'}`}
                      aria-hidden="true"
                    />
                    <span className="text-sm font-semibold nx-text-primary">{a.title}</span>
                  </div>
                  <p className="text-xs nx-text-muted">{a.detail}</p>
                  <p className={`text-[11px] font-medium pt-1 ${a.unlocked ? 'nx-text-gold' : 'nx-text-muted'}`}>
                    {a.unlocked ? 'Unlocked' : 'In progress'}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* DAILY LEARNING JOURNAL */}
      {activeTab === 'journal' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {isOwner && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!jTitle.trim() || !jSummary.trim()) return;
              onAddJournal({
                id: generateId('j'),
                date: new Date().toISOString().slice(0, 10),
                title: jTitle.trim(),
                focusArea: jFocus.trim() || 'General',
                studyMinutes: Math.max(5, Number(jMinutes) || 30),
                summary: jSummary.trim(),
                discoveries: jDiscoveries.trim(),
              });
              setJTitle('');
              setJSummary('');
              setJDiscoveries('');
            }}
            className="lg:col-span-5 nx-surface rounded-2xl p-6 space-y-4"
          >
            <h2 className="text-lg font-bold nx-text-primary">Log Today&rsquo;s Study</h2>
            <label className="block space-y-1 text-xs font-medium nx-text-secondary">
              <span>Title</span>
              <input
                required
                type="text"
                value={jTitle}
                onChange={(e) => setJTitle(e.target.value)}
                placeholder="e.g., Finished Linux Firewall Lab"
                className="w-full h-10 px-3 rounded-xl nx-input text-sm font-normal"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1 text-xs font-medium nx-text-secondary">
                <span>Focus Area</span>
                <input
                  type="text"
                  value={jFocus}
                  onChange={(e) => setJFocus(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl nx-input text-sm font-normal"
                />
              </label>
              <label className="block space-y-1 text-xs font-medium nx-text-secondary">
                <span>Minutes Studied</span>
                <input
                  type="number"
                  min={5}
                  max={600}
                  value={jMinutes}
                  onChange={(e) => setJMinutes(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl nx-input text-sm font-mono font-normal"
                />
              </label>
            </div>
            <label className="block space-y-1 text-xs font-medium nx-text-secondary">
              <span>What I Studied</span>
              <textarea
                required
                rows={3}
                value={jSummary}
                onChange={(e) => setJSummary(e.target.value)}
                className="w-full p-3 rounded-xl nx-input text-sm font-normal resize-y"
              />
            </label>
            <label className="block space-y-1 text-xs font-medium nx-text-secondary">
              <span>Key Discoveries</span>
              <textarea
                rows={2}
                value={jDiscoveries}
                onChange={(e) => setJDiscoveries(e.target.value)}
                className="w-full p-3 rounded-xl nx-input text-sm font-normal resize-y"
              />
            </label>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl nx-btn-primary text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Save Journal Entry</span>
            </button>
          </form>
          )}

          <div className={`${isOwner ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-4`}>
            {state.journal.length === 0 ? (
              <div className="nx-surface rounded-2xl p-12 text-center space-y-1.5">
                <p className="text-sm font-medium nx-text-primary">No journal entries yet</p>
                <p className="text-xs nx-text-muted">
                  {isOwner ? 'Use the form to log what you studied and discovered today.' : 'No study logs have been published yet.'}
                </p>
              </div>
            ) : (
              state.journal.map((entry) => (
                <article key={entry.id} className="nx-surface rounded-2xl p-6 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs nx-text-muted tabular-nums">
                        {formatShortDate(entry.date)} · {entry.focusArea} · {entry.studyMinutes} min
                      </p>
                      <h3 className="text-base font-bold nx-text-primary mt-0.5">{entry.title}</h3>
                    </div>
                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => onDeleteJournal(entry.id)}
                        aria-label="Delete journal entry"
                        className="p-1.5 nx-text-muted hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <p className="text-sm nx-text-secondary leading-relaxed">{entry.summary}</p>
                  {entry.discoveries && (
                    <p className="text-xs nx-text-muted pt-1">
                      Discovery: {entry.discoveries}
                    </p>
                  )}
                </article>
              ))
            )}
          </div>
        </div>
      )}

      {/* TECHNICAL GLOSSARY */}
      {activeTab === 'glossary' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {isOwner && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!glTerm.trim() || !glDef.trim()) return;
                onAddGlossary({
                  id: generateId('gl'),
                  term: glTerm.trim(),
                  category: glCat.trim() || 'General',
                  definition: glDef.trim(),
                  example: glEx.trim() || undefined,
                });
                setGlTerm('');
                setGlDef('');
                setGlEx('');
              }}
              className="lg:col-span-4 nx-surface rounded-2xl p-6 space-y-3.5"
            >
              <h2 className="text-lg font-bold nx-text-primary">Add Term</h2>
              <input
                required
                type="text"
                value={glTerm}
                onChange={(e) => setGlTerm(e.target.value)}
                placeholder="Term (e.g., Reverse Proxy)"
                className="w-full h-10 px-3 rounded-xl nx-input text-sm"
              />
              <input
                type="text"
                value={glCat}
                onChange={(e) => setGlCat(e.target.value)}
                placeholder="Category"
                className="w-full h-10 px-3 rounded-xl nx-input text-sm"
              />
              <textarea
                required
                rows={3}
                value={glDef}
                onChange={(e) => setGlDef(e.target.value)}
                placeholder="Clear definition in your own words..."
                className="w-full p-3 rounded-xl nx-input text-sm resize-y"
              />
              <input
                type="text"
                value={glEx}
                onChange={(e) => setGlEx(e.target.value)}
                placeholder="Example (optional)"
                className="w-full h-10 px-3 rounded-xl nx-input text-sm"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl nx-btn-primary text-sm font-semibold cursor-pointer"
              >
                Add to Glossary
              </button>
            </form>
            )}

            <div className={`${isOwner ? 'lg:col-span-8' : 'lg:col-span-12'} space-y-4`}>
              <div className="relative">
                <Search className="w-4 h-4 nx-text-muted absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search technical glossary..."
                  className="w-full h-10 pl-10 pr-4 rounded-xl nx-input text-sm"
                />
              </div>

              {filteredGlossary.length === 0 ? (
                <div className="nx-surface rounded-2xl p-12 text-center space-y-1.5">
                  <p className="text-sm font-medium nx-text-primary">No glossary terms yet</p>
                  <p className="text-xs nx-text-muted">
                    {isOwner ? 'Add technical terms and definitions on the left to build your reference.' : 'No glossary terms have been published yet.'}
                  </p>
                </div>
              ) : (
                <div className="nx-surface rounded-2xl divide-y nx-divider">
                  {filteredGlossary.map((item) => (
                    <div key={item.id} className="p-5 flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-bold nx-text-primary">{item.term}</h3>
                          <span className="text-xs nx-text-muted">· {item.category}</span>
                        </div>
                        <p className="text-sm nx-text-secondary leading-relaxed">{item.definition}</p>
                        {item.example && (
                          <p className="text-xs nx-text-muted pt-0.5">Example: {item.example}</p>
                        )}
                      </div>
                      {isOwner && (
                        <button
                          type="button"
                          onClick={() => onDeleteGlossary(item.id)}
                          aria-label={`Delete ${item.term}`}
                          className="p-1.5 nx-text-muted hover:text-rose-400 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* COMMAND LIBRARY */}
      {activeTab === 'commands' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {isOwner && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!cmdTitle.trim() || !cmdText.trim()) return;
              onAddCommand({
                id: generateId('cmd'),
                title: cmdTitle.trim(),
                category: cmdCat,
                command: cmdText.trim(),
                explanation: cmdExp.trim(),
              });
              setCmdTitle('');
              setCmdText('');
              setCmdExp('');
            }}
            className="lg:col-span-4 nx-surface rounded-2xl p-6 space-y-3.5"
          >
            <h2 className="text-lg font-bold nx-text-primary">Save Command</h2>
            <input
              required
              type="text"
              value={cmdTitle}
              onChange={(e) => setCmdTitle(e.target.value)}
              placeholder="Short description"
              className="w-full h-10 px-3 rounded-xl nx-input text-sm"
            />
            <select
              value={cmdCat}
              onChange={(e) => setCmdCat(e.target.value as CommandSnippet['category'])}
              className="w-full h-10 px-3 rounded-xl nx-input text-sm"
            >
              {(['Linux', 'Networking', 'Docker', 'Kubernetes', 'Git', 'Cloud', 'SQL'] as const).map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <textarea
              required
              rows={2}
              value={cmdText}
              onChange={(e) => setCmdText(e.target.value)}
              placeholder="docker ps -a"
              className="w-full p-3 rounded-xl nx-input text-xs font-mono resize-y"
            />
            <input
              type="text"
              value={cmdExp}
              onChange={(e) => setCmdExp(e.target.value)}
              placeholder="What the flags do..."
              className="w-full h-10 px-3 rounded-xl nx-input text-sm"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl nx-btn-primary text-sm font-semibold cursor-pointer"
            >
              Add Command
            </button>
          </form>
          )}

          <div className={`${isOwner ? 'lg:col-span-8' : 'lg:col-span-12'} space-y-4`}>
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 nx-text-muted absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search commands..."
                  className="w-full h-10 pl-10 pr-4 rounded-xl nx-input text-sm"
                />
              </div>
              <select
                value={cmdFilterCat}
                onChange={(e) => setCmdFilterCat(e.target.value as 'All' | CommandSnippet['category'])}
                aria-label="Filter commands by category"
                className="h-10 px-3 rounded-xl nx-input text-sm"
              >
                <option value="All">All Tools</option>
                {(['Linux', 'Networking', 'Docker', 'Kubernetes', 'Git', 'Cloud', 'SQL'] as const).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {filteredCommands.length === 0 ? (
              <div className="nx-surface rounded-2xl p-12 text-center space-y-1.5">
                <p className="text-sm font-medium nx-text-primary">No commands saved yet</p>
                <p className="text-xs nx-text-muted">
                  {isOwner ? 'Save useful Linux, Git, Docker, or networking commands using the form.' : 'No commands have been published yet.'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredCommands.map((cmd) => (
                  <div key={cmd.id} className="nx-surface rounded-2xl p-5 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-xs nx-text-muted">{cmd.category}</span>
                        <h3 className="text-sm font-semibold nx-text-primary">{cmd.title}</h3>
                      </div>
                      {isOwner && (
                        <button
                          type="button"
                          onClick={() => onDeleteCommand(cmd.id)}
                          aria-label="Delete command"
                          className="p-1 nx-text-muted hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-[#121212] border border-[#2C2C2E]">
                      <code className="text-xs sm:text-sm font-mono text-[#F4F4F5] overflow-x-auto">
                        {cmd.command}
                      </code>
                      <button
                        type="button"
                        onClick={() => handleCopy(cmd.id, cmd.command)}
                        className="inline-flex items-center gap-1 text-xs text-[#A1A1AA] hover:text-[#F4F4F5] shrink-0 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{copiedId === cmd.id ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    {cmd.explanation && <p className="text-xs nx-text-secondary">{cmd.explanation}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* REVISION MODE (FLASHCARDS) */}
      {activeTab === 'revision' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className={`${isOwner ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto">
                {decks.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      setDeckFilter(d);
                      setCardIndex(0);
                      setFlipped(false);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                      deckFilter === d
                        ? 'nx-btn-primary font-semibold'
                        : 'nx-surface nx-text-secondary hover:nx-text-primary'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
              {activeCard && (
                <span className="text-xs font-mono tabular-nums nx-text-muted">
                  Card {(cardIndex % visibleCards.length) + 1} / {visibleCards.length}
                </span>
              )}
            </div>

            {activeCard ? (
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => setFlipped((f) => !f)}
                  className="w-full min-h-[250px] p-8 rounded-2xl nx-surface hover:border-[#DD8B26]/70 transition-all flex flex-col items-center justify-center text-center gap-4 cursor-pointer"
                >
                  <span className="text-xs font-medium nx-text-muted">
                    {activeCard.deck} · {flipped ? 'Answer' : 'Question (click to flip)'}
                  </span>
                  <p className="text-lg sm:text-xl font-semibold nx-text-primary max-w-xl leading-snug">
                    {flipped ? activeCard.back : activeCard.front}
                  </p>
                  <span className="inline-flex items-center gap-1.5 text-xs nx-text-accent">
                    <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Flip card</span>
                  </span>
                </button>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCardIndex((i) => (i - 1 + visibleCards.length) % visibleCards.length);
                        setFlipped(false);
                      }}
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl nx-surface text-sm font-medium nx-text-primary cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>Previous</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCardIndex((i) => (i + 1) % visibleCards.length);
                        setFlipped(false);
                      }}
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl nx-surface text-sm font-medium nx-text-primary cursor-pointer"
                    >
                      <span>Next</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  {isOwner && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onToggleFlashcardMastered(activeCard.id)}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer ${
                          activeCard.mastered
                            ? 'bg-[#E5D854]/16 nx-text-gold border border-[#E5D854]/50'
                            : 'nx-btn-primary'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        <span>{activeCard.mastered ? 'Mastered' : 'Mark Mastered'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteFlashcard(activeCard.id);
                          setFlipped(false);
                          setCardIndex(0);
                        }}
                        aria-label="Delete flashcard"
                        className="p-2 rounded-xl nx-surface nx-text-muted hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="nx-surface rounded-2xl p-12 text-center text-sm nx-text-muted">
                {isOwner ? 'No flashcards in this deck yet. Create one on the right.' : 'No flashcards have been published yet.'}
              </div>
            )}
          </div>

          {isOwner && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!fcFront.trim() || !fcBack.trim()) return;
              onAddFlashcard({
                id: generateId('fc'),
                deck: fcDeck.trim() || 'General',
                front: fcFront.trim(),
                back: fcBack.trim(),
                mastered: false,
              });
              setFcFront('');
              setFcBack('');
            }}
            className="lg:col-span-5 nx-surface rounded-2xl p-6 space-y-3.5"
          >
            <h2 className="text-lg font-bold nx-text-primary">Add Flashcard</h2>
            <input
              type="text"
              value={fcDeck}
              onChange={(e) => setFcDeck(e.target.value)}
              placeholder="Deck (e.g., Networking)"
              className="w-full h-10 px-3 rounded-xl nx-input text-sm"
            />
            <textarea
              required
              rows={2}
              value={fcFront}
              onChange={(e) => setFcFront(e.target.value)}
              placeholder="Question or prompt..."
              className="w-full p-3 rounded-xl nx-input text-sm resize-y"
            />
            <textarea
              required
              rows={3}
              value={fcBack}
              onChange={(e) => setFcBack(e.target.value)}
              placeholder="Concise answer..."
              className="w-full p-3 rounded-xl nx-input text-sm resize-y"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl nx-btn-primary text-sm font-semibold cursor-pointer"
            >
              Add Flashcard
            </button>
          </form>
          )}
        </div>
      )}

      {/* STUDY GOALS */}
      {activeTab === 'goals' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {isOwner && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!gTitle.trim()) return;
              onAddGoal({
                id: generateId('goal'),
                title: gTitle.trim(),
                category: gCat.trim() || 'General',
                targetDate: gDate,
                progressPercent: 0,
                completed: false,
              });
              setGTitle('');
            }}
            className="lg:col-span-4 nx-surface rounded-2xl p-6 space-y-3.5"
          >
            <h2 className="text-lg font-bold nx-text-primary">New Study Goal</h2>
            <input
              required
              type="text"
              value={gTitle}
              onChange={(e) => setGTitle(e.target.value)}
              placeholder="e.g., Finish Cloud IAM module"
              className="w-full h-10 px-3 rounded-xl nx-input text-sm"
            />
            <input
              type="text"
              value={gCat}
              onChange={(e) => setGCat(e.target.value)}
              placeholder="Category"
              className="w-full h-10 px-3 rounded-xl nx-input text-sm"
            />
            <label className="block space-y-1 text-xs font-medium nx-text-secondary">
              <span>Target Date</span>
              <input
                type="date"
                value={gDate}
                onChange={(e) => setGDate(e.target.value)}
                className="w-full h-10 px-3 rounded-xl nx-input text-sm font-normal"
              />
            </label>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl nx-btn-primary text-sm font-semibold cursor-pointer"
            >
              Add Goal
            </button>
          </form>
          )}

          <div className={`${isOwner ? 'lg:col-span-8' : 'lg:col-span-12'} space-y-4`}>
            {state.goals.length === 0 ? (
              <div className="nx-surface rounded-2xl p-12 text-center space-y-1.5">
                <p className="text-sm font-medium nx-text-primary">No study goals yet</p>
                <p className="text-xs nx-text-muted">
                  {isOwner ? 'Create your first goal on the left to track your target date and progress.' : 'No study goals have been published yet.'}
                </p>
              </div>
            ) : (
              state.goals.map((goal) => (
                <div key={goal.id} className="nx-surface rounded-2xl p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        disabled={!isOwner}
                        onClick={() =>
                          isOwner &&
                          onUpdateGoal(goal.id, {
                            completed: !goal.completed,
                            progressPercent: !goal.completed ? 100 : goal.progressPercent,
                          })
                        }
                        aria-label={`Toggle goal ${goal.title}`}
                        className={`mt-0.5 w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                          isOwner ? 'cursor-pointer' : 'cursor-default'
                        } ${
                          goal.completed
                            ? 'bg-[#E5D854] text-[#121212]'
                            : `border border-[#A1A1AA]/50 text-transparent ${isOwner ? 'hover:border-[#DD8B26]' : ''}`
                        }`}
                      >
                        <Check className="w-3.5 h-3.5 stroke-[2.75]" />
                      </button>
                      <div>
                        <h3
                          className={`text-base font-semibold ${
                            goal.completed ? 'nx-text-muted line-through' : 'nx-text-primary'
                          }`}
                        >
                          {goal.title}
                        </h3>
                        <p className="text-xs nx-text-muted tabular-nums">
                          {goal.category} · Target {formatShortDate(goal.targetDate)}
                        </p>
                      </div>
                    </div>

                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => onDeleteGoal(goal.id)}
                        aria-label="Delete goal"
                        className="p-1.5 nx-text-muted hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-4 pt-1">
                    {isOwner ? (
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={goal.progressPercent}
                        aria-label={`Progress for ${goal.title}`}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          onUpdateGoal(goal.id, { progressPercent: val, completed: val === 100 });
                        }}
                        className="flex-1 accent-[#DD8B26] cursor-pointer"
                      />
                    ) : (
                      <div className="flex-1 h-2 rounded-full bg-[#2C2C2E] overflow-hidden">
                        <div className="h-full rounded-full nx-progress-fill" style={{ width: `${goal.progressPercent}%` }} />
                      </div>
                    )}
                    <span className="text-sm font-mono tabular-nums font-semibold nx-text-primary w-12 text-right">
                      {goal.progressPercent}%
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
