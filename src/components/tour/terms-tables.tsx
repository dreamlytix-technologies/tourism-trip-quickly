import { TERMS, type TermsKey } from "@/lib/terms";

function Table({ caption, head, rows }: { caption: string; head: [string, string]; rows: [string, string][] }) {
  return (
    <div className="bento rounded-2xl p-5 sm:p-6">
      <table className="w-full text-left">
        <caption className="display mb-3 text-left text-2xl">{caption}</caption>
        <thead className="text-sm text-haze">
          <tr>{head.map((h) => <th key={h} scope="col" className="pb-2.5 pr-4 font-semibold">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map(([a, b]) => (
            <tr key={a} className="border-t border-line">
              <th scope="row" className="py-3 pr-4 font-normal text-frost/90">{a}</th>
              <td className="py-3 text-right font-semibold whitespace-nowrap tabular-nums">{b}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export function TermsTables({ terms }: { terms: TermsKey }) {
  const t = TERMS[terms];
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <div><Table caption="When you pay" head={["When", "Share of the price"]} rows={t.payment.map((p) => [p.when, p.pay])} />{t.paymentNote && <p className="mt-3 text-sm text-haze">{t.paymentNote}</p>}</div>
      <div><Table caption="If you cancel" head={["When", "Cancellation fee"]} rows={t.cancel.map((c) => [c.when, c.fee])} />{t.cancelNote && <p className="mt-3 text-sm text-haze">{t.cancelNote}</p>}</div>
      {t.children && <div className="md:col-span-2"><Table caption="Children" head={["Age", "Price"]} rows={t.children.map((c) => [c.age, c.pay])} /></div>}
    </div>
  );
}
