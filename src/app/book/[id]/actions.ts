"use server"

import { createClient } from "@/utils/db/server";
import { revalidatePath } from "next/cache";

export async function updateBookshelfStatus(bookId: string, status: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You must be logged in to add a book to your bookshelf." };
  }

  const { data: existingReview } = await supabase
    .from("reviews")
    .select("id")
    .eq("user_id", user.id)
    .eq("book_id", bookId)
    .maybeSingle();

  if (existingReview) {
    return { error: "You cannot change bookshelf status after submitting a review for this book." };
  }

  const { error } = await supabase
    .from('bookshelves')
    .upsert({ user_id: user.id, book_id: bookId, status }, { onConflict: 'user_id, book_id' });

  if (error) {
    return { error: "Failed to update bookshelf. Please try again." };
  }

  revalidatePath(`/book/${bookId}`);
  revalidatePath('/profile');
  return { success: true };
}