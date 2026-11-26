import { useSyncExternalStore } from "react";

// The shopping cart. It lives in the browser (localStorage), so it survives
// page reloads and needs no accounts or database. Prices stored here are only
// for display: the server recalculates everything at checkout.

export type CartLine = {
  /** Unique per product + chosen options. */
  id: string;
  slug: string;
  name: string;
  image: string;
  /** e.g. "Roof: Copper cap". */
  variant: string;
  options: Record<string, string>;
  /** Cents, as shown when the item was added. */
  unitPrice: number;
  qty: number;
  /** Units in stock when added, or null for made-to-order items. */
  maxQty: number | null;
};

type CartState = { lines: CartLine[]; open: boolean };

const STORAGE_KEY = "cart-v1";
const MAX_QTY = 99;
const EMPTY: CartState = { lines: [], open: false };

let state: CartState = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function isLine(value: unknown): value is CartLine {
  if (typeof value !== "object" || value === null) return false;
  const line = value as Partial<CartLine>;
  return (
    typeof line.id === "string" &&
    typeof line.slug === "string" &&
    typeof line.name === "string" &&
    typeof line.unitPrice === "number" &&
    typeof line.qty === "number" &&
    line.qty > 0
  );
}

function readStorage(): CartLine[] {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(saved) ? saved.filter(isLine) : [];
  } catch {
    return [];
  }
}

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  state = { lines: readStorage(), open: false };
}

function update(next: Partial<CartState>, persist = true) {
  state = { ...state, ...next };
  if (persist && next.lines) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.lines));
    } catch {
      // Private browsing or full storage: the cart still works for this visit.
    }
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  load();
  listeners.add(listener);
  // Keep the cart in sync when it changes in another tab.
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) update({ lines: readStorage() }, false);
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): CartState {
  load();
  return state;
}

function getServerSnapshot(): CartState {
  return EMPTY;
}

function clamp(qty: number, maxQty: number | null): number {
  return Math.max(1, Math.min(qty, maxQty ?? MAX_QTY, MAX_QTY));
}

export const cart = {
  add(line: Omit<CartLine, "qty">, qty = 1) {
    load();
    const existing = state.lines.find((candidate) => candidate.id === line.id);
    const lines = existing
      ? state.lines.map((candidate) =>
          candidate.id === line.id
            ? { ...candidate, ...line, qty: clamp(candidate.qty + qty, line.maxQty) }
            : candidate,
        )
      : [...state.lines, { ...line, qty: clamp(qty, line.maxQty) }];
    update({ lines, open: true });
  },
  setQty(id: string, qty: number) {
    update({
      lines: state.lines.map((line) => (line.id === id ? { ...line, qty: clamp(qty, line.maxQty) } : line)),
    });
  },
  remove(id: string) {
    update({ lines: state.lines.filter((line) => line.id !== id) });
  },
  clear() {
    load();
    update({ lines: [] });
  },
  open() {
    update({ open: true });
  },
  close() {
    update({ open: false });
  },
};

export function useCart() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const count = snapshot.lines.reduce((sum, line) => sum + line.qty, 0);
  const subtotal = snapshot.lines.reduce((sum, line) => sum + line.unitPrice * line.qty, 0);
  return { ...snapshot, count, subtotal };
}

/** Build the id for a product + options combination. */
export function cartLineId(slug: string, options: Record<string, string>): string {
  const parts = Object.keys(options)
    .sort()
    .map((name) => `${name}=${options[name]}`);
  return [slug, ...parts].join("|");
}

const subscribeToNothing = () => () => {};

/** False while the page is still server-rendered HTML, true once the browser has taken over. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );
}
