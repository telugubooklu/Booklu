import { PostgrestClient } from "@supabase/postgrest-js";
import { clearSessionCookie, getSessionToken, getSessionUser } from "@/lib/session";

/**
 * Server-side data client. Talks to the self-hosted PostgREST service with the
 * current user's session JWT (so Postgres row-level security applies).
 * The `auth` helper keeps the small surface the app uses (getUser / signOut).
 */
export async function createClient() {
  const token = await getSessionToken();
  const db = new PostgrestClient(process.env.POSTGREST_URL || "http://127.0.0.1:3001", {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }),
  });

  const auth = {
    async getUser() {
      const user = await getSessionUser();
      return { data: { user }, error: null };
    },
    async signOut() {
      await clearSessionCookie();
      return { error: null };
    },
  };

  return Object.assign(db, { auth });
}
