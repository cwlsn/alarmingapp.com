// The quick add preview from App/AlarmListView.swift: "7:30 AM · gym · Weekdays" over "Rings in 1 day, 18 hrs".
// Examples are taken from the app's QuickEntryTests, already parsed, so the demo shows what the app really does.
import { clockText } from "./snooze";

/** 0 is Sunday, as in JavaScript's Date. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface Example {
  typed: string;
  label: string;
  /** A fixed time, or minutes from now for "in 20m". */
  at: { hour: number; minute: number } | { inMinutes: number };
  /** Empty for a typed alarm without days, which is self-destructing. */
  days: Weekday[];
}

export const examples: Example[] = [
  { typed: "7:30 weekdays gym", label: "gym", at: { hour: 7, minute: 30 }, days: [1, 2, 3, 4, 5] },
  { typed: "in 20m nap", label: "nap", at: { inMinutes: 20 }, days: [] },
  { typed: "Gym mon, wed 6pm", label: "Gym", at: { hour: 18, minute: 0 }, days: [1, 3] },
  { typed: "every day at 8 pm meds", label: "meds", at: { hour: 20, minute: 0 }, days: [0, 1, 2, 3, 4, 5, 6] },
  { typed: "7am Gate 4", label: "Gate 4", at: { hour: 7, minute: 0 }, days: [] },
];

const shortDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** "Self-destructing", "Every day", "Weekdays", "Weekends", or days from Monday such as "Mon, Wed". */
export function repeatSummary(days: readonly Weekday[]): string {
  const set = new Set(days);
  const is = (list: number[]) => set.size === list.length && list.every((day) => set.has(day as Weekday));
  if (set.size === 0) return "Self-destructing";
  if (is([0, 1, 2, 3, 4, 5, 6])) return "Every day";
  if (is([1, 2, 3, 4, 5])) return "Weekdays";
  if (is([0, 6])) return "Weekends";
  return [1, 2, 3, 4, 5, 6, 0]
    .filter((day) => set.has(day as Weekday))
    .map((day) => shortDays[day])
    .join(", ");
}

/** Next ring strictly after `now`. */
export function nextRing(example: Example, now: Date): Date {
  if ("inMinutes" in example.at) {
    const next = new Date(now.getTime() + example.at.inMinutes * 60_000);
    next.setSeconds(0, 0);
    return next;
  }
  const { hour, minute } = example.at;
  for (let offset = 0; offset <= 7; offset += 1) {
    const candidate = new Date(now);
    candidate.setDate(now.getDate() + offset);
    candidate.setHours(hour, minute, 0, 0);
    const day = candidate.getDay() as Weekday;
    if (candidate > now && (example.days.length === 0 || example.days.includes(day))) return candidate;
  }
  throw new Error("No ring within a week");
}

/** "Rings in 1 day, 18 hrs, 30 mins", rounded up to the minute like the app. */
export function ringsIn(next: Date, now: Date): string {
  const minutes = Math.ceil((next.getTime() - now.getTime()) / 60_000);
  if (minutes <= 1) return "Rings in under a minute";
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const rest = minutes % 60;
  const parts = [
    days && `${days} ${days === 1 ? "day" : "days"}`,
    hours && `${hours} ${hours === 1 ? "hr" : "hrs"}`,
    rest && `${rest} ${rest === 1 ? "min" : "mins"}`,
  ].filter(Boolean);
  return `Rings in ${parts.join(", ")}`;
}

export function previewTitle(example: Example, next: Date): string {
  const { time, period } = clockText(next.getHours() * 60 + next.getMinutes());
  return `${time} ${period} · ${example.label} · ${repeatSummary(example.days)}`;
}
