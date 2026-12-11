"use client";

import { STATUS_META } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { TxStatus } from "@/lib/types";

export function StatusChip({ status, className }: { status: TxStatus; className?: string }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold",
        meta.chip,
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} />
      {meta.label}
    </span>
  );
}

export function Chip({
  children,
  className,
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  const Comp = onClick ? "button" : "span";
  return (
    <Comp
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-bold",
        onClick && "transition-transform active:scale-95",
        className
      )}
    >
      {children}
    </Comp>
  );
}

export function Toggle({
  on,
  onChange,
  disabled,
  tone = "emerald",
}: {
  on: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  tone?: "emerald" | "amber";
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className={cn(
        "relative h-8 w-14 shrink-0 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-40",
        on
          ? tone === "amber"
            ? "bg-amber-400"
            : "bg-emerald-500"
          : "bg-slate-300"
      )}
    >
      <span
        className={cn(
          "absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all duration-200",
          on ? "left-7" : "left-1"
        )}
      />
    </button>
  );
}
