"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/utils/db/client";
import { Check, Search, Upload, X } from "lucide-react";
import { COMMUNITY_LABELS, CommunityLabel, CommunityService } from "@/utils/community";
import CommunityApplicationServicesEditor from "@/components/CommunityApplicationServicesEditor";
import { toggleApplicationRole } from "@/utils/communityApplicationServices.mjs";

type BookOption = {
  id: string;
  title: string;
};

const inputClass =
  "w-full border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand text-foreground placeholder:text-muted bg-white shadow-sm";
const labelClass = "text-sm font-medium text-foreground mb-1.5 block";

export default function CommunityApplyForm() {
  const supabase = createClient();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  const [selectedLabels, setSelectedLabels] = useState<CommunityLabel[]>([]);
  const [services, setServices] = useState<CommunityService[]>([]);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const [allBooks, setAllBooks] = useState<BookOption[]>([]);
  const [bookSearch, setBookSearch] = useState("");
  const [selectedBookIds, setSelectedBookIds] = useState<string[]>([]);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUserId(user?.id ?? null);
    });
    supabase
      .from("books")
      .select("id, title")
      .order("title", { ascending: true })
      .then(({ data }) => {
        if (data) setAllBooks(data as BookOption[]);
      });
  }, [supabase]);

  const toggleLabel = (label: CommunityLabel) => {
    const next = toggleApplicationRole(selectedLabels, services, label);
    setSelectedLabels(next.selectedRoles);
    setServices(next.services);
  };

  const toggleBook = (bookId: string) => {
    setSelectedBookIds((prev) =>
      prev.includes(bookId) ? prev.filter((id) => id !== bookId) : [...prev, bookId]
    );
  };

  const filteredBooks = useMemo(() => {
    const q = bookSearch.trim().toLowerCase();
    if (!q) return allBooks.slice(0, 20);
    return allBooks.filter((b) => b.title.toLowerCase().includes(q)).slice(0, 25);
  }, [allBooks, bookSearch]);

  const selectedBooks = useMemo(
    () => allBooks.filter((b) => selectedBookIds.includes(b.id)),
    [allBooks, selectedBookIds]
  );

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      const file = e.target.files[0];
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const form = e.currentTarget;
    const fd = new FormData(form);

    const name = (fd.get("name") as string)?.trim();
    const submitterEmail = (fd.get("submitter_email") as string)?.trim();

    if (!name || !submitterEmail) {
      setError("Name and email are required.");
      setLoading(false);
      return;
    }

    if (selectedLabels.length === 0) {
      setError("Please select at least one role label.");
      setLoading(false);
      return;
    }

    if (services.length === 0 || services.some((service) => !service.service_name.trim() || !service.description.trim() || !service.role_label || !selectedLabels.includes(service.role_label as CommunityLabel))) {
      setError("Add at least one service and complete its role, name and description.");
      setLoading(false);
      return;
    }

    let photoUrl = ((fd.get("photo_url") as string) || "").trim() || null;

    try {
      if (photoFile && userId) {
        const ext = photoFile.name.split(".").pop() || "jpg";
        const fileName = `community-${Math.random().toString(36).slice(2, 14)}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("community-photos")
          .upload(fileName, photoFile);
        if (upErr) throw upErr;
        const { data: pub } = supabase.storage
          .from("community-photos")
          .getPublicUrl(fileName);
        photoUrl = pub.publicUrl;
      } else if (photoFile && !userId) {
        throw new Error(
          "Sign in to upload a profile photo, or paste a photo URL instead."
        );
      }

      const res = await fetch("/api/community/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          role_labels: selectedLabels,
          bio: ((fd.get("bio") as string) || "").trim() || null,
          background: ((fd.get("background") as string) || "").trim() || null,
          services: services.map((service) => ({
            ...service,
            service_name: service.service_name.trim(),
            description: service.description.trim(),
            role_label: service.role_label,
          })),
          photo_url: photoUrl,
          instagram_url: ((fd.get("instagram_url") as string) || "").trim() || null,
          youtube_url: ((fd.get("youtube_url") as string) || "").trim() || null,
          twitter_url: ((fd.get("twitter_url") as string) || "").trim() || null,
          facebook_url: ((fd.get("facebook_url") as string) || "").trim() || null,
          website_url: ((fd.get("website_url") as string) || "").trim() || null,
          mentioned_books: ((fd.get("mentioned_books") as string) || "").trim() || null,
          pricing: ((fd.get("pricing") as string) || "").trim() || null,
          completion_time: ((fd.get("completion_time") as string) || "").trim() || null,
          revision_policy: ((fd.get("revision_policy") as string) || "").trim() || null,
          final_deliverables: ((fd.get("final_deliverables") as string) || "").trim() || null,
          customer_requirements: ((fd.get("customer_requirements") as string) || "").trim() || null,
          submitter_email: submitterEmail,
          submitter_email_public: fd.get("submitter_email_public") === "on",
          book_ids: selectedBookIds,
        }),
      });

      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          typeof payload?.error === "string"
            ? payload.error
            : "Could not submit profile."
        );
      }

      setDone(true);
      form.reset();
      setSelectedLabels([]);
      setServices([]);
      setSelectedBookIds([]);
      setPhotoFile(null);
      setPhotoPreview(null);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : typeof err === "object" &&
              err !== null &&
              "message" in err &&
              typeof (err as { message: unknown }).message === "string"
            ? (err as { message: string }).message
            : "Could not submit profile.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <div className="bg-white border border-gray-200 rounded-2xl p-8 md:p-10 shadow-sm text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-green-100 text-green-700 flex items-center justify-center mx-auto">
          <Check className="w-6 h-6" />
        </div>
        <h2 className="font-lora text-2xl font-bold text-foreground">
          Profile submitted for review
        </h2>
        <p className="text-sm text-muted max-w-md mx-auto">
          Thank you! Our team will review your submission in the admin panel. Once approved, your community profile page will be live on Booklu.
        </p>
        <button
          type="button"
          onClick={() => {
            setDone(false);
            setSelectedLabels([]);
            setPhotoFile(null);
            setPhotoPreview(null);
            setSelectedBookIds([]);
            setBookSearch("");
          }}
          className="inline-flex items-center justify-center bg-brand text-white px-6 py-2.5 rounded-xl text-sm font-medium hover:bg-brand/90 transition-colors"
        >
          Submit another profile
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-gray-200 rounded-2xl p-6 md:p-8 shadow-sm space-y-6"
    >
      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Role Labels */}
      <div>
        <span className={labelClass}>
          Services you offer <span className="text-red-500">*</span>
        </span>
        <p className="text-xs text-muted mb-3">
          Select every service role you offer. Each selected role has its own details below.
        </p>
        <div className="flex flex-wrap gap-2">
          {COMMUNITY_LABELS.map((label) => {
            const active = selectedLabels.includes(label);
            return (
              <button
                key={label}
                type="button"
                onClick={() => toggleLabel(label)}
                className={`px-3.5 py-2 rounded-full text-xs sm:text-sm font-medium border transition-colors ${
                  active
                    ? "bg-brand text-white border-brand shadow-sm"
                    : "bg-white text-foreground border-gray-300 hover:border-brand/60 hover:bg-brand/5"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Name & Email */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="name" className={labelClass}>
            Full Name <span className="text-red-500">*</span>
          </label>
          <input
            id="name"
            name="name"
            type="text"
            required
            placeholder="Your name or studio name"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="submitter_email" className={labelClass}>
            Email <span className="text-red-500">*</span>
          </label>
          <input
            id="submitter_email"
            name="submitter_email"
            type="email"
            required
            placeholder="you@example.com"
            className={inputClass}
          />
          <label className="mt-3 flex items-start gap-2.5 text-xs leading-relaxed text-muted">
            <input
              name="submitter_email_public"
              type="checkbox"
              className="mt-0.5 h-4 w-4 shrink-0 accent-brand"
            />
            <span>
              <strong className="font-semibold text-foreground">Show my email on my public Booklu profile.</strong>{" "}
              Leave this unchecked to keep it private. You can ask the Booklu team to change this later.
            </span>
          </label>
        </div>
      </div>

      <section className="space-y-4 border-t border-gray-100 pt-6">
        <div>
          <h2 className="font-lora text-xl font-bold text-foreground">About</h2>
          <p className="mt-1 text-sm text-muted">Introduce yourself and share the experience you bring to your work.</p>
        </div>
        <div>
          <label htmlFor="bio" className={labelClass}>Professional introduction</label>
          <textarea id="bio" name="bio" rows={4} placeholder="Introduce your work and the kind of book projects you support..." className={inputClass} />
        </div>
        <div>
          <label htmlFor="background" className={labelClass}>Background and experience</label>
          <textarea id="background" name="background" rows={4} placeholder="Share relevant experience, training, languages, or your approach to working with books..." className={inputClass} />
        </div>
      </section>

      <section className="space-y-4 border-t border-gray-100 pt-6">
        <div>
          <h2 className="font-lora text-xl font-bold text-foreground">Services offered</h2>
          <p className="mt-1 text-sm text-muted">Describe each service separately. Your application will be reviewed by the Booklu team before publication.</p>
        </div>
        <CommunityApplicationServicesEditor services={services} onChange={setServices} roles={selectedLabels} />
      </section>

      <section className="space-y-4 border-t border-gray-100 pt-6">
        <div>
          <h2 className="font-lora text-lg font-bold text-foreground">General service information</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted">Optional details that apply across your services. Add service-specific details above when they differ.</p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div><label htmlFor="pricing" className={labelClass}>General pricing or quote information</label><textarea id="pricing" name="pricing" rows={2} className={inputClass} /></div>
          <div><label htmlFor="completion_time" className={labelClass}>General turnaround information</label><textarea id="completion_time" name="completion_time" rows={2} className={inputClass} /></div>
          <div><label htmlFor="revision_policy" className={labelClass}>Revision policy</label><textarea id="revision_policy" name="revision_policy" rows={2} className={inputClass} /></div>
          <div><label htmlFor="final_deliverables" className={labelClass}>General deliverables</label><textarea id="final_deliverables" name="final_deliverables" rows={2} className={inputClass} /></div>
          <div className="sm:col-span-2"><label htmlFor="customer_requirements" className={labelClass}>General client requirements</label><textarea id="customer_requirements" name="customer_requirements" rows={2} className={inputClass} /></div>
        </div>
      </section>

      {/* Photo */}
      <div className="space-y-3">
        <span className={labelClass}>Profile Photo</span>
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
          {photoPreview && (
            <div className="w-20 h-20 rounded-xl overflow-hidden border border-gray-200 shrink-0 bg-gray-100">
              <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
            </div>
          )}
          <div className="flex-1 w-full space-y-2">
            {userId ? (
              <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-300 text-sm font-medium text-foreground hover:bg-gray-50 cursor-pointer">
                <Upload className="w-4 h-4 text-brand" />
                Upload Photo
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
              </label>
            ) : (
              <p className="text-xs text-muted">
                Sign in to upload a photo directly, or paste an image URL below.
              </p>
            )}
            <input
              name="photo_url"
              type="text"
              placeholder="Or paste profile photo URL (https://...)"
              className={inputClass}
            />
          </div>
        </div>
      </div>

      {/* Social Links */}
      <div className="space-y-3 pt-2 border-t border-gray-100">
        <span className={labelClass}>Social Links</span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            name="instagram_url"
            type="url"
            placeholder="Instagram URL"
            className={inputClass}
          />
          <input
            name="youtube_url"
            type="url"
            placeholder="YouTube URL"
            className={inputClass}
          />
          <input
            name="twitter_url"
            type="url"
            placeholder="Twitter / X URL"
            className={inputClass}
          />
          <input
            name="facebook_url"
            type="url"
            placeholder="Facebook URL"
            className={inputClass}
          />
          <input
            name="website_url"
            type="url"
            placeholder="Website / Portfolio URL"
            className={`${inputClass} sm:col-span-2`}
          />
        </div>
      </div>

      {/* Books Worked On */}
      <div className="space-y-3 pt-2 border-t border-gray-100">
        <span className={labelClass}>Books You Worked On</span>
        <p className="text-xs text-muted">
          Search and link books already on Booklu, and/or mention book names below.
        </p>

        {selectedBooks.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {selectedBooks.map((book) => (
              <span
                key={book.id}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand/10 text-brand text-xs font-medium"
              >
                {book.title}
                <button
                  type="button"
                  onClick={() => toggleBook(book.id)}
                  className="hover:text-brand/70"
                  aria-label={`Remove ${book.title}`}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
          </div>
        )}

        <div className="relative">
          <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={bookSearch}
            onChange={(e) => setBookSearch(e.target.value)}
            placeholder="Search Booklu catalog by book title..."
            className={`${inputClass} pl-10`}
          />
        </div>

        <div className="max-h-44 overflow-y-auto border border-gray-200 rounded-xl divide-y divide-gray-100 bg-gray-50/50">
          {filteredBooks.length === 0 ? (
            <p className="p-3 text-xs text-muted text-center">No matching books found.</p>
          ) : (
            filteredBooks.map((book) => {
              const checked = selectedBookIds.includes(book.id);
              return (
                <button
                  key={book.id}
                  type="button"
                  onClick={() => toggleBook(book.id)}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 text-left text-xs sm:text-sm hover:bg-white transition-colors"
                >
                  <span className="truncate font-medium text-foreground">{book.title}</span>
                  <span
                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                      checked
                        ? "bg-brand border-brand text-white"
                        : "border-gray-300 bg-white"
                    }`}
                  >
                    {checked && <Check className="w-3.5 h-3.5" />}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div>
          <label htmlFor="mentioned_books" className={labelClass}>
            Mention Book Names (optional)
          </label>
          <textarea
            id="mentioned_books"
            name="mentioned_books"
            rows={2}
            placeholder="List any book titles you worked on (especially if not listed above)..."
            className={inputClass}
          />
        </div>
      </div>

      <div className="pt-2">
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-brand text-white font-medium py-3.5 rounded-xl hover:bg-brand/90 transition-colors shadow-sm disabled:opacity-60"
        >
          {loading ? "Submitting..." : "Submit Profile for Approval"}
        </button>
      </div>
    </form>
  );
}
