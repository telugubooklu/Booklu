import { createClient } from "@/utils/db/server";
import Link from "next/link";
import { Plus, Edit } from "lucide-react";
import { formatBookAuthors, authorSelectQuery } from "@/utils/author";
import DeleteBookButton from "./DeleteBookButton";

export default async function AdminBooks({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const params = await searchParams;
  const rawQ = params.q?.trim() || "";
  const safeQ = rawQ.replace(/[%_,()]/g, "").trim();

  const supabase = await createClient();

  let booksQuery = supabase
    .from("books")
    .select(`*, ${authorSelectQuery}, publisher:publishers(name)`)
    .order("created_at", { ascending: false });

  if (safeQ) {
    const pattern = `%${safeQ}%`;
    const { data: authorsMatch } = await supabase.from("authors").select("id").ilike("name", pattern);
    const { data: pubsMatch } = await supabase.from("publishers").select("id").ilike("name", pattern);
    const authorIds = (authorsMatch || []).map((a) => a.id);
    const publisherIds = (pubsMatch || []).map((p) => p.id);

    const orParts: string[] = [
      `title.ilike.${pattern}`,
      `description.ilike.${pattern}`,
      `plot.ilike.${pattern}`,
      `isbn.ilike.${pattern}`,
    ];
    if (authorIds.length > 0) {
      orParts.push(`author_id.in.(${authorIds.join(",")})`);
    }
    if (publisherIds.length > 0) {
      orParts.push(`publisher_id.in.(${publisherIds.join(",")})`);
    }
    booksQuery = booksQuery.or(orParts.join(","));
  }

  const { data: books } = await booksQuery;

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">Manage Books</h1>
          {rawQ ? (
            <p className="text-sm text-gray-500 mt-1">
              Filtered by &quot;{rawQ}&quot; —{" "}
              <Link href="/admin/books" className="text-brand font-medium hover:underline">
                Clear
              </Link>
            </p>
          ) : null}
        </div>
        <Link
          href="/admin/books/new"
          className="inline-flex min-h-[44px] shrink-0 touch-manipulation items-center justify-center gap-2 self-start rounded-md bg-brand px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand/90 active:bg-brand/80"
        >
          <Plus className="h-4 w-4" />
          Add Book
        </Link>
      </div>

      <div className="-mx-4 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm sm:mx-0">
        <div className="overflow-x-auto overscroll-x-contain [-webkit-overflow-scrolling:touch]">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Book</th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">ISBN</th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Author</th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Publisher</th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {books && books.length > 0 ? (
                books.map((book) => (
                  <tr key={book.id} className="hover:bg-gray-50">
                    <td className="py-3 px-4 flex items-center gap-3">
                      <div className="w-10 h-14 bg-gray-200 rounded shrink-0 overflow-hidden relative">
                        {book.cover_image_url ? (
                          <img src={book.cover_image_url} alt={book.title} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-400 text-[10px]">No Cover</div>
                        )}
                      </div>
                      <div className="flex flex-col max-w-[200px] truncate">
                        <span className="text-sm font-bold text-gray-900 truncate">{book.title}</span>
                        <span className="text-xs text-gray-500">{book.release_year} • {book.language}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-gray-600">{book.isbn || "—"}</td>
                    <td className="py-3 px-4 text-sm text-gray-700">{formatBookAuthors(book)}</td>
                    <td className="py-3 px-4 text-sm text-gray-700">{book.publisher?.name || '—'}</td>
                    <td className="py-3 px-4">
                      {book.is_featured ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                          Featured
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800">
                          Standard
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <Link href={`/admin/books/${book.id}/edit`} className="inline-flex items-center justify-center w-8 h-8 rounded-md text-gray-500 hover:text-blue-600 hover:bg-blue-50 transition-colors">
                        <Edit className="w-4 h-4" />
                      </Link>
                      <DeleteBookButton bookId={book.id} />
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-8 px-4 text-center text-sm text-gray-500">
                    {rawQ ? "No books match your search." : "No books found. Try adding some!"}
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
