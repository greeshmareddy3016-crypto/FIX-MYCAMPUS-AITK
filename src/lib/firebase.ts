import { getAnalytics, isSupported, type Analytics } from 'firebase/analytics';
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { doc, getDocFromServer, initializeFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: 'AIzaSyBcUCgo_dq1XjdhBvtDp2iuVFb5dG9-DSA',
  authDomain: 'fix-mycampus-aits.firebaseapp.com',
  projectId: 'fix-mycampus-aits',
  storageBucket: 'fix-mycampus-aits.firebasestorage.app',
  messagingSenderId: '734927308227',
  appId: '1:734927308227:web:ffb5ca4a20e26dfcea6976',
  measurementId: 'G-K3R62JHDNX',
};

export const app = initializeApp(firebaseConfig);
export const db = initializeFirestore(app, {
  experimentalAutoDetectLongPolling: true,
});
export const auth = getAuth(app);
export const storage = getStorage(app);

export let analytics: Analytics | null = null;
if (typeof window !== 'undefined') {
  void isSupported()
    .then((supported) => {
      if (supported) analytics = getAnalytics(app);
    })
    .catch(() => {
      // Analytics may be blocked in restricted browser contexts.
    });
}

export const FIREBASE_META = {
  projectId: firebaseConfig.projectId,
  firestoreDatabaseId: '(default)',
  storageBucket: firebaseConfig.storageBucket,
} as const;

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

export function getUserFriendlyErrorMessage(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('permission-denied') || raw.includes('Missing or insufficient permissions')) {
    return 'You do not have permission to perform this action.';
  }
  if (raw.includes('Permission denied on the service') || raw.includes('firestore.googleapis.com')) {
    return 'Cloud Firestore is not yet enabled for project fix-mycampus-aits. Create the (default) Firestore database in Firebase Console and deploy firestore.rules.';
  }
  if (raw.includes('does not exist for project') || raw.includes('NOT_FOUND')) {
    return 'The (default) Firestore database has not been created yet for project fix-mycampus-aits. Open Firebase Console → Firestore Database → Create database.';
  }
  if (raw.includes('CONFIGURATION_NOT_FOUND') || raw.includes('auth/configuration-not-found')) {
    return 'Firebase Authentication is not yet enabled for project fix-mycampus-aits. Open Authentication → Get Started in Firebase Console and enable Google Sign-In.';
  }
  if (raw.includes('Quota exceeded')) {
    return 'Database daily quota has been reached. Quota resets daily at midnight Pacific.';
  }
  if (raw.includes('the client is offline') || raw.includes('network-request-failed')) {
    return 'Unable to reach Cloud Firestore. Verify that the (default) Firestore database is created and enabled in Firebase Console for fix-mycampus-aits, then refresh.';
  }
  if (raw.includes('failed-precondition') || raw.includes('requires an index')) {
    return 'A Firestore composite index is required for this live query. Deploy firestore.indexes.json in Firebase Console and try again.';
  }
  if (raw.includes('storage/unauthorized')) {
    return 'Storage upload is not authorized. Verify Firebase Storage rules are deployed.';
  }
  if (raw.includes('storage/retry-limit-exceeded') || raw.includes('storage/bucket-not-found') || raw.includes('storage/unknown')) {
    return 'Firebase Storage is not yet enabled or reachable for this project. You can submit without an attachment or enable Storage in Firebase Console.';
  }
  try {
    const parsed = JSON.parse(raw) as Partial<FirestoreErrorInfo>;
    if (parsed.error) {
      if (parsed.error.includes('Missing or insufficient permissions')) {
        return 'You do not have permission to access this record.';
      }
      return parsed.error;
    }
  } catch {
    // plain message
  }
  return 'Something went wrong while communicating with the server. Please try again.';
}

let connectionTested = false;

export async function testConnection(): Promise<boolean> {
  if (connectionTested) return true;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes('the client is offline')) {
      console.warn(
        `Cloud Firestore is not reachable for project "${firebaseConfig.projectId}". Create/enable the (default) Firestore database and publish firestore.rules in Firebase Console.`,
      );
      return false;
    }
    // Permission denied on the non-existent test/connection probe doc still confirms online connectivity.
    return true;
  }
}

void testConnection();
