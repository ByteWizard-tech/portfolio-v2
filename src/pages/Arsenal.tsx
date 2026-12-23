import { useEffect, useRef, useState } from "react";
import { note } from "./HomeExtras";

/* Arsenal easter eggs: a cannon that fires footballs, plus typed secrets (coyg, invincibles, henry). */
type Ball = { el: HTMLButtonElement; x: number; y: number; vx: number; vy: number; spin: number };

const secrets: Record<string, string> = {
  coyg: "COME ON YOU GUNNERS!",
  invincibles: "2003–04: played 38, won 26, drew 12, lost 0.",
  henry: "Thierry Henry. 14. Forever the king of Highbury.",
  wenger: "Merci, Arsène. 1996–2018.",
};

export const shout = (text: string) => dispatchEvent(new CustomEvent("gunners", { detail: text }));
export const volley = (count: number) => dispatchEvent(new CustomEvent("volley", { detail: count }));

const Arsenal = () => {
  const layer = useRef<HTMLDivElement>(null);
  const barrel = useRef<SVGGElement>(null);
  const [goals, setGoals] = useState(0);
  const [banner, setBanner] = useState("");

  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const balls = new Set<Ball>();
    const timers = new Set<number>();
    let frame = 0;

    const step = () => {
      balls.forEach((b) => {
        b.vy += 0.45;
        b.x += b.vx;
        b.y += b.vy;
        b.spin += b.vx * 2;
        if (b.y > innerHeight - 34) {
          b.y = innerHeight - 34;
          b.vy *= -0.72;
          note(140, 0.08, 0.05, 80, "triangle");
        }
        b.el.style.transform = `translate(${b.x}px, ${b.y}px) rotate(${b.spin}deg)`;
        if (b.x < -60) {
          b.el.remove();
          balls.delete(b);
        }
      });
      frame = balls.size ? requestAnimationFrame(step) : 0;
    };

    const fire = () => {
      if (balls.size > 24) return;
      const el = document.createElement("button");
      el.className = "ball";
      el.tabIndex = -1;
      el.setAttribute("aria-label", "Football: click to score");
      el.textContent = "⚽";
      const ball = { el, x: innerWidth - 100, y: innerHeight - 110, vx: -(6 + Math.random() * 9), vy: -(9 + Math.random() * 10), spin: 0 };
      el.onpointerdown = () => {
        el.remove();
        balls.delete(ball);
        setGoals((g) => g + 1);
        note(660, 0.3, 0.1, 990, "square");
      };
      layer.current?.append(el);
      balls.add(ball);
      note(90, 0.4, 0.3, 35, "sawtooth");
      barrel.current?.animate([{ translate: "0" }, { translate: "9px 4px" }, { translate: "0" }], 220);
      frame ||= requestAnimationFrame(step);
    };

    const onVolley = (e: Event) => {
      for (let i = 0; i < (e as CustomEvent<number>).detail; i++) {
        const t = window.setTimeout(() => {
          timers.delete(t);
          fire();
        }, i * 140);
        timers.add(t);
      }
    };
    const onShout = (e: Event) => setBanner((e as CustomEvent<string>).detail);
    let typed = "";
    const onKey = (e: KeyboardEvent) => {
      if (e.key.length !== 1 || e.metaKey || e.ctrlKey) return;
      typed = (typed + e.key.toLowerCase()).slice(-12);
      const hit = Object.keys(secrets).find((k) => typed.endsWith(k));
      if (!hit) return;
      typed = "";
      shout(secrets[hit]);
      volley(hit === "coyg" ? 10 : 3);
    };

    addEventListener("volley", onVolley);
    addEventListener("gunners", onShout);
    addEventListener("keydown", onKey);
    const idle = still ? 0 : window.setInterval(() => !document.hidden && fire(), 22000);
    return () => {
      removeEventListener("volley", onVolley);
      removeEventListener("gunners", onShout);
      removeEventListener("keydown", onKey);
      clearInterval(idle);
      timers.forEach(clearTimeout);
      cancelAnimationFrame(frame);
      balls.forEach((b) => b.el.remove());
    };
  }, []);

  useEffect(() => {
    if (!banner) return;
    const t = setTimeout(() => setBanner(""), 3200);
    return () => clearTimeout(t);
  }, [banner]);

  return (
    <>
      <div ref={layer} className="pitch" />
      {banner && <div className="banner" role="status">{banner}</div>}
      <div className="cannon">
        {goals > 0 && <span>goals: {goals}</span>}
        <button onClick={() => volley(1)} onDoubleClick={() => volley(6)} aria-label="Fire the cannon">
          <svg viewBox="0 0 90 56" width="82" height="51" aria-hidden="true">
            <g ref={barrel}>
              <path d="M8 6 66 24a9 9 0 0 1-5 18L4 20Z" fill="#db0007" />
              <path d="m6 4 8 3-5 17-7-3Z" fill="#9c824a" />
              <circle cx="66" cy="34" r="6" fill="#9c824a" />
            </g>
            <circle cx="52" cy="40" r="13" fill="none" stroke="#063672" strokeWidth="5" />
            <path d="M52 29v22M41 40h22" stroke="#063672" strokeWidth="3" />
          </svg>
        </button>
      </div>
    </>
  );
};

export default Arsenal;
