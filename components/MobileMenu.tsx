"use client";

import Link from "next/link";
import { useState } from "react";
import { Drawer } from "./Drawer";
import { CloseIcon, MenuIcon } from "./Icons";

type MenuLink = { label: string; href: string };

type Props = {
  shopLinks: MenuLink[];
  pageLinks: MenuLink[];
};

export function MobileMenu({ shopLinks, pageLinks }: Props) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open menu"
        className="-ml-2 inline-flex size-11 items-center justify-center lg:hidden"
      >
        <MenuIcon className="size-6" />
      </button>

      <Drawer open={open} onClose={close} side="left" label="Menu">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <p className="font-display text-2xl">Menu</p>
          <button
            type="button"
            onClick={close}
            aria-label="Close menu"
            className="-mr-2 inline-flex size-11 items-center justify-center"
          >
            <CloseIcon />
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto px-5 py-6">
          <p className="label text-muted">Shop</p>
          <ul className="mt-2">
            {shopLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} onClick={close} className="block py-2.5 font-display text-2xl">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <p className="label mt-8 text-muted">Info</p>
          <ul className="mt-2">
            {pageLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} onClick={close} className="block py-2.5 text-lg">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </Drawer>
    </>
  );
}
