import { Lock, LogIn, LogOut, Menu, Moon, Search, Settings, Sun } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import type { ViewRoute } from '../types/nexora';

interface TopBarProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenSearch: () => void;
  onOpenMobileMenu: () => void;
  onNavigate: (view: ViewRoute) => void;
  avatarUrl: string;
  userName: string;
}

export function TopBar({
  theme,
  onToggleTheme,
  onOpenSearch,
  onOpenMobileMenu,
  onNavigate,
  avatarUrl,
  userName,
}: TopBarProps) {
  const { user, isOwner, authReady, signIn, signOut } = useAuth();

  return (
    <header className="sticky top-0 z-20 h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 border-b nx-divider backdrop-blur-md bg-[var(--nx-bg)]/85">
      {/* Left: Mobile trigger + Global Search trigger */}
      <div className="flex items-center gap-3 flex-1 min-w-0 max-w-xl">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 rounded-xl nx-surface nx-text-secondary hover:nx-text-primary shrink-0 cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={onOpenSearch}
          className="flex items-center gap-2.5 w-full max-w-md h-10 px-3.5 rounded-xl nx-input text-sm nx-text-muted hover:border-[#DD8B26]/75 focus:border-[#DD8B26] focus:ring-2 focus:ring-[#DD8B26]/25 transition-colors cursor-pointer min-w-0"
        >
          <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="truncate flex-1 text-left">Search lessons, notes, resources, labs...</span>
          <kbd className="hidden sm:inline-block text-[11px] font-mono px-1.5 py-0.5 rounded-md bg-[#2C2C2E]/70 nx-text-muted shrink-0">
            Ctrl K
          </kbd>
        </button>
      </div>

      {/* Right: Access control, Theme switch, Settings, Profile */}
      <div className="flex items-center gap-2 shrink-0">
        {authReady && !isOwner && (
          <span
            className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1A1A1A] border border-[#2C2C2E] text-xs font-medium nx-text-muted whitespace-nowrap"
            title="Visitors have read-only access"
          >
            <Lock className="w-3.5 h-3.5 nx-text-gold" aria-hidden="true" />
            <span>Read-only</span>
          </span>
        )}

        {authReady && (
          user ? (
            <button
              type="button"
              onClick={() => void signOut()}
              aria-label="Sign out"
              title={`Signed in as ${user.email ?? 'account'} (${isOwner ? 'Owner' : 'Read-only'}) — Click to sign out`}
              className="h-9 px-3 rounded-xl nx-surface flex items-center gap-1.5 text-xs font-medium nx-text-secondary hover:nx-text-primary hover:border-[#DD8B26]/70 transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{isOwner ? 'Owner · Sign out' : 'Sign out'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void signIn()}
              aria-label="Owner sign in"
              title="Sign in with your Google account to edit Mockingjay"
              className="h-9 px-3 rounded-xl nx-surface flex items-center gap-1.5 text-xs font-medium nx-text-accent hover:border-[#DD8B26] transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Owner Sign In</span>
            </button>
          )
        )}

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="w-9 h-9 rounded-xl nx-surface flex items-center justify-center nx-text-secondary hover:nx-text-primary hover:border-[#DD8B26]/70 transition-colors cursor-pointer"
        >
          {theme === 'dark' ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
        </button>

        <button
          type="button"
          onClick={() => onNavigate('settings')}
          aria-label="Open settings"
          title="Settings"
          className="w-9 h-9 rounded-xl nx-surface flex items-center justify-center nx-text-secondary hover:nx-text-primary hover:border-[#DD8B26]/70 transition-colors cursor-pointer"
        >
          <Settings className="w-[18px] h-[18px]" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('about')}
          aria-label="Open profile"
          title={userName}
          className="w-9 h-9 rounded-full overflow-hidden border border-[#2C2C2E] hover:border-[#DD8B26] transition-colors shrink-0 cursor-pointer bg-[#1A1A1A]"
        >
          <img
            src={avatarUrl}
            alt={userName}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </button>
      </div>
    </header>
  );
}
