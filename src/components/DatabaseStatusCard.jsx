"use client";

import { useEffect, useState } from "react";

export default function DatabaseStatusCard() {
  const [state, setState] = useState({
    loading: true,
    status: "checking",
    database: "checking",
    databaseName: null,
    message: "Checking MongoDB Atlas connection...",
  });

  async function checkHealth() {
    setState((prev) => ({
      ...prev,
      loading: true,
      message: "Pinging MongoDB Atlas...",
    }));

    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      const data = await res.json();
      setState({
        loading: false,
        status: data.status || "error",
        database: data.database || "unknown",
        databaseName: data.databaseName || null,
        message: data.message || "Unexpected response from /api/health.",
      });
    } catch {
      setState({
        loading: false,
        status: "error",
        database: "unreachable",
        databaseName: null,
        message: "Could not reach /api/health. Make sure the server is running.",
      });
    }
  }

  useEffect(() => {
    checkHealth();
  }, []);

  const isConnected = state.status === "ok";
  const isSetupRequired = state.status === "setup_required";

  const dotColor = state.loading
    ? "bg-sage animate-pulse"
    : isConnected
      ? "bg-sage"
      : isSetupRequired
        ? "bg-rust"
        : "bg-terracotta";

  const badgeLabel = state.loading
    ? "Checking"
    : isConnected
      ? "Pantry DB Ready"
      : isSetupRequired
        ? "Setup needed"
        : "Connection error";

  return (
    <section
      aria-label="Database connection status"
      className="sketch-card rounded-2xl p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className={`h-2.5 w-2.5 rounded-full ${dotColor}`} />
          <p className="font-hand text-lg font-semibold text-ink">
            Kitchen Journal Status · {badgeLabel}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={checkHealth}
            disabled={state.loading}
            className="rounded-full border border-ink/40 bg-cream px-3.5 py-1 text-xs font-medium text-ink transition hover:border-ink hover:bg-paper-deep disabled:opacity-60"
          >
            {state.loading ? "Checking..." : "Test Connection"}
          </button>
          <a
            href="/api/health"
            target="_blank"
            rel="noreferrer"
            className="rounded-full border border-ink/25 bg-cream px-3 py-1 text-xs font-medium text-ink-muted transition hover:border-ink hover:text-ink"
          >
            JSON
          </a>
        </div>
      </div>

      <p className="mt-2 text-xs text-ink-muted">
        {state.message}
        {state.databaseName ? ` (DB: ${state.databaseName})` : ""}
      </p>
    </section>
  );
}
