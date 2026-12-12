// A port of Core/Sources/AlarmingCore/SkyPalette.swift in the Alarming app.
// Sky colors through the day. Every color is dark enough for white body text.

export type RGB = readonly [red: number, green: number, blue: number];

export interface Sky {
  top: RGB;
  middle: RGB;
  horizon: RGB;
  /** 0 in full daylight, 1 in full night. */
  night: number;
}

const keys: ReadonlyArray<{ minute: number; sky: Sky }> = [
  { minute: 0, sky: { top: [0.04, 0.05, 0.16], middle: [0.09, 0.09, 0.28], horizon: [0.17, 0.13, 0.4], night: 1 } },
  { minute: 300, sky: { top: [0.09, 0.09, 0.3], middle: [0.25, 0.17, 0.45], horizon: [0.5, 0.24, 0.48], night: 0.8 } },
  { minute: 390, sky: { top: [0.2, 0.24, 0.56], middle: [0.56, 0.27, 0.52], horizon: [0.77, 0.31, 0.29], night: 0.1 } },
  { minute: 480, sky: { top: [0.1, 0.36, 0.7], middle: [0.32, 0.4, 0.68], horizon: [0.72, 0.31, 0.46], night: 0 } },
  { minute: 720, sky: { top: [0.05, 0.31, 0.7], middle: [0.08, 0.4, 0.74], horizon: [0.1, 0.46, 0.68], night: 0 } },
  { minute: 1020, sky: { top: [0.14, 0.33, 0.67], middle: [0.4, 0.37, 0.64], horizon: [0.71, 0.36, 0.22], night: 0 } },
  { minute: 1140, sky: { top: [0.2, 0.18, 0.5], middle: [0.55, 0.24, 0.48], horizon: [0.77, 0.31, 0.25], night: 0.2 } },
  {
    minute: 1260,
    sky: { top: [0.07, 0.07, 0.24], middle: [0.15, 0.12, 0.38], horizon: [0.32, 0.17, 0.45], night: 0.9 },
  },
];

/** The minutes of day the palette is defined at, for stepping through the day. */
export const keyMinutes: readonly number[] = keys.map((key) => key.minute);

export function mix(a: RGB, b: RGB, t: number): RGB {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/** WCAG contrast ratio against white. */
export function contrastWithWhite([r, g, b]: RGB): number {
  const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 1.05 / (0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b) + 0.05);
}

export function skyAt(minuteOfDay: number): Sky {
  const minute = ((Math.floor(minuteOfDay) % 1440) + 1440) % 1440;
  let index = 0;
  keys.forEach((key, i) => {
    if (key.minute <= minute) index = i;
  });
  const from = keys[index]!;
  const next = keys[(index + 1) % keys.length]!;
  const end = index + 1 === keys.length ? 1440 : next.minute;
  const t = (minute - from.minute) / (end - from.minute);
  return {
    top: mix(from.sky.top, next.sky.top, t),
    middle: mix(from.sky.middle, next.sky.middle, t),
    horizon: mix(from.sky.horizon, next.sky.horizon, t),
    night: from.sky.night + (next.sky.night - from.sky.night) * t,
  };
}

export function css([r, g, b]: RGB, alpha = 1): string {
  const channel = (c: number) => Math.round(c * 255);
  return alpha === 1
    ? `rgb(${channel(r)} ${channel(g)} ${channel(b)})`
    : `rgb(${channel(r)} ${channel(g)} ${channel(b)} / ${alpha})`;
}

export function minuteOfDay(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}
