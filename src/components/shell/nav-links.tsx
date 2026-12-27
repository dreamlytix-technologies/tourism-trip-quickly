"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV } from "@/lib/site";

export function NavLinks() {
  const path = usePathname();
  return (
    <ul className="flex items-center">
      {NAV.map(([href, text]) => (
        <li key={href}>
          {/* Loading Home early would also fetch its large opening picture on every page. */}
          <Link href={href} prefetch={href === "/" ? false : undefined} aria-current={path === href ? "page" : undefined}
            className="flex min-h-10 items-center rounded-full px-2 text-[0.9rem] font-medium text-frost/90 transition-colors hover:bg-frost/8 hover:text-ion aria-[current=page]:bg-frost aria-[current=page]:text-void xl:px-2.5 xl:text-[0.95rem] 2xl:px-3.5">{text}</Link>
        </li>
      ))}
    </ul>
  );
}
