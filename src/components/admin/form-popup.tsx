"use client";
import { Popup } from "../shell/popup";

const event = (id: string) => `form-popup-${id}`;
/** Opens the FormPopup with the same id. */
export const PopupButton = ({ id, className, children }: { id: string; className: string; children: React.ReactNode }) => (
  <button type="button" aria-haspopup="dialog" onClick={() => dispatchEvent(new CustomEvent(event(id)))} className={className}>{children}</button>
);
/** A form in a popup. A click beside it does not close it, so nothing typed is lost by accident. Keep it out of the coloured band, whose colours it would take over. */
export const FormPopup = ({ id, title, note, wide, children }: { id: string; title: string; note?: React.ReactNode; wide?: boolean; children: React.ReactNode }) => (
  <Popup event={event(id)} labelId={`${event(id)}-title`} wide={wide} keep>
    {() => <><h2 id={`${event(id)}-title`} className="display mt-6 text-3xl break-words">{title}</h2>{note && <p className="mt-1.5 text-haze [overflow-wrap:anywhere]">{note}</p>}<div className="mt-5">{children}</div></>}
  </Popup>
);
/** A small button in a table row with its popup, so the row keeps its height. `about` is said after the button's text to people who cannot see the row. */
export const RowPopup = ({ id, text, about, ...popup }: { id: string; text: string; about: string } & Omit<React.ComponentProps<typeof FormPopup>, "id">) => (
  <>
    <PopupButton id={id} className="min-h-10 rounded-xl border border-line px-4 text-sm font-semibold transition-colors hover:border-edge hover:bg-ion/12 max-md:flex-1">{text}<span className="sr-only"> {about}</span></PopupButton>
    <FormPopup id={id} {...popup} />
  </>
);
