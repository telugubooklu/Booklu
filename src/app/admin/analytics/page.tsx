import Link from "next/link";
import { pool } from "@/lib/pg";
import {
  Activity,
  BarChart3,
  BookOpen,
  Eye,
  Globe,
  Heart,
  Monitor,
  Smartphone,
  Star,
  Tablet,
  Users,
} from "lucide-react";

export const dynamic = "force-dynamic";

type RangeKey = "7d" | "30d" | "90d" | "all";

const RANGE_OPTIONS: { key: RangeKey; label: string; days: number | null }[] = [
  { key: "7d", label: "Last 7 days", days: 7 },
  { key: "30d", label: "Last 30 days", days: 30 },
  { key: "90d", label: "Last 90 days", days: 90 },
  { key: "all", label: "All time", days: null },
];

function parseRange(raw: string | undefined): { key: RangeKey; label: string; days: number | null } {
  const found = RANGE_OPTIONS.find((opt) => opt.key === raw);
  return found ?? RANGE_OPTIONS[1];
}

function formatNumber(n: number): string {
  return n.toLocaleString("en-US");
}

function formatDayLabel(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

export default async function AdminAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const sp = await searchParams;
  const activeRange = parseRange(sp.range);

  const rangeFilterSql = activeRange.days
    ? `created_at >= now() - ($1::int * interval '1 day')`
    : `TRUE`;
  const rangeParams = activeRange.days ? [activeRange.days] : [];

  const [
    trafficSummaryRes,
    todayTrafficRes,
    dailyTrafficRes,
    topPagesRes,
    topReferrersRes,
    devicesRes,
    platformTotalsRes,
    topBooksRes,
    recentUsersRes,
  ] = await Promise.all([
    pool.query<{
      total_views: string;
      unique_visitors: string;
      logged_in_views: string;
    }>(
      `SELECT
         COUNT(*)::text AS total_views,
         COUNT(DISTINCT COALESCE(NULLIF(session_id, ''), id::text))::text AS unique_visitors,
         COUNT(*) FILTER (WHERE user_id IS NOT NULL)::text AS logged_in_views
       FROM public.page_views
       WHERE ${rangeFilterSql}`,
      rangeParams
    ),
    pool.query<{
      views_24h: string;
      visitors_24h: string;
    }>(
      `SELECT
         COUNT(*)::text AS views_24h,
         COUNT(DISTINCT COALESCE(NULLIF(session_id, ''), id::text))::text AS visitors_24h
       FROM public.page_views
       WHERE created_at >= now() - interval '24 hours'`
    ),
    pool.query<{
      day: string;
      views: string;
      visitors: string;
    }>(
      `SELECT
         to_char(date_trunc('day', created_at AT TIME ZONE 'UTC'), 'YYYY-MM-DD') AS day,
         COUNT(*)::text AS views,
         COUNT(DISTINCT COALESCE(NULLIF(session_id, ''), id::text))::text AS visitors
       FROM public.page_views
       WHERE created_at >= now() - ($1::int * interval '1 day')
       GROUP BY 1
       ORDER BY 1 ASC`,
      [Math.min(activeRange.days ?? 30, 30)]
    ),
    pool.query<{
      path: string;
      views: string;
      visitors: string;
    }>(
      `SELECT
         path,
         COUNT(*)::text AS views,
         COUNT(DISTINCT COALESCE(NULLIF(session_id, ''), id::text))::text AS visitors
       FROM public.page_views
       WHERE ${rangeFilterSql}
       GROUP BY path
       ORDER BY COUNT(*) DESC
       LIMIT 12`,
      rangeParams
    ),
    pool.query<{
      referrer: string;
      views: string;
    }>(
      `SELECT
         COALESCE(NULLIF(referrer, ''), 'Direct / None') AS referrer,
         COUNT(*)::text AS views
       FROM public.page_views
       WHERE ${rangeFilterSql}
       GROUP BY 1
       ORDER BY COUNT(*) DESC
       LIMIT 8`,
      rangeParams
    ),
    pool.query<{
      device_type: string;
      views: string;
    }>(
      `SELECT
         COALESCE(NULLIF(device_type, ''), 'desktop') AS device_type,
         COUNT(*)::text AS views
       FROM public.page_views
       WHERE ${rangeFilterSql}
       GROUP BY 1
       ORDER BY COUNT(*) DESC`,
      rangeParams
    ),
    pool.query<{
      users_total: string;
      users_new_30d: string;
      books_total: string;
      reviews_total: string;
      bookshelves_total: string;
      recommendations_total: string;
      votes_total: string;
      community_approved: string;
      community_pending: string;
      submissions_pending: string;
    }>(
      `SELECT
         (SELECT COUNT(*) FROM public.users)::text AS users_total,
         (SELECT COUNT(*) FROM public.users WHERE created_at >= now() - interval '30 days')::text AS users_new_30d,
         (SELECT COUNT(*) FROM public.books)::text AS books_total,
         (SELECT COUNT(*) FROM public.reviews)::text AS reviews_total,
         (SELECT COUNT(*) FROM public.bookshelves)::text AS bookshelves_total,
         (SELECT COUNT(*) FROM public.book_recommendations)::text AS recommendations_total,
         (SELECT COUNT(*) FROM public.votes)::text AS votes_total,
         (SELECT COUNT(*) FROM public.community_profiles WHERE status = 'approved')::text AS community_approved,
         (SELECT COUNT(*) FROM public.community_profiles WHERE status = 'pending')::text AS community_pending,
         (SELECT COUNT(*) FROM public.book_submissions WHERE status = 'pending')::text AS submissions_pending`
    ),
    pool.query<{
      id: string;
      title: string;
      reviews_count: string;
      shelves_count: string;
      recs_count: string;
    }>(
      `SELECT
         b.id,
         b.title,
         COALESCE(r.cnt, 0)::text AS reviews_count,
         COALESCE(s.cnt, 0)::text AS shelves_count,
         COALESCE(rec.cnt, 0)::text AS recs_count
       FROM public.books b
       LEFT JOIN (SELECT book_id, COUNT(*) AS cnt FROM public.reviews GROUP BY book_id) r ON r.book_id = b.id
       LEFT JOIN (SELECT book_id, COUNT(*) AS cnt FROM public.bookshelves GROUP BY book_id) s ON s.book_id = b.id
       LEFT JOIN (SELECT book_id, COUNT(*) AS cnt FROM public.book_recommendations GROUP BY book_id) rec ON rec.book_id = b.id
       ORDER BY (COALESCE(r.cnt, 0) * 3 + COALESCE(s.cnt, 0) + COALESCE(rec.cnt, 0) * 2) DESC, b.created_at DESC
       LIMIT 8`
    ),
    pool.query<{
      id: string;
      display_name: string | null;
      username: string | null;
      role: string | null;
      created_at: string;
    }>(
      `SELECT id, display_name, username, role, created_at
       FROM public.users
       ORDER BY created_at DESC
       LIMIT 6`
    ),
  ]);

  const trafficSummary = trafficSummaryRes.rows[0] ?? {
    total_views: "0",
    unique_visitors: "0",
    logged_in_views: "0",
  };
  const todayTraffic = todayTrafficRes.rows[0] ?? { views_24h: "0", visitors_24h: "0" };
  const platformTotals = platformTotalsRes.rows[0];

  const totalViews = Number(trafficSummary.total_views) || 0;
  const uniqueVisitors = Number(trafficSummary.unique_visitors) || 0;
  const views24h = Number(todayTraffic.views_24h) || 0;
  const visitors24h = Number(todayTraffic.visitors_24h) || 0;

  const dailyRows = dailyTrafficRes.rows.map((r) => ({
    day: r.day,
    views: Number(r.views) || 0,
    visitors: Number(r.visitors) || 0,
  }));
  const maxDailyViews = Math.max(1, ...dailyRows.map((d) => d.views));

  const deviceTotal = Math.max(
    1,
    devicesRes.rows.reduce((sum, row) => sum + (Number(row.views) || 0), 0)
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">Website Analytics</h1>
          <p className="mt-1 text-sm text-gray-500">
            Self-hosted page traffic and Booklu community engagement metrics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-gray-200 bg-white p-1 shadow-xs">
          {RANGE_OPTIONS.map((opt) => {
            const active = opt.key === activeRange.key;
            return (
              <Link
                key={opt.key}
                href={`/admin/analytics?range=${opt.key}`}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-[#8A3B43] text-white"
                    : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                }`}
              >
                {opt.label}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Top Traffic KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Page Views ({activeRange.label})
            </span>
            <Eye className="h-4 w-4 text-[#8A3B43]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-gray-900">{formatNumber(totalViews)}</p>
          <p className="mt-1 text-xs text-gray-500">
            {formatNumber(Number(trafficSummary.logged_in_views) || 0)} by signed-in members
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Unique Visitors
            </span>
            <Activity className="h-4 w-4 text-blue-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-gray-900">{formatNumber(uniqueVisitors)}</p>
          <p className="mt-1 text-xs text-gray-500">
            {uniqueVisitors > 0 ? (totalViews / uniqueVisitors).toFixed(1) : "0"} views / session
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Last 24 Hours
            </span>
            <BarChart3 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-gray-900">{formatNumber(views24h)}</p>
          <p className="mt-1 text-xs text-gray-500">
            {formatNumber(visitors24h)} unique visitors today
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Registered Users
            </span>
            <Users className="h-4 w-4 text-purple-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-gray-900">
            {formatNumber(Number(platformTotals.users_total) || 0)}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            +{formatNumber(Number(platformTotals.users_new_30d) || 0)} in last 30 days
          </p>
        </div>
      </div>

      {/* Daily Traffic Chart */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-xs">
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-gray-900">Daily Traffic</h2>
            <p className="text-xs text-gray-500">
              Page views per day (UTC) — showing up to the last {Math.min(activeRange.days ?? 30, 30)} days
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-gray-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#8A3B43]" />
              Page views
            </span>
          </div>
        </div>

        {dailyRows.length === 0 ? (
          <div className="flex h-44 flex-col items-center justify-center rounded-lg border border-dashed border-gray-200 bg-gray-50/70 px-4 text-center">
            <BarChart3 className="mb-2 h-6 w-6 text-gray-400" />
            <p className="text-sm font-medium text-gray-700">No page views recorded yet</p>
            <p className="mt-1 text-xs text-gray-500">
              Traffic will appear here automatically as visitors browse the site.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto pb-2">
            <div className="flex h-48 min-w-[420px] items-end gap-2 pt-6">
              {dailyRows.map((row) => {
                const heightPct = Math.max(6, Math.round((row.views / maxDailyViews) * 100));
                return (
                  <div
                    key={row.day}
                    className="group flex flex-1 flex-col items-center justify-end gap-1.5 h-full"
                    title={`${formatDayLabel(row.day)}: ${row.views} views (${row.visitors} visitors)`}
                  >
                    <span className="text-[10px] font-medium text-gray-600 opacity-0 transition-opacity group-hover:opacity-100">
                      {row.views}
                    </span>
                    <div className="flex w-full flex-1 items-end justify-center">
                      <div
                        className="w-full max-w-[32px] rounded-t-md bg-[#8A3B43]/85 transition-colors group-hover:bg-[#8A3B43]"
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="truncate text-[10px] text-gray-500">
                      {formatDayLabel(row.day)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Top Pages + Referrers & Devices */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-xs lg:col-span-2">
          <h2 className="mb-4 text-base font-bold text-gray-900">Top Pages</h2>
          {topPagesRes.rows.length === 0 ? (
            <p className="text-sm text-gray-500">No page view data for this range yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-200 text-xs font-semibold uppercase tracking-wider text-gray-500">
                    <th className="pb-2.5 pr-4">Path</th>
                    <th className="pb-2.5 px-3 text-right">Views</th>
                    <th className="pb-2.5 pl-3 text-right">Visitors</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {topPagesRes.rows.map((row) => {
                    const views = Number(row.views) || 0;
                    const pct = totalViews > 0 ? Math.round((views / totalViews) * 100) : 0;
                    return (
                      <tr key={row.path} className="hover:bg-gray-50/80">
                        <td className="py-2.5 pr-4">
                          <Link
                            href={row.path}
                            target="_blank"
                            className="font-mono text-xs text-gray-800 hover:text-[#8A3B43] hover:underline break-all"
                          >
                            {row.path}
                          </Link>
                          <div className="mt-1 h-1.5 w-full max-w-[220px] overflow-hidden rounded-full bg-gray-100">
                            <div
                              className="h-full rounded-full bg-[#8A3B43]/75"
                              style={{ width: `${Math.max(4, pct)}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-semibold text-gray-900">
                          {formatNumber(views)}
                        </td>
                        <td className="py-2.5 pl-3 text-right text-gray-600">
                          {formatNumber(Number(row.visitors) || 0)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="space-y-6">
          {/* Devices */}
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-xs">
            <h2 className="mb-4 text-base font-bold text-gray-900">Devices</h2>
            {devicesRes.rows.length === 0 ? (
              <p className="text-sm text-gray-500">No device data yet.</p>
            ) : (
              <div className="space-y-3">
                {devicesRes.rows.map((row) => {
                  const views = Number(row.views) || 0;
                  const pct = Math.round((views / deviceTotal) * 100);
                  const DeviceIcon =
                    row.device_type === "mobile"
                      ? Smartphone
                      : row.device_type === "tablet"
                        ? Tablet
                        : Monitor;
                  return (
                    <div key={row.device_type}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1.5 font-medium capitalize text-gray-700">
                          <DeviceIcon className="h-3.5 w-3.5 text-gray-500" />
                          {row.device_type}
                        </span>
                        <span className="text-gray-600">
                          {formatNumber(views)} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
                        <div
                          className="h-full rounded-full bg-[#8A3B43]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Referrers */}
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-xs">
            <h2 className="mb-4 text-base font-bold text-gray-900">Top Referrers</h2>
            {topReferrersRes.rows.length === 0 ? (
              <p className="text-sm text-gray-500">No referrer data yet.</p>
            ) : (
              <ul className="space-y-2.5 text-sm">
                {topReferrersRes.rows.map((row) => (
                  <li key={row.referrer} className="flex items-center justify-between gap-2">
                    <span className="inline-flex min-w-0 items-center gap-2 truncate text-xs font-medium text-gray-700">
                      <Globe className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                      <span className="truncate">{row.referrer}</span>
                    </span>
                    <span className="shrink-0 text-xs font-semibold text-gray-900">
                      {formatNumber(Number(row.views) || 0)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Platform & Catalog Engagement */}
      <div>
        <h2 className="mb-4 text-base font-bold text-gray-900">Platform &amp; Community Engagement</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-medium text-gray-500">Books</p>
            <p className="mt-1 text-xl font-bold text-gray-900">
              {formatNumber(Number(platformTotals.books_total) || 0)}
            </p>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-medium text-gray-500">Reviews</p>
            <p className="mt-1 text-xl font-bold text-gray-900">
              {formatNumber(Number(platformTotals.reviews_total) || 0)}
            </p>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-medium text-gray-500">Bookshelves</p>
            <p className="mt-1 text-xl font-bold text-gray-900">
              {formatNumber(Number(platformTotals.bookshelves_total) || 0)}
            </p>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-medium text-gray-500">Recommendations</p>
            <p className="mt-1 text-xl font-bold text-gray-900">
              {formatNumber(Number(platformTotals.recommendations_total) || 0)}
            </p>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-medium text-gray-500">Community Profiles</p>
            <p className="mt-1 text-xl font-bold text-gray-900">
              {formatNumber(Number(platformTotals.community_approved) || 0)}
            </p>
            <p className="text-[11px] text-amber-700">
              {Number(platformTotals.community_pending) || 0} pending
            </p>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-medium text-gray-500">Book Submissions</p>
            <p className="mt-1 text-xl font-bold text-gray-900">
              {formatNumber(Number(platformTotals.submissions_pending) || 0)}
            </p>
            <p className="text-[11px] text-gray-500">pending review</p>
          </div>
        </div>
      </div>

      {/* Popular Books & Recent Signups */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-gray-900">Most Engaged Books</h2>
            <BookOpen className="h-4 w-4 text-gray-400" />
          </div>
          {topBooksRes.rows.length === 0 ? (
            <p className="text-sm text-gray-500">No books found.</p>
          ) : (
            <div className="divide-y divide-gray-100">
              {topBooksRes.rows.map((book) => (
                <div key={book.id} className="flex items-center justify-between gap-3 py-2.5">
                  <Link
                    href={`/book/${book.id}`}
                    target="_blank"
                    className="min-w-0 truncate text-sm font-medium text-gray-800 hover:text-[#8A3B43] hover:underline"
                  >
                    {book.title}
                  </Link>
                  <div className="flex shrink-0 items-center gap-3 text-xs text-gray-500">
                    <span className="inline-flex items-center gap-1" title="Reviews">
                      <Star className="h-3.5 w-3.5 text-amber-500" />
                      {book.reviews_count}
                    </span>
                    <span className="inline-flex items-center gap-1" title="Recommendations">
                      <Heart className="h-3.5 w-3.5 text-[#8A3B43]" />
                      {book.recs_count}
                    </span>
                    <span title="On user shelves">{book.shelves_count} shelves</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-gray-900">Newest Members</h2>
            <Users className="h-4 w-4 text-gray-400" />
          </div>
          {recentUsersRes.rows.length === 0 ? (
            <p className="text-sm text-gray-500">No users yet.</p>
          ) : (
            <div className="divide-y divide-gray-100">
              {recentUsersRes.rows.map((u) => (
                <div key={u.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-gray-800">
                      {u.display_name || u.username || "Booklu Reader"}
                    </p>
                    {u.username ? (
                      <p className="truncate text-xs text-gray-500">@{u.username}</p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {u.role === "admin" ? (
                      <span className="rounded-full bg-[#8A3B43]/10 px-2 py-0.5 text-[11px] font-semibold text-[#8A3B43]">
                        admin
                      </span>
                    ) : null}
                    <span className="text-xs text-gray-400">
                      {new Date(u.created_at).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
