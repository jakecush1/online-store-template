import type { Metadata } from "next";
import { CheckoutForm } from "@/components/CheckoutForm";
import { countryList, PROVINCES, US_STATES } from "@/lib/countries";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false },
};

export default function CheckoutPage() {
  return (
    <div className="container-page pt-10 md:pt-14">
      <h1 className="text-4xl md:text-5xl">Checkout</h1>
      <div className="mt-10">
        <CheckoutForm
          countries={countryList(site.shipping.excludedCountries)}
          provinces={PROVINCES}
          states={US_STATES}
        />
      </div>
    </div>
  );
}
