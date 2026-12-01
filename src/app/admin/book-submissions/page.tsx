import { createClient } from "@/utils/db/server";
import Link from "next/link";
import { Inbox, ChevronRight } from "lucide-react";
import SubmissionStatusSelect from "./SubmissionStatusSelect";

type Row = {
  id: string;
  title: string;
  author_name: string | null;
  submitter_email: string;
  submitter_name: string | null;
  status: string;
  created_at: string;
};

export default async function AdminBookSubmissions({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const params = await searchParams;
  const rawQ = params.q?.trim() || "";
  const safeQ = rawQ.replace(/[%_,()]/g, "").trim();
  const statusFilter = params.status?.trim() || "";

  const supabase = await createClient();

  let query = supabase.from("book_submissions").select("*").order("created_at", { ascending: false });

  if (statusFilter && statusFilter !== "all") {
    query = query.eq("status", statusFilter);
  }

  const { data: rows, error } = await query;

  let list: Row[] = (rows as Row[]) || [];
  if (safeQ) {
    const p = safeQ.toLowerCase();
    list = list.filter(
      (r) =>
        r.title?.toLowerCase().includes(p) ||
        (r.author_name && r.author_name.toLowerCase().includes(p)) ||
        r.submitter_email?.toLowerCase().includes(p) ||
        (r.submitter_name && r.submitter_name.toLowerCase().includes(p))
    );
  }

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 text-xl font-bold text-gray-900 sm:text-2xl">
            <Inbox className="h-7 w-7 shrink-0 text-[#8A3B43]" />
            Book submissions
          </h1>
          <p className="mt-1 max-w-xl text-sm text-gray-500">
            Entries from &quot;Submit a book&quot; on the site. They stay here until you add them to the catalog or mark them reviewed.
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          Could not load submissions. If you are not an admin, this is expected. Otherwise run{" "}
          <code className="font-mono text-xs">supabase_book_submissions_admin_rls.sql</code> in Supabase.{" "}
          <span className="opacity-80">({error.message})</span>
        </div>
      )}

      <div className="mb-6 flex flex-wrap items-center gap-2 sm:gap-3">
        <span className="w-full text-xs font-semibold uppercase tracking-wide text-gray-500 sm:w-auto">Filter by status</span>
        {(["all", "pending", "reviewed", "approved", "rejected"] as const).map((s) => {
          const href =
            s === "all"
              ? "/admin/book-submissions"
              : `/admin/book-submissions?status=${s}`;
          const active = (statusFilter || "all") === s || (s === "all" && !statusFilter);
          return (
            <Link
              key={s}
              href={href}
              className={`inline-flex min-h-[40px] touch-manipulation items-center rounded-full border px-3 py-2 text-sm font-medium transition-colors active:opacity-90 ${
                active
                  ? "border-[#8A3B43] bg-[#8A3B43] text-white"
                  : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
              }`}
            >
              {s === "all" ? "All" : s.charAt(0).toUpperCase() + s.slice(1)}
            </Link>
          );
        })}
      </div>

      {rawQ ? (
        <p className="text-sm text-gray-500 mb-4">
          Filtered by &quot;{rawQ}&quot; —{" "}
          <Link href={statusFilter ? `/admin/book-submissions?status=${statusFilter}` : "/admin/book-submissions"} className="text-brand font-medium hover:underline">
            Clear search
          </Link>
        </p>
      ) : null}

      <div className="-mx-4 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm sm:mx-0">
        <div className="overflow-x-auto overscroll-x-contain [-webkit-overflow-scrolling:touch]">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Submitted</th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Book</th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Submitter</th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right"> </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {!error && list.length > 0 ? (
                list.map((row) => (
                  <tr key={row.id} className="hover:bg-gray-50">
                    <td className="py-3 px-4 text-sm text-gray-600 whitespace-nowrap">
                      {row.created_at
                        ? new Date(row.created_at).toLocaleString(undefined, {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })
                        : "—"}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-gray-900">{row.title}</div>
                      <div className="text-sm text-gray-600">{row.author_name || "—"}</div>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-700">
                      <div>{row.submitter_email}</div>
                      {row.submitter_name ? <div className="text-gray-500">{row.submitter_name}</div> : null}
                    </td>
                    <td className="py-3 px-4">
                      <SubmissionStatusSelect id={row.id} currentStatus={row.status} compact />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        href={`/admin/book-submissions/${row.id}`}
                        className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-800"
                      >
                        View
                        <ChevronRight className="w-4 h-4" />
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-10 px-4 text-center text-sm text-gray-500">
                    {error ? "Fix the error above to load rows." : rawQ ? "No submissions match your search." : "No submissions yet."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
