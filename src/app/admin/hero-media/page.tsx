import { createClient } from "@/utils/db/server";
import HeroMediaForm from "./HeroMediaForm";

export default async function HeroMediaPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("site_media_settings")
    .select("setting_key, image_url")
    .in("setting_key", ["home_hero_image", "home_hero_link"]);

  const heroImage = data?.find((item) => item.setting_key === "home_hero_image");
  const heroLink = data?.find((item) => item.setting_key === "home_hero_link");

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-2">Home Hero Media</h1>
      <p className="text-sm text-gray-500 mb-8">
        Upload or set the image shown in the homepage hero card (right side), and optionally set a link.
      </p>
      <HeroMediaForm initialImageUrl={heroImage?.image_url || null} initialHeroLink={heroLink?.image_url || null} />
    </div>
  );
}
