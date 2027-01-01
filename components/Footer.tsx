import { BRAND, SOCIALS } from "@/lib/constants";

export default function Footer() {
  return (
    <footer className="w-full border-t border-brass/40 mt-auto">
      <div className="max-w-3xl mx-auto px-6 py-10 text-center space-y-5">
        <nav aria-label="Social links" className="flex items-center justify-center gap-8">
          {SOCIALS.map((social) => (
            <a
              key={social.label}
              href={social.href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-charcoal/70 hover:text-bottle transition-colors focus:outline-none focus-visible:underline"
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
