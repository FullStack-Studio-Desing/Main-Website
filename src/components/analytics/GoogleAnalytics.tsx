import Script from "next/script";

/**
 * GA4 measurement ID, installed directly (not through GTM). Don't also add a GA4
 * Google tag inside the GTM container, or every visit is counted twice.
 */
export const GA4_ID = "G-01H9CJ1Z3Q";

/**
 * GA4 via gtag.js. Only rendered on public pages (marketing): admin, portal and
 * /pay/<token> URLs carry private data and invoice tokens that must not reach
 * analytics. Client-side route changes are counted by GA4's enhanced measurement
 * (page changes based on browser history events), which is on by default.
 */
export function GoogleAnalytics() {
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA4_ID}`} strategy="afterInteractive" />
      <Script id="ga4" strategy="afterInteractive">
        {/* page_location drops the #fragment and auth params, so email-link tokens never reach GA. */}
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());var u=new URL(location.href);['code','error','error_code','error_description','token_hash','type'].forEach(function(k){u.searchParams.delete(k)});gtag('config','${GA4_ID}',{page_location:u.origin+u.pathname+u.search});`}
      </Script>
    </>
  );
}
