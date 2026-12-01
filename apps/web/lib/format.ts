export function conditionLabel(condition: string) {
  return condition.replaceAll("_", " ");
}

export function safeImage(url?: string | null) {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.protocol === "https:" || u.protocol === "http:") return url;
    return null;
  } catch {
    return null;
  }
}
