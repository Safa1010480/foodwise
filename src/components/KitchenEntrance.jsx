"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  HangingUtensilsDoodle,
  HerbPotDoodle,
  KettleDoodle,
  KitchenTowelDoodle,
  PantryJarDoodle,
  TeacupDoodle,
} from "@/components/KitchenDoodles";

export default function KitchenEntrance({ user }) {
  const router = useRouter();
  // Phases: "idle" -> "opening" -> "walking" -> "curtain"
  const [phase, setPhase] = useState("idle");
  const timersRef = useRef([]);

  const destination = user ? "/kitchen" : "/login?next=/kitchen";
  const isAnimating = phase !== "idle";
  const doorsOpen =
    phase === "opening" || phase === "walking" || phase === "curtain";
  const isWalkingIn = phase === "walking" || phase === "curtain";
  const showCurtain = phase === "curtain";

  // Pre-warm the next route so the transition lands without a flash
  useEffect(() => {
    router.prefetch(destination);
  }, [router, destination]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => clearTimeout(id));
    };
  }, []);

  function handleEnter() {
    if (isAnimating) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      setPhase("curtain");
      const t = setTimeout(() => {
        try {
          sessionStorage.setItem("foodwise:just-entered", "1");
        } catch {
          // Ignore storage restrictions
        }
        router.push(destination);
      }, 150);
      timersRef.current = [t];
      return;
    }

    // Step 1-3: Doors swing open, warm light blooms, small doodles appear
    setPhase("opening");

    // Step 4: Smooth camera push-in through the open doorway
    const tWalk = setTimeout(() => {
      setPhase("walking");
    }, 620);

    // Step 5: Warm cream storybook transition veil glides in
    const tCurtain = setTimeout(() => {
      setPhase("curtain");
    }, 1080);

    // Step 6: Navigate once the cream transition covers the viewport
    const tNav = setTimeout(() => {
      try {
        sessionStorage.setItem("foodwise:just-entered", "1");
      } catch {
        // Ignore storage restrictions
      }
      router.push(destination);
    }, 1480);

    timersRef.current = [tWalk, tCurtain, tNav];
  }

  return (
    <div
      className={`relative overflow-x-hidden ${
        isWalkingIn ? "camera-push-in" : ""
      }`}
    >
      {/* Warm cream transition veil (Step 5) */}
      <div
        aria-hidden={!showCurtain}
        className={`cream-curtain fixed inset-0 z-50 flex flex-col items-center justify-center bg-cream px-6 text-center ${
          showCurtain ? "cream-curtain-visible" : ""
        }`}
      >
        <TeacupDoodle className="h-16 w-16" />
        <p className="mt-2 font-hand text-2xl font-semibold text-rust">
          {user ? "Stepping into your kitchen..." : "Opening the kitchen door..."}
        </p>
      </div>

      <section className="relative mx-auto flex w-full max-w-4xl flex-col items-center px-4 pb-12 pt-6 sm:px-8 sm:pt-10">
        {/* Top quiet header (gently softens during transition) */}
        <header
          className={`flex w-full items-center justify-between gap-3 transition-opacity duration-500 ${
            isAnimating ? "pointer-events-none opacity-25" : "opacity-100"
          }`}
        >
          <div className="flex items-center gap-2">
            <span className="font-hand text-2xl font-bold tracking-wide text-ink">
              FoodWise
            </span>
            <span className="hidden rounded-full border border-ink/25 bg-paper px-2.5 py-0.5 font-hand text-sm text-ink-muted sm:inline-block">
              est. hostel kitchen
            </span>
          </div>

          <div className="flex items-center gap-2">
            {user ? (
              <Link
                href="/kitchen"
                className="sketch-pill sketch-interactive rounded-full bg-paper px-4 py-1.5 text-xs font-semibold text-ink sm:text-sm"
              >
                Inside Kitchen ({user.name})
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-full border border-ink/30 bg-paper px-4 py-1.5 text-xs font-medium text-ink transition hover:border-ink hover:bg-paper-deep sm:text-sm"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  className="sketch-pill sketch-interactive rounded-full bg-rust px-4 py-1.5 text-xs font-semibold text-cream sm:text-sm"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </header>

        {/* Camera container: zooms smoothly forward as the user walks through the doors */}
        <div className="entrance-camera flex w-full flex-col items-center">
          {/* Hanging utensils & welcome sign */}
          <div
            className={`mt-6 flex flex-col items-center animate-doodle-in transition-opacity duration-500 ${
              isWalkingIn ? "opacity-30" : "opacity-100"
            }`}
          >
            <HangingUtensilsDoodle className="h-14 w-28 sm:h-16 sm:w-36" />

            <div className="relative -mt-2 flex flex-col items-center animate-sway">
              <svg
                viewBox="0 0 180 34"
                fill="none"
                aria-hidden="true"
                className="h-7 w-40"
              >
                <circle
                  cx="90"
                  cy="6"
                  r="3.5"
                  fill="#B8532A"
                  stroke="#1C1A17"
                  strokeWidth="1.6"
                />
                <path
                  d="M90 9L32 32M90 9l58 23"
                  stroke="#1C1A17"
                  strokeWidth="1.5"
                />
              </svg>
              <div className="sketch-card-light -mt-1 rounded-xl px-6 py-1.5 text-center">
                <span className="block font-serif text-base font-semibold tracking-[0.22em] text-ink sm:text-lg">
                  FOODWISE
                </span>
                <span className="block font-hand text-sm text-rust">
                  ~ welcome in ~
                </span>
              </div>
            </div>
          </div>

          {/* Centerpiece: Interactive Vintage Double Kitchen Doors + Side Doodles */}
          <div className="relative mt-6 flex w-full items-end justify-center gap-4 sm:gap-8">
            {/* Left side doodles (desktop/tablet) */}
            <div className="hidden flex-col items-center gap-5 pb-4 md:flex animate-doodle-in">
              <HerbPotDoodle className="h-24 w-20" />
              <KettleDoodle className="h-20 w-20" />
            </div>

            {/* Doorway Arch & Double Doors */}
            <div
              className={`door-stage relative w-full max-w-[320px] sm:max-w-[360px] ${
                doorsOpen ? "doors-open" : ""
              }`}
            >
              {/* Small B&W doodles gently appearing around the open doorway (Step 3) */}
              <svg
                viewBox="0 0 40 40"
                fill="none"
                aria-hidden="true"
                className="opening-doodle pointer-events-none absolute -left-5 top-12 z-20 h-9 w-9 sm:-left-9"
                style={{ transitionDelay: "120ms" }}
              >
                {/* Small B&W herb sprig */}
                <path
                  d="M20 34V10M20 24c-6-3-10-3-12 0 3 3 7 4 12 0ZM20 18c6-3 10-3 12 0-3 3-7 4-12 0Z"
                  stroke="#1C1A17"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              <svg
                viewBox="0 0 40 40"
                fill="none"
                aria-hidden="true"
                className="opening-doodle pointer-events-none absolute -right-5 top-16 z-20 h-9 w-9 sm:-right-9"
                style={{ transitionDelay: "220ms" }}
              >
                {/* Small B&W spoon & fork */}
                <path
                  d="M14 9v22M11 9v6c0 2 6 2 6 0V9M26 19v12"
                  stroke="#1C1A17"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
                <ellipse
                  cx="26"
                  cy="14"
                  rx="3.5"
                  ry="5"
                  stroke="#1C1A17"
                  strokeWidth="1.6"
                />
              </svg>

              <svg
                viewBox="0 0 44 44"
                fill="none"
                aria-hidden="true"
                className="opening-doodle pointer-events-none absolute -top-5 left-6 z-20 h-9 w-9"
                style={{ transitionDelay: "180ms" }}
              >
                {/* Small B&W cozy steam & star */}
                <path
                  d="M14 28c-2-4 2-7 0-11M22 26c-2-4 2-7 0-11M32 14v8M28 18h8"
                  stroke="#1C1A17"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>

              {/* Outer wooden door frame */}
              <div
                onClick={handleEnter}
                role="button"
                tabIndex={isAnimating ? -1 : 0}
                aria-disabled={isAnimating}
                aria-label="Open kitchen doors to enter FoodWise"
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleEnter();
                  }
                }}
                className={`group relative h-[320px] w-full overflow-visible rounded-t-[160px] border-2 border-ink bg-paper-deep p-2.5 shadow-[5px_5px_0_rgba(28,26,23,0.16)] sm:h-[360px] ${
                  isAnimating ? "cursor-default" : "cursor-pointer"
                }`}
              >
                {/* Warm kitchen interior revealed behind the doors */}
                <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-t-[148px] border border-ink/50 bg-[#FDF5E6] px-4 text-center">
                  {/* Subtle warm light blooming from inside (Step 2) */}
                  <div
                    aria-hidden="true"
                    className="warm-kitchen-glow pointer-events-none absolute inset-0"
                  />

                  <div className="relative z-10 flex flex-col items-center">
                    <div className="flex items-end justify-center gap-2 opacity-95">
                      <PantryJarDoodle className="h-14 w-11" />
                      <KettleDoodle className="h-16 w-16" />
                      <TeacupDoodle className="h-12 w-12" />
                    </div>
                    <div className="mt-1 h-[2px] w-44 rounded-full bg-ink/60" />
                    <p className="mt-4 font-hand text-2xl font-semibold text-rust">
                      Step right in...
                    </p>
                    <p className="mt-1 text-xs text-ink-muted">
                      {user
                        ? "Entering your illustrated kitchen"
                        : "Heading to your kitchen door"}
                    </p>
                  </div>

                  {/* Left Illustrated Wooden Door */}
                  <div className="kitchen-door-left absolute inset-y-0 left-0 z-20 w-1/2 rounded-tl-[148px] border-r border-ink bg-paper p-2.5 sm:p-3">
                    <div className="flex h-full flex-col justify-between rounded-tl-[136px] border border-ink/80 bg-cream/95 p-2.5">
                      <div className="grid h-28 grid-cols-2 grid-rows-2 gap-1 rounded-tl-[120px] border border-ink/75 bg-sage-muted/70 p-1.5 sm:h-32">
                        <div className="rounded-tl-[100px] border border-ink/40 bg-cream/85" />
                        <div className="border border-ink/40 bg-cream/85" />
                        <div className="border border-ink/40 bg-cream/85" />
                        <div className="border border-ink/40 bg-cream/85" />
                      </div>

                      <div className="flex items-center justify-end pr-1">
                        <span className="h-7 w-2.5 rounded-full border border-ink bg-rust transition group-hover:scale-110" />
                      </div>

                      <div className="h-24 rounded-sm border border-ink/70 bg-paper/90 p-2 sm:h-28">
                        <div className="h-full w-full border border-dashed border-ink/30" />
                      </div>
                    </div>
                  </div>

                  {/* Right Illustrated Wooden Door */}
                  <div className="kitchen-door-right absolute inset-y-0 right-0 z-20 w-1/2 rounded-tr-[148px] border-l border-ink bg-paper p-2.5 sm:p-3">
                    <div className="flex h-full flex-col justify-between rounded-tr-[136px] border border-ink/80 bg-cream/95 p-2.5">
                      <div className="grid h-28 grid-cols-2 grid-rows-2 gap-1 rounded-tr-[120px] border border-ink/75 bg-sage-muted/70 p-1.5 sm:h-32">
                        <div className="border border-ink/40 bg-cream/85" />
                        <div className="rounded-tr-[100px] border border-ink/40 bg-cream/85" />
                        <div className="border border-ink/40 bg-cream/85" />
                        <div className="border border-ink/40 bg-cream/85" />
                      </div>

                      <div className="flex items-center justify-start pl-1">
                        <span className="h-7 w-2.5 rounded-full border border-ink bg-rust transition group-hover:scale-110" />
                      </div>

                      <div className="h-24 rounded-sm border border-ink/70 bg-paper/90 p-2 sm:h-28">
                        <div className="h-full w-full border border-dashed border-ink/30" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Woven welcome doormat */}
              <div
                className={`mx-auto mt-2.5 flex w-48 items-center justify-center rounded-full border border-ink/60 bg-paper py-1 font-hand text-sm text-ink-muted transition-opacity duration-300 ${
                  isAnimating ? "opacity-0" : "opacity-100"
                }`}
              >
                wipe your feet · click to open
              </div>
            </div>

            {/* Right side doodles (desktop/tablet) */}
            <div className="hidden flex-col items-center gap-5 pb-4 md:flex animate-doodle-in">
              <KitchenTowelDoodle className="h-22 w-16" />
              <TeacupDoodle className="h-18 w-18" />
            </div>
          </div>
        </div>

        {/* Storybook Heading, Subtitle & Signature CTA */}
        <div
          className={`mt-8 max-w-xl text-center transition-opacity duration-500 ${
            isAnimating ? "pointer-events-none opacity-25" : "opacity-100"
          }`}
        >
          <h1 className="font-serif text-3xl font-medium leading-[1.14] tracking-tight text-ink sm:text-5xl">
            Every good kitchen has a story.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-ink-muted">
            Welcome to FoodWise, your little corner for smarter food management
            and less food waste.
          </p>

          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={handleEnter}
              disabled={isAnimating}
              className="sketch-pill sketch-interactive inline-flex items-center justify-center gap-2.5 rounded-full bg-rust px-8 py-3.5 text-sm font-semibold tracking-[0.12em] text-cream transition hover:bg-rust-dark disabled:cursor-not-allowed disabled:opacity-80"
            >
              {isAnimating ? "ENTERING KITCHEN..." : "ENTER THE KITCHEN"}
              <span aria-hidden="true">→</span>
            </button>

            {!user && (
              <Link
                href="/register"
                className="rounded-full border border-ink/40 bg-paper px-6 py-3.5 text-sm font-medium text-ink transition hover:border-ink hover:bg-paper-deep"
              >
                Create free account
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
