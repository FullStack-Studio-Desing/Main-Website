import { redirect } from "next/navigation";

// Invoices now live under Payments. Kept so old links still work.
export default function InvoicesPage() {
  redirect("/admin/payments#invoices");
}
