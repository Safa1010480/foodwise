// Vintage pen-and-ink hand-drawn SVG doodles for FoodWise.
// Mostly ink-black outlines with restrained rust-orange (#B8532A) and sage (#6F876D) accents.

export function KettleDoodle({ className = "w-16 h-16" }) {
  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Steam wisps */}
      <g className="animate-steam">
        <path
          d="M36 14c-2-3 2-5 0-8M45 12c-2-2.5 1.5-4.5 0-7"
          stroke="#1C1A17"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </g>
      {/* Handle */}
      <path
        d="M25 32c0-13 30-13 30 0"
        stroke="#1C1A17"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      {/* Spout */}
      <path
        d="M22 45c-6-2-10-6-13-11l4-2c3 4 6 6 11 7"
        stroke="#1C1A17"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="#FAF6EE"
      />
      {/* Body */}
      <path
        d="M23 36c-4 8-5 19-2 26 2 4 36 4 38 0 3-7 2-18-2-26-4-3-30-3-34 0Z"
        fill="#FAF6EE"
        stroke="#1C1A17"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Lid & rust knob */}
      <path
        d="M28 35c4-4 20-4 24 0"
        stroke="#1C1A17"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle
        cx="40"
        cy="29"
        r="3"
        fill="#B8532A"
        stroke="#1C1A17"
        strokeWidth="1.6"
      />
      {/* Sketch shading lines */}
      <path
        d="M29 53h22M33 58h14"
        stroke="#1C1A17"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.4"
      />
    </svg>
  );
}

export function TeacupDoodle({ className = "w-14 h-14" }) {
  return (
    <svg
      viewBox="0 0 72 72"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M31 16c-1.5-3 2-5 0-8M39 18c-1.5-2.5 2-4.5 0-7"
        stroke="#1C1A17"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.5"
      />
      {/* Handle */}
      <path
        d="M49 32c7 0 9 5 7 10-1.5 4-5 5-9 4"
        stroke="#1C1A17"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Cup */}
      <path
        d="M19 28h31c0 14-4 23-15.5 23S19 42 19 28Z"
        fill="#FAF6EE"
        stroke="#1C1A17"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      {/* Sage botanical stripe */}
      <path
        d="M21 36c8 2 18 2 27 0"
        stroke="#6F876D"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Saucer */}
      <path
        d="M12 52c8 4 38 4 46 0"
        stroke="#1C1A17"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function HerbPotDoodle({ className = "w-16 h-20" }) {
  return (
    <svg
      viewBox="0 0 72 88"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Stems & sage leaves */}
      <path
        d="M36 48V18M36 38c-7-5-14-6-18-2 4 5 11 7 18 2ZM36 33c7-6 14-7 19-3-4 5-11 7-19 3ZM36 24c-6-6-10-11-6-15 5 2 9 7 6 15ZM36 23c6-5 11-9 8-14-5 2-9 7-8 14Z"
        fill="#DCE5D7"
        stroke="#1C1A17"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Rim */}
      <rect
        x="17"
        y="48"
        width="38"
        height="7"
        rx="2.5"
        fill="#F3DFD5"
        stroke="#1C1A17"
        strokeWidth="1.8"
      />
      {/* Pot body */}
      <path
        d="M21 55l4 24c1 2 21 2 22 0l4-24H21Z"
        fill="#F3DFD5"
        stroke="#1C1A17"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M28 63h16"
        stroke="#B8532A"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function HangingUtensilsDoodle({ className = "w-32 h-20" }) {
  return (
    <svg
      viewBox="0 0 160 88"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Rail */}
      <path
        d="M10 14h140"
        stroke="#1C1A17"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="16" cy="14" r="3" fill="#B8532A" stroke="#1C1A17" strokeWidth="1.5" />
      <circle cx="144" cy="14" r="3" fill="#B8532A" stroke="#1C1A17" strokeWidth="1.5" />

      {/* Wooden Spoon */}
      <path
        d="M42 14v34"
        stroke="#1C1A17"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <ellipse
        cx="42"
        cy="60"
        rx="7"
        ry="12"
        fill="#FAF6EE"
        stroke="#1C1A17"
        strokeWidth="1.8"
      />

      {/* Whisk */}
      <path
        d="M80 14v28"
        stroke="#1C1A17"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M80 42c-9 10-8 25 0 28 8-3 9-18 0-28ZM80 42c-4 10-4 24 0 28 4-4 4-18 0-28Z"
        stroke="#1C1A17"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* Slotted Spatula */}
      <path
        d="M118 14v30"
        stroke="#1C1A17"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <rect
        x="109"
        y="44"
        width="18"
        height="26"
        rx="3"
        fill="#DCE5D7"
        stroke="#1C1A17"
        strokeWidth="1.8"
      />
      <path
        d="M114 50v14M118 50v14M122 50v14"
        stroke="#1C1A17"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function GroceryBasketDoodle({ className = "w-24 h-20" }) {
  return (
    <svg
      viewBox="0 0 112 88"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Baguette sticking out */}
      <path
        d="M28 42L40 16c3-4 10-1 8 4L38 44"
        fill="#F4EFE4"
        stroke="#1C1A17"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M36 25l5 2M33 32l5 2" stroke="#1C1A17" strokeWidth="1.3" strokeLinecap="round" />

      {/* Leafy greens */}
      <path
        d="M55 41c-4-12 2-21 10-20 5 1 6 9 2 19"
        fill="#DCE5D7"
        stroke="#1C1A17"
        strokeWidth="1.7"
      />
      {/* Tomato */}
      <circle
        cx="77"
        cy="36"
        r="9"
        fill="#F3DFD5"
        stroke="#1C1A17"
        strokeWidth="1.8"
      />
      <path d="M74 28l3 2 3-2" stroke="#6F876D" strokeWidth="1.6" strokeLinecap="round" />

      {/* Basket handle */}
      <path
        d="M22 44c6-24 62-24 68 0"
        stroke="#1C1A17"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      {/* Basket body */}
      <path
        d="M16 44h80l-7 31c-1 3-65 3-66 0l-7-31Z"
        fill="#FAF6EE"
        stroke="#1C1A17"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      {/* Weave lines */}
      <path
        d="M20 55h72M23 65h66M38 44l3 31M56 44v31M74 44l-3 31"
        stroke="#1C1A17"
        strokeWidth="1.3"
        strokeLinecap="round"
        opacity="0.5"
      />
    </svg>
  );
}

export function WallCalendarDoodle({ className = "w-20 h-20" }) {
  return (
    <svg
      viewBox="0 0 88 88"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Hanging string & nail */}
      <circle cx="44" cy="10" r="3" fill="#B8532A" stroke="#1C1A17" strokeWidth="1.5" />
      <path d="M44 13L28 24M44 13l16 11" stroke="#1C1A17" strokeWidth="1.5" />
      {/* Board */}
      <rect
        x="16"
        y="24"
        width="56"
        height="52"
        rx="4"
        fill="#FAF6EE"
        stroke="#1C1A17"
        strokeWidth="1.9"
      />
      {/* Top header band */}
      <path
        d="M16 36h56"
        stroke="#1C1A17"
        strokeWidth="1.7"
      />
      <rect x="17" y="25" width="54" height="10" rx="2" fill="#F3DFD5" />
      {/* Grid dots */}
      <path
        d="M27 46h6M41 46h6M55 46h6M27 56h6M41 56h6M55 56h6M27 66h6M41 66h6"
        stroke="#1C1A17"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Circled reminder date */}
      <circle cx="58" cy="65" r="5" stroke="#B8532A" strokeWidth="1.8" />
    </svg>
  );
}

export function KitchenNotebookDoodle({ className = "w-20 h-20" }) {
  return (
    <svg
      viewBox="0 0 88 88"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Notebook cover */}
      <rect
        x="20"
        y="16"
        width="46"
        height="58"
        rx="4"
        fill="#FAF6EE"
        stroke="#1C1A17"
        strokeWidth="1.9"
      />
      {/* Binding spine */}
      <path d="M28 16v58" stroke="#1C1A17" strokeWidth="1.6" />
      {/* Label patch */}
      <rect
        x="34"
        y="28"
        width="24"
        height="16"
        rx="2"
        fill="#DCE5D7"
        stroke="#1C1A17"
        strokeWidth="1.5"
      />
      <path
        d="M38 35h16M38 39h10"
        stroke="#1C1A17"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {/* Bookmark ribbon */}
      <path
        d="M52 74v9l4-3 4 3v-9"
        fill="#B8532A"
        stroke="#1C1A17"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Pencil */}
      <path
        d="M62 56l14-14 4 4-14 14-6 2 2-6Z"
        fill="#F3DFD5"
        stroke="#1C1A17"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PantryJarDoodle({ className = "w-12 h-14" }) {
  return (
    <svg
      viewBox="0 0 56 68"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="16"
        y="10"
        width="24"
        height="7"
        rx="2"
        fill="#DCE5D7"
        stroke="#1C1A17"
        strokeWidth="1.7"
      />
      <path
        d="M18 17h20l5 8v30c0 3-2 5-5 5H18c-3 0-5-2-5-5V25l5-8Z"
        fill="#FAF6EE"
        stroke="#1C1A17"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <rect
        x="19"
        y="31"
        width="18"
        height="13"
        rx="2"
        fill="#F4EFE4"
        stroke="#1C1A17"
        strokeWidth="1.3"
      />
      <path d="M23 37h10M25 40h6" stroke="#1C1A17" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

export function KitchenTowelDoodle({ className = "w-14 h-18" }) {
  return (
    <svg
      viewBox="0 0 64 80"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="32" cy="10" r="3" fill="#1C1A17" />
      <path
        d="M32 13L18 28l-2 42c6-2 10 2 16 0 6 2 10-2 16 0l-2-42-14-15Z"
        fill="#FAF6EE"
        stroke="#1C1A17"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M18 54h28M17 60h30"
        stroke="#B8532A"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function VintageCameraDoodle({ className = "w-20 h-20" }) {
  return (
    <svg
      viewBox="0 0 88 88"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Flash & shutter button */}
      <rect
        x="24"
        y="21"
        width="10"
        height="5"
        rx="1.5"
        fill="#B8532A"
        stroke="#1C1A17"
        strokeWidth="1.6"
      />
      <path
        d="M35 26l4-7h16l4 7"
        fill="#F4EFE4"
        stroke="#1C1A17"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Camera body */}
      <rect
        x="14"
        y="26"
        width="60"
        height="40"
        rx="7"
        fill="#FAF6EE"
        stroke="#1C1A17"
        strokeWidth="1.9"
      />
      {/* Vintage sage stripe */}
      <path d="M15 38h58" stroke="#6F876D" strokeWidth="2.4" />
      {/* Lens */}
      <circle
        cx="46"
        cy="47"
        r="12"
        fill="#F4EFE4"
        stroke="#1C1A17"
        strokeWidth="1.9"
      />
      <circle
        cx="46"
        cy="47"
        r="6.5"
        fill="#DCE5D7"
        stroke="#1C1A17"
        strokeWidth="1.6"
      />
      <circle cx="43.5" cy="44.5" r="1.8" fill="#FAF6EE" />
      {/* Viewfinder */}
      <rect
        x="21"
        y="31"
        width="8"
        height="5"
        rx="1"
        fill="#F3DFD5"
        stroke="#1C1A17"
        strokeWidth="1.4"
      />
    </svg>
  );
}

export function ScanLogbookDoodle({ className = "w-20 h-20" }) {
  return (
    <svg
      viewBox="0 0 88 88"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Back page */}
      <rect
        x="18"
        y="16"
        width="44"
        height="56"
        rx="4"
        fill="#FAF6EE"
        stroke="#1C1A17"
        strokeWidth="1.9"
      />
      {/* Photo thumbnail box */}
      <rect
        x="25"
        y="24"
        width="18"
        height="14"
        rx="2"
        fill="#DCE5D7"
        stroke="#1C1A17"
        strokeWidth="1.5"
      />
      <path
        d="M47 28h9M47 34h7M25 47h30M25 54h24M25 61h18"
        stroke="#1C1A17"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Magnifying glass */}
      <circle
        cx="61"
        cy="56"
        r="10"
        fill="#F3DFD5"
        stroke="#1C1A17"
        strokeWidth="1.8"
      />
      <path
        d="M68 63l8 8"
        stroke="#B8532A"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function RecipeBookDoodle({ className = "w-20 h-20" }) {
  return (
    <svg
      viewBox="0 0 88 88"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Open vintage cookbook pages */}
      <path
        d="M14 26c10-5 22-4 30 3 8-7 20-8 30-3v40c-10-4-22-3-30 3-8-6-20-7-30-3V26Z"
        fill="#FAF6EE"
        stroke="#1C1A17"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      {/* Center spine */}
      <path d="M44 29v40" stroke="#1C1A17" strokeWidth="1.7" />
      {/* Left page lines */}
      <path
        d="M21 37h16M21 44h14M21 51h16M21 58h11"
        stroke="#1C1A17"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Right page herb sketch */}
      <path
        d="M59 57V36M59 48c-4-3-8-3-10-1 2 3 6 4 10 1ZM59 43c4-3 8-3 10-1-2 3-6 4-10 1Z"
        fill="#DCE5D7"
        stroke="#1C1A17"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Bookmark ribbon */}
      <path
        d="M52 24v12l3-2.5 3 2.5V24"
        fill="#B8532A"
        stroke="#1C1A17"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function WasteJournalDoodle({ className = "w-20 h-20" }) {
  return (
    <svg
      viewBox="0 0 88 88"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Clipboard / journal frame */}
      <rect
        x="18"
        y="18"
        width="52"
        height="56"
        rx="5"
        fill="#FAF6EE"
        stroke="#1C1A17"
        strokeWidth="1.9"
      />
      {/* Top clip */}
      <rect
        x="33"
        y="12"
        width="22"
        height="10"
        rx="3"
        fill="#F3DFD5"
        stroke="#1C1A17"
        strokeWidth="1.7"
      />
      {/* Hand-drawn bar chart */}
      <path
        d="M27 62h34"
        stroke="#1C1A17"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <rect
        x="30"
        y="46"
        width="7"
        height="16"
        rx="1.5"
        fill="#DCE5D7"
        stroke="#1C1A17"
        strokeWidth="1.5"
      />
      <rect
        x="41"
        y="36"
        width="7"
        height="26"
        rx="1.5"
        fill="#DCE5D7"
        stroke="#1C1A17"
        strokeWidth="1.5"
      />
      <rect
        x="52"
        y="50"
        width="7"
        height="12"
        rx="1.5"
        fill="#F3DFD5"
        stroke="#B8532A"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export function KitchenWindowHerbDoodle({ className = "w-32 h-36" }) {
  return (
    <svg
      viewBox="0 0 132 148"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Window frame */}
      <rect
        x="16"
        y="10"
        width="100"
        height="108"
        rx="50"
        fill="#FFFDF8"
        stroke="#1C1A17"
        strokeWidth="2"
      />
      <rect
        x="23"
        y="17"
        width="86"
        height="94"
        rx="43"
        fill="#EDF1E9"
        stroke="#1C1A17"
        strokeWidth="1.5"
      />
      {/* Window panes */}
      <path
        d="M66 17v94M23 64h86"
        stroke="#1C1A17"
        strokeWidth="1.6"
      />
      {/* Subtle sun rays inside window */}
      <path
        d="M38 34l10 10M48 28l8 8"
        stroke="#1C1A17"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.35"
      />
      {/* Windowsill */}
      <rect
        x="10"
        y="114"
        width="112"
        height="9"
        rx="3"
        fill="#F4EFE4"
        stroke="#1C1A17"
        strokeWidth="1.9"
      />
      {/* Potted herb sitting on the sill */}
      <path
        d="M66 94V74M66 87c-6-4-11-4-14-1 3 4 9 5 14 1ZM66 83c6-5 12-5 15-2-3 4-9 6-15 2ZM66 76c-4-5-7-9-4-12 4 1 7 6 4 12Z"
        fill="#DCE5D7"
        stroke="#1C1A17"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        x="52"
        y="94"
        width="28"
        height="5"
        rx="1.5"
        fill="#F3DFD5"
        stroke="#1C1A17"
        strokeWidth="1.6"
      />
      <path
        d="M55 99l3 15h16l3-15H55Z"
        fill="#F3DFD5"
        stroke="#1C1A17"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M60 106h12" stroke="#B8532A" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export function HangingPansDoodle({ className = "w-36 h-24" }) {
  return (
    <svg
      viewBox="0 0 160 104"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Wall rail */}
      <path
        d="M12 14h136"
        stroke="#1C1A17"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="16" cy="14" r="3" fill="#B8532A" stroke="#1C1A17" strokeWidth="1.5" />
      <circle cx="144" cy="14" r="3" fill="#B8532A" stroke="#1C1A17" strokeWidth="1.5" />

      {/* Hanging frying pan (sways gently) */}
      <g className="animate-sway" style={{ transformOrigin: "44px 14px" }}>
        <path d="M44 14v28" stroke="#1C1A17" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="44" cy="64" r="22" fill="#FAF6EE" stroke="#1C1A17" strokeWidth="2" />
        <circle cx="44" cy="64" r="15" fill="#F4EFE4" stroke="#1C1A17" strokeWidth="1.3" />
        <circle cx="44" cy="24" r="2.2" fill="#B8532A" />
      </g>

      {/* Hanging saucepan */}
      <g className="animate-sway" style={{ transformOrigin: "96px 14px", animationDelay: "0.7s" }}>
        <path d="M96 14v24" stroke="#1C1A17" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="96" cy="54" r="16" fill="#F3DFD5" stroke="#1C1A17" strokeWidth="1.9" />
        <circle cx="96" cy="54" r="10" fill="#FAF6EE" stroke="#1C1A17" strokeWidth="1.2" />
      </g>

      {/* Hanging wooden ladle */}
      <g className="animate-sway" style={{ transformOrigin: "130px 14px", animationDelay: "1.3s" }}>
        <path d="M130 14v42" stroke="#1C1A17" strokeWidth="1.8" strokeLinecap="round" />
        <path
          d="M121 56h18c0 9-4 13-9 13s-9-4-9-13Z"
          fill="#DCE5D7"
          stroke="#1C1A17"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

export function JarShelfDoodle({ className = "w-36 h-24" }) {
  return (
    <svg
      viewBox="0 0 160 96"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Jar 1 (tall pasta/daal jar) */}
      <rect x="20" y="20" width="24" height="6" rx="2" fill="#B8532A" stroke="#1C1A17" strokeWidth="1.6" />
      <rect x="17" y="26" width="30" height="44" rx="5" fill="#FAF6EE" stroke="#1C1A17" strokeWidth="1.8" />
      <rect x="23" y="39" width="18" height="14" rx="2" fill="#F4EFE4" stroke="#1C1A17" strokeWidth="1.2" />
      <path d="M27 45h10M28 49h8" stroke="#1C1A17" strokeWidth="1.2" strokeLinecap="round" />

      {/* Jar 2 (spice jar) */}
      <rect x="64" y="34" width="20" height="6" rx="2" fill="#DCE5D7" stroke="#1C1A17" strokeWidth="1.6" />
      <rect x="61" y="40" width="26" height="30" rx="5" fill="#FAF6EE" stroke="#1C1A17" strokeWidth="1.8" />
      <path d="M67 54h14M69 59h10" stroke="#B8532A" strokeWidth="1.4" strokeLinecap="round" />

      {/* Jar 3 (stacked bowls) */}
      <path
        d="M102 52h36c0 11-8 18-18 18s-18-7-18-18Z"
        fill="#DCE5D7"
        stroke="#1C1A17"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M107 40h26c0 7-6 12-13 12s-13-5-13-12Z"
        fill="#FAF6EE"
        stroke="#1C1A17"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />

      {/* Wooden wall shelf & brackets */}
      <rect x="8" y="70" width="144" height="8" rx="3" fill="#F4EFE4" stroke="#1C1A17" strokeWidth="1.9" />
      <path d="M26 78v10M134 78v10" stroke="#1C1A17" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Draws an individual shelf item as a hand-drawn bottle, box, or jar,
 * with a soft expiry tint (sage = fresh, warm rust = soon, terracotta = past).
 */
export function StorageContainerDoodle({
  category,
  storage,
  expiryStatus = "fresh",
  className = "w-11 h-12",
}) {
  const fill =
    expiryStatus === "expired"
      ? "#F3DFD5"
      : expiryStatus === "expiring_soon"
        ? "#FCEAD9"
        : "#DCE5D7";
  const accent =
    expiryStatus === "expired"
      ? "#A63D28"
      : expiryStatus === "expiring_soon"
        ? "#B8532A"
        : "#6F876D";

  // Bottle for Dairy & Beverages
  if (category === "Dairy" || category === "Beverages") {
    return (
      <svg viewBox="0 0 48 56" fill="none" aria-hidden="true" className={className}>
        <rect x="19" y="5" width="10" height="5" rx="1.5" fill={accent} stroke="#1C1A17" strokeWidth="1.6" />
        <path
          d="M20 10h8l4 10v28c0 2-1.5 3-3.5 3h-9c-2 0-3.5-1-3.5-3V20l4-10Z"
          fill="#FAF6EE"
          stroke="#1C1A17"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <rect x="17" y="25" width="14" height="14" rx="2" fill={fill} stroke="#1C1A17" strokeWidth="1.3" />
        <path d="M20 31h8M21 35h6" stroke="#1C1A17" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    );
  }

  // Vintage Box for Grains, Protein, Other
  if (category === "Grains" || category === "Protein" || category === "Other") {
    return (
      <svg viewBox="0 0 48 56" fill="none" aria-hidden="true" className={className}>
        <path
          d="M11 16l6-6h20l-6 6H11Z"
          fill={fill}
          stroke="#1C1A17"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <rect x="11" y="16" width="20" height="33" rx="2" fill="#FAF6EE" stroke="#1C1A17" strokeWidth="1.8" />
        <path
          d="M31 16l6-6v33l-6 6V16Z"
          fill="#F4EFE4"
          stroke="#1C1A17"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <rect x="14.5" y="24" width="13" height="13" rx="1.5" fill={fill} stroke="#1C1A17" strokeWidth="1.2" />
        <path d="M17 30h8" stroke={accent} strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }

  // Mason / Spice Jar for Spices, Pantry, Produce (default)
  const lidColor = storage === "spices" ? "#B8532A" : accent;
  return (
    <svg viewBox="0 0 48 56" fill="none" aria-hidden="true" className={className}>
      <rect x="14" y="8" width="20" height="6" rx="2" fill={lidColor} stroke="#1C1A17" strokeWidth="1.6" />
      <path
        d="M15 14h18l4 6v26c0 2.5-2 4-4.5 4h-17c-2.5 0-4.5-1.5-4.5-4V20l4-6Z"
        fill="#FAF6EE"
        stroke="#1C1A17"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <rect x="15" y="26" width="18" height="13" rx="2" fill={fill} stroke="#1C1A17" strokeWidth="1.3" />
      <path d="M19 31h10M20 35h8" stroke="#1C1A17" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

// Category-specific small vintage food doodle for inventory cards
export function FoodCategoryDoodle({ category, className = "w-9 h-9" }) {
  switch (category) {
    case "Produce":
      return (
        <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
          <circle cx="20" cy="23" r="11" fill="#F3DFD5" stroke="#1C1A17" strokeWidth="1.7" />
          <path
            d="M20 12c-3-4-7-4-9-2 3 2 6 3 9 2ZM20 12c3-4 7-4 9-2-3 2-6 3-9 2ZM20 8v5"
            fill="#DCE5D7"
            stroke="#1C1A17"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "Dairy":
      return (
        <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
          <path
            d="M14 14l3-6h6l3 6v19H14V14Z"
            fill="#FAF6EE"
            stroke="#1C1A17"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M14 14h12M17 22h6" stroke="#6F876D" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case "Grains":
      return (
        <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
          <path
            d="M10 24c0-7 4-11 10-11s10 4 10 11v6H10v-6Z"
            fill="#F4EFE4"
            stroke="#1C1A17"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M15 17l3 4M21 16l3 4" stroke="#B8532A" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case "Protein":
      return (
        <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
          <path
            d="M20 9c-6 0-10 9-10 15a10 10 0 0 0 20 0c0-6-4-15-10-15Z"
            fill="#FAF6EE"
            stroke="#1C1A17"
            strokeWidth="1.7"
          />
          <circle cx="20" cy="24" r="3.5" fill="#F3DFD5" stroke="#B8532A" strokeWidth="1.4" />
        </svg>
      );
    case "Spices":
      return (
        <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
          <path
            d="M10 20h20c0 8-4 12-10 12s-10-4-10-12Z"
            fill="#DCE5D7"
            stroke="#1C1A17"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M23 19l6-8" stroke="#1C1A17" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case "Beverages":
      return (
        <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
          <path
            d="M11 15h16c0 9-2.5 14-8 14s-8-5-8-14Z"
            fill="#FAF6EE"
            stroke="#1C1A17"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M27 17c4 0 5 3 4 6-1 2-3 2.5-5 2" stroke="#1C1A17" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M10 31h18" stroke="#1C1A17" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case "Pantry":
      return <PantryJarDoodle className={className} />;
    default:
      return (
        <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
          <path
            d="M9 21h22c0 7-4.5 10-11 10S9 28 9 21Z"
            fill="#F4EFE4"
            stroke="#1C1A17"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M14 16c2-2 10-2 12 0" stroke="#6F876D" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
  }
}
