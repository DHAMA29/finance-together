import type { TxStatus } from "./types";

/** Super admin default (bisa bootstrap pertama kali & tidak bisa dihapus dari daftar admin). */
export const SUPER_ADMIN_EMAIL = "dhamashidqiputra2007@mail.ugm.ac.id";

export const APP_NAME = "Nabung yuks";
export const APP_TAGLINE = "Nabung bareng, impian nyata";

/** Target ukuran bukti transfer setelah kompresi (KB). */
export const PROOF_MAX_KB = 700;
/** Batas keras base64 ke Firestore: harus di bawah 900.000 bytes (dokumen Firestore max 1 MB). */
export const PROOF_HARD_LIMIT = 900_000;

export const GOAL_IMG_MAX_KB = 300;
export const QRIS_IMG_MAX_KB = 300;

export const STATUS_META: Record<
  TxStatus,
  { label: string; chip: string; dot: string; desc: string }
> = {
  waiting_verification: {
    label: "Menunggu verifikasi",
    chip: "bg-amber-100 text-amber-800",
    dot: "bg-amber-400",
    desc: "Bukti pembayaran kamu sudah masuk dan sedang menunggu antrean verifikasi admin.",
  },
  verifying: {
    label: "Sedang dicek",
    chip: "bg-sky-100 text-sky-800",
    dot: "bg-sky-400",
    desc: "Admin sedang memeriksa bukti pembayaranmu. Tunggu sebentar ya.",
  },
  verified: {
    label: "Terverifikasi",
    chip: "bg-emerald-100 text-emerald-800",
    dot: "bg-emerald-500",
    desc: "Pembayaranmu disetujui dan sudah masuk ke tabungan grup. Mantap!",
  },
  rejected: {
    label: "Ditolak",
    chip: "bg-rose-100 text-rose-800",
    dot: "bg-rose-500",
    desc: "Bukti pembayaran ditolak admin. Cek catatan admin lalu coba kirim ulang.",
  },
  manual_review: {
    label: "Cek manual",
    chip: "bg-violet-100 text-violet-800",
    dot: "bg-violet-400",
    desc: "Transaksi diberi tanda untuk diperiksa lebih lanjut oleh admin.",
  },
};

export const PRESET_AMOUNTS = [10000, 20000, 50000, 100000, 200000, 500000];
