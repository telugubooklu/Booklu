"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/db/client";

export default function SectionForm({ section }: { section?: any }) {
  const router = useRouter();
  const supabase = createClient();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const data = {
      title: formData.get("title"),
      order_index: parseInt(formData.get("order_index") as string),
      is_active: formData.get("is_active") === "true",
      type: formData.get("type") || "manual_custom",
    };

    try {
      // Check if order_index is already in use
      const { data: existingSections, error: fetchError } = await supabase
        .from("home_sections")
        .select("id")
        .eq("order_index", data.order_index);

      if (fetchError) throw fetchError;

      // Check if any of the existing sections have a different ID than the current one being edited
      const isDuplicate = existingSections?.some((s: any) => s.id !== section?.id);

      if (isDuplicate) {
        setError(`Order index ${data.order_index} is already in use. Please choose a unique order number.`);
        setLoading(false);
        return;
      }

      if (section?.id) {
        const { error: updateError } = await supabase
          .from("home_sections")
          .update(data)
          .eq("id", section.id);
        
        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase
          .from("home_sections")
          .insert(data);
        
        if (insertError) throw insertError;
      }

      router.push("/admin/sections");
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
          <label htmlFor="title" className="text-sm font-medium text-gray-700">Section Title <span className="text-red-500">*</span></label>
          <input 
            type="text" 
            id="title" 
            name="title" 
            required
            defaultValue={section?.title || ""} 
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand"
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="order_index" className="text-sm font-medium text-gray-700">Display order <span className="text-red-500">*</span></label>
          <input 
            type="number" 
            id="order_index" 
            name="order_index" 
            required
            defaultValue={section?.order_index || 10} 
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand"
          />
          <p className="text-xs text-gray-500">
            Lower numbers appear first. Values do not need to be consecutive (for example, order 15 sorts after 10).
          </p>
        </div>

        {/* Read-only field for built-in sections to explain what they are */}
        {section?.id && section.type !== 'manual_custom' && (
          <div className="p-3 bg-blue-50 border border-blue-100 rounded-md mt-4">
            <p className="text-xs text-blue-800 mb-1 font-bold">System Section</p>
            <p className="text-xs text-blue-600">
              This is a system section. You can rename it, hide it, or change its order. Content comes from books or from
              Genres / Authors / Publishers admin flags, depending on the section type.
            </p>
            <input type="hidden" name="type" value={section.type} />
          </div>
        )}

        {/* For new sections, force manual_custom */}
        {!section?.id && (
          <input type="hidden" name="type" value="manual_custom" />
        )}

        <div className="space-y-2 pt-2">
          <label className="flex items-center gap-2 cursor-pointer w-fit">
            <input 
              type="checkbox" 
              name="is_active" 
              value="true" 
              defaultChecked={section ? section.is_active : true}
              className="w-4 h-4 text-brand rounded border-gray-300 focus:ring-brand"
            />
            <span className="text-sm font-medium text-gray-700">Section is Visible on Home Page</span>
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
          {loading ? "Saving..." : section?.id ? "Update Section" : "Create Section"}
        </button>
      </div>
    </form>
  );
}
