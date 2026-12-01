import { createClient } from "@/utils/db/server";
import { Search } from "lucide-react";
import BookSlider from "@/components/BookSlider";
import PromotionSection from "@/components/PromotionSection";
import { formatBookAuthors, authorSelectQuery } from "@/utils/author";

export default async function Genres({ searchParams }: { searchParams: { q?: string } }) {
  const params = await searchParams;
  const supabase = await createClient();

  const { data: promotionSection } = await supabase
    .from("home_sections")
    .select("title")
    .eq("type", "manual_promotion")
    .eq("is_active", true)
    .maybeSingle();

  // Catalog: all genres from DB (homepage visibility is ignored here — is_active is homepage-only).
  const { data: dbGenres, error: genresTableError } = await supabase
    .from("genres")
    .select("name")
    .order("name");

  let allGenreNames: string[] = [];
  if (!genresTableError && dbGenres && dbGenres.length > 0) {
    allGenreNames = dbGenres.map((g) => g.name).filter(Boolean);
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
    allGenreNames = Array.from(fromBooks).sort((a, b) => a.localeCompare(b));
  }

  const searchQ = params.q?.toLowerCase() || "";
  const filteredGenres = allGenreNames.filter((g) => g.toLowerCase().includes(searchQ));

  const genreBooks = await Promise.all(
    filteredGenres.map(async (genre) => {
      const { data } = await supabase
        .from('books')
        .select(`id, title, cover_image_url, ${authorSelectQuery}`)
        .contains('genre', [genre])
        .limit(10);
      return { genre, books: data || [] };
    })
  );

  return (
    <main className="flex-grow flex flex-col">
      {/* Search Header Section */}
      <section className="bg-hero w-full py-8 md:py-12 border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 md:px-8">
          <h1 className="font-lora font-bold text-2xl md:text-3xl text-foreground mb-6">
            Search Genre:
          </h1>
          
          <form method="GET" action="/genres" className="flex flex-col gap-4">
            {/* Top Row: Name & Search Button */}
            <div className="flex flex-col md:flex-row items-end gap-4 w-full">
              <div className="flex flex-col w-full flex-grow">
                <label htmlFor="search-name" className="text-xs text-muted mb-1 ml-1 font-medium ">Genre Name</label>
                <input 
                  id="search-name"
                  name="q"
                  defaultValue={params.q || ""}
                  type="text" 
                  placeholder="Enter genre..."
                  className="w-full bg-white border-none rounded-md py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-brand shadow-sm"
                />
              </div>
              <button type="submit" className="bg-brand text-white px-8 py-2.5 rounded-md font-medium hover:bg-brand/90 transition-colors shadow-sm w-full md:w-auto flex items-center justify-center gap-2">
                <Search className="w-4 h-4" />
                Search
              </button>
            </div>
          </form>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 md:px-8 py-12 space-y-12 w-full">
        {promotionSection && (
          <PromotionSection />
        )}
        
        {genreBooks.length > 0 ? (
          genreBooks.map(({ genre, books }) => (
            books.length > 0 ? (
              <BookSlider 
                key={genre}
                title={genre} 
                subtitle={`Top books in ${genre}`}
                books={books.map(b => ({
                  id: b.id,
                  title: b.title,
                  author: formatBookAuthors(b),
                  cover_image_url: b.cover_image_url
                }))}
              />
            ) : null
          ))
        ) : (
          <div className="py-12 text-center text-muted border border-dashed rounded-xl">
            No genres found matching your criteria.
          </div>
        )}

      </div>
    </main>
  );
}
