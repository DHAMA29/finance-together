# Nabung yuks (Together Finance)

Aplikasi nabung bareng untuk grup privat: buat **goals** (nama -> harga -> gambar),
anggota setor lewat **QRIS/transfer** dengan bukti foto (dikompres otomatis, disimpan
aman di Firestore - **tanpa Firebase Storage**), admin **verifikasi** transaksi, dan
semua orang melihat progres tabungan naik terus.

Dibangun super ringan: Next.js 14 + Tailwind, animasi halus berbasis transform/opacity,
tanpa font eksternal, tanpa library animasi. Rasa native di Android, iOS, dan laptop.

---

## 1. Fitur utama

| Fitur | Keterangan |
| --- | --- |
| Login whitelist | Hanya email di daftar izin yang bisa masuk. Admin mengelola daftarnya di Admin Panel > Akses |
| Super admin default | `dhamashidqiputra2007@mail.ugm.ac.id` otomatis jadi Super Admin pertama (bootstrap sekali klik) |
| Goals (admin only) | Tambah/edit/hapus goal: **nama, harga, gambar** (dikompres di perangkat). Goals boleh kosong - halaman tetap ramah |
| Quick Contribution | Tombol mengambang **di tengah bawah** semua halaman; alur 3 langkah: pilih goal -> nominal -> unggah bukti |
| Bukti transfer | Kompres di browser (WebP/JPEG, target < 700 KB) -> base64 -> Firestore. Tanpa Storage, tanpa biaya |
| Verifikasi | Admin melihat bukti, setujui / tolak / tandai cek manual; tabungan goal naik otomatis saat disetujui |
| Popup lucu | Semua status (berhasil/gagal/tunggu/ditolak/maintenance) memakai ilustrasi SVG animatif yang clean |
| Mode Pengembangan | Tombol di Admin Panel: semua perubahan admin jadi **sandbox di perangkatnya** (database tidak tersentuh), user lain otomatis melihat halaman *maintenance* |
| Email API | Kredensial Gmail diisi lewat field Admin Panel, disimpan **server-only** (tidak bisa dibaca siapa pun) |
| Riwayat | Filter status, detail bukti, catatan admin, penjelasan status dalam bahasa manusia |
| Audit log | Semua keputusan admin tercatat |

Mobile: header **hanya** logo "Nabung yuks" di kiri + foto profil bulat di kanan.
Desktop: header penuh dengan navigasi, konten melebar penuh (maks 1600px).

---

## 2. Struktur proyek

```
together-finance/
├── app/
│   ├── layout.tsx            # Root + AppProvider
│   ├── login/                # Halaman masuk (Google)
│   ├── (app)/
│   │   ├── shell.tsx         # AppShell: TopBar + tombol Nabung mengambang
│   │   ├── dashboard/        # Goals + statistik
│   │   └── history/          # Riwayat transaksi
│   ├── admin/                # Admin Panel (7 tab, termasuk Dev Mode)
│   ├── dev-preview/          # Halaman uji UI lokal (opsional, bisa dihapus)
│   └── api/verify/           # Verifikasi email otomatis (opsional)
├── components/
│   ├── app/                  # GoalCard, ContributeModal, FloatingNabung
│   ├── fun/art.tsx           # Perpustakaan ilustrasi SVG lucu
│   ├── layout/               # TopBar, gate whitelist/maintenance
│   └── ui/                   # Button, Input, Badge, FunDialog
├── context/AppProvider.tsx   # Auth + whitelist + dev mode + toast
├── lib/
│   ├── firebase.ts           # Init Firebase (aman saat env kosong)
│   ├── db.ts                 # SATU pintu semua operasi data
│   ├── devmode.ts            # Engine sandbox Mode Pengembangan
│   ├── image-compress.ts     # Kompresi gambar klien
│   ├── constants.ts          # Konfigurasi (super admin email, dsb)
│   └── types.ts, utils.ts
├── firestore.rules           # Aturan keamanan (WAJIB dipasang)
├── vercel.json               # Cron harian untuk verifikasi email
└── .env.local.example        # Contoh environment variables
```

---

## 3. Prasyarat

1. **Node.js 18.17+ atau 20 LTS** - cek: `node -v`
2. **Akun Google** (untuk Firebase dan Vercel)
3. **Git** dan akun **GitHub** (untuk deploy)

---

## 4. Jalankan di lokal

```bash
# 1. masuk folder proyek
cd together-finance

# 2. pasang dependencies (jangan gunakan npm versi lama)
npm install

# 3. siapkan env
cp .env.local.example .env.local
# -> isi sesuai langkah Firebase di bagian 5

# 4. jalan
npm run dev
# buka http://localhost:3000
```

> Selama `.env.local` belum diisi, aplikasi tetap menyala dan menampilkan
> layar panduan konfigurasi - tidak ada crash, tidak ada error merah.

---

## 5. Setup Firebase (gratis, tanpa kartu kredit)

### 5.1 Buat proyek

1. Buka https://console.firebase.google.com -> **Add project** -> beri nama
   (contoh: `nabung-yuks`) -> buat.
2. **Analytics boleh dilewati** (tidak wajib).

### 5.2 Aktifkan Google Sign-In

1. Menu **Authentication** -> **Get started**.
2. Tab **Sign-in method** -> pilih **Google** -> Enable -> isi nama pendukung
   proyek -> Save.
3. Tab **Settings** -> **Authorized domains** -> pastikan ada `localhost`
   (default sudah ada).

### 5.3 Buat Firestore

1. Menu **Firestore Database** -> **Create database**.
2. Pilih lokasi terdekat (mis. `asia-southeast2` Jakarta).
3. Mulai dalam **production mode** (locked).

### 5.4 Pasang aturan keamanan (PENTING)

1. Tab **Rules** di Firestore -> hapus isinya -> tempel seluruh isi file
   `firestore.rules` dari proyek ini -> **Publish**.
2. Aturan ini menjamin:
   - hanya email di whitelist yang bisa login dan baca data;
   - kredensial Gmail (`config/admin`) **tidak bisa dibaca siapa pun**;
   - user tidak bisa menaikkan perannya sendiri menjadi admin;
   - bukti transfer hanya bisa dibaca pembuatnya dan admin.

### 5.5 Ambil konfigurasi web

1. Ikon **gear** (Project settings) -> tab **General** -> bagian **Your apps**
   -> ikon **</>** (Web).
2. Beri nama (contoh `web`) -> Register (tanpa Hosting).
3. Salin nilai `firebaseConfig` ke `.env.local`:

```bash
NEXT_PUBLIC_FIREBASE_API_KEY=AIza...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=nabung-yuks.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=nabung-yuks
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=1234567890
NEXT_PUBLIC_FIREBASE_APP_ID=1:1234567890:web:abc123
```

4. Restart `npm run dev`.

### 5.6 Bootstrap super admin (sekali)

1. Buka `http://localhost:3000` -> **Masuk dengan Google**.
2. Login dengan **`dhamashidqiputra2007@mail.ugm.ac.id`**.
3. Muncul layar "Halo, Super Admin pertama!" -> klik **Mulai setup awal**.
4. Selesai: whitelist otomatis dibuat, emailmu terdaftar sebagai admin.
   Email lain tetap ditolak sampai kamu menambahkannya di **Admin Panel > Akses**.

### 5.7 (Opsional tapi disarankan) App Check

1. **App Check** -> Apps -> **reCAPTCHA Enterprise / v3** atau **Custom Check**.
2. Untuk tahap awal bisa juga dibiarkan matikan; aturan Firestore sudah
   menjadi lapisan keamanan utama.

---

## 6. Deploy ke Vercel lewat GitHub

### 6.1 Push ke GitHub

```bash
cd together-finance
git init
git add .
git commit -m "feat: nabung yuks siap deploy"
git branch -M main
git remote add origin https://github.com/<username>/nabung-yuks.git
git push -u origin main
```

> Pastikan `.env.local` TIDAK ikut ter-push (sudah diblokir oleh `.gitignore`).

### 6.2 Import di Vercel

1. Buka https://vercel.com/new -> pilih repo `nabung-yuks` -> **Import**.
2. Framework otomatis terdeteksi **Next.js** -> jangan ubah apapun di build.
3. Buka bagian **Environment Variables** dan tambahkan 5 variabel
   `NEXT_PUBLIC_FIREBASE_*` (nilai sama dengan `.env.local`).
   Opsional (bagian 7): `VERIFY_SECRET` dan `FIREBASE_SERVICE_ACCOUNT`.
4. **Deploy**.

### 6.3 Daftarkan domain ke Firebase (WAJIB setelah deploy)

1. Salin domain dari Vercel, contoh `nabung-yuks.vercel.app`
   (juga domain kustom kamu bila ada).
2. Firebase Console -> **Authentication** -> **Settings** ->
   **Authorized domains** -> **Add domain** -> tempel domain Vercel.
3. Selesai: login di domain produksi langsung berfungsi.

### 6.4 Redeploy setiap perubahan

Setiap `git push` ke `main` otomatis memicu deploy baru di Vercel. Tidak ada
langkah manual tambahan.

---

## 7. Setup Email API (verifikasi transfer otomatis)

Fitur ini **opsional**. Tanpa fitur ini, verifikasi tetap bisa dilakukan manual
lewat Admin Panel > Verifikasi (buka bukti, klik Setujui/Tolak).

### 7.1 Aktifkan Gmail API + OAuth consent

1. Buka https://console.cloud.google.com -> pilih **proyek Firebase kamu**
   (dropdown atas) supaya satu proyek.
2. **APIs & Services > Library** -> cari **Gmail API** -> **Enable**.
3. **APIs & Services > OAuth consent screen**:
   - User type: **External** -> Create.
   - Isi App name + email -> Save.
   - **Scopes**: tambahkan `https://www.googleapis.com/auth/gmail.readonly`.
   - **Test users**: tambahkan email Gmail yang akan dipakai menerima notifikasi
     bank (email milikmu sendiri).
   - Terakhir: **PUBLISH APP** -> In production.
     (PENTING: tanpa publish, refresh token hangus setiap 7 hari.)

### 7.2 Buat Client ID/Secret

1. **APIs & Services > Credentials** -> **Create credentials** ->
   **OAuth client ID** -> **Web application**.
2. **Authorized redirect URIs** isi:
   `https://developers.google.com/oauthplayground`
3. Simpan **Client ID** dan **Client secret** (dipakai di langkah 7.4).

### 7.3 Dapatkan refresh token lewat OAuth Playground

1. Buka https://developers.google.com/oauthplayground.
2. Ikoningan roda gigi (kanan atas) -> centang **Use your own OAuth
   credentials** -> isi Client ID & Client secret dari 7.2.
3. Kolom kiri: masukkan scope `https://www.googleapis.com/auth/gmail.readonly`
   -> **Authorize APIs** -> pilih akun -> izinkan (bila muncul
   "app not verified", klik **Advanced -> Go to ... (unsafe)** karena ini
   aplikasimu sendiri).
4. **Exchange authorization code for tokens** -> centang **Auto-refresh the
   token before it expires** -> salin **Refresh token**.

### 7.4 Masukkan lewat Admin Panel (bukan hardcode!)

1. Buka aplikasi sebagai admin -> **Admin Panel > Email API**.
2. Isi: Client ID, Client secret, Refresh token,
   **Pengirim mengandung** (nama/nomor sender bank, contoh `SEABANK` atau
   `no-reply@bankabc.co.id`), **Subjek/isi mengandung** (contoh
   `Anda menerima transfer`).
3. **Simpan kredensial** -> tersimpan di dokumen server-only
   `config/admin` yang **tidak bisa dibaca siapa pun** (aturan Firestore:
   `allow read: if false`).

### 7.5 Aktifkan pengecekan otomatis (cron harian)

1. Buat secret acak: `openssl rand -hex 24`.
2. Di Vercel -> Project Settings -> Environment Variables tambahkan:
   - `VERIFY_SECRET` = secret di atas.
   - `FIREBASE_SERVICE_ACCOUNT` = isi JSON service account.
     Ambil di Firebase Console -> **Project settings > Service accounts** ->
     **Generate new private key** -> salin SELURUH isi JSON
     (boleh mentah, boleh di-encode base64).
3. `vercel.json` sudah menyertakan cron harian pukul 02.00 UTC yang memanggil
   `/api/verify`. Bisa juga ditekan manual lewat Admin Panel > Email API >
   **Jalankan pengecekan** (isi VERIFY_SECRET pada form).

> Catatan: cron pada plan Hobby Vercel berjalan 1x sehari. Untuk frekuensi
> lebih tinggi, panggil `/api/verify?secret=...` dari scheduler lain.

---

## 8. Mode Pengembangan (sandbox admin)

Cara pakai:

1. Masuk Admin Panel > **Ringkasan** > nyalakan **Mode Pengembangan**.
2. Yang terjadi:
   - **Semua** perubahan admin (nabung, goals, whitelist, pembayaran,
     verifikasi) hanya tersimpan di `localStorage` perangkat admin;
     **database dan sistem asli 100% tidak tersentuh**.
   - Selama aktif, semua user lain otomatis melihat halaman
     **"Maaf, sedang maintenance"** dengan ilustrasi robot.
   - Admin sendiri melihat strip kuning "Mode pengembangan aktif" + badge
     DEV MODE.
3. Matikan mode -> semua data sandbox **dibuang permanen**, database kembali
   normal untuk semua orang.

Catatan keamanan: karena pemblokiran dilakukan di lapisan aplikasi (client),
mode ini dirancang untuk **uji coba aman**, bukan isolasi kriptografis. Data
asli tetap dilindungi aturan Firestore secara penuh.

---

## 9. Poin penting performa (kenapa ringan)

1. **Dependencies minim** - hanya `firebase`, `lucide-react`, `next`, `react`.
   Tidak ada library animasi/form/gcdu Tambahan.
2. **Tanpa font eksternal** - memakai system-ui; 0 request font, 0 layout shift.
3. **Animasi hanya transform/opacity** (diperscepat GPU) + dukungan
   `prefers-reduced-motion`. Tidak ada shadow blur besar berulang.
4. **Gambar dikompres di perangkat** sebelum dikirim (bukti < 700 KB, gambar
   goal/QRIS < 300 KB) - hemat kuota pembuka halaman.
5. **Bukti dimuat lazy** - gambar bukti hanya diambil saat baris riwayat dibuka.
6. **Ilustrasi SVG inline** - tajam di semua layar, 0 request gambar.
7. Output `next build`: halaman utama ~ 87-215 KB First Load JS - terasa instan
   di jaringan 3G maupun laptop tua.

---

## 10. Troubleshooting cepat

| Gejala | Penyebab | Solusi |
| --- | --- | --- |
| Layar "Konfigurasi belum lengkap" | `.env.local` kosong/salah nama | Salin `.env.local.example` -> isi -> restart dev server |
| `auth/unauthorized-domain` saat login | Domain belum didaftarkan | Authentication > Settings > Authorized domains > tambahkan domain |
| Layar "Akses belum diizinkan" | Email belum di whitelist | Super admin: Admin Panel > Akses > tambahkan email |
| Tombol "Mulai setup awal" tidak muncul | Login bukan dengan super admin default | Logout, login dengan `dhamashidqiputra2007@mail.ugm.ac.id` |
| `MISSING_OR_INVALID_PERMISSIONS` / permission denied | Aturan Firestore belum dipasang | Tempel `firestore.rules` > Publish (bagian 5.4) |
| `ERESOLVE` saat `npm install` | Versi Node/dependensi bentrok | Pastikan Node 18.17+; ulangi `npm install` di folder bersih |
| Port 3000 dipakai | Proses lain | `npm run dev -- -p 3001` |
| Popup Google tertutup sendiri | Popup diblokir browser | Izinkan popup untuk domain aplikasi |
| Refresh token Google selalu hangus | App OAuth masih di mode Testing | Publish consent screen ke **In production** (bagian 7.1) |
| `/api/verify` balas 501 | Env belum lengkap | Set `VERIFY_SECRET` + `FIREBASE_SERVICE_ACCOUNT` di Vercel |
| `Firestore PATCH gagal: 403` | Service account tidak punya akses | Pastikan JSON service account dari proyek yang benar |
| Bukti gagal kirim "terlalu besar" | Foto 12MP langsung ditempel | Aplikasi sudah kompres otomatis; jika tetap gagal, potong gambar |

---

## 11. Checklist go-live

- [ ] `npm run build` sukses tanpa error (sudah diverifikasi)
- [ ] Aturan Firestore terpasang (bagian 5.4)
- [ ] Bootstrap super admin selesai (bagian 5.6)
- [ ] Domain Vercel terdaftar di Authorized domains (bagian 6.3)
- [ ] Env Vercel: 5 variabel `NEXT_PUBLIC_FIREBASE_*` terisi
- [ ] (Opsional) Email API terisi + cron aktif
- [ ] Uji alur: login anggota non-admin -> ditolak; tambah email -> login sukses
- [ ] Uji Dev Mode: aktifkan -> user lain lihat maintenance -> matikan -> data asli tak berubah
- [ ] Uji nabung: unggah bukti -> admin verifikasi -> progres goal naik

Selamat menabung bareng!
