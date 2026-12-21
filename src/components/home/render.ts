import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { HEIGHT, createCharacter } from "./character";
import { sceneState } from "./scene-state";

type Pose = [number, number, number, number, number, number];
// right shoulder z, x, right elbow z, left shoulder z, x, left elbow z
const WAVE: Pose = [-0.95, 0, -1.75, 0.2, 0, -0.12];
const REST: Pose = [-0.24, 0, 0.1, 0.78, 0, -1.75]; // left hand on the hip
const STAND: Pose = [-0.24, 0, 0.1, 0.24, 0, -0.1];

const smooth = THREE.MathUtils.smoothstep;
const mix = THREE.MathUtils.lerp;

/**
 * Draws one character on a page-wide canvas. It stands in whichever `[data-avatar]`
 * slot is on screen (or the `bust` slot on other pages), and drops from the hero slot into the scanner as the hero leaves.
 */
export function mountCharacter(canvas: HTMLCanvasElement, still: boolean) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.localClippingEnabled = true;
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

  const camera = new THREE.PerspectiveCamera(16, 1, 0.1, 100);
  camera.position.z = 20;
  const viewHeight = 2 * 20 * Math.tan(THREE.MathUtils.degToRad(8));

  const figure = createCharacter();
  scene.add(figure.group);

  const ringGeometry = new THREE.TorusGeometry(0.5, 0.006, 8, 90);
  const ringMaterial = new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false });
  const ring = new THREE.Mesh(ringGeometry, ringMaterial);
  ring.rotation.x = Math.PI / 2;
  scene.add(ring);

  const slot = (name: string) =>
    document.querySelector<HTMLElement>(`[data-avatar="${name}"]`)?.getBoundingClientRect();
  const look = { x: 0, y: 0, tx: 0, ty: 0 };
  const pose = [...WAVE] as Pose;
  let nextBlink = 2500;
  let frame = 0;
  let arrivedAt = "";
  let arrived = 0;
  let last = 0;
  let width = 0;
  let height = 0;

  const resize = () => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };

  const draw = (now: number) => {
    const delta = Math.min((now - last) / 1000, 0.05);
    last = now;
    const hero = slot("hero");
    const stage = slot("stage");
    const contact = slot("contact");
    const bust = slot("bust");
    const standing = bust ?? (contact && contact.top < height ? contact : undefined);
    if (!standing && (!hero || !stage)) return;

    const lift = still ? Number(!!stage && stage.top < height * 0.45) : sceneState.lift;
    const scan = still ? 0.5 : sceneState.scan;
    const visible = !!standing || (hero && hero.bottom > 0) || (stage && stage.bottom > 0);
    canvas.style.visibility = visible ? "visible" : "hidden";
    if (!visible) return;

    // Stand in the slot: feet on its bottom edge, scaled to its height.
    const drop = smooth(lift, 0.05, 0.95);
    const from = standing ?? hero!;
    const to = standing ?? stage!;
    const origin = canvas.getBoundingClientRect();
    const box = {
      x: mix(from.left + from.width / 2, to.left + to.width / 2, drop) - origin.left,
      y: mix(from.bottom, to.bottom, drop) - origin.top,
      h: mix(from.height, to.height, drop),
    };
    const unit = viewHeight / height;
    const { group, head, torso, eyes, right, left } = figure;
    const scale = (box.h * unit) / HEIGHT;
    group.scale.setScalar(scale);
    group.position.set((box.x - width / 2) * unit, (height / 2 - box.y) * unit, 0);

    const hop = (now - sceneState.hop) / 600;
    if (!still && hop < 1) group.position.y += Math.sin(hop * Math.PI) * 0.16 * scale;

    const t = still ? 0 : now / 1000;
    const ease = 1 - Math.exp(-7 * delta);
    look.x += (look.tx - look.x) * ease;
    look.y += (look.ty - look.y) * ease;

    // One full turn on the way down, then a slow sway in the scanner.
    const falling = standing ? 0 : Math.sin(drop * Math.PI);
    group.rotation.y = standing
      ? look.x * 0.2
      : -0.22 * (1 - drop) + drop * Math.PI * 2 + drop * Math.sin(t * 0.6) * 0.28 + look.x * 0.15;
    group.rotation.z = falling * 0.22;

    // He waves when he arrives and when clicked, then rests.
    const place = standing ? "standing" : drop < 0.3 ? "hero" : "stage";
    if (place !== arrivedAt) {
      arrivedAt = place;
      arrived = now;
    }
    const waving =
      place !== "stage" && (still || now - arrived < 4800 || now - sceneState.hop < 3200);
    const goal = waving ? WAVE : place === "stage" ? STAND : REST;
    for (let i = 0; i < pose.length; i++) pose[i] = still ? goal[i] : mix(pose[i], goal[i], ease);
    const wag = waving ? Math.sin(t * 7) * 0.2 : 0;
    const flail = falling * Math.sin(t * 11) * 0.35;
    right[0].rotation.set(pose[1], 0, pose[0] - falling * 0.9 + flail);
    right[1].rotation.z = pose[2] + wag;
    left[0].rotation.set(pose[4], 0, pose[3] + falling * 1.6 + flail);
    left[1].rotation.z = pose[5];

    const breath = Math.sin(t * 1.8);
    torso.position.y = breath * 0.006;
    torso.rotation.z = Math.sin(t * 0.9) * 0.012;
    head.rotation.set(look.y * 0.22, look.x * 0.45, Math.sin(t * 0.9 + 0.6) * 0.03);
    if (now > nextBlink) nextBlink = now + 2400 + Math.random() * 2800;
    const untilBlink = nextBlink - now;
    eyes.scale.y = !still && untilBlink < 150 ? 0.12 : 1;

    // The beam travels from just above the hair down to the shoes.
    const scanning = !standing && drop > 0.6;
    const beam = scanning ? mix(1.03, -0.02, Math.min(scan / 0.9, 1)) : 2;
    const beamY = group.position.y + beam * HEIGHT * scale;
    figure.setBeam(beamY);
    ring.visible = scanning && beam < 1.02 && beam > 0;
    ring.position.set(group.position.x, beamY, 0);
    ring.scale.setScalar(scale * (1 + Math.sin(t * 5) * 0.015));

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
    look.tx = (event.clientX / window.innerWidth - 0.5) * 2;
    look.ty = (event.clientY / window.innerHeight - 0.45) * 2;
  };

  const observer = new ResizeObserver(() => {
    resize();
    if (still) once();
  });
  observer.observe(canvas);
  resize();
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
    ringGeometry.dispose();
    ringMaterial.dispose();
    environment.dispose();
    pmrem.dispose();
    renderer.dispose();
  };
}
