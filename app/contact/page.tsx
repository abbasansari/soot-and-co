import type { Metadata } from "next";
import { Clock, MapPin, MessageCircle, type LucideIcon } from "lucide-react";
import CollectionHeader from "@/components/CollectionHeader";
import ContactForm from "@/components/ContactForm";
import { BRAND, LINKS } from "@/lib/constants";

const DESCRIPTION =
  "Contact Soot & Co. for order inquiries, fabric and sizing help, bulk festive orders, or general questions. WhatsApp, Gujrat location, and business hours.";

export const metadata: Metadata = {
  title: "Contact Us",
  description: DESCRIPTION,
  openGraph: {
    title: `Contact Us | ${BRAND.name}`,
    description: DESCRIPTION,
    url: `https://${BRAND.domain}/contact`,
    type: "website",
  },
};

export default function ContactPage() {
  const whatsappHref = `https://wa.me/923334137679?text=${encodeURIComponent(
    "Assalam-o-Alaikum Soot & Co., I would like to make an inquiry."
  )}`;

  const channels: {
    icon: LucideIcon;
    title: string;
    value: string;
    description: string;
    href?: string;
    cta?: string;
  }[] = [
    {
      icon: MessageCircle,
      title: "WhatsApp",
      value: LINKS.whatsappNumber,
      description: "Fastest for orders, sizing, and fabric questions.",
      href: whatsappHref,
      cta: "Chat on WhatsApp",
    },
    {
      icon: MapPin,
      title: "Location",
      value: "Jalalpur Jattan, Gujrat, Punjab, Pakistan",
      description: "Sourced, inspected, and dispatched directly from Gujrat.",
    },
    {
      icon: Clock,
      title: "Hours",
      value: "Mon–Sat, 10:00 AM – 8:00 PM PKT",
      description: "Nationwide dispatch in 48–72 hours.",
    },
  ];

  return (
    <div className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <CollectionHeader
        eyebrow="Contact Us"
        title="Get in Touch"
        urdu="ہم سے رابطہ کریں"
        note="Questions about sizing, fabrics, orders, or bulk festive pieces — message us and we’ll reply during business hours."
      />

      <section aria-label="Direct contact channels" className="mt-10 sm:mt-12">
        <ul className="grid gap-5 md:grid-cols-3">
          {channels.map((channel) => {
            const Icon = channel.icon;
            return (
              <li
                key={channel.title}
                className="flex h-full flex-col rounded-xl border border-brass/25 bg-sand/60 p-6"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-bottle/10 text-bottle">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="mt-5 font-serif text-2xl text-charcoal">
                  {channel.title}
                </h2>
                <p className="mt-2 text-base font-medium leading-relaxed text-charcoal">
                  {channel.value}
                </p>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-charcoal/60">
                  {channel.description}
                </p>
                {channel.href && (
                  <a
                    href={channel.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-bottle px-4 py-2.5 text-sm font-medium text-kora transition-colors hover:bg-bottle/90"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    {channel.cta}
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mt-14 grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12">
        <div className="max-w-xl">
          <p className="text-xs font-medium tracking-[0.25em] uppercase text-brass">
            Inquiry form
          </p>
          <h2 className="mt-3 font-serif text-3xl text-charcoal sm:text-4xl">
            Send us a message.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-charcoal/65 sm:text-base">
            Tell us what you’re planning — a single order, a size question, or a
            festive bulk requirement. We’ll come back with honest advice and the
            right fabric suggestion.
          </p>
          <ul className="mt-6 space-y-3 text-sm text-charcoal/70">
            <li className="flex gap-3">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-bottle" aria-hidden="true" />
              <span>We reply Monday to Saturday, 10:00 AM – 8:00 PM PKT.</span>
            </li>
            <li className="flex gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-bottle" aria-hidden="true" />
              <span>Orders are dispatched from Gujrat within 48–72 hours.</span>
            </li>
          </ul>
        </div>

        <ContactForm />
      </section>
    </div>
  );
}
