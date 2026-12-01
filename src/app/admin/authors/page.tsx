import { createClient } from "@/utils/db/server";
import Link from "next/link";
import { Plus, Edit, Trash2 } from "lucide-react";

export default async function AdminAuthors({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const params = await searchParams;
  const rawQ = params.q?.trim() || "";
  const safeQ = rawQ.replace(/[%_,()]/g, "").trim();

  const supabase = await createClient();

  let authorsQuery = supabase.from("authors").select("*").order("name");
  if (safeQ) {
    authorsQuery = authorsQuery.or(`name.ilike.%${safeQ}%,bio.ilike.%${safeQ}%`);
  }

  const { data: authors } = await authorsQuery;

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">Manage Authors</h1>
          {rawQ ? (
            <p className="text-sm text-gray-500 mt-1">
              Filtered by &quot;{rawQ}&quot; —{" "}
              <Link href="/admin/authors" className="text-brand font-medium hover:underline">
                Clear
              </Link>
            </p>
          ) : null}
        </div>
        <Link
          href="/admin/authors/new"
          className="inline-flex min-h-[44px] shrink-0 touch-manipulation items-center justify-center gap-2 self-start rounded-md bg-brand px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand/90 active:bg-brand/80"
        >
          <Plus className="h-4 w-4" />
          Add Author
        </Link>
      </div>

      <div className="-mx-4 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm sm:mx-0">
        <div className="overflow-x-auto overscroll-x-contain [-webkit-overflow-scrolling:touch]">
          <table className="w-full min-w-[560px] border-collapse text-left">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Photo</th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Name</th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Bio Preview</th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {authors && authors.length > 0 ? (
                authors.map((author) => (
                  <tr key={author.id} className="hover:bg-gray-50">
                    <td className="py-3 px-4">
                      {author.photo_url ? (
                        <div className="w-10 h-10 rounded-lg overflow-hidden border border-gray-200 bg-gray-100">
                          <img src={author.photo_url} alt="" className="w-full h-full object-cover" />
                        </div>
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-gray-100 border border-gray-200 flex items-center justify-center text-xs font-bold text-gray-400">
                          {author.name?.charAt(0) || "?"}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-sm font-bold text-gray-900">{author.name}</td>
                    <td className="py-3 px-4 text-sm text-gray-500 truncate max-w-md">
                      {author.bio || '—'}
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <Link href={`/admin/authors/${author.id}/edit`} className="inline-flex items-center justify-center w-8 h-8 rounded-md text-gray-500 hover:text-blue-600 hover:bg-blue-50 transition-colors">
                        <Edit className="w-4 h-4" />
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="py-8 px-4 text-center text-sm text-gray-500">
                    {rawQ ? "No authors match your search." : "No authors found. Try adding some!"}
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
