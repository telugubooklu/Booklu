"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/utils/db/client";
import { Plus, Trash2, Upload } from "lucide-react";

type BuyLinkRow = { url: string; label: string };

const inputClass =
  "w-full border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand text-foreground placeholder:text-muted bg-white shadow-sm";
const labelClass = "text-sm font-medium text-foreground mb-1.5 block";

export default function SubmitBookForm() {
  const supabase = createClient();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [buyLinks, setBuyLinks] = useState<BuyLinkRow[]>([{ url: "", label: "Buy now" }]);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUserId(user?.id ?? null);
    });
  }, [supabase.auth]);

  const handleCoverChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      const file = e.target.files[0];
      setCoverFile(file);
      setCoverPreview(URL.createObjectURL(file));
    }
  };

  const addBuyLink = () => setBuyLinks([...buyLinks, { url: "", label: "Buy now" }]);
  const removeBuyLink = (i: number) => setBuyLinks(buyLinks.filter((_, idx) => idx !== i));
  const updateBuyLink = (i: number, field: keyof BuyLinkRow, value: string) => {
    const next = [...buyLinks];
    next[i] = { ...next[i], [field]: value };
    setBuyLinks(next);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const form = e.currentTarget;
    const fd = new FormData(form);

    const title = (fd.get("title") as string)?.trim();
    const submitterEmail = (fd.get("submitter_email") as string)?.trim();
    if (!title || !submitterEmail) {
      setError("Title and your email are required.");
      setLoading(false);
      return;
    }

    const genresRaw = (fd.get("genre") as string)?.trim();
    const genreArray = genresRaw
      ? genresRaw.split(",").map((g) => g.trim()).filter(Boolean)
      : [];

    const releaseYearRaw = (fd.get("release_year") as string)?.trim();
    const pagesRaw = (fd.get("pages") as string)?.trim();

    let coverUrl = ((fd.get("cover_image_url") as string) || "").trim() || null;

    try {
      if (coverFile && userId) {
        const ext = coverFile.name.split(".").pop() || "jpg";
        const fileName = `submission-${Math.random().toString(36).slice(2, 14)}.${ext}`;
        const { error: upErr } = await supabase.storage.from("book-covers").upload(fileName, coverFile);
        if (upErr) throw upErr;
        const { data: pub } = supabase.storage.from("book-covers").getPublicUrl(fileName);
        coverUrl = pub.publicUrl;
      } else if (coverFile && !userId) {
        throw new Error("Sign in to upload a cover image, or paste a cover image URL instead.");
      }

      const validBuyLinks = buyLinks.filter((l) => l.url.trim() !== "");

      const row = {
        title,
        author_name: ((fd.get("author_name") as string) || "").trim() || null,
        publisher_name: ((fd.get("publisher_name") as string) || "").trim() || null,
        description: ((fd.get("description") as string) || "").trim() || null,
        plot: ((fd.get("plot") as string) || "").trim() || null,
        genre: genreArray.length ? genreArray : null,
        language: ((fd.get("language") as string) || "").trim() || "Telugu",
        release_year: releaseYearRaw ? parseInt(releaseYearRaw, 10) : null,
        pages: pagesRaw ? parseInt(pagesRaw, 10) : null,
        cover_image_url: coverUrl,
        buy_links: validBuyLinks,
        additional_notes: ((fd.get("additional_notes") as string) || "").trim() || null,
        submitter_name: ((fd.get("submitter_name") as string) || "").trim() || null,
        submitter_email: submitterEmail,
        submitter_user_id: userId,
      };

      const res = await fetch("/api/book-submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(row),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          typeof payload?.error === "string"
            ? payload.error
            : "Something went wrong. Please try again."
        );
      }

      setDone(true);
      form.reset();
      setBuyLinks([{ url: "", label: "Buy now" }]);
      setCoverFile(null);
      setCoverPreview(null);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : typeof err === "object" &&
              err !== null &&
              "message" in err &&
              typeof (err as { message: unknown }).message === "string"
            ? (err as { message: string }).message
            : "Something went wrong. Please try again.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-8 md:p-10 shadow-sm text-center">
        <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-brand/10 text-brand mb-4">
          <span className="font-lora text-2xl font-bold">✓</span>
        </div>
        <h2 className="font-lora text-2xl font-bold text-foreground mb-2">Thank you</h2>
        <p className="text-muted max-w-md mx-auto leading-relaxed">
          Your book details were sent to our team. We review submissions regularly and may reach out if we need anything else.
        </p>
        <button
          type="button"
          onClick={() => setDone(false)}
          className="mt-8 bg-brand text-white px-8 py-2.5 rounded-full font-semibold hover:bg-brand/90 transition-colors shadow-sm"
        >
          Submit another book
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-10">
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>
      )}

      <section className="rounded-2xl border border-gray-200 bg-white p-6 md:p-8 shadow-sm space-y-5">
        <div>
          <h2 className="font-lora text-xl font-bold text-foreground">Book details</h2>
          <p className="text-sm text-muted mt-1">Tell us as much as you can so we can list the book accurately.</p>
        </div>

        <div>
          <label htmlFor="title" className={labelClass}>
            Title <span className="text-brand">*</span>
          </label>
          <input id="title" name="title" required className={inputClass} placeholder="Book title" />
        </div>

        <div className="grid md:grid-cols-2 gap-5">
          <div>
            <label htmlFor="author_name" className={labelClass}>Author name</label>
            <input id="author_name" name="author_name" className={inputClass} placeholder="As it appears on the cover" />
          </div>
          <div>
            <label htmlFor="publisher_name" className={labelClass}>Publisher</label>
            <input id="publisher_name" name="publisher_name" className={inputClass} placeholder="Publishing house or imprint" />
          </div>
        </div>

        <div>
          <label htmlFor="description" className={labelClass}>Description / summary</label>
          <textarea
            id="description"
            name="description"
            rows={4}
            className={`${inputClass} resize-y min-h-[100px]`}
            placeholder="Back-cover style summary or why readers love this book"
          />
        </div>

        <div>
          <label htmlFor="plot" className={labelClass}>Plot / synopsis (optional)</label>
          <textarea
            id="plot"
            name="plot"
            rows={4}
            className={`${inputClass} resize-y min-h-[100px]`}
            placeholder="Longer synopsis if you have one"
          />
        </div>

        <div>
          <label htmlFor="genre" className={labelClass}>Genres</label>
          <input
            id="genre"
            name="genre"
            className={inputClass}
            placeholder="Comma-separated, e.g. Fiction, Historical, Poetry"
          />
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          <div>
            <label htmlFor="language" className={labelClass}>Language</label>
            <select id="language" name="language" className={inputClass} defaultValue="Telugu">
              <option value="Telugu">Telugu</option>
              <option value="English">English</option>
              <option value="Hindi">Hindi</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label htmlFor="release_year" className={labelClass}>Release year</label>
            <input id="release_year" name="release_year" type="number" className={inputClass} placeholder="e.g. 2024" min={1000} max={2100} />
          </div>
          <div>
            <label htmlFor="pages" className={labelClass}>Pages</label>
            <input id="pages" name="pages" type="number" className={inputClass} placeholder="Approx." min={1} />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-6 md:p-8 shadow-sm space-y-5">
        <h2 className="font-lora text-xl font-bold text-foreground">Cover &amp; links</h2>

        <div className="grid md:grid-cols-2 gap-8">
          <div className="space-y-4">
            <label className={labelClass}>Cover preview</label>
            <div className="aspect-[2/3] max-w-[200px] rounded-xl border-2 border-dashed border-gray-200 bg-[#EAE5DF] overflow-hidden flex items-center justify-center">
              {coverPreview ? (
                <img src={coverPreview} alt="" className="w-full h-full object-cover" />
              ) : (
                <span className="text-sm text-muted px-4 text-center">No image yet</span>
              )}
            </div>
            <div>
              <label htmlFor="cover_image_url" className={labelClass}>Cover image URL</label>
              <input
                id="cover_image_url"
                name="cover_image_url"
                type="text"
                className={inputClass}
                placeholder="https://…"
              />
            </div>
            {userId ? (
              <div>
                <label className={`${labelClass} flex items-center gap-2`}>
                  <Upload className="w-4 h-4 text-brand" />
                  Or upload a file (signed in)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleCoverChange}
                  className="text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-brand file:px-3 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-brand/90"
                />
              </div>
            ) : (
              <p className="text-xs text-muted leading-relaxed">
                <a href="/login" className="text-brand font-medium hover:underline">Sign in</a> to upload a cover file; otherwise paste a public image URL.
              </p>
            )}
          </div>

          <div className="space-y-3">
            <label className={labelClass}>Where to buy (optional)</label>
            {buyLinks.map((link, i) => (
              <div key={i} className="flex flex-col sm:flex-row gap-2">
                <input
                  value={link.label}
                  onChange={(ev) => updateBuyLink(i, "label", ev.target.value)}
                  className={`${inputClass} sm:w-36`}
                  placeholder="Label"
                  aria-label={`Buy link label ${i + 1}`}
                />
                <input
                  value={link.url}
                  onChange={(ev) => updateBuyLink(i, "url", ev.target.value)}
                  className={`${inputClass} flex-1`}
                  placeholder="https://…"
                  type="url"
                  aria-label={`Buy link URL ${i + 1}`}
                />
                {buyLinks.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeBuyLink(i)}
                    className="shrink-0 p-3 rounded-xl border border-gray-200 text-muted hover:text-red-600 hover:border-red-200 transition-colors"
                    aria-label="Remove link"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={addBuyLink}
              className="inline-flex items-center gap-2 text-sm font-medium text-brand hover:text-brand/80"
            >
              <Plus className="w-4 h-4" />
              Add another link
            </button>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-6 md:p-8 shadow-sm space-y-5">
        <h2 className="font-lora text-xl font-bold text-foreground">Your contact</h2>
        <p className="text-sm text-muted">We only use this to follow up about this submission.</p>
        <div className="grid md:grid-cols-2 gap-5">
          <div>
            <label htmlFor="submitter_name" className={labelClass}>Your name</label>
            <input id="submitter_name" name="submitter_name" className={inputClass} placeholder="Optional" />
          </div>
          <div>
            <label htmlFor="submitter_email" className={labelClass}>
              Email <span className="text-brand">*</span>
            </label>
            <input id="submitter_email" name="submitter_email" type="email" required className={inputClass} placeholder="you@example.com" />
          </div>
        </div>
        <div>
          <label htmlFor="additional_notes" className={labelClass}>Anything else?</label>
          <textarea
            id="additional_notes"
            name="additional_notes"
            rows={3}
            className={`${inputClass} resize-y`}
            placeholder="ISBN, edition, translation notes, links to reviews…"
          />
        </div>
      </section>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-2">
        <p className="text-xs text-muted max-w-xl leading-relaxed">
          Submissions are reviewed before they appear on Booklu. We may edit metadata for consistency with the rest of the catalog.
        </p>
        <button
          type="submit"
          disabled={loading}
          className="shrink-0 bg-brand text-white px-10 py-3 rounded-full font-bold hover:bg-brand/90 transition-colors shadow-sm disabled:opacity-60 disabled:pointer-events-none"
        >
          {loading ? "Sending…" : "Submit book"}
        </button>
      </div>
    </form>
  );
}
