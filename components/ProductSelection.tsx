"use client";

import { createContext, useContext, useMemo, useState } from "react";
import type { ProductOption } from "@/lib/types";

// Keeps track of which options a shopper has picked on a product page, so the
// photo gallery and the "Add to cart" box stay in step. Picking a print
// edition, for example, swaps the photos to that edition's.

type Selection = {
  /** Option name -> chosen value, e.g. { Edition: "Pangea Map", Size: "8 x 10 in" }. */
  selected: Record<string, string>;
  choose: (option: string, value: string) => void;
  /** The photos to show for the current choice. */
  images: string[];
};

const SelectionContext = createContext<Selection | null>(null);

type Props = {
  options: ProductOption[];
  /** The product's own photos, used when the chosen values have none. */
  images: string[];
  children: React.ReactNode;
};

export function ProductSelectionProvider({ options, images, children }: Props) {
  const [selected, setSelected] = useState<Record<string, string>>(() =>
    Object.fromEntries(options.map((option) => [option.name, option.values[0].label])),
  );

  const selection = useMemo<Selection>(() => {
    let active = images;
    for (const option of options) {
      const value = option.values.find((candidate) => candidate.label === selected[option.name]);
      if (value && value.images.length > 0) {
        active = value.images;
        break;
      }
    }
    return {
      selected,
      choose: (option, value) => setSelected((previous) => ({ ...previous, [option]: value })),
      images: active,
    };
  }, [options, images, selected]);

  return <SelectionContext value={selection}>{children}</SelectionContext>;
}

export function useProductSelection(): Selection {
  const selection = useContext(SelectionContext);
  if (!selection) throw new Error("useProductSelection must be used inside ProductSelectionProvider.");
  return selection;
}
