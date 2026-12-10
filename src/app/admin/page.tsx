import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/auth/session";

/** /admin: the dashboard when signed in, otherwise the password page. */
export default async function AdminIndex() {
  redirect((await getAdmin()) ? "/admin/dashboard" : "/admin/login");
}
