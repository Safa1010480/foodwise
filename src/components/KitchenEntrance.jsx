"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  HangingPansDoodle,
  HangingUtensilsDoodle,
  JarShelfDoodle,
  KettleDoodle,
  KitchenWindowHerbDoodle,
  PantryJarDoodle,
  RecipeBookDoodle,
  TeacupDoodle,
  VintageCameraDoodle,
  WallCalendarDoodle,
} from "@/components/KitchenDoodles";

const HOW_IT_WORKS_CARDS = [
  {
    step: "01",
    title: "Snap your groceries",
    detail:
      "Photograph groceries or receipts on your phone. FoodWise compresses the image, extracts items, and lets you confirm every expiry date.",
    Doodle: VintageCameraDoodle,
  },
  {
    step: "02",
    title: "Get expiry alerts",
    detail:
      "Track shelf dates in Pakistan time and spot anything due within 3 days on your kitchen reminder board before it spoils.",
    Doodle: WallCalendarDoodle,
  },
  {
    step: "03",
    title: "Cook what you have",
    detail:
      "Get simple recipes ranked by what is already in your kitchen and expiring soon, with AI ingredient substitutions.",
    Doodle: RecipeBookDoodle,
  },
];

export default function KitchenEntrance({ user }) {
  const router = useRouter();
  // Phases: "idle" -> "opening" -> "walking" -> "curtain"
  const [phase, setPhase] = useState("idle");
  const timersRef = useRef([]);
  const navigatedRef = useRef(false);

  const destination = user ? "/kitchen" : "/login?next=/kitchen";
  const isAnimating = phase !== "idle";
  const doorsOpen =
    phase === "opening" || phase === "walking" || phase === "curtain";
  const isWalkingIn = phase === "walking" || phase === "curtain";
  const showCurtain = phase === "curtain";

  useEffect(() => {
    router.prefetch(destination);
  }, [router, destination]);

  const finishNavigation = useCallback(() => {
    if (navigatedRef.current) return;
    navigatedRef.current = true;
    timersRef.current.forEach((id) => clearTimeout(id));
    try {
      sessionStorage.setItem("foodwise:just-entered", "1");
    } catch {
      // Ignore storage restrictions
    }
    router.push(destination);
  }, [destination, router]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => clearTimeout(id));
    };
  }, []);

  // Allow skipping the transition with Escape or Enter
  useEffect(() => {
    if (!isAnimating) return;
    function onKeyDown(e) {
      if (e.key === "Escape" || e.key === "Enter") {
        finishNavigation();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isAnimating, finishNavigation]);

  function handleEnter() {
    if (isAnimating) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      finishNavigation();
      return;
    }

    // Complete sequence under 1 second (850ms total), skippable at any point
    setPhase("opening");

    const tWalk = setTimeout(() => {
      setPhase("walking");
    }, 360);

    const tCurtain = setTimeout(() => {
      setPhase("curtain");
    }, 640);

    const tNav = setTimeout(() => {
      finishNavigation();
    }, 860);

    timersRef.current = [tWalk, tCurtain, tNav];
  }

  return (
    <div
      className={`relative w-full overflow-x-hidden ${
        isWalkingIn ? "camera-push-in" : ""
      }`}
    >
      {/* Skippable warm cream transition veil */}
      <div
        aria-hidden={!showCurtain}
        onClick={isAnimating ? finishNavigation : undefined}
        className={`cream-curtain fixed inset-0 z-50 flex flex-col items-center justify-center bg-cream px-6 text-center ${
          showCurtain ? "cream-curtain-visible cursor-pointer" : ""
        }`}
      >
        <TeacupDoodle className="h-16 w-16" />
        <p className="mt-2 font-hand text-2xl font-semibold text-rust">
          {user ? "Stepping into your kitchen..." : "Opening the kitchen door..."}
        </p>
        <button
          type="button"
          onClick={finishNavigation}
          className="mt-3 rounded-full border border-ink/40 bg-paper px-3.5 py-1 text-xs font-medium text-ink"
        >
          Skip →
        </button>
      </div>

      {/* SECTION 1: Illustrated Kitchen Wall & Arched Doors */}
      <section className="kitchen-tile-wall border-b-2 border-ink">
        <div className="mx-auto flex w-full max-w-5xl flex-col items-center px-4 pt-5 sm:px-8 sm:pt-8">
          {/* Top Navigation Bar */}
          <header
            className={`flex w-full items-center justify-between gap-3 transition-opacity duration-300 ${
              isAnimating ? "pointer-events-none opacity-25" : "opacity-100"
            }`}
          >
            <div className="flex items-center gap-2">
              <TeacupDoodle className="h-9 w-9 shrink-0" />
              <div>
                <span className="font-serif text-xl font-semibold tracking-tight text-ink">
                  FoodWise
                </span>
                <p className="hidden font-hand text-sm text-rust sm:block">
                  kitchen companion
                </p>
              </div>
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
                    className="rounded-full border border-ink/40 bg-paper px-4 py-1.5 text-xs font-semibold text-ink transition hover:border-ink hover:bg-paper-deep sm:text-sm"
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

          {/* Headline & One-Line Value Proposition */}
          <div
            className={`mt-7 max-w-2xl text-center transition-opacity duration-300 sm:mt-9 ${
              isAnimating ? "pointer-events-none opacity-25" : "opacity-100"
            }`}
          >
            <p className="font-hand text-xl font-semibold text-rust">
              Welcome to your little kitchen
            </p>
            <h1 className="mt-1 font-serif text-4xl font-medium leading-[1.1] tracking-tight text-ink sm:text-5xl">
              Cook it before it spoils
            </h1>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={handleEnter}
                disabled={isAnimating}
                className="sketch-pill sketch-interactive inline-flex items-center justify-center gap-2 rounded-full bg-rust px-7 py-3 text-xs font-semibold tracking-[0.12em] text-cream transition hover:bg-rust-dark disabled:opacity-75 sm:text-sm"
              >
                {isAnimating ? "OPENING DOORS..." : "ENTER THE KITCHEN"}
                <span aria-hidden="true">→</span>
              </button>

              {!user && (
                <>
                  <Link
                    href="/register"
                    className="rounded-full border-[1.5px] border-ink bg-paper px-5 py-3 text-xs font-semibold text-ink transition hover:bg-paper-deep sm:text-sm"
                  >
                    Register
                  </Link>
                  <Link
                    href="/login"
                    className="rounded-full border border-ink/40 bg-cream px-5 py-3 text-xs font-medium text-ink transition hover:border-ink sm:text-sm"
                  >
                    Sign in
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Kitchen Wall Scene: Shelves, Window, Hanging Pans & Centerpiece Arched Doors */}
          <div className="entrance-camera relative mt-8 w-full">
            {/* Mobile compact wall accents (sits neatly above doors with zero overflow) */}
            <div className="mb-3 flex items-end justify-between px-2 md:hidden">
              <JarShelfDoodle className="h-16 w-24" />
              <HangingPansDoodle className="h-16 w-24" />
            </div>

            <div className="grid grid-cols-1 items-end gap-4 md:grid-cols-12">
              {/* LEFT WALL: Shelf with jars + Kettle with rising steam on wooden counter */}
              <div className="hidden flex-col items-center justify-end gap-4 md:col-span-3 md:flex">
                <JarShelfDoodle className="h-24 w-40" />

                {/* Left wooden counter segment */}
                <div className="w-full">
                  <div className="relative z-10 flex items-end justify-center gap-2 px-2">
                    <KettleDoodle className="-mb-3.5 h-20 w-20" />
                    <TeacupDoodle className="-mb-3 h-12 w-12" />
                  </div>
                  <div className="relative z-0 h-4 w-full rounded-t-md border-2 border-b-0 border-ink bg-paper-deep" />
                  <div className="flex h-24 w-full items-center justify-center border-x-2 border-ink bg-paper p-3">
                    <div className="flex h-full w-full items-center justify-center rounded-sm border border-ink/50 bg-cream/80">
                      <span className="h-2 w-8 rounded-full border border-ink bg-rust" />
                    </div>
                  </div>
                </div>
              </div>

              {/* CENTERPIECE: Swaying Utensils + FOODWISE Sign + Arched Double Kitchen Doors */}
              <div className="flex flex-col items-center md:col-span-6">
                <div className="flex flex-col items-center">
                  <div className="animate-sway">
                    <HangingUtensilsDoodle className="h-12 w-28 sm:h-14 sm:w-32" />
                  </div>

                  {/* Hanging FOODWISE sign */}
                  <div className="relative -mt-2 flex flex-col items-center">
                    <svg
                      viewBox="0 0 180 28"
                      fill="none"
                      aria-hidden="true"
                      className="h-6 w-36"
                    >
                      <circle
                        cx="90"
                        cy="5"
                        r="3"
                        fill="#B8532A"
                        stroke="#1C1A17"
                        strokeWidth="1.5"
                      />
                      <path
                        d="M90 8L34 26M90 8l56 18"
                        stroke="#1C1A17"
                        strokeWidth="1.4"
                      />
                    </svg>
                    <div className="sketch-card-light -mt-1 rounded-xl px-5 py-1 text-center">
                      <span className="block font-serif text-sm font-semibold tracking-[0.22em] text-ink sm:text-base">
                        FOODWISE
                      </span>
                    </div>
                  </div>
                </div>

                {/* Arched Double Doors */}
                <div
                  className={`door-stage relative mt-3 w-full max-w-[300px] sm:max-w-[340px] ${
                    doorsOpen ? "doors-open" : ""
                  }`}
                >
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
                    className={`group relative h-[300px] w-full overflow-visible rounded-t-[155px] border-2 border-b-0 border-ink bg-[#6E8266] p-2.5 pb-0 shadow-[4px_0_0_rgba(28,26,23,0.14),inset_0_2px_6px_rgba(28,26,23,0.18)] sm:h-[340px] ${
                      isAnimating ? "cursor-default" : "cursor-pointer"
                    }`}
                  >
                    {/* Warm kitchen interior revealed behind doors */}
                    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-t-[144px] border border-b-0 border-ink/60 bg-[#FDF5E6] px-4 text-center">
                      <div
                        aria-hidden="true"
                        className="warm-kitchen-glow pointer-events-none absolute inset-0"
                      />

                      <div className="relative z-10 flex flex-col items-center">
                        <div className="flex items-end justify-center gap-2">
                          <PantryJarDoodle className="h-12 w-10" />
                          <KettleDoodle className="h-14 w-14" />
                          <TeacupDoodle className="h-11 w-11" />
                        </div>
                        <div className="mt-1 h-[2px] w-40 rounded-full bg-ink/60" />
                        <p className="mt-3 font-hand text-2xl font-semibold text-rust">
                          Step right in...
                        </p>
                      </div>

                      {/* Left Painted Sage Wood Door */}
                      <div
                        style={{
                          backgroundImage:
                            "linear-gradient(105deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0) 45%, rgba(28,26,23,0.12) 100%)",
                        }}
                        className="kitchen-door-left absolute inset-y-0 left-0 z-20 w-1/2 rounded-tl-[144px] border-r border-ink bg-[#8FA387] p-2.5 shadow-[inset_-3px_0_6px_rgba(28,26,23,0.14)]"
                      >
                        <div className="flex h-full flex-col justify-between rounded-tl-[132px] border border-ink/85 bg-[#8FA387] p-2 shadow-[inset_1px_1px_0_rgba(255,255,255,0.22),inset_-2px_-2px_5px_rgba(28,26,23,0.12)]">
                          <div className="grid h-24 grid-cols-2 grid-rows-2 gap-1 overflow-hidden rounded-tl-[116px] border border-ink/85 bg-[#768A6E] p-1 shadow-[inset_0_2px_4px_rgba(28,26,23,0.18)] sm:h-28">
                            <div className="rounded-tl-[108px] border border-ink/55 bg-[#FAF6EE]" />
                            <div className="border border-ink/55 bg-[#FAF6EE]" />
                            <div className="border border-ink/55 bg-[#FAF6EE]" />
                            <div className="border border-ink/55 bg-[#FAF6EE]" />
                          </div>

                          <div className="flex items-center justify-end pr-1">
                            <span className="h-6 w-2.5 rounded-full border border-ink bg-rust shadow-[1px_1px_0_rgba(28,26,23,0.3)] transition group-hover:scale-110" />
                          </div>

                          <div className="h-22 rounded-sm border border-ink/80 bg-[#7B9073] p-1.5 shadow-[inset_2px_2px_5px_rgba(28,26,23,0.18),inset_-1px_-1px_0_rgba(255,255,255,0.18)] sm:h-26">
                            <div className="h-full w-full border border-dashed border-ink/35 bg-[#83977B]/70" />
                          </div>
                        </div>
                      </div>

                      {/* Right Painted Sage Wood Door */}
                      <div
                        style={{
                          backgroundImage:
                            "linear-gradient(75deg, rgba(28,26,23,0.12) 0%, rgba(255,255,255,0) 55%, rgba(255,255,255,0.14) 100%)",
                        }}
                        className="kitchen-door-right absolute inset-y-0 right-0 z-20 w-1/2 rounded-tr-[144px] border-l border-ink bg-[#8FA387] p-2.5 shadow-[inset_3px_0_6px_rgba(28,26,23,0.14)]"
                      >
                        <div className="flex h-full flex-col justify-between rounded-tr-[132px] border border-ink/85 bg-[#8FA387] p-2 shadow-[inset_-1px_1px_0_rgba(255,255,255,0.22),inset_2px_-2px_5px_rgba(28,26,23,0.12)]">
                          <div className="grid h-24 grid-cols-2 grid-rows-2 gap-1 overflow-hidden rounded-tr-[116px] border border-ink/85 bg-[#768A6E] p-1 shadow-[inset_0_2px_4px_rgba(28,26,23,0.18)] sm:h-28">
                            <div className="border border-ink/55 bg-[#FAF6EE]" />
                            <div className="rounded-tr-[108px] border border-ink/55 bg-[#FAF6EE]" />
                            <div className="border border-ink/55 bg-[#FAF6EE]" />
                            <div className="border border-ink/55 bg-[#FAF6EE]" />
                          </div>

                          <div className="flex items-center justify-start pl-1">
                            <span className="h-6 w-2.5 rounded-full border border-ink bg-rust shadow-[1px_1px_0_rgba(28,26,23,0.3)] transition group-hover:scale-110" />
                          </div>

                          <div className="h-22 rounded-sm border border-ink/80 bg-[#7B9073] p-1.5 shadow-[inset_-2px_2px_5px_rgba(28,26,23,0.18),inset_1px_-1px_0_rgba(255,255,255,0.18)] sm:h-26">
                            <div className="h-full w-full border border-dashed border-ink/35 bg-[#83977B]/70" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* RIGHT WALL: Paned Window with Herb Pot + Hanging Pans on wooden counter */}
              <div className="hidden flex-col items-center justify-end gap-3 md:col-span-3 md:flex">
                <KitchenWindowHerbDoodle className="h-36 w-32" />
                <HangingPansDoodle className="h-22 w-36" />

                {/* Right wooden counter segment */}
                <div className="w-full">
                  <div className="h-4 w-full rounded-t-md border-2 border-b-0 border-ink bg-paper-deep" />
                  <div className="flex h-24 w-full items-center justify-center border-x-2 border-ink bg-paper p-3">
                    <div className="flex h-full w-full items-center justify-center rounded-sm border border-ink/50 bg-cream/80">
                      <span className="h-2 w-8 rounded-full border border-ink bg-rust" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Illustrated Wooden Kitchen Floor Strip */}
        <div className="relative w-full border-t-2 border-ink bg-paper-deep py-4">
          <div className="mx-auto flex max-w-5xl flex-col items-center justify-center px-4">
            {/* Woven welcome mat right below the arched doors */}
            <button
              type="button"
              onClick={handleEnter}
              disabled={isAnimating}
              className="rounded-full border-[1.5px] border-ink bg-cream px-6 py-1 font-hand text-base text-ink transition hover:bg-rust-soft hover:text-rust-dark disabled:opacity-60"
            >
              click the doors to step inside
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 2: "How it works" as Three Illustrated Recipe Cards */}
      <section
        aria-labelledby="how-it-works-heading"
        className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-8 sm:py-16"
      >
        <div className="text-center">
          <p className="font-hand text-xl font-semibold text-rust">
            Three simple steps
          </p>
          <h2
            id="how-it-works-heading"
            className="mt-1 font-serif text-3xl font-medium text-ink sm:text-4xl"
          >
            How it works
          </h2>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
          {HOW_IT_WORKS_CARDS.map(({ step, title, detail, Doodle }) => (
            <article
              key={step}
              className="recipe-index-card flex flex-col justify-between rounded-2xl p-5"
            >
              <div>
                <div className="flex items-center justify-between border-b border-rust/40 pb-2">
                  <span className="font-hand text-lg font-bold text-rust">
                    Recipe Card {step}
                  </span>
                  <span className="h-2.5 w-2.5 rounded-full border border-ink bg-sage-soft" />
                </div>

                <div className="my-5 flex justify-center">
                  <Doodle className="h-20 w-20" />
                </div>

                <h3 className="font-serif text-xl font-medium text-ink">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {detail}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* SECTION 3: Privacy Footer */}
      <footer className="border-t-[1.5px] border-ink/30 bg-paper/75">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-3 px-4 py-8 text-xs leading-relaxed text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div className="max-w-2xl">
            <p className="font-semibold text-ink">Photo &amp; Data Privacy</p>
            <p className="mt-1">
              Uploaded grocery photos are compressed in your browser, stored for
              your personal scan history, and sent to Google Gemini solely to
              extract grocery items. Your inventory, scans, and shopping list
              are private to your account.
            </p>
          </div>
          <p className="shrink-0 font-hand text-base text-ink">
            FoodWise · Little Kitchen
          </p>
        </div>
      </footer>
    </div>
  );
}
