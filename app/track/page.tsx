import type { Metadata } from "next";
import Breadcrumbs from "@/components/Breadcrumbs";
import TrackOrderForm from "@/components/TrackOrderForm";

export const metadata: Metadata = {
  title: "Track Your Order",
  description:
    "Track your Soot & Co. order with your Order ID and phone number — live status, courier, and tracking number.",
  robots: { index: false, follow: false },
};

type TrackSearchParams = Promise<{
  order?: string;
  orderId?: string;
  phone?: string;
}>;

export default async function TrackPage({
  searchParams,
}: {
  searchParams: TrackSearchParams;
}) {
  const { order, orderId, phone } = await searchParams;

  return (
    <main className="flex-1 w-full">
      <Breadcrumbs items={[{ label: "Track Order" }]} />
      <div className="mx-auto w-full max-w-2xl px-6 py-12 sm:py-16">
        <div className="text-center mb-10">
          <p className="text-xs font-medium tracking-[0.25em] uppercase text-brass mb-2">
            Order Status
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl text-charcoal">Track Your Order</h1>
          <p className="mt-3 text-sm text-charcoal/65">
            Enter the Order ID from your confirmation along with the phone number you
            used at checkout.
          </p>
        </div>
        <TrackOrderForm
          initialOrderNumber={orderId ?? order ?? ""}
          initialPhone={phone ?? ""}
        />
      </div>
    </main>
  );
}
