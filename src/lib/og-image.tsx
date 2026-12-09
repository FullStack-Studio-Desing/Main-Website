import { ImageResponse } from "next/og";

export const ogSize = { width: 1200, height: 630 };
export const ogContentType = "image/png";

/** Shared share-card. Satori needs flex on every container that has children. */
export function brandOgImage(title: string, subtitle: string) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#122314",
          color: "#f3f6f1",
          padding: "72px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center" }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 28,
              background: "#68ef3f",
              color: "#122314",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 28,
              fontWeight: 700,
            }}
          >
            F
          </div>
          <div style={{ display: "flex", marginLeft: 18, fontSize: 28, letterSpacing: "-0.03em" }}>
            FullStack Studio Design
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              fontSize: 68,
              fontWeight: 700,
              letterSpacing: "-0.045em",
              lineHeight: 1.05,
              maxWidth: 980,
            }}
          >
            {title}
          </div>
          <div style={{ display: "flex", marginTop: 22, fontSize: 30, color: "#c5d1c0", maxWidth: 900 }}>
            {subtitle}
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 24, color: "#68ef3f" }}>fullstackstudiodesign.com</div>
      </div>
    ),
    { ...ogSize },
  );
}
