import type { Metadata, Viewport } from "next";
/** Always light: see THEME in the root layout. */
export const viewport: Viewport = { themeColor: "#ffffff", colorScheme: "light" };
export const metadata: Metadata = { title: { default: "Admin", template: "%s | Admin" }, description: null, openGraph: null, twitter: null, robots: { index: false, follow: false } };
export default function AdminRoot({ children }: { children: React.ReactNode }) { return children; }
