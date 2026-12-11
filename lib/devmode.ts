/**
 * Overlay sandbox untuk Mode Pengembangan (Dev Mode).
 *
 * Saat dev mode aktif untuk admin:
 *  - SEMUA operasi tulis (create/update/delete) TIDAK dikirim ke Firestore,
 *    melainkan disimpan di localStorage perangkat ini (sandbox).
 *  - Operasi baca menggabungkan data asli dengan overlay sandbox.
 *  - Saat dev mode dimatikan, seluruh sandbox dibuang -> database tetap bersih.
 */

const KEY = "tf_dev_overlay_v1";

type Entry = { c?: Record<string, unknown>; d?: boolean };
type Overlay = Record<string, Record<string, Entry>>;

let active = false;
let cache: Overlay = {};

function persist(): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
    return true;
  } catch {
    return false; // quota penuh
  }
}

/** Aktifkan/nonaktifkan sandbox. Saat diaktifkan, sandbox selalu dimulai bersih. */
export function setDevActive(v: boolean): void {
  active = v;
  try {
    if (v) {
      cache = {};
      localStorage.removeItem(KEY);
    } else {
      localStorage.removeItem(KEY);
      cache = {};
    }
  } catch {
    cache = {};
  }
}

export function isDevActive(): boolean {
  return active;
}

/** Create / update (merge patch) ke sandbox. */
export function devPut(col: string, id: string, patch: Record<string, unknown>): void {
  if (!active) return;
  const cur = cache[col]?.[id]?.c || {};
  cache[col] = cache[col] || {};
  cache[col][id] = { c: { ...cur, ...patch } };
  persist();
}

/** Delete di sandbox (soft-flag). */
export function devDelete(col: string, id: string): void {
  if (!active) return;
  cache[col] = cache[col] || {};
  cache[col][id] = { d: true };
  persist();
}

/**
 * Ambil satu dokumen dari overlay.
 * - undefined  : tidak dioverride (baca dari Firestore asli)
 * - null       : override sebagai terhapus / tidak ada
 * - object     : data sandbox
 */
export function overlayGet(
  col: string,
  id: string
): Record<string, unknown> | null | undefined {
  if (!active) return undefined;
  const e = cache[col]?.[id];
  if (!e) return undefined;
  if (e.d) return null;
  return { id, ...(e.c || {}) };
}

/** Cari dokumen di overlay suatu koleksi. */
export function overlayFind(
  col: string,
  pred: (x: Record<string, unknown>) => boolean
): Record<string, unknown> | null {
  if (!active) return null;
  const colO = cache[col] || {};
  for (const [id, e] of Object.entries(colO)) {
    if (e.d) continue;
    const doc = { id, ...(e.c || {}) };
    if (pred(doc)) return doc;
  }
  return null;
}

/**
 * Gabungkan hasil baca Firestore dengan overlay sandbox.
 * Dokumen diurutkan ulang berdasarkan createdAt desc agar dokumen sandbox
 * baru muncul di posisi yang benar.
 */
export function applyOverlay<T extends { id: string; createdAt?: number }>(
  col: string,
  docs: T[]
): T[] {
  if (!active) return docs;
  const colO = cache[col] || {};
  const map = new Map<string, T>();
  for (const d of docs) map.set(d.id, d);
  for (const [id, e] of Object.entries(colO)) {
    if (e.d) {
      map.delete(id);
      continue;
    }
    const base = map.get(id) || ({ id } as unknown as T);
    map.set(id, { ...base, ...(e.c as object) } as T);
  }
  return Array.from(map.values()).sort(
    (a, b) => ((b.createdAt as number) || 0) - ((a.createdAt as number) || 0)
  );
}

export function overlayStats(): { cols: number; docs: number } {
  let cols = 0;
  let docs = 0;
  for (const c of Object.keys(cache)) {
    cols += 1;
    docs += Object.keys(cache[c]).length;
  }
  return { cols, docs };
}
