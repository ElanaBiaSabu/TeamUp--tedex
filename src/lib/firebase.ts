import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// Ensure authentication state persists reliably across page refreshes
void setPersistence(auth, browserLocalPersistence).catch(() =>
  setPersistence(auth, browserSessionPersistence).catch((err) => {
    console.warn('Could not configure Firebase auth persistence:', err);
  })
);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function getFriendlyFirebaseError(error: unknown): string {
  if (error instanceof Error) {
    const msg = error.message;
    if (msg.includes('auth/operation-not-allowed')) {
      return 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication → Sign-in method). Use Continue with Google right away, or enable Email/Password there.';
    }
    if (msg.includes('auth/email-already-in-use')) {
      return 'An account with this email already exists. Try signing in instead.';
    }
    if (msg.includes('auth/account-exists-with-different-credential')) {
      return 'An account already exists with this email using a different sign-in method. Sign in with that method instead.';
    }
    if (msg.includes('auth/invalid-credential') || msg.includes('auth/wrong-password')) {
      return 'Incorrect email or password. Please check and try again.';
    }
    if (msg.includes('auth/user-disabled')) {
      return 'This student account has been disabled in Firebase Authentication.';
    }
    if (msg.includes('auth/weak-password')) {
      return 'Please choose a password of at least 6 characters.';
    }
    if (msg.includes('auth/popup-blocked')) {
      return 'Your browser blocked the Google sign-in popup. Allow popups for this site and try again.';
    }
    if (msg.includes('auth/popup-closed-by-user')) {
      return 'Sign-in window was closed before finishing.';
    }
    if (msg.includes('auth/cancelled-popup-request')) {
      return 'Another sign-in window is already open or interrupted. Please try again.';
    }
    if (msg.includes('auth/network-request-failed')) {
      return 'Network error while contacting Firebase. Check your internet connection and try again.';
    }
    if (msg.includes('auth/internal-error')) {
      return 'Firebase encountered an internal authentication error. Check that your browser allows popups and cookies, then try again.';
    }
    if (msg.includes('auth/unauthorized-domain')) {
      return 'This domain is not authorized in Firebase Authentication → Settings → Authorized domains.';
    }
    if (msg.includes('Quota exceeded')) {
      return 'Firestore daily free-tier quota exceeded. It resets at midnight Pacific time.';
    }
    if (msg.includes('permission-denied') || msg.includes('Missing or insufficient permissions')) {
      return 'Permission denied. Make sure you are signed in with a verified email and have access to this action.';
    }
    try {
      const parsed = JSON.parse(msg) as Partial<FirestoreErrorInfo>;
      if (parsed && typeof parsed.error === 'string') {
        return getFriendlyFirebaseError(new Error(parsed.error));
      }
    } catch {
      // Not a JSON error payload
    }
    return msg;
  }
  return 'Something went wrong talking to Firebase. Please try again.';
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
