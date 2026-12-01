import Link from "next/link";
import { ChevronLeft, Star } from "lucide-react";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/db/server";
import { getBookUrl } from "@/utils/bookUrl";

export default async function ProfileReviewsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: reviews } = await supabase
    .from("reviews")
    .select("id, rating, body, created_at, book:books(id, title, cover_image_url)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const allReviews = reviews || [];

  return (
    <main className="flex-grow flex flex-col bg-background">
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-8 md:py-12 w-full">
        <Link
          href="/profile"
          className="inline-flex items-center text-sm font-medium text-muted hover:text-foreground transition-colors mb-8"
        >
          <ChevronLeft className="w-4 h-4 mr-1" />
          Back to Profile
        </Link>

        <section className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
          <h1 className="font-bold text-2xl text-foreground mb-2">All Your Reviews</h1>
          <p className="text-sm text-muted mb-6">
            {allReviews.length} {allReviews.length === 1 ? "review" : "reviews"} written
          </p>

          {allReviews.length === 0 ? (
            <p className="text-sm text-muted">You have not written any reviews yet.</p>
          ) : (
            <div className="space-y-4">
              {allReviews.map((review: any) => (
                <div key={review.id} className="rounded-lg border border-gray-100 p-4 bg-gray-50/70">
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <Link
                      href={review.book?.id ? getBookUrl(review.book.id, review.book?.title || "book") : "#"}
                      className="text-sm font-semibold text-[#8A3B43] hover:underline truncate"
                    >
                      {review.book?.title || "Book"}
                    </Link>
                    <div className="flex items-center gap-0.5 shrink-0">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3.5 h-3.5 ${
                            i < review.rating ? "fill-[#EAB308] text-[#EAB308]" : "fill-gray-200 text-gray-200"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  {review.body ? (
                    <p className="text-sm text-foreground/80 whitespace-pre-wrap">{review.body}</p>
                  ) : (
                    <p className="text-sm text-muted">No written review.</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
