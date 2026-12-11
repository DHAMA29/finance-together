"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronDown, Clock3 } from "lucide-react";
import { useApp } from "@/context/AppProvider";
import { getProofByTx, listMyTx } from "@/lib/db";
import { STATUS_META } from "@/lib/constants";
import { cn, rupiah, timeAgo } from "@/lib/utils";
import type { Proof, Tx, TxStatus } from "@/lib/types";
import { StatusChip, Chip } from "@/components/ui/Badge";
import { FunArtSvg } from "@/components/fun/art";

type Filter = "all" | TxStatus;

const FILTERS: Array<{ id: Filter; label: string }> = [
  { id: "all", label: "Semua" },
  { id: "waiting_verification", label: "Menunggu" },
  { id: "verified", label: "Terverifikasi" },
  { id: "rejected", label: "Ditolak" },
];

export default function HistoryPage() {
  const { user } = useApp();
  const [txs, setTxs] = useState<Tx[] | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [proofs, setProofs] = useState<Record<string, Proof | null>>({});

  const load = useCallback(() => {
    if (!user) return;
    listMyTx(user.uid)
      .then(setTxs)
      .catch(() => setTxs([]));
  }, [user]);

  useEffect(load, [load]);
  useEffect(() => {
    const h = () => load();
    window.addEventListener("tf:refresh", h);
    return () => window.removeEventListener("tf:refresh", h);
  }, [load]);

  // Ambil bukti saat baris dibuka (lazy, hemat bandwidth)
  useEffect(() => {
    if (!expanded) return;
    const tx = txs?.find((t) => t.id === expanded);
    if (!tx || proofs[tx.id] !== undefined) return;
    getProofByTx(tx.id)
      .then((p) => setProofs((prev) => ({ ...prev, [tx.id]: p })))
      .catch(() => setProofs((prev) => ({ ...prev, [tx.id]: null })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expanded, txs]);

  const shown = (txs || []).filter((t) => filter === "all" || t.status === filter);

  return (
    <div className="mx-auto max-w-3xl animate-fade-up">
      <h1 className="text-xl font-extrabold tracking-tight text-slate-800 md:text-2xl">
        Riwayat nabung
      </h1>
      <p className="mt-0.5 text-sm text-slate-500">
        Semua setoranku dan status verifikasinya.
      </p>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {FILTERS.map((f) => (
          <Chip
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={cn(
              filter === f.id
                ? "bg-emerald-500 text-white"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
            )}
          >
            {f.label}
          </Chip>
        ))}
      </div>

      <div className="mt-4 rounded-2xl border border-slate-200 bg-white">
        {txs === null ? (
          <div className="space-y-3 p-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="skeleton h-14 rounded-xl" />
            ))}
          </div>
        ) : shown.length === 0 ? (
          <div className="py-10 text-center">
            <FunArtSvg art="empty" className="mx-auto h-24 w-24" />
            <p className="mt-2 text-sm font-bold text-slate-600">
              Belum ada transaksi di sini
            </p>
            <p className="text-xs text-slate-400">
              Tekan tombol Nabung yuk! di bawah untuk mulai setor.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {shown.map((t) => {
              const meta = STATUS_META[t.status];
              const isOpen = expanded === t.id;
              return (
                <li key={t.id}>
                  <button
                    onClick={() => setExpanded(isOpen ? null : t.id)}
                    className="flex w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-slate-50"
                  >
                    <span
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
                        meta.chip
                      )}
                    >
                      <Clock3 className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold text-slate-700">
                        {t.goalNama}
                      </span>
                      <span className="block text-xs text-slate-400">
                        {rupiah(t.amount)} - {timeAgo(t.createdAt)}
                      </span>
                    </span>
                    <StatusChip status={t.status} className="hidden sm:inline-flex" />
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200",
                        isOpen && "rotate-180"
                      )}
                    />
                  </button>
                  {isOpen ? (
                    <div className="border-t border-slate-100 bg-slate-50/60 px-4 py-4 animate-fade">
                      <p className="text-xs leading-relaxed text-slate-500">
                        {meta.desc}
                      </p>
                      {t.adminNote ? (
                        <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                          <b>Catatan admin:</b> {t.adminNote}
                        </p>
                      ) : null}
                      <div className="mt-3">
                        {proofs[t.id] === undefined ? (
                          <div className="skeleton h-40 w-full rounded-xl" />
                        ) : proofs[t.id] ? (
                          <figure>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={proofs[t.id]!.imageBase64}
                              alt="Bukti transfer"
                              loading="lazy"
                              className="max-h-64 rounded-xl border border-slate-200 object-contain"
                            />
                            <figcaption className="mt-1 text-[11px] text-slate-400">
                              Bukti transfer ({Math.round(proofs[t.id]!.sizeBytes / 1024)} KB)
                            </figcaption>
                          </figure>
                        ) : (
                          <p className="text-xs text-slate-400">
                            Bukti tidak ditemukan.
                          </p>
                        )}
                      </div>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
