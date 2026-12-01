import Link from "next/link";
import { createClient } from "@/utils/db/server";
import { getBookUrl } from "@/utils/bookUrl";

function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg className={`w-4 h-4 ${filled ? "text-yellow-400 fill-current" : "text-gray-300 fill-current"}`} viewBox="0 0 20 20">
      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
    </svg>
  );
}

export default async function PromotionSection({
  excludeBookId,
}: {
  excludeBookId?: string;
}) {
  const supabase = await createClient();

  const { data: adminPromotions } = await supabase
    .from("promotion_books")
    .select("id, title, author_name, cover_image_url, discount_percent, rating, target_url, created_at")
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(24);

  const filteredAdminPromos = (adminPromotions || []).filter(
    (p: any) => !excludeBookId || !p.target_url.includes(`/book/${excludeBookId}`)
  );

  if (filteredAdminPromos.length === 0) return null;

  return (
    <section>
      <div className="mb-6">
        <h2 className="font-lora text-2xl text-foreground mb-1">Booklu Spotlight</h2>
        <p className="text-sm text-muted">Want your book here? Contact us.</p>
      </div>
      <div className={`grid grid-cols-1 lg:grid-cols-2 gap-8 ${filteredAdminPromos.length === 1 ? "justify-items-center" : ""}`}>
        {filteredAdminPromos.map((promo: any, idx: number) => (
          <div
            key={promo.id}
            className={`flex flex-col sm:flex-row gap-6 items-center sm:items-start bg-transparent ${
              filteredAdminPromos.length === 1 ? "max-w-2xl w-full" : ""
            }`}
          >
            <div className="w-48 sm:w-56 aspect-[2/3] bg-gray-300 rounded-md shrink-0 overflow-hidden border shadow-sm">
              {promo.cover_image_url ? (
                <img src={promo.cover_image_url} alt={promo.title} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted text-xs">No Cover</div>
              )}
            </div>
            <div className="flex flex-col justify-center h-full py-2 text-center sm:text-left items-center sm:items-start">
              <h3 className="font-lora text-xl font-bold mb-1 line-clamp-2">{promo.title}</h3>
              <p className="text-sm text-muted mb-2">{promo.author_name || "Unknown Author"}</p>
              <div className="flex items-center gap-1 mb-4 justify-center sm:justify-start">
                {Array.from({ length: 5 }).map((_, i) => (
                  <StarIcon key={i} filled={i < Math.round(Number(promo.rating ?? (idx === 0 ? 4.5 : 4.8)))} />
                ))}
                <span className="text-xs text-muted ml-2">{Number(promo.rating ?? (idx === 0 ? 4.5 : 4.8)).toFixed(1)}</span>
              </div>
              <p className="text-lg font-bold text-brand mb-4">
                {(promo.discount_percent ?? (idx === 0 ? 50 : 40))}% Off for Booklu Users
              </p>
              <Link
                href={promo.target_url}
                className="bg-brand text-white px-8 py-2 rounded-full font-medium w-fit hover:bg-brand/90 transition-colors inline-block text-center"
              >
                View Book
              </Link>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
