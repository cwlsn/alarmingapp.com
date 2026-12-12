/**
 * Slowly drifting sky, with stars at night. A port of LivingSky in App/SkyView.swift:
 * a 3x3 mesh gradient whose middle points sway on sin/cos at 0.45 and 0.33 rad/s, drawn at 20 fps,
 * with stars scattered by the golden ratio, twinkling at the palette's night opacity.
 *
 * The mesh is a Catmull-Rom surface through the nine points, like SwiftUI's MeshGradient passes
 * through its points, tessellated finely and drawn with WebGL. A little dither hides banding.
 */
import { useEffect, useRef, useState } from "react";
import { minuteOfDay, skyAt, type RGB, type Sky } from "../lib/skyPalette";

interface Props {
  /** Minute of day to paint. Leave out to follow the visitor's clock. */
  minute?: number;
  /** More, larger and brighter stars, for a screen with little else on it. */
  starryNight?: boolean;
  className?: string;
}

const fps = 20;
const segments = 24;

type Vec2 = readonly [number, number];

function catmullRom<T extends readonly number[]>(p0: T, p1: T, p2: T, t: number): number[] {
  // Three points with clamped ends: the tangent at each end points at its neighbor.
  const segment = t < 0.5 ? 0 : 1;
  const local = segment === 0 ? t * 2 : t * 2 - 1;
  const points = [p0, p1, p2];
  const a = points[segment]!;
  const b = points[segment + 1]!;
  const tangent = (i: number) => {
    const prev = points[Math.max(0, i - 1)]!;
    const next = points[Math.min(2, i + 1)]!;
    const scale = i === 1 ? 0.5 : 1;
    return prev.map((_, k) => (next[k]! - prev[k]!) * scale);
  };
  const ta = tangent(segment);
  const tb = tangent(segment + 1);
  const t2 = local * local;
  const t3 = t2 * local;
  const h00 = 2 * t3 - 3 * t2 + 1;
  const h10 = t3 - 2 * t2 + local;
  const h01 = -2 * t3 + 3 * t2;
  const h11 = t3 - t2;
  // Tangents are scaled to one segment's length, half the span.
  return a.map((_, k) => h00 * a[k]! + h10 * ta[k]! * 0.5 + h01 * b[k]! + h11 * tb[k]! * 0.5);
}

function surface<T extends readonly number[]>(grid: readonly T[], u: number, v: number): number[] {
  const rows = [0, 1, 2].map((row) => catmullRom(grid[row * 3]!, grid[row * 3 + 1]!, grid[row * 3 + 2]!, u));
  return catmullRom(rows[0]!, rows[1]!, rows[2]!, v);
}

function meshPoints(time: number): Vec2[] {
  const drift = Math.sin(time * 0.45) * 0.16;
  const sway = Math.cos(time * 0.33) * 0.12;
  return [
    [0, 0],
    [0.5, 0],
    [1, 0],
    [0, 0.5 - sway],
    [0.5 + drift, 0.5 + sway],
    [1, 0.5 + drift],
    [0, 1],
    [0.5, 1],
    [1, 1],
  ];
}

function meshColors(sky: Sky): RGB[] {
  const { top, middle, horizon } = sky;
  return [top, top, top, middle, middle, top, middle, horizon, horizon];
}

const vertexShader = `
attribute vec2 position;
attribute vec3 color;
varying vec3 vColor;
void main() {
  vColor = color;
  gl_Position = vec4(position.x * 2.0 - 1.0, 1.0 - position.y * 2.0, 0.0, 1.0);
}`;

const fragmentShader = `
precision mediump float;
varying vec3 vColor;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  float dither = (hash(gl_FragCoord.xy) - 0.5) / 255.0;
  gl_FragColor = vec4(vColor + dither, 1.0);
}`;

function createMeshRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: false, alpha: false });
  if (!gl) return null;
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  };
  const program = gl.createProgram()!;
  gl.attachShader(program, compile(gl.VERTEX_SHADER, vertexShader));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragmentShader));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const verticesPerRow = segments + 1;
  const indices: number[] = [];
  for (let y = 0; y < segments; y += 1) {
    for (let x = 0; x < segments; x += 1) {
      const i = y * verticesPerRow + x;
      indices.push(i, i + 1, i + verticesPerRow, i + 1, i + verticesPerRow + 1, i + verticesPerRow);
    }
  }
  const indexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);

  const data = new Float32Array(verticesPerRow * verticesPerRow * 5);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  const position = gl.getAttribLocation(program, "position");
  const color = gl.getAttribLocation(program, "color");
  gl.enableVertexAttribArray(position);
  gl.enableVertexAttribArray(color);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 20, 0);
  gl.vertexAttribPointer(color, 3, gl.FLOAT, false, 20, 8);

  return (sky: Sky, time: number) => {
    const points = meshPoints(time);
    const colors = meshColors(sky);
    let offset = 0;
    for (let y = 0; y <= segments; y += 1) {
      for (let x = 0; x <= segments; x += 1) {
        const u = x / segments;
        const v = y / segments;
        const [px, py] = surface(points, u, v);
        const [r, g, b] = surface(colors, u, v);
        data[offset++] = px!;
        data[offset++] = py!;
        data[offset++] = r!;
        data[offset++] = g!;
        data[offset++] = b!;
      }
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
  };
}

function drawStars(canvas: HTMLCanvasElement, time: number, night: number, bold: boolean, scale: number) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const { width, height } = canvas;
  context.clearRect(0, 0, width, height);
  if (night <= 0.01) return;
  // Scale the count with the area, so a wide hero is as starry as a phone screen.
  const density = Math.max(1, (width * height) / (scale * scale) / (430 * 932));
  const count = Math.round((bold ? 90 : 36) * Math.min(density, 3.2));
  context.globalAlpha = night;
  for (let index = 0; index < count; index += 1) {
    const x = ((index * 0.618034) % 1) * width;
    const y = ((index * 0.414214 + 0.1) % 1) * height;
    const radius = (0.6 + (index % 3) * 0.35) * (bold ? 1.4 : 1) * scale;
    const pace = 0.7 + (index % 5) * 0.25;
    const twinkle = bold ? 0.6 + 0.35 * Math.sin(time * pace + index) : 0.35 + 0.25 * Math.sin(time * pace + index);
    // A few bright ones get a soft halo.
    if (bold && index % 9 === 0) {
      context.fillStyle = `rgb(255 255 255 / ${twinkle * 0.15})`;
      context.beginPath();
      context.arc(x + radius, y + radius, radius * 3.5, 0, Math.PI * 2);
      context.fill();
    }
    context.fillStyle = `rgb(255 255 255 / ${twinkle})`;
    context.beginPath();
    context.arc(x + radius, y + radius, radius, 0, Math.PI * 2);
    context.fill();
  }
  context.globalAlpha = 1;
}

export default function LivingSky({ minute, starryNight = false, className }: Props) {
  const meshRef = useRef<HTMLCanvasElement>(null);
  const starsRef = useRef<HTMLCanvasElement>(null);
  const minuteRef = useRef<number | undefined>(minute);
  const redrawRef = useRef<(() => void) | null>(null);
  const [ready, setReady] = useState(false);
  minuteRef.current = minute;

  useEffect(() => {
    const mesh = meshRef.current;
    const stars = starsRef.current;
    if (!mesh || !stars) return;
    const render = createMeshRenderer(mesh);
    if (!render) return;

    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = true;
    let frame = 0;
    let last = 0;
    const start = performance.now();

    const resize = () => {
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      for (const canvas of [mesh, stars]) {
        canvas.width = Math.max(1, Math.round(canvas.clientWidth * scale));
        canvas.height = Math.max(1, Math.round(canvas.clientHeight * scale));
      }
    };

    const draw = (now: number) => {
      const time = reduceMotion.matches ? 0 : (now - start) / 1000;
      const sky = skyAt(minuteRef.current ?? minuteOfDay(new Date()));
      render(sky, time);
      drawStars(stars, time, sky.night, starryNight, Math.min(window.devicePixelRatio || 1, 2));
    };

    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (now - last < 1000 / fps) return;
      last = now;
      draw(now);
    };

    const update = () => {
      cancelAnimationFrame(frame);
      if (!visible || document.hidden) return;
      if (reduceMotion.matches) draw(performance.now());
      else frame = requestAnimationFrame(loop);
    };

    resize();
    draw(performance.now());
    redrawRef.current = () => reduceMotion.matches && draw(performance.now());
    setReady(true);

    const resizeObserver = new ResizeObserver(() => {
      resize();
      draw(performance.now());
    });
    resizeObserver.observe(mesh);
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
      update();
    });
    intersection.observe(mesh);
    document.addEventListener("visibilitychange", update);
    reduceMotion.addEventListener("change", update);
    // A still sky follows the clock and controlled minutes too.
    const clock = window.setInterval(() => redrawRef.current?.(), 30_000);
    update();

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersection.disconnect();
      document.removeEventListener("visibilitychange", update);
      reduceMotion.removeEventListener("change", update);
      window.clearInterval(clock);
      redrawRef.current = null;
    };
  }, [starryNight]);

  // With reduced motion the loop is idle, so a controlled minute redraws on change.
  useEffect(() => {
    redrawRef.current?.();
  }, [minute]);

  return (
    <div className={className} aria-hidden="true" data-ready={ready || undefined}>
      <canvas ref={meshRef} className="sky-layer" />
      <canvas ref={starsRef} className="sky-layer" />
    </div>
  );
}
