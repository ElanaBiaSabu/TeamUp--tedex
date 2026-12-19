import type { PageId } from '../types';
import { TeamUpLogo } from './BrandVisuals';

interface FooterProps {
  onNavigate: (page: PageId) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const handleLink = (
    e: React.MouseEvent<HTMLAnchorElement>,
    page: PageId
  ) => {
    e.preventDefault();
    onNavigate(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="glass mt-16 border-x-0 border-b-0">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-md space-y-2">
            <div className="inline-flex items-center gap-2">
              <TeamUpLogo className="h-6 w-6 shrink-0" />
              <p className="font-serif text-lg font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
                TeamUp
              </p>
            </div>
            <p className="text-sm leading-relaxed text-[#473138] dark:text-[#D4C3C9]">
              Campus teammate finder for student hackathons, club builds, and
              course projects. Shared teams, student accounts, and join requests
              are powered by Firebase Authentication and Cloud Firestore.
            </p>
          </div>

          <div className="flex flex-wrap gap-x-8 gap-y-4 text-sm">
            <div className="space-y-2">
              <p className="font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                Workspace
              </p>
              <ul className="space-y-1.5 text-[#473138] dark:text-[#D4C3C9]">
                <li>
                  <a
                    href="#home"
                    onClick={(e) => handleLink(e, 'home')}
                    className="hover:text-[#8E2C4A] dark:hover:text-[#E49CB8]"
                  >
                    Home
                  </a>
                </li>
                <li>
                  <a
                    href="#profile"
                    onClick={(e) => handleLink(e, 'profile')}
                    className="hover:text-[#8E2C4A] dark:hover:text-[#E49CB8]"
                  >
                    Profile
                  </a>
                </li>
                <li>
                  <a
                    href="#post-need"
                    onClick={(e) => handleLink(e, 'post-need')}
                    className="hover:text-[#8E2C4A] dark:hover:text-[#E49CB8]"
                  >
                    Post a need
                  </a>
                </li>
                <li>
                  <a
                    href="#find-teams"
                    onClick={(e) => handleLink(e, 'find-teams')}
                    className="hover:text-[#8E2C4A] dark:hover:text-[#E49CB8]"
                  >
                    Find a Team
                  </a>
                </li>
                <li>
                  <a
                    href="#my-teams"
                    onClick={(e) => handleLink(e, 'my-teams')}
                    className="hover:text-[#8E2C4A] dark:hover:text-[#E49CB8]"
                  >
                    My Teams
                  </a>
                </li>
                <li>
                  <a
                    href="#matches"
                    onClick={(e) => handleLink(e, 'matches')}
                    className="hover:text-[#8E2C4A] dark:hover:text-[#E49CB8]"
                  >
                    Matches
                  </a>
                </li>
                <li>
                  <a
                    href="#beginners"
                    onClick={(e) => handleLink(e, 'beginners')}
                    className="hover:text-[#8E2C4A] dark:hover:text-[#E49CB8]"
                  >
                    Beginner Pods &amp; Mentors
                  </a>
                </li>
                <li>
                  <a
                    href="#team"
                    onClick={(e) => handleLink(e, 'team')}
                    className="hover:text-[#8E2C4A] dark:hover:text-[#E49CB8]"
                  >
                    Team
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <p className="font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                Legal
              </p>
              <ul className="space-y-1.5 text-[#473138] dark:text-[#D4C3C9]">
                <li>
                  <a
                    href="#privacy"
                    onClick={(e) => handleLink(e, 'privacy')}
                    className="hover:text-[#8E2C4A] dark:hover:text-[#E49CB8]"
                  >
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <a
                    href="#terms"
                    onClick={(e) => handleLink(e, 'terms')}
                    className="hover:text-[#8E2C4A] dark:hover:text-[#E49CB8]"
                  >
                    Terms and Conditions
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-8 border-t border-[var(--glass-border)] pt-6 text-sm text-[#473138] dark:text-[#D4C3C9]">
          <span>TeamUp</span>
          <span className="mx-2" aria-hidden="true">
            /
          </span>
          <span>Firebase Auth &amp; Cloud Firestore + sample matching preview</span>
        </div>
      </div>
    </footer>
  );
}
