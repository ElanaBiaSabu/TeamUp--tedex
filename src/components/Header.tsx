import { LogIn, LogOut, Menu, Moon, Sun, X } from 'lucide-react';
import { useState } from 'react';
import type { PageId } from '../types';
import { useAuth } from './AuthContext';
import { TeamUpLogo } from './BrandVisuals';

interface HeaderProps {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
}

const NAV_ITEMS: { id: PageId; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'find-teams', label: 'Find a Team' },
  { id: 'post-need', label: 'Post a need' },
  { id: 'my-teams', label: 'My Teams' },
  { id: 'matches', label: 'Matches' },
  { id: 'beginners', label: 'Beginners' },
  { id: 'profile', label: 'Profile' },
  { id: 'team', label: 'Team' },
];

export function Header({
  currentPage,
  onNavigate,
  isDark,
  onToggleTheme,
  onOpenAuth,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, authReady, cloudProfile, logout } = useAuth();

  const handleSelectPage = (page: PageId) => {
    onNavigate(page);
    setMobileOpen(false);
  };

  return (
    <header className="glass-elevated sticky top-0 z-30 border-x-0 border-t-0">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <a
          href="#home"
          onClick={(e) => {
            e.preventDefault();
            handleSelectPage('home');
          }}
          className="inline-flex items-center gap-2.5 font-serif text-xl font-bold tracking-tight text-[#2A1A1F] whitespace-nowrap shrink-0 dark:text-[#F2E9EC]"
        >
          <TeamUpLogo className="h-7 w-7 shrink-0" />
          <span>TeamUp</span>
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-4 lg:flex xl:gap-5"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = currentPage === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleSelectPage(item.id);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1 text-sm whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'font-semibold text-[#8E2C4A] dark:text-[#E49CB8]'
                    : 'font-medium text-[#473138] hover:text-[#2A1A1F] dark:text-[#D4C3C9] dark:hover:text-[#F2E9EC]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[15px] h-0.5 bg-[#8E2C4A] dark:bg-[#E49CB8]"
                  />
                )}
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          {!authReady ? (
            <span
              aria-hidden="true"
              className="glass-input inline-flex min-h-[40px] w-[86px] items-center justify-center rounded-[6px] opacity-60"
            />
          ) : user ? (
            <button
              type="button"
              onClick={() => void logout()}
              title={cloudProfile?.name || user.email || 'Log out'}
              className="glass-input inline-flex min-h-[40px] items-center gap-1.5 rounded-[6px] px-3 py-2 text-sm font-medium text-[#2A1A1F] hover:border-[#8E2C4A] whitespace-nowrap shrink-0 dark:text-[#F2E9EC]"
            >
              <LogOut className="h-4 w-4 text-[#8E2C4A] dark:text-[#E49CB8]" aria-hidden="true" />
              <span className="hidden sm:inline">Log out</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[6px] bg-[#8E2C4A] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#702038] whitespace-nowrap shrink-0"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>Sign in</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            aria-pressed={isDark}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="glass-input inline-flex min-h-[40px] items-center gap-2 rounded-[6px] px-3 py-2 text-sm font-medium text-[#2A1A1F] hover:opacity-90 whitespace-nowrap shrink-0 dark:text-[#F2E9EC]"
          >
            {isDark ? (
              <Sun className="h-4 w-4 text-[#E49CB8]" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4 text-[#8E2C4A]" aria-hidden="true" />
            )}
            <span className="sr-only">
              {isDark ? 'Light mode' : 'Dark mode'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="glass-input inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-[6px] text-[#2A1A1F] lg:hidden dark:text-[#F2E9EC]"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          id="mobile-navigation"
          aria-label="Mobile navigation"
          className="border-t border-[var(--glass-border)] px-4 py-3 lg:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = currentPage === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleSelectPage(item.id);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex min-h-[44px] items-center rounded-[6px] px-3 text-sm ${
                    isActive
                      ? 'font-semibold text-[#8E2C4A] underline underline-offset-4 dark:text-[#E49CB8]'
                      : 'font-medium text-[#2A1A1F] hover:opacity-80 dark:text-[#F2E9EC]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
