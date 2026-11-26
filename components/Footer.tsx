import Link from "next/link";
import { collections } from "@/lib/catalog";
import { site } from "@/lib/site";

const INFO_LINKS = [
  { label: "About us", href: "/about" },
  { label: "Custom orders", href: "/custom-orders" },
  { label: "Shipping and returns", href: "/shipping" },
  { label: "Contact", href: "/contact" },
  { label: "Privacy and terms", href: "/policies" },
];

export function Footer() {
  const social = Object.entries(site.social).filter(([, url]) => url);

  return (
    <footer className="mt-24 border-t border-line bg-sand">
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <p className="font-display text-2xl">{site.name}</p>
          <p className="mt-3 max-w-xs text-muted">{site.tagline}</p>
          <p className="mt-5">
            {site.location}
            <br />
            <a href={`mailto:${site.email}`} className="link">
              {site.email}
            </a>
          </p>
          {social.length > 0 && (
            <ul className="mt-4 flex gap-5">
              {social.map(([name, url]) => (
                <li key={name}>
                  <a href={url} className="link capitalize" rel="noopener noreferrer" target="_blank">
                    {name}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <nav aria-label="Shop">
          <p className="label text-muted">Shop</p>
          <ul className="mt-4 space-y-2.5">
            <li>
              <Link href="/shop" className="hover:text-spruce">
                Shop all
              </Link>
            </li>
            {collections.map((collection) => (
              <li key={collection.slug}>
                <Link href={`/collections/${collection.slug}`} className="hover:text-spruce">
                  {collection.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Information">
          <p className="label text-muted">Info</p>
          <ul className="mt-4 space-y-2.5">
            {INFO_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="hover:text-spruce">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <p className="label text-muted">We accept</p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {site.payments.accepted.map((method) => (
              <li key={method} className="border border-line bg-paper px-2.5 py-1 text-sm">
                {method}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-muted">All prices are in {site.currency === "CAD" ? "Canadian dollars" : site.currency}.</p>
        </div>
      </div>
      <div className="border-t border-line">
        <p className="container-page py-5 text-sm text-muted">
          &copy; {site.name}. Handmade in Canada, made to order.
        </p>
      </div>
    </footer>
  );
}
