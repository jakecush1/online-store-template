"use client";

import { useEffect, useRef } from "react";

// A slide-in side panel built on the browser's native <dialog>, which gives
// us focus trapping, Escape-to-close and screen reader support for free.

type Props = {
  open: boolean;
  onClose: () => void;
  side: "left" | "right";
  label: string;
  children: React.ReactNode;
};

export function Drawer({ open, onClose, side, label, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onClose={onClose}
      onClick={(event) => {
        // A click that lands on the dialog itself is a click on the backdrop.
        if (event.target === event.currentTarget) onClose();
      }}
      className={`drawer drawer-${side} m-0 h-dvh max-h-none w-full max-w-md bg-paper p-0 text-ink ${
        side === "right" ? "ml-auto" : "mr-auto"
      }`}
    >
      <div className="flex h-full flex-col">{children}</div>
    </dialog>
  );
}
