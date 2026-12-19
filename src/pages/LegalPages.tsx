import { ArrowLeft } from 'lucide-react';
import type { PageId } from '../types';

interface LegalPageProps {
  onNavigate: (page: PageId) => void;
}

export function PrivacyPolicyPage({ onNavigate }: LegalPageProps) {
  return (
    <article className="glass-elevated mx-auto max-w-3xl space-y-6 rounded-[8px] p-6 sm:p-8">
      <button
        type="button"
        onClick={() => onNavigate('home')}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#8E2C4A] hover:underline dark:text-[#E49CB8]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to Home</span>
      </button>

      <header className="space-y-2 border-b border-[var(--glass-border)] pb-5">
        <h1 className="font-serif text-3xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
          Privacy Policy
        </h1>
        <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
          Last updated: December 2026
        </p>
      </header>

      <section className="space-y-3 text-base leading-relaxed text-[#2A1A1F] dark:text-[#F2E9EC]">
        <h2 className="font-serif text-xl font-bold">
          1. Local-only data storage
        </h2>
        <p className="text-sm leading-relaxed text-[#473138] dark:text-[#D4C3C9]">
          TeamUp is a client-side campus teammate finder application. Your
          student profile, posted project needs, team request states, and light
          or dark mode preference are stored exclusively in your web browser
          using localStorage. No personal profile data is transmitted to an
          external server or third-party database.
        </p>
      </section>

      <section className="space-y-3 text-base leading-relaxed text-[#2A1A1F] dark:text-[#F2E9EC]">
        <h2 className="font-serif text-xl font-bold">
          2. Sample student profiles
        </h2>
        <p className="text-sm leading-relaxed text-[#473138] dark:text-[#D4C3C9]">
          The 12 student profiles included in TeamUp are clearly marked as Sample
          data. Their names, branches, skill sets, endorsements, and contact
          handles are fictional examples created so match scoring, beginner
          credit, and schedule heatmaps can be demonstrated.
        </p>
      </section>

      <section className="space-y-3 text-base leading-relaxed text-[#2A1A1F] dark:text-[#F2E9EC]">
        <h2 className="font-serif text-xl font-bold">
          3. Contact visibility controls
        </h2>
        <p className="text-sm leading-relaxed text-[#473138] dark:text-[#D4C3C9]">
          In the interface, teammate contact handles remain hidden behind a
          request gate until a teammate request is accepted. You can edit or
          clear all locally stored data at any time using the Reset demo data
          button on the Profile page or by clearing site data in your browser.
        </p>
      </section>
    </article>
  );
}

export function TermsPage({ onNavigate }: LegalPageProps) {
  return (
    <article className="glass-elevated mx-auto max-w-3xl space-y-6 rounded-[8px] p-6 sm:p-8">
      <button
        type="button"
        onClick={() => onNavigate('home')}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#8E2C4A] hover:underline dark:text-[#E49CB8]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to Home</span>
      </button>

      <header className="space-y-2 border-b border-[var(--glass-border)] pb-5">
        <h1 className="font-serif text-3xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
          Terms and Conditions
        </h1>
        <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
          Last updated: December 2026
        </p>
      </header>

      <section className="space-y-3 text-base leading-relaxed text-[#2A1A1F] dark:text-[#F2E9EC]">
        <h2 className="font-serif text-xl font-bold">
          1. Prototype scope
        </h2>
        <p className="text-sm leading-relaxed text-[#473138] dark:text-[#D4C3C9]">
          TeamUp is a demonstration web application created for campus team
          discovery across events such as SIH, GSSoC, club builds, course
          projects, and campus events. Because it runs solely in the browser,
          acceptance flows use a simulated accept action and do not send real
          notifications or emails.
        </p>
      </section>

      <section className="space-y-3 text-base leading-relaxed text-[#2A1A1F] dark:text-[#F2E9EC]">
        <h2 className="font-serif text-xl font-bold">
          2. Honest representation and campus conduct
        </h2>
        <p className="text-sm leading-relaxed text-[#473138] dark:text-[#D4C3C9]">
          When using TeamUp for student collaboration, participants are
          expected to list skills, proficiency levels, and weekly availability
          accurately, communicate respectfully, and honour agreed meeting slots
          once a team is formed.
        </p>
      </section>

      <section className="space-y-3 text-base leading-relaxed text-[#2A1A1F] dark:text-[#F2E9EC]">
        <h2 className="font-serif text-xl font-bold">
          3. No warranty on browser storage
        </h2>
        <p className="text-sm leading-relaxed text-[#473138] dark:text-[#D4C3C9]">
          Data saved in localStorage depends on your device and browser settings
          and may be cleared when browsing history is wiped or in private
          windows. This prototype is provided as-is without uptime or storage
          guarantees.
        </p>
      </section>
    </article>
  );
}
