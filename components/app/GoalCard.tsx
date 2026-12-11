"use client";

import { Flame } from "lucide-react";
import type { Goal } from "@/lib/types";
import { cn, rupiah } from "@/lib/utils";
import { ArtPiggy, ArtParty } from "@/components/fun/art";
import { Button } from "@/components/ui/Button";

export function GoalCard({
  goal,
  onNabung,
}: {
  goal: Goal;
  onNabung: (g: Goal) => void;
}) {
  const pct = goal.harga > 0 ? Math.min(100, Math.round((goal.terkumpul / goal.harga) * 100)) : 0;
  const reached = pct >= 100;

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white transition-transform duration-200 hover:-translate-y-0.5">
      {goal.gambar ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={goal.gambar}
          alt={goal.nama}
          loading="lazy"
          className="h-32 w-full object-cover"
        />
      ) : (
        <div className="flex h-32 w-full items-center justify-center bg-gradient-to-br from-emerald-100 via-teal-50 to-sky-100">
          {reached ? (
            <ArtParty className="h-20 w-20" />
          ) : (
            <ArtPiggy className="h-20 w-20" />
          )}
        </div>
      )}
      <div className="p-3.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 font-bold text-slate-800">{goal.nama}</h3>
          {reached ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-extrabold text-emerald-700">
              <Flame className="h-3 w-3" /> Tercapai
            </span>
          ) : null}
        </div>
        <p className="mt-0.5 text-xs text-slate-500">Target {rupiah(goal.harga)}</p>
        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={cn(
              "h-full rounded-full transition-all duration-500",
              reached
                ? "bg-gradient-to-r from-amber-400 to-orange-400"
                : "bg-gradient-to-r from-emerald-500 to-teal-400"
            )}
            style={{ width: `${Math.max(pct, 3)}%` }}
          />
        </div>
        <div className="mt-1.5 flex items-baseline justify-between">
          <span className="text-sm font-extrabold text-emerald-600">
            {rupiah(goal.terkumpul)}
          </span>
          <span className="text-xs font-semibold text-slate-400">{pct}%</span>
        </div>
        <Button
          variant={reached ? "outline" : "soft"}
          size="sm"
          className="mt-2.5 w-full"
          onClick={() => onNabung(goal)}
        >
          {reached ? "Tambah lagi" : "Nabung"}
        </Button>
      </div>
    </article>
  );
}
