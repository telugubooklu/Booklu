import { createClient } from "@/utils/db/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import type { Metadata } from "next";
import BookshelfDropdown from "./BookshelfDropdown";
import RecommendButton from "./RecommendButton";
import BuyNowDropdown from "./BuyNowDropdown";
import BookSlider from "@/components/BookSlider";
import ShareBookButton from "./ShareBookButton";
import { shouldUnoptimizeImage } from "@/utils/image";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();

  const { data: book } = await supabase
    .from("books")
    .select("id, title, description, cover_image_url, author:authors!books_author_id_fkey(name), book_authors(authors!book_authors_author_id_fkey(id, name))")
    .eq("id", id)
    .maybeSingle();

  if (!book) {
    return {
      title: "Book not found | Booklu",
      description: "This book is not available.",
    };
  }

  let bookAuthors = [];
  if (book.book_authors && Array.isArray(book.book_authors) && book.book_authors.length > 0) {
    bookAuthors = book.book_authors.map((ba: any) => ba.authors).filter(Boolean);
  } else if (book.author) {
    bookAuthors = [book.author];
  }

  const authorName = bookAuthors.length > 0 
    ? bookAuthors.map((a: any) => a.name).join(", ") 
    : "Unknown Author";
  const title = `${book.title} by ${authorName} | Booklu`;
  const description =
    (book.description || "").trim() ||
    `Discover ${book.title} by ${authorName} on Booklu. Read details, reviews, and recommendations.`;

  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://booklu.in").replace(/\/$/, "");
  const pageUrl = `${baseUrl}/book/${book.id}`;

  return {
    title,
    description,
    openGraph: {
      type: "article",
      url: pageUrl,
      title,
      description,
      images: book.cover_image_url ? [{ url: book.cover_image_url, alt: `Cover of ${book.title}` }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: book.cover_image_url ? [book.cover_image_url] : undefined,
    },
  };
}

export default async function BookPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();

  // Fetch book details along with author and publisher
  const { data: book, error } = await supabase
    .from('books')
    .select(`
      *,
      author:authors!books_author_id_fkey(name, bio),
      book_authors(authors!book_authors_author_id_fkey(id, name, bio)),
      publisher:publishers(name)
    `)
    .eq('id', id)
    .single();

  if (error || !book) {
    notFound();
  }

  let bookAuthors = [];
  if (book.book_authors && Array.isArray(book.book_authors) && book.book_authors.length > 0) {
    bookAuthors = book.book_authors.map((ba: any) => ba.authors).filter(Boolean);
  } else if (book.author) {
    // Fallback if migration hasn't run or book wasn't migrated
    bookAuthors = [{ id: book.author_id, ...book.author }];
  }

  // Parallelize all remaining queries
  const [
    { data: allReviews },
    { data: bookshelf },
    { count: recCount },
    { count: totalRecommendations },
    { data: bookNewsRows },
    { data: byAuthor },
    { data: byPublisher },
    { data: byGenre }
  ] = await Promise.all([
    supabase.from('reviews').select(`
      rating,
      body,
      created_at,
      user_id,
      user:users(username, display_name, avatar_url)
    `).eq('book_id', id).order('created_at', { ascending: false }),
    user ? supabase.from('bookshelves').select('status').eq('user_id', user.id).eq('book_id', id).single() : Promise.resolve({ data: null }),
    user ? supabase.from('book_recommendations').select('*', { count: 'exact', head: true }).eq('user_id', user.id).eq('book_id', id) : Promise.resolve({ count: 0 }),
    supabase.from('book_recommendations').select('*', { count: 'exact', head: true }).eq('book_id', id),
    supabase.from("book_news_items").select("id, title, body, source_url, sort_order").eq("book_id", id).order("sort_order", { ascending: true }),
    book.author_id ? supabase.from("books").select("id, title, cover_image_url, author:authors!books_author_id_fkey(name), book_authors(authors!book_authors_author_id_fkey(name))").eq("author_id", book.author_id).neq("id", id).order("created_at", { ascending: false }).limit(12) : Promise.resolve({ data: null }),
    book.publisher_id ? supabase.from("books").select("id, title, cover_image_url, author:authors!books_author_id_fkey(name), book_authors(authors!book_authors_author_id_fkey(name))").eq("publisher_id", book.publisher_id).neq("id", id).order("created_at", { ascending: false }).limit(12) : Promise.resolve({ data: null }),
    (Array.isArray(book.genre) && book.genre.length > 0) ? supabase.from("books").select("id, title, cover_image_url, author:authors!books_author_id_fkey(name), book_authors(authors!book_authors_author_id_fkey(name))").overlaps("genre", book.genre).neq("id", id).order("created_at", { ascending: false }).limit(20) : Promise.resolve({ data: null })
  ]);

  // Process reviews
  let averageRating = 0;
  let totalReviews = 0;
  let currentUserReview = null;
  let otherReviews: any[] = [];

  const processedReviews = (allReviews || []).map(r => ({
    ...r,
    user: Array.isArray(r.user) ? r.user[0] : r.user
  }));

  if (processedReviews.length > 0) {
    totalReviews = processedReviews.length;
    averageRating = processedReviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews;
    
    if (user) {
      currentUserReview = processedReviews.find(r => r.user_id === user.id) || null;
      otherReviews = processedReviews.filter(r => r.user_id !== user.id).slice(0, 4);
    } else {
      otherReviews = processedReviews.slice(0, 5);
    }
  }

  let currentStatus = bookshelf ? bookshelf.status : '';
  let hasRecommended = recCount && recCount > 0 ? true : false;

  const bookNews = bookNewsRows ?? [];

  // Compile similar books
  const similarBooks: any[] = [];
  const seenIds = new Set<string>([book.id]);

  (byAuthor || []).forEach((b) => {
    if (!seenIds.has(b.id)) {
      seenIds.add(b.id);
      similarBooks.push(b);
    }
  });

  if (similarBooks.length < 12) {
    (byPublisher || []).forEach((b) => {
      if (!seenIds.has(b.id)) {
        seenIds.add(b.id);
        similarBooks.push(b);
      }
    });
  }

  if (similarBooks.length < 12) {
    (byGenre || []).forEach((b) => {
      if (!seenIds.has(b.id)) {
        seenIds.add(b.id);
        similarBooks.push(b);
      }
    });
  }

  const formattedSimilarBooks = similarBooks.slice(0, 12).map((b) => {
    let similarBookAuthors = [];
    if (b.book_authors && Array.isArray(b.book_authors) && b.book_authors.length > 0) {
      similarBookAuthors = b.book_authors.map((ba: any) => ba.authors).filter(Boolean);
    } else if (b.author) {
      similarBookAuthors = [b.author];
    }
    
    return {
      id: b.id,
      title: b.title,
      author: similarBookAuthors.length > 0 ? similarBookAuthors.map((a: any) => a.name).join(", ") : "Unknown",
      cover_image_url: b.cover_image_url,
    };
  });

  const prettyFormat =
    Array.isArray(book.available_formats) && book.available_formats.length > 0
      ? book.available_formats
          .map((format: string) => (format === "ebook" ? "E-book" : `${format.charAt(0).toUpperCase()}${format.slice(1)}`))
          .join(", ")
      : "—";

  return (
    <main className="flex-grow flex flex-col bg-[#F8F5F2]">
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-8 md:py-12 w-full">
        
        {/* Back navigation */}
        <Link href="/explore" className="inline-flex items-center text-sm font-medium text-muted hover:text-foreground transition-colors mb-8">
          <ChevronLeft className="w-4 h-4 mr-1" />
          Back to Explore
        </Link>

        <div className="flex flex-col md:flex-row gap-8 md:gap-10 lg:gap-16 items-start">
          
          {/* Left Column: Cover Image & Actions */}
          <div className="w-full md:w-[240px] lg:w-[280px] flex flex-col gap-5 md:gap-6 shrink-0 md:sticky md:top-8">
            <div className="w-[180px] sm:w-[220px] md:w-full mx-auto aspect-[2/3] bg-gray-200 rounded-xl overflow-hidden shadow-lg border border-gray-100 relative">
              {book.cover_image_url ? (
                <Image 
                  src={book.cover_image_url} 
                  alt={`Cover of ${book.title}`} 
                  fill
                  sizes="(max-width: 768px) 220px, 280px"
                  priority
                  className="object-cover"
                  unoptimized={shouldUnoptimizeImage(book.cover_image_url)}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted">
                  No Cover
                </div>
              )}
            </div>

            <div className="flex flex-col mt-4 border border-[#8A3B43]/20 rounded-xl shadow-sm bg-white">
              <RecommendButton 
                bookId={id} 
                initialHasRecommended={hasRecommended} 
                initialCount={totalRecommendations || 0} 
              />
              <BookshelfDropdown bookId={id} hasBuyLink={!!book.buy_link || !!(book.buy_links && book.buy_links.length > 0)} initialStatus={currentStatus} />
              
              {/* Buy Links Dropdown */}
              {(book.buy_links && book.buy_links.length > 0) ? (
                <BuyNowDropdown buyLinks={book.buy_links} />
              ) : book.buy_link ? (
                <BuyNowDropdown buyLinks={[{ url: book.buy_link, label: "Buy now" }]} />
              ) : null}
            </div>
            
            <div className="mt-2">
              <h3 className="font-bold text-foreground mb-3 text-[15px] border-b border-gray-300 pb-2">Book Information</h3>
              <Link href={`/book/${book.id}/report`} className="w-full border border-gray-300 bg-white text-brand text-xs font-medium py-3.5 rounded-lg hover:bg-gray-50 shadow-sm transition-colors text-center block">
                Update missing /<br/>incorrect information
              </Link>
            </div>
          </div>

          {/* Right Column: Book Details */}
          <div className="flex flex-col flex-grow w-full max-w-full overflow-hidden">
            
            {/* Title & metadata */}
            <div className="mb-6 text-center md:text-left flex flex-col items-center md:items-start gap-4">
              <h1 className="font-lora font-bold text-[28px] sm:text-3xl md:text-[40px] text-foreground leading-[1.2] md:leading-[1.1] tracking-tight">
                {book.title}
              </h1>
              <ShareBookButton
                title={book.title}
                authorName={book.author?.name || "Unknown Author"}
              />

              <div className="w-full rounded-2xl border border-gray-200/80 bg-white/90 p-4 md:p-5 shadow-sm">
                <p className="text-[10px] font-bold uppercase tracking-widest text-foreground/45 mb-3">Details</p>
                <div className="flex flex-wrap gap-2 justify-center md:justify-start">
                  <span className="inline-flex items-baseline gap-2 px-3.5 py-2 rounded-full border border-gray-200 bg-[#F8F5F2] text-[11px] shadow-sm">
                    <span className="text-muted font-medium">Year</span>
                    <span className="font-semibold text-foreground tabular-nums">{book.release_year ?? "—"}</span>
                  </span>
                  <span className="inline-flex items-baseline gap-2 px-3.5 py-2 rounded-full border border-gray-200 bg-[#F8F5F2] text-[11px] shadow-sm">
                    <span className="text-muted font-medium">Pages</span>
                    <span className="font-semibold text-foreground tabular-nums">{book.pages ?? "—"}</span>
                  </span>
                  <span className="inline-flex items-baseline gap-2 px-3.5 py-2 rounded-full border border-gray-200 bg-[#F8F5F2] text-[11px] shadow-sm">
                    <span className="text-muted font-medium">Language</span>
                    <span className="font-semibold text-foreground">{book.language || "—"}</span>
                  </span>
                  <span className="inline-flex items-baseline gap-2 px-3.5 py-2 rounded-full border border-gray-200 bg-[#F8F5F2] text-[11px] shadow-sm">
                    <span className="text-muted font-medium">Format</span>
                    <span className="font-semibold text-foreground">{prettyFormat}</span>
                  </span>
                  <span className="inline-flex items-baseline gap-2 px-3.5 py-2 rounded-full border border-gray-200 bg-[#F8F5F2] text-[11px] shadow-sm max-w-full">
                    <span className="text-muted font-medium shrink-0">ISBN</span>
                    <span className="font-semibold text-foreground truncate">{book.isbn || "—"}</span>
                  </span>
                </div>

                <div className="mt-4 flex flex-col sm:flex-row sm:flex-wrap gap-3 sm:items-center sm:gap-4">
                  <div className="flex flex-col gap-1 min-w-0 flex-1 items-center sm:items-start">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-foreground/45 text-center sm:text-left">
                      {bookAuthors.length > 1 ? "Authors" : "Author"}
                    </span>
                    <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
                      {bookAuthors.length > 0 ? (
                        bookAuthors.map((author: any, idx: number) => author.id ? (
                          <Link
                            key={author.id}
                            href={`/author/${author.id}`}
                            className="group inline-flex w-fit max-w-full items-center gap-1.5 rounded-full border border-[#8A3B43]/25 bg-white pl-3 pr-2 py-2 text-left text-sm font-semibold text-[#8A3B43] shadow-sm transition-all hover:border-[#8A3B43]/55 hover:bg-[#8A3B43]/5 hover:shadow-md"
                          >
                            <span className="truncate">{author.name || "Unknown Author"}</span>
                            <ChevronRight className="h-4 w-4 shrink-0 text-[#8A3B43]/70 transition-transform group-hover:translate-x-0.5" aria-hidden />
                          </Link>
                        ) : (
                          <span key={idx} className="text-sm font-semibold text-foreground/80">{author.name || "Unknown Author"}</span>
                        ))
                      ) : (
                        <span className="text-sm font-semibold text-foreground/80">Unknown Author</span>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col gap-1 min-w-0 flex-1 items-center sm:items-start">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-foreground/45 text-center sm:text-left">Publisher</span>
                    {book.publisher_id ? (
                      <Link
                        href={`/publisher/${book.publisher_id}`}
                        className="group inline-flex w-fit max-w-full items-center gap-1.5 rounded-full border border-gray-300 bg-white pl-3 pr-2 py-2 text-left text-sm font-semibold text-foreground shadow-sm transition-all hover:border-[#8A3B43]/45 hover:text-[#8A3B43] hover:shadow-md"
                      >
                        <span className="truncate">{book.publisher?.name || "Publisher"}</span>
                        <ChevronRight className="h-4 w-4 shrink-0 text-foreground/50 transition-transform group-hover:translate-x-0.5 group-hover:text-[#8A3B43]" aria-hidden />
                      </Link>
                    ) : (
                      <span className="text-sm font-semibold text-foreground/80">{book.publisher?.name || "—"}</span>
                    )}
                  </div>
                </div>
              </div>

              {book.genre && book.genre.length > 0 && (
                <div className="w-full">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-foreground/45 mb-2 text-center md:text-left">Genres</p>
                  <div className="flex flex-wrap justify-center md:justify-start gap-2">
                    {book.genre.map((g: string, i: number) => (
                      <Link
                        key={i}
                        href={`/genres?q=${encodeURIComponent(g)}`}
                        className="px-3.5 py-1.5 bg-white border border-gray-200 text-gray-600 text-[11px] font-medium tracking-wide rounded-full hover:bg-gray-50 shadow-sm transition-colors lowercase"
                      >
                        {g}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Description */}
            <div className="mb-8 bg-white border border-gray-200 rounded-xl p-5 md:p-6 shadow-sm">
              <h3 className="font-bold text-foreground mb-4 text-[15px]">Description</h3>
              <div className="text-[13px] md:text-[14px] text-foreground/80 leading-relaxed whitespace-pre-wrap text-left md:text-justify font-medium max-h-[260px] overflow-y-auto pr-1">
                {book.description || 'No description available for this book.'}
              </div>
            </div>

            {/* Plot */}
            <div className="mb-8 bg-white border border-gray-200 rounded-xl p-5 md:p-6 shadow-sm">
              <h3 className="font-bold text-foreground mb-4 text-[15px]">Plot</h3>
              <div className="text-[13px] md:text-[14px] text-foreground/80 leading-relaxed whitespace-pre-wrap text-left md:text-justify font-medium max-h-[260px] overflow-y-auto pr-1">
                {book.plot || 'No plot available for this book.'}
              </div>
            </div>

            {/* News & Announcements */}
            <div className="mb-8 bg-white border border-gray-200 rounded-xl p-5 md:p-6 shadow-sm">
              <h3 className="font-bold text-foreground mb-4 text-[15px]">News &amp; Announcements</h3>
              {bookNews.length === 0 ? (
                <p className="text-sm text-center text-muted font-medium py-6 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                  No news or announcements for this book yet.
                </p>
              ) : (
                <div className="flex flex-col gap-3 max-h-[420px] overflow-y-auto pr-1">
                  {bookNews.map((item) => (
                    <a
                      key={item.id}
                      href={item.source_url || undefined}
                      target={item.source_url ? "_blank" : undefined}
                      rel={item.source_url ? "noreferrer" : undefined}
                      className={`border border-gray-200 rounded-xl px-4 py-3 md:px-5 md:py-3.5 bg-gray-50/80 shadow-sm hover:border-gray-300 hover:bg-white transition-colors block ${
                        item.source_url ? "cursor-pointer" : "cursor-default"
                      }`}
                    >
                      {item.title ? (
                        <p className="text-[12px] md:text-[13px] font-bold text-foreground mb-1.5 tracking-tight">
                          {item.title}
                        </p>
                      ) : null}
                      <p className="text-[11px] md:text-[12px] font-medium text-foreground/85 leading-relaxed whitespace-pre-wrap">
                        {item.body}
                      </p>
                    </a>
                  ))}
                </div>
              )}
            </div>

            {/* Reviews */}
            <div className="mb-12 bg-white border border-gray-200 rounded-xl p-5 md:p-6 shadow-sm">
              <h3 className="font-bold text-foreground mb-4 text-[15px]">Reviews</h3>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 sm:gap-4 mb-8 pb-6 border-b border-gray-100">
                <div className="flex items-center gap-4">
                  <span className="font-bold text-[44px] leading-none text-foreground tracking-tighter">
                    {totalReviews > 0 ? averageRating.toFixed(1) : '0.0'}
                  </span>
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-1.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={`w-3.5 h-3.5 ${i < Math.round(averageRating) ? 'fill-[#EAB308] text-[#EAB308]' : 'fill-gray-200 text-gray-200'}`} />
                      ))}
                    </div>
                    <span className="text-[11px] font-bold text-[#8A3B43] underline cursor-pointer hover:text-[#8A3B43]/80">Based on {totalReviews} reviews</span>
                  </div>
                </div>
                <Link href={`/book/${book.id}/rate`} className="bg-[#8A3B43] text-white px-6 sm:px-5 py-2.5 sm:py-2 rounded-lg text-xs font-bold shadow-sm hover:bg-[#8A3B43]/90 transition-colors tracking-wide text-center w-full sm:w-auto">
                  {currentUserReview ? 'Edit your review' : 'Rate the book'}
                </Link>
              </div>

              <div className="space-y-4">
                {totalReviews === 0 && (
                  <p className="text-sm text-center text-muted font-medium py-8 bg-gray-50 rounded-xl">Be the first to review this book!</p>
                )}
                
                {currentUserReview && (
                  <div className="border-2 border-[#8A3B43]/30 rounded-xl p-4 bg-[#F8F5F2]/80 relative overflow-hidden">
                    <div className="absolute top-0 right-0 bg-[#8A3B43] text-white text-[9px] font-bold uppercase tracking-widest px-3 py-1 rounded-bl-lg">Your Review</div>
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-8 h-8 rounded-full overflow-hidden bg-gray-200 border border-white flex-shrink-0 relative">
                        {currentUserReview.user?.avatar_url ? (
                          <Image src={currentUserReview.user.avatar_url} alt="You" fill className="object-cover" sizes="32px" unoptimized={shouldUnoptimizeImage(currentUserReview.user.avatar_url)} />
                        ) : (
                          <div className="w-full h-full bg-[#8A3B43] flex items-center justify-center text-white text-[10px] font-bold uppercase">
                            {currentUserReview.user?.display_name?.charAt(0) || currentUserReview.user?.username?.charAt(0) || 'U'}
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <span className="text-[11px] font-bold text-foreground">You</span>
                        <div className="flex items-center gap-1">
                          <div className="flex items-center gap-0.5">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star key={i} className={`w-3 h-3 ${i < currentUserReview.rating ? 'fill-[#EAB308] text-[#EAB308]' : 'fill-gray-200 text-gray-200'}`} />
                            ))}
                          </div>
                          <span className="text-[10px] font-bold text-gray-400 ml-1">{currentUserReview.rating}.0</span>
                        </div>
                      </div>
                    </div>
                    {currentUserReview.body && (
                      <p className="text-[13px] text-foreground/90 leading-relaxed font-medium whitespace-pre-wrap">
                        {currentUserReview.body}
                      </p>
                    )}
                  </div>
                )}

                {otherReviews.map((review, idx) => (
                  <div key={idx} className="border border-gray-100 rounded-xl p-4 bg-white hover:bg-gray-50 transition-colors">
                    <div className="flex items-center gap-3 mb-3">
                      <Link
                        href={`/user/${review.user_id}`}
                        className="w-8 h-8 rounded-full overflow-hidden bg-gray-200 border border-white flex-shrink-0 block hover:ring-2 hover:ring-[#8A3B43]/30 transition-shadow relative"
                        aria-label={`View ${review.user?.display_name || review.user?.username || "user"} profile`}
                      >
                        {review.user?.avatar_url ? (
                          <Image src={review.user.avatar_url} alt={review.user.display_name} fill className="object-cover" sizes="32px" unoptimized={shouldUnoptimizeImage(review.user.avatar_url)} />
                        ) : (
                          <div className="w-full h-full bg-black flex items-center justify-center text-white text-[10px] font-bold uppercase">
                            {review.user?.display_name?.charAt(0) || review.user?.username?.charAt(0) || 'U'}
                          </div>
                        )}
                      </Link>
                      <div className="flex flex-col gap-0.5">
                        <Link
                          href={`/user/${review.user_id}`}
                          className="text-[11px] font-bold text-foreground hover:text-[#8A3B43] underline underline-offset-2 decoration-transparent hover:decoration-[#8A3B43]/60 transition-colors w-fit"
                        >
                          {review.user?.display_name || review.user?.username || 'Anonymous'}
                        </Link>
                        <div className="flex items-center gap-1">
                          <div className="flex items-center gap-0.5">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star key={i} className={`w-2.5 h-2.5 ${i < review.rating ? 'fill-[#EAB308] text-[#EAB308]' : 'fill-gray-200 text-gray-200'}`} />
                            ))}
                          </div>
                          <span className="text-[10px] font-bold text-gray-400 ml-1">{review.rating}.0</span>
                        </div>
                      </div>
                    </div>
                    {review.body && (
                      <p className="text-[12px] text-foreground/80 leading-relaxed font-medium whitespace-pre-wrap">
                        {review.body}
                      </p>
                    )}
                  </div>
                ))}
              </div>
              
              {totalReviews > 0 && (
                <Link href={`/book/${book.id}/reviews`} className="w-full text-center text-[#8A3B43] text-xs font-bold mt-6 hover:underline flex items-center justify-center gap-1">
                  read all {totalReviews} reviews <ChevronRight className="w-3 h-3" />
                </Link>
              )}
            </div>

          </div>
        </div>

        {/* Similar Books */}
        {formattedSimilarBooks.length > 0 && (
          <div className="mt-4 border-t border-gray-200 pt-8 md:pt-10">
            <BookSlider
              title={`Books Similar to ${book.title}`}
              subtitle="Prioritized by same author, then publisher, then overlapping genre"
              books={formattedSimilarBooks}
            />
          </div>
        )}

      </div>
    </main>
  );
}
