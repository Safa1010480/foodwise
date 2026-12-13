"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { TeacupDoodle } from "@/components/KitchenDoodles";

const NAV_ITEMS = [
  {
    href: "/kitchen",
    label: "Kitchen",
    mobilePrimary: true,
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5 shrink-0"
      >
        <path d="M3 10.5 12 3l9 7.5" />
        <path d="M5 9.5V20h14V9.5" />
        <path d="M10 20v-6h4v6" />
      </svg>
    ),
  },
  {
    href: "/inventory",
    label: "All Items",
    mobilePrimary: true,
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5 shrink-0"
      >
        <rect x="5" y="3" width="14" height="18" rx="3" />
        <path d="M5 10h14" />
        <path d="M9 6.5v1.5M9 13v3" />
      </svg>
    ),
  },
  {
    href: "/scan",
    label: "Scan",
    mobilePrimary: true,
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5 shrink-0"
      >
        <path d="M4 8h3l2-3h6l2 3h3a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z" />
        <circle cx="12" cy="14" r="3.5" />
      </svg>
    ),
  },
  {
    href: "/alerts",
    label: "Alerts",
    mobilePrimary: true,
    showAlertBadge: true,
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5 shrink-0"
      >
        <rect x="4" y="5" width="16" height="15" rx="2" />
        <path d="M8 3v4M16 3v4M4 10h16" />
        <circle cx="15" cy="15" r="1.5" fill="currentColor" />
      </svg>
    ),
  },
  {
    href: "/recipes",
    label: "Recipes",
    mobilePrimary: false,
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5 shrink-0"
      >
        <path d="M4 6c3-1.5 6-1 8 1 2-2 5-2.5 8-1v13c-3-1.5-6-1-8 1-2-2-5-2.5-8-1V6Z" />
        <path d="M12 7v13" />
      </svg>
    ),
  },
  {
    href: "/meal-plan",
    label: "Meal Plan",
    mobilePrimary: false,
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5 shrink-0"
      >
        <rect x="3" y="4" width="18" height="17" rx="2" />
        <path d="M8 2v4M16 2v4M3 10h18M8 14h3M13 14h3M8 18h3" />
      </svg>
    ),
  },
  {
    href: "/shopping",
    label: "Shopping",
    mobilePrimary: false,
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5 shrink-0"
      >
        <path d="M5 10h14l-1.5 9h-11L5 10Z" />
        <path d="M8 10c1-4 7-4 8 0" />
      </svg>
    ),
  },
  {
    href: "/waste",
    label: "Waste",
    mobilePrimary: false,
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5 shrink-0"
      >
        <path d="M4 19h16" />
        <rect x="6" y="11" width="3" height="8" rx="1" />
        <rect x="10.5" y="7" width="3" height="12" rx="1" />
        <rect x="15" y="13" width="3" height="6" rx="1" />
      </svg>
    ),
  },
  {
    href: "/profile",
    label: "Notebook",
    mobilePrimary: false,
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5 shrink-0"
      >
        <path d="M5 4h11a3 3 0 0 1 3 3v13H5V4Z" />
        <path d="M9 4v16M12 9h4M12 13h3" />
      </svg>
    ),
  },
];

export default function Navbar({
  user,
  initialAlertCount = 0,
  collapsed = false,
  onToggleCollapse = () => {},
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const [alertCount, setAlertCount] = useState(initialAlertCount);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const refreshAlertCount = useCallback(async () => {
    try {
      const res = await fetch("/api/alerts", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (typeof data?.counts?.total === "number") {
        setAlertCount(data.counts.total);
      }
    } catch {
      // Keep last known count on transient network hiccups
    }
  }, []);

  useEffect(() => {
    refreshAlertCount();
    setMobileMenuOpen(false);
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

  const primaryMobileItems = NAV_ITEMS.filter((i) => i.mobilePrimary);
  const moreMobileItems = NAV_ITEMS.filter((i) => !i.mobilePrimary);
  const isMoreActive = moreMobileItems.some(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
  );

  return (
    <>
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`sidebar-transition hidden md:fixed md:inset-y-0 md:left-0 md:z-30 md:flex md:flex-col md:border-r-2 md:border-ink md:bg-paper md:py-5 ${
          collapsed ? "md:w-20 md:px-2.5" : "md:w-64 md:px-4"
        }`}
      >
        {/* Top Brand + Collapse/Expand Toggle */}
        <div
          className={`flex items-center ${
            collapsed ? "flex-col gap-3" : "justify-between gap-2 px-1"
          }`}
        >
          <Link
            href="/"
            aria-label="FoodWise Home"
            className="flex items-center gap-2.5"
          >
            <TeacupDoodle className="h-10 w-10 shrink-0" />
            {!collapsed && (
              <span className="font-serif text-xl font-semibold tracking-tight text-ink">
                FoodWise
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={onToggleCollapse}
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-ink/40 bg-cream text-ink transition hover:border-ink hover:bg-paper-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rust"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
            >
              {collapsed ? (
                <path d="m9 6 6 6-6 6" />
              ) : (
                <path d="m15 6-6 6 6 6" />
              )}
            </svg>
          </button>
        </div>

        {/* Navigation Links */}
        <nav
          aria-label="Main navigation"
          className="mt-6 flex-1 space-y-1.5 overflow-visible"
        >
          {NAV_ITEMS.map((item) => {
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-label={collapsed ? item.label : undefined}
                className={`group relative flex items-center rounded-2xl border py-2 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rust ${
                  collapsed
                    ? "justify-center px-2"
                    : "justify-between gap-3 px-3.5"
                } ${
                  isActive
                    ? "border-ink bg-rust text-cream shadow-[2px_2px_0_rgba(28,26,23,0.2)]"
                    : "border-transparent text-ink-muted hover:border-ink/40 hover:bg-cream hover:text-ink"
                }`}
              >
                <span className="relative flex items-center gap-3">
                  {item.icon}
                  {!collapsed && <span>{item.label}</span>}

                  {/* Compact alert badge on icon when collapsed */}
                  {collapsed && item.showAlertBadge && alertCount > 0 && (
                    <span
                      aria-label={`${alertCount} expiry alert${alertCount === 1 ? "" : "s"}`}
                      className="absolute -right-2.5 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full border border-ink bg-cream px-1 text-[10px] font-bold text-rust"
                    >
                      {alertCount > 99 ? "99+" : alertCount}
                    </span>
                  )}
                </span>

                {/* Expanded alert badge */}
                {!collapsed && item.showAlertBadge && alertCount > 0 && (
                  <span
                    aria-label={`${alertCount} expiry alert${alertCount === 1 ? "" : "s"}`}
                    className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${
                      isActive
                        ? "border-cream/60 bg-cream text-ink"
                        : "border-ink bg-rust text-cream"
                    }`}
                  >
                    {alertCount > 99 ? "99+" : alertCount}
                  </span>
                )}

                {/* Hover / keyboard-focus tooltip when collapsed */}
                {collapsed && (
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-xl border-[1.5px] border-ink bg-cream px-2.5 py-1 text-xs font-semibold text-ink opacity-0 shadow-[2px_2px_0_rgba(28,26,23,0.18)] transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                  >
                    {item.label}
                    {item.showAlertBadge && alertCount > 0
                      ? ` (${alertCount})`
                      : ""}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Account / Sign out */}
        {collapsed ? (
          <div className="mt-4 flex justify-center">
            <button
              type="button"
              onClick={handleLogout}
              disabled={signingOut}
              aria-label="Sign out"
              className="group relative flex h-10 w-10 items-center justify-center rounded-2xl border border-ink/50 bg-cream text-ink transition hover:border-ink hover:bg-rust-soft hover:text-rust-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rust disabled:opacity-60"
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
              <span
                role="tooltip"
                className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-xl border-[1.5px] border-ink bg-cream px-2.5 py-1 text-xs font-semibold text-ink opacity-0 shadow-[2px_2px_0_rgba(28,26,23,0.18)] transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
              >
                Sign out
              </span>
            </button>
          </div>
        ) : (
          <div className="mt-4 rounded-2xl border-[1.5px] border-ink bg-cream p-3.5 shadow-[2px_2px_0_rgba(28,26,23,0.12)]">
            <p className="truncate font-serif text-sm font-semibold text-ink">
              {user?.name}
            </p>
            <p className="truncate text-xs text-ink-muted">{user?.email}</p>
            <button
              type="button"
              onClick={handleLogout}
              disabled={signingOut}
              className="mt-3 w-full rounded-xl border border-ink/50 bg-paper px-3 py-2 text-xs font-semibold text-ink transition hover:border-ink hover:bg-rust-soft hover:text-rust-dark disabled:opacity-60"
            >
              {signingOut ? "Signing out..." : "Sign out"}
            </button>
          </div>
        )}
      </aside>

      {/* Mobile Top Bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b-[1.5px] border-ink bg-cream/95 px-4 py-2.5 backdrop-blur md:hidden">
        <Link href="/" className="flex items-center gap-2">
          <TeacupDoodle className="h-8 w-8" />
          <span className="font-serif text-lg font-semibold text-ink">
            FoodWise
          </span>
        </Link>

        <span className="max-w-[160px] truncate font-hand text-base text-ink-muted">
          {user?.name}
        </span>
      </header>

      {/* Mobile "More" Drawer Sheet */}
      {mobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="More kitchen pages"
          className="fixed inset-0 z-30 flex items-end bg-ink/40 md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full rounded-t-3xl border-t-2 border-ink bg-paper px-5 pb-24 pt-5 shadow-xl"
          >
            <div className="mb-3 flex items-center justify-between border-b border-dashed border-ink/35 pb-2">
              <span className="font-hand text-xl font-semibold text-rust">
                More Kitchen Rooms
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-full border border-ink/40 bg-cream px-2.5 py-0.5 text-xs font-medium text-ink"
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {moreMobileItems.map((item) => {
                const isActive =
                  pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-2.5 rounded-2xl border px-3.5 py-3 text-sm font-medium ${
                      isActive
                        ? "border-ink bg-rust text-cream"
                        : "border-ink/35 bg-cream text-ink"
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={signingOut}
              className="mt-4 w-full rounded-2xl border border-ink/50 bg-cream py-2.5 text-xs font-semibold text-rust-dark disabled:opacity-60"
            >
              {signingOut ? "Signing out..." : `Sign out (${user?.email})`}
            </button>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t-[1.5px] border-ink bg-paper/95 px-2 py-2 backdrop-blur md:hidden"
      >
        <div className="mx-auto flex max-w-md items-center justify-around gap-1">
          {primaryMobileItems.map((item) => {
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex flex-1 flex-col items-center gap-1 rounded-xl border py-1.5 text-[11px] font-medium transition ${
                  isActive
                    ? "border-ink bg-rust text-cream"
                    : "border-transparent text-ink-muted hover:bg-cream hover:text-ink"
                }`}
              >
                <span className="relative">
                  {item.icon}
                  {item.showAlertBadge && alertCount > 0 && (
                    <span
                      aria-label={`${alertCount} expiry alerts`}
                      className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full border border-ink bg-cream px-1 text-[10px] font-bold text-rust"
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
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            className={`flex flex-1 flex-col items-center gap-1 rounded-xl border py-1.5 text-[11px] font-medium transition ${
              mobileMenuOpen || isMoreActive
                ? "border-ink bg-ink text-cream"
                : "border-transparent text-ink-muted hover:bg-cream hover:text-ink"
            }`}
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
              <circle cx="5" cy="12" r="1.5" fill="currentColor" />
              <circle cx="12" cy="12" r="1.5" fill="currentColor" />
              <circle cx="19" cy="12" r="1.5" fill="currentColor" />
            </svg>
            <span>More</span>
          </button>
        </div>
      </nav>
    </>
  );
}
