"use client";

import { Menu, Search, User, X } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
type SupabaseUser = { id: string; email: string | null };
import { logout } from "@/app/auth/actions";
import { useState } from "react";
import { shouldUnoptimizeImage } from "@/utils/image";

export default function Navbar({ user, profile }: { user: SupabaseUser | null, profile?: any }) {
  const isLoggedIn = !!user;
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  const navLinks = [
    { href: "/explore", label: "Explore" },
    { href: "/authors", label: "Authors" },
    { href: "/publishers", label: "Publishers" },
    { href: "/genres", label: "Genres" },
    { href: "/community", label: "Community" },
  ];

  return (
    <>
      <header className="bg-brand text-white py-4 px-4 md:px-8 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <Link href="/" className="font-lora text-2xl font-bold tracking-wider">Booklu</Link>
          <nav className="hidden md:flex gap-6 text-sm">
            {navLinks.map((item) => (
              <Link key={item.href} href={item.href} className="hover:text-white/80">
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-2 md:gap-4">
          <form action="/explore" method="GET" className="relative hidden md:block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/70" />
            <input
              type="text"
              name="q"
              placeholder="Search for books..."
              className="bg-transparent border border-white/30 rounded-full py-1.5 pl-10 pr-4 text-sm text-white placeholder:text-white/70 focus:outline-none focus:border-white w-64"
            />
          </form>

          <Link href="/explore" className="md:hidden w-8 h-8 flex items-center justify-center text-white/90 hover:text-white">
            <Search className="w-5 h-5" />
          </Link>

          {isLoggedIn ? (
            <div className="flex items-center gap-3 shrink-0">
              <button onClick={() => logout()} className="text-sm font-medium hover:text-white/80 transition-colors hidden sm:block">Log out</button>
              <button
                type="button"
                onClick={() => setIsMobileNavOpen(true)}
                className="w-8 h-8 rounded-full border border-white flex items-center justify-center ml-1 md:ml-0 hover:bg-white/10 transition-colors overflow-hidden bg-white/20 md:hidden relative"
                aria-label="Open navigation menu"
              >
                {profile?.avatar_url ? (
                  <Image src={profile.avatar_url} alt="Profile" fill className="object-cover" sizes="32px" unoptimized={shouldUnoptimizeImage(profile.avatar_url)} />
                ) : (
                  <User className="w-4 h-4" />
                )}
              </button>
              <Link href="/profile" className="w-8 h-8 rounded-full border border-white items-center justify-center ml-1 md:ml-0 hover:bg-white/10 transition-colors overflow-hidden bg-white/20 hidden md:flex relative">
                {profile?.avatar_url ? (
                  <Image src={profile.avatar_url} alt="Profile" fill className="object-cover" sizes="32px" unoptimized={shouldUnoptimizeImage(profile.avatar_url)} />
                ) : (
                  <User className="w-4 h-4" />
                )}
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-3 ml-1 md:ml-0 shrink-0">
              <Link href="/login" className="text-sm font-medium hover:text-white/80 transition-colors hidden sm:block">Log in</Link>
              <Link href="/signup" className="text-sm font-medium bg-white text-brand px-4 py-1.5 rounded-full hover:bg-white/90 transition-colors shadow-sm">Sign up</Link>
              <button
                type="button"
                onClick={() => setIsMobileNavOpen(true)}
                className="w-8 h-8 rounded-md border border-white flex items-center justify-center md:hidden hover:bg-white/10 transition-colors"
                aria-label="Open navigation menu"
              >
                <Menu className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </header>

      {isMobileNavOpen && (
        <>
          <button
            type="button"
            className="fixed inset-0 bg-black/50 z-40 md:hidden"
            onClick={() => setIsMobileNavOpen(false)}
            aria-label="Close navigation overlay"
          />
          <aside className="fixed right-0 top-0 h-full w-72 max-w-[85vw] bg-footer z-50 text-white p-5 md:hidden overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <p className="font-lora text-xl font-bold tracking-wide">Menu</p>
              <button
                type="button"
                onClick={() => setIsMobileNavOpen(false)}
                aria-label="Close menu"
                className="p-1.5 rounded-md hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex flex-col gap-1 text-sm">
              {isLoggedIn ? (
                <Link href="/profile" className="px-3 py-2.5 rounded-md hover:bg-white/10" onClick={() => setIsMobileNavOpen(false)}>
                  Profile
                </Link>
              ) : (
                <>
                  <Link href="/login" className="px-3 py-2.5 rounded-md hover:bg-white/10" onClick={() => setIsMobileNavOpen(false)}>
                    Log in
                  </Link>
                  <Link href="/signup" className="px-3 py-2.5 rounded-md hover:bg-white/10" onClick={() => setIsMobileNavOpen(false)}>
                    Sign up
                  </Link>
                </>
              )}
              {navLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="px-3 py-2.5 rounded-md hover:bg-white/10"
                  onClick={() => setIsMobileNavOpen(false)}
                >
                  {item.label}
                </Link>
              ))}
              {isLoggedIn ? (
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileNavOpen(false);
                    logout();
                  }}
                  className="text-left px-3 py-2.5 rounded-md hover:bg-white/10"
                >
                  Log out
                </button>
              ) : null}
            </nav>
          </aside>
        </>
      )}
    </>
  );
}
