import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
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

export const metadata = {
  title: "FoodWise — Smart Hostel Kitchen",
  description:
    "Track groceries, catch expiring food early, and cook budget-friendly hostel meals with less waste.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${fraunces.variable} ${plusJakarta.variable}`}>
      <body className="min-h-screen bg-ivory text-ink antialiased selection:bg-sage-soft selection:text-forest-dark">
        {children}
      </body>
    </html>
  );
}
