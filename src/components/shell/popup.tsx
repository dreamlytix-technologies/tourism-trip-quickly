"use client";
import { useEffect, useRef, useState } from "react";
import { Close } from "./icons";
import { Logo } from "./logo";

/** The box both sign-in popups share. `children` is only there while it is open, so a number or code does not stay in the page. */
export function Popup<T>({ event, labelId, wide, keep, onShow, children }: { event: string; labelId: string; wide?: boolean; /** Stay open when someone clicks beside it. */ keep?: boolean; /** Runs each time it opens. */ onShow?: (detail: T, isOpen: () => boolean) => void; children: (detail: T) => React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null), shown = useRef(onShow), [detail, setDetail] = useState<{ value: T } | null>(null);
  useEffect(() => { shown.current = onShow; });
  useEffect(() => {
    const show = (e: Event) => {
      const value = (e as CustomEvent<T>).detail;
      if (!dialog.current?.open) dialog.current?.showModal();
      setDetail({ value });
      shown.current?.(value, () => !!dialog.current?.open);
    };
    addEventListener(event, show);
    return () => removeEventListener(event, show);
  }, [event]);
  return (
    <dialog ref={dialog} aria-labelledby={labelId} onClose={() => setDetail(null)} onClick={(e) => { if (!keep && e.target === e.currentTarget) dialog.current?.close(); }}
      className={`m-auto max-h-[calc(100dvh-2rem)] ${wide ? "w-[min(46rem,calc(100vw-2rem))]" : "w-[min(27rem,calc(100vw-2rem))]"} overflow-y-auto rounded-3xl border border-line bg-abyss text-frost shadow-[0_30px_80px_-20px_rgb(20_10_60/0.6)] backdrop:bg-[rgb(12_16_51/0.62)] backdrop:backdrop-blur-sm`}>
      <div className="p-6 sm:p-8">
        <div className="flex items-center justify-between gap-3">
          <Logo />
          <button type="button" onClick={() => dialog.current?.close()} aria-label="Close" className="grid size-10 shrink-0 place-items-center rounded-full border border-line transition-colors hover:border-edge hover:text-ion"><Close /></button>
        </div>
        {detail && children(detail.value)}
      </div>
    </dialog>
  );
}
/** A heading and what is under it. Puts the cursor in the first box when it appears. */
export function PopupBody({ id, title, lead, children }: { id: string; title: string; lead?: string; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => box.current?.querySelector<HTMLInputElement>('input:not([type="hidden"])')?.focus(), []);
  return <div ref={box}><h2 id={id} className="display mt-7 text-3xl">{title}</h2>{lead && <p className="mt-1.5 text-haze">{lead}</p>}<div className="mt-5">{children}</div></div>;
}
