import { createClient } from "@/utils/db/server";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import SectionForm from "../../SectionForm";

export default async function EditSectionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: section, error } = await supabase.from("home_sections").select("*").eq("id", id).single();
  
  if (error || !section) {
    notFound();
  }

  return (
    <div>
      <Link href="/admin/sections" className="inline-flex items-center text-sm font-medium text-gray-500 hover:text-gray-900 mb-6">
        <ChevronLeft className="w-4 h-4 mr-1" />
        Back to Sections
      </Link>
      <h1 className="text-2xl font-bold text-gray-900 mb-8">Edit Section</h1>
      <SectionForm section={section} />
    </div>
  );
}
