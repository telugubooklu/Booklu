"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/db/client";
import { Upload } from "lucide-react";

export default function PromotionForm({ promotion }: { promotion?: any }) {
  const router = useRouter();
  const supabase = createClient();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(promotion?.cover_image_url || null);

  const handleCoverChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setCoverFile(file);
      setCoverPreview(URL.createObjectURL(file));
    }
  };

  const isValidTargetUrl = (value: string) => {
    if (!value) return false;
    if (value.startsWith("/")) return true;
    try {
      const parsed = new URL(value);
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const targetUrl = (formData.get("target_url") as string)?.trim() || "";
    const discountRaw = (formData.get("discount_percent") as string)?.trim() || "";
    const ratingRaw = (formData.get("rating") as string)?.trim() || "";
    if (!isValidTargetUrl(targetUrl)) {
      setError("Target URL must be a relative path like /book/... or a valid http/https URL.");
      setLoading(false);
      return;
    }

    let discountPercent: number | null = null;
    if (discountRaw.length > 0) {
      const parsed = Number(discountRaw);
      if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) {
        setError("Discount must be between 0 and 100.");
        setLoading(false);
        return;
      }
      discountPercent = Math.round(parsed);
    }

    let promoRating: number | null = null;
    if (ratingRaw.length > 0) {
      const parsed = Number(ratingRaw);
      if (!Number.isFinite(parsed) || parsed < 0 || parsed > 5) {
        setError("Rating must be between 0 and 5.");
        setLoading(false);
        return;
      }
      promoRating = Math.round(parsed * 10) / 10;
    }

    let coverUrl = (formData.get("cover_image_url") as string)?.trim() || "";

    try {
      if (coverFile) {
        const fileExt = coverFile.name.split(".").pop();
        const fileName = `${Math.random().toString(36).substring(2, 15)}.${fileExt}`;
        const { error: uploadError } = await supabase.storage.from("promotion-covers").upload(fileName, coverFile);

        if (uploadError) {
          if (uploadError.message.includes("Bucket not found")) {
            throw new Error(
              "The 'promotion-covers' storage bucket does not exist. Create it and run supabase_fix_promotion_covers_storage.sql."
            );
          }
          throw uploadError;
        }

        const { data: publicUrlData } = supabase.storage.from("promotion-covers").getPublicUrl(fileName);
        coverUrl = publicUrlData.publicUrl;
      }

      const data = {
        title: (formData.get("title") as string)?.trim(),
        author_name: (formData.get("author_name") as string)?.trim() || null,
        cover_image_url: coverUrl || null,
        discount_percent: discountPercent,
        rating: promoRating,
        target_url: targetUrl,
        is_active: formData.get("is_active") === "true",
      };

      if (promotion?.id) {
        const { error: updateError } = await supabase.from("promotion_books").update(data).eq("id", promotion.id);
        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase.from("promotion_books").insert(data);
        if (insertError) throw insertError;
      }

      router.push("/admin/promotions");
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

      <div className="space-y-2">
        <label htmlFor="title" className="text-sm font-medium text-gray-700">
          Promotion title <span className="text-red-500">*</span>
        </label>
        <input
          id="title"
          name="title"
          type="text"
          required
          defaultValue={promotion?.title || ""}
          placeholder="Book title or promo title"
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand"
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="author_name" className="text-sm font-medium text-gray-700">Author name</label>
        <input
          id="author_name"
          name="author_name"
          type="text"
          defaultValue={promotion?.author_name || ""}
          placeholder="Author display name"
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand"
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">Promotion cover</label>
        <div className="flex flex-col sm:flex-row gap-4 items-start">
          <div className="w-28 h-40 rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 overflow-hidden relative group shrink-0">
            {coverPreview ? (
              <img src={coverPreview} alt="" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-2 text-center">
                <Upload className="w-6 h-6 text-gray-400 mb-1" />
                <span className="text-[10px] text-gray-500">Upload</span>
              </div>
            )}
            <label className="absolute inset-0 cursor-pointer flex items-center justify-center bg-black/40 text-white text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity">
              Change
              <input type="file" accept="image/*" onChange={handleCoverChange} className="hidden" />
            </label>
          </div>

          <div className="flex-1 w-full space-y-1">
            <label htmlFor="cover_image_url" className="text-xs font-medium text-gray-600">Or image URL</label>
            <input
              id="cover_image_url"
              name="cover_image_url"
              type="url"
              defaultValue={promotion?.cover_image_url || ""}
              onChange={(e) => setCoverPreview(e.target.value || null)}
              placeholder="https://..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand"
            />
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="discount_percent" className="text-sm font-medium text-gray-700">Discount %</label>
        <input
          id="discount_percent"
          name="discount_percent"
          type="number"
          min={0}
          max={100}
          defaultValue={promotion?.discount_percent ?? ""}
          placeholder="e.g. 50"
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand"
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="rating" className="text-sm font-medium text-gray-700">Promo rating (0 - 5)</label>
        <input
          id="rating"
          name="rating"
          type="number"
          min={0}
          max={5}
          step="0.1"
          defaultValue={promotion?.rating ?? ""}
          placeholder="e.g. 4.6"
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand"
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="target_url" className="text-sm font-medium text-gray-700">
          Target book URL <span className="text-red-500">*</span>
        </label>
        <input
          id="target_url"
          name="target_url"
          type="text"
          required
          defaultValue={promotion?.target_url || ""}
          placeholder="/book/your-book-id or https://..."
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand"
        />
        <p className="text-xs text-gray-500">
          Add the exact link users should open when they tap “View Book”.
        </p>
      </div>

      <div className="space-y-2 pt-2">
        <label className="flex items-center gap-2 cursor-pointer w-fit">
          <input
            type="checkbox"
            name="is_active"
            value="true"
            defaultChecked={promotion ? promotion.is_active : true}
            className="w-4 h-4 text-brand rounded border-gray-300 focus:ring-brand"
          />
          <span className="text-sm font-medium text-gray-700">Active in promotion section</span>
        </label>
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
          {loading ? "Saving..." : promotion?.id ? "Update Promotion" : "Create Promotion"}
        </button>
      </div>
    </form>
  );
}
