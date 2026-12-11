"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { firebaseConfigured, getAuthInstance, getDb } from "@/lib/firebase";
import { SUPER_ADMIN_EMAIL } from "@/lib/constants";
import { setDevActive } from "@/lib/devmode";
import { bootstrapWhitelist, ensureUserDoc } from "@/lib/db";
import { lc } from "@/lib/utils";
import type { SystemCfg, Whitelist } from "@/lib/types";

export type Access =
  | "loading"
  | "unconfigured"
  | "ok"
  | "denied"
  | "bootstrap";

export type ToastType = "success" | "error" | "info";

export interface ToastItem {
  id: number;
  type: ToastType;
  title: string;
  msg?: string;
}

interface AppContextValue {
  user: User | null;
  access: Access;
  isAdmin: boolean;
  devMode: boolean;
  maintenance: boolean;
  whitelist: Whitelist | null;
  toasts: ToastItem[];
  addToast: (t: { type: ToastType; title: string; msg?: string }) => void;
  dismissToast: (id: number) => void;
  doBootstrap: () => Promise<void>;
  doSignIn: () => Promise<void>;
  doSignOut: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp harus dipakai di dalam AppProvider");
  return ctx;
}

let toastSeq = 1;

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [access, setAccess] = useState<Access>("loading");
  const [isAdmin, setIsAdmin] = useState(false);
  const [devMode, setDevMode] = useState(false);
  const [whitelist, setWhitelist] = useState<Whitelist | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastTimer = useRef<Record<number, ReturnType<typeof setTimeout>>>({});

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    if (toastTimer.current[id]) {
      clearTimeout(toastTimer.current[id]);
      delete toastTimer.current[id];
    }
  }, []);

  const addToast = useCallback(
    (t: { type: ToastType; title: string; msg?: string }) => {
      const id = toastSeq++;
      setToasts((prev) => [...prev.slice(-3), { id, ...t }]);
      toastTimer.current[id] = setTimeout(() => {
        setToasts((prev) => prev.filter((x) => x.id !== id));
        delete toastTimer.current[id];
      }, 3400);
    },
    []
  );

  // 1) Auth state
  useEffect(() => {
    if (!firebaseConfigured) {
      setAccess("unconfigured");
      setAuthLoading(false);
      return;
    }
    const un = onAuthStateChanged(getAuthInstance(), (u) => {
      setUser(u);
      setAuthLoading(false);
    });
    return () => un();
  }, []);

  // 2) Subscriptions: whitelist + system config (hanya bila login)
  useEffect(() => {
    if (!user || !firebaseConfigured) return;
    const email = lc(user.email || "");

    ensureUserDoc({
      uid: user.uid,
      email: user.email || "",
      displayName: user.displayName,
      photoURL: user.photoURL,
    }).catch(() => {
      /* non-fatal */
    });

    const wlUn = onSnapshot(
      doc(getDb(), "config", "whitelist"),
      (snap) => {
        if (!snap.exists()) {
          setWhitelist(null);
          setIsAdmin(false);
          setAccess(email === SUPER_ADMIN_EMAIL ? "bootstrap" : "denied");
          return;
        }
        const w = snap.data() as Whitelist;
        setWhitelist(w);
        const emails = (w.emails || []).map(lc);
        const admins = (w.admins || []).map(lc);
        if (emails.includes(email)) {
          setAccess("ok");
          setIsAdmin(admins.includes(email));
        } else {
          setAccess("denied");
          setIsAdmin(false);
        }
      },
      () => {
        setAccess("denied");
      }
    );

    const sysUn = onSnapshot(
      doc(getDb(), "config", "system"),
      (snap) => {
        const d = snap.exists() ? (snap.data() as SystemCfg) : null;
        setDevMode(Boolean(d?.devMode));
      },
      () => {
        /* baca system gagal: biarkan default false */
      }
    );

    return () => {
      wlUn();
      sysUn();
    };
  }, [user]);

  // 3) Sinkronkan engine sandbox dev-mode
  useEffect(() => {
    setDevActive(devMode && isAdmin);
  }, [devMode, isAdmin]);

  const doBootstrap = useCallback(async () => {
    if (!user?.email) return;
    await bootstrapWhitelist(user.email);
    // onSnapshot akan otomatis memperbarui access menjadi "ok"
  }, [user]);

  const doSignIn = useCallback(async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    await signInWithPopup(getAuthInstance(), provider);
    // onAuthStateChanged + onSnapshot melanjutkan sisanya
  }, []);

  const doSignOut = useCallback(async () => {
    await signOut(getAuthInstance());
    setUser(null);
    setWhitelist(null);
    setIsAdmin(false);
    setDevMode(false);
    setDevActive(false);
    setAccess("loading");
    setAuthLoading(false);
  }, []);

  const maintenance = access === "ok" && devMode && !isAdmin;

  const value: AppContextValue = {
    user,
    access,
    isAdmin,
    devMode,
    maintenance,
    whitelist,
    toasts,
    addToast,
    dismissToast,
    doBootstrap,
    doSignIn,
    doSignOut,
  };

  return (
    <AppContext.Provider value={value}>
      {children}
      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
    </AppContext.Provider>
  );
}

function ToastViewport({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: number) => void;
}) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[70] flex flex-col items-center gap-2 px-4 md:bottom-8">
      {toasts.map((t) => (
        <button
          key={t.id}
          onClick={() => onDismiss(t.id)}
          className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left shadow-lg shadow-slate-900/5 animate-pop"
        >
          <span
            className={
              "mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full " +
              (t.type === "success"
                ? "bg-emerald-500"
                : t.type === "error"
                  ? "bg-rose-500"
                  : "bg-sky-500")
            }
          />
          <span className="min-w-0">
            <span className="block text-sm font-bold text-slate-800">
              {t.title}
            </span>
            {t.msg ? (
              <span className="block text-xs text-slate-500">{t.msg}</span>
            ) : null}
          </span>
        </button>
      ))}
    </div>
  );
}

/** Auth loading tidak pernah boleh menghalangi render SSR/hidrasi awal. */
export function useAuthReady(): boolean {
  const { access } = useApp();
  return access !== "loading";
}
