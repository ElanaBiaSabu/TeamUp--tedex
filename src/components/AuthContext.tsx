import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { auth, getFriendlyFirebaseError, googleProvider } from '../lib/firebase';
import { fetchUserProfile, saveUserProfile } from '../services/firestoreService';
import type { CloudUserProfile } from '../types';

const PENDING_PROFILE_KEY = 'teamup_pending_reg_draft';

export interface RegistrationDetails {
  name: string;
  college: string;
  department: string;
  semester: string;
  skills: string[];
  wantsToLearn?: string[];
  bio?: string;
  contact?: string;
}

export interface ProfileLoadResult {
  profile: CloudUserProfile | null;
  error: string | null;
  emailVerified: boolean;
}

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  cloudProfile: CloudUserProfile | null;
  profileLoading: boolean;
  profileError: string | null;
  isVerified: boolean;
  needsProfileSetup: boolean;
  signInWithGoogle: () => Promise<ProfileLoadResult>;
  signInWithEmail: (email: string, password: string) => Promise<ProfileLoadResult>;
  registerWithEmail: (
    email: string,
    password: string,
    details: RegistrationDetails
  ) => Promise<{ needsVerification: boolean }>;
  completeProfileSetup: (details: RegistrationDetails) => Promise<CloudUserProfile>;
  updateCloudProfile: (details: RegistrationDetails) => Promise<CloudUserProfile>;
  retryLoadProfile: () => Promise<ProfileLoadResult>;
  resendVerificationEmail: () => Promise<void>;
  refreshAuthAndProfile: () => Promise<boolean>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function savePendingDraft(details: RegistrationDetails) {
  try {
    sessionStorage.setItem(PENDING_PROFILE_KEY, JSON.stringify(details));
  } catch {
    // Ignore storage issues
  }
}

function readPendingDraft(): RegistrationDetails | null {
  try {
    const raw = sessionStorage.getItem(PENDING_PROFILE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as RegistrationDetails;
  } catch {
    return null;
  }
}

function clearPendingDraft() {
  try {
    sessionStorage.removeItem(PENDING_PROFILE_KEY);
  } catch {
    // Ignore storage issues
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudProfile, setCloudProfile] = useState<CloudUserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [emailVerifiedState, setEmailVerifiedState] = useState(false);

  const inFlightLoadRef = useRef<{
    uid: string;
    promise: Promise<ProfileLoadResult>;
  } | null>(null);
  const loadEpochRef = useRef(0);

  const loadProfileForUser = useCallback(
    async (firebaseUser: User, options?: { force?: boolean }): Promise<ProfileLoadResult> => {
      if (!options?.force && inFlightLoadRef.current?.uid === firebaseUser.uid) {
        return inFlightLoadRef.current.promise;
      }

      const epoch = ++loadEpochRef.current;
      setProfileLoading(true);
      setProfileError(null);

      const promise = (async (): Promise<ProfileLoadResult> => {
        try {
          const existing = await fetchUserProfile(firebaseUser.uid);
          if (epoch !== loadEpochRef.current) {
            return {
              profile: existing,
              error: null,
              emailVerified: Boolean(firebaseUser.emailVerified),
            };
          }
          if (existing) {
            setCloudProfile(existing);
            clearPendingDraft();
            return {
              profile: existing,
              error: null,
              emailVerified: Boolean(firebaseUser.emailVerified),
            };
          }
          if (firebaseUser.emailVerified && firebaseUser.email) {
            const draft = readPendingDraft();
            if (draft && draft.name && draft.college && draft.department && draft.semester) {
              const created = await saveUserProfile({
                uid: firebaseUser.uid,
                name: draft.name,
                email: firebaseUser.email,
                college: draft.college,
                department: draft.department,
                semester: draft.semester,
                skills: draft.skills,
                wantsToLearn: draft.wantsToLearn,
                bio: draft.bio,
                contact: draft.contact,
                isNew: true,
              });
              if (epoch === loadEpochRef.current) {
                setCloudProfile(created);
                clearPendingDraft();
              }
              return {
                profile: created,
                error: null,
                emailVerified: Boolean(firebaseUser.emailVerified),
              };
            }
          }
          setCloudProfile(null);
          return {
            profile: null,
            error: null,
            emailVerified: Boolean(firebaseUser.emailVerified),
          };
        } catch (err) {
          console.error('Could not load student profile:', err);
          const friendly = getFriendlyFirebaseError(err);
          if (epoch === loadEpochRef.current) {
            setCloudProfile(null);
            setProfileError(friendly);
          }
          return {
            profile: null,
            error: friendly,
            emailVerified: Boolean(firebaseUser.emailVerified),
          };
        } finally {
          if (inFlightLoadRef.current?.uid === firebaseUser.uid && epoch === loadEpochRef.current) {
            inFlightLoadRef.current = null;
          }
          if (epoch === loadEpochRef.current) {
            setProfileLoading(false);
          }
        }
      })();

      inFlightLoadRef.current = { uid: firebaseUser.uid, promise };
      return promise;
    },
    []
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setEmailVerifiedState(Boolean(firebaseUser?.emailVerified));
      setAuthReady(true);
      if (firebaseUser) {
        void loadProfileForUser(firebaseUser);
      } else {
        loadEpochRef.current += 1;
        inFlightLoadRef.current = null;
        setCloudProfile(null);
        setProfileError(null);
        setProfileLoading(false);
      }
    });
    return unsubscribe;
  }, [loadProfileForUser]);

  const signInWithGoogle = useCallback(async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    setUser(cred.user);
    setEmailVerifiedState(Boolean(cred.user.emailVerified));
    setAuthReady(true);
    return loadProfileForUser(cred.user);
  }, [loadProfileForUser]);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      setUser(cred.user);
      setEmailVerifiedState(Boolean(cred.user.emailVerified));
      setAuthReady(true);
      return loadProfileForUser(cred.user);
    },
    [loadProfileForUser]
  );

  const registerWithEmail = useCallback(
    async (email: string, password: string, details: RegistrationDetails) => {
      savePendingDraft(details);
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (details.name.trim()) {
        try {
          await updateProfile(cred.user, { displayName: details.name.trim() });
        } catch {
          // Non-fatal
        }
      }
      if (!cred.user.emailVerified) {
        try {
          await sendEmailVerification(cred.user);
        } catch {
          // Surface via UI resend action
        }
        setUser(cred.user);
        setEmailVerifiedState(false);
        return { needsVerification: true };
      }
      const saved = await saveUserProfile({
        uid: cred.user.uid,
        name: details.name,
        email: cred.user.email ?? email.trim(),
        college: details.college,
        department: details.department,
        semester: details.semester,
        skills: details.skills,
        wantsToLearn: details.wantsToLearn,
        bio: details.bio,
        contact: details.contact,
        isNew: true,
      });
      clearPendingDraft();
      setCloudProfile(saved);
      setProfileError(null);
      setEmailVerifiedState(true);
      return { needsVerification: false };
    },
    []
  );

  const completeProfileSetup = useCallback(
    async (details: RegistrationDetails) => {
      const current = auth.currentUser;
      if (!current || !current.email) {
        throw new Error('Please sign in first.');
      }
      const saved = await saveUserProfile({
        uid: current.uid,
        name: details.name,
        email: current.email,
        college: details.college,
        department: details.department,
        semester: details.semester,
        skills: details.skills,
        wantsToLearn: details.wantsToLearn,
        bio: details.bio,
        contact: details.contact,
        isNew: !cloudProfile,
      });
      clearPendingDraft();
      setCloudProfile(saved);
      setProfileError(null);
      return saved;
    },
    [cloudProfile]
  );

  const updateCloudProfile = useCallback(
    async (details: RegistrationDetails) => {
      const current = auth.currentUser;
      if (!current || !current.email) {
        throw new Error('Please sign in first.');
      }
      const saved = await saveUserProfile({
        uid: current.uid,
        name: details.name,
        email: current.email,
        college: details.college,
        department: details.department,
        semester: details.semester,
        skills: details.skills,
        wantsToLearn: details.wantsToLearn,
        bio: details.bio,
        contact: details.contact,
        isNew: !cloudProfile,
      });
      setCloudProfile(saved);
      setProfileError(null);
      return saved;
    },
    [cloudProfile]
  );

  const retryLoadProfile = useCallback(async (): Promise<ProfileLoadResult> => {
    const current = auth.currentUser;
    if (!current) {
      return { profile: null, error: 'Please sign in first.', emailVerified: false };
    }
    return loadProfileForUser(current, { force: true });
  }, [loadProfileForUser]);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) {
      throw new Error('No signed-in user found.');
    }
    await sendEmailVerification(auth.currentUser);
  }, []);

  const refreshAuthAndProfile = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) return false;
    await reload(current);
    // Force refresh ID token so Firestore rules see email_verified == true
    await current.getIdToken(true);
    const verified = Boolean(auth.currentUser?.emailVerified);
    setUser(auth.currentUser);
    setEmailVerifiedState(verified);
    if (auth.currentUser && verified) {
      await loadProfileForUser(auth.currentUser, { force: true });
      return true;
    }
    return false;
  }, [loadProfileForUser]);

  const logout = useCallback(async () => {
    clearPendingDraft();
    loadEpochRef.current += 1;
    inFlightLoadRef.current = null;
    await signOut(auth);
    setCloudProfile(null);
    setProfileError(null);
    setEmailVerifiedState(false);
    setProfileLoading(false);
  }, []);

  const isVerified = Boolean(user && (emailVerifiedState || user.emailVerified));
  const needsProfileSetup = Boolean(
    authReady && user && isVerified && !profileLoading && !cloudProfile && !profileError
  );

  return (
    <AuthContext.Provider
      value={{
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
        updateCloudProfile,
        retryLoadProfile,
        resendVerificationEmail,
        refreshAuthAndProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
