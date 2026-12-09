import { createClient } from "@/utils/db/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import {
  ArrowUpRight,
  BookMarked,
  BriefcaseBusiness,
  ChevronLeft,
  Clock3,
  FileText,
  Globe,
  Languages,
  Mail,
  Palette,
  Pencil,
  Printer,
  Star,
  Video,
} from "lucide-react";
import { getBookUrl } from "@/utils/bookUrl";
import { CommunityProfile, CommunityService, formatCommunityLabels } from "@/utils/community";
import { FaFacebook, FaInstagram, FaTwitter, FaYoutube } from "react-icons/fa";

export const dynamic = "force-dynamic";

type CommunityBook = { id: string; title: string; cover_image_url: string | null; release_year: number | null; language: string | null };

function serviceIcon(role: string | null) {
  switch (role) {
    case "Editor":
    case "Proofreader": return Pencil;
    case "Book Layout":
    case "Cover Designer":
    case "Illustrator": return Palette;
    case "Translator": return Languages;
    case "Reviewer": return Video;
    case "Promoter": return Star;
    case "Printer": return Printer;
    case "Reseller": return BookMarked;
    default: return BriefcaseBusiness;
  }
}

function pricingText(service: CommunityService) {
  if (service.pricing_type === "custom_quote") return "Contact for pricing";
  if (!service.pricing) return null;
  if (service.pricing_type === "starting_from") return `From ${service.pricing}`;
  if (service.pricing_type === "hourly") return `${service.pricing} / hour`;
  return service.pricing;
}

export default async function CommunityProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const demoMode = process.env.NODE_ENV === "development" && process.env.BOOKLU_COMMUNITY_DEMO_MODE === "true";
  let profile: CommunityProfile;
  let services: CommunityService[] = [];
  let books: CommunityBook[] = [];

  if (demoMode) {
    const { DEVELOPMENT_COMMUNITY_DEMOS } = await import("@/lib/developmentCommunityDemo");
    const demo = DEVELOPMENT_COMMUNITY_DEMOS.find((entry) => entry.profile.id === id);
    if (!demo) notFound();
    profile = demo.profile;
    services = [...demo.services];
  } else {
    const supabase = await createClient();
    const { data: profileData, error } = await supabase
      .from("community_public_profiles")
      .select("*")
      .eq("id", id)
      .single();
    if (error || !profileData) notFound();
    profile = profileData as CommunityProfile;

    const [{ data: profileBooksData, error: booksError }, { data: serviceData, error: servicesError }] = await Promise.all([
      supabase.from("community_profile_books").select("book_id").eq("profile_id", id),
      supabase.from("community_profile_services").select("*").eq("profile_id", id).order("sort_order", { ascending: true }),
    ]);
    if (servicesError) console.error("Could not load community services:", servicesError);

    const bookIds = !booksError && profileBooksData ? profileBooksData.map((book: { book_id: string }) => book.book_id) : [];
    if (bookIds.length > 0) {
    const { data: booksData } = await supabase
      .from("books")
      .select("id, title, cover_image_url, release_year, language")
      .in("id", bookIds)
      .order("created_at", { ascending: false });
    books = booksData || [];
    }
    services = (serviceData || []) as CommunityService[];
  }
  const hasAbout = Boolean(profile.bio || profile.background);
  const hasLegacyDetails = Boolean(
    profile.pricing || profile.completion_time || profile.revision_policy || profile.final_deliverables || profile.customer_requirements
  );
  const hasSocials = Boolean(profile.instagram_url || profile.youtube_url || profile.twitter_url || profile.facebook_url || profile.website_url);
  const roles = formatCommunityLabels(profile.role_labels);

  return (
    <main className="min-h-full flex-grow bg-[#FAF7F4]">
      <div className="mx-auto w-full max-w-[1500px] px-4 pb-12 pt-5 sm:px-6 md:px-8 md:pt-7">
        <Link href="/community" className="mb-4 inline-flex items-center text-sm font-medium text-[#6B5B58] transition-colors hover:text-brand">
          <ChevronLeft className="mr-1 h-4 w-4" /> Back to Community
        </Link>

        <header className="relative isolate flex min-h-[235px] flex-col items-center gap-5 overflow-hidden rounded-[20px] bg-[#42121F] px-5 py-6 text-white shadow-sm sm:flex-row sm:gap-7 sm:px-8 md:min-h-[258px] md:gap-10 md:px-10">
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(52,9,22,.82)_0%,rgba(61,13,27,.67)_50%,rgba(64,16,29,.34)_100%),url('/community-library-shelf.svg')] bg-cover bg-center" aria-hidden />
          <div className="h-32 w-32 shrink-0 overflow-hidden rounded-full border-[5px] border-[#F8F2EC] bg-[#EAE5DF] shadow-lg sm:h-36 sm:w-36 md:h-[184px] md:w-[184px]">
            {profile.photo_url ? (
              <img src={profile.photo_url} alt={`Portrait of ${profile.name}`} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-[#8A3B43]"><span className="font-lora text-5xl font-bold">{profile.name?.charAt(0) || "?"}</span></div>
            )}
          </div>

          <div className="min-w-0 flex-1 text-center sm:text-left">
            <div className="mb-2 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <h1 className="font-lora text-3xl font-bold leading-tight tracking-tight sm:text-4xl md:text-[42px]">{profile.name}</h1>
              {profile.is_booklu_affiliated && <span className="inline-flex items-center rounded-full bg-[#641D35] px-3 py-1 text-xs font-semibold text-white shadow-sm">Affiliated to Booklu</span>}
            </div>
            <p className="text-sm font-medium leading-relaxed text-[#F5EAE6] sm:text-base">{roles}</p>
            {hasSocials && (
              <nav aria-label="Social links" className="mt-4 flex justify-center gap-4 sm:justify-start">
                {profile.youtube_url && <a href={profile.youtube_url} target="_blank" rel="noreferrer" aria-label="YouTube" className="text-white/80 transition-colors hover:text-white"><FaYoutube size={21} /></a>}
                {profile.instagram_url && <a href={profile.instagram_url} target="_blank" rel="noreferrer" aria-label="Instagram" className="text-white/80 transition-colors hover:text-white"><FaInstagram size={21} /></a>}
                {profile.website_url && <a href={profile.website_url} target="_blank" rel="noreferrer" aria-label="Website" className="text-white/80 transition-colors hover:text-white"><Globe className="h-5 w-5" /></a>}
                {profile.twitter_url && <a href={profile.twitter_url} target="_blank" rel="noreferrer" aria-label="Twitter" className="text-white/80 transition-colors hover:text-white"><FaTwitter size={20} /></a>}
                {profile.facebook_url && <a href={profile.facebook_url} target="_blank" rel="noreferrer" aria-label="Facebook" className="text-white/80 transition-colors hover:text-white"><FaFacebook size={20} /></a>}
              </nav>
            )}
          </div>

          {profile.submitter_email && (
            <a href={`mailto:${profile.submitter_email}`} className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-white/80 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10">
              <Mail className="h-4 w-4" /> Contact
            </a>
          )}
        </header>

        <div className="mt-6 rounded-[20px] border border-[#E9DFDA] bg-white/85 p-5 shadow-[0_2px_10px_rgba(54,27,25,.03)] sm:p-7 md:p-8">
          {hasAbout && (
            <section className="pb-6 md:pb-7">
              <h2 className="mb-3 border-l-[5px] border-brand pl-4 font-lora text-[26px] font-bold leading-tight text-[#7E1C31] sm:text-[30px]">About</h2>
              {profile.bio && <p className="pl-5 text-base leading-relaxed text-[#35252A] sm:text-lg">{profile.bio}</p>}
              {profile.background && <p className={`${profile.bio ? "mt-3" : ""} pl-5 whitespace-pre-line text-base leading-relaxed text-[#35252A] sm:text-lg`}>{profile.background}</p>}
            </section>
          )}

          {services.length > 0 ? (
            <section className={`${hasAbout ? "border-t border-[#EFE6E1] pt-6 md:pt-7" : ""}`}>
              <h2 className="mb-4 border-l-[5px] border-brand pl-4 font-lora text-[26px] font-bold leading-tight text-[#7E1C31] sm:text-[30px]">Services Offered</h2>
              <div className="space-y-3">
                {services.map((service) => {
                  const Icon = serviceIcon(service.role_label);
                  const price = pricingText(service);
                  return (
                    <article key={service.id || `${service.service_name}-${service.sort_order}`} className="grid min-w-0 grid-cols-1 gap-4 rounded-[18px] border border-[#F0E4DE] bg-[#FBF4F1] px-4 py-4 sm:px-5 md:grid-cols-[minmax(0,1.9fr)_minmax(130px,.7fr)_minmax(170px,1fr)_minmax(130px,.7fr)] md:items-center md:gap-0 md:px-5 md:py-5">
                      <div className="flex min-w-0 items-center gap-4 md:pr-5">
                        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#83172F] text-[#FFF9F4] sm:h-[72px] sm:w-[72px]"><Icon className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={2.2} /></span>
                        <div className="min-w-0">
                          <h3 className="font-lora text-xl font-bold leading-tight text-[#381522] sm:text-[24px]">{service.service_name}</h3>
                          {service.role_label && <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-[#8A2F43]">{service.role_label}</p>}
                          <p className="mt-1 text-sm leading-relaxed text-[#35252A] sm:text-base">{service.description}</p>
                          {service.deliverables && <p className="mt-2 text-sm leading-relaxed text-[#5A474B]"><span className="font-semibold text-[#381522]">Deliverables:</span> {service.deliverables}</p>}
                          {service.notes && <p className="mt-1 text-sm leading-relaxed text-[#5A474B]">{service.notes}</p>}
                        </div>
                      </div>
                      {service.turnaround_time && (
                        <div className="flex min-w-0 items-start gap-3 border-t border-[#DCCBC4] pt-3 md:h-full md:items-center md:border-l md:border-t-0 md:px-4 md:py-1">
                          <Clock3 className="mt-0.5 h-5 w-5 shrink-0 text-[#8B1E37] md:mt-0" />
                          <div className="min-w-0"><p className="text-sm font-semibold text-[#321B25] sm:text-base">{service.turnaround_time}</p><p className="mt-1 text-xs text-[#604A50]">Turnaround time</p></div>
                        </div>
                      )}
                      {service.requirements && (
                        <div className="flex min-w-0 items-start gap-3 border-t border-[#DCCBC4] pt-3 md:h-full md:items-center md:border-l md:border-t-0 md:px-4 md:py-1">
                          <FileText className="mt-0.5 h-5 w-5 shrink-0 text-[#8B1E37] md:mt-0" />
                          <div className="min-w-0"><p className="text-sm font-semibold leading-snug text-[#321B25] sm:text-base">{service.requirements}</p><p className="mt-1 text-xs text-[#604A50]">Requirements</p></div>
                        </div>
                      )}
                      {price && (
                        <div className="min-w-0 border-t border-[#DCCBC4] pt-3 md:h-full md:border-l md:border-t-0 md:px-4 md:py-1">
                          <p className="text-xs font-bold uppercase tracking-wider text-[#604A50]">Pricing</p>
                          <p className="mt-1 break-words text-sm font-semibold text-[#321B25] sm:text-base">{price}</p>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
              {hasLegacyDetails && (
                <div className="mt-4 grid grid-cols-1 gap-4 rounded-xl border border-[#F0E4DE] bg-white/70 p-4 sm:grid-cols-2 sm:p-5">
                  {profile.completion_time && <Detail label="General turnaround" value={profile.completion_time} />}
                  {profile.customer_requirements && <Detail label="General requirements" value={profile.customer_requirements} />}
                  {profile.pricing && <Detail label="General pricing" value={profile.pricing} />}
                  {profile.final_deliverables && <Detail label="General deliverables" value={profile.final_deliverables} />}
                  {profile.revision_policy && <Detail label="Revision policy" value={profile.revision_policy} />}
                </div>
              )}
            </section>
          ) : hasLegacyDetails ? (
            <section className={`${hasAbout ? "border-t border-[#EFE6E1] pt-6 md:pt-7" : ""}`}>
              <h2 className="mb-4 border-l-[5px] border-brand pl-4 font-lora text-[26px] font-bold leading-tight text-[#7E1C31] sm:text-[30px]">Service Details</h2>
              <div className="grid grid-cols-1 gap-4 rounded-[18px] border border-[#F0E4DE] bg-[#FBF4F1] p-5 sm:grid-cols-2 sm:p-6">
                {profile.completion_time && <Detail label="Turnaround time" value={profile.completion_time} />}
                {profile.customer_requirements && <Detail label="Requirements" value={profile.customer_requirements} />}
                {profile.pricing && <Detail label="Pricing" value={profile.pricing} />}
                {profile.final_deliverables && <Detail label="Deliverables" value={profile.final_deliverables} />}
                {profile.revision_policy && <Detail label="Revision policy" value={profile.revision_policy} />}
              </div>
            </section>
          ) : null}

          <div className={`${hasAbout || services.length > 0 || hasLegacyDetails ? "mt-6 border-t border-[#EFE6E1] pt-6" : ""}`}>
            <h2 className="mb-1 font-lora text-xl font-bold text-[#381522]">Worked on</h2>
            <p className="mb-4 text-sm text-muted">Titles in the Booklu catalog</p>
            {books.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#E5DAD5] bg-[#FBF8F6] py-8 text-center text-sm text-muted">No books are linked to this profile yet.</div>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {books.map((book) => (
                  <Link key={book.id} href={getBookUrl(book.id, book.title)} className="group min-w-0 overflow-hidden rounded-xl border border-[#E9DFDA] bg-white shadow-sm transition-shadow hover:shadow-md">
                    <div className="aspect-[2/3] overflow-hidden bg-[#F0ECE8]">
                      {book.cover_image_url ? <img src={book.cover_image_url} alt={book.title} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]" /> : <div className="flex h-full items-center justify-center p-3 text-center text-xs text-muted">No cover</div>}
                    </div>
                    <div className="p-3">
                      <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-[#321B25] group-hover:text-brand">{book.title}</h3>
                      {(book.release_year || book.language) && <p className="mt-1 text-xs text-muted">{[book.release_year, book.language].filter(Boolean).join(" · ")}</p>}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {profile.submitter_email && (
            <div className="mt-6 flex flex-col gap-3 rounded-2xl bg-[#FBF4F1] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <p className="text-sm font-medium text-[#381522]">Connect to discuss your project requirements.</p>
              <a href={`mailto:${profile.submitter_email}`} className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-full bg-[#83172F] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#6F1128] sm:self-auto">
                <Mail className="h-4 w-4" /> Contact {profile.name.split(" ")[0]} <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return <div><p className="text-xs font-bold uppercase tracking-wider text-[#8A2F43]">{label}</p><p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-[#35252A]">{value}</p></div>;
}
