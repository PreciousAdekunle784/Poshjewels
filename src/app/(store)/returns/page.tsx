import type { Metadata } from "next";
import { InfoPage, ToConfirm } from "@/components/ui/info-page";

export const metadata: Metadata = { title: "Returns & refunds", description: "Returns information for POSH JEWELS." };

export default function ReturnsPage() {
  return (
    <InfoPage eyebrow="Customer care" title="Returns &amp; refunds" intro="The full returns policy will be published here before online ordering opens.">
      <section>
        <h2>Returns policy</h2>
        <ToConfirm>To be confirmed by POSH JEWELS, including the return window, any items that cannot be returned for hygiene reasons (such as worn hair or pierced earrings), and how refunds are made.</ToConfirm>
      </section>
      <section>
        <h2>Your statutory rights</h2>
        <p>Whatever the final policy, it will not affect your statutory rights as a UK consumer.</p>
      </section>
    </InfoPage>
  );
}
