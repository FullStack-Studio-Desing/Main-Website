import { mediaUrl } from "@/lib/media";
/**
 * The mascot crew. Every still is 1024x1024, full body, on pure white, so it
 * melts into white sections. Extra poses live in `crewPoses` below. Add new characters here; components look them up
 * by id (`crew.fox`).
 */

export type CrewMember = {
  id: string;
  /** Playful display name, not a real staff member. */
  name: string;
  image: string;
  width: number;
  height: number;
  /** Hoodie colour, used for accents next to the character. */
  accent: string;
  alt: string;
};

export const crew = {
  fox: {
    id: "fox",
    name: "Fox",
    image: mediaUrl("/images/crew/fox-google.jpg"),
    width: 1024,
    height: 1024,
    accent: "#4285F4",
    alt: "Fox mascot in a blue Google hoodie",
  },
  owl: {
    id: "owl",
    name: "Owl",
    image: mediaUrl("/images/crew/owl-meta.jpg"),
    width: 1024,
    height: 1024,
    accent: "#0866FF",
    alt: "Owl mascot in a white Meta hoodie",
  },
  otter: {
    id: "otter",
    name: "Otter",
    image: mediaUrl("/images/crew/otter-web.jpg"),
    width: 1024,
    height: 1024,
    accent: "#2E7D32",
    alt: "Otter mascot in a green hoodie with a code symbol",
  },
  panda: {
    id: "panda",
    name: "Red Panda",
    image: mediaUrl("/images/crew/panda-hubspot.jpg"),
    width: 1024,
    height: 1024,
    accent: "#FF7A59",
    alt: "Red panda mascot in an orange HubSpot hoodie",
  },
} as const satisfies Record<string, CrewMember>;

export type CrewId = keyof typeof crew;

/**
 * Extra poses, so the same character doesn't stand the same way everywhere.
 * 1024x1024 WebP with a transparent background (no blend needed on any chapter).
 * Use with `<CrewMascot character="fox" pose="fox-tablet" />`.
 */
export const crewPoses = {
  "fox-tablet": {
    character: "fox",
    image: mediaUrl("/images/crew/fox-tablet.webp"),
    alt: "Fox mascot presenting a Google Analytics report on a tablet",
  },
  "fox-laptop": {
    character: "fox",
    image: mediaUrl("/images/crew/fox-laptop.webp"),
    alt: "Fox mascot working on a laptop",
  },
  "owl-phone": {
    character: "owl",
    image: mediaUrl("/images/crew/owl-phone.webp"),
    alt: "Owl mascot scrolling on a phone",
  },
  "otter-desk": {
    character: "otter",
    image: mediaUrl("/images/crew/otter-desk.webp"),
    alt: "Otter mascot thinking at a desk with code on a laptop",
  },
  "panda-phone": {
    character: "panda",
    image: mediaUrl("/images/crew/panda-phone.webp"),
    alt: "Red panda mascot with headphones on, holding a phone",
  },
} as const satisfies Record<string, { character: CrewId; image: string; alt: string }>;

export type CrewPoseId = keyof typeof crewPoses;

/** Ids in lineup order (matches the group poster, left to right). */
export const crewIds = Object.keys(crew) as CrewId[];

/** The whole crew standing in a row: still poster plus the hero clip. */
export const crewGroup = {
  /** 1600x880, white background, characters in the lower half. */
  poster: mediaUrl("/images/hero-crew-poster.jpg"),
  posterWidth: 1600,
  posterHeight: 880,
  video: mediaUrl("/videos/hero-crew.mp4?v=2"),
  alt: "The crew: fox, owl, otter and red panda mascots standing in a row",
} as const;
