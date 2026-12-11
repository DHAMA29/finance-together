"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Target } from "lucide-react";
import { useApp } from "@/context/AppProvider";
import { listGoals, listMyTx } from "@/lib/db";
import { firstName, rupiah, timeAgo } from "@/lib/utils";
import type { Goal, Tx } from "@/lib/types";
import { GoalCard } from "@/components/app/GoalCard";
import { ContributeModal } from "@/components/app/ContributeModal";
import { FunArtSvg } from "@/components/fun/art";
import { Button } from "@/components/ui/Button";
import { STATUS_META } from "@/lib/constants";
import { cn } from "@/lib/utils";

export default function DashboardPage() {
  const { user, isAdmin } = useApp();
  const [goals, setGoals] = useState<Goal[] | null>(null);
  const [myTx, setMyTx] = useState<Tx[]>([]);
  const [preset, setPreset] = useState<Goal | null>(null);
  const [open, setOpen] = useState(false);

  const load = useCallback(() => {
    if (!user) return;
    Promise.all([listGoals(), listMyTx(user.uid)])
      .then(([g, t]) => {
        setGoals(g);
        setMyTx(t);
      })
      .catch(() => setGoals([]));
  }, [user]);

  useEffect(load, [load]);

  useEffect(() => {
    const h = () => load();
    window.addEventListener("tf:refresh", h);
    return () => window.removeEventListener("tf:refresh", h);
  }, [load]);

  const totalTerkumpul = (goals || []).reduce((s, g) => s + (g.terkumpul || 0), 0);
  const totalNabungku = myTx
    .filter((t) => t.status === "verified")
    .reduce((s, t) => s + t.amount, 0);
  const lastTx = myTx[0];

  return (
    <div className="animate-fade-up">
      {/* Sapaan + statistik ringkas */}
      <section className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-800 md:text-2xl">
            Halo, {firstName(user?.displayName)}!
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Semangat nabung bareng hari ini ya.
          </p>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
          <Stat label="Total tabungan" value={rupiah(totalTerkumpul)} />
          <Stat label="Goals aktif" value={String(goals?.length ?? 0)} />
          <Stat label="Nabungmu" value={rupiah(totalNabungku)} />
        </div>
      </section>

      {lastTx ? (
        <p className="mt-2 text-xs text-slate-400">
          Terakhir: {rupiah(lastTx.amount)} ke &quot;{lastTx.goalNama}&quot; -{" "}
          {STATUS_META[lastTx.status].label.toLowerCase()} {timeAgo(lastTx.createdAt)}
        </p>
      ) : null}

      {/* Modal nabung langsung dari kartu goal */}
      <ContributeModal
        open={open}
        onClose={() => setOpen(false)}
        presetGoal={preset}
        onDone={load}
      />

      {/* Daftar goals */}
      <section className="mt-5">
        {goals === null ? (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="overflow-hidden rounded-2xl border border-slate-200">
                <div className="skeleton h-32" />
                <div className="space-y-2 p-3.5">
                  <div className="skeleton h-4 w-3/4 rounded" />
                  <div className="skeleton h-2 rounded" />
                  <div className="skeleton h-7 rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        ) : goals.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 py-10 text-center">
            <FunArtSvg art="empty" className="mx-auto h-28 w-28" />
            <h2 className="mt-3 text-lg font-extrabold text-slate-800">
              Belum ada goals
            </h2>
            <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-slate-500">
              {isAdmin
                ? "Yuk tambahkan goals pertama: nama, harga, dan gambarnya. Anggota grup langsung bisa mulai nabung."
                : "Admin grup belum menambahkan goals. Tenang, nanti muncul di sini otomatis."}
            </p>
            {isAdmin ? (
              <Button className="mt-4" onClick={() => (window.location.href = "/admin")}>
                <Plus className="h-4 w-4" /> Tambah goals
              </Button>
            ) : null}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {goals.map((g) => (
              <GoalCard
                key={g.id}
                goal={g}
                onNabung={(x) => {
                  setPreset(x);
                  setOpen(true);
                }}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <span className="inline-flex flex-col">
      <span className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
        {label}
      </span>
      <span className={cn("font-extrabold text-slate-700")}>{value}</span>
    </span>
  );
}
