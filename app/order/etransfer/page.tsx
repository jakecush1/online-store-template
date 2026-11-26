import type { Metadata } from "next";
import { EtransferConfirmation } from "@/components/EtransferConfirmation";

export const metadata: Metadata = { title: "Order received", robots: { index: false } };

export default function EtransferOrderPage() {
  return (
    <div className="container-page pt-12 md:pt-16">
      <EtransferConfirmation />
    </div>
  );
}
