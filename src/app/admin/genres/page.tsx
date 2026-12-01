import { createClient } from "@/utils/db/server";
import Link from "next/link";
import { Edit, RefreshCw, Eye, EyeOff } from "lucide-react";
import { revalidatePath } from "next/cache";

export default async function AdminGenres({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const params = await searchParams;
  const rawQ = params.q?.trim() || "";
  const safeQ = rawQ.replace(/[%_,()]/g, "").trim();

  const supabase = await createClient();

  let genresQuery = supabase.from("genres").select("*").order("name", { ascending: true });
  if (safeQ) {
    genresQuery = genresQuery.ilike("name", `%${safeQ}%`);
  }

  const { data: genres, error } = await genresQuery;

  if (error && error.code === '42P01') {
    return (
      <div className="p-8 text-center border-2 border-dashed border-red-200 rounded-xl bg-red-50">
        <h2 className="text-xl font-bold text-red-700 mb-2">Database Setup Required</h2>
        <p className="text-red-600 mb-4">The genres table does not exist. Please run the SQL migration script provided.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 lg:mb-8 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">Manage Genres</h1>
          <p className="mt-1 space-y-1 text-sm text-gray-500">
            {rawQ ? (
              <span className="block">
                Filtered by &quot;{rawQ}&quot; —{" "}
                <Link href="/admin/genres" className="text-brand font-medium hover:underline">
                  Clear
                </Link>
              </span>
            ) : null}
            <span className="block">
              Home visibility controls which genres appear in the Genres block on the home page (when the Genres home section is active). All synced genres still appear on the Genres page and in Explore filters.
            </span>
          </p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-stretch lg:w-auto lg:shrink-0">
          <form action={async () => {
            "use server";
            const supabase = await createClient();
            
            // Fetch all books' genres
            const { data: books } = await supabase.from("books").select("genre").not("genre", "is", null);
            
            if (books && books.length > 0) {
              const uniqueGenres = new Set<string>();
              books.forEach(book => {
                if (Array.isArray(book.genre)) {
                  book.genre.forEach(g => uniqueGenres.add(g.trim()));
                }
              });

              // Fetch existing genres to avoid conflicts
              const { data: existing } = await supabase.from("genres").select("name");
              const existingNames = new Set(existing?.map(e => e.name) || []);

              // Insert new genres
              for (const genreName of uniqueGenres) {
                if (genreName && !existingNames.has(genreName)) {
                  await supabase.from("genres").insert({ name: genreName });
                }
              }
            }
            revalidatePath("/admin/genres");
          }}>
            <button
              type="submit"
              className="flex min-h-[44px] w-full touch-manipulation items-center justify-center gap-2 rounded-md bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-700 active:bg-blue-800 sm:w-auto"
            >
              <RefreshCw className="h-4 w-4" />
              Sync from Books
            </button>
          </form>
        </div>
      </div>

      <div className="-mx-4 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm sm:mx-0">
        <div className="overflow-x-auto overscroll-x-contain [-webkit-overflow-scrolling:touch]">
          <table className="w-full min-w-[560px] border-collapse text-left">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Image</th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Name</th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Home Visibility</th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {genres && genres.length > 0 ? (
                genres.map((genre) => (
                  <tr key={genre.id} className="hover:bg-gray-50">
                    <td className="py-3 px-4">
                      {genre.image_url ? (
                        <div className="w-12 h-12 bg-gray-100 rounded-md overflow-hidden border border-gray-200">
                          <img src={genre.image_url} alt={genre.name} className="w-full h-full object-cover" />
                        </div>
                      ) : (
                        <div className="w-12 h-12 bg-gray-100 flex items-center justify-center rounded-md border border-gray-200 text-xl">
                          📚
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-sm font-bold text-gray-900">{genre.name}</td>
                    <td className="py-3 px-4">
                      {genre.is_active ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                          <Eye className="w-3 h-3 mr-1" /> Visible
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800">
                          <EyeOff className="w-3 h-3 mr-1" /> Hidden
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <Link href={`/admin/genres/${genre.id}/edit`} className="inline-flex items-center justify-center w-8 h-8 rounded-md text-gray-500 hover:text-blue-600 hover:bg-blue-50 transition-colors">
                        <Edit className="w-4 h-4" />
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="py-8 px-4 text-center text-sm text-gray-500">
                    {rawQ
                      ? "No genres match your search."
                      : 'No genres found. Click "Sync from Books" to import genres from your existing books.'}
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
