import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { HEIGHT, createCharacter } from "./character";
import { sceneState } from "./scene-state";

type Pose = [number, number, number, number, number, number];
// right shoulder z, x, right elbow z, left shoulder z, x, left elbow z
const WAVE: Pose = [-0.95, 0, -1.75, 0.2, 0, -0.12];
const REST: Pose = [-0.24, 0, 0.1, 0.78, 0, -1.75]; // left hand on the hip
const WALK: Pose = [-0.16, 0, 0.25, 0.16, 0, -0.25];
const POINT: Pose = [-0.24, 0, 0.1, 1.5, 0, 0.3]; // left arm out, towards the data

const smooth = THREE.MathUtils.smoothstep;
const mix = THREE.MathUtils.lerp;

/** Canvas size around the figure, as shares of his height: room to hop, wave and point. */
const FRAME = { height: 1.22, width: 1.12, below: 0.05 };
/** The walk from hero to story: top speed in walks per second, and strides per walk. */
const WALK_SPEED = 0.9;
const STRIDES = 2.4;

/**
 * Draws one character on a small canvas that lives inside the page, so the browser
 * scrolls him natively. He stands in a `[data-avatar]` slot, and walks from the hero
 * to the data story: scrolling sets where he is going, time sets how he gets there.
 */
export function mountCharacter(still: boolean) {
  const canvas = document.createElement("canvas");
  canvas.className = "hp-avatar";
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, {
    position: "absolute",
    left: "0",
    top: "0",
    zIndex: "5",
    maxWidth: "none",
    pointerEvents: "none",
    willChange: "transform",
  });
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.toneMapping = THREE.NeutralToneMapping;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = environment;
  scene.environmentIntensity = 0.75;
  const key = new THREE.DirectionalLight("#fff3e6", 2.1);
  key.position.set(-3, 3, 9);
  const rim = new THREE.DirectionalLight("#bcd9ff", 2);
  rim.position.set(5, 3, -4);
  scene.add(key, rim);

  const camera = new THREE.PerspectiveCamera(16, FRAME.width / FRAME.height, 0.1, 100);
  const frameHeight = HEIGHT * FRAME.height;
  camera.position.set(
    0,
    frameHeight / 2 - HEIGHT * FRAME.below,
    frameHeight / (2 * Math.tan(THREE.MathUtils.degToRad(8))),
  );

  const figure = createCharacter();
  scene.add(figure.group);

  const find = (name: string) => document.querySelector<HTMLElement>(`[data-avatar="${name}"]`);
  const bust = find("bust");
  const hero = find("hero");
  const stage = find("stage");
  const contact = find("contact");
  const pin = stage?.parentElement;
  const story = pin?.parentElement;
  const look = { x: 0, y: 0, tx: 0, ty: 0 };
  const pose = [...WAVE] as Pose;
  let nextBlink = 2500;
  let frame = 0;
  let arrivedAt = "";
  let arrived = 0;
  let last = 0;

  // Where he stands: feet position and height, measured once per layout.
  type Spot = { x: number; y: number; h: number };
  let host: HTMLElement | null = null;
  let size = 0;
  let from: Spot = { x: 0, y: 0, h: 1 };
  let to: Spot = from;
  let heroHeight = 1;

  /** Progress of the walk (0 hero, 1 story), its speed, and the phase of his legs. */
  const walk = { at: 0, speed: 0, phase: 0, pace: 0 };

  const spot = (slot: HTMLElement, x: number, y: number): Spot => {
    const box = slot.getBoundingClientRect();
    return { x: box.left + box.width / 2 - x, y: box.bottom - y, h: box.height };
  };

  const measure = () => {
    if (!host) return;
    const box = host.getBoundingClientRect();
    if (host === pin && hero && stage && story) {
      const top = story.getBoundingClientRect().top;
      from = spot(hero, box.left, top); // the hero, seen from the story before it pins
      to = spot(stage, box.left, box.top);
      heroHeight = top - hero.closest("section")!.getBoundingClientRect().top;
    } else {
      from = to = { x: host.offsetWidth / 2, y: host.offsetHeight, h: host.offsetHeight };
    }
    const next = Math.round(Math.max(from.h, to.h));
    if (next === size || next === 0) return;
    size = next;
    const height = size * FRAME.height;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2.5, 1700 / height));
    renderer.setSize(size * FRAME.width, height);
    canvas.style.transformOrigin = `50% ${size * (FRAME.height - FRAME.below)}px`;
  };

  const draw = (now: number) => {
    const delta = Math.min((now - last) / 1000, 0.05);
    last = now;
    const view = window.innerHeight;
    const nearContact = !!contact && contact.getBoundingClientRect().top < view * 1.25;
    const next = bust ?? (nearContact ? contact : pin) ?? null;
    if (!next) return;

    let goingTo = 0;
    if (next === pin && story) {
      const box = story.getBoundingClientRect();
      goingTo = still
        ? Number(box.top < view * 0.45)
        : smooth(1 - box.top / heroHeight, 0.08, 0.92);
      if (host === pin && box.bottom < 0) return;
    }
    if (host !== next) {
      host = next;
      host.append(canvas);
      measure();
      walk.at = goingTo;
      walk.speed = 0;
    }

    if (still) {
      walk.at = goingTo;
    } else {
      const want = Math.min(Math.max((goingTo - walk.at) * 6, -WALK_SPEED), WALK_SPEED);
      walk.speed += (want - walk.speed) * (1 - Math.exp(-12 * delta));
      walk.at = Math.min(Math.max(walk.at + walk.speed * delta, 0), 1);
      const moving = Math.abs(walk.speed) > 0.03;
      walk.pace += (Number(moving) - walk.pace) * (1 - Math.exp(-9 * delta));
      // Legs keep a steady minimum rhythm, so slow scrolling never looks like sliding.
      walk.phase += Math.max(Math.abs(walk.speed) * STRIDES, 1 * walk.pace) * delta * Math.PI * 2;
    }

    const x = mix(from.x, to.x, walk.at);
    const y = mix(from.y, to.y, walk.at);
    const scale = mix(from.h, to.h, walk.at) / size;
    canvas.style.transform =
      `translate3d(${x - (size * FRAME.width) / 2}px, ${y - size * (FRAME.height - FRAME.below)}px, 0) scale(${scale})`;

    const standing = host !== pin;
    const { group, head, torso, eyes, legs, right, left } = figure;
    const hop = (now - sceneState.hop) / 600;
    group.position.y = !still && hop < 1 ? Math.sin(hop * Math.PI) * 0.16 : 0;

    const t = still ? 0 : now / 1000;
    const ease = 1 - Math.exp(-7 * delta);
    look.x += (look.tx - look.x) * ease;
    look.y += (look.ty - look.y) * ease;

    const pace = standing || still ? 0 : walk.pace;
    const stride = Math.sin(walk.phase) * pace;
    const facing = standing ? 0 : mix(-0.18, 0.3, walk.at);
    const heading = Math.sign((to.x - from.x) * walk.speed) || -1;
    const turn = mix(facing + look.x * 0.15, heading * 1.15, pace);
    group.rotation.y = still ? facing : mix(group.rotation.y, turn, 1 - Math.exp(-10 * delta));
    group.position.y += Math.abs(Math.cos(walk.phase)) * pace * 0.03;
    legs[0].rotation.x = stride * 0.6;
    legs[1].rotation.x = -stride * 0.6;

    // He waves when he arrives and when clicked, then rests.
    const place = standing ? "standing" : pace > 0.4 ? "walk" : walk.at < 0.5 ? "hero" : "stage";
    if (place !== arrivedAt) {
      arrivedAt = place;
      arrived = now;
    }
    const waving =
      place !== "stage" && place !== "walk" && (still || now - arrived < 4800 || now - sceneState.hop < 3200);
    const goal = waving ? WAVE : place === "walk" ? WALK : place === "stage" && sceneState.step < 3 ? POINT : REST;
    for (let i = 0; i < pose.length; i++) pose[i] = still ? goal[i] : mix(pose[i], goal[i], ease);
    const wag = waving ? Math.sin(t * 7) * 0.2 : 0;
    right[0].rotation.set(pose[1] - stride * 0.7, 0, pose[0]);
    right[1].rotation.z = pose[2] + wag;
    left[0].rotation.set(pose[4] + stride * 0.7, 0, pose[3]);
    left[1].rotation.z = pose[5];

    const breath = Math.sin(t * 1.8);
    torso.position.y = breath * 0.006;
    torso.rotation.z = Math.sin(t * 0.9) * 0.012;
    head.rotation.set(look.y * 0.22, look.x * 0.45, Math.sin(t * 0.9 + 0.6) * 0.03);
    if (now > nextBlink) nextBlink = now + 2400 + Math.random() * 2800;
    const untilBlink = nextBlink - now;
    eyes.scale.y = !still && untilBlink < 150 ? 0.12 : 1;

    renderer.render(scene, camera);
  };

  const loop = (now: number) => {
    draw(now);
    frame = requestAnimationFrame(loop);
  };
  const once = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(draw);
  };
  const onMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    look.tx = (event.clientX / window.innerWidth - 0.5) * 2;
    look.ty = (event.clientY / window.innerHeight - 0.45) * 2;
  };

  // Slots change size with the layout, not with a phone's address bar.
  const observer = new ResizeObserver(() => {
    measure();
    if (still) once();
  });
  [bust, hero, stage, contact, pin].forEach((el) => el && observer.observe(el));
  if (still) {
    once();
    window.addEventListener("scroll", once, { passive: true });
  } else {
    frame = requestAnimationFrame(loop);
    window.addEventListener("pointermove", onMove, { passive: true });
  }

  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    window.removeEventListener("scroll", once);
    window.removeEventListener("pointermove", onMove);
    figure.dispose();
    environment.dispose();
    pmrem.dispose();
    renderer.dispose();
    canvas.remove();
  };
}
