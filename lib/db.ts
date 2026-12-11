/**
 * Lapisan data tunggal untuk seluruh aplikasi.
 * Semua operasi Firestore melewati modul ini supaya:
 *  1. Dev Mode bisa mengintersep seluruh operasi tulis (sandbox localStorage).
 *  2. Aturan keamanan Firestore tetap satu sumber kebenaran.
 */
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit as fsLimit,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  increment,
  type QueryConstraint,
} from "firebase/firestore";
import { firebaseConfigured, getDb } from "./firebase";
import {
  applyOverlay,
  devDelete,
  devPut,
  isDevActive,
  overlayFind,
  overlayGet,
} from "./devmode";
import { newId, lc } from "./utils";
import { SUPER_ADMIN_EMAIL } from "./constants";
import type {
  AuditEntry,
  EmailCfg,
  Goal,
  PaymentCfg,
  Proof,
  SystemCfg,
  Tx,
  TxStatus,
  UserProfile,
  Whitelist,
} from "./types";

function needDb() {
  if (!firebaseConfigured) throw new Error("FIREBASE_NOT_CONFIGURED");
  return getDb();
}

function throwIfUnconfigured() {
  if (!firebaseConfigured) throw new Error("FIREBASE_NOT_CONFIGURED");
}

/* ------------------------------------------------------------------ */
/* Generic helpers                                                     */
/* ------------------------------------------------------------------ */

async function listCol<T>(
  col: string,
  con: QueryConstraint[] = []
): Promise<Array<T & { id: string }>> {
  const db = needDb();
  const snap = await getDocs(query(collection(db, col), ...con));
  let arr = snap.docs.map(
    (d) => ({ id: d.id, ...(d.data() as object) }) as unknown as T & { id: string }
  );
  if (isDevActive()) {
    arr = applyOverlay<T & { id: string; createdAt?: number }>(col, arr);
  }
  return arr;
}

async function getCol<T>(
  col: string,
  id: string
): Promise<T | null> {
  if (isDevActive()) {
    const o = overlayGet(col, id);
    if (o !== undefined) return (o as unknown as T) ?? null;
  }
  const db = needDb();
  const snap = await getDoc(doc(db, col, id));
  return snap.exists()
    ? ({ id: snap.id, ...(snap.data() as object) } as unknown as T)
    : null;
}

/** Tulis (merge). Bila force=true, tulisan tetap nyata meski dev mode aktif. */
async function writeDoc(
  col: string,
  id: string,
  data: Record<string, unknown>,
  opts?: { force?: boolean }
): Promise<void> {
  if (isDevActive() && !opts?.force) {
    devPut(col, id, data);
    return;
  }
  const db = needDb();
  await setDoc(doc(db, col, id), data, { merge: true });
}

async function removeDoc(
  col: string,
  id: string,
  opts?: { force?: boolean }
): Promise<void> {
  if (isDevActive() && !opts?.force) {
    devDelete(col, id);
    return;
  }
  const db = needDb();
  await deleteDoc(doc(db, col, id));
}

/* ------------------------------------------------------------------ */
/* Users                                                               */
/* ------------------------------------------------------------------ */

export async function ensureUserDoc(u: {
  uid: string;
  email: string;
  displayName?: string | null;
  photoURL?: string | null;
}): Promise<void> {
  throwIfUnconfigured();
  const db = needDb();
  const ref = doc(db, "users", u.uid);
  const snap = await getDoc(ref);
  const now = Date.now();
  if (!snap.exists()) {
    await setDoc(ref, {
      uid: u.uid,
      email: lc(u.email),
      displayName: u.displayName || "",
      photoURL: u.photoURL || "",
      role: "member",
      createdAt: now,
      lastLogin: now,
    });
  } else {
    await updateDoc(ref, {
      displayName: u.displayName || "",
      photoURL: u.photoURL || "",
      lastLogin: now,
    });
  }
}

export async function listUsers(): Promise<Array<UserProfile & { id: string }>> {
  return listCol<UserProfile>("users", [fsLimit(200)]);
}

/* ------------------------------------------------------------------ */
/* Goals (hanya admin yang bisa menambah/mengubah/menghapus)           */
/* ------------------------------------------------------------------ */

export async function listGoals(): Promise<Goal[]> {
  return listCol<Goal>("goals", [fsLimit(100)]);
}

export async function saveGoal(input: {
  id?: string;
  nama: string;
  harga: number;
  gambar?: string;
}): Promise<Goal> {
  const id = input.id || newId();
  const existing = await getCol<Goal>("goals", id);
  const doc: Goal = {
    id,
    nama: input.nama.trim(),
    harga: Math.max(0, Math.round(input.harga)),
    gambar: input.gambar || "",
    terkumpul: existing?.terkumpul ?? 0,
    createdAt: existing?.createdAt ?? Date.now(),
  };
  await writeDoc("goals", id, { ...doc });
  return doc;
}

export async function deleteGoal(id: string): Promise<void> {
  await removeDoc("goals", id);
}

/* ------------------------------------------------------------------ */
/* Payment config (QRIS)                                               */
/* ------------------------------------------------------------------ */

export async function getPayment(): Promise<PaymentCfg | null> {
  return getCol<PaymentCfg>("payment", "qris");
}

export async function savePayment(data: Partial<PaymentCfg>): Promise<void> {
  await writeDoc("payment", "qris", { ...data, updatedAt: Date.now() });
}

/* ------------------------------------------------------------------ */
/* Transactions                                                        */
/* ------------------------------------------------------------------ */

export async function listAllTx(): Promise<Tx[]> {
  return listCol<Tx>("transactions", [fsLimit(300)]);
}

export async function listMyTx(uid: string): Promise<Tx[]> {
  const arr = await listCol<Tx>("transactions", [
    where("userUid", "==", uid),
    fsLimit(200),
  ]);
  return arr.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export async function createTx(input: {
  id?: string;
  goalId: string;
  goalNama: string;
  amount: number;
  user: { uid: string; email: string; displayName?: string | null };
  proofId?: string;
}): Promise<Tx> {
  const id = input.id || newId();
  const now = Date.now();
  const tx: Tx = {
    id,
    goalId: input.goalId,
    goalNama: input.goalNama,
    amount: Math.round(input.amount),
    status: "waiting_verification",
    userUid: input.user.uid,
    userEmail: lc(input.user.email),
    userName: input.user.displayName || "",
    proofId: input.proofId || "",
    hasProof: Boolean(input.proofId),
    createdAt: now,
  };
  await writeDoc("transactions", id, { ...tx });
  return tx;
}

/**
 * Keputusan admin atas sebuah transaksi.
 * Bila disetujui, tabungan goal naik secara atomik (writeBatch).
 * Di dev mode, semuanya hanya menyentuh sandbox.
 */
export async function decideTx(
  tx: Tx,
  decision: Extract<TxStatus, "verified" | "rejected" | "manual_review">,
  admin: { email: string },
  adminNote?: string
): Promise<void> {
  const patch = {
    status: decision,
    verifiedAt: Date.now(),
    verifiedBy: admin.email,
    adminNote: adminNote || "",
  };

  if (isDevActive()) {
    devPut("transactions", tx.id, patch);
    if (decision === "verified" && tx.goalId) {
      const goals = await listGoals();
      const g = goals.find((x) => x.id === tx.goalId);
      devPut("goals", tx.goalId, {
        terkumpul: (g?.terkumpul ?? 0) + tx.amount,
      });
    }
    devPut("audit_logs", newId(), {
      action: `tx.${decision}`,
      detail: `${tx.amount} untuk "${tx.goalNama}" (sandbox)`,
      by: admin.email,
      at: Date.now(),
    });
    return;
  }

  const db = needDb();
  const batch = writeBatch(db);
  batch.update(doc(db, "transactions", tx.id), patch);
  if (decision === "verified" && tx.goalId) {
    batch.update(doc(db, "goals", tx.goalId), {
      terkumpul: increment(tx.amount),
    });
  }
  await batch.commit();

  await writeDoc("audit_logs", newId(), {
    action: `tx.${decision}`,
    detail: `${tx.amount} untuk "${tx.goalNama}"`,
    by: admin.email,
    at: Date.now(),
  });
}

/* ------------------------------------------------------------------ */
/* Payment proofs (base64, tanpa Firebase Storage)                     */
/* ------------------------------------------------------------------ */

export async function saveProof(
  proof: Omit<Proof, "id"> & { id?: string }
): Promise<string> {
  const id = proof.id || newId();
  const data: Proof = { ...proof, id };
  await writeDoc("payment_proofs", id, { ...data });
  return id;
}

export async function getProofByTx(txId: string): Promise<Proof | null> {
  if (isDevActive()) {
    const o = overlayFind(
      "payment_proofs",
      (d) => (d.txId as string) === txId
    );
    if (o) return o as unknown as Proof;
  }
  const db = needDb();
  const snap = await getDocs(
    query(collection(db, "payment_proofs"), where("txId", "==", txId), fsLimit(1))
  );
  if (snap.empty) return null;
  const d = snap.docs[0];
  return { id: d.id, ...(d.data() as object) } as unknown as Proof;
}

/* ------------------------------------------------------------------ */
/* Whitelist (siapa saja yang boleh login + daftar admin)              */
/* ------------------------------------------------------------------ */

export async function getWhitelistOnce(): Promise<Whitelist | null> {
  throwIfUnconfigured();
  const db = needDb();
  const snap = await getDoc(doc(db, "config", "whitelist"));
  return snap.exists()
    ? (snap.data() as Whitelist)
    : null;
}

/**
 * Bootstrap pertama: hanya super admin default boleh membuat dokumen
 * whitelist saat dokumen belum ada (dilindungi juga oleh firestore.rules).
 */
export async function bootstrapWhitelist(email: string): Promise<void> {
  throwIfUnconfigured();
  const em = lc(email);
  if (em !== SUPER_ADMIN_EMAIL) {
    throw new Error("Hanya super admin default yang bisa bootstrap");
  }
  const db = needDb();
  await setDoc(doc(db, "config", "whitelist"), {
    emails: [em],
    admins: [em],
    updatedAt: Date.now(),
  });
}

/** Simpan whitelist (di dev mode hanya menyentuh sandbox). */
export async function saveWhitelist(w: {
  emails: string[];
  admins: string[];
}): Promise<void> {
  await writeDoc("config", "whitelist", {
    emails: w.emails.map(lc),
    admins: w.admins.map(lc),
    updatedAt: Date.now(),
  });
}

/* ------------------------------------------------------------------ */
/* System config (dev mode switch) - selalu tulis nyata (force)         */
/* ------------------------------------------------------------------ */

export async function getSystemOnce(): Promise<SystemCfg | null> {
  return getCol<SystemCfg>("config", "system");
}

export async function setDevMode(
  v: boolean,
  by: string
): Promise<void> {
  await writeDoc(
    "config",
    "system",
    { devMode: v, updatedAt: Date.now(), updatedBy: by },
    { force: true }
  );
  await writeDoc(
    "audit_logs",
    newId(),
    {
      action: v ? "devmode.on" : "devmode.off",
      detail: v ? "Mode pengembangan diaktifkan" : "Mode pengembangan dimatikan",
      by,
      at: Date.now(),
    },
    { force: true }
  );
}

/* ------------------------------------------------------------------ */
/* Email API config (write-only: tidak bisa dibaca kembali)            */
/* ------------------------------------------------------------------ */

export async function saveEmailCfg(data: Omit<EmailCfg, "updatedAt">): Promise<void> {
  await writeDoc("config", "admin", {
    ...data,
    updatedAt: Date.now(),
  });
}

/* ------------------------------------------------------------------ */
/* Audit log                                                           */
/* ------------------------------------------------------------------ */

export async function listAudit(): Promise<AuditEntry[]> {
  return listCol<AuditEntry>("audit_logs", [orderBy("at", "desc"), fsLimit(50)]);
}

export async function logAudit(
  action: string,
  detail: string,
  by: string
): Promise<void> {
  await writeDoc("audit_logs", newId(), {
    action,
    detail,
    by,
    at: Date.now(),
  });
}
