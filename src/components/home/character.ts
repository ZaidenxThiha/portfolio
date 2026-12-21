import * as THREE from "three";

/** Thiha as a small 3D figure, built entirely from code. Feet at y = 0, about 2.4 units tall. */

export const HEIGHT = 2.38;

const COLORS = {
  skin: "#eab491",
  lip: "#b5645a",
  hair: "#1b191f",
  suit: "#222c4e",
  lapel: "#2c3860",
  shirt: "#f4f5fc",
  trousers: "#1c2340",
  shoe: "#101018",
  metal: "#8d8a99",
};

const smooth = THREE.MathUtils.smoothstep;

/* Head: an ellipsoid that narrows towards the chin. */
const HEAD = { x: 0.385, y: 0.415, z: 0.37 };
const jaw = (v: number) => (v < 0 ? 1 - 0.13 * Math.pow(-v, 1.6) : 1);

function faceZ(x: number, y: number) {
  const v = y / HEAD.y;
  const u = x / (HEAD.x * jaw(v));
  return HEAD.z * Math.sqrt(Math.max(1 - v * v - u * u, 0));
}

/* Torso: half widths by height, squashed front to back. */
const TORSO = new THREE.CatmullRomCurve3(([
  [0.72, 0.285], [0.8, 0.292], [0.95, 0.278], [1.1, 0.295], [1.22, 0.318],
  [1.31, 0.315], [1.37, 0.27], [1.41, 0.19], [1.435, 0.1],
]).map(([y, r]) => new THREE.Vector3(r, y, 0))).getPoints(60);
const TORSO_DEPTH = 0.68;

function torsoWidth(y: number) {
  for (let i = 1; i < TORSO.length; i++) {
    const a = TORSO[i - 1];
    const b = TORSO[i];
    if (y <= b.y) return a.x + (b.x - a.x) * Math.max((y - a.y) / (b.y - a.y), 0);
  }
  return TORSO[TORSO.length - 1].x;
}

function torsoZ(x: number, y: number) {
  const r = torsoWidth(y);
  return TORSO_DEPTH * Math.sqrt(Math.max(r * r - x * x, 0));
}

/** Lays a flat outline onto a curved surface. */
function decal(
  points: [number, number][],
  surface: (x: number, y: number) => number,
  offset: number,
  curved = false,
) {
  const vectors = points.map(([x, y]) => new THREE.Vector2(x, y));
  const outline = curved
    ? new THREE.CatmullRomCurve3(vectors.map((p) => new THREE.Vector3(p.x, p.y, 0)), true)
        .getPoints(60)
        .map((p) => new THREE.Vector2(p.x, p.y))
    : vectors;
  let geometry: THREE.BufferGeometry = new THREE.ShapeGeometry(new THREE.Shape(outline));
  // Split triangles so the shape can bend.
  for (let pass = 0; pass < 4; pass++) geometry = subdivide(geometry);
  const position = geometry.attributes.position;
  const normals = new Float32Array(position.count * 3);
  const normal = new THREE.Vector3();
  const step = 0.004;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    position.setZ(i, surface(x, y) + offset);
    normal
      .set(surface(x - step, y) - surface(x + step, y), surface(x, y - step) - surface(x, y + step), 2 * step)
      .normalize()
      .toArray(normals, i * 3);
  }
  geometry.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  return geometry;
}

function subdivide(source: THREE.BufferGeometry) {
  const flat = source.index ? source.toNonIndexed() : source;
  const p = flat.attributes.position;
  const out: number[] = [];
  const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < p.count; i += 3) {
    v.forEach((vec, k) => vec.fromBufferAttribute(p, i + k));
    const [a, b, c] = v;
    const ab = a.clone().lerp(b, 0.5);
    const bc = b.clone().lerp(c, 0.5);
    const ca = c.clone().lerp(a, 0.5);
    for (const t of [a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca]) out.push(t.x, t.y, t.z);
  }
  return new THREE.BufferGeometry().setAttribute(
    "position",
    new THREE.Float32BufferAttribute(out, 3),
  );
}

function headGeometry() {
  const geometry = new THREE.SphereGeometry(1, 64, 48);
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    p.setXYZ(i, p.getX(i) * HEAD.x * jaw(y), y * HEAD.y, p.getZ(i) * HEAD.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** One tapered lock of hair along a curve: full at the root, pointed at the tip. */
function lockGeometry(root: THREE.Vector3, middle: THREE.Vector3, tip: THREE.Vector3, radius: number) {
  const rings = 18;
  const around = 14;
  const curve = new THREE.QuadraticBezierCurve3(root, middle, tip);
  const geometry = new THREE.CylinderGeometry(1, 1, 1, around, rings);
  const p = geometry.attributes.position;
  const tangent = new THREE.Vector3();
  const side = new THREE.Vector3();
  const up = new THREE.Vector3();
  const point = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) + 0.5;
    const r = radius * Math.pow(Math.sin(Math.PI * Math.pow(0.12 + t * 0.88, 0.62)), 0.75);
    curve.getPoint(t, point);
    curve.getTangent(t, tangent);
    side.crossVectors(tangent, up.copy(point).normalize()).normalize();
    up.crossVectors(side, tangent).normalize();
    point.addScaledVector(side, p.getX(i) * r).addScaledVector(up, p.getZ(i) * r * 0.62);
    p.setXYZ(i, point.x, point.y, point.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** Rows of locks from the hairline to the crown, swept up, back and to one side. */
function hairLocks() {
  const scalp = (x: number, forward: number, lift: number) => {
    // forward: 1 at the hairline, 0 on top of the head, negative behind it.
    const angle = forward * 0.86;
    const across = Math.sqrt(Math.max(1 - x * x, 0));
    return new THREE.Vector3(
      x * HEAD.x * lift,
      Math.cos(angle) * across * HEAD.y * lift,
      Math.sin(angle) * across * HEAD.z * lift,
    );
  };
  const rows = [
    { from: 1.12, to: 0.1, count: 7, spread: 0.68, rise: 1.28, radius: 0.092 },
    { from: 0.62, to: -0.4, count: 6, spread: 0.6, rise: 1.29, radius: 0.1 },
    { from: 0.05, to: -0.95, count: 6, spread: 0.6, rise: 1.19, radius: 0.1 },
    { from: -0.5, to: -1.5, count: 5, spread: 0.55, rise: 1.12, radius: 0.1 },
  ];
  return rows.flatMap((row, r) =>
    Array.from({ length: row.count }, (_, i) => {
      const x = ((i + 0.5) / row.count - 0.5) * 2 * row.spread;
      const jitter = Math.sin(i * 2.3 + r * 1.7);
      const sway = 0.2 + 0.06 * jitter;
      const height = row.rise - x * x * 0.28 + jitter * 0.03;
      return lockGeometry(
        scalp(x, row.from - x * x * 0.35, 1),
        scalp(x + sway * 0.35, (row.from * 1.35 + row.to) / 2.3, height + 0.1),
        scalp(Math.min(x + sway, 0.76), row.to + jitter * 0.08, height - 0.08),
        row.radius,
      );
    }),
  );
}

/** A shell that sits under the skin except where hair grows, so the hairline stays soft. */
function hairGeometry() {
  const geometry = new THREE.SphereGeometry(1, 160, 120);
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const front = smooth(z, 0.05, 0.5);
    const hairline = THREE.MathUtils.lerp(-0.12 - 0.34 * smooth(-z, 0, 0.5), 0.6 - 0.35 * x * x, front);
    const grows = smooth(y, hairline - 0.035, hairline + 0.05);
    const top = smooth(y, 0.35, 0.95);
    const volume = 0.03 + top * 0.07;
    const r = THREE.MathUtils.lerp(0.95, 1 + volume, grows);
    p.setXYZ(i, x * HEAD.x * jaw(y) * r, y * HEAD.y * r, z * HEAD.z * r);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function roundedRect(w: number, h: number, r: number) {
  const shape = new THREE.Shape();
  shape.moveTo(-w + r, -h);
  shape.lineTo(w - r, -h).quadraticCurveTo(w, -h, w, -h + r);
  shape.lineTo(w, h - r).quadraticCurveTo(w, h, w - r, h);
  shape.lineTo(-w + r, h).quadraticCurveTo(-w, h, -w, h - r);
  shape.lineTo(-w, -h + r).quadraticCurveTo(-w, -h, -w + r, -h);
  return shape;
}

export interface Character {
  group: THREE.Group;
  head: THREE.Group;
  torso: THREE.Group;
  eyes: THREE.Group;
  /** [shoulder, elbow] for the figure's right (waving) and left arms. */
  right: [THREE.Group, THREE.Group];
  left: [THREE.Group, THREE.Group];
  setBeam: (y: number) => void;
  dispose: () => void;
}

export function createCharacter(): Character {
  const below = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e3);
  const uniforms = { uBeam: { value: 1e3 }, uFeet: { value: 0 }, uTall: { value: 1 } };
  const materials: THREE.Material[] = [];
  const geometries: THREE.BufferGeometry[] = [];

  const solid = (color: string, roughness = 0.62, extra: THREE.MeshStandardMaterialParameters = {}) => {
    const material = new THREE.MeshStandardMaterial({
      color, roughness, side: THREE.DoubleSide, clippingPlanes: [below], ...extra,
    });
    materials.push(material);
    return material;
  };

  // Hologram: contour lines by height, bright silhouettes, blue to pink from head to feet.
  const hologram = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    vertexShader: `
      varying vec3 vWorld; varying vec3 vNormalV; varying vec3 vView;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vec4 view = viewMatrix * world;
        vWorld = world.xyz; vView = -view.xyz; vNormalV = normalMatrix * normal;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      uniform float uBeam, uFeet, uTall;
      varying vec3 vWorld; varying vec3 vNormalV; varying vec3 vView;
      void main() {
        if (vWorld.y < uBeam) discard;
        float h = (vWorld.y - uFeet) / uTall;
        float rim = pow(1.0 - abs(dot(normalize(vNormalV), normalize(vView))), 1.7);
        float s = h * 74.0;
        float line = 1.0 - smoothstep(0.0, 1.5, abs(fract(s) - 0.5) / fwidth(s));
        float edge = smoothstep(0.06, 0.0, (vWorld.y - uBeam) / uTall);
        vec3 tone = mix(vec3(1.0, 0.42, 0.78), vec3(0.55, 0.45, 1.0), smoothstep(0.0, 0.5, h));
        tone = mix(tone, vec3(0.3, 0.72, 1.0), smoothstep(0.45, 1.0, h));
        float glow = rim * 1.1 + line * 0.5 + edge;
        gl_FragColor = vec4(tone * (0.55 + glow) + edge * 0.4, clamp(0.16 + glow, 0.0, 1.0));
        #include <colorspace_fragment>
      }`,
  });
  materials.push(hologram);

  const add = (
    parent: THREE.Object3D,
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    place?: (mesh: THREE.Object3D) => void,
    ghost = true,
  ) => {
    geometries.push(geometry);
    const mesh = new THREE.Mesh(geometry, material);
    if (ghost) mesh.add(new THREE.Mesh(geometry, hologram));
    place?.(mesh);
    parent.add(mesh);
    return mesh;
  };

  const skin = solid(COLORS.skin, 0.55);
  const hair = solid(COLORS.hair, 0.5);
  const suit = solid(COLORS.suit, 0.75);
  const lapel = solid(COLORS.lapel, 0.7);
  const shirt = solid(COLORS.shirt, 0.7);
  const trousers = solid(COLORS.trousers, 0.8);
  const shoe = solid(COLORS.shoe, 0.3);
  const metal = solid(COLORS.metal, 0.25, { metalness: 0.85 });
  const white = solid("#ffffff", 0.35);
  const dark = solid("#231713", 0.15);

  const group = new THREE.Group();

  /* legs */
  for (const side of [-1, 1]) {
    add(group, new THREE.CapsuleGeometry(0.118, 0.5, 8, 24), trousers, (m) => {
      m.position.set(side * 0.135, 0.45, 0);
    });
    add(group, new THREE.CapsuleGeometry(0.098, 0.13, 10, 24), shoe, (m) => {
      m.rotation.x = Math.PI / 2;
      m.position.set(side * 0.145, 0.085, 0.06);
      m.scale.set(1.05, 1, 0.85);
    });
  }

  /* torso */
  const torso = new THREE.Group();
  group.add(torso);
  const profile = [new THREE.Vector2(0.001, 0.68), new THREE.Vector2(0.25, 0.685)].concat(
    TORSO.map((p) => new THREE.Vector2(p.x, p.y)),
  );
  add(torso, new THREE.LatheGeometry(profile, 56), suit, (m) => m.scale.set(1, 1, TORSO_DEPTH));
  add(torso, decal([[-0.1, 1.42], [0.1, 1.42], [0.085, 1.22], [0.012, 0.98], [-0.012, 0.98], [-0.085, 1.22]], torsoZ, 0.008), shirt);
  for (const s of [-1, 1]) {
    const flip = (points: [number, number][]) => points.map(([x, y]) => [x * s, y] as [number, number]);
    add(torso, decal(flip([[0.085, 1.42], [0.15, 1.39], [0.185, 1.24], [0.14, 1.225], [0.155, 1.185], [0.008, 0.94], [0.008, 0.985]]), torsoZ, 0.017), lapel);
    add(torso, decal(flip([[0.015, 1.385], [0.09, 1.45], [0.125, 1.385], [0.075, 1.3]]), torsoZ, 0.03), shirt, (m) => {
      m.position.y = 0.012;
    });
  }
  for (const y of [1.27, 1.17, 1.07]) {
    add(torso, new THREE.SphereGeometry(0.008, 10, 8), metal, (m) => m.position.set(0, y, torsoZ(0, y) + 0.01), false);
  }
  for (const y of [0.9, 0.81]) {
    add(torso, new THREE.SphereGeometry(0.014, 12, 8), shoe, (m) => m.position.set(0.02, y, torsoZ(0, y) + 0.004), false);
  }
  add(torso, new THREE.CylinderGeometry(0.095, 0.11, 0.2, 28), skin, (m) => m.position.set(0, 1.46, 0.005));

  /* arms */
  const arm = (side: number): [THREE.Group, THREE.Group] => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.285, 1.29, 0);
    torso.add(shoulder);
    add(shoulder, new THREE.CapsuleGeometry(0.088, 0.24, 8, 24), suit, (m) => m.position.set(0, -0.13, 0));
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.28, 0);
    shoulder.add(elbow);
    add(elbow, new THREE.CapsuleGeometry(0.078, 0.2, 8, 24), suit, (m) => m.position.set(0, -0.11, 0));
    add(elbow, new THREE.CylinderGeometry(0.066, 0.066, 0.05, 24), shirt, (m) => m.position.set(0, -0.265 + 0.03, 0));
    add(elbow, new THREE.SphereGeometry(0.078, 28, 20), skin, (m) => {
      m.position.set(0, -0.325, 0);
      m.scale.set(0.95, 1.05, 0.72);
    });
    // Curled fingers and a thumb that points up when the forearm is raised across the body.
    for (let i = 0; i < 4; i++) {
      add(elbow, new THREE.CapsuleGeometry(0.02, 0.045, 6, 12), skin, (m) => {
        m.position.set(side * (0.045 - i * 0.03), -0.4, 0.004);
      });
    }
    add(elbow, new THREE.CapsuleGeometry(0.023, 0.06, 6, 12), skin, (m) => {
      m.position.set(-side * 0.082, -0.335, 0.012);
      m.rotation.z = -side * 0.6;
    });
    if (side > 0) {
      add(elbow, new THREE.TorusGeometry(0.069, 0.014, 10, 30), shoe, (m) => {
        m.rotation.x = Math.PI / 2;
        m.position.y = -0.262;
      });
    }
    return [shoulder, elbow];
  };
  const right = arm(-1);
  const left = arm(1);

  /* head */
  const head = new THREE.Group();
  head.position.set(0, 1.5, 0.01);
  torso.add(head);
  const skull = new THREE.Group();
  skull.position.y = HEAD.y * 0.93;
  head.add(skull);
  add(skull, headGeometry(), skin);
  add(skull, hairGeometry(), hair);
  hairLocks().forEach((lock) => add(skull, lock, hair));
  for (const s of [-1, 1]) {
    add(skull, new THREE.SphereGeometry(0.075, 24, 18), skin, (m) => {
      m.position.set(s * 0.385, -0.035, -0.01);
      m.scale.set(0.5, 1.1, 0.8);
      m.rotation.z = -s * 0.12;
    });
  }
  add(skull, new THREE.SphereGeometry(0.012, 12, 10), white, (m) => m.position.set(0.4, -0.115, 0.025), false);
  add(skull, new THREE.SphereGeometry(0.048, 24, 18), skin, (m) => {
    m.position.set(0, -0.085, faceZ(0, -0.085) + 0.012);
    m.scale.set(1.05, 0.8, 0.8);
  });

  /* eyes and brows */
  const eyes = new THREE.Group();
  eyes.position.y = 0.035;
  skull.add(eyes);
  for (const s of [-1, 1]) {
    const x = s * 0.142;
    const z = faceZ(x, 0.035);
    const eye = new THREE.Group();
    eye.position.set(x, 0, z - 0.012);
    eye.rotation.y = s * 0.3;
    eyes.add(eye);
    add(eye, new THREE.SphereGeometry(0.056, 28, 20), white, (m) => m.scale.set(1.08, 0.82, 0.42));
    add(eye, new THREE.SphereGeometry(0.036, 24, 18), dark, (m) => {
      m.position.set(-s * 0.006, 0, 0.0145);
      m.scale.set(1, 1.08, 0.38);
    });
    add(eye, new THREE.SphereGeometry(0.01, 12, 10), white, (m) => m.position.set(0.012, 0.014, 0.028), false);
    const brow = new THREE.CatmullRomCurve3(
      [[0.072, 0.148], [0.13, 0.172], [0.19, 0.163], [0.225, 0.14]].map(
        ([bx, by]) => new THREE.Vector3(s * bx, by, faceZ(s * bx, by) + 0.004),
      ),
    );
    add(skull, new THREE.TubeGeometry(brow, 20, 0.0135, 10), hair);
  }

  /* smile */
  const mouth: [number, number][] = [
    [-0.105, -0.178], [-0.055, -0.19], [0, -0.194], [0.055, -0.19], [0.105, -0.178],
    [0.078, -0.226], [0.035, -0.25], [0, -0.255], [-0.035, -0.25], [-0.078, -0.226],
  ];
  add(skull, decal(mouth.map(([x, y]) => [x * 1.09, (y + 0.215) * 1.22 - 0.215]), faceZ, 0.003, true), solid(COLORS.lip, 0.5));
  add(skull, decal(mouth, faceZ, 0.007, true), white);

  /* glasses */
  const glasses = new THREE.Group();
  glasses.position.set(0, 0.022, 0.372);
  skull.add(glasses);
  const lens = solid("#c9b7e8", 0.08, { transparent: true, opacity: 0.2 });
  for (const s of [-1, 1]) {
    const shape = roundedRect(0.108, 0.073, 0.035);
    const rim = new THREE.CatmullRomCurve3(
      shape.getSpacedPoints(48).slice(0, -1).map((p) => new THREE.Vector3(p.x, p.y, 0)),
      true,
    );
    const frame = new THREE.Group();
    frame.position.set(s * 0.146, 0, -0.022);
    frame.rotation.y = s * 0.2;
    glasses.add(frame);
    add(frame, new THREE.TubeGeometry(rim, 96, 0.0065, 8, true), metal);
    add(frame, new THREE.ShapeGeometry(shape), lens, undefined, false);
    const temple = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.25, 0.03, -0.045),
      new THREE.Vector3(s * 0.352, 0.028, -0.13),
      new THREE.Vector3(s * 0.4, 0.02, -0.34),
    ]);
    add(glasses, new THREE.TubeGeometry(temple, 16, 0.0065, 8), metal);
  }
  const bridge = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.04, 0.02, 0), new THREE.Vector3(0, 0.036, 0.012), new THREE.Vector3(0.04, 0.02, 0),
  );
  add(glasses, new THREE.TubeGeometry(bridge, 12, 0.0065, 8), metal);

  return {
    group, head, torso, eyes, right, left,
    setBeam(y) {
      below.constant = y;
      uniforms.uBeam.value = y;
      uniforms.uFeet.value = group.position.y;
      uniforms.uTall.value = HEIGHT * group.scale.y;
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
