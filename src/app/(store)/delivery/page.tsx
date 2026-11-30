import type { Metadata } from "next";
import { InfoPage, ToConfirm } from "@/components/ui/info-page";

export const metadata: Metadata = { title: "Delivery", description: "Delivery information for POSH JEWELS." };

export default function DeliveryPage() {
  return (
    <InfoPage eyebrow="Customer care" title="Delivery" intro="Delivery options, costs and timings will be published here when online ordering opens.">
      <section>
        <h2>Where we deliver</h2>
        <p>POSH JEWELS is based in the United Kingdom and prices are shown in pounds sterling. International delivery is planned; destinations will be listed here once confirmed.</p>
      </section>
      <section>
        <h2>Costs and timings</h2>
        <ToConfirm>To be confirmed by POSH JEWELS before checkout opens. No delivery prices or timings are promised yet.</ToConfirm>
      </section>
      <section>
        <h2>Ordering today</h2>
        <p>Online checkout is not open yet, so no orders are being taken through this website. Your bag is saved on this device until it opens.</p>
      </section>
    </InfoPage>
  );
}
