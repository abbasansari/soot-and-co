import type { Metadata } from "next";
import CheckoutForm from "@/components/CheckoutForm";

export const metadata: Metadata = {
  title: "Checkout",
  description:
    "Complete your Soot & Co. order — Cash on Delivery or Bank Transfer with 5% prepaid discount. Nationwide delivery across Pakistan.",
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return (
    <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-12 sm:py-16">
      <div className="text-center mb-10">
        <p className="text-xs font-medium tracking-[0.25em] uppercase text-brass mb-2">
          Almost Yours
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl text-charcoal">Checkout</h1>
      </div>
      <CheckoutForm />
    </main>
  );
}
