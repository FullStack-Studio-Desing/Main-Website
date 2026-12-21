import { ImageResponse } from "next/og";

export const ogSize = { width: 1200, height: 630 };
export const ogContentType = "image/png";

const PAPER = "#f2f5eb";
const FOREST = "#09130b";
const INK = "#122314";
const NEON = "#68ef3f";
const BODY = "#30322a";
const MUTED = "#5c6456";
const RULE = "#d9deca";
const MINT = "#e7f9dd";

export type OgMascot = "fox" | "owl" | "otter" | "panda" | "group";

export type OgCard = {
  kicker?: string;
  title: string;
  subtitle?: string;
  chips?: readonly string[];
  mascot?: OgMascot;
  footer?: string;
  /** Flagship homepage layout with the crew lineup. */
  flagship?: boolean;
  /** Keep titles full-width and park the mascot in the lower-right corner. */
  mascotAlign?: "side" | "corner";
  /** Large stack mark for quieter pages such as legal. */
  showMark?: boolean;
};

const SERVICE_MASCOT: Record<string, OgMascot> = {
  websites: "otter",
  "app-development": "group",
  marketing: "fox",
  "sales-growth": "panda",
  "ai-automation": "group",
  "ai-employees": "group",
  "custom-crm": "panda",
};

export function mascotForService(slug: string): OgMascot {
  return SERVICE_MASCOT[slug] ?? "group";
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
      const [
        lilita,
        geistRegular,
        geistMedium,
        geistSemibold,
        geistBold,
        fox,
        owl,
        otter,
        panda,
        group,
      ] = await Promise.all([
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

function titleSize(title: string, flagship: boolean) {
  if (flagship) return 64;
  if (title.length > 78) return 40;
  if (title.length > 58) return 46;
  if (title.length > 36) return 54;
  return 60;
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
        <path
          d="M16 3.5 26.5 9.5 16 15.5 5.5 9.5 16 3.5Z"
          stroke={INK}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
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

function Chip({ label }: { label: string }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        background: "#ffffff",
        border: `1px solid ${RULE}`,
        borderRadius: 999,
        padding: "8px 14px",
        color: INK,
        fontFamily: "Geist",
        fontSize: 18,
        fontWeight: 600,
      }}
    >
      <div
        style={{
          width: 8,
          height: 8,
          borderRadius: 8,
          background: NEON,
          marginRight: 8,
          display: "flex",
        }}
      />
      {label}
    </div>
  );
}

function Header() {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        width: "100%",
      }}
    >
      <div style={{ display: "flex", alignItems: "center" }}>
        <LogoMark />
        <div
          style={{
            display: "flex",
            marginLeft: 14,
            fontFamily: "Geist",
            fontSize: 26,
            fontWeight: 700,
            color: INK,
            letterSpacing: "-0.03em",
          }}
        >
          FullStack Studio.
        </div>
      </div>
      <div
        style={{
          display: "flex",
          fontFamily: "Geist",
          fontSize: 16,
          fontWeight: 600,
          letterSpacing: "0.16em",
          color: "#3e7a28",
        }}
      >
        CREATE. CODE. CONNECT.
      </div>
    </div>
  );
}

function Footer({ text }: { text: string }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        width: "100%",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          background: INK,
          color: PAPER,
          borderRadius: 999,
          padding: "10px 18px",
          fontFamily: "Geist",
          fontSize: 18,
          fontWeight: 600,
        }}
      >
        <div
          style={{
            width: 8,
            height: 8,
            borderRadius: 8,
            background: NEON,
            marginRight: 10,
            display: "flex",
          }}
        />
        {text}
      </div>
      <div
        style={{
          display: "flex",
          fontFamily: "Geist",
          fontSize: 20,
          fontWeight: 600,
          color: INK,
        }}
      >
        fullstackstudiodesign.com
      </div>
    </div>
  );
}

function CardShell({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: PAPER,
        padding: "40px 48px 36px",
        position: "relative",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 10,
          background: NEON,
          display: "flex",
        }}
      />
      {children}
    </div>
  );
}

function FlagshipCard({ card, mascotSrc }: { card: OgCard; mascotSrc: string }) {
  return (
    <CardShell>
      <Header />
      <div
        style={{
          display: "flex",
          flex: 1,
          marginTop: 28,
          alignItems: "stretch",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            width: 640,
            paddingRight: 20,
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontFamily: "Lilita One",
              fontSize: 64,
              lineHeight: 0.96,
              color: FOREST,
              letterSpacing: "-0.02em",
            }}
          >
            <div style={{ display: "flex" }}>Grow your business.</div>
            <div style={{ display: "flex" }}>We&apos;ll handle the tech.</div>
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 18,
              fontFamily: "Geist",
              fontSize: 22,
              lineHeight: 1.35,
              color: BODY,
              maxWidth: 560,
            }}
          >
            {card.subtitle ??
              "Websites, mobile apps, SEO, ads and AI automations for US small businesses. One team, one monthly plan."}
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 22 }}>
            {(card.chips ?? ["Websites", "Mobile Apps", "SEO & Ads", "Automations"]).map((chip) => (
              <Chip key={chip} label={chip} />
            ))}
          </div>
        </div>
        <div
          style={{
            display: "flex",
            flex: 1,
            alignItems: "flex-end",
            justifyContent: "center",
          }}
        >
          {/* Satori/ImageResponse requires a raw img element. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mascotSrc} width={548} height={199} alt="" />
        </div>
      </div>
      <div style={{ display: "flex", marginTop: 18 }}>
        <Footer text={card.footer ?? "One Team · Flat Monthly Plan"} />
      </div>
    </CardShell>
  );
}

function PageCard({ card, mascotSrc }: { card: OgCard; mascotSrc?: string }) {
  const size = titleSize(card.title, false);
  const cornerMascot = card.mascotAlign === "corner" && Boolean(mascotSrc);
  const showSideMascot = Boolean(mascotSrc) && !cornerMascot;
  const showMark = Boolean(card.showMark) && !showSideMascot && !cornerMascot;
  const textWidth = showSideMascot || showMark ? 760 : 1100;

  return (
    <CardShell>
      <Header />
      <div
        style={{
          display: "flex",
          flex: 1,
          marginTop: 26,
          alignItems: "center",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            width: textWidth,
            paddingRight: showSideMascot || showMark ? 18 : 0,
          }}
        >
          {card.kicker ? (
            <div
              style={{
                display: "flex",
                alignSelf: "flex-start",
                background: MINT,
                color: INK,
                borderRadius: 999,
                padding: "7px 14px",
                fontFamily: "Geist",
                fontSize: 16,
                fontWeight: 700,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                marginBottom: 16,
              }}
            >
              {card.kicker}
            </div>
          ) : null}
          <div
            style={{
              display: "flex",
              fontFamily: "Lilita One",
              fontSize: size,
              lineHeight: 1.02,
              color: FOREST,
              letterSpacing: "-0.02em",
              maxWidth: cornerMascot ? 860 : textWidth,
            }}
          >
            {card.title}
          </div>
          {card.subtitle ? (
            <div
              style={{
                display: "flex",
                marginTop: 16,
                fontFamily: "Geist",
                fontSize: 24,
                lineHeight: 1.35,
                color: MUTED,
                maxWidth: showSideMascot || showMark ? 700 : cornerMascot ? 860 : 980,
              }}
            >
              {card.subtitle}
            </div>
          ) : null}
          {card.chips && card.chips.length > 0 ? (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 22 }}>
              {card.chips.map((chip) => (
                <Chip key={chip} label={chip} />
              ))}
            </div>
          ) : null}
        </div>
        {showSideMascot ? (
          <div
            style={{
              display: "flex",
              flex: 1,
              alignItems: "flex-end",
              justifyContent: "center",
              height: "100%",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={mascotSrc}
              width={card.mascot === "group" ? 420 : 268}
              height={card.mascot === "group" ? 153 : 386}
              alt=""
            />
          </div>
        ) : null}
        {showMark ? (
          <div
            style={{
              display: "flex",
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <LogoMark size={168} />
          </div>
        ) : null}
      </div>
      {cornerMascot ? (
        <div
          style={{
            position: "absolute",
            right: 48,
            bottom: 92,
            display: "flex",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mascotSrc} width={168} height={242} alt="" />
        </div>
      ) : null}
      <div style={{ display: "flex", marginTop: 16 }}>
        <Footer text={card.footer ?? "One Team · Flat Monthly Plan"} />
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
    card.flagship ? (
      <FlagshipCard card={card} mascotSrc={assets.mascots.group} />
    ) : (
      <PageCard card={card} mascotSrc={mascotSrc} />
    ),
    { ...ogSize, fonts: assets.fonts },
  );
}

export function clipOgText(text: string, max = 118) {
  const trimmed = text.trim();
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, max - 1).trimEnd()}…`;
}
