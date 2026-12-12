import { expect, test } from "vitest";
import { examples, nextRing, previewTitle, repeatSummary, ringsIn } from "./quickAdd";

test("repeat summaries read like the app", () => {
  expect(repeatSummary([])).toBe("Self-destructing");
  expect(repeatSummary([1, 2, 3, 4, 5])).toBe("Weekdays");
  expect(repeatSummary([6, 0])).toBe("Weekends");
  expect(repeatSummary([0, 1, 2, 3, 4, 5, 6])).toBe("Every day");
  expect(repeatSummary([3, 1])).toBe("Mon, Wed");
  expect(repeatSummary([0, 1])).toBe("Mon, Sun");
});

test("rings in rounds up and pluralizes", () => {
  const now = new Date(2026, 11, 12, 13, 0, 30);
  expect(ringsIn(new Date(2026, 11, 12, 13, 1, 0), now)).toBe("Rings in under a minute");
  expect(ringsIn(new Date(2026, 11, 12, 14, 1, 0), now)).toBe("Rings in 1 hr, 1 min");
  expect(ringsIn(new Date(2026, 11, 14, 7, 30, 0), now)).toBe("Rings in 1 day, 18 hrs, 30 mins");
});

test("next ring follows the days", () => {
  // Saturday 12 December 2026, 1 PM.
  const now = new Date(2026, 11, 12, 13, 0);
  const gym = examples[0]!;
  expect(nextRing(gym, now)).toEqual(new Date(2026, 11, 14, 7, 30));
  expect(previewTitle(gym, nextRing(gym, now))).toBe("7:30 AM · gym · Weekdays");
  expect(nextRing(examples[1]!, now)).toEqual(new Date(2026, 11, 12, 13, 20));
  expect(nextRing(examples[4]!, now)).toEqual(new Date(2026, 11, 13, 7, 0));
});
