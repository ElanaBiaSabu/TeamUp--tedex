import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CalendarPlus,
  Check,
  ChevronDown,
  Copy,
  ShieldCheck,
  UserMinus,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  EventLogo,
  SPOT_IMAGES,
  SpotIllustration,
  StudentMonogram,
} from '../components/BrandVisuals';
import { EndorsementModal } from '../components/EndorsementModal';
import { DAYS, PERIODS } from '../data/sampleData';
import type {
  PageId,
  ProjectNeed,
  SlotKey,
  StudentProfile,
  TeamAnalysis,
  TeamHeatmapSlot,
} from '../types';

interface TeamPageProps {
  needs: ProjectNeed[];
  activeNeed: ProjectNeed;
  userProfile: StudentProfile;
  endorsedIds: string[];
  onAddVerifiedEndorsement: (
    studentId: string,
    skill: string,
    note: string,
    sharedProjectName: string
  ) => void;
  onSelectActiveNeed: (needId: string) => void;
  analysis: TeamAnalysis;
  onRemoveMember: (studentId: string) => void;
  onMatchMissingSkills: (specificSkill?: string) => void;
  onNavigate: (page: PageId) => void;
}

const DAY_TO_WEEKDAY_INDEX: Record<string, number> = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

const PERIOD_TO_HOURS: Record<string, { start: number; end: number }> = {
  Morning: { start: 9, end: 11 },
  Afternoon: { start: 14, end: 16 },
  Evening: { start: 18, end: 20 },
};

function formatIcsDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    date.getFullYear().toString() +
    pad(date.getMonth() + 1) +
    pad(date.getDate()) +
    'T' +
    pad(date.getHours()) +
    pad(date.getMinutes()) +
    '00'
  );
}

function escapeIcsText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
}

export function TeamPage({
  needs,
  activeNeed,
  userProfile,
  endorsedIds,
  onAddVerifiedEndorsement,
  onSelectActiveNeed,
  analysis,
  onRemoveMember,
  onMatchMissingSkills,
  onNavigate,
}: TeamPageProps) {
  const [selectedHeatmapSlot, setSelectedHeatmapSlot] =
    useState<SlotKey | null>(analysis.bestSlot?.slot ?? null);
  const [copiedSummary, setCopiedSummary] = useState<'idle' | 'copied' | 'error'>('idle');
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [endorseTarget, setEndorseTarget] = useState<StudentProfile | null>(null);
  const endorsedSet = new Set(endorsedIds);

  useEffect(() => {
    setSelectedHeatmapSlot(analysis.bestSlot?.slot ?? null);
  }, [activeNeed.id, analysis.bestSlot?.slot]);

  const slotMap = new Map<SlotKey, TeamHeatmapSlot>();
  for (const item of analysis.heatmap) {
    slotMap.set(item.slot, item);
  }

  const inspectedSlot =
    (selectedHeatmapSlot ? slotMap.get(selectedHeatmapSlot) : null) ??
    analysis.bestSlot;

  const getCellIntensityClass = (
    freeCount: number,
    totalMembers: number,
    isBest: boolean
  ) => {
    if (freeCount === 0 || totalMembers === 0) {
      return 'glass-input text-[#6B5058] dark:text-[#A9959C]';
    }
    const ratio = freeCount / totalMembers;
    if (isBest || ratio === 1) {
      return 'border-[#8E2C4A] bg-[#8E2C4A] text-white';
    }
    if (ratio >= 0.65) {
      return 'border-[#8E2C4A]/45 bg-[#8E2C4A]/20 text-[#2A1A1F] dark:text-[#F2E9EC]';
    }
    return 'glass-input text-[#2A1A1F] dark:text-[#F2E9EC]';
  };

  const handleCopySummary = async () => {
    const bestText = analysis.bestSlot
      ? `${analysis.bestSlot.day} ${analysis.bestSlot.period} (${analysis.bestSlot.freeCount}/${analysis.bestSlot.totalMembers} free)`
      : 'To be scheduled';
    const lines = [
      `TeamUp Group: ${activeNeed.projectName} (${activeNeed.eventTag})`,
      `Members (${analysis.members.length}/${activeNeed.teamSize}):`,
      ...analysis.members.map(
        (m) => `- ${m.name} (${m.year} ${m.branch}) | ${m.contact || 'No contact saved'}`
      ),
      analysis.missingSkills.length > 0
        ? `Still needed: ${analysis.missingSkills.join(', ')}`
        : `All required skills covered: ${analysis.coveredSkills.join(', ')}`,
      `Best meeting slot: ${bestText}`,
    ].join('\n');

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(lines);
        setCopiedSummary('copied');
      } else {
        throw new Error('Clipboard API unavailable');
      }
    } catch {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = lines;
        textarea.setAttribute('readonly', 'true');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(textarea);
        setCopiedSummary(ok ? 'copied' : 'error');
      } catch {
        setCopiedSummary('error');
      }
    }
    window.setTimeout(() => setCopiedSummary('idle'), 2600);
  };

  const handleDownloadIcs = () => {
    if (!analysis.bestSlot) return;
    const targetDay = DAY_TO_WEEKDAY_INDEX[analysis.bestSlot.day] ?? 1;
    const hours = PERIOD_TO_HOURS[analysis.bestSlot.period] ?? { start: 18, end: 20 };

    const now = new Date();
    const daysUntil = (targetDay - now.getDay() + 7) % 7 || 7;
    const start = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + daysUntil,
      hours.start,
      0,
      0
    );
    const end = new Date(
      start.getFullYear(),
      start.getMonth(),
      start.getDate(),
      hours.end,
      0,
      0
    );

    const attendees = analysis.members.map((m) => m.name).join(', ');
    const description = `TeamUp kickoff for ${activeNeed.projectName} (${activeNeed.eventTag}).\nMembers: ${attendees}\nAvailable in slot: ${analysis.bestSlot.availableMemberNames.join(', ')}`;

    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//TeamUp//Campus Teammate Finder//EN',
      'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      `UID:${activeNeed.id}-${Date.now()}@teamup.local`,
      `DTSTAMP:${formatIcsDate(now)}`,
      `DTSTART:${formatIcsDate(start)}`,
      `DTEND:${formatIcsDate(end)}`,
      `SUMMARY:${escapeIcsText(`${activeNeed.projectName} — Team Kickoff`)}`,
      `DESCRIPTION:${escapeIcsText(description)}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activeNeed.projectName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'teamup'}-kickoff.ics`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="glass-elevated flex flex-col justify-between gap-4 rounded-[8px] p-6 lg:flex-row lg:items-end">
        <div className="flex items-start gap-4">
          <SpotIllustration
            src={SPOT_IMAGES.teamSchedule}
            alt="Team schedule and certificate verification illustration"
            className="hidden h-14 w-14 sm:block"
          />
          <div className="space-y-1.5">
            <h1 className="font-serif text-3xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
              {activeNeed.projectName}
            </h1>
            <p className="inline-flex items-center gap-1.5 text-base text-[#473138] dark:text-[#D4C3C9]">
              <EventLogo
                tag={activeNeed.eventTag}
                className="h-4 w-4 text-[#8E2C4A] dark:text-[#E49CB8] shrink-0"
              />
              <span>
                {activeNeed.eventTag} ·{' '}
                <span className="font-mono tabular-nums">
                  {analysis.members.length} of {activeNeed.teamSize} members
                </span>
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <label htmlFor="team-need-select" className="sr-only">
            Select project need
          </label>
          <select
            id="team-need-select"
            value={activeNeed.id}
            onChange={(e) => onSelectActiveNeed(e.target.value)}
            className="glass-input min-h-[40px] rounded-[6px] px-3 py-2 text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
          >
            {needs.map((n) => (
              <option key={n.id} value={n.id}>
                {n.projectName} ({n.eventTag})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => onNavigate('matches')}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-[6px] bg-[#8E2C4A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#702038] whitespace-nowrap"
          >
            <span>Find teammates</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {analysis.isFull && (
        <section
          role="status"
          aria-live="polite"
          className="glass-elevated rounded-[8px] border-[#8E2C4A] p-5"
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-base font-bold text-[#8E2C4A] dark:text-[#E49CB8]">
                <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Team full, group created</span>
              </div>
              <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                All {activeNeed.teamSize} seats are filled for{' '}
                {activeNeed.projectName}. Contact handles are unlocked below.
              </p>
            </div>

            <button
              type="button"
              onClick={handleCopySummary}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-[6px] bg-[#8E2C4A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#702038] whitespace-nowrap shrink-0"
            >
              {copiedSummary === 'copied' ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Summary copied</span>
                </>
              ) : copiedSummary === 'error' ? (
                <>
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                  <span>Copy blocked</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Copy group summary</span>
                </>
              )}
            </button>
          </div>
        </section>
      )}

      <section
        aria-label="Skill coverage and gap alert"
        className="glass rounded-[8px] p-5 space-y-4"
      >
        {analysis.missingSkills.length > 0 ? (
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-base font-bold text-[#8E2C4A] dark:text-[#E49CB8]">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Skill gap alert:{' '}
                  {analysis.missingSkills
                    .map((skill) => `No ${skill} yet`)
                    .join(' · ')}
                </span>
              </div>
              <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                Covered so far:{' '}
                {analysis.coveredSkills.length > 0
                  ? analysis.coveredSkills.join(', ')
                  : 'None yet'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onMatchMissingSkills()}
              className="glass-input rounded-[6px] px-4 py-2 text-sm font-semibold text-[#8E2C4A] hover:border-[#8E2C4A] whitespace-nowrap shrink-0 dark:text-[#E49CB8]"
            >
              Match missing skills
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-base font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
            <Check
              className="h-4 w-4 text-[#8E2C4A] dark:text-[#E49CB8] shrink-0"
              aria-hidden="true"
            />
            <span>
              All required skills covered ({analysis.coveredSkills.join(', ')})
            </span>
          </div>
        )}

        <ul className="divide-y divide-[var(--glass-border)] border-t border-[var(--glass-border)] pt-1 text-sm">
          {analysis.skillCoverage.map((item) => {
            const isMissing = item.coveredBy.length === 0;
            return (
              <li
                key={item.skill}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 last:pb-0"
              >
                <span className="font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                  {item.skill}
                </span>
                {isMissing ? (
                  <button
                    type="button"
                    onClick={() => onMatchMissingSkills(item.skill)}
                    className="font-semibold text-[#8E2C4A] underline underline-offset-2 hover:text-[#702038] dark:text-[#E49CB8]"
                  >
                    Find {item.skill} teammate
                  </button>
                ) : (
                  <span className="text-[#473138] dark:text-[#D4C3C9]">
                    {item.coveredBy
                      .map((entry) => `${entry.name} (${entry.level})`)
                      .join(' · ')}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="glass rounded-[8px] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--glass-border)] pb-3">
          <div className="flex items-baseline gap-3">
            <h2 className="font-serif text-xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
              Team members
            </h2>
            <span className="font-mono text-sm text-[#473138] tabular-nums dark:text-[#D4C3C9]">
              {analysis.members.length}/{activeNeed.teamSize} seats
            </span>
          </div>
          {!analysis.isFull && (
            <button
              type="button"
              onClick={handleCopySummary}
              className="glass-input inline-flex min-h-[36px] items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-sm font-medium text-[#2A1A1F] hover:border-[#8E2C4A] whitespace-nowrap dark:text-[#F2E9EC]"
            >
              {copiedSummary === 'copied' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#8E2C4A] dark:text-[#E49CB8]" aria-hidden="true" />
                  <span>Summary copied</span>
                </>
              ) : copiedSummary === 'error' ? (
                <>
                  <AlertTriangle className="h-3.5 w-3.5 text-[#8E2C4A] dark:text-[#E49CB8]" aria-hidden="true" />
                  <span>Copy blocked</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy summary</span>
                </>
              )}
            </button>
          )}
        </div>

        <ul className="divide-y divide-[var(--glass-border)] border-t border-[var(--glass-border)]">
          {analysis.members.map((member, index) => {
            const isCreator = index === 0;
            return (
              <li key={member.id} className="space-y-2 py-4 first:pt-4 last:pb-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <StudentMonogram name={member.name} className="h-10 w-10 text-sm" />
                    <div className="space-y-0.5">
                      <p className="text-base font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
                        {member.name}{' '}
                        <span className="text-sm font-normal text-[#473138] dark:text-[#D4C3C9]">
                          ({isCreator ? 'You' : 'Sample teammate'})
                        </span>
                      </p>
                      <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                        {member.year} · {member.branch} · Contact:{' '}
                        {member.contact || 'No contact handle saved'}
                      </p>
                    </div>
                  </div>

                  {!isCreator && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {endorsedSet.has(member.id) ? (
                        <span className="inline-flex min-h-[34px] items-center gap-1 rounded-[6px] bg-[#8E2C4A] px-3 py-1 text-sm font-medium text-white whitespace-nowrap">
                          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Endorsed</span>
                        </span>
                      ) : userProfile.isVerifiedCampus ? (
                        <button
                          type="button"
                          onClick={() => setEndorseTarget(member)}
                          className="glass-input inline-flex min-h-[34px] items-center gap-1 rounded-[6px] px-3 py-1 text-sm font-semibold text-[#8E2C4A] hover:border-[#8E2C4A] whitespace-nowrap dark:text-[#E49CB8]"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Endorse</span>
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => onRemoveMember(member.id)}
                        aria-label={`Remove ${member.name} from team`}
                        className="glass-input inline-flex min-h-[34px] items-center gap-1 rounded-[6px] px-3 py-1 text-sm font-medium text-[#473138] hover:text-[#8E2C4A] dark:text-[#D4C3C9]"
                      >
                        <UserMinus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </div>
                  )}
                </div>

                <p className="text-sm text-[#2A1A1F] dark:text-[#F2E9EC]">
                  <span className="font-medium text-[#473138] dark:text-[#D4C3C9]">
                    Skills:{' '}
                  </span>
                  {member.skills
                    .map((sk) => `${sk.name} (${sk.level})`)
                    .join(' · ')}
                </p>
              </li>
            );
          })}
        </ul>

        {analysis.members.length === 1 && (
          <div className="rounded-[6px] border border-dashed border-[var(--glass-border)] p-5 text-center">
            <Users
              className="mx-auto h-5 w-5 text-[#473138] dark:text-[#D4C3C9]"
              aria-hidden="true"
            />
            <p className="mt-2 text-base font-medium text-[#2A1A1F] dark:text-[#F2E9EC]">
              No teammates accepted yet
            </p>
            <p className="mt-1 text-sm text-[#473138] dark:text-[#D4C3C9]">
              Send a request on Matches and click Simulate accept to add
              teammates here.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('matches')}
              className="mt-3 rounded-[6px] bg-[#8E2C4A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#702038]"
            >
              Go to Matches
            </button>
          </div>
        )}
      </section>

      <section className="glass rounded-[8px] p-6 space-y-5">
        <button
          type="button"
          aria-expanded={showHeatmap}
          onClick={() => setShowHeatmap((prev) => !prev)}
          className="flex w-full items-center justify-between gap-4 text-left"
        >
          <div className="space-y-1">
            <h2 className="font-serif text-xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
              Common free time
            </h2>
            <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
              Best meeting slot and weekly overlap heatmap across team members.
            </p>
          </div>
          <ChevronDown
            className={`h-5 w-5 shrink-0 text-[#8E2C4A] transition-transform dark:text-[#E49CB8] ${
              showHeatmap ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {showHeatmap && (
          <div className="space-y-4 border-t border-[var(--glass-border)] pt-4">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div className="flex items-start gap-3">
                <Calendar
                  className="mt-0.5 h-4 w-4 text-[#8E2C4A] shrink-0 dark:text-[#E49CB8]"
                  aria-hidden="true"
                />
                {analysis.bestSlot ? (
                  <div className="space-y-1">
                    <p className="text-base font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                      Best meeting slot: {analysis.bestSlot.day}{' '}
                      {analysis.bestSlot.period}{' '}
                      <span className="font-mono text-sm text-[#8E2C4A] tabular-nums dark:text-[#E49CB8]">
                        ({analysis.bestSlot.freeCount} of{' '}
                        {analysis.bestSlot.totalMembers} free)
                      </span>
                    </p>
                    <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                      Available:{' '}
                      {analysis.bestSlot.availableMemberNames.join(', ')}
                      {analysis.bestSlot.isPreferredByNeed
                        ? ' · Matches project preferred slot'
                        : ''}
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                    No overlapping free slots found yet. Update your free hours on
                    the Profile page.
                  </p>
                )}
              </div>

              {analysis.bestSlot && (
                <button
                  type="button"
                  onClick={handleDownloadIcs}
                  className="glass-input inline-flex min-h-[38px] items-center gap-1.5 rounded-[6px] px-3.5 py-1.5 text-sm font-semibold text-[#8E2C4A] hover:border-[#8E2C4A] whitespace-nowrap shrink-0 dark:text-[#E49CB8]"
                >
                  <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                  <span>Download .ics invite</span>
                </button>
              )}
            </div>

            <div className="overflow-x-auto rounded-[6px] border border-[var(--glass-border)]">
              <table className="w-full min-w-[520px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--glass-border)] bg-[var(--glass-input-bg)]">
                    <th
                      scope="col"
                      className="px-3 py-2.5 font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]"
                    >
                      Time slot
                    </th>
                    {DAYS.map((day) => (
                      <th
                        key={day}
                        scope="col"
                        className="px-2 py-2.5 text-center font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]"
                      >
                        {day}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--glass-border)]">
                  {PERIODS.map((period) => (
                    <tr key={period}>
                      <th
                        scope="row"
                        className="bg-[var(--glass-input-bg)] px-3 py-2.5 font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
                      >
                        {period}
                      </th>
                      {DAYS.map((day) => {
                        const key: SlotKey = `${day}-${period}`;
                        const cell = slotMap.get(key);
                        const freeCount = cell?.freeCount ?? 0;
                        const total = cell?.totalMembers ?? 1;
                        const isBest = analysis.bestSlot?.slot === key;
                        const isInspected = inspectedSlot?.slot === key;

                        return (
                          <td key={key} className="p-1.5 text-center">
                            <button
                              type="button"
                              onClick={() => setSelectedHeatmapSlot(key)}
                              aria-pressed={isInspected}
                              aria-label={`${day} ${period}: ${freeCount} of ${total} free`}
                              className={`min-h-[44px] w-full rounded-[6px] border px-2 py-1.5 font-mono text-sm font-semibold tabular-nums transition-colors ${getCellIntensityClass(
                                freeCount,
                                total,
                                isBest
                              )} ${
                                isInspected
                                  ? 'ring-2 ring-[#8E2C4A] ring-offset-1 dark:ring-[#E49CB8] dark:ring-offset-[#1E181B]'
                                  : ''
                              }`}
                            >
                              {freeCount}/{total}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {inspectedSlot && (
              <div className="border-t border-[var(--glass-border)] pt-3 text-sm">
                <p className="font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                  {inspectedSlot.day} {inspectedSlot.period}:{' '}
                  <span className="font-mono tabular-nums">
                    {inspectedSlot.freeCount}/{inspectedSlot.totalMembers}
                  </span>{' '}
                  members free
                  {inspectedSlot.isPreferredByNeed ? (
                    <span className="ml-1.5 text-[#8E2C4A] dark:text-[#E49CB8]">
                      (Preferred by project)
                    </span>
                  ) : null}
                </p>
                <p className="mt-1 text-[#473138] dark:text-[#D4C3C9]">
                  {inspectedSlot.availableMemberNames.length > 0
                    ? `Free: ${inspectedSlot.availableMemberNames.join(', ')}`
                    : 'No current team members marked free in this slot.'}
                </p>
              </div>
            )}
          </div>
        )}
      </section>

      {endorseTarget && (
        <EndorsementModal
          student={endorseTarget}
          sharedProjectName={activeNeed.projectName}
          verifierName={`${userProfile.name} (${userProfile.year} ${userProfile.branch})`}
          verifierRole={`Teammate · ${activeNeed.projectName}`}
          verifiedVia={
            userProfile.verifiedEmail
              ? `Campus email (${userProfile.verifiedEmail}) & shared project team verified`
              : 'Shared project team verified'
          }
          onSubmit={(skill, note) => {
            onAddVerifiedEndorsement(
              endorseTarget.id,
              skill,
              note,
              activeNeed.projectName
            );
            setEndorseTarget(null);
          }}
          onClose={() => setEndorseTarget(null)}
        />
      )}
    </div>
  );
}
