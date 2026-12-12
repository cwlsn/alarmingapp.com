// Mirrors SnoozePolicyTests in Core/Tests/AlarmingCoreTests/CoreTests.swift of the Alarming app.
import { describe, expect, test } from "vitest";
import {
  clockText,
  fractions,
  initial,
  interval,
  intervals,
  policy,
  ringOffsets,
  summary,
  type Fraction,
} from "./snooze";

describe("snooze policy", () => {
  test("initial rings three times", () => {
    expect(intervals(initial)).toEqual([900, 600]);
  });

  test("subtract example", () => {
    const p = policy({ firstMinutes: 15, style: { kind: "subtract", minutes: 5 } });
    expect(intervals(p)).toEqual([900, 600, 300]);
    expect(ringOffsets(p)).toEqual([0, 15, 25, 30]);
    expect(interval(p, 3)).toBeNull();
  });

  test("half example", () => {
    const p = policy({ firstMinutes: 10, style: { kind: "multiply", fraction: "half" }, limit: 3 });
    expect(intervals(p)).toEqual([600, 300, 180]);
    expect(ringOffsets(p)?.at(-1)).toBe(18);
  });

  test("constant limit and no limit", () => {
    expect(intervals(policy({ limit: 2 }))).toEqual([540, 540]);
    expect(interval(policy({ limit: 2 }), 2)).toBeNull();
    expect(intervals(policy())).toBeNull();
    expect(ringOffsets(policy())).toBeNull();
    expect(interval(policy(), 500)).toBe(540);
  });

  test("disabled rings once", () => {
    const p = policy({ isEnabled: false });
    expect(interval(p, 0)).toBeNull();
    expect(ringOffsets(p)).toEqual([0]);
  });

  test("first shorter than step allows one snooze", () => {
    expect(intervals(policy({ firstMinutes: 3, style: { kind: "subtract", minutes: 5 } }))).toEqual([180]);
  });

  test("exactly one minute is allowed", () => {
    expect(intervals(policy({ firstMinutes: 3, style: { kind: "subtract", minutes: 1 } }))).toEqual([180, 120, 60]);
  });

  test("limit above natural maximum has no effect", () => {
    expect(intervals(policy({ firstMinutes: 4, style: { kind: "multiply", fraction: "half" }, limit: 10 }))).toEqual([
      240, 120, 60,
    ]);
  });

  const cases = (Object.keys(fractions) as Fraction[]).flatMap((fraction) =>
    [1, 2, 9, 10, 30].map((first) => [fraction, first] as const),
  );
  test.each(cases)("%s from %i minutes shrinks to the floor", (fraction, first) => {
    const all = intervals(policy({ firstMinutes: first, style: { kind: "multiply", fraction } }));
    expect(all).not.toBeNull();
    const values = all!;
    expect(values[0]).toBe(first * 60);
    values.slice(1).forEach((value, i) => expect(values[i]!).toBeGreaterThanOrEqual(value));
    expect(values.every((value) => value >= 60)).toBe(true);
    const { numerator, denominator } = fractions[fraction];
    expect(first * 60 * (numerator / denominator) ** values.length).toBeLessThan(60);
  });

  test("invalid values are clamped", () => {
    const low = policy({ firstMinutes: 0, style: { kind: "subtract", minutes: 0 }, limit: 0 });
    expect(low).toEqual({ isEnabled: true, firstMinutes: 1, style: { kind: "subtract", minutes: 1 }, limit: 1 });
    const high = policy({ firstMinutes: 99, style: { kind: "subtract", minutes: -4 }, limit: 99 });
    expect(high).toEqual({ isEnabled: true, firstMinutes: 30, style: { kind: "subtract", minutes: 1 }, limit: 10 });
  });
});

describe("clock text", () => {
  test("formats twelve-hour time and wraps past midnight", () => {
    expect(clockText(0)).toEqual({ time: "12:00", period: "AM" });
    expect(clockText(7 * 60 + 5)).toEqual({ time: "7:05", period: "AM" });
    expect(clockText(12 * 60)).toEqual({ time: "12:00", period: "PM" });
    expect(clockText(23 * 60 + 50 + 30)).toEqual({ time: "12:20", period: "AM" });
  });
});

describe("summary", () => {
  test("reads like the app's row subtitle", () => {
    expect(summary(initial)).toBe("Snooze 15m, 10m");
    expect(summary(policy({ isEnabled: false }))).toBe("No snooze");
    expect(summary(policy({ limit: 2 }))).toBe("Snooze 9m, up to 2x");
    expect(summary(policy())).toBe("Snooze 9m, no limit");
    expect(summary(policy({ firstMinutes: 10, style: { kind: "subtract", minutes: 2 } }))).toBe(
      "Snooze 10m, 8m, 6m, 4m...",
    );
  });
});
