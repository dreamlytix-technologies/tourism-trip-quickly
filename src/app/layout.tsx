import type { Metadata, Viewport } from "next";
import { Baloo_Da_2, Hind_Siliguri } from "next/font/google";
import "./globals.css";
import { ChatButton } from "@/components/chat/chat-button";
import { ContactBar } from "@/components/shell/contact-bar";
import { Footer } from "@/components/shell/footer";
import { PublicOnly } from "@/components/shell/public-only";
import { SITE } from "@/lib/site";

const body = Hind_Siliguri({ weight: ["400", "600"], subsets: ["latin", "latin-ext"], variable: "--font-body", display: "swap" });
const heading = Baloo_Da_2({ subsets: ["latin", "latin-ext"], variable: "--font-heading", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: "Trip Quickly | Group tours from Kolkata", template: "%s | Trip Quickly" },
  description: "Group tours from Kolkata across India and abroad. See the route, day plan, meals and price before you book. Branches across West Bengal.",
  openGraph: { siteName: SITE.name, type: "website", locale: "en_IN", images: ["/og.jpg"] },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: [{ media: "(prefers-color-scheme: light)", color: "#eef6ff" }, { media: "(prefers-color-scheme: dark)", color: "#0c1033" }] };
/** Runs before the first paint, so the page never flashes the wrong mode. The admin panel is always light. */
const THEME = `(function(){var t;try{t=localStorage.getItem("theme")}catch(e){}document.documentElement.dataset.theme=/^\\/admin(\\/|$)/.test(location.pathname)?"light":t==="light"||t==="dark"?t:matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // data-scroll-behavior: a new page opens at its top at once. Links within a page still glide.
    <html lang="en-IN" data-scroll-behavior="smooth" suppressHydrationWarning className={`${body.variable} ${heading.variable}`}>
      <head><script dangerouslySetInnerHTML={{ __html: THEME }} /></head>
      <body className="flex min-h-dvh flex-col pb-24 md:pb-0">
        <a href="#main" className="btn-main sr-only z-50 rounded-full font-semibold focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:px-5 focus:py-3">Skip to main content</a>
        {children}
        <PublicOnly><Footer /><ContactBar /><ChatButton /></PublicOnly>
      </body>
    </html>
  );
}
