import { createClient } from "@/utils/db/server";
import BookForm from "../BookForm";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";

type BuyLink = { url: string; label: string };

function normalizeBuyLinks(raw: unknown): BuyLink[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw
      .map((item) => {
        if (item && typeof item === "object" && "url" in item) {
          const o = item as { url?: string; label?: string };
          return { url: (o.url || "").trim(), label: (o.label || "Buy now").trim() || "Buy now" };
        }
        return { url: "", label: "Buy now" };
      })
      .filter((l) => l.url.length > 0);
  }
  return [];
}

function matchByName(
  rows: { id: string; name: string }[] | null | undefined,
  name: string | null | undefined
): string {
  if (!name?.trim() || !rows?.length) return "";
  const target = name.trim().toLowerCase();
  const exact = rows.find((r) => r.name?.toLowerCase() === target);
  if (exact) return exact.id;
  const contains = rows.find(
    (r) =>
      r.name &&
      (target.includes(r.name.toLowerCase()) || r.name.toLowerCase().includes(target))
  );
  return contains?.id ?? "";
}

export default async function NewBookPage({
  searchParams,
}: {
  searchParams: Promise<{ fromSubmission?: string }>;
}) {
  const params = await searchParams;
  const fromSubmissionId = params.fromSubmission?.trim() || "";

  const supabase = await createClient();

  const { data: authors } = await supabase.from("authors").select("id, name").order("name");
  const { data: publishers } = await supabase.from("publishers").select("id, name").order("name");

  const { data: customSections } = await supabase
    .from("home_sections")
    .select("id, title")
    .eq("type", "manual_custom")
    .eq("is_active", true)
    .order("order_index");

  let prefillBook: Record<string, unknown> | undefined;
  let submissionBanner: {
    id: string;
    title: string;
    submitterEmail: string;
    submitterName: string | null;
    additionalNotes: string | null;
    authorMatched: boolean;
    publisherMatched: boolean;
  } | null = null;
  let submissionLoadError: string | null = null;

  if (fromSubmissionId) {
    const { data: sub, error: subErr } = await supabase
      .from("book_submissions")
      .select("*")
      .eq("id", fromSubmissionId)
      .maybeSingle();

    if (subErr) {
      submissionLoadError = subErr.message;
    } else if (!sub) {
      submissionLoadError = "Submission not found or you do not have access.";
    } else {
      const authorList = authors || [];
      const publisherList = publishers || [];
      const authorId = matchByName(authorList, sub.author_name);
      const publisherId = matchByName(publisherList, sub.publisher_name);

      const buyLinks = normalizeBuyLinks(sub.buy_links);

      const genreArr = Array.isArray(sub.genre) ? sub.genre.filter((g: unknown) => typeof g === "string") : [];

      prefillBook = {
        title: sub.title,
        description: sub.description ?? "",
        plot: sub.plot ?? "",
        cover_image_url: sub.cover_image_url ?? "",
        release_year: sub.release_year ?? undefined,
        pages: sub.pages ?? undefined,
        language: sub.language || "Telugu",
        genre: genreArr,
        buy_links: buyLinks.length > 0 ? buyLinks : undefined,
        author_id: authorId || undefined,
        publisher_id: publisherId || undefined,
      };

      submissionBanner = {
        id: sub.id,
        title: sub.title,
        submitterEmail: sub.submitter_email,
        submitterName: sub.submitter_name,
        additionalNotes: sub.additional_notes,
        authorMatched: !!authorId,
        publisherMatched: !!publisherId,
      };
    }
  }

  return (
    <div>
      <Link href="/admin/books" className="inline-flex items-center text-sm font-medium text-gray-500 hover:text-gray-900 mb-6">
        <ChevronLeft className="w-4 h-4 mr-1" />
        Back to Books
      </Link>
      <h1 className="text-2xl font-bold text-gray-900 mb-2">Add New Book</h1>

      {fromSubmissionId && submissionLoadError && (
        <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Could not pre-fill from submission: {submissionLoadError}
        </div>
      )}

      {submissionBanner && !submissionLoadError && (
        <div className="mb-6 rounded-xl border border-blue-100 bg-blue-50/80 px-4 py-4 text-sm text-gray-800 space-y-2">
          <p className="font-semibold text-gray-900">Prefilled from submission</p>
          <p>
            <Link href={`/admin/book-submissions/${submissionBanner.id}`} className="text-blue-700 font-medium hover:underline">
              View original submission
            </Link>
            <span className="text-gray-500"> · Submitter: </span>
            <a href={`mailto:${submissionBanner.submitterEmail}`} className="text-blue-700 hover:underline">
              {submissionBanner.submitterEmail}
            </a>
            {submissionBanner.submitterName ? ` (${submissionBanner.submitterName})` : ""}
          </p>
          {submissionBanner.additionalNotes ? (
            <div className="pt-2 border-t border-blue-100">
              <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">Submitter notes</p>
              <p className="text-gray-800 whitespace-pre-wrap">{submissionBanner.additionalNotes}</p>
            </div>
          ) : null}
          {(!submissionBanner.authorMatched || !submissionBanner.publisherMatched) ? (
            <p className="text-amber-800 text-xs pt-1">
              {!submissionBanner.authorMatched ? "No catalog author matched the submitted name — pick Author manually. " : ""}
              {!submissionBanner.publisherMatched ? "No catalog publisher matched — pick Publisher manually." : ""}
            </p>
          ) : null}
        </div>
      )}

      <BookForm
        key={fromSubmissionId || "new-empty"}
        book={prefillBook}
        authors={authors || []}
        publishers={publishers || []}
        customSections={customSections || []}
        initialAuthorIds={fromSubmissionId && prefillBook?.author_id ? [prefillBook.author_id as string] : []}
      />
    </div>
  );
}
