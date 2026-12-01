import { createClient } from "@/utils/db/server";
import Navbar from "./Navbar";

export default async function NavbarServer() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  let profile = null;
  if (user) {
    const { data } = await supabase
      .from("users")
      .select("avatar_url")
      .eq("id", user.id)
      .single();
    profile = data;
  }

  return <Navbar user={user} profile={profile} />;
}
