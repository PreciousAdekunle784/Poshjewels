import type { Metadata } from "next";
import { InfoPage, ToConfirm } from "@/components/ui/info-page";

export const metadata: Metadata = { title: "Terms", description: "Terms of use for the POSH JEWELS website." };

export default function TermsPage() {
  return (
    <InfoPage eyebrow="Legal" title="Terms" intro="Terms of sale will be published here before online ordering opens.">
      <section>
        <h2>This preview</h2>
        <p>The products, prices and photography currently shown are temporary samples used while the store is built. They are not offers for sale, and no orders can be placed yet.</p>
      </section>
      <section>
        <h2>Terms of sale</h2>
        <ToConfirm>To be confirmed by POSH JEWELS before checkout opens, including pricing, payment, delivery, returns and cancellation terms.</ToConfirm>
      </section>
    </InfoPage>
  );
}
