import { MessageCircle } from "lucide-react";
import { LINKS } from "@/lib/constants";

export default function WhatsAppButton() {
  return (
    <a
      href={LINKS.whatsapp}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="fixed bottom-5 right-5 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-whatsapp text-white shadow-lg shadow-black/20 transition-transform hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-charcoal focus-visible:ring-offset-2"
    >
      <MessageCircle className="h-6 w-6" fill="currentColor" strokeWidth={0} aria-hidden="true" />
    </a>
  );
}
