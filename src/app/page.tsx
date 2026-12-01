import { formatBookAuthors, authorSelectQuery } from "@/utils/author";
import { Suspense, type ReactNode } from "react";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { createClient } from "@/utils/db/server";
import BookSlider from "@/components/BookSlider";
import PromotionSection from "@/components/PromotionSection";
import { shouldUnoptimizeImage } from "@/utils/image";

export const dynamic = "force-dynamic";

async function executeBooksQuery(
  supabase: any,
  selectWithMultiAuthors: string,
  apply: (query: any) => any,
  context: string
) {
  const fallbackSelect = selectWithMultiAuthors.replace(
    `, ${authorSelectQuery}`,
    ", author:authors!books_author_id_fkey(name)"
  );

  let result = await apply(supabase.from("books").select(selectWithMultiAuthors));
  if (result.error) {
    result = await apply(supabase.from("books").select(fallbackSelect));
  }
  if (result.error) {
    console.error(`Error fetching ${context}:`, result.error);
  }
  return result;
}

// Helper component to render each dynamic section
async function DynamicSection({ section }: { section: any }) {
  const supabase = await createClient();

  if (section.type === "manual_promotion") {
    return <PromotionSection />;
  }

  if (section.type === "manual_genres") {
    const { data: genres, error } = await supabase
      .from("genres")
      .select("*")
      .eq("is_active", true)
      .order("name", { ascending: true });
    if (error) console.error("Error fetching home genres:", error);
    const items = genres || [];
    if (items.length === 0) return null;
    const sliderItems = items.map((genre: any) => ({
      id: genre.id,
      title: genre.name,
      author: "Genre",
      cover_image_url: genre.image_url,
      href: `/genres?q=${encodeURIComponent(genre.name)}`,
    }));
    return (
      <BookSlider
        title={section.title}
        subtitle="Explore genres highlighted for the home page"
        books={sliderItems}
        cardWidthClass="w-[180px] sm:w-[200px] md:w-[220px]"
        mediaAspectClass="aspect-[4/3]"
      />
    );
  }

  if (section.type === "manual_authors") {
    const { data: authors, error } = await supabase
      .from("authors")
      .select("id, name, photo_url")
      .eq("show_on_home", true)
      .order("name", { ascending: true });
    if (error) console.error("Error fetching home authors:", error);
    const items = authors || [];
    if (items.length === 0) return null;
    const sliderItems = items.map((a: any) => ({
      id: a.id,
      title: a.name,
      author: "Author",
      cover_image_url: a.photo_url,
      href: `/author/${a.id}`,
    }));
    return (
      <BookSlider
        title={section.title}
        subtitle="Authors featured on the home page"
        books={sliderItems}
        cardWidthClass="w-[150px] sm:w-[170px] md:w-[190px]"
        mediaAspectClass="aspect-square"
      />
    );
  }

  if (section.type === "manual_publishers") {
    const { data: publishers, error } = await supabase
      .from("publishers")
      .select("id, name, photo_url")
      .eq("show_on_home", true)
      .order("name", { ascending: true });
    if (error) console.error("Error fetching home publishers:", error);
    const items = publishers || [];
    if (items.length === 0) return null;
    const sliderItems = items.map((p: any) => ({
      id: p.id,
      title: p.name,
      author: "Publisher",
      cover_image_url: p.photo_url,
      href: `/publisher/${p.id}`,
    }));
    return (
      <BookSlider
        title={section.title}
        subtitle="Publishers featured on the home page"
        books={sliderItems}
        cardWidthClass="w-[170px] sm:w-[190px] md:w-[210px]"
        mediaAspectClass="aspect-[4/3]"
      />
    );
  }

  let books: any[] = [];

  if (section.type === 'manual_featured') {
    const { data } = await executeBooksQuery(
      supabase,
      `*, ${authorSelectQuery}`,
      (query) => query.eq("is_featured", true).order("created_at", { ascending: false }),
      "featured"
    );
    books = data || [];
  } else if (section.type === 'manual_latest') {
    const { data } = await executeBooksQuery(
      supabase,
      `*, ${authorSelectQuery}`,
      (query) => query.eq("is_latest_arrival", true).order("created_at", { ascending: false }),
      "latest"
    );
    books = data || [];
  } else if (section.type === 'manual_custom') {
    const { data: mappings, error: mapErr } = await supabase
      .from('book_sections')
      .select('book_id')
      .eq('section_id', section.id)
      .order('added_at', { ascending: false, nullsFirst: false });
    if (mapErr) console.error("Error fetching mappings:", mapErr);
    if (mappings && mappings.length > 0) {
      const bookIds = mappings.map((m: any) => m.book_id);
      const { data } = await executeBooksQuery(
        supabase,
        `*, ${authorSelectQuery}`,
        (query) => query.in("id", bookIds),
        "custom books"
      );
      const fetched = data || [];
      const order = new Map(bookIds.map((id: string, i: number) => [id, i]));
      books = [...fetched].sort(
        (a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0)
      );
    }
  } else if (section.type === 'dynamic_top_rated') {
    const { data } = await executeBooksQuery(
      supabase,
      `*, ${authorSelectQuery}, reviews(rating)`,
      (query) => query,
      "top rated"
    );
    if (data) {
      books = data.map((b: any) => {
        const avg = b.reviews && b.reviews.length > 0 
          ? b.reviews.reduce((acc: number, r: any) => acc + r.rating, 0) / b.reviews.length 
          : 0;
        return { ...b, avgRating: avg };
      }).sort((a: any, b: any) => b.avgRating - a.avgRating).slice(0, 25);
    }
  } else if (section.type === 'dynamic_top_reviewed') {
    const { data } = await executeBooksQuery(
      supabase,
      `*, ${authorSelectQuery}, reviews(id)`,
      (query) => query,
      "top reviewed"
    );
    if (data) {
      books = data.sort((a: any, b: any) => (b.reviews?.length || 0) - (a.reviews?.length || 0)).slice(0, 25);
    }
  } else if (section.type === 'dynamic_user_recommended') {
    const { data } = await executeBooksQuery(
      supabase,
      `*, ${authorSelectQuery}, book_recommendations(user_id)`,
      (query) => query,
      "user recommended"
    );
    if (data) {
      books = data.sort((a: any, b: any) => (b.book_recommendations?.length || 0) - (a.book_recommendations?.length || 0)).slice(0, 25);
    }
  }

  if (books.length === 0) return null;

  const formattedBooks = books.map((b: any) => ({
    id: b.id,
    title: b.title,
    author: formatBookAuthors(b),
    cover_image_url: b.cover_image_url
  }));

  let subtitle = "";
  if (section.type === 'dynamic_top_rated') subtitle = "Highly rated by our community";
  if (section.type === 'dynamic_top_reviewed') subtitle = "The most discussed books";
  if (section.type === 'manual_featured') subtitle = "Hand-picked for you";
  if (section.type === 'manual_latest') subtitle = "Fresh off the press";
  if (section.type === 'dynamic_user_recommended') subtitle = "Books with the most recommendations";

  return (
    <BookSlider 
      title={section.title} 
      subtitle={subtitle}
      books={formattedBooks}
    />
  );
}

function SectionSkeleton({ title }: { title?: string }) {
  return (
    <div className="mb-10 w-full animate-pulse">
       {title && <div className="h-8 w-1/3 bg-gray-200 rounded mb-2"></div>}
       <div className="h-4 w-1/4 bg-gray-200 rounded mb-6"></div>
       <div className="flex gap-5 overflow-hidden">
          <div className="h-48 w-[160px] bg-gray-200 rounded-lg flex-shrink-0"></div>
          <div className="h-48 w-[160px] bg-gray-200 rounded-lg flex-shrink-0"></div>
          <div className="h-48 w-[160px] bg-gray-200 rounded-lg flex-shrink-0 hidden sm:block"></div>
          <div className="h-48 w-[160px] bg-gray-200 rounded-lg flex-shrink-0 hidden md:block"></div>
       </div>
    </div>
  );
}

async function HomeSections() {
  const supabase = await createClient();
  const { data: activeSections } = await supabase
    .from('home_sections')
    .select('*')
    .eq('is_active', true)
    .order('order_index', { ascending: true });

  if (!activeSections || activeSections.length === 0) {
    return (
      <div className="text-center py-10 text-muted border-2 border-dashed rounded-xl bg-gray-50">
        No active sections found. Please configure them in the Admin Dashboard.
      </div>
    );
  }

  return (
    <>
      {activeSections.map((section: any) => (
        <Suspense key={section.id} fallback={<SectionSkeleton title={section.title} />}>
          <DynamicSection section={section} />
        </Suspense>
      ))}
    </>
  );
}

async function HeroImage() {
  const supabase = await createClient();
  const { data: heroImage } = await supabase
    .from("site_media_settings")
    .select("image_url")
    .eq("setting_key", "home_hero_image")
    .maybeSingle();
  const { data: heroLink } = await supabase
    .from("site_media_settings")
    .select("image_url")
    .eq("setting_key", "home_hero_link")
    .maybeSingle();

  const href = heroLink?.image_url?.trim();
  const isExternal = !!href && /^https?:\/\//i.test(href);
  const Wrapper = ({ children }: { children: ReactNode }) =>
    href ? (
      <a
        href={href}
        target={isExternal ? "_blank" : undefined}
        rel={isExternal ? "noreferrer" : undefined}
        className="block w-full h-full"
      >
        {children}
      </a>
    ) : (
      <>{children}</>
    );

  if (heroImage?.image_url) {
    return (
      <Wrapper>
        <Image
          src={heroImage.image_url}
          alt="Home hero visual"
          fill
          className="object-contain object-center"
          priority
          sizes="(max-width: 768px) 100vw, 576px"
          unoptimized={shouldUnoptimizeImage(heroImage.image_url)}
        />
      </Wrapper>
    );
  }
  
  return (
    <Wrapper>
      <div className="w-full h-full bg-gray-300 flex items-center justify-center text-center px-4">
        <span className="text-xs md:text-sm text-gray-600 font-medium">Hero image placeholder</span>
      </div>
    </Wrapper>
  );
}

function HeroImageSkeleton() {
  return (
    <div className="w-full h-full bg-gray-200 animate-pulse flex items-center justify-center">
    </div>
  );
}

export default function Home() {
  return (
    <main className="flex-grow flex flex-col">
      <section className="bg-hero w-full overflow-hidden">
        <div className="px-4 md:px-8 py-10 md:py-16 lg:py-20 flex flex-col md:flex-row items-center justify-between max-w-6xl mx-auto w-full gap-10 md:gap-8 lg:gap-16">
          <div className="flex-1 max-w-lg flex flex-col items-center md:items-start text-center md:text-left">
            <h1 className="font-lora font-bold text-[36px] sm:text-4xl md:text-5xl lg:text-[56px] leading-[1.1] md:leading-tight text-foreground mb-6 md:mb-8 tracking-tight">
              A Book Community<br />For<br />Telugu Readers
            </h1>
            <Link href="/explore" className="bg-white text-foreground px-6 md:px-8 py-3 md:py-3.5 rounded-full font-bold text-sm md:text-base flex items-center gap-3 hover:bg-white/90 shadow-sm transition-transform hover:-translate-y-0.5">
              Explore Books
              <div className="bg-[#8A3B43] text-white rounded-full p-1 md:p-1.5 shadow-sm">
                <ArrowRight className="w-4 h-4" />
              </div>
            </Link>
          </div>
          <div className="flex-1 flex justify-center md:justify-end mt-4 md:mt-0 relative w-full max-w-xl mx-auto md:mx-0">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[280px] h-[280px] bg-[#8A3B43]/5 rounded-full blur-3xl -z-10"></div>
            
            <div className="bg-[#8A3B43] rounded-[2rem] p-3 md:p-4 w-full relative shadow-2xl transform rotate-1 hover:rotate-0 transition-transform duration-500">
              <div className="bg-hero relative w-full min-h-0 aspect-[11/7] rounded-[1.25rem] ring-4 ring-inset ring-white/10">
                <div className="absolute inset-0 overflow-hidden rounded-[1.25rem]">
                  <Suspense fallback={<HeroImageSkeleton />}>
                    <HeroImage />
                  </Suspense>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 md:px-8 py-10 md:py-16 space-y-12 md:space-y-16 w-full overflow-hidden">
        <Suspense fallback={
          <>
            <SectionSkeleton title="Loading..." />
            <SectionSkeleton title="Loading..." />
          </>
        }>
          <HomeSections />
        </Suspense>
      </div>
    </main>
  );
}
