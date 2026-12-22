import {
  Group,
  LinearFilter,
  Material,
  MathUtils,
  Mesh,
  NeutralToneMapping,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  Vector2,
  WebGLRenderer,
  DirectionalLight,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { createObjects, type HeroWord } from "./objects";

/**
 * The homepage hero scene: the crew as 3D reliefs that look at the cursor,
 * and a ring of glossy objects, one per rotating headline word. The ring turns
 * so the object for the current word arrives front and centre.
 *
 * One world unit is 100 CSS pixels at z = 0, so the layout is written in
 * pixels and lines up with the copy above it. Textures come from
 * scripts/hero-crew-assets.py.
 */

const UNIT = 100;
const FOV = 34;
/** How far the crew's reliefs stick out, as a fraction of their size. */
const RELIEF = 0.17;

type Member = {
  id: string;
  /** Centre of the head and its lowest point, as a fraction of the image. */
  neck: [number, number];
  /** Position in a wide row and in a phone group photo: x, y (in crew sizes), z. */
  row: [number, number, number];
  group: [number, number, number];
};

const CREW: Member[] = [
  { id: "fox", neck: [0.51, 0.34], row: [-0.67, 0, -0.5], group: [-0.36, 0.25, -1.6] },
  { id: "panda", neck: [0.51, 0.34], row: [0.67, 0, -0.5], group: [0.36, 0.25, -1.6] },
  { id: "owl", neck: [0.5, 0.36], row: [-0.225, 0, 0], group: [-0.235, 0, 0] },
  { id: "otter", neck: [0.505, 0.33], row: [0.225, 0, 0], group: [0.235, 0, 0] },
];

const vertexShader = /* glsl */ `
  uniform sampler2D depthMap;
  uniform vec2 neck;
  uniform vec2 look;
  uniform vec2 lean;
  uniform float breath;
  varying vec2 vUv;

  mat3 turn(vec2 a) {
    vec2 s = sin(a), c = cos(a);
    return mat3(c.x, 0., -s.x, 0., 1., 0., s.x, 0., c.x) * mat3(1., 0., 0., 0., c.y, s.y, 0., -s.y, c.y);
  }

  void main() {
    vUv = uv;
    vec3 p = vec3(position.xy, texture2D(depthMap, uv).r * ${RELIEF.toFixed(2)});
    float head = smoothstep(neck.y - 0.05, neck.y + 0.06, p.y);
    vec3 pivot = vec3(neck.x, neck.y, 0.05);
    p = mix(p, turn(look) * (p - pivot) + pivot, head);
    p.y += breath * smoothstep(-0.2, 0.2, p.y);
    p = turn(lean) * p;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D map;
  varying vec2 vUv;
  void main() {
    gl_FragColor = texture2D(map, vUv);
    if (gl_FragColor.a < 0.03) discard;
    #include <colorspace_fragment>
  }
`;

/** Damped spring, stepped at a fixed rate so slow frames can't blow it up. */
class Spring {
  velocity = 0;
  target: number;
  constructor(
    public value: number,
    private stiffness: number,
    private damping: number,
  ) {
    this.target = value;
  }
  step(dt: number) {
    for (let left = dt; left > 0; left -= 1 / 120) {
      const h = Math.min(left, 1 / 120);
      this.velocity += ((this.target - this.value) * this.stiffness - this.velocity * this.damping) * h;
      this.value += this.velocity * h;
    }
    return this.value;
  }
}

export type HeroScene = {
  /** Bring the object for this word to the front. */
  setWord: (index: number) => void;
  dispose: () => void;
};

export async function createHeroScene({
  canvas,
  words,
  still,
  copyBottom,
}: {
  canvas: HTMLCanvasElement;
  words: readonly HeroWord[];
  /** Reduced motion: draw finished frames only, no animation. */
  still: boolean;
  /** Pixels from the top of the canvas to the end of the hero copy. */
  copyBottom: () => number;
}): Promise<HeroScene> {
  const loader = new TextureLoader();
  const load = (url: string) => loader.loadAsync(url);
  const textures = await Promise.all(
    CREW.map((c) => Promise.all([load(`/hero/${c.id}.webp`), load(`/hero/${c.id}-depth.webp`)])),
  );

  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = NeutralToneMapping;
  let pixelRatio = Math.min(window.devicePixelRatio, 2);

  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 1, 100);
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.03);
  room.dispose();
  pmrem.dispose();
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.85;
  const sun = new DirectionalLight("#ffffff", 1.6);
  sun.position.set(-4, 8, 9);
  scene.add(sun);

  const plane = new PlaneGeometry(1, 1, 110, 110);
  const crew = CREW.map((member, i) => {
    const [map, depthMap] = textures[i] as [Texture, Texture];
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 4;
    depthMap.generateMipmaps = false;
    depthMap.minFilter = LinearFilter;
    const material = new ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: true,
      uniforms: {
        map: { value: map },
        depthMap: { value: depthMap },
        neck: { value: new Vector2(member.neck[0] - 0.5, 0.5 - member.neck[1]) },
        look: { value: new Vector2() },
        lean: { value: new Vector2() },
        breath: { value: 0 },
      },
    });
    const mesh = new Mesh(plane, material);
    mesh.frustumCulled = false;
    // Back row first, so the front row's soft edges blend over it.
    mesh.renderOrder = i;
    scene.add(mesh);
    return {
      member,
      mesh,
      uniforms: material.uniforms,
      rise: new Spring(still ? 1 : 0, 70, 11),
      yaw: new Spring(0, 60, 13),
      pitch: new Spring(0, 60, 13),
      delay: 0.1 + [0.12, 0.3, 0, 0.2][i],
    };
  });

  const { objects, materials } = createObjects(words);
  const ring = objects.map((object, i) => {
    const holder = new Group();
    holder.add(object);
    scene.add(holder);
    return { holder, object, angle: (i / words.length) * Math.PI * 2, front: new Spring(i === 0 ? 1 : 0, 60, 11) };
  });
  const spinning: Mesh[] = [];
  objects.forEach((o) => o.traverse((n) => n.userData.spin && spinning.push(n as Mesh)));

  const step = (Math.PI * 2) / words.length;
  const turn = new Spring(still ? 0 : 1.6, 38, 9.5);
  turn.target = 0;
  const open = new Spring(still ? 1 : 0, 34, 8.5);
  open.target = 1;
  let active = 0;

  // Layout, in pixels.
  let width = 1;
  let height = 1;
  let distance = 1;
  let size = 1;
  let crewY = 0;
  let phone = false;
  let backY = 0;
  let frontY = 0;
  let radius = 0;
  let objectSize = 0;

  function layout() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    distance = height / UNIT / (2 * Math.tan(MathUtils.degToRad(FOV / 2)));
    camera.aspect = width / height;
    camera.position.z = distance;
    camera.updateProjectionMatrix();

    const top = copyBottom();
    const room = height - top;
    phone = width / room < 1.7;
    size = phone ? Math.min(width * 1.04, room * 1.25) : Math.min(width * 0.52, room * 2.1, 1040);
    const gap = 18;
    // Ears start about 4% down the image; the phone's back row stands higher.
    crewY = top + gap + size * (0.46 + (phone ? 0.27 : 0));
    backY = top + gap + size * 0.12;
    // Short windows get smaller objects, so the front one is never cut off.
    objectSize = phone ? size * 0.1 : Math.min(size, room * 1.7) * 0.088;
    frontY = height - (phone ? size * 0.27 : objectSize * 1.95);
    radius = phone ? width * 0.42 : Math.min(width * 0.45, size * 0.92);
  }

  /** Put an object at a screen position (pixels) at a given depth. */
  function place(target: Group | Mesh, x: number, y: number, z: number) {
    const k = (distance - z) / distance / UNIT;
    target.position.set((x - width / 2) * k, (height / 2 - y) * k, z);
  }

  const pointer = { x: 0, y: 0, at: -Infinity };
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const box = canvas.getBoundingClientRect();
    pointer.x = e.clientX - box.left;
    pointer.y = e.clientY - box.top;
    pointer.at = performance.now();
  };

  let time = 0;
  function draw(dt: number) {
    time += dt;
    const scroll = still ? 0 : MathUtils.clamp(-canvas.getBoundingClientRect().top / height, 0, 1);
    const following = !still && performance.now() - pointer.at < 4000;
    turn.step(dt);
    open.step(dt);

    crew.forEach((c, i) => {
      if (time > c.delay) c.rise.target = 1;
      const rise = c.rise.step(dt);
      const [x, y, z] = phone ? c.member.group : c.member.row;
      const px = width / 2 + x * size;
      const headY = crewY - (y + 0.3) * size;
      // Follow the cursor; otherwise glance at the object in front.
      const lookX = following ? pointer.x : width / 2 + Math.sin(time * 0.5 + i) * width * 0.16;
      const lookY = following ? pointer.y : frontY - size * 0.25 + Math.sin(time * 0.7 + i * 2) * 40;
      c.yaw.target = still ? 0 : MathUtils.clamp(((lookX - px) / Math.max(width, 700)) * 1.05, -0.38, 0.38);
      c.pitch.target = still ? 0 : MathUtils.clamp(((lookY - headY) / Math.max(height, 700)) * 0.75, -0.26, 0.24);
      const yaw = c.yaw.step(dt);
      const pitch = c.pitch.step(dt);
      c.uniforms.look.value.set(yaw * 0.8, pitch);
      c.uniforms.lean.value.set(yaw * 0.3, pitch * 0.15);
      c.uniforms.breath.value = still ? 0 : Math.sin(time * 1.7 + i * 1.3) * 0.003;
      const s = size / UNIT;
      c.mesh.scale.set(s, s, s);
      c.mesh.position.set(x * s, (height / 2 - crewY) / UNIT + y * s - (1 - rise) * s * 0.8, z);
    });

    const base = objectSize / UNIT;
    ring.forEach((item, i) => {
      const angle = item.angle + turn.value;
      const near = (1 + Math.cos(angle)) / 2;
      item.front.target = i === active ? 1 : 0;
      const front = item.front.step(dt);
      const spread = open.value * (1 + scroll * 0.25);
      const bob = still ? 0 : Math.sin(time * 1.3 + i * 1.9) * 7;
      place(
        item.holder,
        width / 2 + Math.sin(angle) * radius * spread,
        MathUtils.lerp(backY, frontY, near) + bob - scroll * near * 90,
        MathUtils.lerp(-2.6, 3.4, near),
      );
      item.holder.scale.setScalar(Math.max(0.001, base * open.value * (0.85 + front * 0.6)));
      const tilt = following ? ((pointer.x / width) * 2 - 1) * 0.35 : 0;
      item.object.rotation.set(
        0.12 + (still ? 0 : Math.sin(time * 0.9 + i) * 0.1),
        // Arriving at the front adds one full spin.
        -0.35 + (still ? 0 : Math.sin(time * 0.8 + i * 2.1) * 0.35) + tilt + front * Math.PI * 2,
        0,
      );
    });
    spinning.forEach((m) => (m.rotation.z += dt * m.userData.spin));
    renderer.render(scene, camera);
  }

  // Animate only while the hero is on screen and the tab is visible.
  let frame = 0;
  let last = 0;
  let onScreen = true;
  let slow = 0;
  let counted = 0;
  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    const elapsed = last ? (now - last) / 1000 : 1 / 60;
    last = now;
    draw(Math.min(elapsed, 0.05));
    // Slower devices get fewer pixels instead of a choppy scene.
    if (pixelRatio > 1 && time > 1.5) {
      counted++;
      if (elapsed > 1 / 40) slow++;
      if (counted === 60) {
        if (slow > 30) {
          pixelRatio = Math.max(1, pixelRatio - 0.5);
          layout();
        }
        counted = slow = 0;
      }
    }
  }
  function update() {
    cancelAnimationFrame(frame);
    last = 0;
    if (still) draw(0);
    else if (onScreen && !document.hidden) frame = requestAnimationFrame(tick);
  }

  const resize = new ResizeObserver(() => {
    layout();
    // Resizing clears the canvas, so redraw in the same frame.
    draw(0);
  });
  resize.observe(canvas);
  const visible = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    update();
  });
  visible.observe(canvas);
  document.addEventListener("visibilitychange", update);
  window.addEventListener("pointermove", onPointer, { passive: true });
  layout();
  update();

  return {
    setWord(index) {
      if (index === active) return;
      const ahead = (index - active + words.length) % words.length;
      active = index;
      turn.target -= ahead * step;
    },
    dispose() {
      cancelAnimationFrame(frame);
      resize.disconnect();
      visible.disconnect();
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener("pointermove", onPointer);
      scene.traverse((n) => {
        if (n instanceof Mesh) n.geometry.dispose();
      });
      crew.forEach((c) => (c.mesh.material as Material).dispose());
      materials.forEach((m) => m.dispose());
      textures.flat().forEach((t) => t.dispose());
      environment.dispose();
      renderer.dispose();
    },
  };
}
