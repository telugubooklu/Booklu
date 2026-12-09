import type { CommunityProfile, CommunityService } from "@/utils/community";

type DemoPerson = {
  id: string;
  name: string;
  roleLabels: string[];
  bio: string;
  background: string;
  affiliation: boolean;
  instagram: string;
  website: string;
  youtube?: string;
  portrait: {
    backdrop: string;
    accent: string;
    skin: string;
    hair: string;
    clothing: string;
    hairShape: string;
    accessory?: string;
  };
  services: Array<Omit<CommunityService, "id" | "profile_id" | "sort_order">>;
};

function portrait(person: DemoPerson["portrait"], seed: number): string {
  const hairShape = person.hairShape;
  const accessory = person.accessory || "";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 480" role="img" aria-label="Illustrated literary professional portrait">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${person.backdrop}"/><stop offset="1" stop-color="#f5e4d4"/></linearGradient>
    <linearGradient id="cloth" x1="0" y1="0" x2="0.9" y2="1"><stop stop-color="${person.clothing}"/><stop offset="1" stop-color="#321321"/></linearGradient>
  </defs>
  <rect width="480" height="480" rx="52" fill="url(#bg)"/>
  <circle cx="${seed % 2 ? 374 : 106}" cy="92" r="54" fill="${person.accent}" opacity=".16"/>
  <circle cx="${seed % 2 ? 92 : 386}" cy="365" r="80" fill="#fff7ec" opacity=".34"/>
  <path d="M42 318c41-31 57-66 61-106m-61 71c-15-14-23-30-22-47m27 16c15-9 24-22 28-40m317 141c26-31 39-64 39-100m-37 63c-17-8-27-22-31-40m31 13c14-7 23-19 28-35" fill="none" stroke="${person.accent}" stroke-width="7" stroke-linecap="round" opacity=".34"/>
  <path d="M116 463c8-76 41-117 124-125 83 8 116 49 124 125" fill="url(#cloth)"/>
  <path d="M196 341l44 45 44-45-14-28h-60z" fill="#f7dfc5" opacity=".9"/>
  <path d="${hairShape}" fill="${person.hair}"/>
  <ellipse cx="240" cy="216" rx="91" ry="112" fill="${person.skin}"/>
  <path d="M151 204c-6-82 32-132 91-132 69 0 104 47 90 136-12-24-28-39-51-48-35 20-77 25-130 17z" fill="${person.hair}"/>
  <path d="M184 217c10-7 21-7 31 0m50 0c10-7 21-7 31 0" fill="none" stroke="#42251e" stroke-width="6" stroke-linecap="round"/>
  <ellipse cx="199" cy="232" rx="5" ry="7" fill="#2e201c"/><ellipse cx="281" cy="232" rx="5" ry="7" fill="#2e201c"/>
  <path d="M239 241c-5 20-9 32-5 36 4 4 10 4 15 0" fill="none" stroke="#a96852" stroke-width="4" stroke-linecap="round"/>
  <path d="M215 292c15 13 37 13 52 0" fill="none" stroke="#9b4c49" stroke-width="5" stroke-linecap="round"/>
  ${accessory}
  <path d="M168 376l72 63 72-63" fill="none" stroke="${person.accent}" stroke-width="6" opacity=".8"/>
  <circle cx="240" cy="415" r="8" fill="#dca760"/>
  <path d="M56 56h48M56 56v48M424 424h-48m48 0v-48" fill="none" stroke="#fffaf2" stroke-width="5" opacity=".7"/>
</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const people: DemoPerson[] = [
  {
    id: "demo-kavya-editor",
    name: "Kavya Erramilli",
    roleLabels: ["Editor", "Consultant"],
    bio: "A careful editorial partner for Telugu fiction, memoir, and thoughtful non-fiction. Kavya helps authors strengthen a manuscript while keeping its individual voice intact.",
    background: "With more than a decade in independent publishing, she has edited debut novels, short story collections, and Telugu translations. She works in Telugu and English.",
    affiliation: true,
    instagram: "https://www.instagram.com/booklu.demo.kavya/",
    website: "https://example.com/kavya-editorial-studio",
    portrait: { backdrop: "#ddc4a8", accent: "#8b3b50", skin: "#b66f51", hair: "#211a1c", clothing: "#8e2945", hairShape: "M147 230c-28-42-32-121 2-163 32-40 113-45 161-12 53 37 46 126 22 177l-31-37-7-79c-39 31-88 42-149 35z" },
    services: [
      { role_label: "Editor", service_name: "Developmental edit", description: "A structural edit focused on narrative flow, character, pacing, and a clear revision plan.", pricing: "₹1,800 / 1,000 words", pricing_type: "starting_from", turnaround_time: "12–16 days", requirements: "Complete manuscript and a short note on your goals", deliverables: "Edited manuscript with comments and a chapter-by-chapter letter", notes: "Telugu and English projects welcome." },
      { role_label: "Editor", service_name: "Copy edit", description: "A close line edit for consistency, clarity, grammar, and publication-ready prose.", pricing: "₹1,100 / 1,000 words", pricing_type: "fixed", turnaround_time: "8–12 days", requirements: "Editable Word document", deliverables: "Tracked-changes manuscript and style sheet", notes: null },
      { role_label: "Consultant", service_name: "One-to-one manuscript consultation", description: "A focused 60-minute conversation about structure, audience, and next steps for a book project.", pricing: "₹1,500 / session", pricing_type: "fixed", turnaround_time: "Within 5 days", requirements: "A brief synopsis and sample chapter", deliverables: "Video call and written action notes", notes: null },
    ],
  },
  {
    id: "demo-nandita-proofreader",
    name: "Nandita Cherukuri",
    roleLabels: ["Proofreader"],
    bio: "Nandita polishes Telugu and English manuscripts with a keen eye for spelling, punctuation, and consistent usage.",
    background: "A former language lecturer, she has spent eight years proofreading novels, children’s books, and educational titles for small presses.",
    affiliation: false,
    instagram: "https://www.instagram.com/booklu.demo.nandita/",
    website: "https://example.com/nandita-proofreading",
    portrait: { backdrop: "#d1ddd0", accent: "#647b64", skin: "#d5946d", hair: "#382423", clothing: "#52756b", hairShape: "M150 243c-21-45-20-112 2-153 23-42 66-59 113-50 59 10 89 55 76 133l-19 81-28-34 1-104c-39 24-82 31-131 25l-2 102z", accessory: "<circle cx=\"169\" cy=\"259\" r=\"7\" fill=\"#dca760\"/><circle cx=\"311\" cy=\"259\" r=\"7\" fill=\"#dca760\"/>" },
    services: [
      { role_label: "Proofreader", service_name: "Telugu manuscript proofread", description: "Final-stage correction of spelling, punctuation, spacing, and consistency while preserving your style.", pricing: "₹650 / 1,000 words", pricing_type: "starting_from", turnaround_time: "6–9 days", requirements: "Near-final editable manuscript", deliverables: "Proofread Word file with tracked changes", notes: "A sample chapter can be reviewed before booking." },
      { role_label: "Proofreader", service_name: "English proofread", description: "A clean, publication-focused proofread for fiction, essays, and non-fiction manuscripts.", pricing: "₹550 / 1,000 words", pricing_type: "starting_from", turnaround_time: "5–8 days", requirements: "Editable manuscript and preferred style guide", deliverables: "Tracked-changes file and short query list", notes: null },
    ],
  },
  {
    id: "demo-anirudh-cover-illustrator",
    name: "Anirudh Varma",
    roleLabels: ["Cover Designer", "Illustrator"],
    bio: "Anirudh creates distinctive book jackets and warm, character-led illustrations for Telugu publishers and independent authors.",
    background: "His studio practice blends hand-drawn lettering, print textures, and contemporary color. He has designed covers across literary fiction, poetry, and children’s publishing.",
    affiliation: true,
    instagram: "https://www.instagram.com/booklu.demo.anirudh/",
    website: "https://example.com/anirudh-paper-and-ink",
    portrait: { backdrop: "#d8c6df", accent: "#9b6ca7", skin: "#a96a4f", hair: "#252027", clothing: "#365b70", hairShape: "M151 203c-13-77 13-135 82-143 69-8 102 42 95 131-18-8-29-22-35-43-31 25-73 37-127 34l-1 67-20 55z", accessory: "<rect x=\"158\" y=\"215\" width=\"39\" height=\"30\" rx=\"12\" fill=\"none\" stroke=\"#47313b\" stroke-width=\"4\"/><rect x=\"283\" y=\"215\" width=\"39\" height=\"30\" rx=\"12\" fill=\"none\" stroke=\"#47313b\" stroke-width=\"4\"/>" },
    services: [
      { role_label: "Cover Designer", service_name: "Front cover design", description: "A custom cover concept with title treatment, illustration or image direction, and print-ready front artwork.", pricing: "₹8,500", pricing_type: "starting_from", turnaround_time: "10–14 days", requirements: "Synopsis, author note, trim size, and visual references", deliverables: "Two concepts, two revision rounds, print-ready artwork", notes: "Full-wrap jacket quoted after page count is confirmed." },
      { role_label: "Illustrator", service_name: "Interior spot illustrations", description: "Expressive black-and-white or limited-color illustrations for chapter openings and story moments.", pricing: "₹3,000 / illustration", pricing_type: "fixed", turnaround_time: "4–6 days each", requirements: "Scene notes and approximate placement", deliverables: "High-resolution print files", notes: null },
      { role_label: "Illustrator", service_name: "Children’s book character set", description: "A cohesive character sheet with expressions, poses, and a small palette guide for a picture book.", pricing: "₹12,000", pricing_type: "starting_from", turnaround_time: "2–3 weeks", requirements: "Story draft and character descriptions", deliverables: "Character sheet and five approved poses", notes: null },
    ],
  },
  {
    id: "demo-bhargavi-reviewer",
    name: "Bhargavi Kommineni",
    roleLabels: ["Reviewer"],
    bio: "Bhargavi shares considered reviews that invite readers into Telugu and translated literature without giving away the story.",
    background: "She hosts a small online reading circle and has reviewed contemporary fiction, poetry, and literary translations for six years.",
    affiliation: false,
    instagram: "https://www.instagram.com/booklu.demo.bhargavi/",
    website: "https://example.com/bhargavi-reads",
    youtube: "https://www.youtube.com/@booklu-demo-bhargavi",
    portrait: { backdrop: "#ead3b8", accent: "#bd8054", skin: "#c47b5b", hair: "#302126", clothing: "#a9574f", hairShape: "M148 230c-26-51-15-124 14-163 31-42 93-50 134-16 45 37 47 99 35 153l-25-26c-4-45-17-71-34-86-17 31-51 54-111 63l-3 83-23 39z", accessory: "<path d=\"M166 274c-8 25-4 46 12 59\" fill=\"none\" stroke=\"#dca760\" stroke-width=\"5\"/><path d=\"M314 274c8 25 4 46-12 59\" fill=\"none\" stroke=\"#dca760\" stroke-width=\"5\"/>" },
    services: [
      { role_label: "Reviewer", service_name: "Thoughtful video review", description: "A spoiler-free, face-to-camera review introducing the book’s themes, voice, and ideal readers.", pricing: "₹3,500", pricing_type: "fixed", turnaround_time: "8–12 days", requirements: "Review copy and publication details", deliverables: "5–7 minute video and one social post", notes: "Review opinions remain independent." },
      { role_label: "Reviewer", service_name: "Written reader’s note", description: "A concise, editorial-style response suitable for an author’s media kit or reading group.", pricing: "₹1,400", pricing_type: "fixed", turnaround_time: "7–10 days", requirements: "Review copy and preferred length", deliverables: "A 500–700 word review", notes: null },
    ],
  },
  {
    id: "demo-srinivas-translator",
    name: "Srinivas Kandukuri",
    roleLabels: ["Translator"],
    bio: "Srinivas carries the cadence and cultural texture of Telugu writing into clear, literary English.",
    background: "A translator and poetry reader for fifteen years, he works on short fiction, essays, and select non-fiction, with careful author collaboration.",
    affiliation: false,
    instagram: "https://www.instagram.com/booklu.demo.srinivas/",
    website: "https://example.com/srinivas-translates",
    portrait: { backdrop: "#c8d9df", accent: "#548493", skin: "#9e644b", hair: "#302924", clothing: "#456a61", hairShape: "M154 194c-6-73 20-123 82-133 64-11 107 33 99 122l-20-2c-21-18-34-43-37-74-35 34-76 48-123 42l-1 48-18 35z", accessory: "<path d=\"M170 231h47m46 0h47m-93 0a23 23 0 1 0-46 0 23 23 0 0 0 46 0zm46 0a23 23 0 1 0 46 0 23 23 0 0 0-46 0zm-46 0h46\" fill=\"none\" stroke=\"#4b3a32\" stroke-width=\"4\"/>" },
    services: [
      { role_label: "Translator", service_name: "Telugu to English literary translation", description: "A nuanced translation for short fiction, essays, and poetry, developed in conversation with the author.", pricing: "₹1,600 / 1,000 source words", pricing_type: "starting_from", turnaround_time: "7–10 days / 1,000 words", requirements: "Final Telugu text and notes on idiom or context", deliverables: "English translation with translator’s queries", notes: "Long-form work is scheduled in agreed sections." },
      { role_label: "Translator", service_name: "Translation sample and editorial review", description: "A short paid sample to align voice, terminology, and intended readership before a larger project.", pricing: "₹900", pricing_type: "fixed", turnaround_time: "3–4 days", requirements: "Up to 1,000 words of source text", deliverables: "Translated sample and a brief style note", notes: null },
    ],
  },
];

function makeProfile(person: DemoPerson): CommunityProfile {
  return {
    id: person.id,
    name: person.name,
    role_labels: person.roleLabels,
    bio: person.bio,
    background: person.background,
    photo_url: portrait(person.portrait, person.id.length),
    instagram_url: person.instagram,
    youtube_url: person.youtube || null,
    twitter_url: null,
    facebook_url: null,
    website_url: person.website,
    mentioned_books: null,
    pricing: null,
    completion_time: null,
    revision_policy: null,
    final_deliverables: null,
    customer_requirements: null,
    submitter_email: null,
    submitter_email_public: false,
    is_booklu_affiliated: person.affiliation,
    submitter_user_id: null,
    status: "approved",
    display_order: null,
    created_at: "2026-01-15T00:00:00.000Z",
  };
}

export const DEVELOPMENT_COMMUNITY_DEMOS = people.map((person) => ({
  profile: makeProfile(person),
  services: person.services.map((service, index) => ({
    ...service,
    id: `${person.id}-service-${index + 1}`,
    profile_id: person.id,
    sort_order: index,
  })) as CommunityService[],
}));

export function isCommunityDemoModeEnabled(): boolean {
  return process.env.NODE_ENV === "development" && process.env.BOOKLU_COMMUNITY_DEMO_MODE === "true";
}
