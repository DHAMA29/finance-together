"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/context/AppProvider";
import { Button } from "@/components/ui/Button";
import { FunArtSvg } from "@/components/fun/art";
import { APP_NAME } from "@/lib/constants";
import { SUPER_ADMIN_EMAIL } from "@/lib/constants";

function Shell({
  art,
  title,
  desc,
  children,
}: {
  art: Parameters<typeof FunArtSvg>[0]["art"];
  title: string;
  desc?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-sm text-center animate-fade-up">
        <FunArtSvg art={art} className="mx-auto h-32 w-32" />
        <h1 className="mt-4 text-xl font-extrabold tracking-tight text-slate-800">
          {title}
        </h1>
        {desc ? (
          <p className="mt-2 text-sm leading-relaxed text-slate-500">{desc}</p>
        ) : null}
        {children ? <div className="mt-5">{children}</div> : null}
      </div>
    </div>
  );
}

export function SplashScreen() {
  return (
    <Shell art="wait" title="Menyiapkan Nabung yuks...">
      <div className="mx-auto h-1.5 w-24 overflow-hidden rounded-full bg-slate-200">
        <div className="h-full w-1/2 animate-[shimmer_1.2s_linear_infinite] rounded-full bg-emerald-400" />
      </div>
    </Shell>
  );
}

export function UnconfiguredScreen() {
  return (
    <Shell
      art="unconfigured"
      title="Konfigurasi belum lengkap"
      desc="Salin .env.local.example menjadi .env.local lalu isi kredensial Firebase, kemudian jalankan ulang server."
    >
      <pre className="mx-auto max-w-sm overflow-x-auto rounded-xl bg-slate-900 p-3 text-left text-[11px] leading-relaxed text-emerald-300">
{`NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=...`}
      </pre>
      <p className="mt-3 text-xs text-slate-400">
        Panduan lengkap ada di README.md
      </p>
    </Shell>
  );
}

export function DeniedScreen() {
  const { user, doSignOut } = useApp();
  return (
    <Shell
      art="denied"
      title="Akses belum diizinkan"
      desc={`Email ${user?.email || "-"} belum ada di daftar izin. Minta Super Admin menambahkan emailmu lewat Admin Panel > Akses.`}
    >
      <Button variant="outline" onClick={() => void doSignOut()}>
        Keluar
      </Button>
    </Shell>
  );
}

export function BootstrapScreen() {
  const { user, doBootstrap, doSignOut } = useApp();
  return (
    <Shell
      art="setup"
      title="Halo, Super Admin pertama!"
      desc={`Karena kamu login dengan ${SUPER_ADMIN_EMAIL}, kamu bisa menyiapkan daftar izin awal. Emailmu otomatis menjadi Super Admin.`}
    >
      <div className="flex flex-col gap-2">
        <Button onClick={() => void doBootstrap()}>Mulai setup awal</Button>
        <Button variant="ghost" onClick={() => void doSignOut()}>
          Keluar
        </Button>
      </div>
    </Shell>
  );
}

export function MaintenanceScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md text-center animate-fade-up">
        <FunArtSvg art="maintenance" className="mx-auto h-40 w-40" />
        <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-slate-800">
          Maaf, sedang maintenance
        </h1>
        <p className="mt-2.5 leading-relaxed text-slate-500">
          {APP_NAME} sedang diperbarui sebentar ya. Semua perubahan admin saat ini
          hanya uji coba dan tidak mengubah data asli. Coba lagi nanti, terima kasih
          atas kesabarannya.
        </p>
        <Button className="mt-6" onClick={() => window.location.reload()}>
          Coba lagi
        </Button>
      </div>
    </div>
  );
}

/** Gate utama semua halaman yang butuh login + whitelist + maintenance. */
export function RequireAccess({ children }: { children: ReactNode }) {
  const { access, user, devMode, isAdmin } = useApp();
  const router = useRouter();

  useEffect(() => {
    if (!user && access !== "loading" && access !== "unconfigured") {
      router.replace("/login");
    }
  }, [user, access, router]);

  if (access === "unconfigured") return <UnconfiguredScreen />;
  if (access === "loading" || !user) return <SplashScreen />;
  if (access === "denied") return <DeniedScreen />;
  if (access === "bootstrap") return <BootstrapScreen />;
  if (devMode && !isAdmin) return <MaintenanceScreen />;
  return <>{children}</>;
}

/** Gate khusus admin. */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const { isAdmin } = useApp();
  if (!isAdmin) {
    return (
      <Shell
        art="denied"
        title="Khusus Admin"
        desc="Halaman ini hanya bisa dibuka oleh admin grup."
      />
    );
  }
  return <>{children}</>;
}
