import { NextResponse } from "next/server";
import { pool } from "@/lib/pg";
import { getSessionUser } from "@/lib/session";

function cleanOptionalString(val: unknown): string | null {
  if (typeof val !== "string") return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function cleanOptionalInt(val: unknown): number | null {
  if (typeof val === "number" && Number.isFinite(val)) return Math.trunc(val);
  if (typeof val === "string" && val.trim() !== "") {
    const parsed = Number.parseInt(val.trim(), 10);
    return Number.isNaN(parsed) ? null : parsed;
  }
  return null;
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const title = cleanOptionalString(body.title);
  const submitterEmail = cleanOptionalString(body.submitter_email);

  if (!title || !submitterEmail) {
    return NextResponse.json(
      { error: "Title and your email are required." },
      { status: 400 }
    );
  }

  const genreArray = Array.isArray(body.genre)
    ? body.genre
        .filter((g): g is string => typeof g === "string")
        .map((g) => g.trim())
        .filter(Boolean)
    : [];

  const buyLinks = Array.isArray(body.buy_links)
    ? body.buy_links.filter(
        (l): l is { url: string; label: string } =>
          typeof l === "object" &&
          l !== null &&
          typeof (l as { url?: unknown }).url === "string" &&
          (l as { url: string }).url.trim().length > 0
      )
    : [];

  const sessionUser = await getSessionUser();

  try {
    const { rows } = await pool.query<{ id: string }>(
      `INSERT INTO public.book_submissions (
        title,
        author_name,
        publisher_name,
        description,
        plot,
        genre,
        language,
        release_year,
        pages,
        cover_image_url,
        buy_links,
        additional_notes,
        submitter_name,
        submitter_email,
        submitter_user_id
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12, $13, $14, $15)
      RETURNING id`,
      [
        title,
        cleanOptionalString(body.author_name),
        cleanOptionalString(body.publisher_name),
        cleanOptionalString(body.description),
        cleanOptionalString(body.plot),
        genreArray.length > 0 ? genreArray : null,
        cleanOptionalString(body.language) || "Telugu",
        cleanOptionalInt(body.release_year),
        cleanOptionalInt(body.pages),
        cleanOptionalString(body.cover_image_url),
        JSON.stringify(buyLinks),
        cleanOptionalString(body.additional_notes),
        cleanOptionalString(body.submitter_name),
        submitterEmail,
        sessionUser?.id ?? null,
      ]
    );

    return NextResponse.json({ id: rows[0]?.id }, { status: 201 });
  } catch (err) {
    console.error("Failed to create book submission:", err);
    return NextResponse.json(
      { error: "Could not submit book." },
      { status: 500 }
    );
  }
}
