import { createClient } from "@/utils/db/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, BookOpen, Globe } from "lucide-react";
import { getBookUrl } from "@/utils/bookUrl";
import { FaFacebook, FaInstagram, FaTwitter, FaYoutube } from "react-icons/fa";

export const dynamic = "force-dynamic";

export default async function AuthorProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: author, error } = await supabase.from("authors").select("*").eq("id", id).single();

  if (error || !author) {
    notFound();
  }

  // Fetch book IDs from junction table
  const { data: authorBooksData, error: abError } = await supabase
    .from("book_authors")
    .select("book_id")
    .eq("author_id", id);

  const bookIds = (!abError && authorBooksData) ? authorBooksData.map((ab) => ab.book_id) : [];

  let query = supabase
    .from("books")
    .select("id, title, cover_image_url, release_year, language")
    .order("created_at", { ascending: false });

  if (bookIds.length > 0) {
    query = query.or(`id.in.(${bookIds.join(",")}),author_id.eq.${id}`);
  } else {
    query = query.eq("author_id", id);
  }

  const { data: books } = await query;

  const bookCount = books?.length ?? 0;

  return (
    <main className="flex-grow flex flex-col bg-[#F8F5F2]">
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-8 md:py-12 w-full">
        <Link
          href="/authors"
          className="inline-flex items-center text-sm font-medium text-muted hover:text-foreground transition-colors mb-8"
        >
          <ChevronLeft className="w-4 h-4 mr-1" />
          Back to Authors
        </Link>

        <header className="flex flex-col md:flex-row gap-8 md:gap-10 items-start mb-10 md:mb-14">
          <div className="w-36 h-36 sm:w-44 sm:h-44 md:w-52 md:h-52 shrink-0 mx-auto md:mx-0 rounded-2xl overflow-hidden shadow-lg border border-[#8A3B43]/15 bg-white">
            {author.photo_url ? (
              <img src={author.photo_url} alt={`Portrait of ${author.name}`} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-[#EAE5DF] text-[#8A3B43]">
                <span className="font-lora text-5xl sm:text-6xl font-bold">{author.name?.charAt(0) || "?"}</span>
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0 text-center md:text-left w-full">
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#8A3B43] mb-2">Author</p>
            <h1 className="font-lora font-bold text-[28px] sm:text-3xl md:text-[40px] text-foreground leading-tight tracking-tight mb-3">
              {author.name}
            </h1>
            <p className="text-sm text-muted font-medium flex flex-wrap items-center justify-center md:justify-start gap-2">
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-[#8A3B43]" />
                {bookCount} {bookCount === 1 ? "book" : "books"} on Booklu
              </span>
            </p>
            {(author.instagram_url || author.youtube_url || author.twitter_url || author.facebook_url || author.website_url) && (
              <div className="flex gap-4 mt-4 justify-center md:justify-start">
                {author.instagram_url && (
                  <a href={author.instagram_url} target="_blank" rel="noreferrer" className="text-gray-500 hover:text-pink-600 transition-colors flex items-center justify-center w-5 h-5" title="Instagram">
                    <FaInstagram size={20} />
                  </a>
                )}
                {author.youtube_url && (
                  <a href={author.youtube_url} target="_blank" rel="noreferrer" className="text-gray-500 hover:text-red-600 transition-colors flex items-center justify-center w-5 h-5" title="YouTube">
                    <FaYoutube size={20} />
                  </a>
                )}
                {author.twitter_url && (
                  <a href={author.twitter_url} target="_blank" rel="noreferrer" className="text-gray-500 hover:text-blue-400 transition-colors flex items-center justify-center w-5 h-5" title="Twitter">
                    <FaTwitter size={20} />
                  </a>
                )}
                {author.facebook_url && (
                  <a href={author.facebook_url} target="_blank" rel="noreferrer" className="text-gray-500 hover:text-blue-600 transition-colors flex items-center justify-center w-5 h-5" title="Facebook">
                    <FaFacebook size={20} />
                  </a>
                )}
                {author.website_url && (
                  <a href={author.website_url} target="_blank" rel="noreferrer" className="text-gray-500 hover:text-foreground transition-colors flex items-center justify-center w-5 h-5" title="Website">
                    <Globe size={20} />
                  </a>
                )}
              </div>
            )}
          </div>
        </header>

        <section className="mb-10 md:mb-12">
          <div className="bg-white border border-gray-200 rounded-xl p-5 md:p-7 shadow-sm">
            <h2 className="font-bold text-foreground mb-4 text-[15px] border-b border-gray-100 pb-2">About</h2>
            {author.bio ? (
              <p className="text-[13px] md:text-[14px] text-foreground/85 leading-relaxed whitespace-pre-wrap font-medium">
                {author.bio}
              </p>
            ) : (
              <p className="text-sm text-muted italic">No biography has been added for this author yet.</p>
            )}
          </div>
        </section>

        <section>
          <div className="mb-5 md:mb-6">
            <h2 className="font-lora text-xl sm:text-[22px] md:text-2xl text-foreground font-bold tracking-tight mb-1">
              Books by {author.name}
            </h2>
            <p className="text-xs md:text-sm text-muted font-medium">Titles available in the catalog</p>
          </div>

          {!books || books.length === 0 ? (
            <div className="py-12 text-center text-muted border border-dashed border-gray-200 rounded-xl bg-white/80">
              No books are linked to this author yet.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 md:gap-6">
              {books.map((book) => (
                <Link
                  key={book.id}
                  href={getBookUrl(book.id, book.title)}
                  className="group bg-white rounded-xl border border-gray-100 overflow-hidden shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all"
                >
                  <div className="aspect-[2/3] bg-gray-100 relative overflow-hidden">
                    {book.cover_image_url ? (
                      <img
                        src={book.cover_image_url}
                        alt={book.title}
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted text-xs font-medium p-2 text-center">
                        No cover
                      </div>
                    )}
                  </div>
                  <div className="p-3 border-t border-gray-50">
                    <h3 className="font-bold text-xs md:text-sm text-foreground leading-snug line-clamp-2 group-hover:text-[#8A3B43] transition-colors">
                      {book.title}
                    </h3>
                    {(book.release_year || book.language) && (
                      <p className="text-[10px] text-muted mt-1 font-medium">
                        {[book.release_year, book.language].filter(Boolean).join(" · ")}
                      </p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
