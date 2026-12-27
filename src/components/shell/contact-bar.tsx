import { SITE, tel, whatsapp } from "@/lib/site";
import { Chat, Phone } from "./icons";

/** Always in reach on phones. The gap in the middle is for the chat button. */
export const ContactBar = () => (
  <div className="glass fixed inset-x-3 bottom-3 z-30 grid grid-cols-[1fr_4.25rem_1fr] gap-1 rounded-full p-1.5 md:hidden">
    <a href={tel(SITE.phone)} className="btn min-h-11 px-1 max-[22.5rem]:gap-1 max-[22.5rem]:text-sm"><Phone />Call us</a>
    <a href={whatsapp("Hello Trip Quickly, I want to plan a trip.")} className="btn btn-main col-start-3 min-h-11 px-1 max-[22.5rem]:gap-1 max-[22.5rem]:text-sm"><Chat />WhatsApp</a>
  </div>
);
