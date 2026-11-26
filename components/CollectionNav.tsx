import Link from "next/link";
import { collections } from "@/lib/catalog";

/** The row of links for moving between collections. `current` is the open collection's slug. */
export function CollectionNav({ current }: { current?: string }) {
  const links = [
    { label: "All", href: "/shop", active: current === undefined },
    ...collections.map((collection) => ({
      label: collection.name,
      href: `/collections/${collection.slug}`,
      active: collection.slug === current,
    })),
  ];

  return (
    <nav aria-label="Collections" className="mb-10 mt-8 border-y border-line">
      <ul className="-mx-1 flex gap-x-1 overflow-x-auto py-2">
        {links.map((link) => (
          <li key={link.href} className="shrink-0">
            <Link
              href={link.href}
              aria-current={link.active ? "page" : undefined}
              className={`label inline-flex min-h-11 items-center px-4 ${
                link.active ? "bg-ink text-paper" : "hover:bg-sand"
              }`}
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
