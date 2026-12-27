import Link from "next/link";
import { Suspense } from "react";
import { getTours } from "@/lib/queries";
import { LoginMenu } from "./login-menu";
import { Logo } from "./logo";
import { MobileMenu } from "./mobile-menu";
import { NavLinks } from "./nav-links";
import { StaffLogin } from "./staff-login";
import { ThemeToggle } from "./theme-toggle";
import { UserLogin } from "./user-login";

export async function Header() {
  const tours = await getTours();
  const count = (side: string) => tours.filter((t) => t.region === side).length;
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-void/82 backdrop-blur-xl saturate-150 transition-colors">
      <div className="wrap flex h-16 items-center justify-between gap-3 max-[22rem]:gap-1.5 xl:gap-6">
        <Link href="/" prefetch={false} aria-label="Trip Quickly home" className="shrink-0 transition-opacity hover:opacity-90"><Logo /></Link>
        <nav aria-label="Main" className="hidden items-center lg:flex">
          <div className="flex items-center rounded-full border border-line bg-abyss/55 px-1.5 py-0.5 backdrop-blur-md">
            <NavLinks />
          </div>
        </nav>
        <div className="flex items-center gap-2.5 max-[22rem]:gap-1 max-[22rem]:[&_button[aria-expanded]]:px-2.5">
          <ThemeToggle />
          <LoginMenu />
          <MobileMenu counts={{ "/domestic": count("national"), "/international": count("international") }} />
        </div>
      </div>
      <StaffLogin />
      <Suspense><UserLogin /></Suspense>
    </header>
  );
}
