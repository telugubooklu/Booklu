"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/db/client";
import { Plus, Trash2, Upload, ArrowUp, ArrowDown } from "lucide-react";

export default function BookForm({ 
  book, 
  authors, 
  publishers,
  customSections = [],
  initialSelectedSections = [],
  initialNewsItems = [],
  initialAuthorIds = [],
}: { 
  book?: any, 
  authors: any[], 
  publishers: any[],
  customSections?: any[],
  initialSelectedSections?: string[],
  initialNewsItems?: { id?: string; title: string | null; body: string; source_url?: string | null; sort_order?: number }[],
  initialAuthorIds?: string[],
}) {
  const router = useRouter();
  const supabase = createClient();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize buyLinks from existing book data
  const [buyLinks, setBuyLinks] = useState<{url: string, label: string}[]>(
    book?.buy_links || (book?.buy_link ? [{ url: book.buy_link, label: "Buy now" }] : [])
  );

  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(book?.cover_image_url || null);

  const [selectedSections, setSelectedSections] = useState<string[]>(initialSelectedSections);

  const [authorIds, setAuthorIds] = useState<string[]>(
    initialAuthorIds.length > 0 ? initialAuthorIds : (book?.author_id ? [book.author_id] : [""])
  );

  const addAuthor = () => setAuthorIds([...authorIds, ""]);
  const removeAuthor = (index: number) => setAuthorIds(authorIds.filter((_, i) => i !== index));
  const updateAuthor = (index: number, value: string) => {
    const next = [...authorIds];
    next[index] = value;
    setAuthorIds(next);
  };

  const formatDefault =
    Array.isArray(book?.available_formats) ? book.available_formats : [];

  const [newsItems, setNewsItems] = useState<{ title: string; body: string; source_url?: string }[]>(
    initialNewsItems && initialNewsItems.length > 0
      ? initialNewsItems.map((n) => ({
          title: (n.title || "").trim(),
          body: (n.body || "").trim(),
          source_url: (n.source_url || "").trim(),
        }))
      : []
  );

  const addNewsItem = () => {
    setNewsItems([...newsItems, { title: "", body: "", source_url: "" }]);
  };

  const removeNewsItem = (index: number) => {
    setNewsItems(newsItems.filter((_, i) => i !== index));
  };

  const updateNewsItem = (index: number, field: "title" | "body" | "source_url", value: string) => {
    const next = [...newsItems];
    next[index] = { ...next[index], [field]: value };
    setNewsItems(next);
  };

  const moveNewsItem = (index: number, direction: -1 | 1) => {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= newsItems.length) return;
    const next = [...newsItems];
    [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
    setNewsItems(next);
  };

  const toggleSection = (sectionId: string) => {
    setSelectedSections(prev => 
      prev.includes(sectionId) 
        ? prev.filter(id => id !== sectionId)
        : [...prev, sectionId]
    );
  };

  const handleCoverChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setCoverFile(file);
      setCoverPreview(URL.createObjectURL(file));
    }
  };

  const addBuyLink = () => {
    setBuyLinks([...buyLinks, { url: "", label: "Buy now" }]);
  };

  const removeBuyLink = (index: number) => {
    setBuyLinks(buyLinks.filter((_, i) => i !== index));
  };

  const updateBuyLink = (index: number, field: 'url' | 'label', value: string) => {
    const newLinks = [...buyLinks];
    newLinks[index][field] = value;
    setBuyLinks(newLinks);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const genresStr = formData.get("genre") as string;
    const genreArray = genresStr ? genresStr.split(",").map((g) => g.trim()) : [];

    try {
      let coverUrl = formData.get("cover_image_url") as string;

      // Handle file upload if a new file is selected
      if (coverFile) {
        const fileExt = coverFile.name.split('.').pop();
        const fileName = `${Math.random().toString(36).substring(2, 15)}.${fileExt}`;
        
        const { error: uploadError } = await supabase.storage
          .from('book-covers')
          .upload(fileName, coverFile);
        
        if (uploadError) {
          // Check if bucket doesn't exist error and provide a helpful message
          if (uploadError.message.includes("Bucket not found")) {
            throw new Error("The 'book-covers' storage bucket does not exist. Please create it in your Supabase dashboard and make it public.");
          }
          throw uploadError;
        }
        
        const { data: publicUrlData } = supabase.storage
          .from('book-covers')
          .getPublicUrl(fileName);
          
        coverUrl = publicUrlData.publicUrl;
      }

      // Filter out empty buy links
      const validBuyLinks = buyLinks.filter(link => link.url.trim() !== "");

      const selectedFormats = formData
        .getAll("formats")
        .map((value) => String(value).trim())
        .filter(Boolean);
      const availableFormats = selectedFormats.length > 0 ? selectedFormats : null;

      const validAuthorIds = authorIds.filter(id => id.trim() !== "");
      
      const data = {
        title: formData.get("title"),
        description: formData.get("description"),
        plot: formData.get("plot"),
        isbn: (formData.get("isbn") as string)?.trim() || null,
        cover_image_url: coverUrl,
        author_id: validAuthorIds[0] || null, // Keep for backward compatibility
        publisher_id: formData.get("publisher_id") || null,
        release_year: formData.get("release_year") ? parseInt(formData.get("release_year") as string) : null,
        pages: formData.get("pages") ? parseInt(formData.get("pages") as string) : null,
        language: formData.get("language"),
        genre: genreArray,
        buy_links: validBuyLinks,
        buy_link: validBuyLinks.length > 0 ? validBuyLinks[0].url : null, // Fallback for legacy code
        is_featured: formData.get("is_featured") === "true",
        is_latest_arrival: formData.get("is_latest_arrival") === "true",
        available_formats: availableFormats,
      };

      let bookId = book?.id;

      if (book?.id) {
        // Update
        const { error: updateError } = await supabase
          .from("books")
          .update(data)
          .eq("id", book.id);
        
        if (updateError) throw updateError;
      } else {
        // Create
        const { data: newBook, error: insertError } = await supabase
          .from("books")
          .insert(data)
          .select("id")
          .single();
        
        if (insertError) throw insertError;
        if (newBook) bookId = newBook.id;
      }

      // Handle custom sections: only insert/remove deltas so `added_at` is preserved for unchanged links
      if (bookId && customSections.length > 0) {
        const previous = new Set(initialSelectedSections);
        const current = new Set(selectedSections);
        const toRemove = initialSelectedSections.filter((id) => !current.has(id));
        const toAdd = selectedSections.filter((id) => !previous.has(id));

        if (toRemove.length > 0) {
          const { error: secDelErr } = await supabase
            .from("book_sections")
            .delete()
            .eq("book_id", bookId)
            .in("section_id", toRemove);
          if (secDelErr) throw secDelErr;
        }
        if (toAdd.length > 0) {
          const { error: secInsErr } = await supabase.from("book_sections").insert(
            toAdd.map((sectionId) => ({ book_id: bookId, section_id: sectionId }))
          );
          if (secInsErr) throw secInsErr;
        }
      }

      // Handle authors mapping
      if (bookId) {
        // First delete existing mappings for this book
        const { error: authorDeleteError } = await supabase
          .from("book_authors")
          .delete()
          .eq("book_id", bookId);
        
        // Only proceed if table exists
        if (!authorDeleteError || authorDeleteError.code !== "42P01") {
          const uniqueAuthors = Array.from(new Set(validAuthorIds));
          if (uniqueAuthors.length > 0) {
            const authorInserts = uniqueAuthors.map(authorId => ({
              book_id: bookId,
              author_id: authorId
            }));
            
            await supabase
              .from("book_authors")
              .insert(authorInserts);
          }
        }
      }

      // News & announcements for this book
      if (bookId) {
        const { error: newsDeleteError } = await supabase
          .from("book_news_items")
          .delete()
          .eq("book_id", bookId);

        if (newsDeleteError && newsDeleteError.code !== "42P01") {
          throw newsDeleteError;
        }

        const validNews = newsItems
          .map((n) => ({
            title: n.title.trim() || null,
            body: n.body.trim(),
            source_url: n.source_url?.trim() || null,
          }))
          .filter((n) => n.body.length > 0);

        if (validNews.length > 0) {
          const rows = validNews.map((n, i) => ({
            book_id: bookId,
            title: n.title,
            body: n.body,
            source_url: n.source_url,
            sort_order: i,
          }));
          const { error: newsInsertError } = await supabase.from("book_news_items").insert(rows);
          if (newsInsertError) throw newsInsertError;
        }
      }

      router.push("/admin/books");
      router.refresh();
    } catch (err: any) {
      setError(err.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto max-w-4xl space-y-6 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:space-y-8 sm:p-6"
    >
      {error && <div className="p-4 bg-red-50 text-red-600 rounded-md text-sm font-medium">{error}</div>}
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Left Column - Cover Upload */}
        <div className="flex flex-col space-y-4">
          <label className="text-sm font-medium text-gray-700">Cover Image</label>
          
          <div className="w-full aspect-[2/3] bg-gray-100 rounded-lg border-2 border-dashed border-gray-300 flex flex-col items-center justify-center overflow-hidden relative group">
            {coverPreview ? (
              <img src={coverPreview} alt="Cover preview" className="w-full h-full object-cover" />
            ) : (
              <div className="flex flex-col items-center justify-center p-4 text-center">
                <Upload className="w-8 h-8 text-gray-400 mb-2" />
                <span className="text-sm text-gray-500">Upload a cover image</span>
              </div>
            )}
            
            <label className="absolute inset-0 w-full h-full bg-black/50 flex flex-col items-center justify-center text-white opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity">
              <Upload className="w-8 h-8 mb-2" />
              <span className="text-sm font-medium">Click to change</span>
              <input 
                type="file" 
                accept="image/*" 
                onChange={handleCoverChange} 
                className="hidden" 
              />
            </label>
          </div>
          
          <div className="space-y-2">
            <label htmlFor="cover_image_url" className="text-xs font-medium text-gray-500">Or use image URL</label>
            <input 
              type="url" 
              id="cover_image_url" 
              name="cover_image_url" 
              defaultValue={book?.cover_image_url || ""} 
              onChange={(e) => setCoverPreview(e.target.value || null)}
              placeholder="https://example.com/cover.jpg"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand text-sm"
            />
          </div>
        </div>

        {/* Right Column - Book Details */}
        <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="space-y-2 sm:col-span-2">
            <label htmlFor="title" className="text-sm font-medium text-gray-700">Title <span className="text-red-500">*</span></label>
            <input 
              type="text" 
              id="title" 
              name="title" 
              required
              defaultValue={book?.title || ""} 
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand"
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-gray-700">Author(s)</label>
              <button 
                type="button" 
                onClick={addAuthor}
                className="flex items-center gap-1 text-xs font-medium text-brand hover:text-brand/80"
              >
                <Plus className="w-3 h-3" /> Add Author
              </button>
            </div>
            {authorIds.map((authorId, index) => (
              <div key={index} className="flex gap-2 items-center">
                <select 
                  value={authorId}
                  onChange={(e) => updateAuthor(index, e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand bg-white"
                >
                  <option value="">Select Author...</option>
                  {authors.map((author) => (
                    <option key={author.id} value={author.id}>{author.name}</option>
                  ))}
                </select>
                {authorIds.length > 1 && (
                  <button 
                    type="button" 
                    onClick={() => removeAuthor(index)}
                    className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-md transition-colors shrink-0"
                    title="Remove author"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <label htmlFor="publisher_id" className="text-sm font-medium text-gray-700">Publisher</label>
            <select 
              id="publisher_id" 
              name="publisher_id" 
              defaultValue={book?.publisher_id || ""} 
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand bg-white"
            >
              <option value="">Select Publisher...</option>
              {publishers.map((publisher) => (
                <option key={publisher.id} value={publisher.id}>{publisher.name}</option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label htmlFor="release_year" className="text-sm font-medium text-gray-700">Release Year</label>
            <input 
              type="number" 
              id="release_year" 
              name="release_year" 
              defaultValue={book?.release_year || ""} 
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="pages" className="text-sm font-medium text-gray-700">Pages</label>
            <input 
              type="number" 
              id="pages" 
              name="pages" 
              defaultValue={book?.pages || ""} 
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="language" className="text-sm font-medium text-gray-700">Language</label>
            <input 
              type="text" 
              id="language" 
              name="language" 
              defaultValue={book?.language || "English"} 
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="genre" className="text-sm font-medium text-gray-700">Genres (Comma separated)</label>
            <input 
              type="text" 
              id="genre" 
              name="genre" 
              defaultValue={book?.genre?.join(", ") || ""} 
              placeholder="Fiction, Thriller, Romance"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="isbn" className="text-sm font-medium text-gray-700">ISBN</label>
            <input
              type="text"
              id="isbn"
              name="isbn"
              defaultValue={book?.isbn || ""}
              placeholder="978-3-16-148410-0"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand"
            />
          </div>

          <div className="space-y-3 sm:col-span-2">
            <div>
              <label className="text-sm font-medium text-gray-700">Formats</label>
              <p className="text-xs text-gray-500 mt-0.5">
                Select all applicable formats. They appear on the public book details section.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  name="formats"
                  value="paperback"
                  defaultChecked={formatDefault.includes("paperback")}
                  className="w-4 h-4 text-brand rounded border-gray-300 focus:ring-brand"
                />
                Paperback
              </label>
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  name="formats"
                  value="ebook"
                  defaultChecked={formatDefault.includes("ebook")}
                  className="w-4 h-4 text-brand rounded border-gray-300 focus:ring-brand"
                />
                E-book
              </label>
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  name="formats"
                  value="hardcover"
                  defaultChecked={formatDefault.includes("hardcover")}
                  className="w-4 h-4 text-brand rounded border-gray-300 focus:ring-brand"
                />
                Hardcover
              </label>
            </div>
          </div>

          <div className="space-y-4 sm:col-span-2 flex flex-col justify-end pt-2">
            <label className="flex items-center gap-2 cursor-pointer w-fit">
              <input 
                type="checkbox" 
                name="is_featured" 
                value="true" 
                defaultChecked={book?.is_featured || false}
                className="w-4 h-4 text-brand rounded border-gray-300 focus:ring-brand"
              />
              <span className="text-sm font-medium text-gray-700">Featured Book</span>
            </label>
            
            <label className="flex items-center gap-2 cursor-pointer w-fit">
              <input 
                type="checkbox" 
                name="is_latest_arrival" 
                value="true" 
                defaultChecked={book?.is_latest_arrival || false}
                className="w-4 h-4 text-brand rounded border-gray-300 focus:ring-brand"
              />
              <span className="text-sm font-medium text-gray-700">Latest Arrival</span>
            </label>
          </div>

          {customSections.length > 0 && (
            <div className="space-y-3 sm:col-span-2 pt-4 border-t border-gray-200 mt-2">
              <label className="text-sm font-medium text-gray-700">Include in Custom Home Sections</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {customSections.map(section => (
                  <label key={section.id} className="flex items-center gap-2 cursor-pointer bg-gray-50 p-2 rounded border border-gray-200 hover:bg-gray-100 transition-colors">
                    <input 
                      type="checkbox" 
                      checked={selectedSections.includes(section.id)}
                      onChange={() => toggleSection(section.id)}
                      className="w-4 h-4 text-brand rounded border-gray-300 focus:ring-brand"
                    />
                    <span className="text-sm font-medium text-gray-700 truncate">{section.title}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Buy Links Section */}
      <div className="pt-6 border-t border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-gray-900">Purchase Links</h3>
          <button 
            type="button" 
            onClick={addBuyLink}
            className="flex items-center gap-1.5 text-sm font-medium text-brand hover:text-brand/80"
          >
            <Plus className="w-4 h-4" /> Add Link
          </button>
        </div>
        
        {buyLinks.length === 0 ? (
          <p className="text-sm text-gray-500 italic">No purchase links added.</p>
        ) : (
          <div className="space-y-3">
            {buyLinks.map((link, index) => (
              <div key={index} className="flex gap-3 items-start">
                <div className="flex-1 space-y-1">
                  <input 
                    type="text" 
                    placeholder="Display Text (e.g. Buy on Amazon)" 
                    value={link.label}
                    onChange={(e) => updateBuyLink(index, 'label', e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand"
                  />
                </div>
                <div className="flex-[2] space-y-1">
                  <input 
                    type="url" 
                    placeholder="URL (e.g. https://amazon.com/...)" 
                    value={link.url}
                    onChange={(e) => updateBuyLink(index, 'url', e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand"
                  />
                </div>
                <button 
                  type="button" 
                  onClick={() => removeBuyLink(index)}
                  className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-md transition-colors shrink-0"
                  title="Remove link"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* News & announcements (book page) */}
      <div className="pt-6 border-t border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-gray-900">News &amp; announcements</h3>
            <p className="text-xs text-gray-500 mt-1">Each entry appears as its own card on the public book page.</p>
          </div>
          <button
            type="button"
            onClick={addNewsItem}
            className="flex items-center gap-1.5 text-sm font-medium text-brand hover:text-brand/80"
          >
            <Plus className="w-4 h-4" /> Add item
          </button>
        </div>

        {newsItems.length === 0 ? (
          <p className="text-sm text-gray-500 italic">No news or announcements yet. Add one to show on the book page.</p>
        ) : (
          <div className="space-y-4">
            {newsItems.map((item, index) => (
              <div key={index} className="border border-gray-200 rounded-lg p-4 bg-gray-50/50 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-semibold text-gray-500">Item {index + 1}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveNewsItem(index, -1)}
                      disabled={index === 0}
                      className="p-1.5 rounded-md border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:pointer-events-none"
                      title="Move up"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveNewsItem(index, 1)}
                      disabled={index === newsItems.length - 1}
                      className="p-1.5 rounded-md border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:pointer-events-none"
                      title="Move down"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeNewsItem(index)}
                      className="p-1.5 rounded-md text-gray-400 hover:text-red-500 hover:bg-red-50"
                      title="Remove"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-600">Headline (optional)</label>
                  <input
                    type="text"
                    value={item.title}
                    onChange={(e) => updateNewsItem(index, "title", e.target.value)}
                    placeholder="e.g. New paperback edition"
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand bg-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-600">Text <span className="text-red-500">*</span></label>
                  <textarea
                    value={item.body}
                    onChange={(e) => updateNewsItem(index, "body", e.target.value)}
                    rows={3}
                    placeholder="Announcement or news copy…"
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand bg-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-600">Card link (optional)</label>
                  <input
                    type="url"
                    value={item.source_url || ""}
                    onChange={(e) => updateNewsItem(index, "source_url", e.target.value)}
                    placeholder="https://source-or-event-link.com"
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand bg-white"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Description & Plot Section */}
      <div className="pt-6 border-t border-gray-200 space-y-6">
        <div className="space-y-2">
          <label htmlFor="description" className="text-sm font-medium text-gray-700">Description</label>
          <textarea 
            id="description" 
            name="description" 
            rows={4}
            defaultValue={book?.description || ""} 
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand text-sm"
          ></textarea>
        </div>

        <div className="space-y-2">
          <label htmlFor="plot" className="text-sm font-medium text-gray-700">Plot</label>
          <textarea 
            id="plot" 
            name="plot" 
            rows={6}
            defaultValue={book?.plot || ""} 
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand text-sm"
          ></textarea>
        </div>
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-gray-200 pt-6 sm:flex-row sm:justify-end sm:gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="min-h-[44px] touch-manipulation rounded-md border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-brand sm:min-h-0"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading}
          className="min-h-[44px] touch-manipulation rounded-md border border-transparent bg-brand px-6 py-2.5 text-sm font-medium text-white hover:bg-brand/90 focus:outline-none focus:ring-2 focus:ring-brand disabled:opacity-50 sm:min-h-0"
        >
          {loading ? "Saving..." : book?.id ? "Update Book" : "Create Book"}
        </button>
      </div>
    </form>
  );
}
