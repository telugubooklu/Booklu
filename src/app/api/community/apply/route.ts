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

  const rawServices = Array.isArray(body.services) ? body.services : [];
  const pricingTypes = new Set(["fixed", "starting_from", "hourly", "custom_quote"]);
  const services = rawServices.map((raw) => {
    const service = raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
    const role = cleanOptionalString(service.role_label);
    const pricingType = cleanOptionalString(service.pricing_type);
    return {
      role_label: role && roleLabels.includes(role) ? role : null,
      service_name: cleanOptionalString(service.service_name),
      description: cleanOptionalString(service.description),
      pricing: cleanOptionalString(service.pricing),
      pricing_type: pricingType && pricingTypes.has(pricingType) ? pricingType : null,
      turnaround_time: cleanOptionalString(service.turnaround_time),
      requirements: cleanOptionalString(service.requirements),
      deliverables: cleanOptionalString(service.deliverables),
      notes: cleanOptionalString(service.notes),
    };
  });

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

  if (services.length === 0 || services.length > 12 || services.some((service) => !service.role_label || !service.service_name || !service.description)) {
    return NextResponse.json(
      { error: "Add between 1 and 12 services, each with a selected role, name and description." },
      { status: 400 }
    );
  }

  const serviceFieldLimits: Array<[keyof (typeof services)[number], number]> = [
    ["service_name", 120],
    ["description", 1000],
    ["pricing", 160],
    ["turnaround_time", 160],
    ["requirements", 500],
    ["deliverables", 500],
    ["notes", 1000],
  ];
  if (services.some((service) => serviceFieldLimits.some(([field, limit]) => (service[field]?.length || 0) > limit))) {
    return NextResponse.json(
      { error: "One or more service fields are too long. Shorten them and try again." },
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
        background,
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
        submitter_email_public,
        submitter_user_id,
        status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, 'pending')
      RETURNING id`,
      [
        name,
        roleLabels,
        cleanOptionalString(body.bio),
        cleanOptionalString(body.background),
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
        body.submitter_email_public === true && Boolean(submitterEmail),
        sessionUser?.id ?? null,
      ]
    );

    const profileId = rows[0]?.id;

    if (profileId) {
      for (const [sortOrder, service] of services.entries()) {
        await client.query(
          `INSERT INTO public.community_profile_services (
            profile_id, role_label, service_name, description, pricing, pricing_type,
            turnaround_time, requirements, deliverables, notes, sort_order
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
          [profileId, service.role_label, service.service_name, service.description, service.pricing, service.pricing_type, service.turnaround_time, service.requirements, service.deliverables, service.notes, sortOrder]
        );
      }
    }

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
