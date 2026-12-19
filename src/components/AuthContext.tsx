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
  useState,
  type ReactNode,
} from 'react';
import { auth, googleProvider } from '../lib/firebase';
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

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  cloudProfile: CloudUserProfile | null;
  profileLoading: boolean;
  isVerified: boolean;
  needsProfileSetup: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (
    email: string,
    password: string,
    details: RegistrationDetails
  ) => Promise<{ needsVerification: boolean }>;
  completeProfileSetup: (details: RegistrationDetails) => Promise<CloudUserProfile>;
  updateCloudProfile: (details: RegistrationDetails) => Promise<CloudUserProfile>;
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

  const loadProfileForUser = useCallback(async (firebaseUser: User) => {
    setProfileLoading(true);
    try {
      const existing = await fetchUserProfile(firebaseUser.uid);
      if (existing) {
        setCloudProfile(existing);
        clearPendingDraft();
        return existing;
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
          setCloudProfile(created);
          clearPendingDraft();
          return created;
        }
      }
      setCloudProfile(null);
      return null;
    } catch (err) {
      console.error('Could not load student profile:', err);
      setCloudProfile(null);
      return null;
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        void loadProfileForUser(firebaseUser);
      } else {
        setCloudProfile(null);
        setProfileLoading(false);
      }
    });
    return unsubscribe;
  }, [loadProfileForUser]);

  const signInWithGoogle = useCallback(async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    await loadProfileForUser(cred.user);
  }, [loadProfileForUser]);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      await loadProfileForUser(cred.user);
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
      return saved;
    },
    [cloudProfile]
  );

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
    setUser(auth.currentUser);
    if (auth.currentUser?.emailVerified) {
      await loadProfileForUser(auth.currentUser);
      return true;
    }
    return false;
  }, [loadProfileForUser]);

  const logout = useCallback(async () => {
    clearPendingDraft();
    await signOut(auth);
    setCloudProfile(null);
  }, []);

  const isVerified = Boolean(user?.emailVerified);
  const needsProfileSetup = Boolean(
    authReady && user && isVerified && !profileLoading && !cloudProfile
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        cloudProfile,
        profileLoading,
        isVerified,
        needsProfileSetup,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        completeProfileSetup,
        updateCloudProfile,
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
