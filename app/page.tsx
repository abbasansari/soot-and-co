import Header from "@/components/Header";
import WaitlistForm from "@/components/WaitlistForm";
import BrandPromises from "@/components/BrandPromises";
import WhatsAppButton from "@/components/WhatsAppButton";
import Footer from "@/components/Footer";
import { BRAND, COPY } from "@/lib/constants";

export default function Home() {
  return (
    <>
      {/* Top strip */}
      <div className="bg-bottle text-kora">
        <p className="mx-auto max-w-5xl px-6 py-2 text-center text-[11px] sm:text-xs font-medium tracking-[0.2em] uppercase">
          {BRAND.dropLabel} • {COPY.topStrip}
        </p>
      </div>

      <main className="flex-1 flex flex-col items-center w-full">
        <Header />

        {/* Hero */}
        <section className="w-full max-w-3xl mx-auto px-6 pt-10 sm:pt-14 pb-12 text-center">
          <div className="flex flex-col items-center gap-6 md:gap-8">
            <h2
              dir="rtl"
              lang="ur"
              className="font-urdu text-4xl sm:text-5xl md:text-6xl leading-[2.6] sm:leading-[2.4] text-charcoal fade-in-up fade-in-up-delay-2"
            >
              {COPY.heroUrduHeadline}
            </h2>
            <p
              dir="rtl"
              lang="ur"
              className="font-urdu text-xl sm:text-2xl leading-[2.6] sm:leading-[2.4] text-bottle fade-in-up fade-in-up-delay-3"
            >
              {COPY.heroUrduSubline}
            </p>
          </div>
          <p className="mt-6 md:mt-8 font-serif text-base sm:text-lg italic text-charcoal/70 max-w-xl mx-auto leading-relaxed fade-in-up fade-in-up-delay-4">
            {COPY.heroEnglishSubtitle}
          </p>
        </section>

        <WaitlistForm />
        <BrandPromises />
      </main>

      <Footer />
      <WhatsAppButton />
    </>
  );
}
