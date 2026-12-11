"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, LogOut, ReceiptText, ShieldCheck } from "lucide-react";
import { useApp } from "@/context/AppProvider";
import { APP_NAME } from "@/lib/constants";
import { cn, initials } from "@/lib/utils";
import { ArtPiggy } from "@/components/fun/art";

function NavLink({
  href,
  icon: Icon,
  label,
}: {
  href: string;
  icon: typeof LayoutDashboard;
  label: string;
}) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(href + "/");
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition-colors",
        active
          ? "bg-emerald-100 text-emerald-800"
          : "text-slate-500 hover:bg-slate-100 hover:text-slate-700"
      )}
    >
      <Icon className="h-4 w-4" />
      {label}
    </Link>
  );
}

export function Avatar({
  url,
  name,
  className = "h-9 w-9",
}: {
  url?: string | null;
  name?: string | null;
  className?: string;
}) {
  if (url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={url}
        alt={name || "Foto profil"}
        referrerPolicy="no-referrer"
        className={cn("rounded-full object-cover", className)}
      />
    );
  }
  return (
    <span
      className={cn(
        "flex items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 text-sm font-extrabold text-white",
        className
      )}
    >
      {initials(name)}
    </span>
  );
}

/**
 * TopBar.
 * Mobile: HANYA logo "Nabung yuks" di kiri + avatar bulat di kanan.
 * Desktop: logo + navigasi lengkap + badge DEV + avatar.
 */
export function TopBar() {
  const { user, isAdmin, devMode, doSignOut } = useApp();
  const [menu, setMenu] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-[1600px] items-center justify-between gap-3 px-3 md:px-6">
        {/* Kiri: logo */}
        <Link href="/dashboard" className="flex shrink-0 items-center gap-2">
          <ArtPiggy className="h-8 w-8" />
          <span className="text-lg font-extrabold tracking-tight text-slate-800">
            {APP_NAME}
          </span>
        </Link>

        {/* Tengah: navigasi desktop */}
        <nav className="hidden items-center gap-1 md:flex">
          <NavLink href="/dashboard" icon={LayoutDashboard} label="Dashboard" />
          <NavLink href="/history" icon={ReceiptText} label="Riwayat" />
          {isAdmin ? (
            <NavLink href="/admin" icon={ShieldCheck} label="Admin" />
          ) : null}
        </nav>

        {/* Kanan: hanya avatar (mobile), badge DEV + avatar (desktop) */}
        <div className="flex items-center gap-2.5">
          {devMode && isAdmin ? (
            <span className="hidden rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-extrabold tracking-wide text-amber-800 md:inline-flex">
              DEV MODE
            </span>
          ) : null}
          <div className="relative">
            <button
              onClick={() => setMenu((v) => !v)}
              aria-label="Menu profil"
              className="rounded-full ring-2 ring-emerald-200 transition-all hover:ring-emerald-400 active:scale-95"
            >
              <Avatar
                url={user?.photoURL}
                name={user?.displayName || user?.email}
                className="h-9 w-9"
              />
            </button>
            {menu ? (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setMenu(false)}
                  aria-hidden="true"
                />
                <div className="absolute right-0 top-11 z-50 w-60 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl shadow-slate-900/10 animate-pop">
                  <p className="truncate text-sm font-bold text-slate-800">
                    {user?.displayName || "Pengguna"}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-slate-500">
                    {user?.email}
                  </p>
                  <span
                    className={cn(
                      "mt-2 inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold",
                      isAdmin
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-slate-100 text-slate-600"
                    )}
                  >
                    {isAdmin ? "Admin" : "Anggota"}
                  </span>
                  <div className="mt-3 border-t border-slate-100 pt-2">
                    <button
                      onClick={() => {
                        setMenu(false);
                        void doSignOut();
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      <LogOut className="h-4 w-4" />
                      Keluar
                    </button>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}

/** Strip peringatan dev mode aktif (di bawah TopBar). */
export function DevStrip() {
  return (
    <div className="dev-strip px-4 py-1.5 text-center text-[11px] font-extrabold uppercase tracking-wider text-amber-950">
      Mode pengembangan aktif - perubahanmu hanya tersimpan di perangkat ini
    </div>
  );
}
