const OPTIMIZED_IMAGE_HOSTS = new Set([
  "media.newindianexpress.com",
  "jaipurbookmark.org",
]);

export function shouldUnoptimizeImage(url?: string | null) {
  if (!url) return true;

  try {
    const parsed = new URL(url);
    const isHttps = parsed.protocol === "https:";
    return !(isHttps && OPTIMIZED_IMAGE_HOSTS.has(parsed.hostname));
  } catch {
    return true;
  }
}
