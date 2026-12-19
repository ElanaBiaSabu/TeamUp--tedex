import { useState } from 'react';
import spotBeginnerMentorImg from '../assets/images/spot_beginner_mentor_1797579616042.jpg';
import spotProfileSkillsImg from '../assets/images/spot_profile_skills_1797579615272.jpg';
import spotTeamMatchImg from '../assets/images/spot_team_match_1797579615648.jpg';
import spotTeamScheduleImg from '../assets/images/spot_team_schedule_1797579617198.jpg';
import type { EventTag } from '../types';

export const SPOT_IMAGES = {
  profileSkills: spotProfileSkillsImg,
  teamMatch: spotTeamMatchImg,
  beginnerMentor: spotBeginnerMentorImg,
  teamSchedule: spotTeamScheduleImg,
} as const;

export function TeamUpLogo({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="1.5"
        y="1.5"
        width="29"
        height="29"
        rx="6"
        className="fill-[#8E2C4A]/10 stroke-[#8E2C4A] dark:fill-[#E49CB8]/15 dark:stroke-[#E49CB8]"
        strokeWidth="1.5"
      />
      <circle
        cx="11.5"
        cy="12"
        r="3"
        className="stroke-[#8E2C4A] dark:stroke-[#E49CB8]"
        strokeWidth="1.75"
      />
      <circle
        cx="20.5"
        cy="12"
        r="3"
        className="stroke-[#2A1A1F] dark:stroke-[#F2E9EC]"
        strokeWidth="1.75"
      />
      <path
        d="M6.5 23C6.5 19.8 8.7 17.5 11.5 17.5C14.3 17.5 16.5 19.8 16.5 23"
        className="stroke-[#8E2C4A] dark:stroke-[#E49CB8]"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M15.5 23C15.5 19.8 17.7 17.5 20.5 17.5C23.3 17.5 25.5 19.8 25.5 23"
        className="stroke-[#2A1A1F] dark:stroke-[#F2E9EC]"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function PostNeedMark({ className = 'h-12 w-12' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="46"
        height="46"
        rx="6"
        className="fill-[#FAF8F4] stroke-[#8E2C4A]/30 dark:fill-[#2A2024] dark:stroke-[#E49CB8]/30"
        strokeWidth="1.5"
      />
      <rect
        x="12"
        y="10"
        width="24"
        height="28"
        rx="3"
        className="stroke-[#2A1A1F] dark:stroke-[#F2E9EC]"
        strokeWidth="1.75"
      />
      <path
        d="M18 18H30M18 24H27M18 30H23"
        className="stroke-[#8E2C4A] dark:stroke-[#E49CB8]"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M29 29L33 33M33 29L29 33"
        className="stroke-[#8E2C4A] dark:stroke-[#E49CB8]"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function EventLogo({
  tag,
  className = 'h-4 w-4',
}: {
  tag: EventTag;
  className?: string;
}) {
  if (tag === 'SIH') {
    return (
      <svg
        viewBox="0 0 20 20"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <path
          d="M10 2.5C6.96 2.5 4.5 4.96 4.5 8C4.5 10.02 5.59 11.79 7.22 12.74V14.5C7.22 15.05 7.67 15.5 8.22 15.5H11.78C12.33 15.5 12.78 15.05 12.78 14.5V12.74C14.41 11.79 15.5 10.02 15.5 8C15.5 4.96 13.04 2.5 10 2.5Z"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <path
          d="M8.2 17.5H11.8"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (tag === 'GSSoC') {
    return (
      <svg
        viewBox="0 0 20 20"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <circle cx="6" cy="5" r="2" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="6" cy="15" r="2" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="14" cy="7.5" r="2" stroke="currentColor" strokeWidth="1.6" />
        <path
          d="M6 7V13M6 12C6 9.5 14 11 14 9.5"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (tag === 'Course project') {
    return (
      <svg
        viewBox="0 0 20 20"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <path
          d="M3.5 4.5C3.5 3.95 3.95 3.5 4.5 3.5H8.5C9.33 3.5 10 4.17 10 5V16.5C10 15.67 9.33 15 8.5 15H4.5C3.95 15 3.5 14.55 3.5 14V4.5Z"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <path
          d="M16.5 4.5C16.5 3.95 16.05 3.5 15.5 3.5H11.5C10.67 3.5 10 4.17 10 5V16.5C10 15.67 10.67 15 11.5 15H15.5C16.05 15 16.5 14.55 16.5 14V4.5Z"
          stroke="currentColor"
          strokeWidth="1.6"
        />
      </svg>
    );
  }

  if (tag === 'Club build') {
    return (
      <svg
        viewBox="0 0 20 20"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <rect
          x="3"
          y="3.5"
          width="14"
          height="13"
          rx="2.5"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <path
          d="M6.5 8L9 10L6.5 12M10.5 12H13.5"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M10 3V17M5 6.5L15 13.5M15 6.5L5 13.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function StudentMonogram({
  name,
  className = 'h-10 w-10 text-sm',
}: {
  name: string;
  className?: string;
}) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
      : name.slice(0, 2).toUpperCase();

  return (
    <div
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-[6px] border border-[#8E2C4A]/25 bg-[#8E2C4A]/10 font-serif font-bold text-[#8E2C4A] dark:border-[#E49CB8]/30 dark:bg-[#E49CB8]/15 dark:text-[#E49CB8] ${className}`}
    >
      {initials || 'ST'}
    </div>
  );
}

export function SpotIllustration({
  src,
  alt,
  className = 'h-14 w-14',
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        aria-hidden="true"
        className={`flex shrink-0 items-center justify-center rounded-[6px] border border-[var(--glass-border)] bg-[#FAF8F4] dark:bg-[#2A2024] ${className}`}
      >
        <TeamUpLogo className="h-7 w-7" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={`shrink-0 rounded-[6px] border border-[var(--glass-border)] bg-[#FAF8F4] object-cover ${className}`}
    />
  );
}
