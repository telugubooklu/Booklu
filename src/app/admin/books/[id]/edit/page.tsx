import { createClient } from "@/utils/db/server";
import BookForm from "../../BookForm";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

export default async function EditBookPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: book, error } = await supabase.from("books").select("*").eq("id", id).single();
  
  if (error || !book) {
    notFound();
  }

  const { data: authors } = await supabase.from("authors").select("id, name").order("name");
  const { data: publishers } = await supabase.from("publishers").select("id, name").order("name");

  // Fetch multiple authors
  let initialAuthorIds: string[] = [];
  const { data: bookAuthorsData, error: authorError } = await supabase
    .from("book_authors")
    .select("author_id")
    .eq("book_id", id);
    
  if (!authorError && bookAuthorsData) {
    initialAuthorIds = bookAuthorsData.map((a) => a.author_id);
  }
  
  if (initialAuthorIds.length === 0 && book.author_id) {
    initialAuthorIds = [book.author_id];
  }

  // Fetch custom sections
  const { data: customSections } = await supabase
    .from("home_sections")
    .select("id, title")
    .eq("type", "manual_custom")
    .eq("is_active", true)
    .order("order_index");

  // Fetch selected sections for this book
  const { data: selectedSectionsData } = await supabase
    .from("book_sections")
    .select("section_id")
    .eq("book_id", id);
    
  const selectedSections = selectedSectionsData?.map((s) => s.section_id) || [];

  let initialNewsItems: { id: string; title: string | null; body: string; source_url?: string | null; sort_order: number }[] = [];
  const { data: newsRows, error: newsError } = await supabase
    .from("book_news_items")
    .select("id, title, body, source_url, sort_order")
    .eq("book_id", id)
    .order("sort_order", { ascending: true });
  if (!newsError && newsRows) {
    initialNewsItems = newsRows;
  }

  return (
    <div>
      <Link href="/admin/books" className="inline-flex items-center text-sm font-medium text-gray-500 hover:text-gray-900 mb-6">
        <ChevronLeft className="w-4 h-4 mr-1" />
        Back to Books
      </Link>
      <h1 className="text-2xl font-bold text-gray-900 mb-8">Edit Book</h1>
      <BookForm 
        book={book} 
        authors={authors || []} 
        publishers={publishers || []} 
        customSections={customSections || []}
        initialSelectedSections={selectedSections}
        initialNewsItems={initialNewsItems}
        initialAuthorIds={initialAuthorIds}
      />
    </div>
  );
}
