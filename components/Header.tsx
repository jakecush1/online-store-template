import Link from "next/link";
import { collections } from "@/lib/catalog";
import { site } from "@/lib/site";
import { CartButton } from "./CartButton";
import { ChevronDownIcon } from "./Icons";
import { MobileMenu } from "./MobileMenu";

const PAGE_LINKS = [
  { label: "About", href: "/about" },
  { label: "Custom orders", href: "/custom-orders" },
  { label: "Shipping", href: "/shipping" },
  { label: "Contact", href: "/contact" },
];

export function Header() {
  const shopLinks = [
    { label: "Shop all", href: "/shop" },
    ...collections.map((collection) => ({ label: collection.name, href: `/collections/${collection.slug}` })),
  ];
  const navLink = "label inline-flex h-full items-center hover:text-spruce";

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur">
      <div className="container-page grid h-16 grid-cols-[1fr_auto_1fr] items-center lg:h-20">
        <div className="flex h-full items-center">
          <MobileMenu shopLinks={shopLinks} pageLinks={PAGE_LINKS} />
          <nav aria-label="Main" className="hidden h-full items-center gap-8 lg:flex">
            <div className="group relative h-full">
              <Link href="/shop" className={`${navLink} gap-1`}>
                Shop <ChevronDownIcon className="size-3.5" />
              </Link>
              <ul className="invisible absolute -left-5 top-full w-64 border border-line bg-paper py-3 opacity-0 shadow-lg transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                {shopLinks.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="block px-5 py-2 hover:bg-sand">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            {PAGE_LINKS.slice(0, 2).map((link) => (
              <Link key={link.href} href={link.href} className={navLink}>
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <Link href="/" className="font-display text-2xl font-medium tracking-tight lg:text-3xl">
          {site.name}
        </Link>

        <div className="flex h-full items-center justify-end gap-8">
          <nav aria-label="Help" className="hidden h-full items-center gap-8 lg:flex">
            {PAGE_LINKS.slice(2).map((link) => (
              <Link key={link.href} href={link.href} className={navLink}>
                {link.label}
              </Link>
            ))}
          </nav>
          <CartButton />
        </div>
      </div>
    </header>
  );
}
