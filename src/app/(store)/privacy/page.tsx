import type { Metadata } from "next";
import { InfoPage, ToConfirm } from "@/components/ui/info-page";

export const metadata: Metadata = { title: "Privacy", description: "How the POSH JEWELS website handles your information." };

/** Describes only what this site actually does today. The full policy comes from the brand before launch. */
export default function PrivacyPage() {
  return (
    <InfoPage eyebrow="Legal" title="Privacy" intro="What this website does with your information today. A full privacy policy will be published before online ordering opens.">
      <section>
        <h2>Bag and wishlist</h2>
        <p>Your bag and wishlist are stored in your own browser (local storage) on this device. They are not sent to us, and clearing your browser data removes them.</p>
      </section>
      <section>
        <h2>Newsletter</h2>
        <p>If you subscribe, your email address is passed to the newsletter service connected to this site, only to send you POSH JEWELS emails. If no service is connected, the form says so and your address is not kept.</p>
      </section>
      <section>
        <h2>Accounts and payments</h2>
        <p>Customer accounts and online payments are not open yet, so this site does not collect passwords, addresses or payment details.</p>
      </section>
      <section>
        <h2>Full policy</h2>
        <ToConfirm>To be confirmed by POSH JEWELS: the data controller&rsquo;s details, how long data is kept, your rights under UK GDPR, and how to contact us about your data.</ToConfirm>
      </section>
    </InfoPage>
  );
}
