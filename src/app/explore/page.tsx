import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import Link from "next/link";
import { createClient } from "@/utils/db/server";
import PromotionSection from "@/components/PromotionSection";
import { getBookUrl } from "@/utils/bookUrl";
import { formatBookAuthors, authorSelectQuery } from "@/utils/author";

export default async function Explore({ searchParams }: { searchParams: { q?: string, genre?: string, language?: string, year?: string, page?: string } }) {
  const params = await searchParams;
  const supabase = await createClient();

  // Genre filter options: all catalog genres (not limited to homepage-visible).
  const { data: dbGenres, error: genresTableError } = await supabase
    .from("genres")
    .select("name")
    .order("name");

  let exploreGenreOptions: string[] = [];
  if (!genresTableError && dbGenres && dbGenres.length > 0) {
    exploreGenreOptions = dbGenres.map((g) => g.name).filter(Boolean);
  } else {
    const { data: books } = await supabase.from("books").select("genre");
    const fromBooks = new Set<string>();
    books?.forEach((b: { genre?: string[] }) => {
      if (Array.isArray(b.genre)) {
        b.genre.forEach((g) => {
          const t = typeof g === "string" ? g.trim() : "";
          if (t) fromBooks.add(t);
        });
      }
    });
    exploreGenreOptions = Array.from(fromBooks).sort((a, b) => a.localeCompare(b));
  }

  const { data: yearRows } = await supabase.from("books").select("release_year");
  const exploreYearOptions = Array.from(
    new Set(
      (yearRows || [])
        .map((row: { release_year?: number | string | null }) =>
          row?.release_year !== null && row?.release_year !== undefined ? String(row.release_year).trim() : ""
        )
        .filter((year) => year.length > 0)
    )
  ).sort((a, b) => Number(b) - Number(a));

  // Basic pagination
  const currentPage = parseInt(params.page || '1', 10);
  const limit = 30;
  const offset = (currentPage - 1) * limit;

  // We can build the query based on search parameters
  let query = supabase.from('books').select(`*, ${authorSelectQuery}`, { count: 'exact' });

  if (params.q) {
    query = query.ilike('title', `%${params.q}%`);
  }
  if (params.genre) {
    query = query.contains('genre', [params.genre]);
  }
  if (params.language) {
    query = query.eq('language', params.language);
  }
  if (params.year) {
    query = query.eq('release_year', params.year);
  }

  query = query.order('created_at', { ascending: false });

  // Bottom grid books with pagination
  const { data: bottomBooks, count } = await query.range(offset, offset + limit - 1);
  const totalPages = count ? Math.ceil(count / limit) : 1;

  return (
    <main className="flex-grow flex flex-col">
      {/* Search Header Section */}
      <section className="bg-hero w-full py-8 md:py-12 border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 md:px-8">
          <h1 className="font-lora font-bold text-2xl md:text-3xl text-foreground mb-6">
            Search Book:
          </h1>
          
          <form method="GET" action="/explore" className="flex flex-col gap-4">
            {/* Top Row: Name & Search Button */}
            <div className="flex flex-col md:flex-row items-end gap-4 w-full">
              <div className="flex flex-col w-full flex-grow">
                <label htmlFor="search-name" className="text-xs text-muted mb-1 ml-1 font-medium ">Book Name</label>
                <input 
                  id="search-name"
                  name="q"
                  defaultValue={params.q || ""}
                  type="text" 
                  placeholder="Enter book title..."
                  className="w-full bg-white border-none rounded-md py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-brand shadow-sm"
                />
              </div>
              <button type="submit" className="bg-brand text-white px-8 py-2.5 rounded-md font-medium hover:bg-brand/90 transition-colors shadow-sm w-full md:w-auto flex items-center justify-center gap-2">
                <Search className="w-4 h-4" />
                Search
              </button>
            </div>

            {/* Bottom Row: Filters */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 md:gap-8 w-full">
              <div className="flex flex-col">
                <label htmlFor="genre" className="text-xs text-muted mb-1 ml-1 font-medium">Genre</label>
                <select id="genre" name="genre" defaultValue={params.genre || ""} className="w-full bg-white border-none rounded-md py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-brand shadow-sm appearance-none cursor-pointer">
                  <option value="">All Genres</option>
                  {exploreGenreOptions.map((name) => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col">
                <label htmlFor="language" className="text-xs text-muted mb-1 ml-1 font-medium">Language</label>
                <select id="language" name="language" defaultValue={params.language || ""} className="w-full bg-white border-none rounded-md py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-brand shadow-sm appearance-none cursor-pointer">
                  <option value="">All Languages</option>
                  <option value="Telugu">Telugu</option>
                  <option value="English">English</option>
                  <option value="Hindi">Hindi</option>
                </select>
              </div>
              <div className="flex flex-col">
                <label htmlFor="year" className="text-xs text-muted mb-1 ml-1 font-medium">Year</label>
                <select id="year" name="year" defaultValue={params.year || ""} className="w-full bg-white border-none rounded-md py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-brand shadow-sm appearance-none cursor-pointer">
                  <option value="">All Years</option>
                  {exploreYearOptions.map((year) => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
              </div>
            </div>
          </form>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 md:px-8 py-12 space-y-16 w-full">
        
        {/* Search Results / All Books */}
        <section>
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="font-lora text-2xl text-foreground mb-1">
                {Object.keys(params).filter(k => k !== 'page').length > 0 ? "Search Results" : "More Books to Explore"}
              </h2>
              <p className="text-sm text-muted">
                {count ? `Found ${count} books` : "No books found"}
              </p>
            </div>
          </div>

          {bottomBooks && bottomBooks.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-4 gap-y-8 md:gap-6">
              {bottomBooks.map((book) => (
                <Link href={getBookUrl(book.id, book.title)} key={book.id} className="flex flex-col w-full group cursor-pointer">
                  <div className="w-full aspect-[2/3] bg-gray-300 rounded-md mb-3 shadow-sm border border-gray-200 group-hover:shadow-md transition-shadow overflow-hidden">
                    {book.cover_image_url ? (
                      <img src={book.cover_image_url} alt={book.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted text-xs bg-gray-100 p-2 text-center">{book.title}</div>
                    )}
                  </div>
                  <h3 className="font-bold text-xs md:text-sm leading-tight text-foreground mb-1 truncate group-hover:text-brand transition-colors">{book.title}</h3>
                  <p className="text-[10px] md:text-xs text-muted truncate">{formatBookAuthors(book)}</p>
                </Link>
              ))}
            </div>
          ) : (
            <div className="py-12 text-center text-muted border border-dashed rounded-xl">
              No books found matching your criteria. Try adjusting your search filters.
            </div>
          )}
        </section>

        <PromotionSection />

        {/* Pagination */}
        {totalPages > 1 && (
          <section className="flex flex-wrap items-center justify-center gap-2 pt-8 pb-4">
            {currentPage > 1 && (
              <Link href={`/explore?${new URLSearchParams({...params, page: String(currentPage - 1)}).toString()}`} className="h-8 px-3 flex items-center justify-center bg-gray-400 hover:bg-gray-500 text-white text-xs font-medium rounded-sm transition-colors">
                {"<<"} Prev
              </Link>
            )}

            {Array.from({ length: Math.min(5, totalPages) }).map((_, i) => {
              // Just a simple pagination logic showing a few pages around current
              let pageNum = currentPage;
              if (totalPages <= 5) pageNum = i + 1;
              else if (currentPage <= 3) pageNum = i + 1;
              else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
              else pageNum = currentPage - 2 + i;

              return (
                <Link 
                  key={pageNum} 
                  href={`/explore?${new URLSearchParams({...params, page: String(pageNum)}).toString()}`}
                  className={`w-8 h-8 flex items-center justify-center text-white text-xs font-medium rounded-sm transition-colors ${pageNum === currentPage ? 'bg-brand' : 'bg-gray-400 hover:bg-gray-500'}`}
                >
                  {pageNum}
                </Link>
              );
            })}

            {currentPage < totalPages && (
              <Link href={`/explore?${new URLSearchParams({...params, page: String(currentPage + 1)}).toString()}`} className="h-8 px-3 flex items-center justify-center bg-gray-400 hover:bg-gray-500 text-white text-xs font-medium rounded-sm transition-colors">
                Next {">>"}
              </Link>
            )}
          </section>
        )}

      </div>
    </main>
  );
}
