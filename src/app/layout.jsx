import { Caveat, Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const caveat = Caveat({
  subsets: ["latin"],
  variable: "--font-caveat",
  weight: ["500", "600", "700"],
  display: "swap",
});

export const metadata = {
  title: "FoodWise — Step Inside Your Little Kitchen",
  description:
    "Your illustrated hostel kitchen for tracking groceries, catching expiring food early, and reducing food waste.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${plusJakarta.variable} ${caveat.variable}`}
    >
      <body className="min-h-screen bg-cream text-ink antialiased selection:bg-rust-soft selection:text-ink">
        {children}
      </body>
    </html>
  );
}
