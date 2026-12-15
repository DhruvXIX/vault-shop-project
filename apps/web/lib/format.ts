export function conditionLabel(condition: string) {
  return condition.replaceAll("_", " ");
}

const ALLOWED_IMAGE_HOSTS = new Set([
  "picsum.photos",
  "images.unsplash.com",
  "upload.wikimedia.org",
  "commons.wikimedia.org",
  "m.media-amazon.com",
  "i.imgur.com",
]);

export function safeImage(url?: string | null) {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    const host = u.hostname.toLowerCase();
    const path = u.pathname.toLowerCase();
    const looksLikeImage = /\.(jpg|jpeg|png|webp|gif|avif|svg)$/.test(path);
    const allowedHost = ALLOWED_IMAGE_HOSTS.has(host) || host.endsWith(".r2.cloudflarestorage.com") || host.endsWith(".r2.dev");
    if (!allowedHost && !looksLikeImage) return null;
    // Block obvious non-image pages (e.g. wikipedia article links) unless they are direct image files.
    if (host.endsWith("wikipedia.org") && !path.startsWith("/media/")) return null;
    return u.toString();
  } catch {
    return null;
  }
}

