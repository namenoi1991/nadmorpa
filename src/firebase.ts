import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInAnonymously,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

export const SCOPES = [
  'https://www.googleapis.com/auth/calendar.events.owned',
];

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();
SCOPES.forEach((scope) => googleProvider.addScope(scope));
googleProvider.setCustomParameters({ prompt: 'select_account' });

// In-memory OAuth access token cache only (never stored in localStorage/sessionStorage)
let cachedCalendarAccessToken: string | null = null;

onAuthStateChanged(auth, (user) => {
  if (!user) {
    cachedCalendarAccessToken = null;
  }
});

export function getCalendarAccessToken(): string | null {
  return cachedCalendarAccessToken;
}

export function clearCalendarAccessToken(): void {
  cachedCalendarAccessToken = null;
}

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
  path: string | null,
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

export async function signInAsGuest() {
  return signInAnonymously(auth);
}

export async function signInWithGoogle() {
  const result = await signInWithPopup(auth, googleProvider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  if (credential?.accessToken) {
    cachedCalendarAccessToken = credential.accessToken;
  }
  return result;
}

/**
 * Requests a fresh Google OAuth access token with Calendar permission for the signed-in user.
 * Must be invoked directly from a user click interaction.
 */
export async function requestGoogleCalendarToken(): Promise<string> {
  const calendarProvider = new GoogleAuthProvider();
  SCOPES.forEach((scope) => calendarProvider.addScope(scope));

  const customParams: Record<string, string> = {
    prompt: 'consent',
  };
  if (auth.currentUser?.email) {
    customParams.login_hint = auth.currentUser.email;
  }
  calendarProvider.setCustomParameters(customParams);

  try {
    const result = await signInWithPopup(auth, calendarProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('ไม่สามารถรับสิทธิ์เข้าถึง Google Calendar ได้ กรุณาลองใหม่อีกครั้ง');
    }
    cachedCalendarAccessToken = credential.accessToken;
    return credential.accessToken;
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'auth/popup-blocked') {
      const e = new Error(
        'เบราว์เซอร์บล็อกหน้าต่างเชื่อมต่อ Google Calendar — กรุณากดปุ่มเวลาด้านบนเพื่อเพิ่มลงปฏิทินมือถือได้ทันที (ไม่ติดบล็อก)',
      ) as Error & { code?: string };
      e.code = code;
      throw e;
    }
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      const e = new Error('ยกเลิกการเชื่อมต่อ Google Calendar') as Error & { code?: string };
      e.code = code;
      throw e;
    }
    throw err;
  }
}

export async function signOutUser() {
  cachedCalendarAccessToken = null;
  return signOut(auth);
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
