import { createClient } from "@/utils/db/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import SubmissionStatusSelect from "../SubmissionStatusSelect";

type BuyLink = { url?: string; label?: string };

export default async function AdminBookSubmissionDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: row, error } = await supabase.from("book_submissions").select("*").eq("id", id).maybeSingle();

  if (error) {
    return (
      <div className="max-w-lg">
        <Link href="/admin/book-submissions" className="inline-flex items-center text-sm font-medium text-gray-500 hover:text-gray-900 mb-6">
          ← Back to submissions
        </Link>
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          You may not have access to this submission (admin role required), or the RLS policies are not installed.{" "}
          <span className="opacity-80">({error.message})</span>
        </div>
      </div>
    );
  }

  if (!row) {
    notFound();
  }

  const buyLinks: BuyLink[] = Array.isArray(row.buy_links)
    ? row.buy_links
    : typeof row.buy_links === "object" && row.buy_links !== null
      ? (row.buy_links as BuyLink[])
      : [];

  return (
    <div className="max-w-3xl">
      <Link
        href="/admin/book-submissions"
        className="inline-flex items-center text-sm font-medium text-gray-500 hover:text-gray-900 mb-6"
      >
        ← Back to submissions
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{row.title}</h1>
          <p className="text-gray-600 mt-1">{row.author_name || "Author not provided"}</p>
        </div>
        <div className="shrink-0">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Status</p>
          <SubmissionStatusSelect id={row.id} currentStatus={row.status || "pending"} />
        </div>
      </div>

      <div className="space-y-6">
        <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">Book details</h2>
          <dl className="grid gap-3 text-sm">
            <div>
              <dt className="text-gray-500">Publisher</dt>
              <dd className="text-gray-900 font-medium">{row.publisher_name || "—"}</dd>
            </div>
            <div>
              <dt className="text-gray-500">Language / year / pages</dt>
              <dd className="text-gray-900">
                {[row.language, row.release_year, row.pages ? `${row.pages} pp.` : null].filter(Boolean).join(" · ") || "—"}
              </dd>
            </div>
            {row.genre && row.genre.length > 0 ? (
              <div>
                <dt className="text-gray-500">Genres</dt>
                <dd className="text-gray-900">{row.genre.join(", ")}</dd>
              </div>
            ) : null}
            <div>
              <dt className="text-gray-500">Description</dt>
              <dd className="text-gray-900 whitespace-pre-wrap">{row.description || "—"}</dd>
            </div>
            <div>
              <dt className="text-gray-500">Plot / synopsis</dt>
              <dd className="text-gray-900 whitespace-pre-wrap">{row.plot || "—"}</dd>
            </div>
          </dl>
        </section>

        <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">Cover &amp; links</h2>
          <div className="flex flex-col md:flex-row gap-6">
            <div className="w-32 shrink-0 aspect-[2/3] bg-gray-100 rounded-lg overflow-hidden border border-gray-200">
              {row.cover_image_url ? (
                <img src={row.cover_image_url} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-gray-400 p-2 text-center">No cover</div>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-gray-500 mb-1">Cover URL</p>
              {row.cover_image_url ? (
                <a href={row.cover_image_url} className="text-sm text-blue-600 break-all hover:underline" target="_blank" rel="noreferrer">
                  {row.cover_image_url}
                </a>
              ) : (
                <p className="text-sm text-gray-600">—</p>
              )}
              <p className="text-xs text-gray-500 mt-4 mb-1">Buy links</p>
              {buyLinks.length > 0 ? (
                <ul className="space-y-2">
                  {buyLinks.map((l, i) => (
                    <li key={i}>
                      <span className="text-sm text-gray-600">{l.label || "Link"}: </span>
                      {l.url ? (
                        <a href={l.url} className="text-sm text-blue-600 break-all hover:underline" target="_blank" rel="noreferrer">
                          {l.url}
                        </a>
                      ) : (
                        "—"
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-gray-600">—</p>
              )}
            </div>
          </div>
        </section>

        <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">Submitter</h2>
          <dl className="grid gap-2 text-sm">
            <div>
              <dt className="text-gray-500">Email</dt>
              <dd>
                <a href={`mailto:${row.submitter_email}`} className="text-blue-600 font-medium hover:underline">
                  {row.submitter_email}
                </a>
              </dd>
            </div>
            {row.submitter_name ? (
              <div>
                <dt className="text-gray-500">Name</dt>
                <dd className="text-gray-900">{row.submitter_name}</dd>
              </div>
            ) : null}
            <div>
              <dt className="text-gray-500">Submitted at</dt>
              <dd className="text-gray-900">
                {row.created_at
                  ? new Date(row.created_at).toLocaleString(undefined, { dateStyle: "full", timeStyle: "short" })
                  : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-gray-500">Additional notes</dt>
              <dd className="text-gray-900 whitespace-pre-wrap">{row.additional_notes || "—"}</dd>
            </div>
          </dl>
        </section>

        <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:flex-wrap">
          <Link
            href={`/admin/books/new?fromSubmission=${row.id}`}
            className="inline-flex min-h-[44px] touch-manipulation items-center justify-center rounded-md bg-brand px-4 py-2.5 text-center text-sm font-medium text-white transition-colors hover:bg-brand/90 active:bg-brand/80"
          >
            Add book to catalog
          </Link>
          <Link
            href="/submit-book"
            className="inline-flex min-h-[44px] touch-manipulation items-center justify-center rounded-md border border-gray-300 px-4 py-2.5 text-center text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 active:bg-gray-100"
            target="_blank"
            rel="noreferrer"
          >
            Open public form
          </Link>
        </div>
      </div>
    </div>
  );
}
