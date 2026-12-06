import { createClient } from "@/utils/db/server";
import Link from "next/link";
import { Search, UserPlus } from "lucide-react";
import { FaInstagram } from "react-icons/fa";
import BookSlider from "@/components/BookSlider";
import {
  COMMUNITY_LABELS,
  CommunityProfile,
  formatCommunityLabels,
  sortAndShuffleCommunityProfiles,
} from "@/utils/community";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Community | Booklu",
  description:
    "Discover editors, proofreaders, illustrators, cover designers, translators, reviewers, and more in the Booklu community.",
};

export default async function CommunityPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;
  const rawQ = params.q?.trim() || "";
  let approvedProfiles: CommunityProfile[] = [];

  if (process.env.NODE_ENV === "development" && process.env.BOOKLU_COMMUNITY_DEMO_MODE === "true") {
    const { DEVELOPMENT_COMMUNITY_DEMOS } = await import("@/lib/developmentCommunityDemo");
    const demos = DEVELOPMENT_COMMUNITY_DEMOS.map((demo) => demo.profile);
    const search = rawQ.toLocaleLowerCase();
    approvedProfiles = search
      ? demos.filter((profile) => profile.name.toLocaleLowerCase().includes(search))
      : demos;
  } else {
    const supabase = await createClient();
    let query = supabase
      .from("community_public_profiles")
      .select("*");

    if (rawQ) {
      const safeQ = rawQ.replace(/[%_,()]/g, "").trim();
      if (safeQ) {
        query = query.ilike("name", `%${safeQ}%`);
      }
    }

    const { data: profiles, error } = await query;

    if (error) {
      console.error("Error fetching community profiles:", error);
    }

    approvedProfiles = (profiles as CommunityProfile[]) || [];
  }

  const sections = COMMUNITY_LABELS.map((label) => {
    const matching = approvedProfiles.filter(
      (p) => Array.isArray(p.role_labels) && p.role_labels.includes(label)
    );
    if (matching.length === 0) return null;
    const ordered = sortAndShuffleCommunityProfiles(matching);
    return { label, profiles: ordered };
  }).filter((s): s is { label: (typeof COMMUNITY_LABELS)[number]; profiles: CommunityProfile[] } => s !== null);

  return (
    <main className="flex-grow flex flex-col">
      {/* Header Section matching /authors */}
      <section className="bg-hero w-full py-8 md:py-12 border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 md:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
              <h1 className="font-lora font-bold text-2xl md:text-3xl text-foreground mb-2">
                Booklu Community
              </h1>
              <p className="text-sm text-muted max-w-2xl">
                Connect with editors, proofreaders, illustrators, cover designers, translators, reviewers, and book professionals.
              </p>
            </div>
            <Link
              href="/community/apply"
              className="inline-flex items-center justify-center gap-2 bg-brand text-white px-5 py-2.5 rounded-md text-sm font-medium hover:bg-brand/90 transition-colors shadow-sm shrink-0 self-start md:self-auto"
            >
              <UserPlus className="w-4 h-4" />
              Submit Your Profile
            </Link>
          </div>

          <form method="GET" action="/community" className="flex flex-col md:flex-row items-end gap-4 w-full">
            <div className="flex flex-col w-full flex-grow">
              <label htmlFor="search-community" className="text-xs text-muted mb-1 ml-1 font-medium">
                Search by Name
              </label>
              <input
                id="search-community"
                name="q"
                defaultValue={rawQ}
                type="text"
                placeholder="Enter name..."
                className="w-full bg-white border-none rounded-md py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-brand shadow-sm"
              />
            </div>
            <button
              type="submit"
              className="bg-brand text-white px-8 py-2.5 rounded-md font-medium hover:bg-brand/90 transition-colors shadow-sm w-full md:w-auto flex items-center justify-center gap-2"
            >
              <Search className="w-4 h-4" />
              Search
            </button>
          </form>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 md:px-8 py-12 space-y-12 md:space-y-14 w-full">
        {sections.length > 0 ? (
          sections.map((section) => {
            const sliderItems = section.profiles.map((p) => ({
              id: p.id,
              title: p.name,
              author: formatCommunityLabels(p.role_labels),
              cover_image_url: p.photo_url || undefined,
              href: `/community/${p.id}`,
            }));

            return (
              <BookSlider
                key={section.label}
                title={section.label}
                subtitle={`${section.profiles.length} ${section.profiles.length === 1 ? "member" : "members"}`}
                books={sliderItems}
                cardWidthClass="w-[150px] sm:w-[170px] md:w-[190px]"
                mediaAspectClass="aspect-square"
              />
            );
          })
        ) : (
          <div className="py-16 text-center text-muted border border-dashed border-gray-300 rounded-xl bg-white/60 px-4">
            <p className="text-base font-medium text-foreground mb-2">
              {rawQ ? "No community profiles match your search." : "No community profiles have been published yet."}
            </p>
            <p className="text-sm text-muted mb-6">
              {rawQ
                ? "Try clearing your search or submit a new profile."
                : "Are you an editor, illustrator, designer, translator, or reviewer? Join the Booklu community."}
            </p>
            <Link
              href="/community/apply"
              className="inline-flex items-center gap-2 bg-brand text-white px-5 py-2.5 rounded-md text-sm font-medium hover:bg-brand/90 transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              Submit Your Profile
            </Link>
          </div>
        )}
      </div>

      <section aria-labelledby="community-consultation-heading" className="max-w-6xl mx-auto w-full px-4 pb-12 md:px-8 md:pb-16">
        <div className="relative isolate overflow-hidden rounded-3xl bg-[#641D35] px-6 py-8 text-white shadow-[0_18px_45px_rgba(74,20,33,.18)] sm:px-8 sm:py-9 md:px-10 md:py-10">
          <div aria-hidden="true" className="absolute -right-14 -top-24 -z-10 h-64 w-64 rounded-full border-[36px] border-white/[0.06] sm:right-8 sm:top-[-8rem]" />
          <div className="grid gap-7 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-10">
            <div className="max-w-3xl">
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#F0CFB6]">Personal guidance</p>
              <h2 id="community-consultation-heading" className="font-lora text-2xl font-bold leading-tight sm:text-3xl">
                Not sure whom to reach out to?
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-white/85 sm:text-base">
                Tell us what you&apos;re looking for. We&apos;ll help you find the right professional for your book-related needs.
              </p>
              <p className="mt-4 max-w-2xl text-xs leading-relaxed text-[#F6E7DE]/85 sm:text-sm">
                We&apos;ll understand your requirements and connect you with a suitable affiliated Booklu professional.
              </p>
            </div>
            <a
              href="https://www.instagram.com/telugubooklu/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 items-center justify-center gap-2.5 self-start rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#641D35] shadow-md transition-colors hover:bg-[#F8EEE9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#641D35] md:self-center"
            >
              <FaInstagram className="h-5 w-5" aria-hidden="true" />
              Contact Booklu on Instagram
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
