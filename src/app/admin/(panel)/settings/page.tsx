import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/session";
import { getSetting } from "@/lib/server/settings";
import { Card, PageHeader } from "@/components/admin/ui";
import { StoreForm } from "./forms";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  await requireAdmin("settings");
  const [store, inventory] = await Promise.all([getSetting("store"), getSetting("inventory")]);
  return (
    <>
      <PageHeader title="Settings" description="Store information and inventory policy." />
      <Card title="Store information"><StoreForm store={store} inventory={inventory} /></Card>
    </>
  );
}
