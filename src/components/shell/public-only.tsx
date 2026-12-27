"use client";
import { usePathname } from "next/navigation";
import { useLayoutEffect } from "react";
/** The site's footer and contact bar are not wanted in the admin panel. */
export const PublicOnly = ({ children }: { children: React.ReactNode }) => {
  const admin = usePathname().startsWith("/admin");
  // The panel is always light. Signing in and out moves between the two without a reload, so the mode is set again here: see THEME in the root layout.
  useLayoutEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem("theme"); } catch { /* Private browsing. */ }
    document.documentElement.dataset.theme = admin ? "light" : saved === "light" || saved === "dark" ? saved : matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  }, [admin]);
  return admin ? null : children;
};
