import Script from "next/script";

/**
 * Google Tag Manager container: the site's only tag. GA4 (G-01H9CJ1Z3Q) and any ad
 * pixels are configured inside it. Set GA4's page_location without auth params there.
 */
export const GTM_ID = "GTM-NLSKL6ZK";

/**
 * Standard GTM install. Only rendered on public pages (marketing, checkout): admin,
 * portal and /pay/<token> URLs carry private data and invoice tokens that must not
 * reach analytics.
 */
export function GoogleTagManager() {
  return (
    <>
      <Script id="gtm" strategy="afterInteractive">
        {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${GTM_ID}');`}
      </Script>
      <noscript>
        <iframe
          src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
          height="0"
          width="0"
          style={{ display: "none", visibility: "hidden" }}
          title="Google Tag Manager"
        />
      </noscript>
    </>
  );
}
