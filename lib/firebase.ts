import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";

const cfg = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "",
};

/**
 * True bila semua env publik wajib sudah diisi.
 * Dipakai agar aplikasi tidak crash saat env belum dikonfigurasi
 * (misalnya saat developer menjalankan `npm run dev` pertama kali).
 */
export const firebaseConfigured = Boolean(
  cfg.apiKey && cfg.projectId && cfg.appId && cfg.authDomain
);

let app: FirebaseApp | null = null;

export function getFirebaseApp(): FirebaseApp {
  if (!firebaseConfigured) {
    throw new Error("FIREBASE_NOT_CONFIGURED");
  }
  if (!app) {
    app = getApps().length ? getApp() : initializeApp(cfg);
  }
  return app;
}

export function getAuthInstance(): Auth {
  return getAuth(getFirebaseApp());
}

export function getDb(): Firestore {
  return getFirestore(getFirebaseApp());
}
