import { createClient } from "@/utils/db/server";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import AuthorForm from "../../AuthorForm";

export default async function EditAuthorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: author, error } = await supabase.from("authors").select("*").eq("id", id).single();
  
  if (error || !author) {
    notFound();
  }

  return (
    <div>
      <Link href="/admin/authors" className="inline-flex items-center text-sm font-medium text-gray-500 hover:text-gray-900 mb-6">
        <ChevronLeft className="w-4 h-4 mr-1" />
        Back to Authors
      </Link>
      <h1 className="text-2xl font-bold text-gray-900 mb-8">Edit Author</h1>
      <AuthorForm author={author} />
    </div>
  );
}
