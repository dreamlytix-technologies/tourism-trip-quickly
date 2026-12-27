import { createElement } from "react";
import Link from "next/link";
import site from "../../content/site.json";
import { PageHead } from "./shell/page-head";

/** Wording carried over from the old site. The owner should have it reviewed before launch. */
export function LegalPage({ title, doc }: { title: string; doc: keyof typeof site.legal }) {
  const groups: { list: boolean; items: { tag: string; text: string }[] }[] = [];
  for (const b of site.legal[doc]) {
    const list = b.tag === "li", last = groups.at(-1);
    if (list && last?.list) last.items.push(b); else groups.push({ list, items: [b] });
  }
  const tag = (t: string) => (t === "p" ? "p" : t === "h4" ? "h3" : "h2");
  return (
    <><PageHead small photo={doc === "privacy-policy" ? "ooty-0.jpg" : "tawang-0.jpg"} title={title}><p>{doc === "privacy-policy" ? "How we handle the details you share with us." : "What applies when you book and travel with us."}</p></PageHead><main id="main" className="wrap prose-legal py-10"><div className="max-w-[70ch]">
      {groups.map((g, i) => g.list ? <ul key={i}>{g.items.map((x, j) => <li key={j}>{x.text}</li>)}</ul> : createElement(tag(g.items[0]!.tag), { key: i }, g.items[0]!.text))}
      {/* The photo licences ask for credit, so the list has to stay reachable from every page. */}
      {doc === "terms-and-conditions" && <p>Many destination photos on this site are by other photographers. See the <Link href="/credits" className="link">photo credits</Link>.</p>}
    </div></main></>
  );
}
