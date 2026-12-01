import { createClient } from "@/utils/db/server";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    console.log("Seeder running. Authenticated user:", user?.id);

    const { book } = await req.json();

    if (!user) {
      console.error("Seeder error: Unauthorized user");
      return NextResponse.json({ error: "Unauthorized: You must be logged in to seed books." }, { status: 401 });
    }

    // Verify the user is an admin
    const { data: userData, error: userError } = await supabase
      .from("users")
      .select("role")
      .eq("id", user.id)
      .single();

    if (userError || userData?.role !== "admin") {
      console.error("Seeder error: User is not an admin");
      return NextResponse.json({ error: "Forbidden: Only admins can seed books." }, { status: 403 });
    }

    if (!book.title) {
      return NextResponse.json({ error: "Book title is required" }, { status: 400 });
    }

    // 1. Handle Author
    let authorId = null;
    if (book.authors && book.authors.length > 0) {
      const authorName = book.authors[0];
      const { data: existingAuthor } = await supabase
        .from("authors")
        .select("id")
        .ilike("name", authorName)
        .maybeSingle();

      if (existingAuthor) {
        authorId = existingAuthor.id;
      } else {
        const { data: newAuthor, error: authorErr } = await supabase
          .from("authors")
          .insert({ name: authorName })
          .select("id")
          .single();
        if (authorErr) console.error("Seeder error - Author Insert:", authorErr);
        if (!authorErr && newAuthor) {
          authorId = newAuthor.id;
        }
      }
    }

    // 2. Handle Publisher
    let publisherId = null;
    if (book.publisher) {
      const publisherName = book.publisher;
      const { data: existingPub } = await supabase
        .from("publishers")
        .select("id")
        .ilike("name", publisherName)
        .maybeSingle();

      if (existingPub) {
        publisherId = existingPub.id;
      } else {
        const { data: newPub, error: pubErr } = await supabase
          .from("publishers")
          .insert({ name: publisherName })
          .select("id")
          .single();
        if (pubErr) {
          console.error("Seeder error - Publisher Insert:", pubErr);
        }
        if (!pubErr && newPub) {
          publisherId = newPub.id;
        }
      }
    }

    // 3. Insert Book
    const bookData = {
      title: book.title,
      author_id: authorId,
      publisher_id: publisherId,
      description: book.description || null,
      cover_image_url: book.imageLinks?.thumbnail?.replace("http:", "https:") || book.imageLinks?.smallThumbnail?.replace("http:", "https:") || null,
      release_year: book.publishedDate ? parseInt(book.publishedDate.substring(0, 4)) : null,
      pages: book.pageCount || null,
      language: book.language === "te" ? "Telugu" : book.language === "en" ? "English" : book.language === "hi" ? "Hindi" : book.language || "English",
      genre: book.categories || [],
    };

    const { error: bookErr } = await supabase.from("books").insert(bookData);

    if (bookErr) {
      console.error("Seeder error - Book Insert Error:", bookErr);
      return NextResponse.json({ error: bookErr.message, details: bookErr }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Seeder error - Exception:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
