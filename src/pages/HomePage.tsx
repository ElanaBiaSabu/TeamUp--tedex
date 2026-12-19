import { ArrowRight, Check, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import {
  EventLogo,
  PostNeedMark,
  SPOT_IMAGES,
  SpotIllustration,
} from '../components/BrandVisuals';
import type { PageId, ProjectNeed, RankedMatch, StudentProfile } from '../types';

interface HomePageProps {
  userProfile: StudentProfile;
  activeNeed: ProjectNeed;
  topMatches: RankedMatch[];
  onNavigate: (page: PageId) => void;
}

export function HomePage({
  userProfile,
  activeNeed,
  topMatches,
  onNavigate,
}: HomePageProps) {
  const [showOverview, setShowOverview] = useState(false);

  const steps: {
    number: string;
    title: string;
    hint: string;
    page: PageId;
    visual: 'profile' | 'post-need' | 'matches' | 'beginners' | 'team';
  }[] = [
    {
      number: '1',
      title: 'Profile',
      hint: 'Add skills and free hours',
      page: 'profile',
      visual: 'profile',
    },
    {
      number: '2',
      title: 'Post a need',
      hint: 'List roles your team needs',
      page: 'post-need',
      visual: 'post-need',
    },
    {
      number: '3',
      title: 'Matches',
      hint: 'Compare ranked students',
      page: 'matches',
      visual: 'matches',
    },
    {
      number: '4',
      title: 'Beginners',
      hint: 'Join starter pods or mentors',
      page: 'beginners',
      visual: 'beginners',
    },
    {
      number: '5',
      title: 'Team',
      hint: 'Check skill gaps and schedule',
      page: 'team',
      visual: 'team',
    },
  ];

  const renderStepVisual = (
    visual: 'profile' | 'post-need' | 'matches' | 'beginners' | 'team'
  ) => {
    if (visual === 'profile') {
      return (
        <SpotIllustration
          src={SPOT_IMAGES.profileSkills}
          alt="Student profile card and schedule illustration"
          className="h-12 w-12"
        />
      );
    }
    if (visual === 'post-need') {
      return <PostNeedMark className="h-12 w-12 shrink-0" />;
    }
    if (visual === 'matches') {
      return (
        <SpotIllustration
          src={SPOT_IMAGES.teamMatch}
          alt="Two teammates connecting over a laptop illustration"
          className="h-12 w-12"
        />
      );
    }
    if (visual === 'beginners') {
      return (
        <SpotIllustration
          src={SPOT_IMAGES.beginnerMentor}
          alt="Mentor guiding a beginner learner illustration"
          className="h-12 w-12"
        />
      );
    }
    return (
      <SpotIllustration
        src={SPOT_IMAGES.teamSchedule}
        alt="Team schedule and certificate verification illustration"
        className="h-12 w-12"
      />
    );
  };

  return (
    <div className="space-y-8">
      <section className="glass-elevated mx-auto max-w-3xl rounded-[8px] px-6 py-10 text-center sm:px-10 sm:py-12">
        <div className="space-y-4">
          <h1
            className="font-serif font-bold tracking-tight text-[#2A1A1F] dark:text-[#F2E9EC]"
            style={{
              fontSize: 'clamp(2.15rem, 4vw, 3.15rem)',
              lineHeight: 1.12,
              textWrap: 'balance',
            }}
          >
            Find campus teammates by skill and free hours
          </h1>
          <p className="mx-auto max-w-xl text-base leading-relaxed text-[#473138] dark:text-[#D4C3C9]">
            Match with students for hackathons, club builds, and course
            projects based on what you know, when you are free, and peer
            endorsements.
          </p>
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('find-teams')}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[6px] bg-[#8E2C4A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#702038] whitespace-nowrap shrink-0"
          >
            <span>Find a Team</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="glass-input inline-flex min-h-[44px] items-center gap-2 rounded-[6px] px-5 py-2.5 text-sm font-semibold text-[#2A1A1F] hover:border-[#8E2C4A] whitespace-nowrap shrink-0 dark:text-[#F2E9EC]"
          >
            <span>Create your profile</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('matches')}
            className="glass-input inline-flex min-h-[44px] items-center gap-2 rounded-[6px] px-5 py-2.5 text-sm font-semibold text-[#2A1A1F] hover:border-[#8E2C4A] whitespace-nowrap shrink-0 dark:text-[#F2E9EC]"
          >
            <span>See sample matches</span>
          </button>
        </div>
      </section>

      <section
        aria-label="How TeamUp works"
        className="mx-auto max-w-4xl space-y-4"
      >
        <div className="glass rounded-[8px] p-5 sm:p-6">
          <p className="mb-4 text-sm font-semibold text-[#473138] dark:text-[#D4C3C9]">
            How it works in five simple steps
          </p>
          <ol className="grid grid-cols-1 divide-y divide-[var(--glass-border)] sm:grid-cols-5 sm:divide-x sm:divide-y-0">
            {steps.map((step) => (
              <li
                key={step.number}
                className="py-3 first:pt-0 last:pb-0 sm:px-4 sm:py-0 sm:first:pl-0 sm:last:pr-0"
              >
                <button
                  type="button"
                  onClick={() => onNavigate(step.page)}
                  className="group flex w-full items-center gap-3 text-left sm:flex-col sm:items-start sm:gap-2.5"
                >
                  {renderStepVisual(step.visual)}
                  <div>
                    <span className="block text-sm font-semibold text-[#2A1A1F] group-hover:text-[#8E2C4A] dark:text-[#F2E9EC] dark:group-hover:text-[#E49CB8]">
                      <span className="mr-1.5 font-mono text-[#8E2C4A] tabular-nums dark:text-[#E49CB8]">
                        {step.number}.
                      </span>
                      {step.title}
                    </span>
                    <span className="mt-0.5 block text-sm leading-snug text-[#473138] dark:text-[#D4C3C9]">
                      {step.hint}
                    </span>
                  </div>
                </button>
              </li>
            ))}
          </ol>
        </div>

        <div className="glass rounded-[8px] px-5 py-4">
          <button
            type="button"
            aria-expanded={showOverview}
            onClick={() => setShowOverview((prev) => !prev)}
            className="flex w-full items-center justify-between gap-4 text-left text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]"
          >
            <span className="inline-flex items-center gap-2">
              <EventLogo
                tag={activeNeed.eventTag}
                className="h-4 w-4 text-[#8E2C4A] dark:text-[#E49CB8] shrink-0"
              />
              <span>
                Preview sample project ({activeNeed.projectName}) and top 3
                matches
              </span>
            </span>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-[#8E2C4A] transition-transform dark:text-[#E49CB8] ${
                showOverview ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {showOverview && (
            <div className="mt-4 space-y-5 border-t border-[var(--glass-border)] pt-5">
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="space-y-3">
                  <div className="space-y-1">
                    <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#8E2C4A] dark:text-[#E49CB8]">
                      <EventLogo
                        tag={activeNeed.eventTag}
                        className="h-4 w-4 shrink-0"
                      />
                      <span>Active sample project</span>
                    </p>
                    <h2 className="font-serif text-xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
                      {activeNeed.projectName}
                    </h2>
                    <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                      {activeNeed.eventTag} · {activeNeed.teamSize} members ·{' '}
                      {activeNeed.beginnerFriendly
                        ? 'Beginner friendly'
                        : 'Experienced focus'}
                    </p>
                  </div>

                  <p className="border-t border-[var(--glass-border)] pt-3 text-sm text-[#473138] dark:text-[#D4C3C9]">
                    Match score breakdown: 50% skill fit, 30% shared free hours,
                    and 20% peer endorsements.
                  </p>
                </div>

                <div className="space-y-2.5">
                  <p className="text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                    Top 3 sample matches
                  </p>
                  <ul className="divide-y divide-[var(--glass-border)] border-t border-[var(--glass-border)]">
                    {topMatches
                      .filter(({ student }) => student.openToTeams)
                      .slice(0, 3)
                      .map(({ student, breakdown }) => (
                      <li
                        key={student.id}
                        className="flex items-center justify-between gap-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                            {student.name} (Sample)
                          </p>
                          <p className="truncate text-sm text-[#473138] dark:text-[#D4C3C9]">
                            {student.year} · {student.branch} ·{' '}
                            {breakdown.sharedSlots.length}/
                            {breakdown.targetSlotCount} free slots
                          </p>
                        </div>
                        <span className="font-mono text-sm font-semibold text-[#8E2C4A] tabular-nums shrink-0 dark:text-[#E49CB8]">
                          {breakdown.total}%
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--glass-border)] pt-4 text-sm">
                <div className="flex items-center gap-2 text-[#473138] dark:text-[#D4C3C9]">
                  <Check
                    className="h-4 w-4 text-[#8E2C4A] dark:text-[#E49CB8] shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    Saved locally as {userProfile.name}. Contacts stay hidden
                    until accepted.
                  </span>
                </div>
                <div className="flex flex-wrap gap-4">
                  <button
                    type="button"
                    onClick={() => onNavigate('post-need')}
                    className="text-sm font-semibold text-[#8E2C4A] hover:underline dark:text-[#E49CB8]"
                  >
                    Post a need
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('beginners')}
                    className="text-sm font-semibold text-[#8E2C4A] hover:underline dark:text-[#E49CB8]"
                  >
                    Beginner Pods &amp; Mentors
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
