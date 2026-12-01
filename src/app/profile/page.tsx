import { ArrowRight } from "lucide-react";
import Link from "next/link";
import BookSlider from "@/components/BookSlider";
import ProfileCard from "./ProfileCard";
import { createClient } from "@/utils/db/server";
import { redirect } from "next/navigation";
import { getBookUrl } from "@/utils/bookUrl";
import { formatBookAuthors, authorSelectQuery } from "@/utils/author";

export default async function ProfilePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("users")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile) {
    // If the database trigger hasn't fired yet or failed, handle gracefully
    return <div className="p-8 text-center">Loading profile...</div>;
  }

  const { data: bookshelves } = await supabase
    .from('bookshelves')
    .select(`status, created_at, book:books(id, title, cover_image_url, ${authorSelectQuery})`)
    .eq('user_id', user.id);

  const { data: reviews } = await supabase
    .from('reviews')
    .select('id, book:books(id, title, cover_image_url), created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  const totalReviews = reviews?.length || 0;

  const currentYear = new Date().getFullYear();
  const completedCount = bookshelves?.filter(b => b.status === 'completed').length || 0;
  const completedThisYearCount = bookshelves?.filter(b => 
    b.status === 'completed' && new Date(b.created_at).getFullYear() === currentYear
  ).length || 0;

  const formatBooks = (status: string) => {
    const filtered = bookshelves?.filter(b => b.status === status) || [];
    return filtered.map((b: any) => ({
      id: b.book.id,
      title: b.book.title,
      author: formatBookAuthors(b.book),
      cover_image_url: b.book.cover_image_url
    }));
  };

  const readingBooks = formatBooks('reading');
  const completedBooks = formatBooks('completed');
  const planningBooks = formatBooks('planning');
  const dnfBooks = formatBooks('dnf');

  return (
    <main className="flex-grow flex flex-col bg-background">
      <div className="max-w-6xl mx-auto px-4 md:px-8 py-8 md:py-12 w-full">
        
        {/* Top Section: Profile Info & Stats */}
        <div className="flex flex-col md:flex-row gap-6 mb-12">
          
          {/* Left: Profile Card (Client Component for Editing) */}
          <ProfileCard profile={profile} userId={user.id} totalReviews={totalReviews} />

          {/* Right: Stats & Reviews */}
          <div className="flex flex-col gap-4 w-full md:w-1/2 lg:w-7/12">
            {/* Stats */}
            <div className="flex bg-transparent border border-gray-300 rounded-xl shadow-sm divide-x divide-gray-300">
              <div className="flex-1 py-3 flex flex-col items-center justify-center">
                <span className="text-xl font-bold text-brand">{completedCount}</span>
                <span className="text-[10px] text-foreground font-medium uppercase tracking-wider">Books</span>
              </div>
              <div className="flex-1 py-3 flex flex-col items-center justify-center">
                <span className="text-xl font-bold text-brand">{completedThisYearCount}</span>
                <span className="text-[10px] text-foreground font-medium uppercase tracking-wider">This Year</span>
              </div>
            </div>
            
            {/* All Reviews */}
            <div className="bg-transparent border border-gray-300 rounded-xl p-5 flex flex-col shadow-sm relative overflow-hidden flex-grow justify-center">
              <div className="flex justify-between items-center mb-4">
                <h2 className="font-bold text-lg text-foreground">All Reviews</h2>
                <Link href="/profile/reviews" className="text-foreground hover:text-brand transition-colors">
                  <ArrowRight className="w-5 h-5" />
                </Link>
              </div>
              <div className="flex gap-3 overflow-x-auto scrollbar-hide">
                {reviews && reviews.length > 0 ? (
                  reviews.slice(0, 5).map((review: any) => (
                    <Link href={getBookUrl(review.book.id, review.book.title)} key={review.id} className="w-[60px] h-[90px] bg-gray-200 rounded-md flex-shrink-0 border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition-shadow group relative">
                      {review.book.cover_image_url ? (
                        <img src={review.book.cover_image_url} alt={review.book.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[8px] text-muted text-center p-1 bg-gray-100 font-medium">{review.book.title}</div>
                      )}
                    </Link>
                  ))
                ) : (
                  <div className="text-sm text-muted font-medium w-full text-center py-6 bg-gray-50 rounded-lg border border-dashed border-gray-200">No reviews yet</div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Bookshelf Section */}
        <div className="mb-12">
          <h1 className="font-bold text-3xl text-foreground mb-8">Bookshelf</h1>

          <div className="space-y-12">
            <BookSlider 
              title="Currently Reading" 
              books={readingBooks}
            />
            
            <BookSlider 
              title="Completed Reading" 
              books={completedBooks}
            />
            
            <BookSlider 
              title="To Read" 
              books={planningBooks}
            />
            
            <BookSlider 
              title="Did Not Finish" 
              books={dnfBooks}
              hideText={true}
            />
          </div>
        </div>

      </div>
    </main>
  );
}