"use client";
import { SITE, showPhone, tel } from "@/lib/site";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return <main id="main" className="wrap py-24"><h1 className="display text-4xl">This page did not load</h1><p className="mt-4">Try again. If it keeps failing, call <a className="link" href={tel(SITE.phone)}>{showPhone(SITE.phone)}</a>.</p><button onClick={reset} className="btn btn-main mt-6">Try again</button></main>;
}
