import { redirect } from "next/navigation";

// Documents was folded back into each project's Contracts tab. Kept so old links still work.
export default function PortalDocumentsPage() {
  redirect("/portal/projects");
}
