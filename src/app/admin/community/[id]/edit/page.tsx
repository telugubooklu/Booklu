import { createClient } from "@/utils/db/server";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import CommunityProfileForm from "../../CommunityProfileForm";
import { CommunityProfile, CommunityService } from "@/utils/community";

export default async function EditCommunityProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: profiles, error } = await supabase.rpc(
    "get_community_profiles_for_admin",
    { p_profile_id: id }
  );
  const profile = Array.isArray(profiles) ? profiles[0] : profiles;

  if (error || !profile) {
    notFound();
  }

  const { data: linkedBooks, error: linkedBooksError } = await supabase
    .from("community_profile_books")
    .select("book_id")
    .eq("profile_id", id);

  const { data: services, error: servicesError } = await supabase
    .from("community_profile_services")
    .select("*")
    .eq("profile_id", id)
    .order("sort_order", { ascending: true });

  const initialBookIds = linkedBooksError ? [] : (linkedBooks || []).map((b) => b.book_id);

  return (
    <div>
      <Link
        href="/admin/community"
        className="inline-flex items-center text-sm font-medium text-gray-500 hover:text-gray-900 mb-6"
      >
        <ChevronLeft className="w-4 h-4 mr-1" />
        Back to Community Profiles
      </Link>
      <h1 className="text-2xl font-bold text-gray-900 mb-8">Edit Community Profile</h1>
      <CommunityProfileForm
        profile={profile as CommunityProfile}
        initialBookIds={initialBookIds}
        initialServices={servicesError ? [] : (services || []) as CommunityService[]}
        bookLinksLoaded={!linkedBooksError}
        servicesLoaded={!servicesError}
        dataLoadError={servicesError?.message || linkedBooksError?.message || null}
      />
    </div>
  );
}
