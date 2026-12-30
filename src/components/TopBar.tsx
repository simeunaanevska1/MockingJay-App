import { LogIn, LogOut, Menu, Moon, Search, Settings, Sun } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import type { ViewRoute } from '../types/nexora';

interface TopBarProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenSearch: () => void;
  onOpenMobileMenu: () => void;
  onOpenProfile: () => void;
  onNavigate: (view: ViewRoute) => void;
  avatarUrl: string;
  userName: string;
}

export function TopBar({
  theme,
  onToggleTheme,
  onOpenSearch,
  onOpenMobileMenu,
  onOpenProfile,
  onNavigate,
  avatarUrl,
  userName,
}: TopBarProps) {
  const { user, authReady, signingIn, signInWithGoogle, signOutUser } = useAuth();

  const resolvedAvatar = user?.photoURL || avatarUrl;
  const resolvedName = user?.displayName || userName || 'Profile';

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
          className="flex items-center gap-2.5 w-full max-w-md h-10 px-3.5 rounded-xl nx-input text-sm nx-text-muted hover:border-[#E0A44D]/75 focus:border-[#E0A44D] focus:ring-2 focus:ring-[#E0A44D]/25 transition-colors cursor-pointer min-w-0"
        >
          <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="truncate flex-1 text-left">Search lessons, notes, resources, labs...</span>
          <kbd className="hidden sm:inline-block text-[11px] font-mono px-1.5 py-0.5 rounded-md bg-[#262D38]/70 nx-text-muted shrink-0">
            Ctrl K
          </kbd>
        </button>
      </div>

      {/* Right: Auth, Theme switch, Settings, and Profile (signed-in only) */}
      <div className="flex items-center gap-2 shrink-0">
        {authReady && !user && (
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            disabled={signingIn}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl nx-btn-primary text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{signingIn ? 'Signing in...' : 'Sign in'}</span>
          </button>
        )}

        {authReady && user && (
          <button
            type="button"
            onClick={() => void signOutUser()}
            title="Sign out"
            aria-label="Sign out"
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl nx-surface text-xs font-medium nx-text-secondary hover:nx-text-primary hover:border-[#E0A44D]/70 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="w-9 h-9 rounded-xl nx-surface flex items-center justify-center nx-text-secondary hover:nx-text-primary hover:border-[#E0A44D]/70 transition-colors cursor-pointer"
        >
          {theme === 'dark' ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
        </button>

        <button
          type="button"
          onClick={() => onNavigate('settings')}
          aria-label="Open settings"
          title="Settings"
          className="w-9 h-9 rounded-xl nx-surface flex items-center justify-center nx-text-secondary hover:nx-text-primary hover:border-[#E0A44D]/70 transition-colors cursor-pointer"
        >
          <Settings className="w-[18px] h-[18px]" />
        </button>

        {authReady && user && (
          <button
            type="button"
            onClick={onOpenProfile}
            aria-label="Edit profile"
            title={`Edit profile (${resolvedName})`}
            className="w-9 h-9 rounded-full overflow-hidden border border-[#262D38] hover:border-[#E0A44D] transition-colors shrink-0 cursor-pointer bg-[#161B22] flex items-center justify-center text-xs font-semibold nx-text-accent"
          >
            {resolvedAvatar ? (
              <img
                src={resolvedAvatar}
                alt={resolvedName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <span>{resolvedName.charAt(0).toUpperCase()}</span>
            )}
          </button>
        )}
      </div>
    </header>
  );
}
