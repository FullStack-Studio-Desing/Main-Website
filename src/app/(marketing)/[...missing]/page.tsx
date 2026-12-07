import { notFound } from "next/navigation";

/**
 * Any URL no other route claims lands here, so the marketing 404
 * (`(marketing)/not-found.tsx`) renders inside the marketing layout with the
 * header and footer instead of the bare root not-found page. Static and more
 * specific routes (admin, portal, api, services, ...) always win over this.
 */
export default function MissingPage() {
  notFound();
}
