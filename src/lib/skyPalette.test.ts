// Mirrors Core/Tests/AlarmingCoreTests/SkyTests.swift of the Alarming app.
import { expect, test } from "vitest";
import { contrastWithWhite, mix, skyAt } from "./skyPalette";

test("white text is readable at every minute", () => {
  for (let minute = 0; minute < 1440; minute += 1) {
    const sky = skyAt(minute);
    for (let step = 0; step <= 10; step += 1) {
      const t = step / 10;
      expect(contrastWithWhite(mix(sky.top, sky.middle, t))).toBeGreaterThanOrEqual(4.5);
      expect(contrastWithWhite(mix(sky.middle, sky.horizon, t))).toBeGreaterThanOrEqual(4.5);
    }
  }
});

test("sky is continuous through midnight", () => {
  expect(skyAt(1440)).toEqual(skyAt(0));
  expect(Math.abs(skyAt(1439).top[2] - skyAt(0).top[2])).toBeLessThan(0.01);
});

test("keyframes match the app", () => {
  expect(skyAt(390)).toEqual({
    top: [0.2, 0.24, 0.56],
    middle: [0.56, 0.27, 0.52],
    horizon: [0.77, 0.31, 0.29],
    night: 0.1,
  });
});
