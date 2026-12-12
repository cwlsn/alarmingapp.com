/**
 * The quick add field from the app, typing its way through real examples.
 * Each preview reads exactly as the app shows it: "7:30 AM · gym · Weekdays" over "Rings in ...".
 */
import { useEffect, useState } from "react";
import { examples, nextRing, previewTitle, ringsIn } from "../lib/quickAdd";
import "./QuickAddDemo.css";

type Phase = "typing" | "showing" | "erasing";

export default function QuickAddDemo() {
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState(examples[0]!.typed.length);
  const [phase, setPhase] = useState<Phase>("showing");
  const [now, setNow] = useState<Date | null>(null);
  const example = examples[index]!;
  const complete = typed === example.typed.length;

  useEffect(() => {
    setNow(new Date());
    const clock = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(clock);
  }, []);

  useEffect(() => {
    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let timer: number;
    if (phase === "showing") {
      timer = window.setTimeout(() => {
        if (reduceMotion) {
          const next = (index + 1) % examples.length;
          setIndex(next);
          setTyped(examples[next]!.typed.length);
        } else setPhase("erasing");
      }, 2800);
    } else if (phase === "erasing") {
      timer = window.setTimeout(() => {
        if (typed > 0) setTyped(typed - 1);
        else {
          setIndex((index + 1) % examples.length);
          setPhase("typing");
        }
      }, 22);
    } else {
      timer = window.setTimeout(
        () => {
          if (typed < example.typed.length) setTyped(typed + 1);
          else setPhase("showing");
        },
        // A human rhythm: quicker inside words, a beat at spaces.
        example.typed[typed] === " " ? 140 : 55 + ((typed * 37) % 50),
      );
    }
    return () => window.clearTimeout(timer);
  }, [phase, typed, index, example.typed]);

  const next = now ? nextRing(example, now) : null;
  const showPreview = complete && phase !== "erasing";

  return (
    <div className="quick-add" aria-hidden="true">
      <div className="quick-add-row">
        <div className={`quick-add-field${typed > 0 ? " is-active" : ""}`}>
          {typed === 0 ? (
            <span className="quick-add-placeholder">7:30 weekdays gym</span>
          ) : (
            example.typed.slice(0, typed)
          )}
          <span className="quick-add-caret" />
        </div>
        <span className={`quick-add-button${complete ? " is-ready" : ""}`}>
          <svg viewBox="0 0 24 24">
            {complete ? <path d="M12 19V5m-6.5 6.5L12 5l6.5 6.5" /> : <path d="M12 5v14M5 12h14" />}
          </svg>
        </span>
      </div>
      <div className={`quick-add-preview${showPreview ? " is-shown" : ""}`}>
        <strong className="tabular">{next ? previewTitle(example, next) : " "}</strong>
        <span className="quiet">{next ? ringsIn(next, now!) : " "}</span>
      </div>
    </div>
  );
}
