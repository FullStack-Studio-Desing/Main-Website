import { redirect } from "next/navigation";

// Saved cards now live under Payments. Kept so old links still work.
export default function PortalPaymentMethodsPage() {
  redirect("/portal/payments#cards");
}
