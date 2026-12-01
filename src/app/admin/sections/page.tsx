import { createClient } from "@/utils/db/server";
import Link from "next/link";
import { Plus, Edit, Trash2, RefreshCw } from "lucide-react";
import { revalidatePath } from "next/cache";

export default async function AdminSections() {
  const supabase = await createClient();

  // Gracefully handle if table doesn't exist yet
  const { data: sections, error } = await supabase
    .from('home_sections')
    .select('*')
    .order('order_index', { ascending: true });

  if (error && error.code === '42P01') {
    return (
      <div className="p-8 text-center border-2 border-dashed border-red-200 rounded-xl bg-red-50">
        <h2 className="text-xl font-bold text-red-700 mb-2">Database Setup Required</h2>
        <p className="text-red-600 mb-4">The home_sections table does not exist. Please run the SQL migration script provided.</p>
      </div>
    );
  }

  // Check if we are missing the core system sections (books + catalog blocks)
  const systemTypes = [
    "manual_featured",
    "manual_latest",
    "manual_promotion",
    "dynamic_top_rated",
    "dynamic_top_reviewed",
    "dynamic_user_recommended",
    "manual_genres",
    "manual_authors",
    "manual_publishers",
  ];
  const existingTypes = sections?.map((s) => s.type) || [];
  const hasMissingSystemSections = systemTypes.some((type) => !existingTypes.includes(type));

  const getTypeLabel = (type: string) => {
    switch (type) {
      case "dynamic_top_rated":
        return "Dynamic: Top Rated";
      case "dynamic_top_reviewed":
        return "Dynamic: Most Reviewed";
      case "dynamic_user_recommended":
        return "Dynamic: User Recommended";
      case "manual_featured":
        return "Manual: Featured Books";
      case "manual_latest":
        return "Manual: Latest Arrivals";
      case "manual_promotion":
        return "Manual: Promotion Section";
      case "manual_genres":
        return "Catalog: Genres (genre home visibility)";
      case "manual_authors":
        return "Catalog: Authors (show on home)";
      case "manual_publishers":
        return "Catalog: Publishers (show on home)";
      case "manual_custom":
        return "Manual: Custom Selection";
      default:
        return type;
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 lg:mb-8 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">Manage Home Sections</h1>
          <p className="mt-1 text-sm text-gray-500">Control the order and visibility of sections on the home page.</p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end lg:w-auto lg:shrink-0">
          {hasMissingSystemSections && (
            <form action={async () => {
              "use server";
              const supabase = await createClient();
              const { data: allSections } = await supabase.from("home_sections").select("type, order_index");
              const typesPresent = new Set(allSections?.map((s) => s.type) || []);

              const bookDefaults = [
                { title: "Featured Books", type: "manual_featured", order_index: 1 },
                { title: "Top Rated Books", type: "dynamic_top_rated", order_index: 2 },
                { title: "Top Reviewed Books", type: "dynamic_top_reviewed", order_index: 3 },
                { title: "Latest Arrivals", type: "manual_latest", order_index: 4 },
                { title: "User Recommended Books", type: "dynamic_user_recommended", order_index: 5 },
                { title: "Booklu Promotions", type: "manual_promotion", order_index: 6 },
              ];

              for (const def of bookDefaults) {
                if (!typesPresent.has(def.type)) {
                  await supabase.from("home_sections").insert(def);
                  typesPresent.add(def.type);
                }
              }

              const { data: afterBooks } = await supabase.from("home_sections").select("type, order_index");
              const types2 = new Set(afterBooks?.map((s) => s.type) || []);
              const max2 =
                afterBooks?.reduce((m, s) => Math.max(m, typeof s.order_index === "number" ? s.order_index : 0), 0) ||
                0;
              let next = max2 + 1;
              const catalogDefaults = [
                { title: "Genres", type: "manual_genres" },
                { title: "Authors", type: "manual_authors" },
                { title: "Publishers", type: "manual_publishers" },
              ];
              for (const def of catalogDefaults) {
                if (!types2.has(def.type)) {
                  await supabase
                    .from("home_sections")
                    .insert({ title: def.title, type: def.type, order_index: next, is_active: true });
                  types2.add(def.type);
                  next += 1;
                }
              }

              revalidatePath("/admin/sections");
            }}>
              <button className="flex min-h-[44px] w-full touch-manipulation items-center justify-center gap-2 rounded-md bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-700 active:bg-blue-800 sm:w-auto">
                <RefreshCw className="h-4 w-4" />
                Restore Default Sections
              </button>
            </form>
          )}
          <Link
            href="/admin/sections/new"
            className="inline-flex min-h-[44px] w-full touch-manipulation items-center justify-center gap-2 rounded-md bg-brand px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-brand/90 active:bg-brand/80 sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            Add Custom Section
          </Link>
        </div>
      </div>

      <div className="-mx-4 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm sm:mx-0">
        <div className="overflow-x-auto overscroll-x-contain [-webkit-overflow-scrolling:touch]">
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Order</th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Title</th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Type</th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {sections && sections.length > 0 ? (
                sections.map((section) => (
                  <tr key={section.id} className="hover:bg-gray-50">
                    <td className="py-3 px-4 text-sm font-medium text-gray-900">{section.order_index}</td>
                    <td className="py-3 px-4 text-sm font-bold text-gray-900">{section.title}</td>
                    <td className="py-3 px-4 text-xs text-gray-500">
                      <span className="bg-gray-100 px-2 py-1 rounded-md">{getTypeLabel(section.type)}</span>
                    </td>
                    <td className="py-3 px-4">
                      {section.is_active ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800">
                          Hidden
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <Link href={`/admin/sections/${section.id}/edit`} className="inline-flex items-center justify-center w-8 h-8 rounded-md text-gray-500 hover:text-blue-600 hover:bg-blue-50 transition-colors">
                        <Edit className="w-4 h-4" />
                      </Link>
                      {section.type === 'manual_custom' && (
                        <form action={async () => {
                          "use server";
                          const supabase = await createClient();
                          await supabase.from('home_sections').delete().eq('id', section.id);
                          revalidatePath('/admin/sections');
                        }} className="inline-block">
                          <button type="submit" className="inline-flex items-center justify-center w-8 h-8 rounded-md text-gray-500 hover:text-red-600 hover:bg-red-50 transition-colors">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </form>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-8 px-4 text-center text-sm text-gray-500">
                    No sections found. Click "Restore Default Sections" above to initialize them!
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
