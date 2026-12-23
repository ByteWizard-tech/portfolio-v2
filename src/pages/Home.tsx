import { CSSProperties, lazy, PointerEvent, Suspense, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { config } from "../config";
import Arsenal, { shout, volley } from "./Arsenal";
import { Buddy, Photo, photosIn, useScrollScenes } from "./HomeExtras";
import "./Home.css";

const Goggles = lazy(() => import("./Goggles"));

const { developer, about, experiences, projects, skills, achievements, contact, social } = config;

const groups = [skills.develop, skills.design];
const words = "Welcome to my work section. But first — put these on.".split(" ");
const tabs = ["me", "journeys", "awards", "numbers", "off hours"];
const timeline = [...experiences].reverse(); // newest first
const badges: Record<string, string> = { "RVCE Research Projects": "ML", "Best Paper Award, ICTST 2025": "★" };
const apps = [
  { short: "VS", name: "VS Code", color: "#2478c8" },
  { short: "Py", name: "Python", color: "#3a6f9f" },
  { short: "Ju", name: "Jupyter", color: "#e0742f" },
  { short: "Gh", name: "GitHub", color: "#24211f" },
  { short: "⚽", name: "Arsenal highlights", color: "#db0007" },
];
// Work that has no card of its own above.
const more = [
  ["SENTINEL", "Agentic framework for flagging inciting posts"],
  ["Autism detection from fMRI", "Two-stage ensemble · 87.83% accuracy"],
  ["CricketLytics", "Batting technique, frame by frame"],
  ["IoT lab monitor", "Best Paper, ICTST 2025"],
  ["VirtuMem", "Virtual memory visualizer"],
  ["FairPay", "Checks if gig income is fair"],
];

const year = (period: string) => (period === "Now" ? "now" : period.slice(0, 4));
const vars = (v: Record<string, number>) => v as CSSProperties;

const time = () =>
  new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" }).format(new Date());

// An empty folder shows `count` placeholders, so it is clear where photos go.
const slots = (list: string[], count: number): (string | undefined)[] =>
  list.length ? list : Array.from({ length: count });

const drag = (e: PointerEvent<HTMLDivElement>) => {
  if (e.buttons !== 1 || e.pointerType !== "mouse") return; // touch already pans natively
  e.currentTarget.scrollBy(-e.movementX, -e.movementY);
};

const Home = () => {
  const [now, setNow] = useState(time);
  const [clock, setClock] = useState(false);
  const [top, setTop] = useState(0);
  const [filter, setFilter] = useState("ALL");
  const [tab, setTab] = useState("journeys");
  const [fixtures, setFixtures] = useState(true);
  const [preview, setPreview] = useState(false);
  const work = useRef<HTMLElement>(null);
  const hero = slots(photosIn("hero"), 3);
  const screens = slots(photosIn("screens"), 12);
  const shots = photosIn("projects");
  const panels = projects.length + 1;
  const step = (by: number) => setTab(tabs[(tabs.indexOf(tab) + by + tabs.length) % tabs.length]);
  const next = tabs[(tabs.indexOf(tab) + 1) % tabs.length];
  const slug = tab.replace(" ", "-");

  useScrollScenes();

  useEffect(() => {
    const timer = setInterval(() => setNow(time()), 1000);
    // the big heading swaps between the name and the time
    const swap = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : window.setInterval(() => setClock((c) => !c), 4500);
    const seen = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && e.target.classList.add("in")),
      { threshold: 0.15 }
    );
    document.querySelectorAll(".hm .reveal").forEach((n) => seen.observe(n));
    return () => {
      clearInterval(timer);
      clearInterval(swap);
      seen.disconnect();
    };
  }, []);

  // Keyboard users tab into off-screen panels; scroll the page to the focused one.
  const showPanel = (i: number) => {
    const el = work.current;
    if (!el || !el.querySelector(":focus-visible")) return;
    scrollTo({ top: el.offsetTop + ((el.offsetHeight - innerHeight) * i) / Math.max(1, panels - 1) });
  };

  const big = clock ? now.replace(/\s?[ap]m/i, "") : developer.name.toLowerCase();

  return (
    <div className="hm">
      <nav>
        <a href="#about">about me</a>
        <a href="#work">work</a>
        <a href="#play">playground</a>
        <span className="resume" onPointerEnter={() => setPreview(true)} onFocus={() => setPreview(true)}>
          <a href="/resume.pdf" target="_blank" rel="noopener noreferrer">resume</a>
          {preview && <iframe src="/resume.pdf#toolbar=0&view=FitH" title="Résumé preview" tabIndex={-1} />}
        </span>
      </nav>
      <div className="rail" aria-hidden="true">
        <b />
        <svg viewBox="0 0 16 48" width="14" height="42">
          <path d="M4 2h8v32l-4 12-4-12Z" fill="#fbf6ee" stroke="currentColor" strokeWidth="1.6" />
          <path d="M4 9h8M4 34h8M7 43l1 3 1-3" stroke="currentColor" strokeWidth="1.6" fill="none" />
        </svg>
        <span>0%</span>
      </div>
      <Buddy />
      <Arsenal />

      <header className="hero">
        <button className="stack" aria-label="Shuffle photos" onClick={() => setTop(top + 1)}>
          {hero.map((src, i) => (
            <span key={i} data-pos={Math.min(2, (((i - top) % hero.length) + hero.length) % hero.length)}>
              <Photo src={src} label="photo" />
            </span>
          ))}
        </button>
        <h1 aria-label={developer.fullName} onClick={() => setClock(!clock)} onDoubleClick={() => shout("Once a Gooner, always a Gooner.")}>
          {[...big].map((c, i) => <span key={i + c + clock} style={vars({ "--i": i })} aria-hidden="true">{c}</span>)}
        </h1>
        <p className="caption">{clock ? "that’s the time in Bengaluru" : "that’s my name"}</p>
        <p className="intro">
          I’m <b>{developer.fullName}</b>, a {developer.title.toLowerCase()} from <b>{social.location}</b>{" "}
          <span className="city" title="Bengaluru" />. It’s {now} in Bengaluru and I’m probably using{" "}
          {apps.map((a) => (
            <span className="app" key={a.name} title={a.name} style={{ background: a.color }}>{a.short}</span>
          ))}
          .
        </p>
        <ul className="jobs">
          {timeline.map((e) => (
            <li key={e.position}>
              <span>{year(e.period)}</span>
              <i aria-hidden="true">{badges[e.company] ?? "RV"}</i>
              <b>{e.company}</b>
              <span>{e.position}</span>
            </li>
          ))}
        </ul>
      </header>

      <div className="scene welcome" data-scene>
        <div className="pin">
          <h2 aria-label={words.join(" ")}>
            {words.map((w, i) => <span key={i} style={vars({ "--i": i })} aria-hidden="true">{w} </span>)}
          </h2>
          <Suspense fallback={null}><Goggles /></Suspense>
          <p className="keep">keep scrolling ↓</p>
          <div className="shade"><p>let’s go look inside.</p></div>
          <a className="skip" href="#work">skip to work →</a>
        </div>
      </div>

      <section className="scene work" id="work" data-scene ref={work} style={vars({ "--n": panels })}>
        <div className="pin">
          <h2 className="sr">Featured work</h2>
          {projects.map((p, i) => (
            <article className="project" key={p.id} style={vars({ "--i": i })} onFocus={() => showPanel(i)}>
              <h3>{p.title}</h3>
              <small>{p.category}</small>
              <p className="by">{p.technologies}</p>
              <div className="card">
                <div>
                  <p>{p.description}</p>
                  <p className="links">
                    <a href={p.github} target="_blank" rel="noopener noreferrer">GitHub ↗</a>
                    {p.live && <a href={p.live} target="_blank" rel="noopener noreferrer">Live demo ↗</a>}
                  </p>
                </div>
                <figure><Photo src={shots[i]} label={`${p.title} screenshot`} /></figure>
              </div>
            </article>
          ))}
          <article className="project more" style={vars({ "--i": projects.length })} onFocus={() => showPanel(projects.length)}>
            <h3>More work</h3>
            <ul>
              {more.map(([name, detail]) => (
                <li key={name}><b>{name}</b><small>{detail}</small></li>
              ))}
            </ul>
            <p className="links">
              <Link to="/myworks">all works ↗</Link>
              <a href={contact.github} target="_blank" rel="noopener noreferrer">GitHub ↗</a>
            </p>
          </article>
          <a className="skip" href="#screens">skip ahead →</a>
        </div>
      </section>

      <div className="scene screens" id="screens" data-scene>
        <div className="pin">
          <h2>some of my <em>screens.</em></h2>
          <svg className="range" viewBox="0 0 1200 300" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 210 90 130l60 45 110-120 95 100 70-50 120 115 130-170 120 140 80-60 110 90 90-75 125 105v120H0Z" fill="#8d8780" />
            <path d="m260 55-45 49 30-8 18 24 16-22 34 20ZM675 50l-48 62 32-12 20 30 18-28 36 16Z" fill="#f6f3ee" />
            <path d="M0 260 140 180l90 60 130-90 140 110 110-75 150 95 130-120 120 90 90-50 100 60v40H0Z" fill="#d6cfc5" />
          </svg>
          <div className="wall">
            {[0, 1, 2, 3].map((col) => (
              <div key={col} style={vars({ "--dir": col % 2 ? -1 : 1 })}>
                {screens.filter((_, i) => i % 4 === col).map((src, i) => (
                  <figure key={i}><Photo src={src} label="screen" /></figure>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      <section id="play">
        <h2 className="reveal">the playground.</h2>
        <div className="filters">
          {["ALL", ...groups.map((g) => g.title)].map((f) => (
            <button key={f} aria-pressed={f === filter} onClick={() => setFilter(f)}>{f.toLowerCase()}</button>
          ))}
        </div>
        <div className="grid">
          {groups
            .filter((g) => filter === "ALL" || g.title === filter)
            .flatMap((g) => g.tools.map((t) => ({ key: g.title + t, name: t })))
            .map((t, i) => (
              <span className="pop" key={filter + t.key} style={vars({ "--i": i })}><span className="tile">{t.name}</span></span>
            ))}
          <Link className="tile play" to="/play">play chess with me →</Link>
          <button className="tile play red" onClick={() => volley(7)}>fire the cannon ⚽</button>
        </div>
      </section>

      <section id="about">
        <h2 className="reveal">a little more <em>about me.</em></h2>
        <p className="hand reveal">yes, I have too many tabs open</p>
        <div className="window reveal">
          <div className="tabs">
            <span className="dots" aria-hidden="true"><i /><i /><i /></span>
            {fixtures && (
              <span className="fake">
                Arsenal fixtures
                <button aria-label="Close tab" onClick={() => { setFixtures(false); shout("Bold of you to close that tab."); volley(4); }}>×</button>
              </span>
            )}
            <span className="fake">Stack Overflow</span>
            <b>omesh</b>
            {tabs.map((t) => (
              <button key={t} aria-pressed={t === tab} onClick={() => setTab(t)}>{t}</button>
            ))}
          </div>
          <div className="address">
            <button onClick={() => step(-1)} aria-label="Previous tab">←</button>
            <button onClick={() => step(1)} aria-label="Next tab">→</button>
            <button onClick={() => volley(1)} aria-label="Reload">↻</button>
            <span>omeshsengar.com/<b>{slug}</b></span>
          </div>
          <div className="panel">
            {tab === "journeys" || tab === "off hours" ? (
              <div className="board" onPointerMove={drag} data-lenis-prevent tabIndex={0} aria-label={`${tab} photos, drag to look around`}>
                <div>
                  {slots(photosIn(slug), 12).map((src, i) => <Photo key={i} src={src} label={tab} />)}
                </div>
              </div>
            ) : (
              <div className="words">
                {tab === "me" && <p>{about.description}</p>}
                {tab === "awards" &&
                  achievements.items.map((a) => <p key={a.title}><b>{a.title}</b><br />{a.detail}</p>)}
                {tab === "numbers" && (
                  <>
                    {achievements.stats.map((s) => (
                      <p key={s.label}><b>{s.value.toFixed(s.decimals)}{s.suffix}</b> {s.label}</p>
                    ))}
                    <p><b>49</b> matches Arsenal went unbeaten (not mine, but I count it)</p>
                  </>
                )}
              </div>
            )}
            {(tab === "journeys" || tab === "off hours") && <p className="drag"><b>{tab}</b> <span>drag me around</span></p>}
            <button className="next" onClick={() => step(1)}>next: <b>{next}</b> ↓</button>
          </div>
        </div>
      </section>

      <footer id="contact">
        <h2 className="reveal big">that’s<br />all<br />from<br />my<br />side.</h2>
        <p className="reveal going">now I’m going to watch the Arsenal.</p>
        <svg className="skyline reveal" viewBox="0 0 1200 300" aria-hidden="true">
          <path className="ink" pathLength="1" d="M0 290C200 280 380 250 470 190S560 80 600 40c40 40 40 100 130 150s170 40 220-30c60 80 130 120 250 130" />
          <path className="ink arch" pathLength="1" d="M470 190Q600 90 730 190" />
          <path d="M150 62h560" stroke="#a89585" strokeDasharray="6 8" />
          <text x="150" y="50">INVINCIBLE ZONE — 49 UNBEATEN</text>
          <circle cx="600" cy="40" r="6" fill="#421e0a" />
          <text x="614" y="45">N5 · 1886</text>
        </svg>
        <div className="outro">
          <div>
            <h3>see you at the Emirates.</h3>
            <p>Highbury is flats now, the Emirates is home, and every season is the season. Which is precisely why I can’t leave it alone.</p>
            <p className="hand">victoria concordia crescit 🤞</p>
          </div>
          <div>
            <a className="button" href="/resume.pdf" target="_blank" rel="noopener noreferrer">resume ↗</a>
            <a className="mail" href={`mailto:${contact.email}`}>{contact.email}</a>
            <p className="socials">
              {([["GitHub", "gh", "#24211f", contact.github], ["LinkedIn", "in", "#0a66c2", contact.linkedin], ["X", "𝕏", "#111", contact.twitter], ["Instagram", "ig", "#c13584", contact.instagram]] as const).map(([name, short, color, href]) => (
                <a key={name} href={href} aria-label={name} style={{ background: color }} target="_blank" rel="noopener noreferrer">{short}</a>
              ))}
            </p>
          </div>
        </div>
        <p className="legal">© {new Date().getFullYear()} {developer.fullName} · {social.location} <span>psst: type “coyg”</span></p>
      </footer>
    </div>
  );
};

export default Home;
