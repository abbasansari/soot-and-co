import Link from "next/link";
import { BRAND, SOCIALS } from "@/lib/constants";

const PAGE_LINKS = [
  { label: "Shop", href: "/shop" },
  { label: "Unstitched", href: "/unstitched" },
  { label: "Stitched", href: "/stitched" },
  { label: "Fabric Guide", href: "/fabric-guide" },
  { label: "Track Order", href: "/track" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export default function Footer() {
  return (
    <footer className="w-full border-t border-brass/40 mt-auto">
      <div className="max-w-3xl mx-auto px-6 py-10 text-center space-y-5">
        <nav
          aria-label="Footer pages"
          className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm"
        >
          {PAGE_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="inline-flex min-h-11 items-center text-charcoal/70 hover:text-bottle transition-colors focus:outline-none focus-visible:underline"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <nav aria-label="Social links" className="flex items-center justify-center gap-8">
          {SOCIALS.map((social) => (
            <a
              key={social.label}
              href={social.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center text-sm text-charcoal/70 hover:text-bottle transition-colors focus:outline-none focus-visible:underline"
            >
              {social.label} <span className="text-charcoal/40">{social.handle}</span>
            </a>
          ))}
        </nav>
        <div className="flex items-center justify-center gap-3" aria-hidden="true">
          <span className="h-px w-10 bg-brass/50" />
          <span className="font-serif text-brass text-sm">✦</span>
          <span className="h-px w-10 bg-brass/50" />
        </div>
        <p className="text-xs leading-relaxed text-charcoal/60">
          © 2027 {BRAND.name} | {BRAND.location} •{" "}
          <a
            href={`https://${BRAND.domain}`}
            className="hover:text-bottle transition-colors"
            rel="noopener noreferrer"
          >
            {BRAND.domain}
          </a>
        </p>
      </div>
    </footer>
  );
}
