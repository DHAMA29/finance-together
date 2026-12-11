"use client";

import { RequireAccess, RequireAdmin } from "@/components/layout/gates";
import { TopBar, DevStrip } from "@/components/layout/TopBar";
import { useApp } from "@/context/AppProvider";
import { UserRoundCog } from "lucide-react";

export default function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <RequireAccess>
      <RequireAdmin>
        <AdminInner>{children}</AdminInner>
      </RequireAdmin>
    </RequireAccess>
  );
}

function AdminInner({ children }: { children: React.ReactNode }) {
  const { devMode } = useApp();
  return (
    <div className="min-h-screen">
      <TopBar />
      {devMode ? <DevStrip /> : null}
      <main className="mx-auto w-full max-w-[1600px] px-3 py-5 md:px-6">{children}</main>
      <div className="pb-10 text-center text-[11px] text-slate-300">
        <UserRoundCog className="mx-auto mb-1 h-4 w-4" />
        Admin Panel
      </div>
    </div>
  );
}
