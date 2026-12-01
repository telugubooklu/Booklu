import { createClient } from "@/utils/db/server";
import Link from "next/link";
import { Inbox, ExternalLink } from "lucide-react";
import PublicRequestStatusSelect from "./PublicRequestStatusSelect";

type BookSubmissionRow = {
  id: string;
  title: string;
  author_name: string | null;
  submitter_email: string;
  submitter_name: string | null;
  status: string;
  created_at: string;
};

type RequestChangeRow = {
  id: string;
  book_title: string | null;
  book_author: string | null;
  details: string;
  submitter_name: string | null;
  submitter_email: string;
  status: string;
  created_at: string;
};

type BookIssueRow = {
  id: string;
  book_id: string | null;
  issue_type: string;
  details: string | null;
  submitter_name: string | null;
  submitter_email: string;
  status: string;
  created_at: string;
};

function formatWhen(value: string | null | undefined) {
  if (!value) return "—";
  return new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function matchesQ(values: Array<string | null | undefined>, q: string) {
  if (!q) return true;
  const p = q.toLowerCase();
  return values.some((v) => (v || "").toLowerCase().includes(p));
}

export default async function AdminPublicRequests({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;
  const rawQ = params.q?.trim() || "";
  const safeQ = rawQ.replace(/[%_,()]/g, "").trim();
  const supabase = await createClient();

  const [bookSubmissionsRes, requestChangesRes, bookIssuesRes] = await Promise.all([
    supabase.from("book_submissions").select("*").order("created_at", { ascending: false }).limit(100),
    supabase.from("request_change_tickets").select("*").order("created_at", { ascending: false }).limit(100),
    supabase.from("book_issue_reports").select("*").order("created_at", { ascending: false }).limit(100),
  ]);

  const bookSubmissions = ((bookSubmissionsRes.data || []) as BookSubmissionRow[]).filter((row) =>
    matchesQ([row.title, row.author_name, row.submitter_name, row.submitter_email], safeQ)
  );
  const requestChanges = ((requestChangesRes.data || []) as RequestChangeRow[]).filter((row) =>
    matchesQ([row.book_title, row.book_author, row.submitter_name, row.submitter_email, row.details], safeQ)
  );
  const bookIssues = ((bookIssuesRes.data || []) as BookIssueRow[]).filter((row) =>
    matchesQ([row.issue_type, row.submitter_name, row.submitter_email, row.details], safeQ)
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-bold text-gray-900 sm:text-2xl">
          <Inbox className="h-7 w-7 shrink-0 text-[#8A3B43]" />
          Public requests inbox
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Combined intake from Submit a Book, Request Changes, and Update Missing/Incorrect Information.
        </p>
      </div>

      {(bookSubmissionsRes.error || requestChangesRes.error || bookIssuesRes.error) && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Some tables could not be read. Make sure you ran{" "}
          <code className="font-mono text-xs">supabase_public_feedback_admin_rls.sql</code> and your user role is admin.
        </div>
      )}

      {rawQ && (
        <p className="text-sm text-gray-500">
          Filtered by &quot;{rawQ}&quot; —{" "}
          <Link href="/admin/public-requests" className="text-brand font-medium hover:underline">
            Clear
          </Link>
        </p>
      )}

      <section className="-mx-4 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm sm:mx-0">
        <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-4 py-3">
          <h2 className="text-sm font-semibold text-gray-800">Submit a Book</h2>
          <Link href="/admin/book-submissions" className="text-xs text-blue-700 hover:underline inline-flex items-center gap-1">
            Open full view <ExternalLink className="w-3 h-3" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="py-2.5 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Submitted</th>
                <th className="py-2.5 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Book</th>
                <th className="py-2.5 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Submitter</th>
                <th className="py-2.5 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {bookSubmissions.length > 0 ? (
                bookSubmissions.slice(0, 20).map((row) => (
                  <tr key={row.id} className="hover:bg-gray-50">
                    <td className="py-2.5 px-4 text-xs text-gray-600">{formatWhen(row.created_at)}</td>
                    <td className="py-2.5 px-4 text-sm text-gray-900">
                      <Link href={`/admin/book-submissions/${row.id}`} className="font-medium hover:underline">
                        {row.title}
                      </Link>
                      <div className="text-xs text-gray-500">{row.author_name || "—"}</div>
                    </td>
                    <td className="py-2.5 px-4 text-xs text-gray-700">
                      <div>{row.submitter_email}</div>
                      {row.submitter_name ? <div className="text-gray-500">{row.submitter_name}</div> : null}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-gray-700">{row.status}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="py-8 px-4 text-center text-sm text-gray-500">No rows.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="-mx-4 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm sm:mx-0">
        <div className="border-b border-gray-200 bg-gray-50 px-4 py-3">
          <h2 className="text-sm font-semibold text-gray-800">Request Changes</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="py-2.5 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Submitted</th>
                <th className="py-2.5 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Book</th>
                <th className="py-2.5 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Details</th>
                <th className="py-2.5 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Submitter</th>
                <th className="py-2.5 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {requestChanges.length > 0 ? (
                requestChanges.slice(0, 30).map((row) => (
                  <tr key={row.id} className="hover:bg-gray-50">
                    <td className="py-2.5 px-4 text-xs text-gray-600">{formatWhen(row.created_at)}</td>
                    <td className="py-2.5 px-4 text-sm text-gray-900">
                      <div className="font-medium">{row.book_title || "—"}</div>
                      <div className="text-xs text-gray-500">{row.book_author || "—"}</div>
                    </td>
                    <td className="py-2.5 px-4 text-xs text-gray-700 max-w-[360px]">
                      <p className="line-clamp-3 whitespace-pre-wrap">{row.details}</p>
                    </td>
                    <td className="py-2.5 px-4 text-xs text-gray-700">
                      <div>{row.submitter_email}</div>
                      {row.submitter_name ? <div className="text-gray-500">{row.submitter_name}</div> : null}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-gray-700">
                      <PublicRequestStatusSelect table="request_change_tickets" id={row.id} currentStatus={row.status || "new"} />
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-8 px-4 text-center text-sm text-gray-500">No rows.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="-mx-4 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm sm:mx-0">
        <div className="border-b border-gray-200 bg-gray-50 px-4 py-3">
          <h2 className="text-sm font-semibold text-gray-800">Update Missing/Incorrect Information</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="py-2.5 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Submitted</th>
                <th className="py-2.5 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Issue type</th>
                <th className="py-2.5 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Details</th>
                <th className="py-2.5 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Submitter</th>
                <th className="py-2.5 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {bookIssues.length > 0 ? (
                bookIssues.slice(0, 30).map((row) => (
                  <tr key={row.id} className="hover:bg-gray-50">
                    <td className="py-2.5 px-4 text-xs text-gray-600">{formatWhen(row.created_at)}</td>
                    <td className="py-2.5 px-4 text-sm text-gray-900">
                      <div className="font-medium">{row.issue_type}</div>
                      <div className="text-xs text-gray-500">{row.book_id ? `Book: ${row.book_id}` : "—"}</div>
                    </td>
                    <td className="py-2.5 px-4 text-xs text-gray-700 max-w-[360px]">
                      <p className="line-clamp-3 whitespace-pre-wrap">{row.details || "—"}</p>
                    </td>
                    <td className="py-2.5 px-4 text-xs text-gray-700">
                      <div>{row.submitter_email}</div>
                      {row.submitter_name ? <div className="text-gray-500">{row.submitter_name}</div> : null}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-gray-700">
                      <PublicRequestStatusSelect table="book_issue_reports" id={row.id} currentStatus={row.status || "new"} />
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-8 px-4 text-center text-sm text-gray-500">No rows.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
