"use client";

import { useState } from "react";
import { createClient } from "@/utils/db/client";
import { useRouter } from "next/navigation";

export default function ReportIssueForm({ bookId }: { bookId: string }) {
  const supabase = createClient();
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formEl = e.currentTarget;
    setError(null);
    setIsSuccess(false);
    setIsPending(true);

    const formData = new FormData(formEl);
    const issueType = (formData.get("issue_type") as string)?.trim();
    const submitterEmail = (formData.get("submitter_email") as string)?.trim();

    if (!issueType || !submitterEmail) {
      setError("Issue type and email are required.");
      setIsPending(false);
      return;
    }

    const payload = {
      book_id: bookId,
      issue_type: issueType,
      details: ((formData.get("details") as string) || "").trim() || null,
      submitter_name: ((formData.get("submitter_name") as string) || "").trim() || null,
      submitter_email: submitterEmail,
    };

    const { error: insertError } = await supabase.from("book_issue_reports").insert(payload);
    setIsPending(false);

    if (insertError) {
      setError(insertError.message);
      return;
    }

    formEl.reset();
    setIsSuccess(true);
    router.push(`/book/${bookId}`);
    router.refresh();
    window.location.href = `/book/${bookId}`;
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-sm">
          {error}
        </div>
      )}
      {isSuccess && (
        <div className="bg-green-50 border border-green-200 text-green-700 p-3 rounded-lg text-sm">
          Report submitted. Thanks for helping us improve this listing.
        </div>
      )}

      <div>
        <label className="text-sm font-bold text-foreground block mb-2">What is missing or incorrect?</label>
        <select
          name="issue_type"
          required
          className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:outline-none focus:ring-1 focus:ring-[#8A3B43] focus:border-[#8A3B43] bg-white"
        >
          <option value="">Select issue type</option>
          <option>Incorrect Title</option>
          <option>Incorrect Author</option>
          <option>Missing/Incorrect Publication House</option>
          <option>Missing/Incorrect Description</option>
          <option>Missing/Incorrect Plot</option>
          <option>Update Genre</option>
          <option>Submit Latest News &amp; Announcement</option>
          <option>Broken Buy Now Links</option>
          <option>Submit New Buy Now Link</option>
          <option>Others</option>
        </select>
      </div>

      <div>
        <label className="text-sm font-bold text-foreground block mb-2">Additional Details</label>
        <textarea
          name="details"
          rows={4}
          placeholder="Please provide the correct information if you have it..."
          className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:outline-none focus:ring-1 focus:ring-[#8A3B43] focus:border-[#8A3B43]"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="text-sm font-bold text-foreground block mb-2">Your Name (optional)</label>
          <input
            name="submitter_name"
            type="text"
            className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:outline-none focus:ring-1 focus:ring-[#8A3B43] focus:border-[#8A3B43]"
          />
        </div>
        <div>
          <label className="text-sm font-bold text-foreground block mb-2">Email <span className="text-brand">*</span></label>
          <input
            name="submitter_email"
            type="email"
            required
            className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:outline-none focus:ring-1 focus:ring-[#8A3B43] focus:border-[#8A3B43]"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="bg-[#8A3B43] text-white px-6 py-2.5 rounded-lg text-sm font-bold shadow-sm hover:bg-[#8A3B43]/90 transition-colors w-full sm:w-auto disabled:opacity-60"
      >
        {isPending ? "Submitting..." : "Submit Update"}
      </button>
    </form>
  );
}
