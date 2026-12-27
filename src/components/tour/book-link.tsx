"use client";
import Link from "next/link";
import { openUserLogin } from "@/components/shell/user-login";
import { Calendar } from "@/components/shell/icons";

/** Opens the login popup over the tour for someone who is not logged in. If the script has not loaded, the booking page sends them back here with the popup open. */
export const BookLink = ({ slug, className }: { slug: string; className: string }) => {
  const href = `/tours/${slug}/book`;
  return (
    <Link href={href} prefetch={false} className={className} onClick={(e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || /(^|; )tq_in=1/.test(document.cookie)) return;
      e.preventDefault();
      openUserLogin({ next: href });
    }}><Calendar />Book this tour</Link>
  );
};
