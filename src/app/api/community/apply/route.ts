import { NextResponse } from "next/server";
import { pool } from "@/lib/pg";
import { getSessionUser } from "@/lib/session";
import { COMMUNITY_LABELS } from "@/utils/community";

const VALID_LABELS = new Set<string>(COMMUNITY_LABELS);

function cleanOptionalString(val: unknown): string | null {
  if (typeof val !== "string") return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const name = cleanOptionalString(body.name);
  const submitterEmail = cleanOptionalString(body.submitter_email);
  const rawLabels = Array.isArray(body.role_labels) ? body.role_labels : [];
  const roleLabels = Array.from(
    new Set(
      rawLabels
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim())
        .filter((item) => VALID_LABELS.has(item))
    )
  );

  if (!name || !submitterEmail) {
    return NextResponse.json(
      { error: "Name and email are required." },
      { status: 400 }
    );
  }

  if (roleLabels.length === 0) {
    return NextResponse.json(
      { error: "Please select at least one role label." },
      { status: 400 }
    );
  }

  const bookIds = Array.isArray(body.book_ids)
    ? Array.from(
        new Set(
          body.book_ids.filter(
            (id): id is string => typeof id === "string" && id.trim().length > 0
          )
        )
      )
    : [];

  const sessionUser = await getSessionUser();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const { rows } = await client.query<{ id: string }>(
      `INSERT INTO public.community_profiles (
        name,
        role_labels,
        bio,
        photo_url,
        instagram_url,
        youtube_url,
        twitter_url,
        facebook_url,
        website_url,
        mentioned_books,
        pricing,
        completion_time,
        revision_policy,
        final_deliverables,
        customer_requirements,
        submitter_email,
        submitter_user_id,
        status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, 'pending')
      RETURNING id`,
      [
        name,
        roleLabels,
        cleanOptionalString(body.bio),
        cleanOptionalString(body.photo_url),
        cleanOptionalString(body.instagram_url),
        cleanOptionalString(body.youtube_url),
        cleanOptionalString(body.twitter_url),
        cleanOptionalString(body.facebook_url),
        cleanOptionalString(body.website_url),
        cleanOptionalString(body.mentioned_books),
        cleanOptionalString(body.pricing),
        cleanOptionalString(body.completion_time),
        cleanOptionalString(body.revision_policy),
        cleanOptionalString(body.final_deliverables),
        cleanOptionalString(body.customer_requirements),
        submitterEmail,
        sessionUser?.id ?? null,
      ]
    );

    const profileId = rows[0]?.id;

    if (profileId && bookIds.length > 0) {
      await client.query(
        `INSERT INTO public.community_profile_books (profile_id, book_id)
         SELECT $1, unnest($2::uuid[])
         ON CONFLICT (profile_id, book_id) DO NOTHING`,
        [profileId, bookIds]
      );
    }

    await client.query("COMMIT");
    return NextResponse.json({ ok: true, id: profileId }, { status: 201 });
  } catch (err: unknown) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("[community/apply] submit failed:", err);
    const msg =
      err instanceof Error ? err.message : "Could not submit profile.";
    return NextResponse.json({ error: msg }, { status: 500 });
  } finally {
    client.release();
  }
}
