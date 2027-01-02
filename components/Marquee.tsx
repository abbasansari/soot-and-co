const MARQUEE_ITEMS = [
  "BREATHABLE EGYPTIAN COTTON",
  "FREE DELIVERY ABOVE PKR 5,000",
  "HANDCRAFTED IN PUNJAB",
];

function PhraseRow({ hidden }: { hidden?: boolean }) {
  return (
    <div className="flex items-center" aria-hidden={hidden}>
      {MARQUEE_ITEMS.map((item) => (
        <span
          key={item}
          className="flex items-center text-[11px] sm:text-xs font-semibold tracking-[0.3em] text-kora"
        >
          {item}
          <span className="mx-6 sm:mx-8 text-brass" aria-hidden="true">
            ✦
          </span>
        </span>
      ))}
    </div>
  );
}

/**
 * Kinetic editorial divider. Pure CSS animation (translate3d loop defined in
 * globals.css) — no JS timers, pauses on hover/focus, and collapses to a
 * static band under prefers-reduced-motion.
 */
export default function Marquee() {
  return (
    <div
      className="marquee relative w-full overflow-hidden border-y border-brass/40 bg-bottle py-3.5"
      aria-label="Soot & Co. promises"
    >
      <div className="marquee-track flex w-max items-center whitespace-nowrap">
        <PhraseRow />
        <PhraseRow hidden />
      </div>
    </div>
  );
}
