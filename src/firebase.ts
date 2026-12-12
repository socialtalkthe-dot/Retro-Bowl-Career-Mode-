import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  onAuthStateChanged,
  signInAnonymously,
  updateProfile,
  type Auth,
  type User,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore, type Firestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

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

const GUEST_HANDLE_STORAGE_KEY = 'rb_guest_handle_v1';
const ACCOUNTS_DB_KEY = 'rb_local_accounts_db_v2';

function getPersistentGuestTag(): string {
  try {
    const existing = localStorage.getItem(GUEST_HANDLE_STORAGE_KEY)?.trim();
    const upper = existing?.toUpperCase() || '';
    if (existing && upper !== 'GUEST' && upper !== 'PLAYER') {
      return existing.slice(0, 22);
    }

    const rawAccounts = localStorage.getItem(ACCOUNTS_DB_KEY);
    if (rawAccounts) {
      const parsed = JSON.parse(rawAccounts) as Record<
        string,
        { account?: { displayName?: string; username?: string } }
      >;
      const guestAcc = parsed?.guest_local?.account;
      const savedTag = (guestAcc?.displayName || guestAcc?.username || '').trim();
      const savedUpper = savedTag.toUpperCase();
      if (savedTag && savedUpper !== 'GUEST' && savedUpper !== 'PLAYER') {
        localStorage.setItem(GUEST_HANDLE_STORAGE_KEY, savedTag.slice(0, 22));
        return savedTag.slice(0, 22);
      }
    }

    const generated = `Guest${1000 + Math.floor(Math.random() * 9000)}`;
    localStorage.setItem(GUEST_HANDLE_STORAGE_KEY, generated);
    return generated;
  } catch {
    return `Guest${1000 + Math.floor(Math.random() * 9000)}`;
  }
}

export const hasFirebaseConfig = Boolean(
  firebaseConfig &&
    firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.projectId !== 'remixed-project-id'
);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let anonSignInPromise: Promise<User | null> | null = null;

async function applyGuestProfileIfMissing(user: User | null): Promise<void> {
  if (!user) return;
  const currentName = user.displayName?.trim() || '';
  const upper = currentName.toUpperCase();
  if (!currentName || upper === 'GUEST' || upper === 'PLAYER') {
    const guestTag = getPersistentGuestTag();
    await updateProfile(user, { displayName: guestTag }).catch(() => {});
  }
}

export function ensureFirebaseAnonymousSession(): Promise<User | null> {
  if (!auth) return Promise.resolve(null);
  if (auth.currentUser) {
    void applyGuestProfileIfMissing(auth.currentUser);
    return Promise.resolve(auth.currentUser);
  }
  if (!anonSignInPromise) {
    const authInstance = auth;
    anonSignInPromise = (async () => {
      try {
        if (typeof authInstance.authStateReady === 'function') {
          await authInstance.authStateReady();
        }
        if (authInstance.currentUser) {
          await applyGuestProfileIfMissing(authInstance.currentUser);
          return authInstance.currentUser;
        }
        const cred = await signInAnonymously(authInstance);
        await applyGuestProfileIfMissing(cred.user);
        return cred.user;
      } catch {
        return authInstance.currentUser ?? null;
      } finally {
        anonSignInPromise = null;
      }
    })();
  }
  return anonSignInPromise;
}

if (hasFirebaseConfig) {
  app = initializeApp(firebaseConfig);
  const configuredDbId = firebaseConfig.firestoreDatabaseId?.trim();
  db =
    configuredDbId && configuredDbId !== '(default)'
      ? getFirestore(app, configuredDbId)
      : getFirestore(app);
  auth = getAuth(app);

  onAuthStateChanged(auth, (user) => {
    if (user) {
      void applyGuestProfileIfMissing(user);
    } else {
      void ensureFirebaseAnonymousSession();
    }
  });
  void ensureFirebaseAnonymousSession();
}

export { app, auth, db };

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const user = auth?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: user?.uid ?? null,
      email: user?.email ?? null,
      emailVerified: user?.emailVerified ?? null,
      isAnonymous: user?.isAnonymous ?? null,
      tenantId: user?.tenantId ?? null,
      providerInfo:
        user?.providerData?.map((provider) => ({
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

export async function testFirebaseConnection(): Promise<boolean> {
  if (!db) return false;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Firebase Firestore client appears offline. Check firebase-applet-config.json.');
      return false;
    }
    return true;
  }
}

void testFirebaseConnection();
