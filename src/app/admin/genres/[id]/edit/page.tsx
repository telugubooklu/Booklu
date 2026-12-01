import { createClient } from "@/utils/db/server";
import { notFound } from "next/navigation";
import GenreForm from "./GenreForm";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

export default async function EditGenre({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params;
  const id = resolvedParams.id;
  const supabase = await createClient();

  const { data: genre, error } = await supabase
    .from("genres")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !genre) {
    notFound();
  }

  return (
    <div>
      <Link href="/admin/genres" className="inline-flex items-center text-sm font-medium text-gray-500 hover:text-gray-900 mb-6">
        <ChevronLeft className="w-4 h-4 mr-1" />
        Back to Genres
      </Link>
      
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Edit Genre: {genre.name}</h1>
        <p className="text-sm text-gray-500 mt-1">Update genre image and visibility.</p>
      </div>

      <GenreForm genre={genre} />
    </div>
  );
}
