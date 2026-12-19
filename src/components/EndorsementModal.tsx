import { ShieldCheck, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { StudentProfile } from '../types';

interface EndorsementModalProps {
  student: StudentProfile;
  sharedProjectName: string;
  verifierName: string;
  verifierRole: string;
  verifiedVia: string;
  onSubmit: (skill: string, note: string) => void;
  onClose: () => void;
}

export function EndorsementModal({
  student,
  sharedProjectName,
  verifierName,
  verifierRole,
  verifiedVia,
  onSubmit,
  onClose,
}: EndorsementModalProps) {
  const defaultSkill = student.skills[0]?.name ?? 'Teamwork';
  const [skill, setSkill] = useState(defaultSkill);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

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
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = note.trim();
    if (trimmed.length < 10) {
      setError('Write a brief specific note (at least 10 characters) about their work.');
      return;
    }
    setError(null);
    onSubmit(skill, trimmed);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="endorsement-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="glass-elevated w-full max-w-lg rounded-[8px] p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--glass-border)] pb-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck
              className="h-5 w-5 text-[#8E2C4A] dark:text-[#E49CB8] shrink-0"
              aria-hidden="true"
            />
            <div>
              <h2
                id="endorsement-modal-title"
                className="font-serif text-xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]"
              >
                Give verified endorsement
              </h2>
              <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                For {student.name} · {sharedProjectName}
              </p>
            </div>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close endorsement form"
            className="glass-input inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-[6px] text-[#2A1A1F] hover:border-[#8E2C4A] dark:text-[#F2E9EC]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="rounded-[6px] border border-[#8E2C4A]/25 bg-[#FAF8F4] px-4 py-3 text-sm dark:border-[#E49CB8]/25 dark:bg-[#251D21]">
            <p className="font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
              Verified as {verifierName} · {verifierRole}
            </p>
            <p className="mt-0.5 text-xs text-[#473138] dark:text-[#D4C3C9]">
              {verifiedVia}. Only verified endorsements count toward the 20%
              endorsement match score.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-[6px] border border-[#8E2C4A] px-3.5 py-2 text-sm font-medium text-[#8E2C4A] dark:text-[#F2C2D4]"
            >
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="endorse-skill"
              className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
            >
              Skill you worked with them on
            </label>
            <select
              id="endorse-skill"
              value={skill}
              onChange={(e) => setSkill(e.target.value)}
              className="glass-input w-full rounded-[6px] px-3.5 py-2.5 text-base text-[#2A1A1F] dark:text-[#F2E9EC]"
            >
              {student.skills.map((sk) => (
                <option key={sk.name} value={sk.name}>
                  {sk.name} ({sk.level})
                </option>
              ))}
              <option value="Teamwork">Teamwork &amp; reliability</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="endorse-note"
              className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
            >
              Short note on what they delivered
            </label>
            <textarea
              id="endorse-note"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Shipped the responsive queue screen ahead of demo day and fixed mobile overflow bugs."
              className="glass-input w-full rounded-[6px] px-3.5 py-2.5 text-sm text-[#2A1A1F] placeholder:text-[#6B5058] dark:text-[#F2E9EC] dark:placeholder:text-[#A9959C]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--glass-border)] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="glass-input min-h-[40px] rounded-[6px] px-4 py-2 text-sm font-semibold text-[#2A1A1F] hover:border-[#8E2C4A] dark:text-[#F2E9EC]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[6px] bg-[#8E2C4A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#702038]"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Post verified endorsement</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
