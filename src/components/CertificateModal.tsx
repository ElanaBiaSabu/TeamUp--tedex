import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileCheck2,
  X,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { StudentCertificate } from '../types';
import { TeamUpLogo } from './BrandVisuals';

interface CertificateModalProps {
  studentName: string;
  isSample: boolean;
  certificates: StudentCertificate[];
  activeIndex: number;
  onSelectIndex: (index: number) => void;
  onClose: () => void;
}

export function CertificateModal({
  studentName,
  isSample,
  certificates,
  activeIndex,
  onSelectIndex,
  onClose,
}: CertificateModalProps) {
  const certificate = certificates[activeIndex];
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
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft' && activeIndex > 0) {
        onSelectIndex(activeIndex - 1);
      } else if (
        e.key === 'ArrowRight' &&
        activeIndex < certificates.length - 1
      ) {
        onSelectIndex(activeIndex + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, certificates.length, onClose, onSelectIndex]);

  if (!certificate) return null;

  const hasImageUpload = Boolean(
    certificate.fileDataUrl && certificate.fileDataUrl.startsWith('data:image/')
  );
  const hasPdfUpload = Boolean(
    certificate.fileDataUrl &&
      certificate.fileDataUrl.startsWith('data:application/pdf')
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="certificate-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="glass-elevated w-full max-w-xl rounded-[8px] p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--glass-border)] pb-4">
          <div className="flex items-center gap-2.5">
            <FileCheck2
              className="h-5 w-5 text-[#8E2C4A] dark:text-[#E49CB8] shrink-0"
              aria-hidden="true"
            />
            <div>
              <h2
                id="certificate-modal-title"
                className="font-serif text-xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]"
              >
                Certificate preview
              </h2>
              <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                {studentName} · Certificate {activeIndex + 1} of{' '}
                {certificates.length}
              </p>
            </div>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close certificate preview"
            className="glass-input inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-[6px] text-[#2A1A1F] hover:border-[#8E2C4A] dark:text-[#F2E9EC]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          {hasImageUpload && certificate.fileDataUrl ? (
            <div className="overflow-hidden rounded-[6px] border border-[var(--glass-border)] bg-white p-2 dark:bg-[#1E181B]">
              <img
                src={certificate.fileDataUrl}
                alt={`${certificate.title} certificate for ${studentName}`}
                className="max-h-[320px] w-full rounded-[4px] object-contain"
              />
            </div>
          ) : hasPdfUpload && certificate.fileDataUrl ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-[var(--glass-border)] bg-[#FAF8F4] px-4 py-3 text-sm dark:bg-[#251D21]">
              <div className="flex items-center gap-2 text-[#2A1A1F] dark:text-[#F2E9EC]">
                <FileCheck2
                  className="h-4 w-4 text-[#8E2C4A] dark:text-[#E49CB8] shrink-0"
                  aria-hidden="true"
                />
                <span className="truncate font-medium">
                  PDF attached: {certificate.fileName || 'certificate.pdf'}
                </span>
              </div>
              <a
                href={certificate.fileDataUrl}
                download={certificate.fileName || 'certificate.pdf'}
                className="inline-flex items-center gap-1.5 font-semibold text-[#8E2C4A] hover:underline whitespace-nowrap shrink-0 dark:text-[#E49CB8]"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Download PDF</span>
              </a>
            </div>
          ) : null}

          <div className="rounded-[6px] border border-[#8E2C4A]/30 bg-[#FAF8F4] p-6 dark:border-[#E49CB8]/30 dark:bg-[#251D21]">
            <div className="flex items-center justify-between gap-3 border-b border-[var(--glass-border)] pb-3">
              <div className="flex items-center gap-2">
                <TeamUpLogo className="h-6 w-6 shrink-0" />
                <span className="text-sm font-semibold text-[#8E2C4A] dark:text-[#E49CB8]">
                  {certificate.issuer}
                </span>
              </div>
              <span className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                {isSample ? 'Sample credential' : 'Saved credential'} ·{' '}
                {certificate.year}
              </span>
            </div>

            <div className="mt-4 space-y-2">
              <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                Awarded to{' '}
                <span className="font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                  {studentName}
                </span>
              </p>
              <h3 className="font-serif text-2xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
                {certificate.title}
              </h3>
            </div>

            <div className="mt-5 space-y-1.5 border-t border-[var(--glass-border)] pt-3 text-sm text-[#473138] dark:text-[#D4C3C9]">
              <p>
                <span className="font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                  Credential ID:{' '}
                </span>
                <span className="font-mono">
                  {certificate.credentialId || 'Added locally without ID'}
                </span>
              </p>
              {certificate.skillsCovered &&
                certificate.skillsCovered.length > 0 && (
                  <p>
                    <span className="font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                      Related skills:{' '}
                    </span>
                    {certificate.skillsCovered.join(', ')}
                  </p>
                )}
            </div>
          </div>

          {certificate.fileDataUrl && certificate.fileName && (
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="truncate text-[#473138] dark:text-[#D4C3C9]">
                Attached file: {certificate.fileName}
              </span>
              <a
                href={certificate.fileDataUrl}
                download={certificate.fileName}
                className="inline-flex items-center gap-1.5 font-semibold text-[#8E2C4A] hover:underline whitespace-nowrap shrink-0 dark:text-[#E49CB8]"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Download file</span>
              </a>
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--glass-border)] pt-4">
          <div className="flex items-center gap-2">
            {certificates.length > 1 && (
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
                  disabled={activeIndex >= certificates.length - 1}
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
