import { redirect } from "next/navigation";

// Invoices now live under Payments. Kept so old links and emails still work.
export default function PortalInvoicesPage() {
  redirect("/portal/payments#invoices");
}
