"use client";

import { Plus } from "lucide-react";
import { useApp } from "@/context/AppProvider";
import { cn } from "@/lib/utils";

/**
 * Quick Contribution: tombol mengambang di tengah-bawah layar,
 * di semua perangkat (mobile & desktop). Berubah amber saat dev mode.
 */
export function FloatingNabung({ onOpen }: { onOpen: () => void }) {
  const { devMode, isAdmin } = useApp();
  const dev = devMode && isAdmin;
  return (
    <button
      onClick={onOpen}
      className={cn(
        "fixed bottom-5 left-1/2 z-40 flex h-[52px] -translate-x-1/2 items-center gap-2 rounded-full px-7 text-sm font-extrabold text-white shadow-lg transition-all duration-200 hover:brightness-105 active:scale-95",
        dev
          ? "bg-amber-500 shadow-amber-500/30"
          : "bg-gradient-to-r from-emerald-500 to-teal-500 shadow-emerald-500/30"
      )}
    >
      <Plus className={cn("h-5 w-5", dev && "text-amber-950")} />
      <span className={dev ? "text-amber-950" : ""}>
        {dev ? "Nabung (sandbox)" : "Nabung yuk!"}
      </span>
    </button>
  );
}
