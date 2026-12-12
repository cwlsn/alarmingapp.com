/**
 * The app's snooze editor, playable on the web: the "Up by" result, the wake-up graph you can drag across,
 * the snooze ladder, and the same controls as App/SnoozeSettingsView.swift. The rules come from
 * src/lib/snooze.ts, a tested port of the app's SnoozePolicy.
 */
import { useEffect, useId, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import {
  clockText,
  fractions,
  initial,
  intervals as intervalsOf,
  naturalMaximum,
  policy as makePolicy,
  ringOffsets,
  summary,
  type Fraction,
  type SnoozePolicy,
} from "../lib/snooze";
import "./SnoozeLadder.css";

type Kind = "off" | "linear" | "subtract" | "divide";
const kinds: { kind: Kind; label: string }[] = [
  { kind: "off", label: "Off" },
  { kind: "linear", label: "Linear" },
  { kind: "subtract", label: "Subtract" },
  { kind: "divide", label: "Divide" },
];

function kindOf(p: SnoozePolicy): Kind {
  if (!p.isEnabled) return "off";
  return p.style.kind === "constant" ? "linear" : p.style.kind === "subtract" ? "subtract" : "divide";
}

/** Night to morning blue: dusk, through the accent, into azure. Matches Color.dawn in the app. */
function dawn(t: number): string {
  const dusk = [0x61, 0x4f, 0xbf];
  const accent = [0x26, 0x63, 0xeb];
  const azure = [0x0d, 0x78, 0xbd];
  const [from, to, local] = t < 0.5 ? [dusk, accent, t * 2] : [accent, azure, t * 2 - 1];
  const channel = (i: number) => Math.round(from[i]! + (to[i]! - from[i]!) * local);
  return `rgb(${channel(0)} ${channel(1)} ${channel(2)})`;
}

function Time({ minute, className }: { minute: number; className?: string }) {
  const { time, period } = clockText(minute);
  return (
    <span className={className}>
      {time}
      <span className="ladder-period"> {period}</span>
    </span>
  );
}

/** SwiftUI's .spring(duration: 0.45, bounce: 0.22), the editor's animation, as progress at `t` seconds. */
const glideSeconds = 0.634;
function gentleSpring(t: number): number {
  const omega = (2 * Math.PI) / 0.45;
  const zeta = 0.78;
  const wd = omega * Math.sqrt(1 - zeta * zeta);
  return 1 - Math.exp(-zeta * omega * t) * (Math.cos(wd * t) + ((zeta * omega) / wd) * Math.sin(wd * t));
}

/** Eases an array of numbers toward its target, so the graph glides between states. */
function useGlide(target: number[]): number[] {
  const [values, setValues] = useState(target);
  const current = useRef(target);
  const key = target.join(",");
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      current.current = target;
      setValues(target);
      return;
    }
    // New points grow out of the last one.
    const from = target.map((_, i) => current.current[i] ?? current.current.at(-1) ?? 0);
    const began = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = (now - began) / 1000;
      const done = t >= glideSeconds;
      const progress = done ? 1 : gentleSpring(t);
      const next = target.map((value, i) => from[i]! + (value - from[i]!) * progress);
      current.current = next;
      setValues(next);
      if (!done) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [key]);
  return values;
}

function Stepper({
  label,
  value,
  text,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  text: string;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="ladder-row">
      <span className="ladder-row-title">{label}</span>
      <div className="ladder-stepper" role="group" aria-label={label}>
        <button
          type="button"
          aria-label={`Less ${label.toLowerCase()}`}
          disabled={value <= min}
          onClick={() => onChange(value - 1)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 12h12" />
          </svg>
        </button>
        <output className="tabular" aria-live="polite">
          {text}
        </output>
        <button
          type="button"
          aria-label={`More ${label.toLowerCase()}`}
          disabled={value >= max}
          onClick={() => onChange(value + 1)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 12h12M12 6v12" />
          </svg>
        </button>
      </div>
    </div>
  );
}

function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const index = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  return (
    <div
      className="ladder-segmented"
      role="radiogroup"
      aria-label={label}
      style={{ "--count": options.length, "--index": index } as React.CSSProperties}
    >
      <span className="ladder-segmented-thumb" aria-hidden="true" />
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

const chart = { width: 400, height: 190, left: 62, right: 14, top: 14, bottom: 30 };

function WakeChart({ start, offsets }: { start: number; offsets: number[] | null }) {
  const titleId = useId();
  const unlimited = offsets === null;
  // With no limit, sketch six rings that fade out, as the app's ladder does.
  const shown = useMemo(() => offsets ?? [0, 9, 18, 27, 36, 45], [offsets]);
  const span = Math.max(shown.at(-1)!, 1);
  const plotWidth = chart.width - chart.left - chart.right;
  const plotHeight = chart.height - chart.top - chart.bottom;
  const xTarget = shown.map(
    (_, i) => chart.left + (shown.length > 1 ? (plotWidth * i) / (shown.length - 1) : plotWidth / 2),
  );
  const yTarget = shown.map((offset) => chart.top + plotHeight - (plotHeight * offset) / span);
  const xs = useGlide(xTarget);
  const ys = useGlide(yTarget);
  const [active, setActive] = useState<number | null>(null);
  const svg = useRef<SVGSVGElement>(null);

  useEffect(() => setActive(null), [offsets]);

  // Time labels on the left, skipping any that would collide with a neighbor.
  const labels: number[] = [];
  shown.forEach((_, i) => {
    const y = yTarget[i]!;
    const isEnd = i === 0 || i === shown.length - 1;
    if (isEnd || labels.every((j) => Math.abs(yTarget[j]! - y) > 16)) labels.push(i);
  });
  const last = shown.length - 1;
  const filtered = labels.filter(
    (i) => i === last || Math.abs(yTarget[i]! - yTarget[last]!) > 16 || shown.length === 1,
  );

  const point = (event: ReactPointerEvent<SVGSVGElement>) => {
    const box = svg.current?.getBoundingClientRect();
    if (!box || unlimited) return;
    const x = ((event.clientX - box.left) / box.width) * chart.width;
    let nearest = 0;
    xTarget.forEach((value, i) => {
      if (Math.abs(value - x) < Math.abs(xTarget[nearest]! - x)) nearest = i;
    });
    setActive(nearest);
  };

  const path = xs.map((x, i) => `${i === 0 ? "M" : "L"}${x.toFixed(2)} ${ys[i]!.toFixed(2)}`).join(" ");
  const area = `${path} L${xs.at(-1)!.toFixed(2)} ${chart.top + plotHeight} L${xs[0]!.toFixed(2)} ${chart.top + plotHeight} Z`;
  const gradientId = `${titleId}-fill`;
  const fadeId = `${titleId}-fade`;

  return (
    <svg
      ref={svg}
      className={`ladder-chart${unlimited ? " is-unlimited" : ""}`}
      viewBox={`0 0 ${chart.width} ${chart.height}`}
      role="img"
      aria-labelledby={titleId}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        point(event);
      }}
      onPointerMove={(event) => (event.buttons || event.pointerType === "mouse") && point(event)}
      onPointerLeave={() => setActive(null)}
      onPointerUp={(event) => event.pointerType !== "mouse" && setActive(null)}
    >
      <title id={titleId}>
        {unlimited
          ? "Snoozing has no limit, so there is no time you will surely be up."
          : `Ring times: ${shown.map((offset) => clockText(start + offset).time + " " + clockText(start + offset).period).join(", ")}.`}
      </title>
      <defs>
        <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--accent-bright)" stopOpacity="0.28" />
          <stop offset="1" stopColor="var(--accent-bright)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={fadeId} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="1" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.1" />
        </linearGradient>
        <mask id={`${fadeId}-mask`}>
          <rect width={chart.width} height={chart.height} fill={unlimited ? `url(#${fadeId})` : "#fff"} />
        </mask>
      </defs>
      {filtered.map((i) => (
        <g key={`grid-${i}`} className="ladder-grid">
          <line x1={chart.left} x2={chart.width - chart.right} y1={yTarget[i]} y2={yTarget[i]} />
          {!unlimited && (
            <text x={chart.left - 10} y={yTarget[i]! + 4} textAnchor="end">
              {clockText(start + shown[i]!).time} {clockText(start + shown[i]!).period}
            </text>
          )}
        </g>
      ))}
      <g mask={`url(#${fadeId}-mask)`}>
        <path className="ladder-area" d={area} fill={`url(#${gradientId})`} />
        <path className="ladder-line" d={path} />
        {xs.map((x, i) => (
          <circle
            key={i}
            className={`ladder-dot${active === i ? " is-active" : ""}`}
            cx={x}
            cy={ys[i]}
            r={active === i ? 6.5 : 4.5}
          />
        ))}
      </g>
      {shown.map((_, i) => (
        <text key={`x-${i}`} className="ladder-axis" x={xTarget[i]} y={chart.height - 8} textAnchor="middle">
          {unlimited && i === shown.length - 1 ? "…" : i}
        </text>
      ))}
      {active !== null && !unlimited && (
        <g
          className="ladder-tooltip"
          transform={`translate(${Math.min(Math.max(xTarget[active]!, chart.left + 52), chart.width - 58)} ${Math.max(yTarget[active]! - 20, 18)})`}
        >
          <rect x="-56" y="-17" width="112" height="26" rx="13" />
          <text y="1" textAnchor="middle">
            {active === 0 ? "Alarm" : `Snooze ${active}`} · {clockText(start + shown[active]!).time}
          </text>
        </g>
      )}
    </svg>
  );
}

function Ladder({ seconds }: { seconds: number[] | null }) {
  const values = seconds ?? Array.from({ length: 6 }, () => 1);
  // A small base keeps the shortest snooze visible beside the longest.
  const base = values.reduce((sum, value) => sum + value, 0) * 0.012;
  return (
    <div className={`ladder-bars${values.length > 12 ? " is-dense" : ""}`} aria-hidden="true">
      {values.map((value, i) => {
        const t = values.length > 1 ? i / (values.length - 1) : 0;
        return (
          <span
            key={`${values.length}-${i}`}
            className="ladder-bar"
            style={{
              flexGrow: value + base,
              background:
                seconds === null
                  ? "var(--quiet)"
                  : `linear-gradient(180deg, color-mix(in srgb, ${dawn(t)} 82%, white), ${dawn(t)})`,
              opacity: seconds === null ? 0.55 * (1 - t * 0.85) : 1,
              animationDelay: `${i * 40}ms`,
            }}
          />
        );
      })}
    </div>
  );
}

export default function SnoozeLadder() {
  const [start, setStart] = useState(6 * 60 + 30);
  const [policy, setPolicy] = useState<SnoozePolicy>(initial);
  const update = (changes: Partial<SnoozePolicy>) => {
    setPolicy((current) => {
      const next = makePolicy({ ...current, ...changes });
      // A shrinking style can run out before the chosen limit; keep the limit honest, as the app does.
      const maximum = naturalMaximum(next);
      if (maximum !== null && next.limit !== null && next.limit > maximum) next.limit = Math.max(1, maximum);
      return next;
    });
  };

  const seconds = intervalsOf(policy);
  const offsets = ringOffsets(policy);
  const wake = offsets ? start + offsets.at(-1)! : null;
  const kind = kindOf(policy);
  const maximumLimit = Math.min(10, Math.max(1, naturalMaximum(policy) ?? 10));
  const limitValue = Math.min(policy.limit ?? maximumLimit + 1, maximumLimit + 1);
  const limitText =
    limitValue <= maximumLimit
      ? String(limitValue)
      : policy.style.kind === "constant"
        ? "No limit"
        : `All ${naturalMaximum(policy) ?? maximumLimit}`;

  const total = offsets?.at(-1) ?? null;

  const setKind = (next: Kind) => {
    switch (next) {
      case "off":
        update({ isEnabled: false });
        break;
      case "linear":
        update({ isEnabled: true, style: { kind: "constant" } });
        break;
      case "subtract":
        update({ isEnabled: true, style: { kind: "subtract", minutes: 5 } });
        break;
      case "divide":
        update({ isEnabled: true, style: { kind: "multiply", fraction: "half" } });
        break;
    }
  };

  return (
    <div className="ladder glass">
      <div className="ladder-result" aria-live="polite">
        <span className="ladder-result-label">{policy.isEnabled ? "Up by" : "Snooze off"}</span>
        {wake !== null ? (
          <Time key={wake} minute={wake} className={`ladder-wake tabular${policy.isEnabled ? "" : " is-off"}`} />
        ) : (
          <span className="ladder-result-label">No limit set</span>
        )}
      </div>
      <p className="ladder-caption">Ring time after each snooze</p>

      <WakeChart start={start} offsets={offsets} />
      <Ladder seconds={seconds} />

      <div className="ladder-controls">
        <Stepper
          label="Alarm"
          value={start}
          min={-Infinity}
          max={Infinity}
          text={`${clockText(start).time} ${clockText(start).period}`}
          onChange={(value) => setStart((start + (value > start ? 5 : -5) + 1440) % 1440)}
        />
        <Segmented
          label="Snooze"
          options={kinds.map(({ kind: value, label }) => ({ value, label }))}
          value={kind}
          onChange={setKind}
        />
        {policy.isEnabled && (
          <>
            <Stepper
              label="First snooze"
              value={policy.firstMinutes}
              min={1}
              max={30}
              text={`${policy.firstMinutes} min`}
              onChange={(firstMinutes) => update({ firstMinutes })}
            />
            {policy.style.kind === "subtract" && (
              <Stepper
                label="Subtract"
                value={policy.style.minutes}
                min={1}
                max={15}
                text={`${policy.style.minutes} min`}
                onChange={(minutes) => update({ style: { kind: "subtract", minutes } })}
              />
            )}
            {policy.style.kind === "multiply" && (
              <Segmented<Fraction>
                label="Divide by"
                options={(Object.keys(fractions) as Fraction[]).map((value) => ({
                  value,
                  label: fractions[value].label,
                }))}
                value={policy.style.fraction}
                onChange={(fraction) => update({ style: { kind: "multiply", fraction } })}
              />
            )}
            <Stepper
              label="Snoozes"
              value={limitValue}
              min={1}
              max={maximumLimit + 1}
              text={limitText}
              onChange={(value) => update({ limit: value > maximumLimit ? null : value })}
            />
          </>
        )}
      </div>

      <p className="ladder-compare">
        <strong>{summary(policy)}</strong>
        <span>
          {total === null
            ? "No limit means no time you will surely be up."
            : total === 0
              ? "One ring, then it is done."
              : `${total} minutes from the first ring to up.`}
        </span>
      </p>
    </div>
  );
}
