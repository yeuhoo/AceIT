import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { Auth, getAuth } from 'firebase-admin/auth';
import { Firestore, getFirestore } from 'firebase-admin/firestore';

const initFirebaseAdmin = () => {
  if (!getApps().length) {
    const projectId = process.env.FIREBASE_PROJECT_ID;
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
    const privateKey = process.env.FIREBASE_PRIVATE_KEY
      ?.replace(/^"|"$/g, '')
      .replace(/\\n/g, '\n');

    if (!projectId || !clientEmail || !privateKey) {
      throw new Error(
        'Missing Firebase Admin credentials in environment variables.'
      );
    }

    initializeApp({
      credential: cert({
        projectId,
        clientEmail,
        privateKey,
      }),
    });
  }

  return {
    auth: getAuth(),
    db: getFirestore(),
  };
};

let firebaseAdmin: ReturnType<typeof initFirebaseAdmin> | null = null;

const getFirebaseAdmin = () => {
  if (!firebaseAdmin) {
    firebaseAdmin = initFirebaseAdmin();
  }

  return firebaseAdmin;
};

export const auth = new Proxy({} as Auth, {
  get(_target, prop) {
    const value = getFirebaseAdmin().auth[prop as keyof Auth];
    return typeof value === "function" ? value.bind(getFirebaseAdmin().auth) : value;
  },
});

export const db = new Proxy({} as Firestore, {
  get(_target, prop) {
    const value = getFirebaseAdmin().db[prop as keyof Firestore];
    return typeof value === "function" ? value.bind(getFirebaseAdmin().db) : value;
  },
});
