import {
  Bookmark,
  BookOpen,
  Code2,
  Compass,
  FolderGit2,
  LayoutGrid,
  NotebookPen,
  Settings,
  Terminal,
  Target,
  User,
  X,
  BarChart3,
  BookMarked,
  CalendarDays,
  Layers,
} from 'lucide-react';
import type { ToolsTab, ViewRoute } from '../types/nexora';

interface SidebarProps {
  activeView: ViewRoute;
  activeToolsTab: ToolsTab;
  onNavigate: (view: ViewRoute, toolsTab?: ToolsTab) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  overallPercent: number;
  dueFlashcardsCount: number;
  activeGoalsCount: number;
}

interface NavItemDef {
  id: string;
  label: string;
  icon: typeof LayoutGrid;
  view: ViewRoute;
  toolsTab?: ToolsTab;
}

const MENU_ITEMS: NavItemDef[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid, view: 'dashboard' },
  { id: 'paths', label: 'Learning Paths', icon: Compass, view: 'paths' },
  { id: 'resources', label: 'Lectures & Library', icon: BookOpen, view: 'resources' },
  { id: 'notes', label: 'My Notes', icon: NotebookPen, view: 'notes' },
  { id: 'projects', label: 'Projects & Labs', icon: FolderGit2, view: 'projects' },
  { id: 'bookmarks', label: 'Bookmarks', icon: Bookmark, view: 'bookmarks' },
];

const TOOL_ITEMS: NavItemDef[] = [
  { id: 'stats', label: 'Statistics', icon: BarChart3, view: 'tools', toolsTab: 'stats' },
  { id: 'journal', label: 'Daily Journal', icon: CalendarDays, view: 'tools', toolsTab: 'journal' },
  { id: 'glossary', label: 'Glossary', icon: BookMarked, view: 'tools', toolsTab: 'glossary' },
  { id: 'commands', label: 'Command Library', icon: Terminal, view: 'tools', toolsTab: 'commands' },
  { id: 'revision', label: 'Revision Mode', icon: Layers, view: 'tools', toolsTab: 'revision' },
  { id: 'goals', label: 'Study Goals', icon: Target, view: 'tools', toolsTab: 'goals' },
];

const ACCOUNT_ITEMS: NavItemDef[] = [
  { id: 'about', label: 'About Me', icon: User, view: 'about' },
  { id: 'settings', label: 'Settings', icon: Settings, view: 'settings' },
];

export function Sidebar({
  activeView,
  activeToolsTab,
  onNavigate,
  mobileOpen,
  onCloseMobile,
  overallPercent,
  dueFlashcardsCount,
  activeGoalsCount,
}: SidebarProps) {
  const isActive = (item: NavItemDef) => {
    if (item.view === 'paths' && (activeView === 'paths' || activeView === 'roadmap' || activeView === 'lesson')) {
      return true;
    }
    if (item.view === 'tools') {
      return activeView === 'tools' && activeToolsTab === item.toolsTab;
    }
    return activeView === item.view;
  };

  const renderNavGroup = (heading: string, items: NavItemDef[]) => (
    <div className="space-y-1">
      <div className="px-3 pb-1.5 text-xs font-medium tracking-wide nx-text-muted">
        {heading}
      </div>
      {items.map((item) => {
        const Icon = item.icon;
        const active = isActive(item);
        const badgeCount =
          item.id === 'revision'
            ? dueFlashcardsCount
            : item.id === 'goals'
            ? activeGoalsCount
            : 0;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              onNavigate(item.view, item.toolsTab);
              onCloseMobile();
            }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap cursor-pointer ${
              active
                ? 'nx-btn-primary font-semibold shadow-sm'
                : 'nx-text-secondary hover:bg-[#292929] hover:nx-text-primary'
            }`}
          >
            <Icon
              className={`w-[18px] h-[18px] shrink-0 ${active ? 'text-[#121212]' : 'nx-text-secondary'}`}
              aria-hidden="true"
            />
            <span className="truncate flex-1 text-left">{item.label}</span>
            {badgeCount > 0 && (
              <span
                className={`px-1.5 py-0.5 min-w-[20px] rounded-md text-[11px] font-mono font-semibold text-center leading-none tabular-nums ${
                  active ? 'bg-[#121212] text-[#DD8B26]' : 'bg-[#B22626] text-[#F4F4F5]'
                }`}
              >
                {badgeCount}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );

  const sidebarContent = (
    <div className="flex flex-col h-full w-[256px] nx-sidebar select-none">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-5 h-16 border-b nx-divider shrink-0">
        <button
          type="button"
          onClick={() => {
            onNavigate('dashboard');
            onCloseMobile();
          }}
          className="flex items-center gap-3 cursor-pointer whitespace-nowrap shrink-0"
        >
          <div className="relative w-10 h-10 rounded-xl overflow-hidden bg-black border border-[#E5D854]/60 shrink-0 shadow-[0_0_12px_rgba(229,216,84,0.2)]">
            <img
              src="/assets/aistudio/Neon_Cybersecurity_Mockingjay_Emblem_b61da5c9.png"
              alt="Mockingjay logo"
              className="nx-logo-gold absolute left-1/2 -translate-x-1/2 -top-[3%] w-[144%] h-[144%] max-w-none pointer-events-none select-none"
            />
          </div>
          <span
            className="text-lg font-bold tracking-tight nx-text-primary"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Mockingjay
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-2 rounded-lg nx-text-muted hover:nx-text-primary cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Scrollable Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6" aria-label="Main navigation">
        {renderNavGroup('Menu', MENU_ITEMS)}
        {renderNavGroup('Learning Tools', TOOL_ITEMS)}
        {renderNavGroup('Account', ACCOUNT_ITEMS)}
      </nav>

      {/* Bottom Progress Summary Card */}
      <div className="p-4 border-t nx-divider shrink-0">
        <button
          type="button"
          onClick={() => {
            onNavigate('tools', 'stats');
            onCloseMobile();
          }}
          className="w-full text-left p-3.5 rounded-xl nx-surface hover:border-[#DD8B26]/60 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-medium nx-text-secondary flex items-center gap-1.5">
              <Code2 className="w-3.5 h-3.5 nx-text-gold" aria-hidden="true" />
              Overall Progress
            </span>
            <span className="font-mono tabular-nums font-semibold nx-text-gold">
              {overallPercent}%
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-[#2C2C2E] overflow-hidden">
            <div
              className="h-full rounded-full nx-progress-fill transition-all duration-300"
              style={{ width: `${overallPercent}%` }}
            />
          </div>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block fixed inset-y-0 left-0 z-30 w-[256px]">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full shadow-2xl">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
