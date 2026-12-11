/**
 * Kompresi gambar sepenuhnya di sisi klien (tanpa Firebase Storage).
 * File -> canvas resize -> WebP/JPEG -> base64 data URL.
 * Aman untuk disimpan langsung di dokumen Firestore (di bawah 1 MB / dokumen).
 */

export interface CompressedImage {
  dataUrl: string;
  mime: string;
  sizeBytes: number;
  width: number;
  height: number;
  name: string;
}

function loadImage(file: File): Promise<ImageBitmap | HTMLImageElement> {
  return new Promise((resolve, reject) => {
    if (typeof createImageBitmap === "function") {
      createImageBitmap(file)
        .then(resolve)
        .catch(() => {
          /* fallback ke Image di bawah */
          fallback();
        });
      return;
    }
    fallback();

    function fallback() {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("Gagal membaca gambar"));
      };
      img.src = url;
    }
  });
}

function fitDim(w: number, h: number, maxDim: number): { w: number; h: number } {
  const scale = Math.min(1, maxDim / Math.max(w, h));
  return { w: Math.round(w * scale), h: Math.round(h * scale) };
}

function drawCanvas(
  src: ImageBitmap | HTMLImageElement,
  w: number,
  h: number
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "medium";
    ctx.drawImage(src as CanvasImageSource, 0, 0, w, h);
  }
  return canvas;
}

function supportsWebP(): boolean {
  try {
    const c = document.createElement("canvas");
    c.width = 1;
    c.height = 1;
    return c.toDataURL("image/webp").startsWith("data:image/webp");
  } catch {
    return false;
  }
}

function toBlob(
  canvas: HTMLCanvasElement,
  mime: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, mime, quality));
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result));
    fr.onerror = () => reject(new Error("Gagal meng-encode gambar"));
    fr.readAsDataURL(blob);
  });
}

/**
 * Kompres satu file gambar.
 * @param file     File asli dari input
 * @param maxDim   Sisi terpanjang maksimum (px)
 * @param maxKB    Target ukuran maksimum (KB)
 */
export async function compressImageFile(
  file: File,
  maxDim = 1280,
  maxKB = 700
): Promise<CompressedImage> {
  if (!file.type.startsWith("image/")) {
    throw new Error("File bukan gambar");
  }
  const src = await loadImage(file);
  const webp = supportsWebP();
  const mime = webp ? "image/webp" : "image/jpeg";

  let dim = fitDim(src.width, src.height, maxDim);
  const qualities = [0.75, 0.6, 0.45, 0.32];
  let best: { blob: Blob; w: number; h: number } | null = null;

  // Maksimal 3 putaran: turunkan kualitas lalu turunkan dimensi bila masih besar.
  for (let round = 0; round < 3 && !best; round++) {
    const canvas = drawCanvas(src, dim.w, dim.h);
    for (const q of qualities) {
      const blob = await toBlob(canvas, mime, q);
      if (blob && blob.size <= maxKB * 1024) {
        best = { blob, w: dim.w, h: dim.h };
        break;
      }
      if (blob && (!best || blob.size < best.blob.size)) {
        best = { blob, w: dim.w, h: dim.h };
      }
    }
    if (!best) dim = { w: Math.round(dim.w * 0.7), h: Math.round(dim.h * 0.7) };
  }

  if (!best) throw new Error("Gagal mengompres gambar");
  const dataUrl = await blobToDataUrl(best.blob);
  return {
    dataUrl,
    mime: best.blob.type || mime,
    sizeBytes: best.blob.size,
    width: best.w,
    height: best.h,
    name: file.name,
  };
}

/** Ukuran (bytes) dari sebuah data URL base64. */
export function dataUrlBytes(dataUrl: string): number {
  const i = dataUrl.indexOf(",");
  const b64 = i >= 0 ? dataUrl.slice(i + 1) : dataUrl;
  return Math.floor((b64.length * 3) / 4);
}

export function kb(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(0)} KB`;
}
