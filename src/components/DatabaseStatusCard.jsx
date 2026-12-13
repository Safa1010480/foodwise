"use client";

import { useEffect, useState } from "react";

export default function DatabaseStatusCard() {
  const [state, setState] = useState({
    loading: true,
    status: "checking",
    database: "checking",
    databaseName: null,
    message: "Checking MongoDB Atlas connection...",
    checkedAt: null,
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
        checkedAt: data.checkedAt || null,
      });
    } catch {
      setState({
        loading: false,
        status: "error",
        database: "unreachable",
        databaseName: null,
        message: "Could not reach /api/health. Make sure the server is running.",
        checkedAt: new Date().toISOString(),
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
      ? "bg-forest-light"
      : isSetupRequired
        ? "bg-amber-warn"
        : "bg-terracotta";

  const badgeStyle = state.loading
    ? "bg-sage-muted text-ink-muted"
    : isConnected
      ? "bg-sage-soft text-forest-dark"
      : isSetupRequired
        ? "bg-ivory-warm text-amber-warn"
        : "bg-ivory-warm text-terracotta";

  const badgeLabel = state.loading
    ? "Checking"
    : isConnected
      ? "Connected"
      : isSetupRequired
        ? "Setup needed"
        : "Connection error";

  return (
    <section
      aria-label="Database connection status"
      className="rounded-3xl border border-sage-soft bg-white/80 p-6 shadow-sm backdrop-blur-sm"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-sage">
            Live System Check
          </p>
          <h2 className="mt-1 font-serif text-xl font-medium text-forest-dark">
            MongoDB Atlas
          </h2>
        </div>

        <span
          className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ${badgeStyle}`}
        >
          <span className={`h-2 w-2 rounded-full ${dotColor}`} />
          {badgeLabel}
        </span>
      </div>

      <p className="mt-4 text-sm leading-relaxed text-ink-muted">
        {state.message}
      </p>

      {state.databaseName && (
        <p className="mt-2 text-xs text-ink-muted">
          Database:{" "}
          <span className="font-mono font-medium text-forest-dark">
            {state.databaseName}
          </span>
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={checkHealth}
          disabled={state.loading}
          className="inline-flex items-center justify-center rounded-full bg-forest px-5 py-2.5 text-sm font-medium text-ivory transition hover:bg-forest-light disabled:cursor-not-allowed disabled:opacity-60"
        >
          {state.loading ? "Checking..." : "Test Connection"}
        </button>

        <a
          href="/api/health"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center justify-center rounded-full border border-sage-soft bg-ivory px-4 py-2.5 text-sm font-medium text-forest transition hover:border-sage hover:bg-sage-muted"
        >
          View JSON
        </a>
      </div>
    </section>
  );
}
