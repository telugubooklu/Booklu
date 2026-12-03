import { createClient } from "@/utils/db/server";
import Link from "next/link";
import { BookOpen, Users, Building, Inbox } from "lucide-react";

export default async function AdminDashboard() {
  const supabase = await createClient();

  // Get some quick stats
  const { count: booksCount } = await supabase.from('books').select('*', { count: 'exact', head: true });
  const { count: authorsCount } = await supabase.from('authors').select('*', { count: 'exact', head: true });
  const { count: publishersCount } = await supabase.from('publishers').select('*', { count: 'exact', head: true });
  const { count: pendingSubmissionsCount } = await supabase
    .from("book_submissions")
    .select("*", { count: "exact", head: true })
    .eq("status", "pending");

  return (
    <div>
      <h1 className="mb-6 text-xl font-bold text-gray-900 sm:mb-8 sm:text-2xl">Dashboard Overview</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 md:items-stretch">
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm flex items-center gap-4">
          <div className="bg-blue-100 p-3 rounded-lg">
            <BookOpen className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-500">Total Books</p>
            <p className="text-2xl font-bold text-gray-900">{booksCount || 0}</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm flex items-center gap-4">
          <div className="bg-green-100 p-3 rounded-lg">
            <Users className="w-6 h-6 text-green-600" />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-500">Total Authors</p>
            <p className="text-2xl font-bold text-gray-900">{authorsCount || 0}</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm flex items-center gap-4">
          <div className="bg-purple-100 p-3 rounded-lg">
            <Building className="w-6 h-6 text-purple-600" />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-500">Total Publishers</p>
            <p className="text-2xl font-bold text-gray-900">{publishersCount || 0}</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm flex items-center gap-4 md:col-span-3">
          <div className="bg-amber-100 p-3 rounded-lg">
            <Inbox className="w-6 h-6 text-amber-700" />
          </div>
          <div className="flex-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-gray-500">Pending book submissions</p>
              <p className="text-2xl font-bold text-gray-900">{pendingSubmissionsCount ?? 0}</p>
              <p className="mt-1 break-words text-xs text-gray-500">
                From the public &quot;Submit a book&quot; form — stored in{" "}
                <code className="break-all font-mono text-[0.7rem] sm:text-xs">book_submissions</code>
              </p>
            </div>
            <Link
              href="/admin/book-submissions"
              className="inline-flex min-h-[44px] w-full shrink-0 touch-manipulation items-center justify-center rounded-md border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100 active:bg-gray-200 sm:w-auto"
            >
              Review submissions
            </Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Quick Actions</h2>
          <div className="space-y-3">
            <Link href="/admin/analytics" className="block w-full py-2.5 px-4 bg-gray-50 border border-gray-200 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors">
              Website Analytics
            </Link>
            <Link href="/admin/books" className="block w-full py-2.5 px-4 bg-gray-50 border border-gray-200 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors">
              Manage Books
            </Link>
            <Link href="/admin/hero-media" className="block w-full py-2.5 px-4 bg-gray-50 border border-gray-200 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors">
              Home hero media
            </Link>
            <Link href="/admin/authors" className="block w-full py-2.5 px-4 bg-gray-50 border border-gray-200 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors">
              Manage Authors
            </Link>
            <Link href="/admin/publishers" className="block w-full py-2.5 px-4 bg-gray-50 border border-gray-200 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors">
              Manage Publishers
            </Link>
            <Link href="/admin/book-submissions" className="block w-full py-2.5 px-4 bg-gray-50 border border-gray-200 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors">
              Book submissions (public form)
            </Link>
            <Link href="/admin/public-requests" className="block w-full py-2.5 px-4 bg-gray-50 border border-gray-200 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors">
              Public requests inbox
            </Link>
            <Link href="/admin/seeder" className="block w-full py-2.5 px-4 bg-brand text-white rounded-md text-sm font-medium hover:bg-brand/90 transition-colors mt-4 text-center">
              Go to Database Seeder
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
