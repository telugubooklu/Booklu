import { createClient } from "@/utils/db/server";
import Link from "next/link";
import { Edit, Plus } from "lucide-react";
import DeletePromotionButton from "./DeletePromotionButton";

export default async function AdminPromotions({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const params = await searchParams;
  const rawQ = params.q?.trim() || "";
  const safeQ = rawQ.replace(/[%_,()]/g, "").trim();
  const supabase = await createClient();

  let query = supabase.from("promotion_books").select("*").order("created_at", { ascending: false });
  if (safeQ) {
    query = query.or(`title.ilike.%${safeQ}%,author_name.ilike.%${safeQ}%`);
  }

  const { data: promotions, error } = await query;

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">Manage Promotions</h1>
          <p className="text-sm text-gray-500 mt-1">
            Add manual promotional entries with title, cover, discount, and direct book URL.
          </p>
          {rawQ ? (
            <p className="text-sm text-gray-500 mt-1">
              Filtered by &quot;{rawQ}&quot; —{" "}
              <Link href="/admin/promotions" className="text-brand font-medium hover:underline">
                Clear
              </Link>
            </p>
          ) : null}
        </div>
        <Link
          href="/admin/promotions/new"
          className="inline-flex min-h-[44px] shrink-0 touch-manipulation items-center justify-center gap-2 self-start rounded-md bg-brand px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand/90 active:bg-brand/80"
        >
          <Plus className="h-4 w-4" />
          Add Promotion
        </Link>
      </div>

      {error && (
        <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Could not load promotions. Run <code className="font-mono">supabase_promotion_books.sql</code> first.
          <span className="opacity-80"> ({error.message})</span>
        </div>
      )}

      <div className="-mx-4 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm sm:mx-0">
        <div className="overflow-x-auto overscroll-x-contain [-webkit-overflow-scrolling:touch]">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Promo</th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Rating</th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Discount</th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Target URL</th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {!error && promotions && promotions.length > 0 ? (
                promotions.map((promo) => (
                  <tr key={promo.id} className="hover:bg-gray-50">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-14 rounded bg-gray-100 border border-gray-200 overflow-hidden shrink-0">
                          {promo.cover_image_url ? (
                            <img src={promo.cover_image_url} alt="" className="w-full h-full object-cover" />
                          ) : null}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-gray-900 truncate">{promo.title}</p>
                          <p className="text-xs text-gray-500 truncate">{promo.author_name || "Unknown Author"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-700">{promo.rating != null ? Number(promo.rating).toFixed(1) : "—"}</td>
                    <td className="py-3 px-4 text-sm text-gray-700">{promo.discount_percent ?? 0}%</td>
                    <td className="py-3 px-4 text-xs text-blue-700 max-w-[260px] truncate">
                      <a href={promo.target_url} target="_blank" rel="noreferrer" className="hover:underline">
                        {promo.target_url}
                      </a>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                          promo.is_active ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"
                        }`}
                      >
                        {promo.is_active ? "Active" : "Hidden"}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Link
                          href={`/admin/promotions/${promo.id}/edit`}
                          className="inline-flex items-center justify-center w-8 h-8 rounded-md text-gray-500 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                          title="Edit promotion"
                          aria-label="Edit promotion"
                        >
                          <Edit className="w-4 h-4" />
                        </Link>
                        <DeletePromotionButton promotionId={promo.id} />
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-8 px-4 text-center text-sm text-gray-500">
                    {rawQ ? "No promotions match your search." : "No promotions yet. Add one to show in promo sections."}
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
