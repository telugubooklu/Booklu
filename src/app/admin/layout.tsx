import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/db/server";
import AdminSearchBar from "./AdminSearchBar";
import AdminShell from "./AdminShell";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  // Verify the user is an admin
  const { data: userData, error } = await supabase
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();

  if (error || userData?.role !== "admin") {
    redirect("/");
  }

  return (
    <AdminShell>
      <Suspense
        fallback={<div className="mb-6 h-14 rounded-lg border border-gray-200 bg-gray-100 animate-pulse" aria-hidden />}
      >
        <AdminSearchBar />
      </Suspense>
      {children}
    </AdminShell>
  );
}
