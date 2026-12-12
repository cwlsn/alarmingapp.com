// A port of Core/Sources/AlarmingCore/SnoozePolicy.swift in the Alarming app.
// Decides how long each snooze lasts and when snoozing ends.

export type Fraction = "threeQuarters" | "twoThirds" | "half" | "third";

export type Style =
  { kind: "constant" } | { kind: "subtract"; minutes: number } | { kind: "multiply"; fraction: Fraction };

export interface SnoozePolicy {
  isEnabled: boolean;
  firstMinutes: number;
  style: Style;
  /** `null` means no chosen limit. Shrinking styles still run out naturally. */
  limit: number | null;
}

export const fractions: Record<Fraction, { numerator: number; denominator: number; label: string }> = {
  threeQuarters: { numerator: 3, denominator: 4, label: "÷ 1⅓" },
  twoThirds: { numerator: 2, denominator: 3, label: "÷ 1½" },
  half: { numerator: 1, denominator: 2, label: "÷ 2" },
  third: { numerator: 1, denominator: 3, label: "÷ 3" },
};

export const minimumSeconds = 60;

const clamp = (value: number, low: number, high: number) => Math.min(Math.max(Math.round(value), low), high);

/** Builds a policy through the same clamping as the app, so no input produces an endless sequence. */
export function policy({
  isEnabled = true,
  firstMinutes = 9,
  style = { kind: "constant" },
  limit = null,
}: Partial<SnoozePolicy> = {}): SnoozePolicy {
  return {
    isEnabled,
    firstMinutes: clamp(firstMinutes, 1, 30),
    style: style.kind === "subtract" ? { kind: "subtract", minutes: clamp(style.minutes, 1, 15) } : style,
    limit: limit === null ? null : clamp(limit, 1, 10),
  };
}

/** What a new alarm starts with until another choice is made. */
export const initial: SnoozePolicy = policy({ firstMinutes: 15, style: { kind: "subtract", minutes: 5 }, limit: 2 });

function unlimitedInterval(p: SnoozePolicy, completed: number): number | null {
  const first = p.firstMinutes * 60;
  let seconds: number;
  switch (p.style.kind) {
    case "constant":
      seconds = first;
      break;
    case "subtract":
      if (completed > 30) return null;
      seconds = first - completed * p.style.minutes * 60;
      break;
    case "multiply": {
      if (completed > 16) return null;
      const { numerator, denominator } = fractions[p.style.fraction];
      // Integer division as in Swift. Values stay well inside exact double range at this bound.
      seconds = Math.floor((first * numerator ** completed) / denominator ** completed);
      break;
    }
  }
  // Too short is judged before rounding up to a whole minute, or dividing would never end.
  if (seconds < minimumSeconds) return null;
  return Math.floor((seconds + 59) / 60) * 60;
}

/** Seconds for the snooze taken after `completed` earlier snoozes, or `null` when only Stop is allowed. */
export function interval(p: SnoozePolicy, completed: number): number | null {
  if (!p.isEnabled || completed < 0) return null;
  if (p.limit !== null && completed >= p.limit) return null;
  return unlimitedInterval(p, completed);
}

/** Most snoozes the style permits before the interval gets too short. `null` if it never does. */
export function naturalMaximum(p: SnoozePolicy): number | null {
  if (p.style.kind === "constant") return null;
  let count = 0;
  while (unlimitedInterval(p, count) !== null) count += 1;
  return count;
}

/** Every snooze in order, in seconds, or `null` if snoozing has no end. */
export function intervals(p: SnoozePolicy): number[] | null {
  if (!p.isEnabled) return [];
  const bounds = [p.limit, naturalMaximum(p)].filter((value): value is number => value !== null);
  if (bounds.length === 0) return null;
  const count = Math.min(...bounds);
  const result: number[] = [];
  for (let i = 0; i < count; i += 1) {
    const seconds = interval(p, i);
    if (seconds !== null) result.push(seconds);
  }
  return result;
}

/** Ring times as minutes after the first ring, including the alarm itself, assuming each snooze is tapped at once. */
export function ringOffsets(p: SnoozePolicy): number[] | null {
  const all = intervals(p);
  if (all === null) return null;
  return all.reduce<number[]>((rings, seconds) => [...rings, rings[rings.length - 1]! + seconds / 60], [0]);
}

/** "9:05 AM" style clock text for a minute of day, wrapping past midnight. */
export function clockText(minuteOfDay: number): { time: string; period: "AM" | "PM" } {
  const minute = ((Math.round(minuteOfDay) % 1440) + 1440) % 1440;
  const hours24 = Math.floor(minute / 60);
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return { time: `${hours12}:${String(minute % 60).padStart(2, "0")}`, period: hours24 < 12 ? "AM" : "PM" };
}

/** "Snooze 15m, 10m", "Snooze 9m, up to 2x", "Snooze 9m, no limit" or "No snooze". From Formatting.swift. */
export function summary(p: SnoozePolicy): string {
  if (!p.isEnabled) return "No snooze";
  const all = intervals(p);
  if (all !== null && (p.style.kind !== "constant" || p.limit !== null)) {
    if (p.style.kind !== "constant") {
      const shown = all
        .slice(0, 4)
        .map((seconds) => `${seconds / 60}m`)
        .join(", ");
      return all.length > 4 ? `Snooze ${shown}...` : `Snooze ${shown}`;
    }
    return `Snooze ${p.firstMinutes}m, up to ${all.length}x`;
  }
  return `Snooze ${p.firstMinutes}m, no limit`;
}
