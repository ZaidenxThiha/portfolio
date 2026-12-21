/**
 * One set of points told four ways: raw scatter, k-means clusters, a neural
 * network, and a histogram. The clusters and the histogram are computed from
 * the points themselves.
 */

type Point = [number, number];

const COUNT = 190;
const LAYERS = [4, 6, 6, 3];
const BINS = 13;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (n: number) => Math.min(Math.max(n, 0), 1);
const ease = (n: number) => {
  const t = clamp(n);
  return t * t * (3 - 2 * t);
};
const span = (n: number, from: number, to: number) => clamp((n - from) / (to - from));

function random(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

const nearest = (p: Point, centres: Point[]) => {
  let best = 0;
  let distance = Infinity;
  centres.forEach((c, i) => {
    const d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2;
    if (d < distance) {
      distance = d;
      best = i;
    }
  });
  return best;
};

function build() {
  const rand = random(4821);
  const normal = () => Math.sqrt(-2 * Math.log(rand())) * Math.cos(2 * Math.PI * rand());
  const sources: Point[] = [[0.27, 0.3], [0.73, 0.36], [0.45, 0.74]];
  const raw = Array.from({ length: COUNT }, (_, i): Point => {
    const [x, y] = sources[i % 3];
    return [
      Math.min(Math.max(x + normal() * 0.125, 0.02), 0.98),
      Math.min(Math.max(y + normal() * 0.12, 0.02), 0.98),
    ];
  });

  // Lloyd's algorithm from a poor start, keeping every round to replay it.
  const rounds: Point[][] = [[[0.12, 0.85], [0.2, 0.7], [0.32, 0.9]]];
  for (let round = 0; round < 9; round++) {
    const centres = rounds[round];
    const sums = centres.map(() => [0, 0, 0]);
    raw.forEach((p) => {
      const sum = sums[nearest(p, centres)];
      sum[0] += p[0];
      sum[1] += p[1];
      sum[2] += 1;
    });
    rounds.push(sums.map(([x, y, n], i): Point => (n ? [x / n, y / n] : centres[i])));
  }
  const final = rounds[rounds.length - 1];
  const group = raw.map((p) => nearest(p, final));

  const nodes = LAYERS.flatMap((size, layer) =>
    Array.from({ length: size }, (_, i) => ({
      layer,
      at: [0.07 + (layer / (LAYERS.length - 1)) * 0.86, 0.5 + (i - (size - 1) / 2) * 0.158] as Point,
    })),
  );

  const byGroup = raw.map((_, i) => i).sort((a, b) => group[a] - group[b]);
  const inNode = new Array<number>(COUNT);
  byGroup.forEach((point, i) => (inNode[point] = i));

  const height = new Array<number>(BINS).fill(0);
  const bar: Point[] = new Array(COUNT);
  byGroup.forEach((point) => {
    const bin = Math.min(Math.floor(raw[point][0] * BINS), BINS - 1);
    bar[point] = [bin, height[bin]++];
  });

  return {
    raw, rounds, final, group, nodes, inNode, bar,
    tallest: Math.max(...height),
    delay: raw.map(() => rand()),
    phase: raw.map(() => rand() * Math.PI * 2),
  };
}

export function createDataStory(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  const data = build();
  const css = getComputedStyle(canvas);
  const color = (name: string) => css.getPropertyValue(name).trim();
  const plain = color("--night-ink");
  const line = color("--night-rule");
  const groups = [color("--blue-bright"), color("--blue-pale"), color("--sky")];
  const push = new Float32Array(COUNT * 2);
  let width = 0;
  let height = 0;

  return {
    resize() {
      const box = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio, 2);
      width = box.width;
      height = box.height;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    },

    /** progress 0 to 1 through the story; time in seconds; pointer in canvas pixels. */
    draw(progress: number, time: number, pointer: Point | null) {
      const cluster = span(progress, 0.14, 0.4);
      const network = span(progress, 0.44, 0.62);
      const chart = span(progress, 0.7, 0.88);
      const dot = Math.max(Math.min(width, height) * 0.0095, 3);
      const px = (x: number) => dot * 2 + x * (width - dot * 4);
      const py = (y: number) => dot * 2 + y * (height - dot * 4);
      ctx.clearRect(0, 0, width, height);

      const round = ease(cluster / 0.75) * (data.rounds.length - 1);
      const r0 = Math.floor(round);
      const r1 = Math.min(r0 + 1, data.rounds.length - 1);
      const centres = data.rounds[r0].map((c, i): Point => [
        mix(c[0], data.rounds[r1][i][0], round - r0),
        mix(c[1], data.rounds[r1][i][1], round - r0),
      ]);
      const gather = ease(span(cluster, 0.7, 1)) * 0.5;

      // Edges and the signal passing along them.
      const edges = ease(span(network, 0.55, 1)) * (1 - ease(chart / 0.35));
      if (edges > 0) {
        const beat = (time * 0.55) % (LAYERS.length - 1 + 0.6);
        data.nodes.forEach((a) => {
          data.nodes.forEach((b) => {
            if (b.layer !== a.layer + 1) return;
            const [x0, y0, x1, y1] = [px(a.at[0]), py(a.at[1]), px(b.at[0]), py(b.at[1])];
            ctx.globalAlpha = edges;
            ctx.strokeStyle = line;
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.lineTo(x1, y1);
            ctx.stroke();
            const along = beat - a.layer;
            if (along <= 0 || along >= 1) return;
            const tail = Math.max(along - 0.16, 0);
            ctx.strokeStyle = groups[2];
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(mix(x0, x1, tail), mix(y0, y1, tail));
            ctx.lineTo(mix(x0, x1, along), mix(y0, y1, along));
            ctx.stroke();
          });
        });
      }

      // Chart baseline.
      if (chart > 0) {
        ctx.globalAlpha = ease(chart);
        ctx.strokeStyle = line;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, height - 1);
        ctx.lineTo(width * ease(chart), height - 1);
        ctx.stroke();
      }

      const column = (width - dot * 4) / BINS;
      const stack = Math.min((height * 0.94) / data.tallest, column * 0.8);
      ctx.globalAlpha = 1;
      data.raw.forEach((raw, i) => {
        const late = (t: number) => ease(t * 1.5 - data.delay[i] * 0.5);
        const team = data.group[i];
        const drift = (1 - clamp(cluster * 3)) * dot * 0.9;
        let x = px(mix(raw[0], data.final[team][0], gather)) + Math.cos(time + data.phase[i]) * drift;
        let y = py(mix(raw[1], data.final[team][1], gather)) + Math.sin(time * 1.2 + data.phase[i]) * drift;

        const order = data.inNode[i];
        const node = data.nodes[order % data.nodes.length];
        const ring = Math.floor(order / data.nodes.length);
        const angle = ring * 2.4;
        const reach = Math.sqrt(ring) * dot * 1.5;
        const toNode = late(network);
        x = mix(x, px(node.at[0]) + Math.cos(angle) * reach, toNode);
        y = mix(y, py(node.at[1]) + Math.sin(angle) * reach, toNode);

        const [bin, level] = data.bar[i];
        const toBar = late(chart);
        x = mix(x, dot * 2 + (bin + 0.5) * column, toBar);
        y = mix(y, height - dot * 1.6 - (level + 0.3) * stack, toBar);

        // Points move out of the pointer's way.
        let wantX = 0;
        let wantY = 0;
        if (pointer) {
          const dx = x - pointer[0];
          const dy = y - pointer[1];
          const distance = Math.hypot(dx, dy) || 1;
          const force = Math.max(1 - distance / 90, 0) * 38;
          wantX = (dx / distance) * force;
          wantY = (dy / distance) * force;
        }
        push[i * 2] += (wantX - push[i * 2]) * 0.18;
        push[i * 2 + 1] += (wantY - push[i * 2 + 1]) * 0.18;

        ctx.fillStyle = cluster > 0.03 ? groups[cluster < 0.75 ? nearest(raw, centres) : team] : plain;
        ctx.beginPath();
        ctx.arc(x + push[i * 2], y + push[i * 2 + 1], mix(dot, Math.min(stack, column) * 0.4, toBar), 0, Math.PI * 2);
        ctx.fill();
      });

      // Cluster centres, moving round by round.
      const marks = ease(cluster * 8) * (1 - ease(network * 3));
      if (marks > 0) {
        ctx.globalAlpha = marks;
        ctx.strokeStyle = plain;
        ctx.lineWidth = 3.5;
        ctx.lineCap = "round";
        centres.forEach(([cx, cy]) => {
          const arm = dot * 2.4;
          ctx.beginPath();
          ctx.moveTo(px(cx) - arm, py(cy));
          ctx.lineTo(px(cx) + arm, py(cy));
          ctx.moveTo(px(cx), py(cy) - arm);
          ctx.lineTo(px(cx), py(cy) + arm);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(px(cx), py(cy), arm * 1.7, 0, Math.PI * 2);
          ctx.stroke();
        });
        ctx.globalAlpha = 1;
      }
    },
  };
}
