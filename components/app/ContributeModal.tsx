"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ImageIcon, Upload } from "lucide-react";
import { useApp } from "@/context/AppProvider";
import { createTx, getPayment, saveProof } from "@/lib/db";
import { compressImageFile, dataUrlBytes, kb } from "@/lib/image-compress";
import {
  PRESET_AMOUNTS,
  PROOF_HARD_LIMIT,
  PROOF_MAX_KB,
} from "@/lib/constants";
import { newId } from "@/lib/utils";
import { cn, rupiah } from "@/lib/utils";
import type { Goal, PaymentCfg } from "@/lib/types";
import { Button, Spinner } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Chip } from "@/components/ui/Badge";
import { FunDialog } from "@/components/ui/FunDialog";
import { ArtPiggy } from "@/components/fun/art";

interface Props {
  open: boolean;
  onClose: () => void;
  presetGoal?: Goal | null;
  onDone: () => void;
}

/** Alur nabung 3 langkah: pilih goal -> nominal (+QRIS) -> unggah bukti. */
export function ContributeModal({ open, onClose, presetGoal, onDone }: Props) {
  const { user, addToast } = useApp();
  const [step, setStep] = useState(1);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [goal, setGoal] = useState<Goal | null>(null);
  const [amount, setAmount] = useState("");
  const [payment, setPayment] = useState<PaymentCfg | null>(null);
  const [proof, setProof] = useState<{ dataUrl: string; sizeBytes: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [success, setSuccess] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      setStep(presetGoal ? 2 : 1);
      setProof(null);
      setSuccess(false);
      return;
    }
    setLoadingData(true);
    Promise.all([import("@/lib/db").then((m) => m.listGoals()), getPayment()])
      .then(([g, p]) => {
        setGoals(g);
        setPayment(p);
        if (presetGoal) {
          const found = g.find((x) => x.id === presetGoal.id) || presetGoal;
          setGoal(found);
          setStep(2);
        } else {
          setGoal(null);
          setStep(1);
        }
      })
      .catch(() => addToast({ type: "error", title: "Gagal memuat data" }))
      .finally(() => setLoadingData(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, presetGoal]);

  const amountNum = Number((amount || "").replace(/[^\d]/g, ""));

  async function handleFile(file: File) {
    try {
      setBusy(true);
      const img = await compressImageFile(file, 1280, PROOF_MAX_KB);
      const bytes = dataUrlBytes(img.dataUrl);
      if (bytes >= PROOF_HARD_LIMIT) {
        addToast({
          type: "error",
          title: "Gambar masih terlalu besar",
          msg: "Coba gambar yang lebih kecil atau jelas ya.",
        });
        return;
      }
      setProof({ dataUrl: img.dataUrl, sizeBytes: bytes });
    } catch {
      addToast({ type: "error", title: "Gagal mengompres gambar" });
    } finally {
      setBusy(false);
    }
  }

  async function submit() {
    if (!user || !goal) return;
    if (amountNum < 1000) {
      addToast({ type: "error", title: "Nominal minimal Rp 1.000" });
      return;
    }
    if (!proof) {
      addToast({ type: "error", title: "Unggah bukti transfer dulu ya" });
      return;
    }
    setBusy(true);
    try {
      // Buat ID transaksi lebih dulu supaya bukti & transaksi terhubung
      // tanpa perlu update dokumen (aman terhadap firestore.rules).
      const txId = newId();
      const proofId = await saveProof({
        txId,
        imageBase64: proof.dataUrl,
        mime: proof.dataUrl.slice(5, proof.dataUrl.indexOf(";")) || "image/webp",
        sizeBytes: proof.sizeBytes,
        uploadedBy: user.uid,
        createdAt: Date.now(),
      });
      await createTx({
        id: txId,
        goalId: goal.id,
        goalNama: goal.nama,
        amount: amountNum,
        user: { uid: user.uid, email: user.email || "", displayName: user.displayName },
        proofId,
      });
      setSuccess(true);
      onDone();
    } catch {
      addToast({
        type: "error",
        title: "Gagal mengirim",
        msg: "Periksa koneksi lalu coba lagi ya.",
      });
    } finally {
      setBusy(false);
    }
  }

  if (!open) return null;

  if (success) {
    return (
      <FunDialog
        open
        art="success"
        title="Nabung berhasil dicatat!"
        message={`Rp ${amountNum.toLocaleString("id-ID")} untuk "${goal?.nama}" masuk antrean verifikasi admin. Cek statusnya di menu Riwayat ya.`}
        actions={
          <Button
            onClick={() => {
              setSuccess(false);
              onClose();
            }}
          >
            Mantap, siap!
          </Button>
        }
      />
    );
  }

  return (
    <div
      className="fixed inset-0 z-[55] flex items-end justify-center bg-slate-900/45 p-0 sm:items-center sm:p-4 animate-fade"
      onClick={busy ? undefined : onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl animate-pop"
      >
        {/* Header */}
        <div className="mb-4 flex items-center gap-2.5">
          {step > 1 ? (
            <button
              onClick={() => setStep(step - 1)}
              className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100"
              aria-label="Kembali"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          ) : null}
          <div>
            <h3 className="text-base font-extrabold text-slate-800">
              {step === 1 ? "Nabung ke goal mana?" : step === 2 ? "Berapa nominalnya?" : "Unggah bukti transfer"}
            </h3>
            <p className="text-xs text-slate-400">Langkah {step} dari 3</p>
          </div>
        </div>

        {loadingData ? (
          <div className="flex justify-center py-10">
            <Spinner className="h-6 w-6 text-emerald-500" />
          </div>
        ) : step === 1 ? (
          /* STEP 1: pilih goal */
          goals.length === 0 ? (
            <div className="py-6 text-center">
              <ArtPiggy className="mx-auto h-20 w-20 opacity-80" />
              <p className="mt-3 text-sm text-slate-500">
                Belum ada goals. Admin bisa menambahkan goal lewat Admin Panel.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {goals.map((g) => (
                <button
                  key={g.id}
                  onClick={() => {
                    setGoal(g);
                    setStep(2);
                  }}
                  className="flex flex-col items-start rounded-xl border border-slate-200 p-3 text-left hover:border-emerald-400 hover:bg-emerald-50/50 active:scale-[0.98]"
                >
                  <span className="line-clamp-2 text-sm font-bold text-slate-700">
                    {g.nama}
                  </span>
                  <span className="mt-1 text-[11px] text-slate-400">
                    {rupiah(g.harga)}
                  </span>
                </button>
              ))}
            </div>
          )
        ) : step === 2 ? (
          /* STEP 2: nominal */
          <div>
            <p className="mb-2 text-xs font-bold text-emerald-700">
              Goal: {goal?.nama}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_AMOUNTS.map((a) => (
                <Chip
                  key={a}
                  onClick={() => setAmount(String(a))}
                  className={cn(
                    amountNum === a
                      ? "bg-emerald-500 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  )}
                >
                  {rupiah(a)}
                </Chip>
              ))}
            </div>
            <Input
              className="mt-3"
              inputMode="numeric"
              placeholder="Atau tulis nominal sendiri, contoh: 75000"
              value={amount ? Number(amount.replace(/[^\d]/g, "")).toLocaleString("id-ID") : ""}
              onChange={(e) => setAmount(e.target.value)}
            />
            {payment?.qrisImage ? (
              <div className="mt-3 rounded-xl border border-slate-200 p-3 text-center">
                <p className="text-xs font-bold text-slate-600">
                  Scan QRIS ini untuk membayar
                </p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={payment.qrisImage}
                  alt="QRIS"
                  className="mx-auto mt-2 max-h-44 rounded-lg object-contain"
                />
                {payment.accountName ? (
                  <p className="mt-1.5 text-xs text-slate-500">
                    a.n. {payment.accountName}
                    {payment.bankName ? ` - ${payment.bankName}` : ""}
                  </p>
                ) : null}
              </div>
            ) : null}
            <Button
              className="mt-4 w-full"
              disabled={amountNum < 1000}
              onClick={() => setStep(3)}
            >
              Lanjut ke bukti transfer
            </Button>
          </div>
        ) : (
          /* STEP 3: bukti */
          <div>
            <p className="mb-1 text-sm">
              <span className="font-extrabold text-emerald-700">{rupiah(amountNum)}</span>
              <span className="text-slate-400"> untuk {goal?.nama}</span>
            </p>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleFile(f);
              }}
            />
            {proof ? (
              <div className="mt-3 overflow-hidden rounded-xl border border-slate-200">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={proof.dataUrl}
                  alt="Bukti transfer"
                  className="max-h-52 w-full object-contain"
                />
                <div className="flex items-center justify-between bg-emerald-50 px-3 py-2">
                  <span className="text-[11px] font-bold text-emerald-700">
                    Terkompres jadi {kb(proof.sizeBytes)} - hemat kuota
                  </span>
                  <button
                    onClick={() => fileRef.current?.click()}
                    className="text-[11px] font-bold text-emerald-700 underline"
                  >
                    Ganti
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => fileRef.current?.click()}
                disabled={busy}
                className="mt-3 flex w-full flex-col items-center gap-2 rounded-xl border-2 border-dashed border-slate-300 py-8 hover:border-emerald-400 hover:bg-emerald-50/40 active:scale-[0.99]"
              >
                {busy ? (
                  <Spinner className="h-6 w-6 text-emerald-500" />
                ) : (
                  <ImageIcon className="h-7 w-7 text-slate-400" />
                )}
                <span className="text-sm font-bold text-slate-600">
                  {busy ? "Mengompres..." : "Pilih screenshot bukti transfer"}
                </span>
                <span className="text-[11px] text-slate-400">
                  Otomatis dikompres di perangkatmu (target &lt; {PROOF_MAX_KB} KB)
                </span>
              </button>
            )}
            <Button
              className="mt-4 w-full"
              disabled={busy || !proof}
              onClick={() => void submit()}
            >
              {busy ? (
                <>
                  <Spinner /> Mengirim...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4" /> Kirim bukti
                </>
              )}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
