"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/db/client";
import { Upload } from "lucide-react";

export default function HeroMediaForm({
  initialImageUrl,
  initialHeroLink,
}: {
  initialImageUrl?: string | null;
  initialHeroLink?: string | null;
}) {
  const router = useRouter();
  const supabase = createClient();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(initialImageUrl || null);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      const file = e.target.files[0];
      setImageFile(file);
      setPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    let imageUrl = ((formData.get("image_url") as string) || "").trim();
    const heroLink = ((formData.get("hero_link") as string) || "").trim();

    try {
      if (imageFile) {
        const fileExt = imageFile.name.split(".").pop();
        const fileName = `home-hero-${Math.random().toString(36).substring(2, 15)}.${fileExt}`;
        const { error: uploadError } = await supabase.storage.from("hero-media").upload(fileName, imageFile);

        if (uploadError) {
          if (uploadError.message.includes("Bucket not found")) {
            throw new Error(
              "The 'hero-media' storage bucket does not exist. Create it and run supabase_fix_hero_media_storage.sql."
            );
          }
          throw uploadError;
        }

        const { data: publicUrlData } = supabase.storage.from("hero-media").getPublicUrl(fileName);
        imageUrl = publicUrlData.publicUrl;
      }

      const now = new Date().toISOString();
      const { error: upsertError } = await supabase.from("site_media_settings").upsert(
        [
          {
            setting_key: "home_hero_image",
            image_url: imageUrl || null,
            updated_at: now,
          },
          {
            setting_key: "home_hero_link",
            image_url: heroLink || null,
            updated_at: now,
          },
        ],
        { onConflict: "setting_key" }
      );
      if (upsertError) throw upsertError;

      router.refresh();
    } catch (err: any) {
      setError(err.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 rounded-xl border border-gray-200 shadow-sm max-w-2xl">
      {error && <div className="p-4 bg-red-50 text-red-600 rounded-md text-sm">{error}</div>}

      <div className="space-y-3">
        <label className="text-sm font-medium text-gray-700">Home hero image</label>
        <div className="flex flex-col sm:flex-row gap-4 items-start">
          <div className="w-44 h-60 rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50 overflow-hidden relative group shrink-0">
            {preview ? (
              <img src={preview} alt="Hero preview" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center">
                <Upload className="w-7 h-7 text-gray-400 mb-2" />
                <span className="text-xs text-gray-500">No image yet</span>
              </div>
            )}
            <label className="absolute inset-0 cursor-pointer flex items-center justify-center bg-black/40 text-white text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity">
              Change
              <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
            </label>
          </div>

          <div className="flex-1 w-full space-y-1">
            <label htmlFor="image_url" className="text-xs font-medium text-gray-600">Or image URL</label>
            <input
              id="image_url"
              name="image_url"
              type="url"
              defaultValue={initialImageUrl || ""}
              onChange={(e) => setPreview(e.target.value || null)}
              placeholder="https://..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand"
            />
            <p className="text-[11px] text-gray-500">
              This image appears in the right-side hero mockup on the homepage. The frame uses an 11:7 aspect ratio (for example 1100×700); matching that ratio avoids empty bands at the edges.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="hero_link" className="text-sm font-medium text-gray-700">
          Hero click-through link (optional)
        </label>
        <input
          id="hero_link"
          name="hero_link"
          type="url"
          defaultValue={initialHeroLink || ""}
          placeholder="https://..."
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand"
        />
        <p className="text-[11px] text-gray-500">When set, clicking the homepage hero card opens this link.</p>
      </div>

      <div className="pt-4 flex justify-end border-t border-gray-200">
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 text-sm font-medium text-white bg-brand border border-transparent rounded-md hover:bg-brand/90 focus:outline-none focus:ring-2 focus:ring-brand disabled:opacity-50"
        >
          {loading ? "Saving..." : "Save Hero Image"}
        </button>
      </div>
    </form>
  );
}
