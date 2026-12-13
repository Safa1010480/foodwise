"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { HerbPotDoodle } from "@/components/KitchenDoodles";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create your account.");
        return;
      }

      router.push("/kitchen");
      router.refresh();
    } catch {
      setError("Network error. Make sure the server is running and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-5 py-10">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-ink hover:text-rust"
      >
        <span aria-hidden="true">←</span> Back to Kitchen Entrance
      </Link>

      <section className="sketch-card-light rounded-3xl p-6 sm:p-8 animate-doodle-in">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-hand text-xl font-semibold text-rust">
              Open your little kitchen
            </p>
            <h1 className="font-serif text-3xl font-medium text-ink">
              Create account
            </h1>
          </div>
          <HerbPotDoodle className="h-16 w-14 shrink-0" />
        </div>
        <p className="mt-2 text-sm text-ink-muted">
          Your kitchen data stays private and tied only to your account.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="register-name"
              className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted"
            >
              Your Name
            </label>
            <input
              id="register-name"
              type="text"
              autoComplete="name"
              required
              minLength={2}
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Amina Khan"
              className="mt-1.5 w-full rounded-xl border-[1.5px] border-ink/55 bg-cream px-4 py-3 text-sm text-ink outline-none transition focus:border-ink focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="register-email"
              className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted"
            >
              Email
            </label>
            <input
              id="register-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@university.edu"
              className="mt-1.5 w-full rounded-xl border-[1.5px] border-ink/55 bg-cream px-4 py-3 text-sm text-ink outline-none transition focus:border-ink focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="register-password"
              className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted"
            >
              Password
            </label>
            <input
              id="register-password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={72}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters with a letter & number"
              className="mt-1.5 w-full rounded-xl border-[1.5px] border-ink/55 bg-cream px-4 py-3 text-sm text-ink outline-none transition focus:border-ink focus:bg-white"
            />
            <p className="mt-1.5 text-xs text-ink-muted">
              Minimum 8 characters, including at least one letter and one number.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rust bg-rust-soft px-4 py-3 text-sm text-rust-dark"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="sketch-pill sketch-interactive w-full rounded-full bg-rust px-5 py-3 text-sm font-semibold text-cream transition hover:bg-rust-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Creating account..." : "Create account"}
          </button>

          <p className="pt-2 text-center text-sm text-ink-muted">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-rust underline-offset-4 hover:underline"
            >
              Sign in
            </Link>
          </p>
        </form>
      </section>
    </main>
  );
}
