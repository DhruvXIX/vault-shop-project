"use client";

import { useRef, useState } from "react";

type ImageItem = { key: string; alt: string; url: string; preview: string };

async function compressImage(file: File, maxEdge = 1600): Promise<{ blob: Blob; contentType: string }> {
  if (!file.type.startsWith("image/")) throw new Error(`${file.name} is not an image.`);
  if (file.size > 15 * 1024 * 1024) throw new Error(`${file.name} is larger than 15 MB.`);

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not process image in this browser.");
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.82));
  if (!blob) throw new Error("Could not compress image.");
  return { blob, contentType: blob.type || "image/webp" };
}

export function ImageUploader({
  storeId,
  initial = [],
  disabled = false,
  maxImages = 8,
}: {
  storeId: string;
  initial?: ImageItem[];
  disabled?: boolean;
  maxImages?: number;
}) {
  const [images, setImages] = useState<ImageItem[]>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFiles(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    setBusy(true);
    try {
      const next = [...images];
      for (const file of Array.from(files).slice(0, maxImages - next.length)) {
        const { blob, contentType } = await compressImage(file);
        const presignRes = await fetch("/api/uploads/presign", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ storeId, contentType }),
        });
        const data = (await presignRes.json()) as { uploadUrl?: string; key?: string; publicUrl?: string | null; error?: string };
        if (!presignRes.ok || !data.uploadUrl || !data.key) throw new Error(data.error ?? "Could not start upload.");

        const put = await fetch(data.uploadUrl, {
          method: "PUT",
          headers: { "Content-Type": contentType },
          body: blob,
        });
        if (!put.ok) throw new Error("Upload failed. Check the R2 bucket and CORS settings.");

        next.push({
          key: data.key,
          alt: file.name.replace(/\.[^.]+$/, ""),
          url: data.publicUrl ?? "",
          preview: data.publicUrl ?? URL.createObjectURL(blob),
        });
      }
      setImages(next);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function move(index: number, delta: number) {
    setImages((current) => {
      const next = [...current];
      const target = index + delta;
      const from = next[index];
      const to = next[target];
      if (!from || !to) return current;
      next[index] = to;
      next[target] = from;
      return next;
    });
  }

  function makeCover(index: number) {
    setImages((current) => {
      const next = [...current];
      const [item] = next.splice(index, 1);
      return item ? [item, ...next] : current;
    });
  }

  return (
    <div className="field">
      <label htmlFor="productImages">Product images</label>
      <input
        id="productImages"
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        multiple
        disabled={disabled || busy || images.length >= maxImages}
        onChange={(e) => handleFiles(e.target.files)}
      />
      <div className="help">
        Up to {maxImages} images. Files are compressed to WebP in your browser, then uploaded to storage. The first image is the cover.
      </div>
      {busy ? <div className="help">Uploading…</div> : null}
      {error ? <div className="field-error" role="alert">{error}</div> : null}

      {images.length > 0 ? (
        <div className="image-grid">
          {images.map((image, index) => (
            <div key={image.key} className="image-tile">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image.preview} alt={image.alt || `Product image ${index + 1}`} />
              {index === 0 ? <span className="pill ACTIVE">Cover</span> : null}
              <div className="image-actions">
                {index !== 0 ? (
                  <button type="button" className="link" onClick={() => makeCover(index)}>Cover</button>
                ) : null}
                <button type="button" className="link" onClick={() => move(index, -1)} disabled={index === 0}>←</button>
                <button type="button" className="link" onClick={() => move(index, 1)} disabled={index === images.length - 1}>→</button>
                <button type="button" className="link" onClick={() => setImages((c) => c.filter((_, i) => i !== index))}>Remove</button>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <input type="hidden" name="images" value={JSON.stringify(images.map(({ key, alt, url }) => ({ key, alt, url })))} />
    </div>
  );
}
