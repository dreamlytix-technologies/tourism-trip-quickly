import { Building, Calendar, Compass, GlobeIcon, Mail, Pin, Sparkle, Trophy } from "@/components/shell/icons";
import type { Tint } from "@/lib/tints";

const base = { width: "1.2em", height: "1.2em", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.85, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Picture = () => <svg {...base}><rect x="3.5" y="5" width="17" height="14" rx="2.5" /><circle cx="8.5" cy="10" r="1.5" /><path d="M4 17l5-4 3.5 2.5L16 12l4.5 4" /></svg>;
const People = () => <svg {...base}><circle cx="9" cy="8.5" r="3.2" /><path d="M3 19.5c.3-3.4 2.6-5.3 6-5.3s5.7 1.9 6 5.3M15.5 5.7a3.2 3.2 0 0 1 0 5.6M17.5 14.6c2 .7 3.2 2.3 3.5 4.9" /></svg>;
const Log = () => <svg {...base}><path d="M4 12a8 8 0 1 0 2.6-5.9L4 8.5M4 4v4.5h4.5M12 8v4.3l2.8 1.7" /></svg>;

/** Each part of the panel keeps one colour and one view of the 3D world, in the menu and at the top of its pages. */
export const SECTIONS: Record<string, { icon: React.ComponentType; tint: Tint; view: number }> = {
  "/admin": { icon: Mail, tint: "coral", view: 1 },
  "/admin/bookings": { icon: Calendar, tint: "leaf", view: 4 },
  "/admin/tours": { icon: Compass, tint: "sky", view: 2 },
  "/admin/winners": { icon: Trophy, tint: "pink", view: 5 },
  "/admin/offers": { icon: Sparkle, tint: "marigold", view: 3 },
  "/admin/hotels": { icon: Building, tint: "teal", view: 4 },
  "/admin/gallery": { icon: Picture, tint: "pink", view: 5 },
  "/admin/branches": { icon: Pin, tint: "violet", view: 3 },
  "/admin/categories": { icon: GlobeIcon, tint: "marigold", view: 5 },
  "/admin/staff": { icon: People, tint: "violet", view: 1 },
  "/admin/log": { icon: Log, tint: "sky", view: 4 },
};
const isIn = (path: string, href: string) => path === href || (href !== "/admin" && path.startsWith(`${href}/`));
export const sectionHref = (path: string) => Object.keys(SECTIONS).find((href) => isIn(path, href)) ?? "/admin";
