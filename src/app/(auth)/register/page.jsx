"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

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

      router.push("/inventory");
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
        className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-forest hover:text-forest-light"
      >
        <span aria-hidden="true">←</span> Back to FoodWise
      </Link>

      <section className="rounded-3xl border border-sage-soft bg-white/90 p-6 shadow-sm sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-sage">
          Get started
        </p>
        <h1 className="mt-1 font-serif text-3xl font-medium text-forest-dark">
          Create account
        </h1>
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
              className="mt-1.5 w-full rounded-2xl border border-sage-soft bg-ivory px-4 py-3 text-sm text-ink outline-none transition focus:border-forest focus:bg-white"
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
              className="mt-1.5 w-full rounded-2xl border border-sage-soft bg-ivory px-4 py-3 text-sm text-ink outline-none transition focus:border-forest focus:bg-white"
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
              className="mt-1.5 w-full rounded-2xl border border-sage-soft bg-ivory px-4 py-3 text-sm text-ink outline-none transition focus:border-forest focus:bg-white"
            />
            <p className="mt-1.5 text-xs text-ink-muted">
              Minimum 8 characters, including at least one letter and one number.
            </p>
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
            {loading ? "Creating account..." : "Create account"}
          </button>

          <p className="pt-2 text-center text-sm text-ink-muted">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-forest underline-offset-4 hover:underline"
            >
              Sign in
            </Link>
          </p>
        </form>
      </section>
    </main>
  );
}
