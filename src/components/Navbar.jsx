"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

// Only real, active Stage 4 routes are listed here.
// We will add Scan, Recipes, Shopping, and Waste as each stage ships.
const NAV_ITEMS = [
  {
    href: "/",
    label: "Home",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5"
      >
        <path d="M3 10.5 12 3l9 7.5" />
        <path d="M5 9.5V20h14V9.5" />
      </svg>
    ),
  },
  {
    href: "/inventory",
    label: "Inventory",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5"
      >
        <path d="M4 7h16" />
        <path d="M6 7V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v2" />
        <rect x="4" y="7" width="16" height="14" rx="2" />
        <path d="M9 12h6" />
      </svg>
    ),
  },
  {
    href: "/alerts",
    label: "Alerts",
    showAlertBadge: true,
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5"
      >
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
      </svg>
    ),
  },
  {
    href: "/profile",
    label: "Profile",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5"
      >
        <circle cx="12" cy="8" r="4" />
        <path d="M4 20c1.5-4 5-6 8-6s6.5 2 8 6" />
      </svg>
    ),
  },
];

export default function Navbar({ user, initialAlertCount = 0 }) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const [alertCount, setAlertCount] = useState(initialAlertCount);

  const refreshAlertCount = useCallback(async () => {
    try {
      const res = await fetch("/api/alerts", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (typeof data?.counts?.total === "number") {
        setAlertCount(data.counts.total);
      }
    } catch {
      // Keep the last known count on transient network hiccups
    }
  }, []);

  useEffect(() => {
    refreshAlertCount();
  }, [pathname, refreshAlertCount]);

  useEffect(() => {
    function handleInventoryChanged() {
      refreshAlertCount();
    }
    window.addEventListener("foodwise:inventory-changed", handleInventoryChanged);
    return () => {
      window.removeEventListener(
        "foodwise:inventory-changed",
        handleInventoryChanged
      );
    };
  }, [refreshAlertCount]);

  async function handleLogout() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden md:fixed md:inset-y-0 md:left-0 md:flex md:w-64 md:flex-col md:border-r md:border-sage-soft md:bg-ivory-warm/80 md:px-5 md:py-7">
        <Link href="/" className="flex items-center gap-2.5 px-2">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 items-center justify-center rounded-2xl bg-forest text-ivory shadow-sm"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5"
            >
              <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
              <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
            </svg>
          </span>
          <div>
            <span className="font-serif text-lg font-semibold tracking-tight text-forest-dark">
              FoodWise
            </span>
            <p className="text-xs text-ink-muted">Hostel Kitchen</p>
          </div>
        </Link>

        <nav aria-label="Main navigation" className="mt-8 flex-1 space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? "bg-forest text-ivory shadow-sm"
                    : "text-ink-muted hover:bg-sage-muted hover:text-forest-dark"
                }`}
              >
                <span className="flex items-center gap-3">
                  {item.icon}
                  <span>{item.label}</span>
                </span>

                {item.showAlertBadge && alertCount > 0 && (
                  <span
                    aria-label={`${alertCount} expiry alert${alertCount === 1 ? "" : "s"}`}
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      isActive
                        ? "bg-ivory text-forest-dark"
                        : "bg-terracotta text-white"
                    }`}
                  >
                    {alertCount > 99 ? "99+" : alertCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="mt-6 rounded-2xl border border-sage-soft bg-white/80 p-3.5">
          <p className="truncate text-sm font-semibold text-forest-dark">
            {user?.name}
          </p>
          <p className="truncate text-xs text-ink-muted">{user?.email}</p>
          <button
            type="button"
            onClick={handleLogout}
            disabled={signingOut}
            className="mt-3 w-full rounded-xl border border-sage-soft bg-ivory px-3 py-2 text-xs font-medium text-forest-dark transition hover:border-terracotta/40 hover:bg-ivory-warm hover:text-terracotta disabled:opacity-60"
          >
            {signingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-sage-soft bg-ivory/95 px-4 py-3 backdrop-blur md:hidden">
        <Link href="/" className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-forest text-ivory"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
            >
              <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
              <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
            </svg>
          </span>
          <span className="font-serif text-base font-semibold text-forest-dark">
            FoodWise
          </span>
        </Link>

        <span className="max-w-[160px] truncate text-xs font-medium text-ink-muted">
          {user?.name}
        </span>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-sage-soft bg-ivory/95 px-2 py-2 backdrop-blur md:hidden"
      >
        <div className="mx-auto flex max-w-md items-center justify-around gap-1">
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex flex-1 flex-col items-center gap-1 rounded-2xl py-2 text-[11px] font-medium transition ${
                  isActive
                    ? "bg-forest text-ivory"
                    : "text-ink-muted hover:bg-sage-muted hover:text-forest-dark"
                }`}
              >
                <span className="relative">
                  {item.icon}
                  {item.showAlertBadge && alertCount > 0 && (
                    <span
                      aria-label={`${alertCount} expiry alerts`}
                      className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-terracotta px-1 text-[10px] font-bold text-white"
                    >
                      {alertCount > 99 ? "99+" : alertCount}
                    </span>
                  )}
                </span>
                <span>{item.label}</span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={handleLogout}
            disabled={signingOut}
            className="flex flex-1 flex-col items-center gap-1 rounded-2xl py-2 text-[11px] font-medium text-ink-muted transition hover:bg-ivory-warm hover:text-terracotta disabled:opacity-60"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>{signingOut ? "..." : "Sign out"}</span>
          </button>
        </div>
      </nav>
    </>
  );
}
