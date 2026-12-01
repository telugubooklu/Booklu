"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/db/client";
import { Upload } from "lucide-react";

export default function AuthorForm({ author }: { author?: any }) {
  const router = useRouter();
  const supabase = createClient();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(author?.photo_url || null);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);

    try {
      let photoUrl = (formData.get("photo_url") as string) || "";

      if (photoFile) {
        const fileExt = photoFile.name.split(".").pop();
        const fileName = `${Math.random().toString(36).substring(2, 15)}.${fileExt}`;

        const { error: uploadError } = await supabase.storage.from("author-photos").upload(fileName, photoFile);

        if (uploadError) {
          if (uploadError.message.includes("Bucket not found")) {
            throw new Error(
              "The 'author-photos' storage bucket does not exist. Create it in Supabase (public) and run supabase_fix_author_photos_storage.sql for RLS."
            );
          }
          throw uploadError;
        }

        const { data: publicUrlData } = supabase.storage.from("author-photos").getPublicUrl(fileName);
        photoUrl = publicUrlData.publicUrl;
      }

      const data = {
        name: formData.get("name"),
        bio: formData.get("bio"),
        photo_url: photoUrl.trim() || null,
        show_on_home: formData.get("show_on_home") === "true",
        instagram_url: ((formData.get("instagram_url") as string) || "").trim() || null,
        youtube_url: ((formData.get("youtube_url") as string) || "").trim() || null,
        twitter_url: ((formData.get("twitter_url") as string) || "").trim() || null,
        facebook_url: ((formData.get("facebook_url") as string) || "").trim() || null,
        website_url: ((formData.get("website_url") as string) || "").trim() || null,
      };

      if (author?.id) {
        const { error: updateError } = await supabase
          .from("authors")
          .update(data)
          .eq("id", author.id);
        
        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase
          .from("authors")
          .insert(data);
        
        if (insertError) throw insertError;
      }

      router.push("/admin/authors");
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
      
      <div className="space-y-4">
        <div className="space-y-3">
          <label className="text-sm font-medium text-gray-700">Portrait photo</label>
          <div className="flex flex-col sm:flex-row gap-4 items-start">
            <div className="w-32 h-32 shrink-0 rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 overflow-hidden relative group">
              {photoPreview ? (
                <img src={photoPreview} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-2 text-center">
                  <Upload className="w-6 h-6 text-gray-400 mb-1" />
                  <span className="text-[10px] text-gray-500">Upload</span>
                </div>
              )}
              <label className="absolute inset-0 cursor-pointer flex items-center justify-center bg-black/40 text-white text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                Change
                <input type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
              </label>
            </div>
            <div className="flex-1 w-full space-y-1">
              <label htmlFor="photo_url" className="text-xs font-medium text-gray-600">Or image URL</label>
              <input
                type="url"
                id="photo_url"
                name="photo_url"
                defaultValue={author?.photo_url || ""}
                onChange={(e) => setPhotoPreview(e.target.value || null)}
                placeholder="https://…"
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand"
              />
              <p className="text-[11px] text-gray-500">Shown on the Authors directory and the author profile page.</p>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <label htmlFor="name" className="text-sm font-medium text-gray-700">Name <span className="text-red-500">*</span></label>
          <input 
            type="text" 
            id="name" 
            name="name" 
            required
            defaultValue={author?.name || ""} 
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand"
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="bio" className="text-sm font-medium text-gray-700">Bio</label>
          <textarea 
            id="bio" 
            name="bio" 
            rows={5}
            defaultValue={author?.bio || ""} 
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand"
          ></textarea>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-medium text-gray-700">Social links</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="url"
              name="instagram_url"
              defaultValue={author?.instagram_url || ""}
              placeholder="Instagram URL"
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand"
            />
            <input
              type="url"
              name="youtube_url"
              defaultValue={author?.youtube_url || ""}
              placeholder="YouTube URL"
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand"
            />
            <input
              type="url"
              name="twitter_url"
              defaultValue={author?.twitter_url || ""}
              placeholder="Twitter/X URL"
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand"
            />
            <input
              type="url"
              name="facebook_url"
              defaultValue={author?.facebook_url || ""}
              placeholder="Facebook URL"
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand"
            />
            <input
              type="url"
              name="website_url"
              defaultValue={author?.website_url || ""}
              placeholder="Website URL"
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand sm:col-span-2"
            />
          </div>
          <p className="text-[11px] text-gray-500">Only icons for non-empty links are shown on the author page.</p>
        </div>

        <div className="space-y-2 pt-2">
          <label className="flex items-start gap-3 cursor-pointer max-w-lg">
            <input
              type="checkbox"
              name="show_on_home"
              value="true"
              defaultChecked={author?.show_on_home === true}
              className="w-4 h-4 mt-0.5 text-brand rounded border-gray-300 focus:ring-brand shrink-0"
            />
            <span>
              <span className="text-sm font-medium text-gray-700 block">Show on home page</span>
              <span className="text-xs text-gray-500 font-normal mt-1 block leading-relaxed">
                Appears in the Authors catalog block when that home section is turned on. The public Authors directory is unchanged.
              </span>
            </span>
          </label>
        </div>
      </div>

      <div className="pt-4 flex justify-end gap-3 border-t border-gray-200">
        <button 
          type="button" 
          onClick={() => router.back()}
          className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-brand"
        >
          Cancel
        </button>
        <button 
          type="submit" 
          disabled={loading}
          className="px-4 py-2 text-sm font-medium text-white bg-brand border border-transparent rounded-md hover:bg-brand/90 focus:outline-none focus:ring-2 focus:ring-brand disabled:opacity-50"
        >
          {loading ? "Saving..." : author?.id ? "Update Author" : "Create Author"}
        </button>
      </div>
    </form>
  );
}
