import { Check, Cloud, LogIn, LogOut, Plus, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SKILL_CATALOG } from '../data/sampleData';
import { getFriendlyFirebaseError } from '../lib/firebase';
import { useAuth } from './AuthContext';

interface StudentAccountCardProps {
  onOpenAuth: (mode?: 'login' | 'register') => void;
}

const SEMESTER_OPTIONS = [
  '1st Semester',
  '2nd Semester',
  '3rd Semester',
  '4th Semester',
  '5th Semester',
  '6th Semester',
  '7th Semester',
  '8th Semester',
];

export function StudentAccountCard({ onOpenAuth }: StudentAccountCardProps) {
  const {
    user,
    authReady,
    cloudProfile,
    isVerified,
    updateCloudProfile,
    logout,
  } = useAuth();

  const [name, setName] = useState(cloudProfile?.name ?? '');
  const [college, setCollege] = useState(cloudProfile?.college ?? '');
  const [department, setDepartment] = useState(cloudProfile?.department ?? '');
  const [semester, setSemester] = useState(
    cloudProfile?.semester ?? '4th Semester'
  );
  const [skills, setSkills] = useState<string[]>(cloudProfile?.skills ?? []);
  const [customSkill, setCustomSkill] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    if (cloudProfile) {
      setName(cloudProfile.name);
      setCollege(cloudProfile.college);
      setDepartment(cloudProfile.department);
      setSemester(cloudProfile.semester);
      setSkills(cloudProfile.skills);
    }
  }, [cloudProfile]);

  const toggleSkill = (skill: string) => {
    const exists = skills.some((s) => s.toLowerCase() === skill.toLowerCase());
    if (exists) {
      setSkills(skills.filter((s) => s.toLowerCase() !== skill.toLowerCase()));
    } else if (skills.length < 25) {
      setSkills([...skills, skill]);
    }
  };

  const handleAddCustom = () => {
    const trimmed = customSkill.trim().slice(0, 60);
    if (!trimmed) return;
    if (
      !skills.some((s) => s.toLowerCase() === trimmed.toLowerCase()) &&
      skills.length < 25
    ) {
      setSkills([...skills, trimmed]);
    }
    setCustomSkill('');
  };

  const handleSaveCloud = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedNotice(null);
    if (!name.trim() || !college.trim() || !department.trim() || !semester.trim()) {
      setError('Please fill in your name, college, department, and semester.');
      return;
    }
    setSaving(true);
    try {
      await updateCloudProfile({
        name: name.trim(),
        college: college.trim(),
        department: department.trim(),
        semester: semester.trim(),
        skills,
        wantsToLearn: cloudProfile?.wantsToLearn ?? [],
        bio: cloudProfile?.bio ?? '',
        contact: cloudProfile?.contact ?? '',
      });
      setSavedNotice('Synced student profile to Cloud Firestore.');
      window.setTimeout(() => setSavedNotice(null), 3000);
    } catch (err) {
      setError(getFriendlyFirebaseError(err));
    } finally {
      setSaving(false);
    }
  };

  if (!authReady) return null;

  if (!user) {
    return (
      <section className="glass-elevated flex flex-wrap items-center justify-between gap-4 rounded-[8px] p-5">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#8E2C4A] dark:text-[#E49CB8]">
            <Cloud className="h-4 w-4" aria-hidden="true" />
            <span>Student Account (Firebase)</span>
          </p>
          <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
            Register or sign in to sync your profile, publish shared teams, and
            join other students&apos; hackathon teams.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onOpenAuth('register')}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-[6px] bg-[#8E2C4A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#702038]"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            <span>Register / Sign in</span>
          </button>
        </div>
      </section>
    );
  }

  const availableSkills = Array.from(new Set([...SKILL_CATALOG, ...skills]));

  return (
    <section className="glass-elevated rounded-[8px] p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--glass-border)] pb-3">
        <div className="space-y-0.5">
          <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#8E2C4A] dark:text-[#E49CB8]">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>
              {isVerified ? 'Verified Firebase Account' : 'Email verification pending'}
            </span>
          </p>
          <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
            Signed in as{' '}
            <strong className="font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
              {user.email}
            </strong>
          </p>
        </div>

        <button
          type="button"
          onClick={() => void logout()}
          className="glass-input inline-flex min-h-[38px] items-center gap-1.5 rounded-[6px] px-3.5 py-1.5 text-sm font-semibold text-[#2A1A1F] hover:border-[#8E2C4A] dark:text-[#F2E9EC]"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Log out</span>
        </button>
      </div>

      {!isVerified ? (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <p className="text-[#473138] dark:text-[#D4C3C9]">
            Verify your email address before saving your cloud profile to
            Firestore.
          </p>
          <button
            type="button"
            onClick={() => onOpenAuth('login')}
            className="rounded-[6px] bg-[#8E2C4A] px-3.5 py-1.5 text-sm font-semibold text-white"
          >
            Open verification dialog
          </button>
        </div>
      ) : !cloudProfile ? (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <p className="text-[#473138] dark:text-[#D4C3C9]">
            Finish setting up your college, department, semester, and skills to
            activate team matching.
          </p>
          <button
            type="button"
            onClick={() => onOpenAuth('register')}
            className="rounded-[6px] bg-[#8E2C4A] px-3.5 py-1.5 text-sm font-semibold text-white"
          >
            Complete registration
          </button>
        </div>
      ) : (
        <form onSubmit={handleSaveCloud} className="space-y-4">
          {error && (
            <p
              role="alert"
              className="glass-input rounded-[6px] border-[#8E2C4A] px-3 py-2 text-sm text-[#8E2C4A] dark:text-[#F2C2D4]"
            >
              {error}
            </p>
          )}
          {savedNotice && (
            <p
              role="status"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#8E2C4A] dark:text-[#E49CB8]"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>{savedNotice}</span>
            </p>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label
                htmlFor="cloud-name"
                className="block text-xs font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]"
              >
                Full name
              </label>
              <input
                id="cloud-name"
                type="text"
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="glass-input w-full rounded-[6px] px-3 py-2 text-sm text-[#2A1A1F] dark:text-[#F2E9EC]"
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="cloud-college"
                className="block text-xs font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]"
              >
                College
              </label>
              <input
                id="cloud-college"
                type="text"
                maxLength={120}
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                className="glass-input w-full rounded-[6px] px-3 py-2 text-sm text-[#2A1A1F] dark:text-[#F2E9EC]"
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="cloud-dept"
                className="block text-xs font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]"
              >
                Department
              </label>
              <input
                id="cloud-dept"
                type="text"
                maxLength={80}
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="glass-input w-full rounded-[6px] px-3 py-2 text-sm text-[#2A1A1F] dark:text-[#F2E9EC]"
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="cloud-semester"
                className="block text-xs font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]"
              >
                Semester
              </label>
              <select
                id="cloud-semester"
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="glass-input w-full rounded-[6px] px-3 py-2 text-sm text-[#2A1A1F] dark:text-[#F2E9EC]"
              >
                {SEMESTER_OPTIONS.map((sem) => (
                  <option key={sem} value={sem}>
                    {sem}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
              Cloud-synced skills for Find a Team matching ({skills.length})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {availableSkills.map((sk) => {
                const selected = skills.some(
                  (s) => s.toLowerCase() === sk.toLowerCase()
                );
                return (
                  <button
                    key={sk}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleSkill(sk)}
                    className={`inline-flex items-center gap-1 rounded-[6px] px-2.5 py-1 text-xs font-medium ${
                      selected
                        ? 'bg-[#8E2C4A] text-white'
                        : 'glass-input text-[#2A1A1F] dark:text-[#F2E9EC]'
                    }`}
                  >
                    {selected && <Check className="h-3 w-3" aria-hidden="true" />}
                    <span>{sk}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={customSkill}
                onChange={(e) => setCustomSkill(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustom();
                  }
                }}
                placeholder="Add custom skill"
                className="glass-input flex-1 rounded-[6px] px-3 py-1.5 text-sm text-[#2A1A1F] dark:text-[#F2E9EC]"
              />
              <button
                type="button"
                onClick={handleAddCustom}
                className="glass-input inline-flex items-center gap-1 rounded-[6px] px-3 py-1.5 text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add</span>
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-[6px] bg-[#8E2C4A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#702038] disabled:opacity-60"
          >
            <Cloud className="h-4 w-4" aria-hidden="true" />
            <span>{saving ? 'Syncing…' : 'Save cloud profile'}</span>
          </button>
        </form>
      )}
    </section>
  );
}
