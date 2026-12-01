import { ChevronLeft, Star } from "lucide-react";
import Link from "next/link";
import { createClient } from "@/utils/db/server";

export default async function AllReviewsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  const { data: book } = await supabase.from('books').select('title').eq('id', id).single();

  const { data: allReviews } = await supabase
    .from('reviews')
    .select(`
      rating,
      body,
      created_at,
      user_id,
      user:users(username, display_name, avatar_url)
    `)
    .eq('book_id', id)
    .order('created_at', { ascending: false });

  let currentUserReview = null;
  let otherReviews: any[] = [];

  const processedReviews = (allReviews || []).map(r => ({
    ...r,
    user: Array.isArray(r.user) ? r.user[0] : r.user
  }));

  if (processedReviews.length > 0) {
    if (user) {
      currentUserReview = processedReviews.find(r => r.user_id === user.id) || null;
      otherReviews = processedReviews.filter(r => r.user_id !== user.id);
    } else {
      otherReviews = processedReviews;
    }
  }

  return (
    <main className="flex-grow flex flex-col bg-[#F8F5F2]">
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-8 md:py-12 w-full">
        <div className="flex items-center justify-between mb-8">
          <Link href={`/book/${id}`} className="inline-flex items-center text-sm font-medium text-muted hover:text-foreground transition-colors">
            <ChevronLeft className="w-4 h-4 mr-1" />
            Back to Book
          </Link>
          <Link href={`/book/${id}/rate`} className="bg-[#8A3B43] text-white px-4 py-1.5 rounded-lg text-xs font-bold shadow-sm hover:bg-[#8A3B43]/90 transition-colors">
            Rate the book
          </Link>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
          <h1 className="font-lora font-bold text-3xl text-foreground mb-2">All Reviews</h1>
          <p className="text-sm text-muted mb-8">for <span className="font-bold">{book?.title || 'this book'}</span></p>

          <div className="grid grid-cols-1 gap-4">
            {!allReviews || allReviews.length === 0 ? (
              <p className="text-sm text-center text-muted font-medium py-12 bg-gray-50 rounded-xl col-span-full">Be the first to review this book!</p>
            ) : null}

            {currentUserReview && (
              <div className="border-2 border-[#8A3B43]/30 rounded-xl p-5 bg-[#F8F5F2]/80 relative overflow-hidden">
                <div className="absolute top-0 right-0 bg-[#8A3B43] text-white text-[9px] font-bold uppercase tracking-widest px-3 py-1 rounded-bl-lg">Your Review</div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-full overflow-hidden bg-gray-200 border-2 border-white flex-shrink-0 shadow-sm">
                    {currentUserReview.user?.avatar_url ? (
                      <img src={currentUserReview.user.avatar_url} alt="You" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-[#8A3B43] flex items-center justify-center text-white text-xs font-bold uppercase">
                        {currentUserReview.user?.display_name?.charAt(0) || currentUserReview.user?.username?.charAt(0) || 'U'}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-xs font-bold text-foreground">You</span>
                    <div className="flex items-center gap-1">
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} className={`w-3.5 h-3.5 ${i < currentUserReview.rating ? 'fill-[#EAB308] text-[#EAB308]' : 'fill-gray-200 text-gray-200'}`} />
                        ))}
                      </div>
                      <span className="text-[10px] font-bold text-gray-400 ml-1">{currentUserReview.rating}.0</span>
                    </div>
                  </div>
                </div>
                {currentUserReview.body && (
                  <p className="text-sm text-foreground/90 leading-relaxed font-medium whitespace-pre-wrap">
                    {currentUserReview.body}
                  </p>
                )}
              </div>
            )}

            {otherReviews.map((review, idx) => (
              <div key={idx} className="border border-gray-100 rounded-xl p-5 bg-white hover:bg-gray-50 transition-colors shadow-sm">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-full overflow-hidden bg-gray-200 border-2 border-white flex-shrink-0 shadow-sm">
                    {review.user?.avatar_url ? (
                      <img src={review.user.avatar_url} alt={review.user.display_name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-black flex items-center justify-center text-white text-xs font-bold uppercase">
                        {review.user?.display_name?.charAt(0) || review.user?.username?.charAt(0) || 'U'}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-xs font-bold text-foreground">{review.user?.display_name || review.user?.username || 'Anonymous'}</span>
                    <div className="flex items-center gap-1">
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} className={`w-3.5 h-3.5 ${i < review.rating ? 'fill-[#EAB308] text-[#EAB308]' : 'fill-gray-200 text-gray-200'}`} />
                        ))}
                      </div>
                      <span className="text-[10px] font-bold text-gray-400 ml-1">{review.rating}.0</span>
                    </div>
                  </div>
                </div>
                {review.body && (
                  <p className="text-sm text-foreground/80 leading-relaxed font-medium whitespace-pre-wrap">
                    {review.body}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}