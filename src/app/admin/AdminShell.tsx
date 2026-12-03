"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  Building,
  Database,
  Inbox,
  LayoutDashboard,
  LayoutTemplate,
  Megaphone,
  Menu,
  MessageSquareMore,
  MonitorSmartphone,
  UserCheck,
  Users,
  X,
} from "lucide-react";

const navLinkClass =
  "flex min-h-[44px] items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-900 touch-manipulation active:bg-gray-100";

function isNavActive(pathname: string, href: string) {
  if (pathname === href) return true;
  if (href === "/admin") return false;
  return pathname.startsWith(`${href}/`);
}

type NavItem = { href: string; label: string; icon: typeof LayoutDashboard };

const primaryNav: NavItem[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/sections", label: "Home Sections", icon: LayoutTemplate },
  { href: "/admin/genres", label: "Genres", icon: Database },
  { href: "/admin/books", label: "Books", icon: BookOpen },
  { href: "/admin/hero-media", label: "Hero media", icon: MonitorSmartphone },
  { href: "/admin/promotions", label: "Promotions", icon: Megaphone },
  { href: "/admin/public-requests", label: "Public requests", icon: MessageSquareMore },
  { href: "/admin/book-submissions", label: "Book submissions", icon: Inbox },
  { href: "/admin/authors", label: "Authors", icon: Users },
  { href: "/admin/publishers", label: "Publishers", icon: Building },
  { href: "/admin/community", label: "Community", icon: UserCheck },
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => {
    setNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!navOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setNavOpen(false);
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [navOpen]);

  return (
    <div className="flex min-h-dvh flex-col bg-gray-50 md:h-screen md:max-h-screen md:flex-row md:overflow-hidden">
      <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-gray-200 bg-white px-3 pt-[env(safe-area-inset-top)] md:hidden">
        <button
          type="button"
          onClick={() => setNavOpen(true)}
          className="touch-manipulation rounded-lg p-2.5 text-gray-700 hover:bg-gray-100"
          aria-expanded={navOpen}
          aria-label="Open navigation menu"
        >
          <Menu className="h-6 w-6" />
        </button>
        <Link href="/admin" className="min-w-0 truncate text-lg font-bold text-[#8A3B43]">
          Admin
        </Link>
        <Link
          href="/"
          className="touch-manipulation shrink-0 rounded-lg px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100"
        >
          View site
        </Link>
      </header>

      {navOpen ? (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[1px] md:hidden"
          onClick={() => setNavOpen(false)}
          aria-label="Close menu"
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[min(20rem,calc(100vw-2rem))] max-w-[min(20rem,100vw)] flex-col border-r border-gray-200 bg-white shadow-2xl transition-transform duration-200 ease-out md:static md:z-0 md:h-full md:max-h-screen md:max-w-none md:w-64 md:shrink-0 md:translate-x-0 md:shadow-none ${
          navOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        <div className="flex items-center justify-between gap-2 border-b border-gray-200 p-4 pt-[max(1rem,env(safe-area-inset-top))] md:border-0 md:p-6 md:pb-2">
          <h2 className="text-lg font-bold tracking-tight text-[#8A3B43] md:text-xl">Admin Dashboard</h2>
          <button
            type="button"
            className="touch-manipulation rounded-lg p-2 text-gray-500 hover:bg-gray-100 md:hidden"
            onClick={() => setNavOpen(false)}
            aria-label="Close navigation"
          >
            <X className="h-6 w-6" />
          </button>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto overscroll-contain px-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-2 md:px-4 md:py-4">
          {primaryNav.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`${navLinkClass} ${active ? "bg-gray-100 text-gray-900" : ""}`}
                onClick={() => setNavOpen(false)}
              >
                <Icon className="h-5 w-5 shrink-0" />
                {item.label}
              </Link>
            );
          })}
          <div className="mt-4 border-t border-gray-200 pt-4">
            <Link
              href="/admin/seeder"
              className={`${navLinkClass} ${isNavActive(pathname, "/admin/seeder") ? "bg-gray-100 text-gray-900" : ""}`}
              onClick={() => setNavOpen(false)}
            >
              <Database className="h-5 w-5 shrink-0" />
              Database Seeder
            </Link>
          </div>
        </nav>
      </aside>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col md:overflow-hidden">
        <main className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain [-webkit-overflow-scrolling:touch]">
          <div className="mx-auto max-w-[100vw] px-4 py-4 sm:px-6 sm:py-6 md:px-8 md:py-8 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
