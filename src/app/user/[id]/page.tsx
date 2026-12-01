import Link from "next/link";
import { Globe } from "lucide-react";
import { ArrowRight, ChevronLeft, Star } from "lucide-react";
import { FaFacebook, FaInstagram, FaYoutube, FaTwitter } from "react-icons/fa";
import { createClient } from "@/utils/db/server";
import { notFound } from "next/navigation";
import { getBookUrl } from "@/utils/bookUrl";

export default async function PublicUserProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("users")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!profile) notFound();

  const { data: bookshelves } = await supabase
    .from("bookshelves")
    .select("status, created_at")
    .eq("user_id", id);

  const { data: reviews } = await supabase
    .from("reviews")
    .select("id, rating, body, created_at, book:books(id, title, cover_image_url)")
    .eq("user_id", id)
    .order("created_at", { ascending: false });

  const allReviews = reviews || [];
  const currentYear = new Date().getFullYear();
  const completedCount = bookshelves?.filter((b) => b.status === "completed").length || 0;
  const completedThisYearCount =
    bookshelves?.filter((b) => b.status === "completed" && new Date(b.created_at).getFullYear() === currentYear).length || 0;

  return (
    <main className="flex-grow flex flex-col bg-background">
      <div className="max-w-6xl mx-auto px-4 md:px-8 py-8 md:py-12 w-full">
        <Link href="/explore" className="inline-flex items-center text-sm font-medium text-muted hover:text-foreground transition-colors mb-8">
          <ChevronLeft className="w-4 h-4 mr-1" />
          Back
        </Link>

        <div className="flex flex-col md:flex-row gap-6 mb-12">
          <div className="bg-transparent border border-gray-300 rounded-xl p-6 flex flex-col sm:flex-row items-center sm:items-start gap-6 w-full md:w-1/2 lg:w-5/12 shadow-sm relative">
            <div className="w-24 h-24 rounded-full bg-yellow-400 flex-shrink-0 flex items-center justify-center overflow-hidden border-2 border-white shadow-sm">
              {profile.avatar_url ? (
                <img src={profile.avatar_url} alt={profile.display_name || "Profile"} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-[#8A3B43] flex items-center justify-center text-white font-bold uppercase">
                  {(profile.display_name || profile.username || "U").charAt(0)}
                </div>
              )}
            </div>
            <div className="flex flex-col flex-grow text-center sm:text-left w-full">
              <h1 className="font-bold text-xl text-foreground">{profile.display_name || "Book Reader"}</h1>
              <p className="text-xs text-muted mb-1">@{profile.username || "book-reader"}</p>
              <p className="text-brand text-xs underline font-medium mb-3">
                {allReviews.length} {allReviews.length === 1 ? "review" : "reviews"}
              </p>
              <div className="border border-gray-300 rounded-lg p-3 bg-transparent w-full text-left shadow-sm">
                <p className="text-[10px] font-bold text-foreground mb-1">Bio:</p>
                <p className="text-[10px] text-muted whitespace-pre-wrap">{profile.bio || "No bio yet."}</p>
              </div>
              {(profile.instagram_url || profile.youtube_url || profile.twitter_url || profile.facebook_url || profile.website_url) && (
                <div className="flex gap-4 mt-4 justify-center sm:justify-start">
                  {profile.instagram_url && (
                    <a href={profile.instagram_url} target="_blank" rel="noreferrer" className="text-gray-500 hover:text-pink-600 transition-colors flex items-center justify-center w-5 h-5" title="Instagram">
                      <FaInstagram size={20} />
                    </a>
                  )}
                  {profile.youtube_url && (
                    <a href={profile.youtube_url} target="_blank" rel="noreferrer" className="text-gray-500 hover:text-red-600 transition-colors flex items-center justify-center w-5 h-5" title="YouTube">
                      <FaYoutube size={20} />
                    </a>
                  )}
                  {profile.twitter_url && (
                    <a href={profile.twitter_url} target="_blank" rel="noreferrer" className="text-gray-500 hover:text-blue-400 transition-colors flex items-center justify-center w-5 h-5" title="Twitter">
                      <FaTwitter size={20} />
                    </a>
                  )}
                  {profile.facebook_url && (
                    <a href={profile.facebook_url} target="_blank" rel="noreferrer" className="text-gray-500 hover:text-blue-600 transition-colors flex items-center justify-center w-5 h-5" title="Facebook">
                      <FaFacebook size={20} />
                    </a>
                  )}
                  {profile.website_url && (
                    <a href={profile.website_url} target="_blank" rel="noreferrer" className="text-gray-500 hover:text-foreground transition-colors flex items-center justify-center w-5 h-5" title="Website">
                      <Globe size={20} />
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-4 w-full md:w-1/2 lg:w-7/12">
            <div
              className="flex bg-white border border-gray-300 rounded-xl shadow-sm divide-x divide-gray-200"
              aria-label="Reading statistics"
            >
              <div className="flex-1 py-4 px-2 flex flex-col items-center justify-center gap-1">
                <span className="text-2xl font-bold text-brand tabular-nums">{completedCount}</span>
                <span className="text-[10px] text-foreground font-semibold uppercase tracking-wider text-center leading-tight">
                  Books completed
                </span>
              </div>
              <div className="flex-1 py-4 px-2 flex flex-col items-center justify-center gap-1">
                <span className="text-2xl font-bold text-brand tabular-nums">{completedThisYearCount}</span>
                <span className="text-[10px] text-foreground font-semibold uppercase tracking-wider text-center leading-tight">
                  Completed this year
                </span>
              </div>
            </div>

            <div className="bg-transparent border border-gray-300 rounded-xl p-5 flex flex-col shadow-sm relative overflow-hidden flex-grow justify-center">
              <div className="flex justify-between items-center mb-4">
                <h2 className="font-bold text-lg text-foreground">All Reviews</h2>
                <Link href="#all-review-entries" className="text-foreground hover:text-brand transition-colors">
                  <ArrowRight className="w-5 h-5" />
                </Link>
              </div>
              <div className="flex gap-3 overflow-x-auto scrollbar-hide">
                {allReviews.length > 0 ? (
                  allReviews.map((review: any) => (
                    <Link href={review.book?.id ? getBookUrl(review.book.id, review.book?.title || "book") : "#"} key={review.id} className="w-[60px] h-[90px] bg-gray-200 rounded-md flex-shrink-0 border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition-shadow group relative">
                      {review.book?.cover_image_url ? (
                        <img src={review.book.cover_image_url} alt={review.book.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[8px] text-muted text-center p-1 bg-gray-100 font-medium">{review.book?.title || "Book"}</div>
                      )}
                    </Link>
                  ))
                ) : (
                  <div className="text-sm text-muted font-medium w-full text-center py-6 bg-gray-50 rounded-lg border border-dashed border-gray-200">No reviews yet</div>
                )}
              </div>
            </div>
          </div>
        </div>

        <section id="all-review-entries" className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
          <h2 className="font-bold text-foreground mb-4">All Review Entries</h2>
          {allReviews.length > 0 ? (
            <div className="space-y-4">
              {allReviews.map((review: any) => (
                <div key={`entry-${review.id}`} className="rounded-lg border border-gray-100 p-4 bg-gray-50/70">
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <Link href={review.book?.id ? getBookUrl(review.book.id, review.book?.title || "book") : "#"} className="text-sm font-semibold text-[#8A3B43] hover:underline truncate">
                      {review.book?.title || "Book"}
                    </Link>
                    <div className="flex items-center gap-0.5 shrink-0">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={`w-3.5 h-3.5 ${i < review.rating ? "fill-[#EAB308] text-[#EAB308]" : "fill-gray-200 text-gray-200"}`} />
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
          ) : (
            <p className="text-sm text-muted">No reviews yet.</p>
          )}
        </section>
      </div>
    </main>
  );
}
