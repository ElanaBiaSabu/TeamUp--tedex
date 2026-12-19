import {
  Check,
  ChevronDown,
  Eye,
  FolderGit2,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import { useState } from 'react';
import { SPOT_IMAGES, SpotIllustration } from '../components/BrandVisuals';
import { CertificateModal } from '../components/CertificateModal';
import { FreeSlotGrid } from '../components/FreeSlotGrid';
import { SkillProofModal } from '../components/SkillProofModal';
import { StudentAccountCard } from '../components/StudentAccountCard';
import {
  BRANCH_OPTIONS,
  SKILL_CATALOG,
  SKILL_LEVELS,
  YEAR_OPTIONS,
} from '../data/sampleData';
import type {
  PageId,
  SkillLevel,
  SkillProof,
  SlotKey,
  StudentProfile,
} from '../types';
import {
  isCampusEmail,
  parseDemoVideoSource,
  sanitizeExternalUrl,
} from '../utils/urlSafety';

interface ProfilePageProps {
  profile: StudentProfile;
  onUpdateProfile: (next: StudentProfile) => void;
  onResetDemoData: () => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onNavigate: (page: PageId) => void;
}

export function ProfilePage({
  profile,
  onUpdateProfile,
  onResetDemoData,
  onOpenAuth,
  onNavigate,
}: ProfilePageProps) {
  const [newSkillName, setNewSkillName] = useState(SKILL_CATALOG[0]);
  const [customSkillInput, setCustomSkillInput] = useState('');
  const [newSkillLevel, setNewSkillLevel] = useState<SkillLevel>('Intermediate');
  const [learnSkillInput, setLearnSkillInput] = useState('');
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [showLearnSkills, setShowLearnSkills] = useState(false);
  const [showCredentials, setShowCredentials] = useState(false);
  const [showBeginnerPrefs, setShowBeginnerPrefs] = useState(false);
  const [certTitle, setCertTitle] = useState('');
  const [certIssuer, setCertIssuer] = useState('');
  const [certYear, setCertYear] = useState('2026');
  const [certCredentialId, setCertCredentialId] = useState('');
  const [certFileName, setCertFileName] = useState('');
  const [certFileDataUrl, setCertFileDataUrl] = useState('');
  const [viewingCertIndex, setViewingCertIndex] = useState<number | null>(null);
  const [proofType, setProofType] = useState<SkillProof['type']>('Project');
  const [proofTitle, setProofTitle] = useState('');
  const [proofDetail, setProofDetail] = useState('');
  const [proofRepoUrl, setProofRepoUrl] = useState('');
  const [proofVideoUrl, setProofVideoUrl] = useState('');
  const [proofVideoFileName, setProofVideoFileName] = useState('');
  const [viewingProofIndex, setViewingProofIndex] = useState<number | null>(null);
  const [verifyEmailInput, setVerifyEmailInput] = useState(
    profile.verifiedEmail ?? ''
  );

  const triggerSavedBanner = (message: string) => {
    setSaveNotice(message);
    window.setTimeout(() => {
      setSaveNotice((prev) => (prev === message ? null : prev));
    }, 2600);
  };

  const handleFieldChange = <K extends keyof StudentProfile>(
    key: K,
    value: StudentProfile[K]
  ) => {
    onUpdateProfile({
      ...profile,
      [key]: value,
    });
  };

  const handleAddSkill = () => {
    const chosen = customSkillInput.trim() || newSkillName.trim();
    if (!chosen) return;
    const exists = profile.skills.some(
      (s) => s.name.toLowerCase() === chosen.toLowerCase()
    );
    if (exists) {
      setValidationError(`"${chosen}" is already listed in your skills.`);
      return;
    }
    setValidationError(null);
    onUpdateProfile({
      ...profile,
      skills: [...profile.skills, { name: chosen, level: newSkillLevel }],
    });
    setCustomSkillInput('');
    triggerSavedBanner(`Added skill: ${chosen}`);
  };

  const handleSkillLevelChange = (skillName: string, level: SkillLevel) => {
    onUpdateProfile({
      ...profile,
      skills: profile.skills.map((s) =>
        s.name === skillName ? { ...s, level } : s
      ),
    });
  };

  const handleRemoveSkill = (skillName: string) => {
    onUpdateProfile({
      ...profile,
      skills: profile.skills.filter((s) => s.name !== skillName),
    });
  };

  const handleToggleLearnSkill = (skill: string) => {
    const exists = profile.wantsToLearn.some(
      (w) => w.toLowerCase() === skill.toLowerCase()
    );
    if (exists) {
      onUpdateProfile({
        ...profile,
        wantsToLearn: profile.wantsToLearn.filter(
          (w) => w.toLowerCase() !== skill.toLowerCase()
        ),
      });
    } else {
      onUpdateProfile({
        ...profile,
        wantsToLearn: [...profile.wantsToLearn, skill],
      });
    }
  };

  const handleAddCustomLearnSkill = () => {
    const trimmed = learnSkillInput.trim();
    if (!trimmed) return;
    if (
      !profile.wantsToLearn.some(
        (w) => w.toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      onUpdateProfile({
        ...profile,
        wantsToLearn: [...profile.wantsToLearn, trimmed],
      });
    }
    setLearnSkillInput('');
  };

  const handleSlotsChange = (nextSlots: SlotKey[]) => {
    onUpdateProfile({
      ...profile,
      freeSlots: nextSlots,
    });
  };

  const handleCertFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) {
      setValidationError(
        'Please choose a certificate file under 1.5 MB so it saves in browser storage.'
      );
      e.target.value = '';
      return;
    }
    setValidationError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCertFileName(file.name);
        setCertFileDataUrl(reader.result);
      }
    };
    reader.onerror = () => {
      setValidationError('Could not read that file. Please try another image or PDF.');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAddCertificate = () => {
    const title = certTitle.trim();
    const issuer = certIssuer.trim();
    const year = certYear.trim() || '2026';
    const credentialId = certCredentialId.trim() || undefined;
    if (!title || !issuer) {
      setValidationError('Enter both a certificate title and issuer.');
      return;
    }
    setValidationError(null);
    const current = profile.certificates ?? [];
    onUpdateProfile({
      ...profile,
      certificates: [
        ...current,
        {
          title,
          issuer,
          year,
          credentialId,
          fileName: certFileName || undefined,
          fileDataUrl: certFileDataUrl || undefined,
        },
      ],
    });
    setCertTitle('');
    setCertIssuer('');
    setCertCredentialId('');
    setCertFileName('');
    setCertFileDataUrl('');
    triggerSavedBanner(`Added certificate: ${title}`);
  };

  const handleRemoveCertificate = (index: number) => {
    const current = profile.certificates ?? [];
    onUpdateProfile({
      ...profile,
      certificates: current.filter((_, idx) => idx !== index),
    });
  };

  const handleProofVideoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('video/')) {
      setValidationError('Please choose an MP4, WebM, or OGG video clip.');
      e.target.value = '';
      return;
    }
    if (file.size > 1_500_000) {
      setValidationError(
        'Please choose a video clip under 1.5 MB for local storage, or paste a YouTube/Vimeo demo link instead.'
      );
      e.target.value = '';
      return;
    }
    setValidationError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setProofVideoUrl(reader.result);
        setProofVideoFileName(file.name);
      }
    };
    reader.onerror = () => {
      setValidationError('Could not read that video file.');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAddSkillProof = () => {
    const title = proofTitle.trim();
    const detail = proofDetail.trim();
    if (!title || !detail) {
      setValidationError('Enter both a proof title and short description.');
      return;
    }
    const rawRepo = proofRepoUrl.trim();
    const safeRepo = rawRepo ? sanitizeExternalUrl(rawRepo) : null;
    if (rawRepo && !safeRepo) {
      setValidationError(
        'Enter a valid repository URL starting with https://github.com/...'
      );
      return;
    }
    const rawVideo = proofVideoUrl.trim();
    if (rawVideo) {
      const parsed = parseDemoVideoSource(rawVideo);
      const safeExt = sanitizeExternalUrl(rawVideo);
      if (parsed.kind === 'none' && !safeExt) {
        setValidationError(
          'Enter a valid YouTube, Vimeo, or MP4/WebM demo video URL.'
        );
        return;
      }
    }
    setValidationError(null);
    const current = profile.skillProofs ?? [];
    onUpdateProfile({
      ...profile,
      skillProofs: [
        ...current,
        {
          type: proofType,
          title,
          detail,
          repoUrl: safeRepo ?? undefined,
          demoVideoUrl: rawVideo || undefined,
        },
      ],
    });
    setProofTitle('');
    setProofDetail('');
    setProofRepoUrl('');
    setProofVideoUrl('');
    setProofVideoFileName('');
    triggerSavedBanner(`Added skill proof: ${title}`);
  };

  const handleVerifyCampusEmail = () => {
    const email = verifyEmailInput.trim();
    if (!isCampusEmail(email)) {
      setValidationError(
        'Enter a valid college email ending in .edu, .ac.in, .edu.in, or .ac.uk to unlock verified endorsements.'
      );
      return;
    }
    setValidationError(null);
    onUpdateProfile({
      ...profile,
      isVerifiedCampus: true,
      verifiedEmail: email,
      verifierBadge: 'Student (Campus email verified)',
    });
    triggerSavedBanner(`Campus verification active for ${email} (demo check).`);
  };

  const handleRemoveSkillProof = (index: number) => {
    const current = profile.skillProofs ?? [];
    onUpdateProfile({
      ...profile,
      skillProofs: current.filter((_, idx) => idx !== index),
    });
  };

  const handleSubmitProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile.name.trim()) {
      setValidationError('Please enter your name before saving.');
      return;
    }
    setValidationError(null);
    onUpdateProfile({
      ...profile,
      name: profile.name.trim(),
      contact: profile.contact.trim(),
      bio: profile.bio.trim(),
    });
    triggerSavedBanner('Profile saved to browser storage.');
  };

  const availableCatalogToLearn = Array.from(
    new Set([...SKILL_CATALOG, ...profile.wantsToLearn])
  );

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="glass-elevated flex flex-col justify-between gap-4 rounded-[8px] p-6 sm:flex-row sm:items-end">
        <div className="flex items-start gap-4">
          <SpotIllustration
            src={SPOT_IMAGES.profileSkills}
            alt="Student profile card and schedule illustration"
            className="hidden h-14 w-14 sm:block"
          />
          <div className="space-y-1.5">
            <h1 className="font-serif text-3xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
              Your student profile
            </h1>
            <p className="text-base text-[#473138] dark:text-[#D4C3C9]">
              Your skills and weekly free slots power match scoring and team
              heatmaps, saved locally in your browser.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="glass-input inline-flex min-h-[40px] items-center gap-2 rounded-[6px] px-3.5 py-2 text-sm font-medium text-[#2A1A1F] hover:border-[#8E2C4A] whitespace-nowrap shrink-0 dark:text-[#F2E9EC]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset demo data</span>
            </button>
          ) : (
            <div className="glass-input flex items-center gap-2 rounded-[6px] px-3 py-1.5">
              <span className="text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]">
                Restore sample state?
              </span>
              <button
                type="button"
                onClick={() => {
                  onResetDemoData();
                  setConfirmReset(false);
                  triggerSavedBanner('Demo data restored.');
                }}
                className="rounded-[6px] bg-[#8E2C4A] px-2.5 py-1 text-sm font-semibold text-white hover:bg-[#702038]"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="glass-input rounded-[6px] px-2.5 py-1 text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      <StudentAccountCard onOpenAuth={onOpenAuth} />

      {validationError && (
        <div
          role="alert"
          className="glass-elevated rounded-[8px] border-[#8E2C4A] px-4 py-3 text-sm font-medium text-[#8E2C4A] dark:text-[#F2C2D4]"
        >
          {validationError}
        </div>
      )}

      {saveNotice && (
        <div
          role="status"
          aria-live="polite"
          className="glass-elevated flex items-center gap-2 rounded-[8px] px-4 py-3 text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
        >
          <Check
            className="h-4 w-4 text-[#8E2C4A] dark:text-[#E49CB8]"
            aria-hidden="true"
          />
          <span>{saveNotice}</span>
        </div>
      )}

      <form onSubmit={handleSubmitProfile} className="space-y-6">
        <section className="glass rounded-[8px] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--glass-border)] pb-4">
            <div>
              <h2 className="font-serif text-xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
                Basics
              </h2>
              <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                Contact details remain hidden until a request is accepted.
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-pressed={profile.openToTeams}
              aria-checked={profile.openToTeams}
              onClick={() =>
                handleFieldChange('openToTeams', !profile.openToTeams)
              }
              className={`inline-flex min-h-[40px] items-center rounded-[6px] px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0 ${
                profile.openToTeams
                  ? 'bg-[#8E2C4A] text-white hover:bg-[#702038]'
                  : 'glass-input text-[#473138] dark:text-[#D4C3C9]'
              }`}
            >
              <span>
                Open to teams: {profile.openToTeams ? 'Yes' : 'Paused'}
              </span>
            </button>
          </div>

          <div className="space-y-5">
            <div className="space-y-1.5">
              <label
                htmlFor="profile-name"
                className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
              >
                Full name
              </label>
              <input
                id="profile-name"
                type="text"
                required
                value={profile.name}
                onChange={(e) => handleFieldChange('name', e.target.value)}
                placeholder="Enter your full name"
                className="glass-input w-full rounded-[6px] px-3.5 py-2.5 text-base text-[#2A1A1F] placeholder:text-[#6B5058] dark:text-[#F2E9EC] dark:placeholder:text-[#A9959C]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="profile-year"
                className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
              >
                Year
              </label>
              <select
                id="profile-year"
                value={profile.year}
                onChange={(e) => handleFieldChange('year', e.target.value)}
                className="glass-input w-full rounded-[6px] px-3.5 py-2.5 text-base text-[#2A1A1F] dark:text-[#F2E9EC]"
              >
                {YEAR_OPTIONS.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="profile-branch"
                className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
              >
                Branch
              </label>
              <select
                id="profile-branch"
                value={profile.branch}
                onChange={(e) => handleFieldChange('branch', e.target.value)}
                className="glass-input w-full rounded-[6px] px-3.5 py-2.5 text-base text-[#2A1A1F] dark:text-[#F2E9EC]"
              >
                {BRANCH_OPTIONS.map((br) => (
                  <option key={br} value={br}>
                    {br}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="profile-contact"
                className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
              >
                Contact detail (hidden until request accepted)
              </label>
              <input
                id="profile-contact"
                type="text"
                value={profile.contact}
                onChange={(e) => handleFieldChange('contact', e.target.value)}
                placeholder="Campus email, phone, or Discord handle"
                className="glass-input w-full rounded-[6px] px-3.5 py-2.5 text-base text-[#2A1A1F] placeholder:text-[#6B5058] dark:text-[#F2E9EC] dark:placeholder:text-[#A9959C]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="profile-bio"
                className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
              >
                Short note on what you build
              </label>
              <input
                id="profile-bio"
                type="text"
                value={profile.bio}
                onChange={(e) => handleFieldChange('bio', e.target.value)}
                placeholder="One sentence about projects or roles you enjoy"
                className="glass-input w-full rounded-[6px] px-3.5 py-2.5 text-base text-[#2A1A1F] placeholder:text-[#6B5058] dark:text-[#F2E9EC] dark:placeholder:text-[#A9959C]"
              />
            </div>

            <div className="space-y-2.5 border-t border-[var(--glass-border)] pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                  <ShieldCheck
                    className="h-4 w-4 text-[#8E2C4A] dark:text-[#E49CB8] shrink-0"
                    aria-hidden="true"
                  />
                  <span>Campus verification for endorsements</span>
                </div>
                <span className="text-sm font-medium text-[#8E2C4A] dark:text-[#E49CB8]">
                  {profile.isVerifiedCampus ? 'Verified' : 'Unverified'}
                </span>
              </div>
              <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                {profile.isVerifiedCampus && profile.verifiedEmail
                  ? `Verified via ${profile.verifiedEmail} (demo check). You can give verified endorsements to accepted teammates.`
                  : 'Verify with a college email (.edu / .ac.in) to endorse accepted teammates (demo check only).'}
              </p>
              <div className="flex flex-wrap gap-2">
                <label htmlFor="profile-verify-email" className="sr-only">
                  College email for campus verification
                </label>
                <input
                  id="profile-verify-email"
                  type="email"
                  value={verifyEmailInput}
                  onChange={(e) => setVerifyEmailInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleVerifyCampusEmail();
                    }
                  }}
                  placeholder="your.name@campus.edu"
                  className="glass-input flex-1 min-w-[200px] rounded-[6px] px-3.5 py-2 text-sm text-[#2A1A1F] placeholder:text-[#6B5058] dark:text-[#F2E9EC] dark:placeholder:text-[#A9959C]"
                />
                <button
                  type="button"
                  onClick={handleVerifyCampusEmail}
                  className="glass-input inline-flex min-h-[38px] items-center gap-1.5 rounded-[6px] px-3.5 py-2 text-sm font-semibold text-[#8E2C4A] hover:border-[#8E2C4A] whitespace-nowrap dark:text-[#E49CB8]"
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {profile.isVerifiedCampus ? 'Update email' : 'Verify email'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="glass rounded-[8px] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--glass-border)] pb-4">
            <div className="space-y-1">
              <h2 className="font-serif text-xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
                Skills
              </h2>
              <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                Used for match ranking and team skill gap checks.
              </p>
            </div>
            {(profile.certificates?.length ?? 0) > 0 && (
              <button
                type="button"
                onClick={() => setViewingCertIndex(0)}
                className="glass-input inline-flex min-h-[36px] items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-sm font-semibold text-[#8E2C4A] hover:border-[#8E2C4A] whitespace-nowrap dark:text-[#E49CB8]"
              >
                <Eye className="h-4 w-4" aria-hidden="true" />
                <span>
                  View certificates ({profile.certificates?.length ?? 0})
                </span>
              </button>
            )}
          </div>

          {profile.skills.length === 0 ? (
            <p className="rounded-[6px] border border-dashed border-[var(--glass-border)] px-4 py-4 text-sm text-[#473138] dark:text-[#D4C3C9]">
              No skills added yet. Add at least one skill below.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--glass-border)] rounded-[6px] border border-[var(--glass-border)]">
              {profile.skills.map((skill) => (
                <li
                  key={skill.name}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                >
                  <span className="text-base font-medium text-[#2A1A1F] dark:text-[#F2E9EC]">
                    {skill.name}
                  </span>
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor={`level-${skill.name}`}
                      className="sr-only"
                    >
                      Proficiency level for {skill.name}
                    </label>
                    <select
                      id={`level-${skill.name}`}
                      value={skill.level}
                      onChange={(e) =>
                        handleSkillLevelChange(
                          skill.name,
                          e.target.value as SkillLevel
                        )
                      }
                      className="glass-input rounded-[6px] px-3 py-1.5 text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
                    >
                      {SKILL_LEVELS.map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {lvl}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill.name)}
                      aria-label={`Remove ${skill.name}`}
                      className="glass-input inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-[6px] text-[#473138] hover:text-[#8E2C4A] dark:text-[#D4C3C9] dark:hover:text-[#E49CB8]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="space-y-4 border-t border-[var(--glass-border)] pt-4">
            <div className="space-y-1.5">
              <label
                htmlFor="add-skill-select"
                className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
              >
                Pick from common skills
              </label>
              <select
                id="add-skill-select"
                value={newSkillName}
                onChange={(e) => setNewSkillName(e.target.value)}
                className="glass-input w-full rounded-[6px] px-3.5 py-2.5 text-base text-[#2A1A1F] dark:text-[#F2E9EC]"
              >
                {SKILL_CATALOG.map((sk) => (
                  <option key={sk} value={sk}>
                    {sk}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="add-skill-custom"
                className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
              >
                Or type a custom skill
              </label>
              <input
                id="add-skill-custom"
                type="text"
                value={customSkillInput}
                onChange={(e) => setCustomSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSkill();
                  }
                }}
                placeholder="e.g. Docker, Rust"
                className="glass-input w-full rounded-[6px] px-3.5 py-2.5 text-base text-[#2A1A1F] placeholder:text-[#6B5058] dark:text-[#F2E9EC] dark:placeholder:text-[#A9959C]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="add-skill-level"
                className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
              >
                Level
              </label>
              <select
                id="add-skill-level"
                value={newSkillLevel}
                onChange={(e) => setNewSkillLevel(e.target.value as SkillLevel)}
                className="glass-input w-full rounded-[6px] px-3.5 py-2.5 text-base text-[#2A1A1F] dark:text-[#F2E9EC]"
              >
                {SKILL_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleAddSkill}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[6px] bg-[#8E2C4A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#702038] whitespace-nowrap"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add skill</span>
            </button>
          </div>

          <div className="border-t border-[var(--glass-border)] pt-4">
            <button
              type="button"
              aria-expanded={showLearnSkills}
              onClick={() => setShowLearnSkills((prev) => !prev)}
              className="flex w-full items-center justify-between gap-3 text-left text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]"
            >
              <span>
                Skills you want to learn ({profile.wantsToLearn.length} selected)
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[#8E2C4A] transition-transform dark:text-[#E49CB8] ${
                  showLearnSkills ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {showLearnSkills && (
              <div className="mt-4 space-y-4">
                <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                  Beginner-friendly projects grant partial skill credit for
                  these topics.
                </p>

                <div className="flex flex-wrap gap-2">
                  {availableCatalogToLearn.map((skill) => {
                    const selected = profile.wantsToLearn.some(
                      (w) => w.toLowerCase() === skill.toLowerCase()
                    );
                    return (
                      <button
                        key={skill}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => handleToggleLearnSkill(skill)}
                        className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
                          selected
                            ? 'bg-[#8E2C4A] text-white'
                            : 'glass-input text-[#2A1A1F] dark:text-[#F2E9EC]'
                        }`}
                      >
                        {selected && (
                          <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span>{skill}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex gap-2">
                  <label htmlFor="custom-learn-skill" className="sr-only">
                    Add another skill you want to learn
                  </label>
                  <input
                    id="custom-learn-skill"
                    type="text"
                    value={learnSkillInput}
                    onChange={(e) => setLearnSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomLearnSkill();
                      }
                    }}
                    placeholder="Add custom learning topic"
                    className="glass-input flex-1 rounded-[6px] px-3.5 py-2 text-sm text-[#2A1A1F] placeholder:text-[#6B5058] dark:text-[#F2E9EC] dark:placeholder:text-[#A9959C]"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomLearnSkill}
                    className="glass-input rounded-[6px] px-4 py-2 text-sm font-semibold text-[#2A1A1F] hover:border-[#8E2C4A] whitespace-nowrap dark:text-[#F2E9EC]"
                  >
                    Add topic
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-[var(--glass-border)] pt-4">
            <button
              type="button"
              aria-expanded={showCredentials}
              onClick={() => setShowCredentials((prev) => !prev)}
              className="flex w-full items-center justify-between gap-3 text-left text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]"
            >
              <span>
                Certificates and proof of skills (
                {(profile.certificates?.length ?? 0) +
                  (profile.skillProofs?.length ?? 0)}{' '}
                added)
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[#8E2C4A] transition-transform dark:text-[#E49CB8] ${
                  showCredentials ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {showCredentials && (
              <div className="mt-4 space-y-6">
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                    Certificates
                  </p>
                  {(profile.certificates?.length ?? 0) === 0 ? (
                    <p className="rounded-[6px] border border-dashed border-[var(--glass-border)] px-4 py-3 text-sm text-[#473138] dark:text-[#D4C3C9]">
                      No certificates listed yet.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[var(--glass-border)] rounded-[6px] border border-[var(--glass-border)]">
                      {(profile.certificates ?? []).map((cert, idx) => (
                        <li
                          key={`${cert.title}-${idx}`}
                          className="flex items-center justify-between gap-3 px-4 py-3"
                        >
                          <div className="min-w-0">
                            <p className="text-base font-medium text-[#2A1A1F] dark:text-[#F2E9EC]">
                              {cert.title}
                            </p>
                            <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                              {cert.issuer} · {cert.year}
                              {cert.fileName ? ` · ${cert.fileName}` : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => setViewingCertIndex(idx)}
                              aria-label={`View certificate ${cert.title}`}
                              className="glass-input inline-flex min-h-[36px] items-center gap-1 rounded-[6px] px-2.5 py-1 text-sm font-medium text-[#8E2C4A] hover:border-[#8E2C4A] dark:text-[#E49CB8]"
                            >
                              <Eye className="h-4 w-4" aria-hidden="true" />
                              <span>View</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveCertificate(idx)}
                              aria-label={`Remove certificate ${cert.title}`}
                              className="glass-input inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-[6px] text-[#473138] hover:text-[#8E2C4A] dark:text-[#D4C3C9] dark:hover:text-[#E49CB8]"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="space-y-3 border-t border-[var(--glass-border)] pt-3">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="cert-title"
                        className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
                      >
                        Certificate title
                      </label>
                      <input
                        id="cert-title"
                        type="text"
                        value={certTitle}
                        onChange={(e) => setCertTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCertificate();
                          }
                        }}
                        placeholder="e.g. Responsive Web Design"
                        className="glass-input w-full rounded-[6px] px-3.5 py-2.5 text-base text-[#2A1A1F] placeholder:text-[#6B5058] dark:text-[#F2E9EC] dark:placeholder:text-[#A9959C]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="cert-issuer"
                        className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
                      >
                        Issuer
                      </label>
                      <input
                        id="cert-issuer"
                        type="text"
                        value={certIssuer}
                        onChange={(e) => setCertIssuer(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCertificate();
                          }
                        }}
                        placeholder="e.g. freeCodeCamp, NPTEL, Google"
                        className="glass-input w-full rounded-[6px] px-3.5 py-2.5 text-base text-[#2A1A1F] placeholder:text-[#6B5058] dark:text-[#F2E9EC] dark:placeholder:text-[#A9959C]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="cert-year"
                        className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
                      >
                        Year
                      </label>
                      <input
                        id="cert-year"
                        type="text"
                        value={certYear}
                        onChange={(e) => setCertYear(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCertificate();
                          }
                        }}
                        placeholder="2026"
                        className="glass-input w-full rounded-[6px] px-3.5 py-2.5 text-base text-[#2A1A1F] placeholder:text-[#6B5058] dark:text-[#F2E9EC] dark:placeholder:text-[#A9959C]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="cert-credential-id"
                        className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
                      >
                        Credential ID (optional)
                      </label>
                      <input
                        id="cert-credential-id"
                        type="text"
                        value={certCredentialId}
                        onChange={(e) => setCertCredentialId(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCertificate();
                          }
                        }}
                        placeholder="e.g. FCC-2026-1042"
                        className="glass-input w-full rounded-[6px] px-3.5 py-2.5 text-base text-[#2A1A1F] placeholder:text-[#6B5058] dark:text-[#F2E9EC] dark:placeholder:text-[#A9959C]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="cert-file"
                        className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
                      >
                        Attach certificate image or PDF (optional, max 1.5 MB)
                      </label>
                      <div className="flex flex-wrap items-center gap-3">
                        <label
                          htmlFor="cert-file"
                          className="glass-input inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-[6px] px-3.5 py-2 text-sm font-medium text-[#2A1A1F] hover:border-[#8E2C4A] dark:text-[#F2E9EC]"
                        >
                          <Upload className="h-4 w-4" aria-hidden="true" />
                          <span>
                            {certFileName ? 'Replace file' : 'Choose file'}
                          </span>
                        </label>
                        <input
                          id="cert-file"
                          type="file"
                          accept="image/*,.pdf"
                          onChange={handleCertFileChange}
                          className="sr-only"
                        />
                        {certFileName && (
                          <span className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                            {certFileName}
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddCertificate}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[6px] bg-[#8E2C4A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#702038] whitespace-nowrap"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>Add certificate</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-3 border-t border-[var(--glass-border)] pt-4">
                  <p className="text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                    Proof of skills
                  </p>
                  {(profile.skillProofs?.length ?? 0) === 0 ? (
                    <p className="rounded-[6px] border border-dashed border-[var(--glass-border)] px-4 py-3 text-sm text-[#473138] dark:text-[#D4C3C9]">
                      No skill proofs added yet.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[var(--glass-border)] rounded-[6px] border border-[var(--glass-border)]">
                      {(profile.skillProofs ?? []).map((proof, idx) => {
                        const hasDemo = Boolean(
                          proof.demoVideoUrl || (proof.demoSteps?.length ?? 0) > 0
                        );
                        const hasRepo = Boolean(proof.repoUrl);
                        return (
                          <li
                            key={`${proof.title}-${idx}`}
                            className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="text-base font-medium text-[#2A1A1F] dark:text-[#F2E9EC]">
                                {proof.type} · {proof.title}
                              </p>
                              <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                                {proof.detail}
                              </p>
                              {(hasRepo || hasDemo) && (
                                <p className="mt-1 text-xs font-medium text-[#8E2C4A] dark:text-[#E49CB8]">
                                  {[
                                    hasDemo ? 'Demo video attached' : null,
                                    hasRepo ? 'GitHub repo linked' : null,
                                  ]
                                    .filter(Boolean)
                                    .join(' · ')}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => setViewingProofIndex(idx)}
                                className="glass-input inline-flex min-h-[36px] items-center gap-1 rounded-[6px] px-2.5 py-1 text-sm font-medium text-[#8E2C4A] hover:border-[#8E2C4A] whitespace-nowrap dark:text-[#E49CB8]"
                              >
                                {hasDemo ? (
                                  <Video className="h-4 w-4" aria-hidden="true" />
                                ) : (
                                  <FolderGit2 className="h-4 w-4" aria-hidden="true" />
                                )}
                                <span>{hasDemo ? 'Watch' : 'View'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveSkillProof(idx)}
                                aria-label={`Remove skill proof ${proof.title}`}
                                className="glass-input inline-flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-[6px] text-[#473138] hover:text-[#8E2C4A] dark:text-[#D4C3C9] dark:hover:text-[#E49CB8]"
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  <div className="space-y-3 border-t border-[var(--glass-border)] pt-3">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="proof-type"
                        className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
                      >
                        Proof type
                      </label>
                      <select
                        id="proof-type"
                        value={proofType}
                        onChange={(e) =>
                          setProofType(e.target.value as SkillProof['type'])
                        }
                        className="glass-input w-full rounded-[6px] px-3.5 py-2.5 text-base text-[#2A1A1F] dark:text-[#F2E9EC]"
                      >
                        <option value="Project">Project</option>
                        <option value="Repo">Repo</option>
                        <option value="Workshop">Workshop</option>
                        <option value="Competition">Competition</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="proof-title"
                        className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
                      >
                        Title
                      </label>
                      <input
                        id="proof-title"
                        type="text"
                        value={proofTitle}
                        onChange={(e) => setProofTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddSkillProof();
                          }
                        }}
                        placeholder="e.g. Hostel Mess Feedback Tracker"
                        className="glass-input w-full rounded-[6px] px-3.5 py-2.5 text-base text-[#2A1A1F] placeholder:text-[#6B5058] dark:text-[#F2E9EC] dark:placeholder:text-[#A9959C]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="proof-detail"
                        className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
                      >
                        Short description or repository summary
                      </label>
                      <input
                        id="proof-detail"
                        type="text"
                        value={proofDetail}
                        onChange={(e) => setProofDetail(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddSkillProof();
                          }
                        }}
                        placeholder="e.g. Built React form and chart view used by 90 students"
                        className="glass-input w-full rounded-[6px] px-3.5 py-2.5 text-base text-[#2A1A1F] placeholder:text-[#6B5058] dark:text-[#F2E9EC] dark:placeholder:text-[#A9959C]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="proof-repo-url"
                        className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
                      >
                        GitHub repository URL (optional)
                      </label>
                      <input
                        id="proof-repo-url"
                        type="url"
                        value={proofRepoUrl}
                        onChange={(e) => setProofRepoUrl(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddSkillProof();
                          }
                        }}
                        placeholder="https://github.com/username/repo-name"
                        className="glass-input w-full rounded-[6px] px-3.5 py-2.5 text-base text-[#2A1A1F] placeholder:text-[#6B5058] dark:text-[#F2E9EC] dark:placeholder:text-[#A9959C]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="proof-video-url"
                        className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
                      >
                        Project demo video link (optional: YouTube, Vimeo, or MP4)
                      </label>
                      <input
                        id="proof-video-url"
                        type="text"
                        value={
                          proofVideoUrl.startsWith('data:video/')
                            ? proofVideoFileName || 'Uploaded video clip'
                            : proofVideoUrl
                        }
                        onChange={(e) => {
                          setProofVideoFileName('');
                          setProofVideoUrl(e.target.value);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddSkillProof();
                          }
                        }}
                        placeholder="https://youtu.be/... or https://vimeo.com/..."
                        className="glass-input w-full rounded-[6px] px-3.5 py-2.5 text-base text-[#2A1A1F] placeholder:text-[#6B5058] dark:text-[#F2E9EC] dark:placeholder:text-[#A9959C]"
                      />
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <label
                          htmlFor="proof-video-file"
                          className="glass-input inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-[6px] px-3 py-1.5 text-sm font-medium text-[#2A1A1F] hover:border-[#8E2C4A] dark:text-[#F2E9EC]"
                        >
                          <Upload className="h-4 w-4" aria-hidden="true" />
                          <span>
                            {proofVideoFileName
                              ? 'Replace video clip'
                              : 'Or upload short video (max 1.5 MB)'}
                          </span>
                        </label>
                        <input
                          id="proof-video-file"
                          type="file"
                          accept="video/mp4,video/webm,video/ogg"
                          onChange={handleProofVideoFileChange}
                          className="sr-only"
                        />
                        {proofVideoFileName && (
                          <span className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                            {proofVideoFileName}
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddSkillProof}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[6px] bg-[#8E2C4A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#702038] whitespace-nowrap"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>Add proof</span>
                    </button>
                  </div>
                </div>

                {(profile.endorsementNotes?.length ?? 0) > 0 && (
                  <div className="space-y-3 border-t border-[var(--glass-border)] pt-4">
                    <p className="text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                      Endorsements received ({profile.endorsementNotes?.length})
                    </p>
                    <ul className="divide-y divide-[var(--glass-border)] rounded-[6px] border border-[var(--glass-border)]">
                      {(profile.endorsementNotes ?? []).map((item, idx) => (
                        <li key={`${item.from}-${idx}`} className="px-4 py-3 text-sm">
                          <p className="text-[#2A1A1F] dark:text-[#F2E9EC]">
                            &ldquo;{item.note}&rdquo;
                          </p>
                          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#473138] dark:text-[#D4C3C9]">
                            {item.verified && (
                              <span className="inline-flex items-center gap-1 font-semibold text-[#8E2C4A] dark:text-[#E49CB8]">
                                <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span>Verified</span>
                              </span>
                            )}
                            <span>{item.from}</span>
                            <span>·</span>
                            <span>{item.skill}</span>
                            {item.verifierRole && (
                              <>
                                <span>·</span>
                                <span>{item.verifierRole}</span>
                              </>
                            )}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        <section className="glass rounded-[8px] p-6 space-y-5">
          <div className="space-y-1 border-b border-[var(--glass-border)] pb-4">
            <h2 className="font-serif text-xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
              Availability
            </h2>
            <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
              Pick the weekly hours you can meet with teammates.
            </p>
          </div>

          <FreeSlotGrid
            selectedSlots={profile.freeSlots}
            onChange={handleSlotsChange}
          />

          <div className="border-t border-[var(--glass-border)] pt-4">
            <button
              type="button"
              aria-expanded={showBeginnerPrefs}
              onClick={() => setShowBeginnerPrefs((prev) => !prev)}
              className="flex w-full items-center justify-between gap-3 text-left text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]"
            >
              <span>Beginner practice pods and campus mentoring options</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[#8E2C4A] transition-transform dark:text-[#E49CB8] ${
                  showBeginnerPrefs ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {showBeginnerPrefs && (
              <div className="mt-4 space-y-4 divide-y divide-[var(--glass-border)] border-t border-[var(--glass-border)] pt-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                      Join a beginner practice pod
                    </p>
                    <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                      Match with peers learning similar topics on starter builds.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-pressed={Boolean(profile.seekingBeginnerPod)}
                    aria-checked={Boolean(profile.seekingBeginnerPod)}
                    onClick={() =>
                      handleFieldChange(
                        'seekingBeginnerPod',
                        !profile.seekingBeginnerPod
                      )
                    }
                    className={`min-h-[38px] rounded-[6px] px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap shrink-0 ${
                      profile.seekingBeginnerPod
                        ? 'bg-[#8E2C4A] text-white'
                        : 'glass-input text-[#473138] dark:text-[#D4C3C9]'
                    }`}
                  >
                    {profile.seekingBeginnerPod ? 'Active' : 'Off'}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-4 pt-4">
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                      Available to mentor beginners
                    </p>
                    <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                      Offer short weekly check-ins or code reviews for newer
                      students.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-pressed={Boolean(profile.isMentor)}
                    aria-checked={Boolean(profile.isMentor)}
                    onClick={() =>
                      handleFieldChange('isMentor', !profile.isMentor)
                    }
                    className={`min-h-[38px] rounded-[6px] px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap shrink-0 ${
                      profile.isMentor
                        ? 'bg-[#8E2C4A] text-white'
                        : 'glass-input text-[#473138] dark:text-[#D4C3C9]'
                    }`}
                  >
                    {profile.isMentor ? 'Mentoring' : 'Off'}
                  </button>
                </div>

                {profile.isMentor && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="profile-mentor-focus"
                      className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
                    >
                      What beginners can ask you about
                    </label>
                    <input
                      id="profile-mentor-focus"
                      type="text"
                      value={profile.mentorFocus ?? ''}
                      onChange={(e) =>
                        handleFieldChange('mentorFocus', e.target.value)
                      }
                      placeholder="e.g. Git pull requests, React basics, or first backend API"
                      className="glass-input w-full rounded-[6px] px-3.5 py-2.5 text-base text-[#2A1A1F] placeholder:text-[#6B5058] dark:text-[#F2E9EC] dark:placeholder:text-[#A9959C]"
                    />
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => onNavigate('beginners')}
                  className="text-sm font-semibold text-[#8E2C4A] hover:underline dark:text-[#E49CB8]"
                >
                  Open Beginner Pods &amp; Mentors
                </button>
              </div>
            )}
          </div>
        </section>

        <div className="glass-elevated sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-4 rounded-[8px] p-4">
          <button
            type="submit"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[6px] bg-[#8E2C4A] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#702038] whitespace-nowrap"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            <span>Save profile</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('post-need')}
            className="glass-input inline-flex min-h-[44px] items-center rounded-[6px] px-5 py-2.5 text-sm font-semibold text-[#2A1A1F] hover:border-[#8E2C4A] whitespace-nowrap dark:text-[#F2E9EC]"
          >
            Next: Post a project need
          </button>
        </div>
      </form>

      {viewingCertIndex !== null &&
        (profile.certificates?.length ?? 0) > 0 && (
          <CertificateModal
            studentName={profile.name || 'You'}
            isSample={false}
            certificates={profile.certificates ?? []}
            activeIndex={viewingCertIndex}
            onSelectIndex={(index) => setViewingCertIndex(index)}
            onClose={() => setViewingCertIndex(null)}
          />
        )}

      {viewingProofIndex !== null &&
        (profile.skillProofs?.length ?? 0) > 0 && (
          <SkillProofModal
            studentName={profile.name || 'You'}
            isSample={false}
            proofs={profile.skillProofs ?? []}
            activeIndex={viewingProofIndex}
            onSelectIndex={(index) => setViewingProofIndex(index)}
            onClose={() => setViewingProofIndex(null)}
          />
        )}
    </div>
  );
}
