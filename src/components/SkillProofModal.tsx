import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FolderGit2,
  Play,
  Video,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { SkillProof } from '../types';
import {
  formatGitHubRepoLabel,
  parseDemoVideoSource,
  sanitizeExternalUrl,
} from '../utils/urlSafety';

interface SkillProofModalProps {
  studentName: string;
  isSample: boolean;
  proofs: SkillProof[];
  activeIndex: number;
  onSelectIndex: (index: number) => void;
  onClose: () => void;
}

export function SkillProofModal({
  studentName,
  isSample,
  proofs,
  activeIndex,
  onSelectIndex,
  onClose,
}: SkillProofModalProps) {
  const proof = proofs[activeIndex];
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [slideIndex, setSlideIndex] = useState(0);

  useEffect(() => {
    setSlideIndex(0);
  }, [activeIndex]);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft' && activeIndex > 0) {
        onSelectIndex(activeIndex - 1);
      } else if (e.key === 'ArrowRight' && activeIndex < proofs.length - 1) {
        onSelectIndex(activeIndex + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, proofs.length, onClose, onSelectIndex]);

  if (!proof) return null;

  const repoHref = sanitizeExternalUrl(proof.repoUrl);
  const repoLabel = formatGitHubRepoLabel(proof.repoUrl);
  const screenshotHref = sanitizeExternalUrl(proof.screenshotUrl);
  const parsedVideo = parseDemoVideoSource(proof.demoVideoUrl);
  const safeExternalVideo =
    parsedVideo.kind === 'none' ? sanitizeExternalUrl(proof.demoVideoUrl) : null;
  const walkthroughSteps = proof.demoSteps ?? [];
  const hasWalkthrough = walkthroughSteps.length > 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="skill-proof-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="glass-elevated max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[8px] p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--glass-border)] pb-4">
          <div className="flex items-center gap-2.5">
            {parsedVideo.kind !== 'none' || hasWalkthrough ? (
              <Video
                className="h-5 w-5 text-[#8E2C4A] dark:text-[#E49CB8] shrink-0"
                aria-hidden="true"
              />
            ) : (
              <FolderGit2
                className="h-5 w-5 text-[#8E2C4A] dark:text-[#E49CB8] shrink-0"
                aria-hidden="true"
              />
            )}
            <div>
              <h2
                id="skill-proof-modal-title"
                className="font-serif text-xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]"
              >
                {proof.title}
              </h2>
              <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                {studentName} · {proof.type} · Proof {activeIndex + 1} of{' '}
                {proofs.length}
              </p>
            </div>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close skill proof viewer"
            className="glass-input inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-[6px] text-[#2A1A1F] hover:border-[#8E2C4A] dark:text-[#F2E9EC]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          {parsedVideo.kind === 'youtube' || parsedVideo.kind === 'vimeo' ? (
            <div className="space-y-2">
              <p className="text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                Project demonstration video
              </p>
              <div className="aspect-video w-full overflow-hidden rounded-[6px] border border-[var(--glass-border)] bg-black">
                <iframe
                  src={parsedVideo.src}
                  title={`Demo video for ${proof.title}`}
                  allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                  className="h-full w-full border-0"
                />
              </div>
            </div>
          ) : parsedVideo.kind === 'direct' || parsedVideo.kind === 'data' ? (
            <div className="space-y-2">
              <p className="text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                Project demonstration video
              </p>
              <div className="overflow-hidden rounded-[6px] border border-[var(--glass-border)] bg-black">
                <video
                  src={parsedVideo.src}
                  controls
                  playsInline
                  preload="metadata"
                  className="max-h-[360px] w-full"
                >
                  Your browser does not support video playback.
                </video>
              </div>
            </div>
          ) : safeExternalVideo ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-[var(--glass-border)] bg-[#FAF8F4] px-4 py-3 text-sm dark:bg-[#251D21]">
              <div className="flex items-center gap-2 text-[#2A1A1F] dark:text-[#F2E9EC]">
                <Play
                  className="h-4 w-4 text-[#8E2C4A] dark:text-[#E49CB8] shrink-0"
                  aria-hidden="true"
                />
                <span className="font-medium">
                  External demo video link attached
                </span>
              </div>
              <a
                href={safeExternalVideo}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-semibold text-[#8E2C4A] hover:underline whitespace-nowrap shrink-0 dark:text-[#E49CB8]"
              >
                <span>Open demo video</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          ) : hasWalkthrough ? (
            <div className="space-y-3 rounded-[6px] border border-[#8E2C4A]/25 bg-[#FAF8F4] p-5 dark:border-[#E49CB8]/25 dark:bg-[#251D21]">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#8E2C4A] dark:text-[#E49CB8]">
                  <Play className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {isSample ? 'Sample demo walkthrough' : 'Demo walkthrough'}
                    {proof.demoDuration ? ` · ${proof.demoDuration}` : ''}
                  </span>
                </span>
                <span className="font-mono text-xs text-[#473138] tabular-nums dark:text-[#D4C3C9]">
                  Step {slideIndex + 1} of {walkthroughSteps.length}
                </span>
              </div>

              <div className="space-y-2 border-t border-[var(--glass-border)] pt-3">
                <p className="font-serif text-lg font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
                  {walkthroughSteps[slideIndex].label}
                </p>
                <p className="text-sm leading-relaxed text-[#473138] dark:text-[#D4C3C9]">
                  {walkthroughSteps[slideIndex].summary}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-[var(--glass-border)] pt-3">
                {walkthroughSteps.map((step, idx) => (
                  <button
                    key={step.label}
                    type="button"
                    aria-pressed={slideIndex === idx}
                    onClick={() => setSlideIndex(idx)}
                    className={`min-h-[34px] rounded-[6px] px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                      slideIndex === idx
                        ? 'bg-[#8E2C4A] text-white'
                        : 'glass-input text-[#473138] hover:border-[#8E2C4A] dark:text-[#D4C3C9]'
                    }`}
                  >
                    {idx + 1}. {step.timestamp}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {screenshotHref && (
            <div className="overflow-hidden rounded-[6px] border border-[var(--glass-border)] bg-white p-2 dark:bg-[#1E181B]">
              <img
                src={screenshotHref}
                alt={`Screenshot for ${proof.title}`}
                className="max-h-[300px] w-full rounded-[4px] object-contain"
              />
            </div>
          )}

          <div className="space-y-2">
            <p className="text-sm leading-relaxed text-[#2A1A1F] dark:text-[#F2E9EC]">
              {proof.detail}
            </p>
            {proof.techStack && proof.techStack.length > 0 && (
              <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                <span className="font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                  Stack:{' '}
                </span>
                {proof.techStack.join(' · ')}
              </p>
            )}
          </div>

          {repoHref && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-[var(--glass-border)] bg-[#FAF8F4] px-4 py-3 text-sm dark:bg-[#251D21]">
              <div className="flex min-w-0 items-center gap-2.5">
                <FolderGit2
                  className="h-4 w-4 text-[#8E2C4A] dark:text-[#E49CB8] shrink-0"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="truncate font-mono text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]">
                    {repoLabel || repoHref}
                  </p>
                  <p className="text-xs text-[#473138] dark:text-[#D4C3C9]">
                    {isSample
                      ? 'Sample demo repository URL (placeholder profile)'
                      : 'Linked source repository'}
                  </p>
                </div>
              </div>

              {isSample ? (
                <span className="text-xs font-medium text-[#473138] dark:text-[#D4C3C9]">
                  Sample reference
                </span>
              ) : (
                <a
                  href={repoHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-semibold text-[#8E2C4A] hover:underline whitespace-nowrap shrink-0 dark:text-[#E49CB8]"
                >
                  <span>Open on GitHub</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--glass-border)] pt-4">
          <div className="flex items-center gap-2">
            {proofs.length > 1 && (
              <>
                <button
                  type="button"
                  disabled={activeIndex === 0}
                  onClick={() => onSelectIndex(activeIndex - 1)}
                  className="glass-input inline-flex min-h-[38px] items-center gap-1 rounded-[6px] px-3 py-1.5 text-sm font-medium text-[#2A1A1F] disabled:opacity-45 dark:text-[#F2E9EC]"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  disabled={activeIndex >= proofs.length - 1}
                  onClick={() => onSelectIndex(activeIndex + 1)}
                  className="glass-input inline-flex min-h-[38px] items-center gap-1 rounded-[6px] px-3 py-1.5 text-sm font-medium text-[#2A1A1F] disabled:opacity-45 dark:text-[#F2E9EC]"
                >
                  <span>Next</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[38px] items-center rounded-[6px] bg-[#8E2C4A] px-4 py-1.5 text-sm font-semibold text-white hover:bg-[#702038]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
