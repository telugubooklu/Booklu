"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/utils/db/client";

export default function DeleteBookButton({ bookId }: { bookId: string }) {
  const router = useRouter();
  const supabase = createClient();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    const confirmed = window.confirm("Are you sure you want to delete this book?");
    if (!confirmed) return;

    setIsDeleting(true);
    const { error } = await supabase.from("books").delete().eq("id", bookId);
    setIsDeleting(false);

    if (error) {
      window.alert(error.message || "Failed to delete book.");
      return;
    }

    router.refresh();
  };

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={isDeleting}
      className="inline-flex items-center justify-center w-8 h-8 rounded-md text-gray-500 hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
      title="Delete book"
      aria-label="Delete book"
    >
      <Trash2 className="w-4 h-4" />
    </button>
  );
}
