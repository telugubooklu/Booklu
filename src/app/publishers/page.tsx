import { createClient } from "@/utils/db/server";
import Link from "next/link";
import { Search } from "lucide-react";

export default async function Publishers({ searchParams }: { searchParams: { q?: string } }) {
  const params = await searchParams;
  const supabase = await createClient();

  let query = supabase.from('publishers').select('*');

  if (params.q) {
    query = query.ilike('name', `%${params.q}%`);
  }

  const { data: publishers } = await query.order('name');

  return (
    <main className="flex-grow flex flex-col">
      {/* Search Header Section */}
      <section className="bg-hero w-full py-8 md:py-12 border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 md:px-8">
          <h1 className="font-lora font-bold text-2xl md:text-3xl text-foreground mb-6">
            Search Publisher:
          </h1>
          
          <form method="GET" action="/publishers" className="flex flex-col gap-4">
            {/* Name & Search Button */}
            <div className="flex flex-col md:flex-row items-end gap-4 w-full">
              <div className="flex flex-col w-full flex-grow">
                <input 
                  id="search-name"
                  name="q"
                  defaultValue={params.q || ""}
                  type="text" 
                  placeholder="Enter publisher name..."
                  className="w-full bg-white border-none rounded-md py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-brand shadow-sm"
                />
              </div>
              <button type="submit" className="bg-brand text-white px-8 py-2.5 rounded-md font-medium hover:bg-brand/90 transition-colors shadow-sm w-full md:w-auto flex items-center justify-center gap-2">
                <Search className="w-4 h-4" />
                Search
              </button>
            </div>
          </form>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 md:px-8 py-12 space-y-16 w-full">
        
        <section>
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="font-lora text-2xl text-foreground mb-1">
                {params.q ? "Search Results" : "All Publishers"}
              </h2>
              <p className="text-sm text-muted">
                {publishers ? `Found ${publishers.length} publishers` : "No publishers found"}
              </p>
            </div>
          </div>

          {publishers && publishers.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-4 gap-y-8 md:gap-6">
              {publishers.map((publisher) => (
                <Link
                  key={publisher.id}
                  href={`/publisher/${publisher.id}`}
                  className="flex flex-col w-full group"
                >
                  <div className="w-full aspect-[4/3] bg-[#EAE5DF] flex items-center justify-center rounded-md mb-3 shadow-sm border border-gray-100 overflow-hidden group-hover:shadow-md group-hover:border-[#8A3B43]/25 transition-all">
                    {publisher.photo_url ? (
                      <img
                        src={publisher.photo_url}
                        alt=""
                        className="w-full h-full object-contain bg-white p-2 group-hover:scale-[1.02] transition-transform duration-300"
                      />
                    ) : (
                      <span className="text-4xl text-[#8A3B43]/40 font-lora font-bold uppercase">{publisher.name.charAt(0)}</span>
                    )}
                  </div>
                  <h3 className="font-bold text-xs md:text-sm leading-tight text-foreground mb-1 truncate px-1 text-center group-hover:text-[#8A3B43] transition-colors">
                    {publisher.name}
                  </h3>
                </Link>
              ))}
            </div>
          ) : (
            <div className="py-12 text-center text-muted border border-dashed rounded-xl">
              No publishers found matching your criteria.
            </div>
          )}
        </section>

      </div>
    </main>
  );
}
