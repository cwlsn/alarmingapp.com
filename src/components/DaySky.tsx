/**
 * A day of sky, scrubbed by scrolling: midnight to midnight across a tall section.
 * The clock and the sky both come from the app's SkyPalette, so this is what alarms wear through the day.
 */
import { useEffect, useRef, useState } from "react";
import { clockText } from "../lib/snooze";
import LivingSky from "./LivingSky";

interface Moment {
  minute: number;
  line: string;
}

const moments: Moment[] = [
  { minute: 0, line: "Midnight. Stars out." },
  { minute: 300, line: "Before dawn, the sky warms at the edge." },
  { minute: 390, line: "Sunrise, for the early alarms." },
  { minute: 480, line: "Morning blue." },
  { minute: 720, line: "Noon, clear and bright." },
  { minute: 1020, line: "Late afternoon gold." },
  { minute: 1140, line: "Dusk, for the evening reminders." },
  { minute: 1260, line: "Night again." },
];

export default function DaySky() {
  const root = useRef<HTMLDivElement>(null);
  // Starts before dawn, so the section reads well before it is scrolled.
  const [minute, setMinute] = useState(330);

  useEffect(() => {
    // The tall section that scrolling travels through; the sky itself is pinned inside it.
    const element = root.current?.closest<HTMLElement>("[data-day-track]");
    if (!element) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const box = element.getBoundingClientRect();
      const travel = box.height - window.innerHeight;
      const progress = travel > 0 ? Math.min(1, Math.max(0, -box.top / travel)) : 0;
      // From just past midnight to just before the next, so the clock reads well at both ends.
      setMinute(Math.round(progress * 1439));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  const { time, period } = clockText(minute);
  const moment = [...moments].reverse().find((item) => item.minute <= minute) ?? moments[0]!;

  return (
    <div ref={root} className="day-sky">
      <LivingSky className="day-sky-canvas" minute={minute} starryNight />
      <div className="day-sky-content">
        <p className="day-sky-clock tabular" aria-hidden="true">
          {time}
          <span>{period}</span>
        </p>
        <p className="day-sky-line" key={moment.minute}>
          {moment.line}
        </p>
      </div>
    </div>
  );
}
