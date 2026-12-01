import { createClient } from "@/utils/db/server";
import Link from "next/link";
import { Edit, ExternalLink, Plus, UserCheck } from "lucide-react";
import { COMMUNITY_LABELS, CommunityProfile } from "@/utils/community";
import CommunityStatusSelect from "./CommunityStatusSelect";
import CommunityOrderInput from "./CommunityOrderInput";

export const dynamic = "force-dynamic";

export default async function AdminCommunityPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; label?: string }>;
}) {
  const params = await searchParams;
  const rawQ = params.q?.trim() || "";
  const statusFilter = params.status?.trim() || "all";
  const labelFilter = params.label?.trim() || "all";

  const supabase = await createClient();

  let query = supabase
    .from("community_profiles")
    .select("*")
    .order("display_order", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (statusFilter !== "all") {
    query = query.eq("status", statusFilter);
  }

  const { data: rows, error } = await query;

  let list = (rows as CommunityProfile[]) || [];
  if (labelFilter !== "all") {
    list = list.filter(
      (r) => Array.isArray(r.role_labels) && r.role_labels.includes(labelFilter)
    );
  }
  if (rawQ) {
    const p = rawQ.toLowerCase();
    list = list.filter(
      (r) =>
        r.name?.toLowerCase().includes(p) ||
        r.bio?.toLowerCase().includes(p) ||
        r.submitter_email?.toLowerCase().includes(p)
    );
  }

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 text-xl font-bold text-gray-900 sm:text-2xl">
            <UserCheck className="h-7 w-7 shrink-0 text-[#8A3B43]" />
            Community Profiles
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-gray-500">
            Review submitted community profiles, approve them to publish, link books, and configure display order. Leave Order blank to show profiles randomly on the Community page.
          </p>
        </div>
        <Link
          href="/admin/community/new"
          className="inline-flex min-h-[44px] shrink-0 touch-manipulation items-center justify-center gap-2 self-start rounded-md bg-brand px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand/90"
        >
          <Plus className="h-4 w-4" />
          Add Profile
        </Link>
      </div>

      {error && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          Could not load community profiles. Make sure{" "}
          <code className="font-mono text-xs">supabase_community_profiles.sql</code> has been run.{" "}
          <span className="opacity-80">({error.message})</span>
        </div>
      )}

      {/* Status & Label Filters */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-gray-500 mr-1">
            Status:
          </span>
          {(["all", "pending", "approved", "rejected"] as const).map((s) => {
            const href =
              s === "all" && labelFilter === "all"
                ? "/admin/community"
                : `/admin/community?status=${s}&label=${encodeURIComponent(labelFilter)}`;
            const active = statusFilter === s;
            return (
              <Link
                key={s}
                href={href}
                className={`rounded-full px-3 py-1 text-xs font-medium capitalize transition-colors ${
                  active
                    ? "bg-brand text-white"
                    : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50"
                }`}
              >
                {s}
              </Link>
            );
          })}
        </div>

        <form method="GET" action="/admin/community" className="flex items-center gap-2">
          <input type="hidden" name="status" value={statusFilter} />
          <select
            name="label"
            defaultValue={labelFilter}
            className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700"
          >
            <option value="all">All Labels</option>
            {COMMUNITY_LABELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
          >
            Filter
          </button>
        </form>
      </div>

      <div className="-mx-4 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm sm:mx-0">
        <div className="overflow-x-auto overscroll-x-contain [-webkit-overflow-scrolling:touch]">
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Photo
                </th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Name & Email
                </th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Labels
                </th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Order
                </th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {list.length > 0 ? (
                list.map((profile) => (
                  <tr key={profile.id} className="hover:bg-gray-50">
                    <td className="py-3 px-4">
                      {profile.photo_url ? (
                        <div className="w-10 h-10 rounded-lg overflow-hidden border border-gray-200 bg-gray-100">
                          <img
                            src={profile.photo_url}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-gray-100 border border-gray-200 flex items-center justify-center text-xs font-bold text-gray-400">
                          {profile.name?.charAt(0) || "?"}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-sm font-bold text-gray-900">
                        {profile.name}
                      </div>
                      {profile.submitter_email && (
                        <div className="text-xs text-gray-500">
                          {profile.submitter_email}
                        </div>
                      )}
                      {profile.mentioned_books && (
                        <div className="text-[11px] text-amber-700 mt-0.5 line-clamp-1 max-w-xs">
                          Mentioned: {profile.mentioned_books}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {(profile.role_labels || []).map((lbl) => (
                          <span
                            key={lbl}
                            className="inline-block rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-700"
                          >
                            {lbl}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <CommunityStatusSelect
                        id={profile.id}
                        currentStatus={profile.status}
                      />
                    </td>
                    <td className="py-3 px-4">
                      <CommunityOrderInput
                        id={profile.id}
                        currentOrder={profile.display_order}
                      />
                    </td>
                    <td className="py-3 px-4 text-right space-x-1 whitespace-nowrap">
                      {profile.status === "approved" && (
                        <Link
                          href={`/community/${profile.id}`}
                          target="_blank"
                          className="inline-flex items-center justify-center w-8 h-8 rounded-md text-gray-500 hover:text-brand hover:bg-brand/10 transition-colors"
                          title="View Public Profile"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </Link>
                      )}
                      <Link
                        href={`/admin/community/${profile.id}/edit`}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-md text-gray-500 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                        title="Edit Profile"
                      >
                        <Edit className="w-4 h-4" />
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={6}
                    className="py-8 px-4 text-center text-sm text-gray-500"
                  >
                    No community profiles found.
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
