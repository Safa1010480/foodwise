"use client";

import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";

const STORAGE_KEY = "foodwise:sidebar-collapsed";

export default function DashboardShell({
  user,
  initialAlertCount,
  children,
}) {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(STORAGE_KEY) === "1") {
        setCollapsed(true);
      }
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      } catch {
        // Ignore storage restrictions
      }
      return next;
    });
  }

  return (
    <div className="min-h-screen bg-ivory">
      <Navbar
        user={user}
        initialAlertCount={initialAlertCount}
        collapsed={collapsed}
        onToggleCollapse={toggleCollapsed}
      />
      <main
        className={`sidebar-transition px-4 pb-24 pt-6 sm:px-8 md:pb-12 md:pt-10 ${
          collapsed ? "md:ml-20" : "md:ml-64"
        }`}
      >
        <div className="mx-auto w-full max-w-5xl">{children}</div>
      </main>
    </div>
  );
}
