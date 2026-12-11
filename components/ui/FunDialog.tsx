"use client";

import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { FunArtSvg, type FunArt } from "@/components/fun/art";

interface FunDialogProps {
  open: boolean;
  onClose?: () => void;
  art: FunArt;
  title: string;
  message?: string;
  children?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

/**
 * Dialog dengan ilustrasi SVG lucu namun tetap clean.
 * Animasi hanya transform/opacity: ringan & halus di semua perangkat.
 */
export function FunDialog({
  open,
  onClose,
  art,
  title,
  message,
  children,
  actions,
  className,
}: FunDialogProps) {
  useEffect(() => {
    if (!open || !onClose) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const dismissable = Boolean(onClose);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/45 p-4 animate-fade"
      onClick={dismissable ? onClose : undefined}
      role="dialog"
      aria-modal="true"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "relative w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl shadow-slate-900/10 animate-pop",
          className
        )}
      >
        {dismissable ? (
          <button
            onClick={onClose}
            aria-label="Tutup"
            className="absolute right-3 top-3 rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
        <FunArtSvg art={art} className="mx-auto h-28 w-28" />
        <h3 className="mt-3 text-lg font-extrabold tracking-tight text-slate-800">
          {title}
        </h3>
        {message ? (
          <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{message}</p>
        ) : null}
        {children}
        {actions ? <div className="mt-5 flex flex-col gap-2">{actions}</div> : null}
      </div>
    </div>
  );
}
