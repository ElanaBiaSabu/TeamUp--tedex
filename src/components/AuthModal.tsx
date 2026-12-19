import { Check, LogIn, MailCheck, Plus, RefreshCw, UserPlus, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SKILL_CATALOG } from '../data/sampleData';
import { getFriendlyFirebaseError } from '../lib/firebase';
import { useAuth } from './AuthContext';

interface AuthModalProps {
  initialMode?: 'login' | 'register';
  forceProfileSetup?: boolean;
  onClose: () => void;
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

export function AuthModal({
  initialMode = 'login',
  forceProfileSetup = false,
  onClose,
}: AuthModalProps) {
  const {
    user,
    authReady,
    cloudProfile,
    profileLoading,
    profileError,
    isVerified,
    needsProfileSetup,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    completeProfileSetup,
    retryLoadProfile,
    resendVerificationEmail,
    refreshAuthAndProfile,
    logout,
  } = useAuth();

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState(user?.displayName ?? '');
  const [college, setCollege] = useState('');
  const [department, setDepartment] = useState('');
  const [semester, setSemester] = useState('4th Semester');
  const [skills, setSkills] = useState<string[]>(['React']);
  const [customSkill, setCustomSkill] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const showVerificationStep = Boolean(user && !isVerified);
  const showProfileLoading = Boolean(user && isVerified && profileLoading);
  const showProfileError = Boolean(user && isVerified && !profileLoading && profileError);
  const showProfileSetup = Boolean(
    !showVerificationStep && !showProfileLoading && !showProfileError && (forceProfileSetup || needsProfileSetup)
  );
  const showSignedInTransition = Boolean(
    user && isVerified && !profileLoading && !profileError && cloudProfile
  );
  const showSignInForm =
    !showVerificationStep &&
    !showProfileLoading &&
    !showProfileError &&
    !showProfileSetup &&
    !showSignedInTransition;

  // Close the dialog automatically once a returning verified user's profile loads
  useEffect(() => {
    if (authReady && user && isVerified && !profileLoading && cloudProfile && !profileError) {
      onClose();
    }
  }, [authReady, user, isVerified, profileLoading, cloudProfile, profileError, onClose]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !showProfileSetup) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose, showProfileSetup]);

  useEffect(() => {
    if (user?.displayName && !name) {
      setName(user.displayName);
    }
  }, [user?.displayName, name]);

  const toggleSkill = (skill: string) => {
    const exists = skills.some((s) => s.toLowerCase() === skill.toLowerCase());
    if (exists) {
      setSkills(skills.filter((s) => s.toLowerCase() !== skill.toLowerCase()));
    } else if (skills.length < 25) {
      setSkills([...skills, skill]);
    }
  };

  const handleAddCustomSkill = () => {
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

  const availableSkills = Array.from(new Set([...SKILL_CATALOG, ...skills]));

  const handleGoogleSignIn = async () => {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const result = await signInWithGoogle();
      if (result.error) {
        setError(result.error);
      } else if (result.emailVerified && result.profile) {
        onClose();
      }
      // Otherwise modal stays open for verification or first-time profile setup
    } catch (err) {
      setError(getFriendlyFirebaseError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setBusy(true);
    try {
      const result = await signInWithEmail(email, password);
      if (result.error) {
        setError(result.error);
      } else if (result.emailVerified && result.profile) {
        onClose();
      }
    } catch (err) {
      setError(getFriendlyFirebaseError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRetryProfileLoad = async () => {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const result = await retryLoadProfile();
      if (result.error) {
        setError(result.error);
      } else if (result.emailVerified && result.profile) {
        onClose();
      }
    } catch (err) {
      setError(getFriendlyFirebaseError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleEmailRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!name.trim() || !college.trim() || !department.trim() || !semester.trim()) {
      setError('Please fill in your name, college, department, and semester.');
      return;
    }
    if (!email.trim() || password.length < 6) {
      setError('Please enter a valid email and a password of at least 6 characters.');
      return;
    }
    setBusy(true);
    try {
      const result = await registerWithEmail(email, password, {
        name: name.trim(),
        college: college.trim(),
        department: department.trim(),
        semester: semester.trim(),
        skills,
      });
      if (result.needsVerification) {
        setNotice(
          'Account created! We sent a verification link to your email. Click it, then press "I verified my email" below.'
        );
      } else {
        onClose();
      }
    } catch (err) {
      setError(getFriendlyFirebaseError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleCompleteProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!name.trim() || !college.trim() || !department.trim() || !semester.trim()) {
      setError('Please fill in your name, college, department, and semester.');
      return;
    }
    setBusy(true);
    try {
      await completeProfileSetup({
        name: name.trim(),
        college: college.trim(),
        department: department.trim(),
        semester: semester.trim(),
        skills,
      });
      onClose();
    } catch (err) {
      setError(getFriendlyFirebaseError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      await resendVerificationEmail();
      setNotice('Verification email sent again. Check your inbox and spam folder.');
    } catch (err) {
      setError(getFriendlyFirebaseError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleCheckVerified = async () => {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const verified = await refreshAuthAndProfile();
      if (verified) {
        setNotice('Email verified! Loading your student profile…');
      } else {
        setNotice('Email is not verified yet. Please click the link in your inbox first.');
      }
    } catch (err) {
      setError(getFriendlyFirebaseError(err));
    } finally {
      setBusy(false);
    }
  };

  const closeWhenReady = () => {
    if (!showProfileSetup) onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeWhenReady();
      }}
    >
      <div className="glass-elevated max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-[8px] p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--glass-border)] pb-4">
          <div className="space-y-1">
            <h2
              id="auth-modal-title"
              className="font-serif text-2xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]"
            >
              {showVerificationStep
                ? 'Verify your email'
                : showProfileLoading
                  ? 'Signing you in'
                  : showProfileError
                    ? 'Could not load profile'
                    : showSignedInTransition
                      ? 'Signed in'
                      : showProfileSetup
                        ? 'Complete student registration'
                        : mode === 'register'
                          ? 'Register student account'
                          : 'Student sign in'}
            </h2>
            <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
              {showVerificationStep
                ? 'Email verification protects shared teams and join requests.'
                : showProfileLoading
                  ? 'Loading your student profile from Cloud Firestore…'
                  : showProfileError
                    ? 'Your Google/email sign-in succeeded, but we could not fetch your profile.'
                    : showSignedInTransition
                      ? `Welcome back${cloudProfile?.name ? `, ${cloudProfile.name}` : ''}.`
                      : showProfileSetup
                        ? 'Add your college details and skills so teams can match with you.'
                        : 'Sign in with Firebase to create teams, match skills, and send join requests.'}
            </p>
          </div>

          {!showProfileSetup && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sign in dialog"
              className="glass-input inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] text-[#2A1A1F] hover:border-[#8E2C4A] dark:text-[#F2E9EC]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="mt-5 space-y-5">
          {(error || (showProfileError && profileError)) && (
            <div
              role="alert"
              className="glass-input rounded-[6px] border-[#8E2C4A] px-4 py-3 text-sm font-medium text-[#8E2C4A] dark:text-[#F2C2D4]"
            >
              {error || profileError}
            </div>
          )}

          {notice && (
            <div
              role="status"
              className="glass-input rounded-[6px] px-4 py-3 text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
            >
              {notice}
            </div>
          )}

          {showVerificationStep && (
            <div className="space-y-4">
              <div className="glass-input flex items-start gap-3 rounded-[6px] p-4 text-sm text-[#473138] dark:text-[#D4C3C9]">
                <MailCheck
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#8E2C4A] dark:text-[#E49CB8]"
                  aria-hidden="true"
                />
                <p>
                  Signed in as{' '}
                  <strong className="font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                    {user?.email}
                  </strong>
                  . Click the verification link in your inbox, then refresh your
                  status below.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleCheckVerified}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-[6px] bg-[#8E2C4A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#702038] disabled:opacity-60"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  <span>I verified my email</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleResend}
                  className="glass-input inline-flex min-h-[42px] items-center gap-2 rounded-[6px] px-4 py-2 text-sm font-semibold text-[#2A1A1F] hover:border-[#8E2C4A] disabled:opacity-60 dark:text-[#F2E9EC]"
                >
                  Resend email
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void logout().then(onClose)}
                  className="glass-input inline-flex min-h-[42px] items-center gap-2 rounded-[6px] px-4 py-2 text-sm font-medium text-[#473138] hover:text-[#8E2C4A] dark:text-[#D4C3C9]"
                >
                  Log out
                </button>
              </div>
            </div>
          )}

          {!showVerificationStep && showProfileSetup && (
            <form onSubmit={handleCompleteProfile} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="setup-name"
                    className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
                  >
                    Full name
                  </label>
                  <input
                    id="setup-name"
                    type="text"
                    required
                    maxLength={80}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Ananya Nair"
                    className="glass-input w-full rounded-[6px] px-3.5 py-2 text-sm text-[#2A1A1F] dark:text-[#F2E9EC]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="setup-college"
                    className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
                  >
                    College
                  </label>
                  <input
                    id="setup-college"
                    type="text"
                    required
                    maxLength={120}
                    value={college}
                    onChange={(e) => setCollege(e.target.value)}
                    placeholder="e.g. NIT Surathkal"
                    className="glass-input w-full rounded-[6px] px-3.5 py-2 text-sm text-[#2A1A1F] dark:text-[#F2E9EC]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="setup-dept"
                    className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
                  >
                    Department
                  </label>
                  <input
                    id="setup-dept"
                    type="text"
                    required
                    maxLength={80}
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="e.g. CSE"
                    className="glass-input w-full rounded-[6px] px-3.5 py-2 text-sm text-[#2A1A1F] dark:text-[#F2E9EC]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="setup-semester"
                    className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
                  >
                    Semester
                  </label>
                  <select
                    id="setup-semester"
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    className="glass-input w-full rounded-[6px] px-3.5 py-2 text-sm text-[#2A1A1F] dark:text-[#F2E9EC]"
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
                <p className="text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]">
                  Technical skills ({skills.length} selected)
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
                        handleAddCustomSkill();
                      }
                    }}
                    placeholder="Add custom skill"
                    className="glass-input flex-1 rounded-[6px] px-3 py-1.5 text-sm text-[#2A1A1F] dark:text-[#F2E9EC]"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomSkill}
                    className="glass-input inline-flex items-center gap-1 rounded-[6px] px-3 py-1.5 text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-[6px] bg-[#8E2C4A] px-5 py-2 text-sm font-semibold text-white hover:bg-[#702038] disabled:opacity-60"
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>{busy ? 'Saving…' : 'Save student profile'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void logout().then(onClose)}
                  className="text-sm font-medium text-[#473138] hover:text-[#8E2C4A] dark:text-[#D4C3C9]"
                >
                  Use another account
                </button>
              </div>
            </form>
          )}

          {showProfileLoading && (
            <div className="glass-input flex items-center gap-3 rounded-[6px] p-5 text-sm text-[#473138] dark:text-[#D4C3C9]">
              <RefreshCw
                className="h-4 w-4 shrink-0 animate-spin text-[#8E2C4A] dark:text-[#E49CB8]"
                aria-hidden="true"
              />
              <span>
                Signed in as{' '}
                <strong className="font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                  {user?.email}
                </strong>
                . Loading your TeamUp profile…
              </span>
            </div>
          )}

          {showProfileError && (
            <div className="space-y-4">
              <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                You are authenticated as{' '}
                <strong className="font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                  {user?.email}
                </strong>
                . Retry loading your profile, or sign out to switch accounts.
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleRetryProfileLoad()}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-[6px] bg-[#8E2C4A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#702038] disabled:opacity-60"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  <span>{busy ? 'Retrying…' : 'Retry loading profile'}</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void logout().then(onClose)}
                  className="glass-input inline-flex min-h-[42px] items-center gap-2 rounded-[6px] px-4 py-2 text-sm font-medium text-[#473138] hover:text-[#8E2C4A] dark:text-[#D4C3C9]"
                >
                  Log out
                </button>
              </div>
            </div>
          )}

          {showSignedInTransition && (
            <div className="space-y-4">
              <div className="glass-input flex items-center gap-3 rounded-[6px] p-4 text-sm text-[#2A1A1F] dark:text-[#F2E9EC]">
                <Check
                  className="h-5 w-5 shrink-0 text-[#8E2C4A] dark:text-[#E49CB8]"
                  aria-hidden="true"
                />
                <span>
                  Signed in as <strong>{user?.email}</strong>.
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[42px] w-full items-center justify-center rounded-[6px] bg-[#8E2C4A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#702038]"
              >
                Continue to TeamUp
              </button>
            </div>
          )}

          {showSignInForm && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={handleGoogleSignIn}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2.5 rounded-[6px] bg-[#8E2C4A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#702038] disabled:opacity-60"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>{busy ? 'Connecting…' : 'Continue with Google'}</span>
              </button>

              <div className="flex items-center gap-3 text-xs text-[#6B5058] dark:text-[#A9959C]">
                <span className="h-px flex-1 bg-[var(--glass-border)]" />
                <span>or use email &amp; password</span>
                <span className="h-px flex-1 bg-[var(--glass-border)]" />
              </div>

              <div
                role="tablist"
                aria-label="Email authentication mode"
                className="glass-input inline-flex w-full rounded-[6px] p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className={`flex-1 rounded-[4px] py-1.5 text-sm font-semibold ${
                    mode === 'login'
                      ? 'bg-[#8E2C4A] text-white'
                      : 'text-[#473138] dark:text-[#D4C3C9]'
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'register'}
                  onClick={() => {
                    setMode('register');
                    setError(null);
                  }}
                  className={`flex-1 rounded-[4px] py-1.5 text-sm font-semibold ${
                    mode === 'register'
                      ? 'bg-[#8E2C4A] text-white'
                      : 'text-[#473138] dark:text-[#D4C3C9]'
                  }`}
                >
                  Register
                </button>
              </div>

              {mode === 'login' ? (
                <form onSubmit={handleEmailLogin} className="space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="login-email"
                      className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
                    >
                      Email
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@college.edu"
                      className="glass-input w-full rounded-[6px] px-3.5 py-2 text-sm text-[#2A1A1F] dark:text-[#F2E9EC]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label
                      htmlFor="login-password"
                      className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
                    >
                      Password
                    </label>
                    <input
                      id="login-password"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Your password"
                      className="glass-input w-full rounded-[6px] px-3.5 py-2 text-sm text-[#2A1A1F] dark:text-[#F2E9EC]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="glass-input inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-[6px] px-4 py-2 text-sm font-semibold text-[#2A1A1F] hover:border-[#8E2C4A] disabled:opacity-60 dark:text-[#F2E9EC]"
                  >
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    <span>{busy ? 'Signing in…' : 'Sign in with email'}</span>
                  </button>
                </form>
              ) : (
                <form onSubmit={handleEmailRegister} className="space-y-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label
                        htmlFor="reg-name"
                        className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
                      >
                        Full name
                      </label>
                      <input
                        id="reg-name"
                        type="text"
                        required
                        maxLength={80}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Ananya Nair"
                        className="glass-input w-full rounded-[6px] px-3 py-2 text-sm text-[#2A1A1F] dark:text-[#F2E9EC]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label
                        htmlFor="reg-college"
                        className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
                      >
                        College
                      </label>
                      <input
                        id="reg-college"
                        type="text"
                        required
                        maxLength={120}
                        value={college}
                        onChange={(e) => setCollege(e.target.value)}
                        placeholder="e.g. NIT Surathkal"
                        className="glass-input w-full rounded-[6px] px-3 py-2 text-sm text-[#2A1A1F] dark:text-[#F2E9EC]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label
                        htmlFor="reg-dept"
                        className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
                      >
                        Department
                      </label>
                      <input
                        id="reg-dept"
                        type="text"
                        required
                        maxLength={80}
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        placeholder="e.g. CSE"
                        className="glass-input w-full rounded-[6px] px-3 py-2 text-sm text-[#2A1A1F] dark:text-[#F2E9EC]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label
                        htmlFor="reg-sem"
                        className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
                      >
                        Semester
                      </label>
                      <select
                        id="reg-sem"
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
                    <div className="space-y-1">
                      <label
                        htmlFor="reg-email"
                        className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
                      >
                        Email
                      </label>
                      <input
                        id="reg-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@college.edu"
                        className="glass-input w-full rounded-[6px] px-3 py-2 text-sm text-[#2A1A1F] dark:text-[#F2E9EC]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label
                        htmlFor="reg-password"
                        className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
                      >
                        Password (6+ chars)
                      </label>
                      <input
                        id="reg-password"
                        type="password"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Create a password"
                        className="glass-input w-full rounded-[6px] px-3 py-2 text-sm text-[#2A1A1F] dark:text-[#F2E9EC]"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]">
                      Technical skills ({skills.length} selected)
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
                            handleAddCustomSkill();
                          }
                        }}
                        placeholder="Add custom skill"
                        className="glass-input flex-1 rounded-[6px] px-3 py-1.5 text-sm text-[#2A1A1F] dark:text-[#F2E9EC]"
                      />
                      <button
                        type="button"
                        onClick={handleAddCustomSkill}
                        className="glass-input inline-flex items-center gap-1 rounded-[6px] px-3 py-1.5 text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Add</span>
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className="glass-input inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-[6px] px-4 py-2 text-sm font-semibold text-[#2A1A1F] hover:border-[#8E2C4A] disabled:opacity-60 dark:text-[#F2E9EC]"
                  >
                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                    <span>{busy ? 'Creating account…' : 'Create student account'}</span>
                  </button>
                </form>
              )}

              <p className="text-xs leading-relaxed text-[#6B5058] dark:text-[#A9959C]">
                Google Sign-In works immediately. To use Email &amp; Password
                registration, make sure the Email/Password provider is enabled
                in Firebase Console → Authentication → Sign-in method.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
