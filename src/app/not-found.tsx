import Link from "next/link";
import { PageHead } from "@/components/shell/page-head";
export const metadata = { title: "Page not found" };
export default function NotFound() {
  return <><PageHead small photo="vietnam-3.jpg" title="This page is not on the route"><p>The address may have changed. Pick a tour or go back to the start.</p></PageHead><main id="main" className="wrap flex flex-wrap gap-3 py-12"><Link href="/domestic" className="btn btn-main">Domestic tours</Link><Link href="/international" className="btn btn-main">International tours</Link><Link href="/" prefetch={false} className="btn btn-line">Go to home page</Link></main></>;
}
