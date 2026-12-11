"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BadgeCheck,
  Crown,
  ImagePlus,
  KeyRound,
  LayoutDashboard,
  Mail,
  Pencil,
  Plus,
  QrCode,
  ScrollText,
  ShieldOff,
  Target,
  Trash2,
  X,
} from "lucide-react";
import { useApp } from "@/context/AppProvider";
import {
  decideTx,
  deleteGoal,
  getPayment,
  getProofByTx,
  listAllTx,
  listAudit,
  listGoals,
  saveEmailCfg,
  saveGoal,
  savePayment,
  saveWhitelist,
  setDevMode,
} from "@/lib/db";
import { SUPER_ADMIN_EMAIL, STATUS_META } from "@/lib/constants";
import { compressImageFile, dataUrlBytes, kb } from "@/lib/image-compress";
import { overlayStats } from "@/lib/devmode";
import {
  cn,
  dateTimeID,
  isEmail,
  lc,
  parseNum,
  rupiah,
  timeAgo,
} from "@/lib/utils";
import type { AuditEntry, Goal, PaymentCfg, Tx } from "@/lib/types";
import { Button, Spinner } from "@/components/ui/Button";
import { Field, Input, Textarea } from "@/components/ui/Input";
import { Chip, StatusChip, Toggle } from "@/components/ui/Badge";
import { FunDialog } from "@/components/ui/FunDialog";
import { FunArtSvg, type FunArt } from "@/components/fun/art";

const TABS = [
  { id: "ringkasan", label: "Ringkasan", icon: LayoutDashboard },
  { id: "verifikasi", label: "Verifikasi", icon: BadgeCheck },
  { id: "goals", label: "Goals", icon: Target },
  { id: "akses", label: "Akses", icon: KeyRound },
  { id: "pembayaran", label: "Pembayaran", icon: QrCode },
  { id: "email", label: "Email API", icon: Mail },
  { id: "log", label: "Log", icon: ScrollText },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function AdminPage() {
  const [tab, setTab] = useState<TabId>("ringkasan");
  const [goals, setGoals] = useState<Goal[] | null>(null);
  const [txs, setTxs] = useState<Tx[] | null>(null);
  const [audit, setAudit] = useState<AuditEntry[] | null>(null);
  const [payment, setPayment] = useState<PaymentCfg | null>(null);
  const [dlg, setDlg] = useState<{ art: FunArt; title: string; message?: string } | null>(null);

  const load = useCallback(() => {
    listGoals().then(setGoals).catch(() => setGoals([]));
    listAllTx().then(setTxs).catch(() => setTxs([]));
    listAudit().then(setAudit).catch(() => setAudit([]));
    getPayment().then(setPayment).catch(() => setPayment(null));
  }, []);

  useEffect(load, [load]);

  const pending = useMemo(
    () =>
      (txs || []).filter((t) =>
        ["waiting_verification", "verifying", "manual_review"].includes(t.status)
      ),
    [txs]
  );

  return (
    <div className="animate-fade-up">
      {/* Tab nav */}
      <nav className="flex gap-1.5 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-bold transition-colors",
              tab === t.id
                ? "bg-slate-800 text-white"
                : "bg-white text-slate-500 border border-slate-200 hover:bg-slate-100"
            )}
          >
            <t.icon className="h-4 w-4" />
            {t.label}
            {t.id === "verifikasi" && pending.length > 0 ? (
              <span className="ml-0.5 rounded-full bg-rose-500 px-1.5 text-[10px] font-extrabold text-white">
                {pending.length}
              </span>
            ) : null}
          </button>
        ))}
      </nav>

      <div className="mt-4">
        {tab === "ringkasan" && <TabRingkasan pendingCount={pending.length} goalsCount={goals?.length ?? 0} auditCount={audit?.length ?? 0} onOpenTab={setTab} />}
        {tab === "verifikasi" && <TabVerifikasi txs={pending} onChanged={load} onShowDlg={setDlg} />}
        {tab === "goals" && <TabGoals goals={goals} onChanged={load} onShowDlg={setDlg} />}
        {tab === "akses" && <TabAkses />}
        {tab === "pembayaran" && <TabPembayaran payment={payment} onSaved={load} onShowDlg={setDlg} />}
        {tab === "email" && <TabEmail onShowDlg={setDlg} />}
        {tab === "log" && <TabLog audit={audit} />}
      </div>

      <FunDialog
        open={Boolean(dlg)}
        onClose={() => setDlg(null)}
        art={dlg?.art || "info"}
        title={dlg?.title || ""}
        message={dlg?.message}
        actions={<Button onClick={() => setDlg(null)}>Oke</Button>}
      />
    </div>
  );
}

/* ================================================================== */
/* Ringkasan + DEV MODE                                                */
/* ================================================================== */

function TabRingkasan({
  pendingCount,
  goalsCount,
  auditCount,
  onOpenTab,
}: {
  pendingCount: number;
  goalsCount: number;
  auditCount: number;
  onOpenTab: (t: TabId) => void;
}) {
  const { user, devMode, addToast } = useApp();
  const [stats, setStats] = useState({ cols: 0, docs: 0 });
  const [confirm, setConfirm] = useState<null | "on" | "off">(null);
  const [busy, setBusy] = useState(false);
  const [demo, setDemo] = useState<FunArt | null>(null);

  useEffect(() => {
    setStats(overlayStats());
  }, [devMode]);

  async function toggle(next: boolean) {
    setBusy(true);
    try {
      await setDevMode(next, user?.email || "");
      addToast({
        type: next ? "info" : "success",
        title: next ? "Dev mode aktif" : "Dev mode dimatikan",
        msg: next
          ? "Semua perubahanmu sekarang sandbox di perangkat ini."
          : "Sandbox dibuang, database asli kembali normal.",
      });
    } catch {
      addToast({ type: "error", title: "Gagal mengubah dev mode" });
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  }

  return (
    <div className="space-y-4">
      {/* Kartu Dev Mode */}
      <section
        className={cn(
          "rounded-2xl border-2 p-5 transition-colors",
          devMode ? "border-amber-300 bg-amber-50" : "border-slate-200 bg-white"
        )}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-800">
              <FunArtSvg art="maintenance" className="h-9 w-9" />
              Mode Pengembangan
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-500">
              Aktifkan untuk mencoba-coba bebas: <b>apa pun yang kamu lakukan tidak
              mengubah sistem atau database</b> - semua perubahan hanya tersimpan di
              perangkatmu dan hilang saat dimatikan. Selama aktif, user lain otomatis
              melihat halaman <i>maaf, sedang maintenance</i>.
            </p>
            {devMode ? (
              <p className="mt-2 inline-flex rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-800">
                Sandbox aktif: {stats.docs} dokumen uji di {stats.cols} koleksi
              </p>
            ) : null}
          </div>
          <Toggle on={devMode} disabled={busy} tone="amber" onChange={(v) => setConfirm(v ? "on" : "off")} />
        </div>
      </section>

      {/* Angka ringkas */}
      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <MiniCard label="Perlu verifikasi" value={String(pendingCount)} tone="amber" onClick={() => onOpenTab("verifikasi")} />
        <MiniCard label="Total goals" value={String(goalsCount)} tone="emerald" onClick={() => onOpenTab("goals")} />
        <MiniCard label="Log aktivitas" value={String(auditCount)} tone="sky" onClick={() => onOpenTab("log")} />
        <MiniCard label="Super admin" value={SUPER_ADMIN_EMAIL.split("@")[0]} tone="violet" />
      </section>

      {/* Uji tampilan popup */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h3 className="font-extrabold text-slate-800">Uji tampilan popup</h3>
        <p className="mt-1 text-xs text-slate-400">
          Lihat semua varian popup lucu yang dilihat user.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {(["success", "error", "wait", "reject", "confirm", "info", "party", "empty"] as FunArt[]).map(
            (a) => (
              <Button key={a} variant="outline" size="sm" onClick={() => setDemo(a)}>
                {a}
              </Button>
            )
          )}
        </div>
      </section>

      {/* Konfirmasi dev mode */}
      <FunDialog
        open={confirm === "on"}
        art="confirm"
        title="Aktifkan Mode Pengembangan?"
        message="Semua perubahanmu hanya tersimpan di perangkat ini (sandbox) dan tidak akan mengubah database. User lain akan melihat halaman maintenance. Data sandbox dibuang saat mode dimatikan."
        actions={
          <>
            <Button variant="amber" disabled={busy} onClick={() => void toggle(true)}>
              {busy ? <Spinner /> : null} Ya, aktifkan
            </Button>
            <Button variant="ghost" onClick={() => setConfirm(null)}>
              Batal
            </Button>
          </>
        }
      />
      <FunDialog
        open={confirm === "off"}
        art="info"
        title="Matikan Mode Pengembangan?"
        message="Seluruh data sandbox di perangkat ini akan dibuang. Database asli tidak pernah tersentuh."
        actions={
          <>
            <Button disabled={busy} onClick={() => void toggle(false)}>
              {busy ? <Spinner /> : null} Ya, matikan
            </Button>
            <Button variant="ghost" onClick={() => setConfirm(null)}>
              Batal
            </Button>
          </>
        }
      />
      <FunDialog
        open={Boolean(demo)}
        onClose={() => setDemo(null)}
        art={demo || "info"}
        title={DEMO_TITLES[demo || "info"]}
        message="Ilustrasi SVG inline: lucu, unik, animasi halus, tanpa berat."
        actions={<Button onClick={() => setDemo(null)}>Oke</Button>}
      />
    </div>
  );
}

const DEMO_TITLES: Record<FunArt, string> = {
  success: "Nabung berhasil dicatat!",
  error: "Ups, ada yang gagal",
  wait: "Sedang menunggu verifikasi",
  reject: "Maaf, ditolak",
  confirm: "Kamu yakin?",
  info: "Ini informasi",
  party: "Goal tercapai!",
  empty: "Masih kosong",
  maintenance: "Maaf, sedang maintenance",
  denied: "Akses belum diizinkan",
  setup: "Halo, Super Admin pertama!",
  unconfigured: "Konfigurasi belum lengkap",
};

function MiniCard({
  label,
  value,
  tone,
  onClick,
}: {
  label: string;
  value: string;
  tone: "amber" | "emerald" | "sky" | "violet";
  onClick?: () => void;
}) {
  const tones = {
    amber: "from-amber-50 text-amber-700",
    emerald: "from-emerald-50 text-emerald-700",
    sky: "from-sky-50 text-sky-700",
    violet: "from-violet-50 text-violet-700",
  } as const;
  return (
    <button
      onClick={onClick}
      disabled={!onClick}
      className={cn(
        "rounded-2xl border border-slate-200 bg-gradient-to-br to-white p-4 text-left",
        onClick && "hover:border-slate-300 active:scale-[0.98]"
      )}
    >
      <span className="block text-xs font-bold text-slate-400">{label}</span>
      <span className={cn("mt-1 block truncate text-lg font-extrabold", tones[tone].split(" ")[1])}>
        {value}
      </span>
    </button>
  );
}

/* ================================================================== */
/* Verifikasi                                                          */
/* ================================================================== */

function TabVerifikasi({
  txs,
  onChanged,
  onShowDlg,
}: {
  txs: Tx[] | null;
  onChanged: () => void;
  onShowDlg: (d: { art: FunArt; title: string; message?: string } | null) => void;
}) {
  const { user, addToast } = useApp();
  const [openId, setOpenId] = useState<string | null>(null);
  const [proof, setProof] = useState<string | null>(null);
  const [proofLoading, setProofLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  const current = (txs || []).find((t) => t.id === openId) || null;

  useEffect(() => {
    if (!current) {
      setProof(null);
      return;
    }
    setProofLoading(true);
    getProofByTx(current.id)
      .then((p) => setProof(p?.imageBase64 || null))
      .catch(() => setProof(null))
      .finally(() => setProofLoading(false));
  }, [current]);

  async function decide(
    t: Tx,
    d: "verified" | "rejected" | "manual_review"
  ) {
    setBusy(true);
    try {
      await decideTx(t, d, { email: user?.email || "" }, note);
      addToast({
        type: d === "verified" ? "success" : "info",
        title:
          d === "verified"
            ? "Pembayaran disetujui"
            : d === "rejected"
              ? "Transaksi ditolak"
              : "Ditandai cek manual",
      });
      setOpenId(null);
      setNote("");
      onChanged();
    } catch {
      addToast({ type: "error", title: "Gagal memproses keputusan" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-extrabold text-slate-800">
        Antrean verifikasi {txs ? `(${txs.length})` : ""}
      </h2>
      {txs === null ? (
        <div className="skeleton h-40 rounded-2xl" />
      ) : txs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-10 text-center">
          <FunArtSvg art="success" className="mx-auto h-24 w-24" />
          <p className="mt-2 text-sm font-bold text-slate-600">Antrean kosong, mantap!</p>
          <p className="text-xs text-slate-400">Semua bukti pembayaran sudah diproses.</p>
        </div>
      ) : (
        txs.map((t) => (
          <div key={t.id} className="rounded-2xl border border-slate-200 bg-white">
            <button
              onClick={() => setOpenId(openId === t.id ? null : t.id)}
              className="flex w-full items-center gap-3 p-4 text-left"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold text-slate-800">
                  {rupiah(t.amount)} - {t.goalNama}
                </span>
                <span className="block truncate text-xs text-slate-400">
                  {t.userName || t.userEmail} - {timeAgo(t.createdAt)}
                </span>
              </span>
              <StatusChip status={t.status} />
            </button>
            {openId === t.id ? (
              <div className="border-t border-slate-100 p-4 animate-fade">
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    {proofLoading ? (
                      <div className="skeleton h-64 rounded-xl" />
                    ) : proof ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={proof}
                        alt="Bukti transfer"
                        className="max-h-72 w-full rounded-xl border border-slate-200 object-contain"
                      />
                    ) : (
                      <p className="text-sm text-slate-400">Bukti tidak ditemukan.</p>
                    )}
                  </div>
                  <div className="space-y-3">
                    <dl className="space-y-1 text-sm">
                      <Row k="Anggota" v={t.userName || "-"} />
                      <Row k="Email" v={t.userEmail} />
                      <Row k="Goal" v={t.goalNama} />
                      <Row k="Nominal" v={rupiah(t.amount)} />
                      <Row k="Waktu" v={dateTimeID(t.createdAt)} />
                    </dl>
                    <Textarea
                      rows={2}
                      placeholder="Catatan untuk anggota (opsional, tampil saat ditolak)"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button
                        disabled={busy}
                        onClick={() => void decide(t, "verified")}
                      >
                        {busy ? <Spinner /> : null} Setujui
                      </Button>
                      <Button
                        variant="outline"
                        disabled={busy}
                        onClick={() => void decide(t, "manual_review")}
                      >
                        Cek manual
                      </Button>
                      <Button
                        variant="danger"
                        disabled={busy}
                        onClick={() => void decide(t, "rejected")}
                      >
                        Tolak
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        ))
      )}
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-slate-400">{k}</dt>
      <dd className="truncate font-semibold text-slate-700">{v}</dd>
    </div>
  );
}

/* ================================================================== */
/* Goals (hanya admin: nama -> harga -> gambar)                        */
/* ================================================================== */

function TabGoals({
  goals,
  onChanged,
  onShowDlg,
}: {
  goals: Goal[] | null;
  onChanged: () => void;
  onShowDlg: (d: { art: FunArt; title: string; message?: string } | null) => void;
}) {
  const { addToast } = useApp();
  const [nama, setNama] = useState("");
  const [harga, setHarga] = useState("");
  const [gambar, setGambar] = useState<{ dataUrl: string; sizeBytes: number } | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [delId, setDelId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  function resetForm() {
    setNama("");
    setHarga("");
    setGambar(null);
    setEditId(null);
  }

  async function pickImage(f: File) {
    try {
      setBusy(true);
      const img = await compressImageFile(f, 800, 300);
      const bytes = dataUrlBytes(img.dataUrl);
      setGambar({ dataUrl: img.dataUrl, sizeBytes: bytes });
    } catch {
      addToast({ type: "error", title: "Gagal mengompres gambar" });
    } finally {
      setBusy(false);
    }
  }

  async function submit() {
    if (!nama.trim()) {
      addToast({ type: "error", title: "Nama goal wajib diisi" });
      return;
    }
    const hargaNum = parseNum(harga);
    if (hargaNum <= 0) {
      addToast({ type: "error", title: "Harga harus lebih dari 0" });
      return;
    }
    setBusy(true);
    try {
      await saveGoal({
        id: editId || undefined,
        nama,
        harga: hargaNum,
        gambar: gambar?.dataUrl || "",
      });
      addToast({
        type: "success",
        title: editId ? "Goal diperbarui" : "Goal ditambahkan",
        msg: `"${nama}" siap dikejar bareng-bareng.`,
      });
      resetForm();
      onChanged();
    } catch {
      addToast({ type: "error", title: "Gagal menyimpan goal" });
    } finally {
      setBusy(false);
    }
  }

  async function doDelete() {
    if (!delId) return;
    setBusy(true);
    try {
      await deleteGoal(delId);
      addToast({ type: "success", title: "Goal dihapus" });
      onChanged();
    } catch {
      addToast({ type: "error", title: "Gagal menghapus goal" });
    } finally {
      setBusy(false);
      setDelId(null);
    }
  }

  function startEdit(g: Goal) {
    setEditId(g.id);
    setNama(g.nama);
    setHarga(String(g.harga));
    setGambar(g.gambar ? { dataUrl: g.gambar, sizeBytes: dataUrlBytes(g.gambar) } : null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
      {/* Form tambah/edit */}
      <section className="h-fit rounded-2xl border border-slate-200 bg-white p-5">
        <h3 className="font-extrabold text-slate-800">
          {editId ? "Edit goal" : "Tambah goal baru"}
        </h3>
        <p className="mt-0.5 text-xs text-slate-400">Nama, lalu harga, lalu gambar.</p>
        <div className="mt-4 space-y-3">
          <Field label="Nama goal">
            <Input
              placeholder="contoh: Beli Sound System Panggung"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
            />
          </Field>
          <Field label="Harga (Rp)">
            <Input
              inputMode="numeric"
              placeholder="contoh: 2500000"
              value={harga ? Number(parseNum(harga)).toLocaleString("id-ID") : ""}
              onChange={(e) => setHarga(e.target.value)}
            />
          </Field>
          <Field label="Gambar goal" hint="Otomatis dikompres di perangkat (maks ~300 KB)">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void pickImage(f);
              }}
            />
            {gambar ? (
              <div className="overflow-hidden rounded-xl border border-slate-200">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={gambar.dataUrl} alt="Pratinjau" className="h-36 w-full object-cover" />
                <div className="flex items-center justify-between bg-slate-50 px-3 py-2">
                  <span className="text-[11px] font-bold text-emerald-700">
                    {kb(gambar.sizeBytes)}
                  </span>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="text-[11px] font-bold text-emerald-700 underline"
                  >
                    Ganti
                  </button>
                  <button
                    onClick={() => setGambar(null)}
                    className="text-[11px] font-bold text-rose-600 underline"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 py-6 text-sm font-bold text-slate-500 hover:border-emerald-400 hover:bg-emerald-50/40"
              >
                <ImagePlus className="h-4 w-4" />
                Pilih gambar
              </button>
            )}
          </Field>
          <div className="flex gap-2">
            <Button className="flex-1" disabled={busy} onClick={() => void submit()}>
              {busy ? <Spinner /> : <Plus className="h-4 w-4" />}
              {editId ? "Simpan perubahan" : "Tambah goal"}
            </Button>
            {editId ? (
              <Button variant="ghost" onClick={resetForm}>
                Batal
              </Button>
            ) : null}
          </div>
        </div>
      </section>

      {/* Daftar */}
      <section className="rounded-2xl border border-slate-200 bg-white">
        {goals === null ? (
          <div className="p-4 space-y-3">
            <div className="skeleton h-14 rounded-xl" />
            <div className="skeleton h-14 rounded-xl" />
          </div>
        ) : goals.length === 0 ? (
          <div className="py-12 text-center">
            <FunArtSvg art="empty" className="mx-auto h-24 w-24" />
            <p className="mt-2 text-sm font-bold text-slate-600">
              Goals masih kosong - boleh begitu!
            </p>
            <p className="text-xs text-slate-400">
              Tambahkan goal pertama lewat form di samping.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {goals.map((g) => {
              const pct = g.harga > 0 ? Math.min(100, Math.round((g.terkumpul / g.harga) * 100)) : 0;
              return (
                <li key={g.id} className="flex items-center gap-3 p-3.5">
                  {g.gambar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={g.gambar} alt="" className="h-11 w-11 rounded-xl object-cover" />
                  ) : (
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50">
                      <Target className="h-5 w-5 text-emerald-500" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-slate-700">{g.nama}</p>
                    <p className="text-xs text-slate-400">
                      {rupiah(g.terkumpul)} / {rupiah(g.harga)} ({pct}%)
                    </p>
                  </div>
                  <button
                    onClick={() => startEdit(g)}
                    className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    aria-label="Edit"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setDelId(g.id)}
                    className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    aria-label="Hapus"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <FunDialog
        open={Boolean(delId)}
        art="confirm"
        title="Hapus goal ini?"
        message="Goal yang dihapus tidak muncul lagi untuk semua anggota. Riwayat transaksinya tetap aman."
        actions={
          <>
            <Button variant="danger" disabled={busy} onClick={() => void doDelete()}>
              {busy ? <Spinner /> : null} Ya, hapus
            </Button>
            <Button variant="ghost" onClick={() => setDelId(null)}>
              Batal
            </Button>
          </>
        }
      />
    </div>
  );
}

/* ================================================================== */
/* Akses: siapa saja yang boleh login + daftar admin                   */
/* ================================================================== */

function TabAkses() {
  const { whitelist, addToast } = useApp();
  const [newEmail, setNewEmail] = useState("");
  const [newAdmin, setNewAdmin] = useState("");
  const [busy, setBusy] = useState(false);

  const emails = whitelist?.emails || [];
  const admins = whitelist?.admins || [];

  async function save(nextEmails: string[], nextAdmins: string[]) {
    setBusy(true);
    try {
      await saveWhitelist({ emails: nextEmails, admins: nextAdmins });
      addToast({ type: "success", title: "Daftar akses tersimpan" });
    } catch {
      addToast({ type: "error", title: "Gagal menyimpan daftar akses" });
    } finally {
      setBusy(false);
    }
  }

  function addEmail() {
    const em = lc(newEmail);
    if (!isEmail(em)) {
      addToast({ type: "error", title: "Format email tidak valid" });
      return;
    }
    if (emails.includes(em)) {
      addToast({ type: "info", title: "Email sudah ada di daftar" });
      return;
    }
    void save([...emails, em], admins);
    setNewEmail("");
  }

  function addAdmin() {
    const em = lc(newAdmin);
    if (!isEmail(em)) {
      addToast({ type: "error", title: "Format email tidak valid" });
      return;
    }
    if (admins.includes(em)) {
      addToast({ type: "info", title: "Email sudah jadi admin" });
      return;
    }
    const nextEmails = emails.includes(em) ? emails : [...emails, em];
    void save(nextEmails, [...admins, em]);
    setNewAdmin("");
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h3 className="font-extrabold text-slate-800">Email yang bisa login</h3>
        <p className="mt-0.5 text-xs text-slate-400">
          Hanya email di daftar ini yang bisa masuk aplikasi.
        </p>
        <div className="mt-3 flex gap-2">
          <Input
            placeholder="email@contoh.com"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addEmail()}
          />
          <Button disabled={busy} onClick={addEmail}>
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        <ul className="mt-3 space-y-1.5">
          {emails.map((em) => (
            <li
              key={em}
              className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2"
            >
              <span className="truncate text-sm font-semibold text-slate-700">{em}</span>
              <span className="flex items-center gap-1.5">
                {em === SUPER_ADMIN_EMAIL ? (
                  <Chip className="bg-amber-100 text-amber-800">
                    <Crown className="h-3 w-3" /> Super
                  </Chip>
                ) : null}
                {em === SUPER_ADMIN_EMAIL ? (
                  <ShieldOff className="h-4 w-4 text-slate-300" />
                ) : (
                  <button
                    disabled={busy}
                    onClick={() => void save(emails.filter((x) => x !== em), admins.filter((x) => x !== em))}
                    className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    aria-label="Hapus"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h3 className="font-extrabold text-slate-800">Daftar admin</h3>
        <p className="mt-0.5 text-xs text-slate-400">
          Admin bisa buka Admin Panel, verifikasi, kelola goals & akses.
        </p>
        <div className="mt-3 flex gap-2">
          <Input
            placeholder="email-admin@contoh.com"
            value={newAdmin}
            onChange={(e) => setNewAdmin(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addAdmin()}
          />
          <Button disabled={busy} onClick={addAdmin}>
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        <ul className="mt-3 space-y-1.5">
          {admins.map((em) => (
            <li
              key={em}
              className="flex items-center justify-between gap-2 rounded-xl bg-emerald-50 px-3 py-2"
            >
              <span className="truncate text-sm font-semibold text-emerald-800">{em}</span>
              {em === SUPER_ADMIN_EMAIL ? (
                <Chip className="bg-amber-100 text-amber-800">
                  <Crown className="h-3 w-3" /> Super Admin
                </Chip>
              ) : (
                <button
                  disabled={busy}
                  onClick={() =>
                    void save(
                      emails.filter((x) => x !== em),
                      admins.filter((x) => x !== em)
                    )
                  }
                  className="rounded-lg p-1 text-emerald-600 hover:bg-rose-50 hover:text-rose-600"
                  aria-label="Hapus"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/* ================================================================== */
/* Pembayaran (QRIS)                                                   */
/* ================================================================== */

function TabPembayaran({
  payment,
  onSaved,
  onShowDlg,
}: {
  payment: PaymentCfg | null;
  onSaved: () => void;
  onShowDlg: (d: { art: FunArt; title: string; message?: string } | null) => void;
}) {
  const { addToast } = useApp();
  const [qris, setQris] = useState<string>(payment?.qrisImage || "");
  const [accountName, setAccountName] = useState(payment?.accountName || "");
  const [bankName, setBankName] = useState(payment?.bankName || "");
  const [note, setNote] = useState(payment?.note || "");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setQris(payment?.qrisImage || "");
    setAccountName(payment?.accountName || "");
    setBankName(payment?.bankName || "");
    setNote(payment?.note || "");
  }, [payment]);

  async function pickQris(f: File) {
    try {
      setBusy(true);
      const img = await compressImageFile(f, 900, 300);
      setQris(img.dataUrl);
      addToast({ type: "success", title: "QRIS siap", msg: `Terkompres jadi ${kb(dataUrlBytes(img.dataUrl))}` });
    } catch {
      addToast({ type: "error", title: "Gagal mengompres QRIS" });
    } finally {
      setBusy(false);
    }
  }

  async function submit() {
    setBusy(true);
    try {
      await savePayment({
        qrisImage: qris,
        accountName,
        bankName,
        note,
      });
      onSaved();
      onShowDlg({
        art: "success",
        title: "Pembayaran tersimpan",
        message: "Anggota akan melihat QRIS ini saat mau nabung.",
      });
    } catch {
      addToast({ type: "error", title: "Gagal menyimpan pembayaran" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="max-w-xl rounded-2xl border border-slate-200 bg-white p-5">
      <h3 className="font-extrabold text-slate-800">QRIS / rekening grup</h3>
      <p className="mt-0.5 text-xs text-slate-400">
        Ditampilkan ke anggota pada langkah nominal di alur nabung.
      </p>
      <div className="mt-4 space-y-3">
        <label className="block">
          <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500">
            Gambar QRIS
          </span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            id="qris-file"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void pickQris(f);
            }}
          />
          {qris ? (
            <div className="overflow-hidden rounded-xl border border-slate-200">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qris} alt="QRIS" className="max-h-64 w-full object-contain bg-white" />
              <div className="flex gap-3 bg-slate-50 px-3 py-2 text-[11px] font-bold">
                <button onClick={() => document.getElementById("qris-file")?.click()} className="text-emerald-700 underline">
                  Ganti
                </button>
                <button onClick={() => setQris("")} className="text-rose-600 underline">
                  Hapus
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => document.getElementById("qris-file")?.click()}
              className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 py-8 text-sm font-bold text-slate-500 hover:border-emerald-400 hover:bg-emerald-50/40"
            >
              <ImagePlus className="h-4 w-4" /> Pilih gambar QRIS
            </button>
          )}
        </label>
        <Field label="Nama pemilik rekening / QRIS">
          <Input value={accountName} onChange={(e) => setAccountName(e.target.value)} />
        </Field>
        <Field label="Bank / e-wallet">
          <Input value={bankName} onChange={(e) => setBankName(e.target.value)} />
        </Field>
        <Field label="Catatan untuk anggota">
          <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        <Button disabled={busy} onClick={() => void submit()}>
          {busy ? <Spinner /> : null} Simpan pembayaran
        </Button>
      </div>
    </section>
  );
}

/* ================================================================== */
/* Email API (kredensial write-only)                                   */
/* ================================================================== */

function TabEmail({
  onShowDlg,
}: {
  onShowDlg: (d: { art: FunArt; title: string; message?: string } | null) => void;
}) {
  const { addToast } = useApp();
  const [form, setForm] = useState({
    clientId: "",
    clientSecret: "",
    refreshToken: "",
    bankSenderContains: "",
    subjectKeyword: "",
  });
  const [secret, setSecret] = useState("");
  const [busy, setBusy] = useState(false);
  const [testResult, setTestResult] = useState<string>("");

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit() {
    setBusy(true);
    try {
      await saveEmailCfg(form);
      onShowDlg({
        art: "success",
        title: "Kredensial tersimpan!",
        message:
          "Untuk keamanan, isian disimpan server-only dan tidak bisa dilihat kembali. Isi ulang bila ingin mengganti.",
      });
      setForm({ clientId: "", clientSecret: "", refreshToken: "", bankSenderContains: "", subjectKeyword: "" });
    } catch {
      addToast({ type: "error", title: "Gagal menyimpan kredensial" });
    } finally {
      setBusy(false);
    }
  }

  async function runTest() {
    setTestResult("Menguji...");
    try {
      const res = await fetch(`/api/verify?secret=${encodeURIComponent(secret)}`);
      const j = await res.json();
      setTestResult(JSON.stringify(j, null, 2));
    } catch {
      setTestResult("Gagal memanggil /api/verify");
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h3 className="font-extrabold text-slate-800">Kredensial Gmail API</h3>
        <p className="mt-0.5 text-xs text-slate-400">
          Dipakai untuk verifikasi transfer otomatis. Disimpan ke dokumen server-only:
          tidak pernah terbaca oleh client.
        </p>
        <div className="mt-4 space-y-3">
          <Field label="Client ID">
            <Input value={form.clientId} onChange={set("clientId")} />
          </Field>
          <Field label="Client secret">
            <Input type="password" value={form.clientSecret} onChange={set("clientSecret")} />
          </Field>
          <Field label="Refresh token">
            <Input type="password" value={form.refreshToken} onChange={set("refreshToken")} />
          </Field>
          <Field label="Pengirim mengandung (bank)" hint="contoh: seabank, bca, nomor sender bank">
            <Input value={form.bankSenderContains} onChange={set("bankSenderContains")} />
          </Field>
          <Field label="Subjek / isi mengandung" hint="contoh: Anda menerima transfer">
            <Input value={form.subjectKeyword} onChange={set("subjectKeyword")} />
          </Field>
          <Button disabled={busy} onClick={() => void submit()}>
            {busy ? <Spinner /> : null} Simpan kredensial
          </Button>
        </div>
      </section>

      <section className="h-fit rounded-2xl border border-slate-200 bg-white p-5">
        <h3 className="font-extrabold text-slate-800">Uji verifikasi otomatis</h3>
        <p className="mt-0.5 text-xs text-slate-400">
          Jalankan pengecekan email bank sekarang (butuh VERIFY_SECRET di server).
        </p>
        <div className="mt-3 space-y-3">
          <Field label="VERIFY_SECRET">
            <Input type="password" value={secret} onChange={(e) => setSecret(e.target.value)} />
          </Field>
          <Button variant="outline" onClick={() => void runTest()}>
            Jalankan pengecekan
          </Button>
          {testResult ? (
            <pre className="max-h-64 overflow-auto rounded-xl bg-slate-900 p-3 text-[11px] leading-relaxed text-emerald-300">
              {testResult}
            </pre>
          ) : null}
        </div>
      </section>
    </div>
  );
}

/* ================================================================== */
/* Log aktivitas                                                       */
/* ================================================================== */

function TabLog({ audit }: { audit: AuditEntry[] | null }) {
  return (
    <section className="max-w-2xl rounded-2xl border border-slate-200 bg-white">
      {audit === null ? (
        <div className="p-4 space-y-3">
          <div className="skeleton h-10 rounded-xl" />
          <div className="skeleton h-10 rounded-xl" />
        </div>
      ) : audit.length === 0 ? (
        <div className="py-12 text-center">
          <FunArtSvg art="empty" className="mx-auto h-24 w-24" />
          <p className="mt-2 text-sm font-bold text-slate-600">Belum ada aktivitas</p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {audit.map((a) => (
            <li key={a.id} className="flex items-center gap-3 px-4 py-3">
              <Chip className="bg-slate-100 text-slate-600">{a.action}</Chip>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-slate-600">{a.detail}</span>
                <span className="block text-[11px] text-slate-400">
                  oleh {a.by} - {timeAgo(a.at)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
