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

const MASCOT_ASPECT: Record<Exclude<OgMascot, "group">, number> = {
  fox: 533 / 607,
  owl: 576 / 602,
  otter: 620 / 584,
  panda: 583 / 587,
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
          loadBinary("../assets/og/crew/fox-waist.png", "src/assets/og/crew/fox-waist.png"),
          loadBinary("../assets/og/crew/owl-waist.png", "src/assets/og/crew/owl-waist.png"),
          loadBinary("../assets/og/crew/otter-waist.png", "src/assets/og/crew/otter-waist.png"),
          loadBinary("../assets/og/crew/panda-waist.png", "src/assets/og/crew/panda-waist.png"),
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
  if (title.length > 62) return 46;
  if (title.length > 42) return 54;
  if (title.length > 24) return 58;
  return 74;
}

function LogoMark({ size = 52 }: { size?: number }) {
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
        <path d="M16 3.5 26.5 9.5 16 15.5 5.5 9.5 16 3.5Z" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        <path
          d="M5.5 14.2 16 20.2 26.5 14.2"
          stroke={INK}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M5.5 18.9 16 24.9 26.5 18.9"
          stroke={INK}
          strokeWidth="2.6"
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
          marginLeft: 14,
          fontFamily: "Geist",
          fontSize: 28,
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
    <div style={{ display: "flex", fontFamily: "Geist", fontSize: 22, fontWeight: 700, color: INK }}>
      fullstackstudiodesign.com
    </div>
  );
}

function TrafficLights() {
  return (
    <div style={{ display: "flex", alignItems: "center" }}>
      <div style={{ width: 16, height: 16, borderRadius: 16, background: "#ff5f57", display: "flex", marginRight: 8 }} />
      <div style={{ width: 16, height: 16, borderRadius: 16, background: "#febc2e", display: "flex", marginRight: 8 }} />
      <div style={{ width: 16, height: 16, borderRadius: 16, background: "#28c840", display: "flex" }} />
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
        padding: "14px 18px",
        background: "#f7f8f3",
        borderBottom: `2px solid ${RULE}`,
      }}
    >
      <TrafficLights />
      <div style={{ display: "flex", fontFamily: "Geist", fontSize: 22, fontWeight: 700, color: INK }}>{label}</div>
      <div style={{ display: "flex", fontFamily: "Geist", fontSize: 20, fontWeight: 700, color: "#1f6b12" }}>
        {live ?? ""}
      </div>
    </div>
  );
}

function ScoreRing({ value, label, size = 112 }: { value: string; label: string; size?: number }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginRight: 22 }}>
      <div
        style={{
          width: size,
          height: size,
          borderRadius: size,
          border: `${Math.round(size * 0.1)}px solid ${NEON}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "Geist",
          fontSize: Math.round(size * 0.42),
          fontWeight: 700,
          color: INK,
          background: WHITE,
        }}
      >
        {value}
      </div>
      <div style={{ display: "flex", marginTop: 8, fontFamily: "Geist", fontSize: 22, fontWeight: 700, color: INK }}>
        {label}
      </div>
    </div>
  );
}

function windowShell(width: number, height: number) {
  return {
    display: "flex" as const,
    flexDirection: "column" as const,
    width,
    height,
    background: WHITE,
    borderRadius: 28,
    border: `2px solid ${RULE}`,
    overflow: "hidden" as const,
  };
}

function PerformanceWindow({ width = 520, height = 400 }: { width?: number; height?: number }) {
  const ring = width >= 460 ? 128 : 108;
  return (
    <div style={windowShell(width, height)}>
      <WindowChrome label="yourbusiness.com" live="LIVE" />
      <div style={{ display: "flex", padding: "22px 22px 8px" }}>
        <ScoreRing value="99" label="Speed" size={ring} />
        <ScoreRing value="100" label="SEO" size={ring} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", padding: "8px 22px 22px", flex: 1 }}>
        <div style={{ display: "flex", fontFamily: "Geist", fontSize: 22, fontWeight: 700, color: INK, marginBottom: 10 }}>
          Traffic
        </div>
        <svg width={width - 48} height={width >= 460 ? 92 : 72} viewBox="0 0 280 72" fill="none">
          <path d="M6 60 C 52 56, 86 40, 124 34 S 196 18, 236 12 S 262 8, 274 6" stroke={NEON} strokeWidth="10" />
          <circle cx="274" cy="6" r="8" fill={NEON} />
        </svg>
      </div>
    </div>
  );
}

function AdsWindow({ width = 520, height = 400 }: { width?: number; height?: number }) {
  const metric = width >= 460 ? 72 : 60;
  return (
    <div style={windowShell(width, height)}>
      <WindowChrome label="Ads Manager" live="LIVE" />
      <div style={{ display: "flex", padding: "22px 22px 12px" }}>
        <div style={{ display: "flex", flexDirection: "column", marginRight: 28 }}>
          <div style={{ display: "flex", fontFamily: "Geist", fontSize: 22, fontWeight: 700, color: INK }}>ROAS</div>
          <div style={{ display: "flex", fontFamily: "Lilita One", fontSize: metric, color: INK, lineHeight: 1 }}>4.8×</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontFamily: "Geist", fontSize: 22, fontWeight: 700, color: INK }}>Leads</div>
          <div style={{ display: "flex", fontFamily: "Lilita One", fontSize: metric, color: INK, lineHeight: 1 }}>-42%</div>
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", padding: "8px 22px 22px" }}>
        <Bar label="Meta 6.2×" width="88%" />
        <Bar label="Google 4.4×" width="70%" />
      </div>
    </div>
  );
}

function Bar({ label, width }: { label: string; width: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", marginBottom: 14 }}>
      <div style={{ display: "flex", marginBottom: 8, fontFamily: "Geist", fontSize: 22, fontWeight: 700, color: INK }}>
        {label}
      </div>
      <div style={{ display: "flex", width: "100%", height: 18, borderRadius: 18, background: MINT }}>
        <div style={{ display: "flex", width, height: 18, borderRadius: 18, background: NEON }} />
      </div>
    </div>
  );
}

function BrowserWindow() {
  return (
    <div style={windowShell(520, 400)}>
      <WindowChrome label="yourbusiness.com" live="LIVE" />
      <div style={{ display: "flex", flexDirection: "column", padding: 24 }}>
        <div style={{ display: "flex", fontFamily: "Lilita One", fontSize: 48, color: FOREST, lineHeight: 1 }}>
          Book more jobs.
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 18,
            width: 220,
            height: 64,
            borderRadius: 999,
            background: INK,
            color: PAPER,
            alignItems: "center",
            justifyContent: "center",
            fontFamily: "Geist",
            fontSize: 26,
            fontWeight: 700,
          }}
        >
          Get a quote
        </div>
        <div style={{ display: "flex", marginTop: 22 }}>
          <ScoreRing value="99" label="Speed" size={112} />
          <ScoreRing value="4.9" label="Rating" size={112} />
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
        width: 300,
        height: 520,
        borderRadius: 44,
        background: INK,
        padding: 14,
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: "100%",
          height: "100%",
          borderRadius: 32,
          background: PAPER,
          padding: 18,
        }}
      >
        <div style={{ display: "flex", width: 88, height: 12, borderRadius: 12, background: INK, alignSelf: "center" }} />
        <div style={{ display: "flex", marginTop: 22, fontFamily: "Lilita One", fontSize: 36, color: FOREST }}>
          Your app
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            marginTop: 18,
            borderRadius: 18,
            background: WHITE,
            border: `2px solid ${RULE}`,
            padding: 16,
          }}
        >
          <div style={{ display: "flex", fontFamily: "Geist", fontSize: 22, fontWeight: 700, color: INK }}>Bookings</div>
          <div style={{ display: "flex", fontFamily: "Lilita One", fontSize: 56, color: INK, lineHeight: 1 }}>18</div>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            marginTop: 14,
            borderRadius: 18,
            background: MINT,
            padding: 16,
          }}
        >
          <div style={{ display: "flex", fontFamily: "Geist", fontSize: 22, fontWeight: 700, color: INK }}>Today</div>
          <div style={{ display: "flex", marginTop: 8, fontFamily: "Geist", fontSize: 22, fontWeight: 700, color: INK }}>
            9:30 Roof job
          </div>
          <div style={{ display: "flex", marginTop: 6, fontFamily: "Geist", fontSize: 22, fontWeight: 700, color: INK }}>
            11:00 Follow-up
          </div>
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 18,
            height: 56,
            borderRadius: 999,
            background: NEON,
            alignItems: "center",
            justifyContent: "center",
            fontFamily: "Geist",
            fontSize: 24,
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
    <div style={windowShell(520, 400)}>
      <WindowChrome label="AI teammate" live="LIVE" />
      <div style={{ display: "flex", flexDirection: "column", padding: 24 }}>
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
        borderRadius: 22,
        padding: "16px 20px",
        marginBottom: 16,
        fontFamily: "Geist",
        fontSize: 26,
        fontWeight: 700,
      }}
    >
      {text}
    </div>
  );
}

function PipelineBoard() {
  return (
    <div style={{ display: "flex", width: 530, height: 400 }}>
      <PipelineCol title="New" cards={["Roofing", "Dental"]} />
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
        width: 166,
        height: 400,
        marginRight: 14,
        background: WHITE,
        borderRadius: 22,
        border: `2px solid ${RULE}`,
        padding: 14,
      }}
    >
      <div style={{ display: "flex", fontFamily: "Geist", fontSize: 24, fontWeight: 700, color: INK, marginBottom: 12 }}>
        {title}
      </div>
      {cards.map((card) => (
        <div
          key={card}
          style={{
            display: "flex",
            background: accent ? MINT : PAPER,
            borderRadius: 14,
            padding: "16px 12px",
            marginBottom: 12,
            fontFamily: "Geist",
            fontSize: 22,
            fontWeight: 700,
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
        width: 520,
        height: 400,
        background: WHITE,
        borderRadius: 28,
        border: `2px solid ${RULE}`,
        padding: 24,
      }}
    >
      <div style={{ display: "flex", fontFamily: "Geist", fontSize: 24, fontWeight: 700, color: INK }}>Booked calls</div>
      <div style={{ display: "flex", fontFamily: "Lilita One", fontSize: 84, color: INK, lineHeight: 1 }}>42</div>
      <div style={{ display: "flex", marginTop: 18 }}>
        <FunnelStep label="Visit" width={460} />
      </div>
      <div style={{ display: "flex", marginTop: 12 }}>
        <FunnelStep label="Lead" width={340} />
      </div>
      <div style={{ display: "flex", marginTop: 12 }}>
        <FunnelStep label="Call" width={220} />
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
        height: 52,
        borderRadius: 14,
        background: NEON,
        alignItems: "center",
        paddingLeft: 16,
        fontFamily: "Geist",
        fontSize: 24,
        fontWeight: 700,
        color: INK,
      }}
    >
      {label}
    </div>
  );
}

function Graphic({ kind, dual = false }: { kind: OgGraphic; dual?: boolean }) {
  if (kind === "performance") return <PerformanceWindow width={520} height={400} />;
  if (kind === "ads") return <AdsWindow width={520} height={400} />;
  if (kind === "browser") return <BrowserWindow />;
  if (kind === "phone") return <PhoneMockup />;
  if (kind === "chat") return <ChatWindow />;
  if (kind === "pipeline") return <PipelineBoard />;
  if (kind === "funnel") return <FunnelCard />;
  if (kind === "mark") return <LogoMark size={280} />;
  return (
    <div style={{ display: "flex" }}>
      <div style={{ display: "flex", marginRight: dual ? 14 : 14 }}>
        <AdsWindow width={348} height={348} />
      </div>
      <PerformanceWindow width={360} height={348} />
    </div>
  );
}

function GroupMascot({ src }: { src: string }) {
  const width = 860;
  const height = Math.round(width * (445 / 1225));
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} width={width} height={height} alt="" />
  );
}

function WaistMascot({ src, mascot }: { src: string; mascot: Exclude<OgMascot, "group"> }) {
  const height = 500;
  const width = Math.round(height * MASCOT_ASPECT[mascot]);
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
          width: 560,
          height: 560,
          borderRadius: 560,
          background: "rgba(104, 239, 63, 0.24)",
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

function CopyColumn({ title, size }: { title: string; size: number }) {
  return (
    <div
      style={{
        position: "absolute",
        left: 36,
        top: 30,
        bottom: 28,
        width: 360,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        zIndex: 4,
      }}
    >
      <BrandLockup />
      <div
        style={{
          display: "flex",
          fontFamily: "Lilita One",
          fontSize: size,
          lineHeight: 0.94,
          color: FOREST,
            letterSpacing: "-0.03em",
            width: 360,
          }}
        >
          {title}
        </div>
      <Domain />
    </div>
  );
}

function FlagshipCard({ mascotSrc }: { mascotSrc: string }) {
  return (
    <CardShell>
      <CopyColumn title="Grow your business." size={72} />
      <div style={{ position: "absolute", left: 408, top: 22, display: "flex", zIndex: 2 }}>
        <Graphic kind="showcase" dual />
      </div>
      <div style={{ position: "absolute", right: -18, bottom: -22, display: "flex", zIndex: 3 }}>
        <GroupMascot src={mascotSrc} />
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
  const group = mascot === "group";

  return (
    <CardShell>
      <CopyColumn title={card.title} size={size} />
      {group ? (
        <div style={{ position: "absolute", left: 408, top: 22, display: "flex", zIndex: 2 }}>
          <Graphic kind={graphic} dual />
        </div>
      ) : (
        <div
          style={{
            position: "absolute",
            left: graphic === "phone" ? 470 : graphic === "mark" ? 500 : 408,
            top: graphic === "phone" ? 48 : graphic === "mark" ? 90 : 28,
            display: "flex",
            zIndex: 2,
          }}
        >
          <Graphic kind={graphic} />
        </div>
      )}
      {group && mascotSrc ? (
        <div style={{ position: "absolute", right: -18, bottom: -22, display: "flex", zIndex: 3 }}>
          <GroupMascot src={mascotSrc} />
        </div>
      ) : null}
      {!group && mascotSrc ? (
        <div style={{ position: "absolute", right: -92, bottom: -4, display: "flex", zIndex: 3 }}>
          <WaistMascot src={mascotSrc} mascot={mascot} />
        </div>
      ) : null}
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
