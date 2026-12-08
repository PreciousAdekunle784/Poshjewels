import type { Metadata } from "next";
import { getSite } from "@/lib/server/content";
import { InfoPage, ToConfirm } from "@/components/ui/info-page";

export const metadata: Metadata = { title: "Contact", description: "Contact POSH JEWELS." };

export default async function ContactPage() {
  const site = await getSite();
  const { email, phone } = site.footer.contact;
  const { social } = site.footer;
  const hasAny = email || phone || social.instagram;
  return (
    <InfoPage eyebrow="Customer care" title="Contact us" intro="We'd love to hear from you." contactLink={false}>
      <section>
        <h2>Get in touch</h2>
        {hasAny ? (
          <ul className="mt-3 grid gap-2">
            {email && (
              <li>
                Email: <a href={`mailto:${email}`} className="underline underline-offset-4">{email}</a>
              </li>
            )}
            {phone && (
              <li>
                Phone: <a href={`tel:${phone.replace(/\s+/g, "")}`} className="underline underline-offset-4">{phone}</a>
              </li>
            )}
            {social.instagram && (
              <li>
                Instagram: <a href={social.instagram} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{social.instagram.replace(/^https?:\/\/(www\.)?/, "")}</a>
              </li>
            )}
          </ul>
        ) : (
          <ToConfirm>Contact details are being added. They will appear here, and in the footer, as soon as POSH JEWELS confirms them.</ToConfirm>
        )}
      </section>
    </InfoPage>
  );
}
