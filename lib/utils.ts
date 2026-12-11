export function cn(...cls: Array<string | false | null | undefined>): string {
  return cls.filter(Boolean).join(" ");
}

export const rupiah = (n: number): string =>
  "Rp " + Math.round(n || 0).toLocaleString("id-ID");

export function dateID(ts: number): string {
  return new Date(ts).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function dateTimeID(ts: number): string {
  return new Date(ts).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const m = Math.floor(diff / 60000);
  if (m < 1) return "baru saja";
  if (m < 60) return `${m} mnt lalu`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} jam lalu`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d} hari lalu`;
  return dateID(ts);
}

export function newId(): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch {
    /* fallthrough */
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function firstName(name?: string | null): string {
  return (name || "").trim().split(" ")[0] || "Sahabat";
}

/** Ambil angka murni dari string input nominal ("50.000" -> 50000). */
export function parseNum(v: string): number {
  const clean = v.replace(/[^\d]/g, "");
  return Number(clean || 0);
}

export function isEmail(v: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
}

export const lc = (v: string): string => (v || "").trim().toLowerCase();

export function initials(name?: string | null): string {
  const n = (name || "").trim();
  if (!n) return "?";
  return n[0].toUpperCase();
}
