"use client";

import { useState } from "react";
import { RequireAccess } from "@/components/layout/gates";
import { TopBar, DevStrip } from "@/components/layout/TopBar";
import { ContributeModal } from "@/components/app/ContributeModal";
import { FloatingNabung } from "@/components/app/FloatingNabung";
import { useApp } from "@/context/AppProvider";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <RequireAccess>
      <Inner>{children}</Inner>
    </RequireAccess>
  );
}

function Inner({ children }: { children: React.ReactNode }) {
  const [contribOpen, setContribOpen] = useState(false);
  const { devMode, isAdmin } = useApp();
  return (
    <div className="min-h-screen">
      <TopBar />
      {devMode && isAdmin ? <DevStrip /> : null}
      <main className="mx-auto w-full max-w-[1600px] px-3 pb-32 pt-4 md:px-6 md:pb-28">
        {children}
      </main>
      <FloatingNabung onOpen={() => setContribOpen(true)} />
      <ContributeModal
        open={contribOpen}
        onClose={() => setContribOpen(false)}
        onDone={() => {
          window.dispatchEvent(new CustomEvent("tf:refresh"));
        }}
      />
    </div>
  );
}
