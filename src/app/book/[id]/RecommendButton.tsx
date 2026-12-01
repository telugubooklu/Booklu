"use client";

import { useState } from "react";
import { createClient } from "@/utils/db/client";
import { useRouter } from "next/navigation";

export default function RecommendButton({ 
  bookId, 
  initialHasRecommended, 
  initialCount 
}: { 
  bookId: string, 
  initialHasRecommended: boolean, 
  initialCount: number 
}) {
  const [hasRecommended, setHasRecommended] = useState(initialHasRecommended);
  const [count, setCount] = useState(initialCount);
  const [loading, setLoading] = useState(false);
  const supabase = createClient();
  const router = useRouter();

  const handleRecommend = async () => {
    setLoading(true);

    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      router.push(`/login?redirectTo=/book/${bookId}`);
      return;
    }

    try {
      if (hasRecommended) {
        // Remove recommendation
        const { error } = await supabase
          .from("book_recommendations")
          .delete()
          .eq("book_id", bookId)
          .eq("user_id", user.id);
        
        if (!error) {
          setHasRecommended(false);
          setCount(prev => Math.max(0, prev - 1));
        }
      } else {
        // Add recommendation
        const { error } = await supabase
          .from("book_recommendations")
          .insert({
            book_id: bookId,
            user_id: user.id
          });
        
        if (!error) {
          setHasRecommended(true);
          setCount(prev => prev + 1);
        }
      }
      
      router.refresh();
    } catch (error) {
      console.error("Error toggling recommendation:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button 
      onClick={handleRecommend}
      disabled={loading}
      className={`w-full ${hasRecommended ? 'bg-green-700 hover:bg-green-800' : 'bg-[#8A3B43] hover:bg-[#8A3B43]/90'} text-white font-semibold py-3.5 transition-colors text-sm flex items-center justify-between px-5 border-b border-white/10 group rounded-t-xl disabled:opacity-70`}
    >
      <span className="tracking-wide flex items-center gap-2">
        {hasRecommended ? 'Recommended!' : 'Recommend this book'}
        <span className="text-xs bg-black/20 px-2 py-0.5 rounded-full">{count}</span>
      </span>
      <span className={`text-white text-xl pl-4 flex items-center justify-center border-l border-white/20 leading-none ${hasRecommended ? 'font-bold' : 'font-light'} group-hover:scale-110 transition-transform`}>
        {hasRecommended ? '♥' : '♡'}
      </span>
    </button>
  );
}
