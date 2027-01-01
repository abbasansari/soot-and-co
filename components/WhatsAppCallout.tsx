import { MessageCircle } from "lucide-react";
import { LINKS } from "@/lib/constants";

export default function WhatsAppCallout() {
  return (
    <section className="w-full max-w-6xl mx-auto px-6 py-14">
      <a
        href={LINKS.whatsapp}
        target="_blank"
        rel="noopener noreferrer"
        className="group flex flex-col sm:flex-row items-center justify-between gap-4 rounded-lg bg-bottle px-6 sm:px-10 py-7 text-kora transition-colors hover:bg-bottle/90"
      >
        <div className="flex items-center gap-4 text-center sm:text-left">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-kora/10">
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="font-serif text-xl sm:text-2xl">Talk to a Soot &amp; Co. stylist</p>
            <p className="text-sm text-kora/70 mt-1">
              Need help with sizing, fabric choice, or a shade match? Message us on WhatsApp.
            </p>
          </div>
        </div>
        <span className="shrink-0 rounded-md border border-kora/40 px-6 py-2.5 text-sm font-medium tracking-wide group-hover:bg-kora/10 transition-colors">
          {LINKS.whatsappNumber}
        </span>
      </a>
    </section>
  );
}
