"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LoginForm({ nextPath = "/inventory" }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not sign in. Please try again.");
        return;
      }

      router.push(nextPath);
      router.refresh();
    } catch {
      setError("Network error. Make sure the server is running and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
      <div>
        <label
          htmlFor="login-email"
          className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted"
        >
          Email
        </label>
        <input
          id="login-email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@university.edu"
          className="mt-1.5 w-full rounded-2xl border border-sage-soft bg-ivory px-4 py-3 text-sm text-ink outline-none transition focus:border-forest focus:bg-white"
        />
      </div>

      <div>
        <label
          htmlFor="login-password"
          className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted"
        >
          Password
        </label>
        <input
          id="login-password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
          className="mt-1.5 w-full rounded-2xl border border-sage-soft bg-ivory px-4 py-3 text-sm text-ink outline-none transition focus:border-forest focus:bg-white"
        />
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-terracotta/40 bg-ivory-warm px-4 py-3 text-sm text-terracotta"
        >
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-full bg-forest px-5 py-3 text-sm font-medium text-ivory shadow-sm transition hover:bg-forest-light disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? "Signing in..." : "Sign in"}
      </button>

      <p className="pt-2 text-center text-sm text-ink-muted">
        New to FoodWise?{" "}
        <Link
          href="/register"
          className="font-semibold text-forest underline-offset-4 hover:underline"
        >
          Create an account
        </Link>
      </p>
    </form>
  );
}
