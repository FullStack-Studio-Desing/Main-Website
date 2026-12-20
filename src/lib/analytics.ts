/**
 * Tells Google Tag Manager that a lead came in. GTM turns the `generate_lead`
 * event into the GA4 key event and the Google Ads conversion. Only the form name
 * is sent: never the visitor's name, email or message.
 */
export function trackLead(form: "hero_chat" | "contact_form") {
  if (typeof window === "undefined") return;
  const w = window as unknown as { dataLayer?: Record<string, unknown>[] };
  w.dataLayer = w.dataLayer || [];
  w.dataLayer.push({ event: "generate_lead", lead_form: form });
}
