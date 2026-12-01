import { createClient } from "@/utils/db/server";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import PromotionForm from "../../PromotionForm";

export default async function EditPromotionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: promotion, error } = await supabase.from("promotion_books").select("*").eq("id", id).single();

  if (error || !promotion) {
    notFound();
  }

  return (
    <div>
      <Link href="/admin/promotions" className="inline-flex items-center text-sm font-medium text-gray-500 hover:text-gray-900 mb-6">
        <ChevronLeft className="w-4 h-4 mr-1" />
        Back to Promotions
      </Link>
      <h1 className="text-2xl font-bold text-gray-900 mb-8">Edit Promotion</h1>
      <PromotionForm promotion={promotion} />
    </div>
  );
}
