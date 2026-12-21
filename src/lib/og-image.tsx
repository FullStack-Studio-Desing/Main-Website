import { ImageResponse } from "next/og";

export const ogSize = { width: 1200, height: 630 };
export const ogContentType = "image/png";

const PAPER = "#f2f5eb";
const FOREST = "#09130b";
const INK = "#122314";
const NEON = "#68ef3f";
const RULE = "#d9deca";
const MINT = "#e7f9dd";
const WHITE = "#ffffff";

export type OgMascot = "fox" | "owl" | "otter" | "panda" | "group";
export type OgGraphic =
  | "performance"
  | "ads"
  | "browser"
  | "phone"
  | "chat"
  | "pipeline"
  | "funnel"
  | "showcase"
  | "mark";

export type OgCard = {
  title: string;
  mascot?: OgMascot;
  graphic?: OgGraphic;
  flagship?: boolean;
};

const SERVICE_VISUAL: Record<string, { mascot: OgMascot; graphic: OgGraphic; title: string }> = {
  websites: { mascot: "otter", graphic: "browser", title: "Websites that sell" },
  "app-development": { mascot: "owl", graphic: "phone", title: "Native apps" },
  marketing: { mascot: "fox", graphic: "ads", title: "Marketing that compounds" },
  "sales-growth": { mascot: "panda", graphic: "funnel", title: "Sales growth" },
  "ai-automation": { mascot: "otter", graphic: "chat", title: "AI automation" },
  "ai-employees": { mascot: "owl", graphic: "chat", title: "AI employees" },
  "custom-crm": { mascot: "panda", graphic: "pipeline", title: "Custom CRM" },
};

export function visualForService(slug: string) {
  return SERVICE_VISUAL[slug] ?? { mascot: "group" as const, graphic: "showcase" as const, title: "Services" };
}

type LoadedAssets = {
  fonts: { name: string; data: ArrayBuffer; weight: 400 | 500 | 600 | 700; style: "normal" }[];
  mascots: Record<OgMascot, string>;
};

let assetsPromise: Promise<LoadedAssets> | null = null;

async function loadBinary(relativeFromLib: string, cwdPath: string): Promise<ArrayBuffer> {
  try {
    const response = await fetch(new URL(relativeFromLib, import.meta.url));
    if (response.ok) return await response.arrayBuffer();
  } catch {
    // Fall through to a filesystem read for local Node runtimes.
  }
  const { readFile } = await import("node:fs/promises");
  const { join } = await import("node:path");
  const file = await readFile(join(process.cwd(), cwdPath));
  return file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength);
}

function toDataUrl(buffer: ArrayBuffer, mime: string) {
  return `data:${mime};base64,${Buffer.from(buffer).toString("base64")}`;
}

async function loadAssets(): Promise<LoadedAssets> {
  if (!assetsPromise) {
    assetsPromise = (async () => {
      const [lilita, geistRegular, geistMedium, geistSemibold, geistBold, fox, owl, otter, panda, group] =
        await Promise.all([
          loadBinary("../assets/og/fonts/LilitaOne-Regular.ttf", "src/assets/og/fonts/LilitaOne-Regular.ttf"),
          loadBinary("../assets/og/fonts/Geist-Regular.ttf", "src/assets/og/fonts/Geist-Regular.ttf"),
          loadBinary("../assets/og/fonts/Geist-Medium.ttf", "src/assets/og/fonts/Geist-Medium.ttf"),
          loadBinary("../assets/og/fonts/Geist-SemiBold.ttf", "src/assets/og/fonts/Geist-SemiBold.ttf"),
          loadBinary("../assets/og/fonts/Geist-Bold.ttf", "src/assets/og/fonts/Geist-Bold.ttf"),
          loadBinary("../assets/og/crew/fox.png", "src/assets/og/crew/fox.png"),
          loadBinary("../assets/og/crew/owl.png", "src/assets/og/crew/owl.png"),
          loadBinary("../assets/og/crew/otter.png", "src/assets/og/crew/otter.png"),
          loadBinary("../assets/og/crew/panda.png", "src/assets/og/crew/panda.png"),
          loadBinary("../assets/og/crew/crew-group.png", "src/assets/og/crew/crew-group.png"),
        ]);

      return {
        fonts: [
          { name: "Lilita One", data: lilita, weight: 400, style: "normal" },
          { name: "Geist", data: geistRegular, weight: 400, style: "normal" },
          { name: "Geist", data: geistMedium, weight: 500, style: "normal" },
          { name: "Geist", data: geistSemibold, weight: 600, style: "normal" },
          { name: "Geist", data: geistBold, weight: 700, style: "normal" },
        ],
        mascots: {
          fox: toDataUrl(fox, "image/png"),
          owl: toDataUrl(owl, "image/png"),
          otter: toDataUrl(otter, "image/png"),
          panda: toDataUrl(panda, "image/png"),
          group: toDataUrl(group, "image/png"),
        },
      };
    })();
  }
  return assetsPromise;
}

function titleSize(title: string) {
  if (title.length > 62) return 42;
  if (title.length > 42) return 50;
  if (title.length > 24) return 58;
  return 68;
}

function LogoMark({ size = 44 }: { size?: number }) {
  const icon = Math.round(size * 0.62);
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        background: NEON,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <svg width={icon} height={icon} viewBox="0 0 32 32" fill="none">
        <path d="M16 3.5 26.5 9.5 16 15.5 5.5 9.5 16 3.5Z" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
        <path
          d="M5.5 14.2 16 20.2 26.5 14.2"
          stroke={INK}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M5.5 18.9 16 24.9 26.5 18.9"
          stroke={INK}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

function BrandLockup() {
  return (
    <div style={{ display: "flex", alignItems: "center" }}>
      <LogoMark />
      <div
        style={{
          display: "flex",
          marginLeft: 12,
          fontFamily: "Geist",
          fontSize: 24,
          fontWeight: 700,
          color: INK,
          letterSpacing: "-0.03em",
        }}
      >
        FullStack Studio.
      </div>
    </div>
  );
}

function Domain() {
  return (
    <div style={{ display: "flex", fontFamily: "Geist", fontSize: 18, fontWeight: 600, color: INK }}>
      fullstackstudiodesign.com
    </div>
  );
}

function TrafficLights() {
  return (
    <div style={{ display: "flex", alignItems: "center" }}>
      <div style={{ width: 10, height: 10, borderRadius: 10, background: "#ff5f57", display: "flex", marginRight: 6 }} />
      <div style={{ width: 10, height: 10, borderRadius: 10, background: "#febc2e", display: "flex", marginRight: 6 }} />
      <div style={{ width: 10, height: 10, borderRadius: 10, background: "#28c840", display: "flex" }} />
    </div>
  );
}

function WindowChrome({ label, live }: { label: string; live?: string }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "10px 14px",
        background: "#f7f8f3",
        borderBottom: `1px solid ${RULE}`,
      }}
    >
      <TrafficLights />
      <div style={{ display: "flex", fontFamily: "Geist", fontSize: 13, fontWeight: 600, color: "#5c6456" }}>{label}</div>
      <div style={{ display: "flex", fontFamily: "Geist", fontSize: 12, fontWeight: 700, color: "#2f7a1d" }}>
        {live ?? ""}
      </div>
    </div>
  );
}

function ScoreRing({ value, label }: { value: string; label: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginRight: 16 }}>
      <div
        style={{
          width: 72,
          height: 72,
          borderRadius: 72,
          border: `7px solid ${NEON}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "Geist",
          fontSize: 24,
          fontWeight: 700,
          color: INK,
          background: WHITE,
        }}
      >
        {value}
      </div>
      <div style={{ display: "flex", marginTop: 6, fontFamily: "Geist", fontSize: 13, fontWeight: 600, color: INK }}>
        {label}
      </div>
    </div>
  );
}

function PerformanceWindow({ width = 360 }: { width?: number }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width,
        background: WHITE,
        borderRadius: 20,
        border: `1px solid ${RULE}`,
        overflow: "hidden",
      }}
    >
      <WindowChrome label="yourbusiness.com" live="LIVE" />
      <div style={{ display: "flex", padding: "16px 16px 6px" }}>
        <ScoreRing value="99" label="Performance" />
        <ScoreRing value="100" label="SEO" />
      </div>
      <div style={{ display: "flex", flexDirection: "column", padding: "0 16px 14px" }}>
        <div style={{ display: "flex", fontFamily: "Geist", fontSize: 13, fontWeight: 700, color: INK, marginBottom: 6 }}>
          Conversions & Traffic
        </div>
        <svg width={width - 36} height="54" viewBox="0 0 280 54" fill="none">
          <path d="M4 44 C 48 42, 78 30, 112 26 S 180 14, 220 10 S 258 6, 276 4" stroke={NEON} strokeWidth="5" />
          <circle cx="276" cy="4" r="5" fill={NEON} />
        </svg>
      </div>
    </div>
  );
}

function AdsWindow({ width = 300 }: { width?: number }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width,
        background: WHITE,
        borderRadius: 20,
        border: `1px solid ${RULE}`,
        overflow: "hidden",
      }}
    >
      <WindowChrome label="Ads Manager" live="SCALING" />
      <div style={{ display: "flex", padding: "16px 16px 18px" }}>
        <div style={{ display: "flex", flexDirection: "column", marginRight: 22 }}>
          <div style={{ display: "flex", fontFamily: "Geist", fontSize: 12, fontWeight: 600, color: "#5c6456" }}>ROAS</div>
          <div style={{ display: "flex", fontFamily: "Lilita One", fontSize: 36, color: INK }}>4.8×</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontFamily: "Geist", fontSize: 12, fontWeight: 600, color: "#5c6456" }}>
            Cost / Lead
          </div>
          <div style={{ display: "flex", fontFamily: "Lilita One", fontSize: 36, color: INK }}>-42%</div>
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", padding: "0 16px 16px" }}>
        <Bar label="Meta Ads" value="6.2×" width="86%" />
        <Bar label="Google Search" value="4.4×" width="68%" />
      </div>
    </div>
  );
}

function Bar({ label, value, width }: { label: string; value: string; width: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", marginBottom: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
        <div style={{ display: "flex", fontFamily: "Geist", fontSize: 13, fontWeight: 600, color: INK }}>{label}</div>
        <div style={{ display: "flex", fontFamily: "Geist", fontSize: 13, fontWeight: 700, color: INK }}>{value}</div>
      </div>
      <div style={{ display: "flex", width: "100%", height: 10, borderRadius: 10, background: MINT }}>
        <div style={{ display: "flex", width, height: 10, borderRadius: 10, background: NEON }} />
      </div>
    </div>
  );
}

function BrowserWindow() {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: 340,
        background: WHITE,
        borderRadius: 22,
        border: `1px solid ${RULE}`,
        overflow: "hidden",
      }}
    >
      <WindowChrome label="yourbusiness.com" live="LIVE" />
      <div style={{ display: "flex", flexDirection: "column", padding: 18 }}>
        <div style={{ display: "flex", fontFamily: "Lilita One", fontSize: 28, color: FOREST, lineHeight: 1 }}>
          Book more jobs.
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 12,
            width: 148,
            height: 36,
            borderRadius: 999,
            background: INK,
            color: PAPER,
            alignItems: "center",
            justifyContent: "center",
            fontFamily: "Geist",
            fontSize: 14,
            fontWeight: 700,
          }}
        >
          Get a quote
        </div>
        <div style={{ display: "flex", marginTop: 16 }}>
          <ScoreRing value="99" label="Speed" />
          <ScoreRing value="4.9" label="Rating" />
        </div>
      </div>
    </div>
  );
}

function PhoneMockup() {
  return (
    <div
      style={{
        display: "flex",
        width: 230,
        height: 430,
        borderRadius: 36,
        background: INK,
        padding: 12,
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: "100%",
          height: "100%",
          borderRadius: 26,
          background: PAPER,
          padding: 16,
        }}
      >
        <div style={{ display: "flex", width: 72, height: 8, borderRadius: 8, background: INK, alignSelf: "center" }} />
        <div style={{ display: "flex", marginTop: 22, fontFamily: "Lilita One", fontSize: 26, color: FOREST }}>
          Your app
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            marginTop: 16,
            borderRadius: 16,
            background: WHITE,
            border: `1px solid ${RULE}`,
            padding: 12,
          }}
        >
          <div style={{ display: "flex", fontFamily: "Geist", fontSize: 12, fontWeight: 600, color: "#5c6456" }}>
            New bookings
          </div>
          <div style={{ display: "flex", fontFamily: "Lilita One", fontSize: 32, color: INK, lineHeight: 1 }}>18</div>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            marginTop: 12,
            borderRadius: 16,
            background: MINT,
            padding: 12,
          }}
        >
          <div style={{ display: "flex", fontFamily: "Geist", fontSize: 12, fontWeight: 700, color: INK }}>
            Today
          </div>
          <div style={{ display: "flex", marginTop: 6, fontFamily: "Geist", fontSize: 13, fontWeight: 600, color: INK }}>
            9:30 Roof inspection
          </div>
          <div style={{ display: "flex", marginTop: 4, fontFamily: "Geist", fontSize: 13, fontWeight: 600, color: INK }}>
            11:00 Quote follow-up
          </div>
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 18,
            height: 40,
            borderRadius: 999,
            background: NEON,
            alignItems: "center",
            justifyContent: "center",
            fontFamily: "Geist",
            fontSize: 14,
            fontWeight: 700,
            color: INK,
          }}
        >
          Open
        </div>
      </div>
    </div>
  );
}

function ChatWindow() {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: 300,
        background: WHITE,
        borderRadius: 22,
        border: `1px solid ${RULE}`,
        overflow: "hidden",
      }}
    >
      <WindowChrome label="AI teammate" live="ONLINE" />
      <div style={{ display: "flex", flexDirection: "column", padding: 16 }}>
        <Bubble text="New lead just came in." mine={false} />
        <Bubble text="Qualified and booked." mine />
        <Bubble text="Follow-up sent in 12s." mine={false} />
      </div>
    </div>
  );
}

function Bubble({ text, mine }: { text: string; mine?: boolean }) {
  return (
    <div
      style={{
        display: "flex",
        alignSelf: mine ? "flex-end" : "flex-start",
        background: mine ? INK : MINT,
        color: mine ? PAPER : INK,
        borderRadius: 16,
        padding: "10px 14px",
        marginBottom: 10,
        fontFamily: "Geist",
        fontSize: 15,
        fontWeight: 600,
      }}
    >
      {text}
    </div>
  );
}

function PipelineBoard() {
  return (
    <div style={{ display: "flex", width: 390 }}>
      <PipelineCol title="New" cards={["Roofing Co", "Dental"]} />
      <PipelineCol title="Booked" cards={["Law firm"]} accent />
      <PipelineCol title="Won" cards={["HVAC"]} />
    </div>
  );
}

function PipelineCol({ title, cards, accent }: { title: string; cards: string[]; accent?: boolean }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: 120,
        marginRight: 10,
        background: WHITE,
        borderRadius: 16,
        border: `1px solid ${RULE}`,
        padding: 10,
      }}
    >
      <div style={{ display: "flex", fontFamily: "Geist", fontSize: 13, fontWeight: 700, color: INK, marginBottom: 8 }}>
        {title}
      </div>
      {cards.map((card) => (
        <div
          key={card}
          style={{
            display: "flex",
            background: accent ? MINT : PAPER,
            borderRadius: 10,
            padding: "10px 8px",
            marginBottom: 8,
            fontFamily: "Geist",
            fontSize: 13,
            fontWeight: 600,
            color: INK,
          }}
        >
          {card}
        </div>
      ))}
    </div>
  );
}

function FunnelCard() {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: 320,
        background: WHITE,
        borderRadius: 22,
        border: `1px solid ${RULE}`,
        padding: 18,
      }}
    >
      <div style={{ display: "flex", fontFamily: "Geist", fontSize: 13, fontWeight: 700, color: "#5c6456" }}>
        Booked calls
      </div>
      <div style={{ display: "flex", fontFamily: "Lilita One", fontSize: 52, color: INK, lineHeight: 1 }}>42</div>
      <div style={{ display: "flex", marginTop: 14 }}>
        <FunnelStep label="Visit" width={280} />
      </div>
      <div style={{ display: "flex", marginTop: 8 }}>
        <FunnelStep label="Lead" width={210} />
      </div>
      <div style={{ display: "flex", marginTop: 8 }}>
        <FunnelStep label="Call" width={140} />
      </div>
    </div>
  );
}

function FunnelStep({ label, width }: { label: string; width: number }) {
  return (
    <div
      style={{
        display: "flex",
        width,
        height: 34,
        borderRadius: 10,
        background: NEON,
        alignItems: "center",
        paddingLeft: 12,
        fontFamily: "Geist",
        fontSize: 14,
        fontWeight: 700,
        color: INK,
      }}
    >
      {label}
    </div>
  );
}

function Graphic({ kind }: { kind: OgGraphic }) {
  if (kind === "performance") return <PerformanceWindow width={320} />;
  if (kind === "ads") return <AdsWindow width={300} />;
  if (kind === "browser") return <BrowserWindow />;
  if (kind === "phone") return <PhoneMockup />;
  if (kind === "chat") return <ChatWindow />;
  if (kind === "pipeline") return <PipelineBoard />;
  if (kind === "funnel") return <FunnelCard />;
  if (kind === "mark") return <LogoMark size={240} />;
  return (
    <div style={{ display: "flex" }}>
      <div style={{ display: "flex", marginRight: 12 }}>
        <AdsWindow width={230} />
      </div>
      <PerformanceWindow width={250} />
    </div>
  );
}

function MascotImage({ src, mascot, size }: { src: string; mascot: OgMascot; size: "hero" | "giant" | "blog" }) {
  if (mascot === "group") {
    const width = size === "hero" ? 780 : size === "blog" ? 620 : 560;
    const height = Math.round(width * (445 / 1225));
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} width={width} height={height} alt="" />
    );
  }
  const height = size === "hero" ? 560 : size === "blog" ? 540 : 520;
  const width = Math.round(height * 0.58);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} width={width} height={height} alt="" />
  );
}

function CardShell({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: PAPER,
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          right: -80,
          top: -120,
          width: 520,
          height: 520,
          borderRadius: 520,
          background: "rgba(104, 239, 63, 0.22)",
          display: "flex",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: -140,
          bottom: -180,
          width: 420,
          height: 420,
          borderRadius: 420,
          background: "rgba(18, 35, 20, 0.06)",
          display: "flex",
        }}
      />
      {children}
    </div>
  );
}

function FlagshipCard({ mascotSrc }: { mascotSrc: string }) {
  return (
    <CardShell>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: 430,
          padding: "36px 12px 32px 40px",
          zIndex: 2,
        }}
      >
        <BrandLockup />
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            fontFamily: "Lilita One",
            fontSize: 72,
            lineHeight: 0.92,
            color: FOREST,
            letterSpacing: "-0.03em",
          }}
        >
          <div style={{ display: "flex" }}>Grow your</div>
          <div style={{ display: "flex" }}>business.</div>
        </div>
        <Domain />
      </div>
      <div style={{ display: "flex", flex: 1, position: "relative" }}>
        <div style={{ position: "absolute", top: 22, right: 22, display: "flex" }}>
          <PerformanceWindow width={236} />
        </div>
        <div style={{ position: "absolute", top: 22, right: 270, display: "flex" }}>
          <AdsWindow width={214} />
        </div>
        <div
          style={{
            position: "absolute",
            right: -18,
            bottom: -28,
            display: "flex",
          }}
        >
          <MascotImage src={mascotSrc} mascot="group" size="hero" />
        </div>
      </div>
    </CardShell>
  );
}

function SplitCard({
  card,
  mascotSrc,
}: {
  card: OgCard;
  mascotSrc?: string;
}) {
  const mascot = card.mascot ?? "group";
  const graphic = card.graphic ?? "showcase";
  const size = titleSize(card.title);

  return (
    <CardShell>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: 430,
          padding: "36px 16px 32px 40px",
          zIndex: 2,
        }}
      >
        <BrandLockup />
        <div
          style={{
            display: "flex",
            fontFamily: "Lilita One",
            fontSize: size,
            lineHeight: 0.96,
            color: FOREST,
            letterSpacing: "-0.03em",
            maxWidth: 390,
          }}
        >
          {card.title}
        </div>
        <Domain />
      </div>
      <div style={{ display: "flex", width: 770, position: "relative" }}>
        {mascot === "group" ? (
          <div style={{ position: "absolute", top: 22, right: 22, display: "flex" }}>
            <Graphic kind={graphic} />
          </div>
        ) : (
          <div
            style={{
              position: "absolute",
              top: graphic === "mark" ? 48 : 28,
              right: graphic === "phone" ? 318 : graphic === "mark" ? 340 : 328,
              display: "flex",
            }}
          >
            <Graphic kind={graphic} />
          </div>
        )}
        {mascotSrc ? (
          <div
            style={{
              position: "absolute",
              right: mascot === "group" ? -8 : -6,
              bottom: mascot === "group" ? -36 : -28,
              display: "flex",
            }}
          >
            <MascotImage src={mascotSrc} mascot={mascot} size={mascot === "group" ? "hero" : "giant"} />
          </div>
        ) : null}
      </div>
    </CardShell>
  );
}

/** Shared 1200×630 share card. Satori needs flex on every container with children. */
export async function brandOgImage(card: OgCard) {
  const assets = await loadAssets();
  const mascot = card.flagship ? "group" : card.mascot;
  const mascotSrc = mascot ? assets.mascots[mascot] : undefined;

  return new ImageResponse(
    card.flagship ? <FlagshipCard mascotSrc={assets.mascots.group} /> : <SplitCard card={card} mascotSrc={mascotSrc} />,
    { ...ogSize, fonts: assets.fonts },
  );
}
