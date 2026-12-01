"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/db/client";
import { Upload } from "lucide-react";

export default function GenreForm({ genre }: { genre: any }) {
  const router = useRouter();
  const supabase = createClient();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(genre?.image_url || null);

  const handleCoverChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setCoverFile(file);
      setCoverPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    
    try {
      let coverUrl = formData.get("image_url") as string;

      // Handle file upload if a new file is selected
      if (coverFile) {
        const fileExt = coverFile.name.split('.').pop();
        const fileName = `${Math.random().toString(36).substring(2, 15)}.${fileExt}`;
        
        const { error: uploadError } = await supabase.storage
          .from('genre-covers') // Ensure you create this bucket in Supabase!
          .upload(fileName, coverFile);
        
        if (uploadError) {
          if (uploadError.message.includes("Bucket not found")) {
            throw new Error("The 'genre-covers' storage bucket does not exist. Please create it in your Supabase dashboard and make it public.");
          }
          throw uploadError;
        }
        
        const { data: publicUrlData } = supabase.storage
          .from('genre-covers')
          .getPublicUrl(fileName);
          
        coverUrl = publicUrlData.publicUrl;
      }

      const data = {
        name: formData.get("name"),
        image_url: coverUrl || null,
        is_active: formData.get("is_active") === "true",
      };

      const { error: updateError } = await supabase
        .from("genres")
        .update(data)
        .eq("id", genre.id);
      
      if (updateError) throw updateError;

      router.push("/admin/genres");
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
        <div className="space-y-2">
          <label htmlFor="name" className="text-sm font-medium text-gray-700">Genre Name</label>
          <input 
            type="text" 
            id="name" 
            name="name" 
            required
            defaultValue={genre.name} 
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand"
          />
        </div>

        <div className="space-y-4">
          <label className="text-sm font-medium text-gray-700">Cover Image</label>
          
          <div className="w-full max-w-[200px] aspect-square bg-gray-100 rounded-lg border-2 border-dashed border-gray-300 flex flex-col items-center justify-center overflow-hidden relative group">
            {coverPreview ? (
              <img src={coverPreview} alt="Cover preview" className="w-full h-full object-cover" />
            ) : (
              <div className="flex flex-col items-center justify-center p-4 text-center">
                <Upload className="w-8 h-8 text-gray-400 mb-2" />
                <span className="text-xs text-gray-500">Upload image</span>
              </div>
            )}
            
            <label className="absolute inset-0 w-full h-full bg-black/50 flex flex-col items-center justify-center text-white opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity">
              <Upload className="w-8 h-8 mb-2" />
              <span className="text-sm font-medium">Change</span>
              <input 
                type="file" 
                accept="image/*" 
                onChange={handleCoverChange} 
                className="hidden" 
              />
            </label>
          </div>
          
          <div className="space-y-2">
            <label htmlFor="image_url" className="text-xs font-medium text-gray-500">Or use image URL</label>
            <input 
              type="url" 
              id="image_url" 
              name="image_url" 
              defaultValue={genre.image_url || ""} 
              onChange={(e) => setCoverPreview(e.target.value || null)}
              placeholder="https://example.com/cover.jpg"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand text-sm"
            />
          </div>
        </div>

        <div className="space-y-2 pt-4">
          <label className="flex items-start gap-3 cursor-pointer max-w-lg">
            <input 
              type="checkbox" 
              name="is_active" 
              value="true" 
              defaultChecked={genre.is_active}
              className="w-4 h-4 mt-0.5 text-brand rounded border-gray-300 focus:ring-brand shrink-0"
            />
            <span>
              <span className="text-sm font-medium text-gray-700 block">Show genre card on home page</span>
              <span className="text-xs text-gray-500 font-normal mt-1 block leading-relaxed">When off, the genre still appears on the Genres page and in Explore filters; it is hidden only from the home page grid.</span>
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
          {loading ? "Saving..." : "Update Genre"}
        </button>
      </div>
    </form>
  );
}
