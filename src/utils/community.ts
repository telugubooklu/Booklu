export const COMMUNITY_LABELS = [
  "Editor",
  "Proofreader",
  "Book Layout",
  "Illustrator",
  "Cover Designer",
  "Reviewer",
  "Promoter",
  "Reseller",
  "Printer",
  "Translator",
  "Consultant",
] as const;

export type CommunityLabel = (typeof COMMUNITY_LABELS)[number];

export type CommunityPricingType = "fixed" | "starting_from" | "hourly" | "custom_quote";

export interface CommunityService {
  id?: string;
  profile_id?: string;
  role_label: string | null;
  service_name: string;
  description: string;
  pricing: string | null;
  pricing_type: CommunityPricingType | null;
  turnaround_time: string | null;
  requirements: string | null;
  deliverables: string | null;
  notes: string | null;
  sort_order?: number;
}

export interface CommunityProfile {
  id: string;
  name: string;
  role_labels: string[];
  bio: string | null;
  background?: string | null;
  photo_url: string | null;
  instagram_url: string | null;
  youtube_url: string | null;
  twitter_url: string | null;
  facebook_url: string | null;
  website_url: string | null;
  mentioned_books: string | null;
  pricing: string | null;
  completion_time: string | null;
  revision_policy: string | null;
  final_deliverables: string | null;
  customer_requirements: string | null;
  submitter_email: string | null;
  submitter_email_public?: boolean;
  is_booklu_affiliated?: boolean;
  submitter_user_id?: string | null;
  status: "pending" | "approved" | "rejected" | string;
  display_order: number | null;
  created_at: string;
}

/**
 * Profiles with a defined display_order appear first (ascending by display_order, then name).
 * Profiles without a display_order are shuffled randomly after the ordered ones.
 */
export function sortAndShuffleCommunityProfiles<T extends { display_order?: number | null; name: string }>(
  profiles: T[]
): T[] {
  const ordered: T[] = [];
  const unordered: T[] = [];

  for (const profile of profiles) {
    if (profile.display_order !== null && profile.display_order !== undefined) {
      ordered.push(profile);
    } else {
      unordered.push(profile);
    }
  }

  ordered.sort((a, b) => {
    const diff = (a.display_order as number) - (b.display_order as number);
    if (diff !== 0) return diff;
    return a.name.localeCompare(b.name);
  });

  // Fisher-Yates shuffle for profiles without an explicit order
  for (let i = unordered.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [unordered[i], unordered[j]] = [unordered[j], unordered[i]];
  }

  return [...ordered, ...unordered];
}

export function formatCommunityLabels(labels?: string[] | null): string {
  if (!labels || labels.length === 0) return "Community Member";
  return labels.join(" • ");
}
