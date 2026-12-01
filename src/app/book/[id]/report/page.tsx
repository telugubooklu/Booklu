import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { createClient } from "@/utils/db/server";
import ReportIssueForm from "./ReportIssueForm";

export default async function ReportBookPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: book } = await supabase.from('books').select('title').eq('id', id).single();

  return (
    <main className="flex-grow flex flex-col bg-[#F8F5F2]">
      <div className="max-w-2xl mx-auto px-4 md:px-8 py-8 md:py-12 w-full">
        <Link href={`/book/${id}`} className="inline-flex items-center text-sm font-medium text-muted hover:text-foreground transition-colors mb-8">
          <ChevronLeft className="w-4 h-4 mr-1" />
          Back to Book
        </Link>

        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
          <h1 className="font-lora font-bold text-2xl text-foreground mb-2">Update missing / incorrect information</h1>
          <p className="text-sm text-muted mb-6">Help us improve the information for <span className="font-bold">{book?.title || 'this book'}</span>.</p>

          <ReportIssueForm bookId={id} />
        </div>
      </div>
    </main>
  );
}