"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/db/client";
import { Check, Search, Trash2, Upload, X } from "lucide-react";
import { COMMUNITY_LABELS, CommunityProfile, CommunityService } from "@/utils/community";
import { canSaveCommunityProfile } from "@/utils/communityProfileSaveSafety.mjs";
import CommunityServicesEditor from "@/components/CommunityServicesEditor";

type BookOption = { id: string; title: string };

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand";
const labelClass = "block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1.5";

export default function CommunityProfileForm({
  profile,
  initialBookIds = [],
  initialServices = [],
  bookLinksLoaded = true,
  servicesLoaded = true,
  dataLoadError = null,
}: {
  profile?: CommunityProfile;
  initialBookIds?: string[];
  initialServices?: CommunityService[];
  bookLinksLoaded?: boolean;
  servicesLoaded?: boolean;
  dataLoadError?: string | null;
}) {
  const router = useRouter();
  const supabase = createClient();

  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedLabels, setSelectedLabels] = useState<string[]>(
    profile?.role_labels || []
  );
  const [services, setServices] = useState<CommunityService[]>(initialServices);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(
    profile?.photo_url || null
  );

  const [allBooks, setAllBooks] = useState<BookOption[]>([]);
  const [bookSearch, setBookSearch] = useState("");
  const [selectedBookIds, setSelectedBookIds] = useState<string[]>(initialBookIds);
  const canSave = canSaveCommunityProfile(profile?.id, bookLinksLoaded, servicesLoaded);

  useEffect(() => {
    supabase
      .from("books")
      .select("id, title")
      .order("title", { ascending: true })
      .then(({ data }) => {
        if (data) setAllBooks(data as BookOption[]);
      });
  }, [supabase]);

  const toggleLabel = (label: string) => {
    setSelectedLabels((prev) =>
      prev.includes(label) ? prev.filter((l) => l !== label) : [...prev, label]
    );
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
    if (!canSave) {
      setError("This profile could not be saved because its existing books or services failed to load. Reload the page and try again.");
      return;
    }
    setLoading(true);
    setError(null);

    if (selectedLabels.length === 0) {
      setError("Please select at least one role label.");
      setLoading(false);
      return;
    }

    if (services.some((service) => !service.service_name.trim() || !service.description.trim() || !service.role_label || !selectedLabels.includes(service.role_label))) {
      setError("Complete the role, name and description for each service, or remove the incomplete entry.");
      setLoading(false);
      return;
    }

    const fd = new FormData(e.currentTarget);
    let photoUrl = ((fd.get("photo_url") as string) || "").trim() || null;

    try {
      if (photoFile) {
        const ext = photoFile.name.split(".").pop() || "jpg";
        const fileName = `community-${Math.random().toString(36).slice(2, 14)}.${ext}`;
        const { error: uploadErr } = await supabase.storage
          .from("community-photos")
          .upload(fileName, photoFile);
        if (uploadErr) throw uploadErr;
        const { data: pub } = supabase.storage
          .from("community-photos")
          .getPublicUrl(fileName);
        photoUrl = pub.publicUrl;
      }

      const rawOrder = ((fd.get("display_order") as string) || "").trim();
      const displayOrder = rawOrder === "" ? null : Number.parseInt(rawOrder, 10);
      if (rawOrder !== "" && (Number.isNaN(displayOrder) || (displayOrder as number) < 0)) {
        throw new Error("Display order must be a non-negative integer or left blank.");
      }

      const payload = {
        name: ((fd.get("name") as string) || "").trim(),
        role_labels: selectedLabels,
        bio: ((fd.get("bio") as string) || "").trim() || null,
        background: ((fd.get("background") as string) || "").trim() || null,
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
        submitter_email: ((fd.get("submitter_email") as string) || "").trim() || null,
        submitter_email_public: fd.get("submitter_email_public") === "on",
        is_booklu_affiliated: fd.get("is_booklu_affiliated") === "on",
        status: (fd.get("status") as string) || "approved",
        display_order: displayOrder,
      };

      const serviceRows = services
        .filter((service) => service.service_name.trim() && service.description.trim())
        .map((service) => ({
          role_label: service.role_label,
          service_name: service.service_name.trim(),
          description: service.description.trim(),
          pricing: service.pricing?.trim() || null,
          pricing_type: service.pricing_type || null,
          turnaround_time: service.turnaround_time?.trim() || null,
          requirements: service.requirements?.trim() || null,
          deliverables: service.deliverables?.trim() || null,
          notes: service.notes?.trim() || null,
        }));

      const { data: savedProfileId, error: saveError } = await supabase.rpc(
        "save_community_profile",
        {
          p_profile_id: profile?.id || null,
          p_profile: payload,
          p_book_ids: selectedBookIds,
          p_services: serviceRows,
        }
      );
      if (saveError) {
        throw new Error(saveError.message || "Could not save the community profile.");
      }
      if (!savedProfileId) throw new Error("The profile save did not return an ID.");

      router.push("/admin/community");
      router.refresh();
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : typeof err === "object" && err !== null && "message" in err
            ? String((err as { message: unknown }).message)
            : "Failed to save profile.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!profile?.id || !confirm("Delete this community profile permanently?")) return;
    setDeleting(true);
    const { error: delErr } = await supabase
      .from("community_profiles")
      .delete()
      .eq("id", profile.id);
    setDeleting(false);
    if (delErr) {
      setError(delErr.message);
      return;
    }
    router.push("/admin/community");
    router.refresh();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-3xl rounded-xl border border-gray-200 bg-white p-6 shadow-sm space-y-6"
    >
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {!canSave && (
        <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Existing profile relationships could not be loaded{dataLoadError ? `: ${dataLoadError}` : "."} Saving is disabled to protect the current book and service entries. Reload this page to retry.
        </div>
      )}

      {/* Role Labels */}
      <div>
        <span className={labelClass}>Role Labels *</span>
        <div className="flex flex-wrap gap-2">
          {COMMUNITY_LABELS.map((label) => {
            const active = selectedLabels.includes(label);
            return (
              <button
                key={label}
                type="button"
                onClick={() => toggleLabel(label)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  active
                    ? "bg-brand text-white border-brand"
                    : "bg-white text-gray-700 border-gray-300 hover:border-brand/60"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Name, Status, Order */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="sm:col-span-1">
          <label className={labelClass}>Name *</label>
          <input
            name="name"
            required
            defaultValue={profile?.name || ""}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Status</label>
          <select
            name="status"
            defaultValue={profile?.status || "approved"}
            className={inputClass}
          >
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
        <div>
          <label className={labelClass}>Display Order (blank = random)</label>
          <input
            name="display_order"
            type="number"
            min={0}
            placeholder="Random"
            defaultValue={
              profile?.display_order !== null && profile?.display_order !== undefined
                ? profile.display_order
                : ""
            }
            className={inputClass}
          />
        </div>
      </div>

      {/* Email & Photo */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>Submitter Email</label>
          <input
            name="submitter_email"
            type="email"
            defaultValue={profile?.submitter_email || ""}
            className={inputClass}
          />
          <label className="mt-3 flex items-start gap-2.5 text-xs leading-relaxed text-gray-600">
            <input
              name="submitter_email_public"
              type="checkbox"
              defaultChecked={profile?.submitter_email_public === true}
              className="mt-0.5 h-4 w-4 shrink-0 accent-brand"
            />
            <span>Display this email publicly on the profile. Enable only when the applicant has opted in.</span>
          </label>
          <label className="mt-3 flex items-start gap-2.5 text-sm font-medium text-[#641D35]">
            <input
              name="is_booklu_affiliated"
              type="checkbox"
              defaultChecked={profile?.is_booklu_affiliated === true}
              className="mt-0.5 h-4 w-4 shrink-0 accent-[#641D35]"
            />
            <span>Affiliated to Booklu</span>
          </label>
        </div>
        <div>
          <label className={labelClass}>Photo URL</label>
          <input
            name="photo_url"
            type="text"
            defaultValue={profile?.photo_url || ""}
            onChange={(e) => setPhotoPreview(e.target.value.trim() || null)}
            placeholder="https://... or /uploads/..."
            className={inputClass}
          />
        </div>
      </div>

      <div className="flex items-center gap-4">
        {photoPreview && (
          <img
            src={photoPreview}
            alt="Preview"
            className="w-16 h-16 rounded-lg object-cover border border-gray-200"
          />
        )}
        <label className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-3.5 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer">
          <Upload className="w-4 h-4 text-brand" />
          Upload Photo
          <input type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
        </label>
      </div>

      {/* Bio */}
      <div>
        <label className={labelClass}>Professional introduction</label>
        <textarea
          name="bio"
          rows={4}
          defaultValue={profile?.bio || ""}
          className={inputClass}
        />
      </div>

      <div>
        <label className={labelClass}>Background and experience</label>
        <textarea name="background" rows={4} defaultValue={profile?.background || ""} className={inputClass} />
      </div>

      <section className="space-y-4 border-t border-gray-100 pt-5">
        <div>
          <h2 className="font-lora text-lg font-bold text-gray-900">Services offered</h2>
          <p className="mt-1 text-xs text-gray-500">Edit, add or remove each structured service. Save the profile to publish approved changes.</p>
        </div>
        <CommunityServicesEditor services={services} onChange={setServices} roles={COMMUNITY_LABELS} defaultRole={selectedLabels[0] || ""} inputClassName={inputClass} />
      </section>

      {/* Social Links */}
      <div className="space-y-3 pt-2 border-t border-gray-100">
        <span className={labelClass}>Social Links</span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            name="instagram_url"
            type="url"
            placeholder="Instagram URL"
            defaultValue={profile?.instagram_url || ""}
            className={inputClass}
          />
          <input
            name="youtube_url"
            type="url"
            placeholder="YouTube URL"
            defaultValue={profile?.youtube_url || ""}
            className={inputClass}
          />
          <input
            name="twitter_url"
            type="url"
            placeholder="Twitter / X URL"
            defaultValue={profile?.twitter_url || ""}
            className={inputClass}
          />
          <input
            name="facebook_url"
            type="url"
            placeholder="Facebook URL"
            defaultValue={profile?.facebook_url || ""}
            className={inputClass}
          />
          <input
            name="website_url"
            type="url"
            placeholder="Website URL"
            defaultValue={profile?.website_url || ""}
            className={`${inputClass} sm:col-span-2`}
          />
        </div>
      </div>

      {/* Service Details */}
      <div className="space-y-4 pt-2 border-t border-gray-100">
        <span className={labelClass}>Legacy service details (existing profiles)</span>
        <div className="space-y-3">
          <div>
            <label className={labelClass}>Pricing</label>
            <textarea
              name="pricing"
              rows={2}
              defaultValue={profile?.pricing || ""}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Project Completion Time</label>
            <textarea
              name="completion_time"
              rows={2}
              defaultValue={profile?.completion_time || ""}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Revision Policy</label>
            <textarea
              name="revision_policy"
              rows={2}
              defaultValue={profile?.revision_policy || ""}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Final Deliverables</label>
            <textarea
              name="final_deliverables"
              rows={2}
              defaultValue={profile?.final_deliverables || ""}
              placeholder="e.g. Print-ready PDF, editable source files, final review, promotional posts, etc."
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Customer Requirements</label>
            <textarea
              name="customer_requirements"
              rows={2}
              defaultValue={profile?.customer_requirements || ""}
              placeholder="e.g. Manuscript file, book specifications, design references, book copy, project details, etc."
              className={inputClass}
            />
          </div>
        </div>
      </div>

      {/* Linked Books */}
      <div className="space-y-3 pt-2 border-t border-gray-100">
        <span className={labelClass}>Linked Books (Worked on)</span>
        {selectedBooks.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {selectedBooks.map((book) => (
              <span
                key={book.id}
                className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1 text-xs font-medium text-brand"
              >
                {book.title}
                <button
                  type="button"
                  onClick={() => toggleBook(book.id)}
                  aria-label={`Remove ${book.title}`}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
          </div>
        )}

        <div className="relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={bookSearch}
            onChange={(e) => setBookSearch(e.target.value)}
            placeholder="Search catalog books to link..."
            className={`${inputClass} pl-9`}
          />
        </div>

        <div className="max-h-44 overflow-y-auto rounded-lg border border-gray-200 divide-y divide-gray-100 bg-gray-50/50">
          {filteredBooks.map((book) => {
            const checked = selectedBookIds.includes(book.id);
            return (
              <button
                key={book.id}
                type="button"
                onClick={() => toggleBook(book.id)}
                className="w-full flex items-center justify-between px-3 py-2 text-left text-xs font-medium text-gray-800 hover:bg-white"
              >
                <span className="truncate">{book.title}</span>
                <span
                  className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                    checked ? "bg-brand border-brand text-white" : "border-gray-300 bg-white"
                  }`}
                >
                  {checked && <Check className="w-3 h-3" />}
                </span>
              </button>
            );
          })}
        </div>

        <div>
          <label className={labelClass}>Mentioned Books (from submission)</label>
          <textarea
            name="mentioned_books"
            rows={2}
            defaultValue={profile?.mentioned_books || ""}
            className={inputClass}
          />
        </div>
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-gray-100">
        {profile?.id ? (
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3.5 py-2 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
          >
            <Trash2 className="w-4 h-4" />
            {deleting ? "Deleting..." : "Delete"}
          </button>
        ) : (
          <div />
        )}
        <button
          type="submit"
          disabled={loading || !canSave}
          className="rounded-lg bg-brand px-6 py-2.5 text-sm font-medium text-white hover:bg-brand/90 disabled:opacity-60"
        >
          {loading ? "Saving..." : profile?.id ? "Save Changes" : "Create Profile"}
        </button>
      </div>
    </form>
  );
}
