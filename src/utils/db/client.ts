import { PostgrestClient } from "@supabase/postgrest-js";

/**
 * Browser data client. Queries go through the same-origin /api/db proxy, which
 * attaches the httpOnly session cookie's JWT before forwarding to PostgREST.
 */
export function createClient() {
  const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost";
  const db = new PostgrestClient(`${origin}/api/db`, {
    fetch: (input, init) => fetch(input, { ...init, credentials: "same-origin" }),
  });

  const auth = {
    async getUser() {
      try {
        const res = await fetch("/api/auth/me", { credentials: "same-origin", cache: "no-store" });
        const json = await res.json();
        return { data: { user: json.user ?? null }, error: null };
      } catch {
        return { data: { user: null }, error: null };
      }
    },
  };

  const storage = {
    from(bucket: string) {
      return {
        async upload(path: string, file: File) {
          const body = new FormData();
          body.append("file", file);
          body.append("path", path);
          const res = await fetch(`/api/storage/${bucket}`, {
            method: "POST",
            body,
            credentials: "same-origin",
          });
          if (!res.ok) {
            const j = await res.json().catch(() => ({}));
            return { data: null, error: { message: j.error || "Upload failed" } };
          }
          return { data: { path }, error: null };
        },
        getPublicUrl(path: string) {
          return { data: { publicUrl: `/uploads/${bucket}/${path}` } };
        },
      };
    },
  };

  return Object.assign(db, { auth, storage });
}
