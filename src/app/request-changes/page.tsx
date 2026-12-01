"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/utils/db/client";

function RequestChangesContent() {
  const searchParams = useSearchParams();
  const title = searchParams.get("title");
  const author = searchParams.get("author");
  const supabase = createClient();
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formEl = e.currentTarget;
    setIsPending(true);
    setError(null);
    setIsSuccess(false);

    const formData = new FormData(formEl);
    const details = (formData.get("details") as string)?.trim();
    const submitterEmail = (formData.get("submitter_email") as string)?.trim();

    if (!details || !submitterEmail) {
      setError("Please provide details and your email.");
      setIsPending(false);
      return;
    }

    const payload = {
      book_title: title || null,
      book_author: author || null,
      details,
      submitter_name: ((formData.get("submitter_name") as string) || "").trim() || null,
      submitter_email: submitterEmail,
    };

    const { error: insertError } = await supabase.from("request_change_tickets").insert(payload);
    setIsPending(false);

    if (insertError) {
      setError(insertError.message);
      return;
    }

    formEl.reset();
    setIsSuccess(true);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-8 py-8 md:py-12 w-full flex flex-col items-center">
      
      {/* Book Info Section - Only show if title/author are provided */}
      {(title || author) && (
        <div className="w-full flex items-start gap-6 mb-10">
          {/* Book Cover Placeholder */}
          <div className="w-24 md:w-32 aspect-[2/3] bg-gray-300 rounded-lg shadow-sm flex-shrink-0 border border-gray-200"></div>
          
          {/* Book Details */}
          <div className="flex flex-col">
            <h1 className="font-bold text-2xl md:text-3xl text-foreground mb-1">{title || "Unknown Title"}</h1>
            <h2 className="text-lg md:text-xl font-bold text-foreground mb-2">{author || "Unknown Author"}</h2>
            <p className="text-sm text-muted mb-2">2022 | 456 Pages | English</p>
            <p className="text-sm font-bold text-foreground">Penguin House Publication</p>
          </div>
        </div>
      )}

      {/* Form Section */}
      <div className="w-full">
        <h2 className="font-bold text-2xl text-foreground mb-4">Feedback</h2>
        
        <form onSubmit={handleSubmit} className="w-full space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}
          {isSuccess && (
            <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm">
              Your request has been submitted. We will review it and get back to you if needed.
            </div>
          )}
          {/* Top Note Box */}
          <div className="bg-transparent border border-gray-300 rounded-lg p-5 shadow-sm">
            <p className="text-sm text-foreground leading-relaxed">
              Share your ideas for new features or report any issues you find on the website. If this feedback is about a specific book, include as many details as possible so we can investigate quickly.
            </p>
          </div>

          {/* Main Form Box */}
          <div className="bg-transparent border border-gray-300 rounded-lg p-5 shadow-sm flex flex-col gap-4">
            <p className="text-sm text-foreground">
              Note: We review every submission. For complex requests, there may be a response delay.
            </p>
            
            <textarea 
              name="details"
              required
              className="w-full bg-transparent border border-gray-300 rounded-lg p-3 h-32 focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand"
            />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-foreground mb-1 block">Your Name (optional):</label>
                <input
                  name="submitter_name"
                  type="text"
                  className="w-full bg-transparent border border-gray-300 rounded-lg p-3 focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand"
                />
              </div>
              <div>
                <label className="text-sm text-foreground mb-1 block">Email: <span className="text-brand">*</span></label>
                <input
                  name="submitter_email"
                  type="email"
                  required
                  className="w-full bg-transparent border border-gray-300 rounded-lg p-3 focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand"
                />
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex justify-center mt-8">
            <button 
              type="submit"
              disabled={isPending}
              className="bg-brand text-white px-10 py-2 rounded-md font-bold hover:bg-brand/90 transition-colors shadow-sm"
            >
              {isPending ? "Submitting..." : "Submit"}
            </button>
          </div>
        </form>
      </div>

    </div>
  );
}

export default function RequestChangesPage() {
  return (
    <main className="flex-grow flex flex-col bg-background">
      <Suspense fallback={<div className="p-8 text-center">Loading...</div>}>
        <RequestChangesContent />
      </Suspense>
    </main>
  );
}
