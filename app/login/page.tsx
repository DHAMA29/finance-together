"use client";

import { ShieldCheck, Users, Zap } from "lucide-react";
import { useApp } from "@/context/AppProvider";
import { APP_NAME, APP_TAGLINE } from "@/lib/constants";
import { Button, Spinner } from "@/components/ui/Button";
import {
  BootstrapScreen,
  DeniedScreen,
  UnconfiguredScreen,
} from "@/components/layout/gates";
import { ArtPiggy } from "@/components/fun/art";
import { firebaseConfigured } from "@/lib/firebase";

const FEATURES = [
  { icon: Users, title: "Nabung bareng", desc: "Satu goal, dikejar rame-rame" },
  { icon: ShieldCheck, title: "Aman & privat", desc: "Hanya anggota grup yang bisa masuk" },
  { icon: Zap, title: "Ringan & cepat", desc: "Tipis di kuota, smooth di jari" },
];

export default function LoginPage() {
  const { access, user, doSignIn } = useApp();

  if (access === "unconfigured") return <UnconfiguredScreen />;
  if (access === "bootstrap") return <BootstrapScreen />;
  if (access === "denied") return <DeniedScreen />;

  // Sudah login & lolos whitelist: dashboard yang mengurus redirect.
  if (user && access === "ok") {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <Spinner className="h-6 w-6 text-emerald-500" />
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col-reverse items-center justify-center gap-8 px-4 py-10 md:flex-row md:gap-14 md:px-8">
      {/* Brand & nilai produk */}
      <section className="max-w-md text-center md:text-left animate-fade-up">
        <div className="mb-4 flex items-center justify-center gap-2 md:justify-start">
          <ArtPiggy className="h-14 w-14 anim-floaty" />
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-800 md:text-4xl">
            {APP_NAME}
          </h1>
        </div>
        <p className="text-base leading-relaxed text-slate-500 md:text-lg">
          {APP_TAGLINE}. Buat goals bareng teman satu grup, setor sesuai kemampuan,
          dan pantau progresnya naik terus sampai tercapai.
        </p>
        <ul className="mt-6 space-y-3">
          {FEATURES.map((f) => (
            <li key={f.title} className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
                <f.icon className="h-4.5 w-4.5" />
              </span>
              <span className="text-left">
                <span className="block text-sm font-bold text-slate-700">{f.title}</span>
                <span className="block text-xs text-slate-400">{f.desc}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Kartu login */}
      <section className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 animate-pop">
        <div className="text-center">
          <h2 className="text-xl font-extrabold text-slate-800">Masuk yuk!</h2>
          <p className="mt-1 text-sm text-slate-500">
            Cukup satu klik pakai akun Google-mu.
          </p>
        </div>
        <Button
          className="mt-5 w-full"
          size="lg"
          disabled={!firebaseConfigured}
          onClick={() => void doSignIn().catch(() => undefined)}
        >
          <GoogleIcon />
          Masuk dengan Google
        </Button>
        <p className="mt-4 text-center text-xs leading-relaxed text-slate-400">
          Hanya email yang ada di daftar izin grup yang bisa masuk. Tidak punya
          akses? Hubungi admin grupmu.
        </p>
      </section>
    </main>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" aria-hidden="true">
      <path
        fill="#fff"
        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z"
      />
      <path
        fill="#fff"
        d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.9-3a7.2 7.2 0 0 1-10.7-3.8H1.3v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#fff"
        d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8l4-3.1z"
      />
      <path
        fill="#fff"
        d="M12 4.8c1.8 0 3.4.6 4.6 1.8l3.5-3.5A12 12 0 0 0 1.3 6.6l4 3.1A7.2 7.2 0 0 1 12 4.8z"
      />
    </svg>
  );
}
