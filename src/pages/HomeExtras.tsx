import { useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import { shout, volley } from "./Arsenal";

/* ── Photos: drop image files into src/photos/<folder>/ and they appear, sorted by file name. ── */
const files = import.meta.glob("../photos/*/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

export const photosIn = (folder: string) =>
  Object.keys(files)
    .filter((path) => path.includes(`/photos/${folder}/`))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .map((path) => files[path]);

export const Photo = ({ src, label }: { src?: string; label: string }) =>
  src ? (
    <img className="photo" src={src} alt={label} loading="lazy" draggable={false} />
  ) : (
    <span className="photo empty">{label}</span>
  );

/* Smooth scroll, plus --p (0 to 1) on every [data-scene] so CSS can animate it. */
export const useScrollScenes = () => {
  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lenis = still ? null : new Lenis({ anchors: true });
    let frame = 0;
    let finished = false;
    const loop = (time: number) => {
      lenis?.raf(time);
      document.querySelectorAll<HTMLElement>(".hm [data-scene]").forEach((el) => {
        const box = el.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, -box.top / Math.max(1, box.height - innerHeight)));
        el.style.setProperty("--p", p.toFixed(4));
      });
      const all = scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight);
      const percent = Math.round(all * 100);
      const rail = document.querySelector<HTMLElement>(".hm .rail");
      rail?.style.setProperty("--all", all.toFixed(3));
      if (rail?.lastElementChild) {
        rail.lastElementChild.textContent = percent === 49 ? "49 unbeaten" : percent >= 100 ? "✓ FT" : `${percent}%`;
      }
      if (percent >= 100 && !finished && !still) {
        finished = true; // full time: one celebration per visit
        volley(8);
        shout("Full time. North London is red.");
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      lenis?.destroy();
    };
  }, []);
};

/* ── Sound: synthesised, so there are no audio files. Silent until the visitor turns it on. ── */
let audio: AudioContext | null = null;
let master = 0.7;

export const note = (freq: number, length: number, volume: number, to = freq, type: OscillatorType = "sine") => {
  if (!audio || audio.state !== "running") return;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  const t = audio.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + length);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, volume * master), t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(audio.destination);
  osc.start(t);
  osc.stop(t + length + 0.05);
};

/* Cannon: a noise blast that darkens as it rolls away, over a falling sub-bass thump. */
const buses = new WeakMap<BaseAudioContext, AudioNode>(); // one limiter, so a volley does not clip

export const boom = (ctx: BaseAudioContext | null = audio) => {
  if (!ctx || (ctx === audio && audio.state !== "running")) return;
  let bus = buses.get(ctx);
  if (!bus) {
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -5;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.002;
    limiter.connect(ctx.destination);
    buses.set(ctx, (bus = limiter));
  }
  const t = ctx.currentTime;
  const play = (source: AudioScheduledSourceNode, chain: AudioNode, volume: number, length: number) => {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(Math.max(0.0001, volume * master), t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    chain.connect(gain).connect(bus);
    source.start(t);
    source.stop(t + length);
  };

  const noise = ctx.createBufferSource();
  noise.buffer = ctx.createBuffer(1, ctx.sampleRate * 1.4, ctx.sampleRate);
  const samples = noise.buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const lowpass = ctx.createBiquadFilter();
  lowpass.frequency.setValueAtTime(2400, t);
  lowpass.frequency.exponentialRampToValueAtTime(70, t + 0.9);
  noise.connect(lowpass);
  play(noise, lowpass, 0.9, 1.4);

  const sub = ctx.createOscillator();
  sub.frequency.setValueAtTime(130, t);
  sub.frequency.exponentialRampToValueAtTime(32, t + 0.5);
  play(sub, sub, 0.8, 0.9);
};

const lines = ["mrrp!", "COYG!", "North London is red.", "I only chase red balls.", "trust the process."];

export const Buddy = () => {
  const [on, setOn] = useState(false);
  const [says, setSays] = useState("");
  const [open, setOpen] = useState(false);
  const [vol, setVol] = useState(master);
  const pets = useRef(0);
  const eyes = useRef<SVGGElement>(null);

  useEffect(() => {
    const look = (e: PointerEvent) => {
      const el = eyes.current;
      if (!el) return;
      const box = el.getBoundingClientRect();
      const angle = Math.atan2(e.clientY - box.y, e.clientX - box.x);
      el.style.translate = `${Math.cos(angle) * 2}px ${Math.sin(angle) * 2}px`;
    };
    let last: Element | null = null;
    const tick = (e: PointerEvent) => {
      const el = (e.target as Element).closest?.(".hm a, .hm button") ?? null;
      if (el && el !== last) note(880, 0.07, 0.04, 660, "triangle");
      last = el;
    };
    addEventListener("pointermove", look);
    addEventListener("pointerover", tick);
    return () => {
      removeEventListener("pointermove", look);
      removeEventListener("pointerover", tick);
      audio?.close();
      audio = null;
    };
  }, []);

  useEffect(() => {
    if (!on) return;
    const chords = [[220, 277, 330], [196, 247, 294], [175, 220, 262], [196, 247, 330]];
    let i = 0;
    const play = () => chords[i++ % chords.length].forEach((f) => note(f, 3.8, 0.025));
    play();
    const timer = setInterval(play, 3600);
    return () => clearInterval(timer);
  }, [on]);

  useEffect(() => {
    if (!says) return;
    const timer = setTimeout(() => setSays(""), 1600);
    return () => clearTimeout(timer);
  }, [says]);

  const toggle = async () => {
    audio ??= new AudioContext();
    await (on ? audio.suspend() : audio.resume());
    setOn(!on);
  };

  const pet = () => {
    note(520, 0.45, 0.12, 760, "sawtooth");
    setSays(lines[pets.current++ % lines.length]);
  };

  return (
    <div className="buddy">
      {says && <span className="says" role="status">{says}</span>}
      <button className="cat" onClick={pet} aria-label="Pet the cat">
        <svg viewBox="0 0 80 80" width="74" height="74" aria-hidden="true">
          <path className="tail" d="M58 68c18 2 18-20 8-24" fill="none" stroke="#6b4a37" strokeWidth="5" strokeLinecap="round" />
          <path d="M18 36 17 9l16 13q7-3 14 0L63 9l-1 27c9 17 8 38-22 38S9 53 18 36Z" fill="#fbf6ee" stroke="#6b4a37" strokeWidth="1.5" />
          <path d="M17 9l16 13-14 10ZM63 9 47 22l14 10Z" fill="#b39886" />
          <ellipse cx="27" cy="62" rx="9" ry="7" fill="#b39886" />
          {/* the scarf */}
          <path d="M20 51q20 10 40 0l1 7q-21 11-42 0Z" fill="#db0007" />
          <path d="M28 55l-1 7M40 57v7M52 55l1 7" stroke="#fff" strokeWidth="4" />
          <path d="M51 58l9 14-7 3-7-15Z" fill="#db0007" />
          <g ref={eyes}>
            <g className="eyes" fill="#421e0a">
              <circle cx="31" cy="37" r="3" />
              <circle cx="49" cy="37" r="3" />
            </g>
          </g>
          <path d="m37 43 3 3 3-3M15 42l12 2M15 49l12-2M65 42l-12 2M65 49l-12-2" fill="none" stroke="#6b4a37" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      </button>
      <div className="player">
        <button className="sound" onClick={toggle} aria-pressed={on}>
          <i /><i /><i /> sound {on ? "on" : "off"}
        </button>
        <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Sound settings">⚙</button>
      </div>
      {open && (
        <label className="volume">
          volume
          <input
            type="range" min="0" max="1" step="0.05" value={vol}
            onChange={(e) => {
              master = Number(e.target.value);
              setVol(master);
              note(660, 0.1, 0.06);
            }}
          />
        </label>
      )}
    </div>
  );
};
