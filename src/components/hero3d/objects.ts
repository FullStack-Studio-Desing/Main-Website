import {
  BufferGeometry,
  CapsuleGeometry,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Material,
  Mesh,
  MeshPhysicalMaterial,
  Path,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector2,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { hero } from "@/data/site-copy";

export type HeroWord = (typeof hero.headlineRotations)[number];

function createMaterials() {
  const gloss = (color: string, roughness = 0.28) =>
    new MeshPhysicalMaterial({ color, roughness, clearcoat: 1, clearcoatRoughness: 0.12 });
  return {
    neon: gloss("#5fe336"),
    leaf: gloss("#26a200"),
    forest: gloss("#1d3a21"),
    white: gloss("#ffffff", 0.35),
    mint: gloss("#cdf3ba", 0.4),
    blue: gloss("#4285f4"),
    orange: gloss("#ff7a59"),
    gold: gloss("#ffc531", 0.22),
    glass: new MeshPhysicalMaterial({
      color: "#d9ffe0",
      roughness: 0.05,
      clearcoat: 1,
      transparent: true,
      opacity: 0.35,
    }),
  };
}

type Materials = ReturnType<typeof createMaterials>;
type Vec3 = [number, number, number];

const HALF_PI = Math.PI / 2;

function add(parent: Group, geometry: BufferGeometry, material: Material, at: Vec3 = [0, 0, 0], turn: Vec3 = [0, 0, 0]) {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(...at);
  mesh.rotation.set(...turn);
  parent.add(mesh);
  return mesh;
}

const slab = (w: number, h: number, d: number, r = 0.05) =>
  new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
const disc = (r: number, d: number) => new CylinderGeometry(r, r, d, 48);

function extrude(shape: Shape, depth: number, bevel = 0.04) {
  const g = new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 4,
    curveSegments: 24,
  });
  g.center();
  return g;
}

function gearShape(radius: number, teeth: number, hole: number) {
  const shape = new Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const points: [number, number][] = [
      [radius * 0.8, a - step * 0.27],
      [radius, a - step * 0.17],
      [radius, a + step * 0.17],
      [radius * 0.8, a + step * 0.27],
    ];
    points.forEach(([r, angle], j) => {
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r;
      if (i === 0 && j === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    });
  }
  shape.closePath();
  shape.holes.push(new Path().absarc(0, 0, hole, 0, Math.PI * 2, true));
  return shape;
}

/** A solid diamond layer of the studio logo, corners rounded. */
function layerShape() {
  const s = new Shape();
  const r = 0.16;
  const w = 0.62;
  s.moveTo(-w + r, -w);
  s.lineTo(w - r, -w).quadraticCurveTo(w, -w, w, -w + r);
  s.lineTo(w, w - r).quadraticCurveTo(w, w, w - r, w);
  s.lineTo(-w + r, w).quadraticCurveTo(-w, w, -w, w - r);
  s.lineTo(-w, -w + r).quadraticCurveTo(-w, -w, -w + r, -w);
  return s;
}

/** One object per rotating headline word, each about 1.7 units across. */
const builders: Record<HeroWord, (g: Group, m: Materials) => void> = {
  // The studio's stacked-layers logo.
  tech(g, m) {
    const tilted = new Group();
    tilted.rotation.set(0.62, 0, 0);
    g.add(tilted);
    [m.forest, m.leaf, m.neon].forEach((mat, i) =>
      add(tilted, extrude(layerShape(), 0.1, 0.05), mat, [0, (i - 1) * 0.42, 0], [HALF_PI, 0, Math.PI / 4]),
    );
  },
  // Browser window with a hero, cards and a cursor.
  website(g, m) {
    add(g, slab(1.8, 1.3, 0.16, 0.08), m.white);
    add(g, slab(1.8, 0.27, 0.2, 0.08), m.forest, [0, 0.53, 0.01]);
    [m.orange, m.gold, m.neon].forEach((mat, i) => add(g, new SphereGeometry(0.05, 20, 16), mat, [-0.75 + i * 0.15, 0.53, 0.12]));
    add(g, slab(0.8, 0.42, 0.1), m.neon, [-0.38, 0.1, 0.1]);
    add(g, slab(0.55, 0.1, 0.06, 0.03), m.forest, [0.42, 0.24, 0.1]);
    add(g, slab(0.55, 0.1, 0.06, 0.03), m.mint, [0.42, 0.06, 0.1]);
    [-0.53, 0, 0.53].forEach((x, i) => add(g, slab(0.44, 0.34, 0.08), i === 1 ? m.leaf : m.mint, [x, -0.38, 0.1]));
    const cursor = new Shape();
    cursor.moveTo(0, 0);
    cursor.lineTo(0, -0.5).lineTo(0.12, -0.39).lineTo(0.21, -0.58).lineTo(0.3, -0.54).lineTo(0.22, -0.35).lineTo(0.37, -0.34);
    cursor.closePath();
    add(g, extrude(cursor, 0.06, 0.025), m.forest, [0.72, -0.42, 0.36]);
  },
  // Megaphone.
  marketing(g, m) {
    const horn = new Group();
    horn.rotation.z = 0.32;
    g.add(horn);
    const profile = [0.2, 0.24, 0.32, 0.46, 0.66].map((r, i) => new Vector2(r, i * 0.25));
    const inner = [...profile].reverse().map((p) => new Vector2(p.x - 0.05, p.y));
    add(horn, new LatheGeometry([...profile, ...inner], 48), m.neon, [-0.2, 0, 0], [0, 0, -HALF_PI]);
    add(horn, new TorusGeometry(0.64, 0.06, 16, 48), m.forest, [0.8, 0, 0], [0, HALF_PI, 0]);
    add(horn, new CylinderGeometry(0.24, 0.24, 0.42, 40), m.forest, [-0.38, 0, 0], [0, 0, HALF_PI]);
    add(horn, new SphereGeometry(0.17, 24, 20), m.white, [0.42, 0, 0]);
    add(horn, slab(0.2, 0.58, 0.2, 0.08), m.leaf, [-0.32, -0.42, 0], [0, 0, -0.2]);
  },
  // Pencil.
  design(g, m) {
    const pencil = new Group();
    pencil.rotation.z = -0.7;
    g.add(pencil);
    add(pencil, new CylinderGeometry(0.22, 0.22, 1.1, 6), m.neon, [0, 0.1, 0]);
    add(pencil, new CylinderGeometry(0.23, 0.23, 0.16, 32), m.white, [0, 0.72, 0]);
    add(pencil, new CapsuleGeometry(0.2, 0.12, 8, 32), m.orange, [0, 0.86, 0]);
    add(pencil, new ConeGeometry(0.22, 0.42, 6), m.gold, [0, -0.66, 0], [Math.PI, 0, 0]);
    add(pencil, new ConeGeometry(0.09, 0.17, 24), m.forest, [0, -0.81, 0], [Math.PI, 0, 0]);
  },
  // Two meshing gears; the scene keeps them turning.
  automation(g, m) {
    const big = add(g, extrude(gearShape(0.62, 10, 0.24), 0.2), m.neon, [-0.24, 0.14, 0]);
    const small = add(g, extrude(gearShape(0.42, 7, 0.15), 0.2), m.forest, [0.6, -0.36, 0.02], [0, 0, 0.2]);
    big.userData.spin = 0.7;
    small.userData.spin = -1;
  },
  // Contact card.
  CRM(g, m) {
    add(g, slab(1.7, 1.14, 0.14, 0.1), m.white);
    add(g, slab(0.14, 1.14, 0.18, 0.06), m.orange, [-0.8, 0, 0]);
    add(g, new SphereGeometry(0.17, 28, 22), m.orange, [-0.38, 0.2, 0.12]);
    const body = add(g, new SphereGeometry(0.29, 28, 16, 0, Math.PI * 2, 0, HALF_PI), m.orange, [-0.38, -0.24, 0.08]);
    body.scale.z = 0.6;
    add(g, slab(0.72, 0.13, 0.08, 0.04), m.forest, [0.34, 0.24, 0.09]);
    add(g, slab(0.72, 0.09, 0.08, 0.04), m.mint, [0.34, 0.02, 0.09]);
    add(g, slab(0.5, 0.09, 0.08, 0.04), m.mint, [0.23, -0.16, 0.09]);
    add(g, disc(0.24, 0.12), m.neon, [0.76, -0.5, 0.16], [HALF_PI, 0, 0]);
    add(g, slab(0.09, 0.2, 0.06, 0.02), m.forest, [0.8, -0.49, 0.24], [0, 0, -0.7]);
    add(g, slab(0.08, 0.13, 0.06, 0.02), m.forest, [0.69, -0.52, 0.24], [0, 0, 0.8]);
  },
  // Funnel with leads dropping in.
  "sales funnel"(g, m) {
    const tilted = new Group();
    tilted.rotation.x = 0.35;
    g.add(tilted);
    const outer = [
      [0.13, -0.78],
      [0.15, -0.3],
      [0.72, 0.28],
      [0.74, 0.36],
      [0.66, 0.36],
      [0.1, -0.28],
      [0.08, -0.78],
    ].map(([x, y]) => new Vector2(x, y));
    add(tilted, new LatheGeometry(outer, 56), m.neon);
    add(tilted, new TorusGeometry(0.71, 0.06, 16, 56), m.forest, [0, 0.36, 0], [HALF_PI, 0, 0]);
    add(tilted, new SphereGeometry(0.19, 28, 22), m.blue, [-0.24, 0.52, 0]);
    add(tilted, new SphereGeometry(0.16, 28, 22), m.orange, [0.2, 0.48, 0.12]);
    add(tilted, new SphereGeometry(0.13, 28, 22), m.white, [0.06, 0.84, 0]);
    add(tilted, new SphereGeometry(0.12, 28, 22), m.gold, [0, -0.96, 0]);
  },
  // Target with an arrow in the bullseye.
  ads(g, m) {
    [
      [0.8, 0.14, m.forest],
      [0.6, 0.2, m.white],
      [0.4, 0.26, m.neon],
      [0.18, 0.32, m.forest],
    ].forEach(([r, d, mat]) => add(g, disc(r as number, d as number), mat as Material, [0, 0, 0], [HALF_PI, 0, 0]));
    const arrow = new Group();
    arrow.position.set(0.02, 0.02, 0.14);
    arrow.rotation.set(1.05, 0, -0.75);
    g.add(arrow);
    add(arrow, new CylinderGeometry(0.035, 0.035, 1.1, 16), m.gold, [0, 0.55, 0]);
    [0, HALF_PI].forEach((turn) => add(arrow, slab(0.32, 0.3, 0.04, 0.02), m.orange, [0, 1, 0], [0, turn, 0]));
  },
  // Magnifier.
  SEO(g, m) {
    const glass = new Group();
    glass.rotation.z = 0.75;
    glass.position.set(-0.12, 0.14, 0);
    g.add(glass);
    add(glass, new TorusGeometry(0.52, 0.1, 20, 56), m.neon);
    add(glass, disc(0.48, 0.05), m.glass, [0, 0, 0], [HALF_PI, 0, 0]);
    add(glass, new CylinderGeometry(0.07, 0.07, 0.24, 24), m.white, [0, -0.7, 0]);
    add(glass, new CapsuleGeometry(0.12, 0.42, 8, 28), m.forest, [0, -1, 0]);
    [0.2, 0.32, 0.46].forEach((h, i) =>
      add(g, slab(0.13, h, 0.13, 0.04), i === 2 ? m.leaf : m.blue, [-0.32 + i * 0.2, h / 2 - 0.1, -0.1]),
    );
  },
  // Card and coins.
  billing(g, m) {
    const card = new Group();
    card.rotation.z = 0.14;
    card.position.set(0, 0.14, 0);
    g.add(card);
    add(card, slab(1.66, 1.02, 0.09, 0.044), m.forest);
    add(card, slab(1.66, 0.2, 0.1, 0.03), m.neon, [0, 0.24, 0.005]);
    add(card, slab(0.28, 0.2, 0.04, 0.02), m.gold, [-0.55, -0.08, 0.05]);
    add(card, slab(0.6, 0.07, 0.04, 0.02), m.white, [-0.39, -0.34, 0.05]);
    [0, 1, 2].forEach((i) => add(g, disc(0.3, 0.1), i === 1 ? m.neon : m.gold, [0.52, -0.66 + i * 0.125, 0.4], [0.28, 0, 0]));
  },
  // Bars and a trend arrow.
  reports(g, m) {
    add(g, slab(1.7, 0.13, 0.5, 0.06), m.forest, [0, -0.7, 0]);
    [0.42, 0.66, 0.92, 1.26].forEach((h, i) =>
      add(g, slab(0.28, h, 0.28, 0.07), [m.mint, m.white, m.leaf, m.neon][i], [-0.6 + i * 0.4, -0.63 + h / 2, 0]),
    );
    const arrow = new Group();
    arrow.position.set(-0.22, 0.4, 0.2);
    arrow.rotation.z = -0.95;
    g.add(arrow);
    add(arrow, new CapsuleGeometry(0.055, 0.86, 8, 20), m.orange);
    add(arrow, new ConeGeometry(0.16, 0.26, 28), m.orange, [0, 0.58, 0]);
  },
  // Dumbbell: we do the heavy lifting.
  "hard part"(g, m) {
    const bar = new Group();
    bar.rotation.z = 0.35;
    g.add(bar);
    const turn: Vec3 = [0, 0, HALF_PI];
    add(bar, new CylinderGeometry(0.09, 0.09, 1.7, 28), m.white, [0, 0, 0], turn);
    [-1, 1].forEach((side) => {
      add(bar, slab(0.22, 1, 1, 0.1), m.forest, [side * 0.46, 0, 0]);
      add(bar, slab(0.2, 0.74, 0.74, 0.09), m.neon, [side * 0.68, 0, 0]);
    });
  },
};

export function createObjects(words: readonly HeroWord[]) {
  const materials = createMaterials();
  const objects = words.map((word) => {
    const group = new Group();
    builders[word](group, materials);
    return group;
  });
  return { objects, materials: Object.values(materials) as Material[] };
}
