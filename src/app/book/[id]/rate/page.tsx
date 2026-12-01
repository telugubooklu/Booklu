import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { createClient } from "@/utils/db/server";
import RateForm from "./RateForm";

export default async function RateBookPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();

  const { data: book } = await supabase.from('books').select('title').eq('id', id).single();
  
  let currentStatus = 'planning';
  let initialRating = 0;
  let initialReview = "";
  
  if (user) {
    const [{ data: bookshelf }, { data: review }] = await Promise.all([
      supabase.from('bookshelves').select('status').eq('user_id', user.id).eq('book_id', id).single(),
      supabase.from('reviews').select('rating, body').eq('user_id', user.id).eq('book_id', id).single()
    ]);
    
    if (bookshelf) {
      currentStatus = bookshelf.status;
    }
    if (review) {
      initialRating = review.rating;
      initialReview = review.body || "";
    }
  }

  return (
    <main className="flex-grow flex flex-col bg-[#F8F5F2]">
      <div className="max-w-2xl mx-auto px-4 md:px-8 py-8 md:py-12 w-full">
        <Link href={`/book/${id}`} className="inline-flex items-center text-sm font-medium text-muted hover:text-foreground transition-colors mb-8">
          <ChevronLeft className="w-4 h-4 mr-1" />
          Back to Book
        </Link>

        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
          <h1 className="font-lora font-bold text-2xl text-foreground mb-2">Rate & Review</h1>
          <p className="text-sm text-muted mb-6">Share your thoughts on <span className="font-bold">{book?.title || 'this book'}</span></p>

          <RateForm bookId={id} initialStatus={currentStatus} initialRating={initialRating} initialReview={initialReview} />
        </div>
      </div>
    </main>
  );
}