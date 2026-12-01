import { createClient } from "@/utils/db/server";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import PublisherForm from "../../PublisherForm";

export default async function EditPublisherPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: publisher, error } = await supabase.from("publishers").select("*").eq("id", id).single();
  
  if (error || !publisher) {
    notFound();
  }

  return (
    <div>
      <Link href="/admin/publishers" className="inline-flex items-center text-sm font-medium text-gray-500 hover:text-gray-900 mb-6">
        <ChevronLeft className="w-4 h-4 mr-1" />
        Back to Publishers
      </Link>
      <h1 className="text-2xl font-bold text-gray-900 mb-8">Edit Publisher</h1>
      <PublisherForm publisher={publisher} />
    </div>
  );
}
