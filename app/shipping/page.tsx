import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { formatMoney, toCents } from "@/lib/money";
import { SHIPPING_CLASSES, site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Shipping and returns",
  description: "Shipping rates for Canada, the United States and international orders, plus lead times and returns.",
};

// The rate table below is read straight from content/site.json, so it always
// matches what customers are charged at checkout.
export default function ShippingPage() {
  const { shipping } = site;
  const freeZones = shipping.zones.filter((zone) => zone.freeOver !== null);

  return (
    <div className="container-page pt-12 md:pt-16">
      <PageHeader
        eyebrow="Good to know"
        title="Shipping and returns"
        intro="Everything is made to order and shipped from Canada to wherever you are."
      />

      <div className="mx-auto mt-14 max-w-3xl space-y-14">
        <section>
          <h2 className="text-3xl">Lead times</h2>
          <p className="mt-3 text-ink/80">
            We start your piece when you order it. Each product page shows how long it usually takes to make.
            Orders with several items ship together when the last one is finished. We email tracking as soon as
            your order leaves the workshop.
          </p>
        </section>

        <section>
          <h2 className="text-3xl">Shipping rates</h2>
          <p className="mt-3 text-ink/80">
            Shipping is charged once per order. The largest item pays the first rate and each extra item adds a
            smaller amount. Your exact total is shown at checkout before you pay.
          </p>
          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[32rem] border-collapse text-left">
              <thead>
                <tr className="border-b border-ink">
                  <th scope="col" className="label py-3 pr-4">
                    Destination
                  </th>
                  {SHIPPING_CLASSES.map((shippingClass) => (
                    <th key={shippingClass} scope="col" className="label py-3 pr-4">
                      {shipping.classes[shippingClass]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shipping.zones.map((zone) => (
                  <tr key={zone.id} className="border-b border-line align-top">
                    <th scope="row" className="py-4 pr-4 font-medium">
                      {zone.name}
                    </th>
                    {SHIPPING_CLASSES.map((shippingClass) => (
                      <td key={shippingClass} className="py-4 pr-4 tabular-nums">
                        {formatMoney(toCents(zone.rates[shippingClass].first))}
                        <span className="block text-sm text-muted">
                          +{formatMoney(toCents(zone.rates[shippingClass].additional))} each extra
                        </span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="mt-5 list-disc space-y-2 pl-5 text-ink/80">
            {freeZones.map((zone) => (
              <li key={zone.id}>
                Orders over {formatMoney(toCents(zone.freeOver ?? 0))} ship free within {zone.name}, except{" "}
                {shipping.classes.oversized.toLowerCase()}.
              </li>
            ))}
            {shipping.pickup.enabled && (
              <li>
                {shipping.pickup.label} in {site.location}: {shipping.pickup.note}
              </li>
            )}
            <li>{shipping.classes.digital}s are sent by email and have no shipping charge.</li>
            <li>All prices are in {site.currency}.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-3xl">International orders</h2>
          <p className="mt-3 text-ink/80">
            Orders shipped outside Canada may be charged duties, taxes or brokerage fees by your country when they
            arrive. Those charges are set by your customs office and are not included in our prices or shipping.
          </p>
        </section>

        <section>
          <h2 className="text-3xl">Returns and repairs</h2>
          <p className="mt-3 text-ink/80">
            If something arrives damaged or is not what you ordered, email us within 14 days with a photo and we
            will repair it, replace it or refund you. Stock items can be returned unused within 14 days; return
            postage is paid by the buyer. Custom pieces and items made to your own measurements cannot be
            returned, but we will always fix a fault in our work.
          </p>
          <p className="mt-3 text-ink/80">
            Write to{" "}
            <a href={`mailto:${site.email}`} className="link">
              {site.email}
            </a>{" "}
            and include your order number.
          </p>
        </section>
      </div>
    </div>
  );
}
