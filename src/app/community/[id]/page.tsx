import { createClient } from "@/utils/db/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, BookOpen, Globe } from "lucide-react";
import { getBookUrl } from "@/utils/bookUrl";
import { CommunityProfile, formatCommunityLabels } from "@/utils/community";
import { FaFacebook, FaInstagram, FaTwitter, FaYoutube } from "react-icons/fa";

export const dynamic = "force-dynamic";

export default async function CommunityProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: profileData, error } = await supabase
    .from("community_profiles")
    .select("*")
    .eq("id", id)
    .eq("status", "approved")
    .single();

  if (error || !profileData) {
    notFound();
  }

  const profile = profileData as CommunityProfile;

  const { data: profileBooksData, error: pbError } = await supabase
    .from("community_profile_books")
    .select("book_id")
    .eq("profile_id", id);

  const bookIds =
    !pbError && profileBooksData ? profileBooksData.map((pb) => pb.book_id) : [];

  let books: {
    id: string;
    title: string;
    cover_image_url: string | null;
    release_year: number | null;
    language: string | null;
  }[] = [];

  if (bookIds.length > 0) {
    const { data: booksData } = await supabase
      .from("books")
      .select("id, title, cover_image_url, release_year, language")
      .in("id", bookIds)
      .order("created_at", { ascending: false });

    books = booksData || [];
  }

  const bookCount = books.length;
  const labelsText = formatCommunityLabels(profile.role_labels);

  return (
    <main className="flex-grow flex flex-col bg-[#F8F5F2]">
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-8 md:py-12 w-full">
        <Link
          href="/community"
          className="inline-flex items-center text-sm font-medium text-muted hover:text-foreground transition-colors mb-8"
        >
          <ChevronLeft className="w-4 h-4 mr-1" />
          Back to Community
        </Link>

        <header className="flex flex-col md:flex-row gap-8 md:gap-10 items-start mb-10 md:mb-14">
          <div className="w-36 h-36 sm:w-44 sm:h-44 md:w-52 md:h-52 shrink-0 mx-auto md:mx-0 rounded-2xl overflow-hidden shadow-lg border border-[#8A3B43]/15 bg-white">
            {profile.photo_url ? (
              <img
                src={profile.photo_url}
                alt={`Portrait of ${profile.name}`}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-[#EAE5DF] text-[#8A3B43]">
                <span className="font-lora text-5xl sm:text-6xl font-bold">
                  {profile.name?.charAt(0) || "?"}
                </span>
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0 text-center md:text-left w-full">
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#8A3B43] mb-2">
              {labelsText}
            </p>
            <h1 className="font-lora font-bold text-[28px] sm:text-3xl md:text-[40px] text-foreground leading-tight tracking-tight mb-3">
              {profile.name}
            </h1>
            <p className="text-sm text-muted font-medium flex flex-wrap items-center justify-center md:justify-start gap-2">
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-[#8A3B43]" />
                {bookCount} {bookCount === 1 ? "book" : "books"} worked on
              </span>
            </p>
            {(profile.instagram_url ||
              profile.youtube_url ||
              profile.twitter_url ||
              profile.facebook_url ||
              profile.website_url) && (
              <div className="flex gap-4 mt-4 justify-center md:justify-start">
                {profile.instagram_url && (
                  <a
                    href={profile.instagram_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-gray-500 hover:text-pink-600 transition-colors flex items-center justify-center w-5 h-5"
                    title="Instagram"
                  >
                    <FaInstagram size={20} />
                  </a>
                )}
                {profile.youtube_url && (
                  <a
                    href={profile.youtube_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-gray-500 hover:text-red-600 transition-colors flex items-center justify-center w-5 h-5"
                    title="YouTube"
                  >
                    <FaYoutube size={20} />
                  </a>
                )}
                {profile.twitter_url && (
                  <a
                    href={profile.twitter_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-gray-500 hover:text-blue-400 transition-colors flex items-center justify-center w-5 h-5"
                    title="Twitter"
                  >
                    <FaTwitter size={20} />
                  </a>
                )}
                {profile.facebook_url && (
                  <a
                    href={profile.facebook_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-gray-500 hover:text-blue-600 transition-colors flex items-center justify-center w-5 h-5"
                    title="Facebook"
                  >
                    <FaFacebook size={20} />
                  </a>
                )}
                {profile.website_url && (
                  <a
                    href={profile.website_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-gray-500 hover:text-foreground transition-colors flex items-center justify-center w-5 h-5"
                    title="Website"
                  >
                    <Globe size={20} />
                  </a>
                )}
              </div>
            )}
          </div>
        </header>

        <section className="mb-10 md:mb-12">
          <div className="bg-white border border-gray-200 rounded-xl p-5 md:p-7 shadow-sm">
            <h2 className="font-bold text-foreground mb-4 text-[15px] border-b border-gray-100 pb-2">
              About
            </h2>
            {profile.bio ? (
              <p className="text-[13px] md:text-[14px] text-foreground/85 leading-relaxed whitespace-pre-wrap font-medium">
                {profile.bio}
              </p>
            ) : (
              <p className="text-sm text-muted italic">
                No biography has been added yet.
              </p>
            )}
          </div>
        </section>

        {(profile.pricing ||
          profile.completion_time ||
          profile.revision_policy ||
          profile.final_deliverables ||
          profile.customer_requirements) && (
          <section className="mb-10 md:mb-12">
            <div className="bg-white border border-gray-200 rounded-xl p-5 md:p-7 shadow-sm space-y-5">
              <h2 className="font-bold text-foreground text-[15px] border-b border-gray-100 pb-2">
                Service Details
              </h2>
              <dl className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {profile.pricing && (
                  <div>
                    <dt className="text-xs font-bold uppercase tracking-wider text-[#8A3B43] mb-1">
                      Pricing
                    </dt>
                    <dd className="text-[13px] md:text-[14px] text-foreground/85 leading-relaxed whitespace-pre-wrap font-medium">
                      {profile.pricing}
                    </dd>
                  </div>
                )}
                {profile.completion_time && (
                  <div>
                    <dt className="text-xs font-bold uppercase tracking-wider text-[#8A3B43] mb-1">
                      Project Completion Time
                    </dt>
                    <dd className="text-[13px] md:text-[14px] text-foreground/85 leading-relaxed whitespace-pre-wrap font-medium">
                      {profile.completion_time}
                    </dd>
                  </div>
                )}
                {profile.revision_policy && (
                  <div>
                    <dt className="text-xs font-bold uppercase tracking-wider text-[#8A3B43] mb-1">
                      Revision Policy
                    </dt>
                    <dd className="text-[13px] md:text-[14px] text-foreground/85 leading-relaxed whitespace-pre-wrap font-medium">
                      {profile.revision_policy}
                    </dd>
                  </div>
                )}
                {profile.final_deliverables && (
                  <div>
                    <dt className="text-xs font-bold uppercase tracking-wider text-[#8A3B43] mb-1">
                      Final Deliverables
                    </dt>
                    <dd className="text-[13px] md:text-[14px] text-foreground/85 leading-relaxed whitespace-pre-wrap font-medium">
                      {profile.final_deliverables}
                    </dd>
                  </div>
                )}
                {profile.customer_requirements && (
                  <div className="md:col-span-2">
                    <dt className="text-xs font-bold uppercase tracking-wider text-[#8A3B43] mb-1">
                      Customer Requirements
                    </dt>
                    <dd className="text-[13px] md:text-[14px] text-foreground/85 leading-relaxed whitespace-pre-wrap font-medium">
                      {profile.customer_requirements}
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          </section>
        )}

        <section>
          <div className="mb-5 md:mb-6">
            <h2 className="font-lora text-xl sm:text-[22px] md:text-2xl text-foreground font-bold tracking-tight mb-1">
              Worked on
            </h2>
            <p className="text-xs md:text-sm text-muted font-medium">
              Titles in the Booklu catalog
            </p>
          </div>

          {books.length === 0 ? (
            <div className="py-12 text-center text-muted border border-dashed border-gray-200 rounded-xl bg-white/80">
              No books are linked to this profile yet.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 md:gap-6">
              {books.map((book) => (
                <Link
                  key={book.id}
                  href={getBookUrl(book.id, book.title)}
                  className="group bg-white rounded-xl border border-gray-100 overflow-hidden shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all"
                >
                  <div className="aspect-[2/3] bg-gray-100 relative overflow-hidden">
                    {book.cover_image_url ? (
                      <img
                        src={book.cover_image_url}
                        alt={book.title}
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted text-xs font-medium p-2 text-center">
                        No cover
                      </div>
                    )}
                  </div>
                  <div className="p-3 border-t border-gray-50">
                    <h3 className="font-bold text-xs md:text-sm text-foreground leading-snug line-clamp-2 group-hover:text-[#8A3B43] transition-colors">
                      {book.title}
                    </h3>
                    {(book.release_year || book.language) && (
                      <p className="text-[10px] text-muted mt-1 font-medium">
                        {[book.release_year, book.language].filter(Boolean).join(" · ")}
                      </p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
