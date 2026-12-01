import { NextRequest, NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { getSessionUser } from "@/lib/session";
import { pool } from "@/lib/pg";

export const dynamic = "force-dynamic";

const BUCKETS = new Set([
  "author-photos", "book-covers", "hero-media", "promotion-covers",
  "publisher-photos", "avatars", "genre-covers", "community-photos",
]);
// Any signed-in user may upload to these; the rest are admin-only.
const USER_BUCKETS = new Set(["avatars", "book-covers", "community-photos"]);
const MAX_BYTES = 15 * 1024 * 1024;
const ALLOWED_EXT = new Set(["jpg", "jpeg", "png", "webp", "gif", "avif", "mp4", "webm"]);

export async function POST(req: NextRequest, ctx: { params: Promise<{ bucket: string }> }) {
  const { bucket } = await ctx.params;
  if (!BUCKETS.has(bucket)) return NextResponse.json({ error: "Unknown bucket" }, { status: 404 });

  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  if (!USER_BUCKETS.has(bucket)) {
    const { rows } = await pool.query("select role from public.users where id = $1", [user.id]);
    if (rows[0]?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const form = await req.formData();
  const file = form.get("file");
  const rel = String(form.get("path") || "");
  if (!(file instanceof File)) return NextResponse.json({ error: "No file" }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "File too large" }, { status: 413 });

  const clean = rel.split("/").filter((p) => p && p !== "." && p !== "..").join("/");
  const ext = clean.split(".").pop()?.toLowerCase() || "";
  if (!clean || !ALLOWED_EXT.has(ext)) return NextResponse.json({ error: "Invalid file type" }, { status: 400 });

  const root = process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads");
  const dest = path.join(root, bucket, clean);
  if (!dest.startsWith(path.join(root, bucket) + path.sep)) {
    return NextResponse.json({ error: "Bad path" }, { status: 400 });
  }
  await mkdir(path.dirname(dest), { recursive: true });
  await writeFile(dest, Buffer.from(await file.arrayBuffer()));
  return NextResponse.json({ path: clean });
}
