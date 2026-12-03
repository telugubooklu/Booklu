import { NextResponse } from "next/server";
import { pool } from "@/lib/pg";
import { getSessionUser } from "@/lib/session";

const BOT_PATTERN =
  /bot|crawler|spider|crawling|headless|slurp|curl|wget|python-requests|go-http-client|uptime|pingdom|lighthouse|pagespeed/i;

function detectDeviceType(userAgent: string): "mobile" | "tablet" | "desktop" {
  if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(userAgent)) {
    return "tablet";
  }
  if (/mobile|iphone|ipod|blackberry|opera mini|iemobile|wpdesktop/i.test(userAgent)) {
    return "mobile";
  }
  return "desktop";
}

function normalizeReferrer(raw: unknown, requestHost: string | null): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  try {
    const url = new URL(trimmed);
    if (requestHost && url.host === requestHost) {
      return null;
    }
    return url.hostname.replace(/^www\./, "").slice(0, 200);
  } catch {
    return trimmed.slice(0, 200);
  }
}

export async function POST(req: Request) {
  try {
    const userAgent = req.headers.get("user-agent") || "";
    if (!userAgent || BOT_PATTERN.test(userAgent)) {
      return NextResponse.json({ ok: true, skipped: "bot" });
    }

    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    const rawPath = typeof body?.path === "string" ? body.path.trim() : "";

    if (!rawPath || !rawPath.startsWith("/") || rawPath.startsWith("/admin") || rawPath.startsWith("/api")) {
      return NextResponse.json({ ok: true, skipped: "path" });
    }

    const path = rawPath.split("?")[0].slice(0, 500) || "/";
    const sessionId =
      typeof body?.sessionId === "string" && body.sessionId.trim()
        ? body.sessionId.trim().slice(0, 100)
        : null;
    const referrer = normalizeReferrer(body?.referrer, req.headers.get("host"));
    const deviceType = detectDeviceType(userAgent);
    const country =
      req.headers.get("cf-ipcountry") ||
      req.headers.get("x-vercel-ip-country") ||
      req.headers.get("x-country") ||
      null;

    const user = await getSessionUser().catch(() => null);

    await pool.query(
      `INSERT INTO public.page_views (path, referrer, session_id, user_id, device_type, country)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [path, referrer, sessionId, user?.id ?? null, deviceType, country ? country.slice(0, 16) : null]
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Analytics track error:", err);
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
