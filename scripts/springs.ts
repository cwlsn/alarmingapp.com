// Prints CSS linear() easings for SwiftUI's .spring(duration:bounce:), used in src/styles/tokens.css.
// Run: node scripts/springs.ts
// SwiftUI: stiffness = (2π / duration)², damping = 4π(1 - bounce) / duration, mass 1.
function spring(duration: number, bounce: number): { css: string; seconds: number } {
  const omega = (2 * Math.PI) / duration;
  const zeta = 1 - bounce; // damping ratio
  const wd = omega * Math.sqrt(1 - zeta * zeta);
  const x = (t: number) =>
    1 - Math.exp(-zeta * omega * t) * (Math.cos(wd * t) + ((zeta * omega) / wd) * Math.sin(wd * t));
  // Settled when the envelope is within 0.1% of rest.
  const seconds = Math.log(1000) / (zeta * omega);
  const steps = 40;
  const points = Array.from({ length: steps + 1 }, (_, i) => x((seconds * i) / steps));
  points[steps] = 1;
  return { css: `linear(${points.map((p) => +p.toFixed(4)).join(", ")})`, seconds: +seconds.toFixed(3) };
}
for (const [name, d, b] of [
  ["press", 0.28, 0.5],
  ["gentle", 0.45, 0.22],
  ["hands", 1.1, 0.2],
] as const) {
  const s = spring(d, b);
  console.log(`--spring-${name}: ${s.css}; /* ${s.seconds}s */`);
}
