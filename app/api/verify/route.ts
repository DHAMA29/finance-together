/**
 * POST/GET /api/verify - verifikasi transfer otomatis via Gmail API.
 *
 * Cara kerja (opsional, butuh setup di README):
 *  1. Ambil kredensial Gmail (dokumen write-only config/admin) memakai
 *     Firestore REST API + service account (FIREBASE_SERVICE_ACCOUNT).
 *  2. Tukar refresh token dengan access token Google.
 *  3. Cari email dari bank (query dari config), ekstrak nominal.
 *  4. Cocokkan dengan transaksi waiting_verification -> tandai verified.
 *
 * Dilindungi VERIFY_SECRET (query ?secret=... atau header Authorization Bearer).
 * Cocok untuk Vercel Cron (vercel.json) atau dipanggil manual dari Admin Panel.
 */
import crypto from "node:crypto";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

interface ServiceAccount {
  client_email: string;
  private_key: string;
  project_id: string;
}

type FsValue =
  | { stringValue?: string; integerValue?: string; doubleValue?: number; booleanValue?: boolean };
interface FsDoc {
  name?: string;
  fields?: Record<string, FsValue>;
}

type Plain = Record<string, string | number | boolean>;

function getServiceAccount(): ServiceAccount | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) return null;
  try {
    const json = raw.trim().startsWith("{")
      ? raw
      : Buffer.from(raw, "base64").toString("utf8");
    const parsed = JSON.parse(json) as ServiceAccount;
    if (!parsed.client_email || !parsed.private_key) return null;
    return parsed;
  } catch {
    return null;
  }
}

function b64url(input: string | Buffer): string {
  return Buffer.from(input).toString("base64url");
}

let cachedToken: { token: string; exp: number } | null = null;

async function googleAccessToken(sa: ServiceAccount): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  if (cachedToken && cachedToken.exp > now + 60) return cachedToken.token;

  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64url(
    JSON.stringify({
      iss: sa.client_email,
      scope:
        "https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/gmail.readonly",
      aud: "https://oauth2.googleapis.com/token",
      exp: now + 3600,
      iat: now,
    })
  );
  const signature = crypto
    .createSign("RSA-SHA256")
    .update(`${header}.${claim}`)
    .sign(sa.private_key.replace(/\\n/g, "\n"));
  const assertion = `${header}.${claim}.${b64url(signature)}`;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  const j = (await res.json()) as { access_token?: string; expires_in?: number; error_description?: string };
  if (!j.access_token) {
    throw new Error(`Service account token gagal: ${j.error_description || "unknown"}`);
  }
  cachedToken = { token: j.access_token, exp: now + (j.expires_in || 3600) };
  return j.access_token;
}

/* ---------------- Firestore REST helpers ---------------- */

function unwrapFields(fields: Record<string, FsValue> | undefined): Plain {
  const out: Plain = {};
  if (!fields) return out;
  for (const [k, v] of Object.entries(fields)) {
    if (v.stringValue !== undefined) out[k] = v.stringValue;
    else if (v.integerValue !== undefined) out[k] = Number(v.integerValue);
    else if (v.doubleValue !== undefined) out[k] = v.doubleValue;
    else if (v.booleanValue !== undefined) out[k] = v.booleanValue;
  }
  return out;
}

function docId(doc: FsDoc): string {
  const parts = (doc.name || "").split("/");
  return parts[parts.length - 1] || "";
}

async function fsGetDoc(sa: ServiceAccount, path: string, accessToken: string): Promise<Plain | null> {
  const url = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents/${path}`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Firestore GET ${path} gagal: ${res.status}`);
  const j = (await res.json()) as FsDoc;
  return unwrapFields(j.fields);
}

type PlainWithId = Plain & { _id: string };

async function fsListDocs(sa: ServiceAccount, col: string, accessToken: string): Promise<PlainWithId[]> {
  const url = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents/${col}?pageSize=200`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (!res.ok) throw new Error(`Firestore LIST ${col} gagal: ${res.status}`);
  const j = (await res.json()) as { documents?: FsDoc[] };
  return (j.documents || []).map((d) => ({ _id: docId(d), ...unwrapFields(d.fields) }));
}

function toFields(data: Record<string, string | number>): Record<string, { stringValue: string } | { integerValue: string }> {
  const fields: Record<string, { stringValue: string } | { integerValue: string }> = {};
  for (const [k, v] of Object.entries(data)) {
    fields[k] = typeof v === "number" ? { integerValue: String(v) } : { stringValue: String(v) };
  }
  return fields;
}

async function fsPatchDoc(
  sa: ServiceAccount,
  path: string,
  data: Record<string, string | number>,
  mask: string[],
  accessToken: string
): Promise<void> {
  const url = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents/${path}?updateMask.fieldPaths=${mask.join("&updateMask.fieldPaths=")}`;
  const res = await fetch(url, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ fields: toFields(data) }),
  });
  if (!res.ok) throw new Error(`Firestore PATCH ${path} gagal: ${res.status}`);
}

async function fsCreateDoc(
  sa: ServiceAccount,
  col: string,
  data: Record<string, string | number>,
  accessToken: string
): Promise<void> {
  const url = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents/${col}?documentId=${crypto.randomUUID()}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ fields: toFields(data) }),
  });
  if (!res.ok) throw new Error(`Firestore CREATE ${col} gagal: ${res.status}`);
}

/* ---------------- Gmail helpers ---------------- */

interface GmailMessage {
  id: string;
  snippet?: string;
}

async function gmailSearch(accessToken: string, q: string): Promise<GmailMessage[]> {
  const url = `https://gmail.googleapis.com/gmail/v1/users/me/messages?q=${encodeURIComponent(q)}&maxResults=25`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (!res.ok) throw new Error(`Gmail search gagal: ${res.status}`);
  const j = (await res.json()) as { messages?: GmailMessage[] };
  return j.messages || [];
}

async function gmailGet(accessToken: string, id: string): Promise<GmailMessage> {
  const url = `https://gmail.googleapis.com/gmail/v1/users/me/messages/${id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (!res.ok) throw new Error(`Gmail get gagal: ${res.status}`);
  return (await res.json()) as GmailMessage;
}

/** Ekstrak nominal rupiah dari teks email: "Rp150.000" / "Rp 1,500,000" dst. */
function extractAmount(text: string): number | null {
  const m = text.match(/rp\.?\s*([\d.,]+)/i);
  if (!m) return null;
  const cleaned = m[1].replace(/\.(?=\d{3}(\D|$))/g, "").replace(/,/g, "");
  const n = Number(cleaned.replace(/[^\d]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : null;
}

/* ---------------- Handler ---------------- */

async function handle(req: NextRequest): Promise<NextResponse> {
  const secret = process.env.VERIFY_SECRET;
  if (!secret) {
    return NextResponse.json(
      { ok: false, error: "VERIFY_SECRET belum diset di environment variables." },
      { status: 501 }
    );
  }
  const auth = req.headers.get("authorization") || "";
  const provided =
    req.nextUrl.searchParams.get("secret") ||
    (auth.startsWith("Bearer ") ? auth.slice(7) : "");
  if (provided !== secret) {
    return NextResponse.json({ ok: false, error: "Secret salah." }, { status: 401 });
  }

  const sa = getServiceAccount();
  if (!sa) {
    return NextResponse.json(
      { ok: false, error: "FIREBASE_SERVICE_ACCOUNT belum diset / tidak valid." },
      { status: 501 }
    );
  }

  const accessToken = await googleAccessToken(sa);

  // 1) Kredensial Gmail (dokumen write-only)
  const cfg = await fsGetDoc(sa, "config/admin", accessToken);
  if (!cfg || !cfg["refreshToken"]) {
    return NextResponse.json(
      { ok: false, error: "Kredensial Gmail belum diisi di Admin Panel." },
      { status: 428 }
    );
  }

  // 2) Access token Gmail dari refresh token
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: String(cfg["clientId"] || ""),
      client_secret: String(cfg["clientSecret"] || ""),
      refresh_token: String(cfg["refreshToken"] || ""),
      grant_type: "refresh_token",
    }),
  });
  const tokenJson = (await tokenRes.json()) as { access_token?: string; error?: string };
  if (!tokenJson.access_token) {
    return NextResponse.json(
      {
        ok: false,
        error: `Refresh token Google gagal: ${tokenJson.error || "unknown"}. Biasanya refresh token kadaluarsa - buat ulang (lihat README bagian Email API).`,
      },
      { status: 401 }
    );
  }
  const gmailToken = tokenJson.access_token;

  // 3) Cari email bank
  const sender = String(cfg["bankSenderContains"] || "");
  const keyword = String(cfg["subjectKeyword"] || "");
  const q = [`from:(${sender})`, keyword, "newer_than:3d"].filter(Boolean).join(" ");
  const messages = await gmailSearch(gmailToken, q);

  // 4) Cocokkan dengan transaksi yang menunggu verifikasi
  const txs = await fsListDocs(sa, "transactions", accessToken);
  const pending = txs.filter((t) => t["status"] === "waiting_verification");

  const matched: Array<{ tx: string; amount: number; user: string }> = [];
  let emailsChecked = 0;

  for (const msg of messages) {
    const full = await gmailGet(gmailToken, msg.id);
    emailsChecked += 1;
    const amount = extractAmount(full.snippet || "");
    if (!amount) continue;
    const target = pending.find(
      (t) => Number(t["amount"]) === amount && !matched.some((m) => m.tx === t._id)
    );
    if (!target) continue;
    await fsPatchDoc(
      sa,
      `transactions/${target._id}`,
      { status: "verified", verifiedAt: Date.now(), verifiedBy: "auto-email" },
      ["status", "verifiedAt", "verifiedBy"],
      accessToken
    );
    matched.push({ tx: target._id, amount, user: String(target["userEmail"] || "") });
    await fsCreateDoc(
      sa,
      "audit_logs",
      { action: "tx.auto-verified", detail: `Otomatis via email: ${amount}`, by: "auto-email", at: Date.now() },
      accessToken
    );
  }

  return NextResponse.json({
    ok: true,
    emailsChecked,
    pendingTransactions: pending.length,
    matched,
  });
}

export async function GET(req: NextRequest) {
  try {
    return await handle(req);
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "Unknown error" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  return GET(req);
}
