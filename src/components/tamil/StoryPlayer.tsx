"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Clapperboard, Mic, MicOff, Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import type { TaAct, TaScene, TamilVisual } from "@/lib/content";
import { Boat, backdrop, Figure, Fx, GROUND, H, Parrot, W, type Rig } from "./StoryArt";
import { StorySound, type SoundPlan } from "./storySound";
import "./story.css";

type Story = NonNullable<TamilVisual["story"]>;
type Member = NonNullable<TaScene["cast"]>[number];

// Timing (ms). A walk cycle is 8 poses (contact, down, passing, up × 2) in 700 ms; crossing the stage takes 1.6 s.
const CYCLE = 700;
const WALK = 1600;
const MOVE = 700; // camera move to a new speaker (damped)
const ZOOM = 1.32; // dialogue close-up
type MarkKind = "angry" | "alert" | "think" | "tear" | "joy";
const MARKS: Partial<Record<TaAct, MarkKind>> = { angry: "angry", jump: "alert", think: "think", cry: "tear", happy: "joy" };

/** A small comic mark over a character's head (drawn, not an emoji), centred on 0,0. */
function Mark({ kind }: { kind: MarkKind }) {
  const ink = { stroke: "#1c1530", strokeWidth: 2.2, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  if (kind === "angry")
    return <g {...ink} fill="none" stroke="#dc2626" strokeWidth={3.4}><path d="M-11 -4 Q-4 -4 -4 -11 M4 -11 Q4 -4 11 -4 M11 4 Q4 4 4 11 M-4 11 Q-4 4 -11 4" /></g>;
  if (kind === "alert")
    return <g {...ink} fill="#fbbf24"><path d="M-4 -16 h8 l-2 18 h-4 z" /><circle cy="9" r="4" /></g>;
  if (kind === "think")
    return <g {...ink} fill="#fff"><circle cx="-12" cy="10" r="3" /><circle cx="-5" cy="2" r="4.5" /><ellipse cx="8" cy="-10" rx="13" ry="9" /></g>;
  if (kind === "tear")
    return <path {...ink} fill="#7dd3fc" d="M0 -14 C6 -5 9 0 9 5 A9 9 0 0 1 -9 5 C-9 0 -6 -5 0 -14 Z" />;
  return <path {...ink} fill="#fde047" d="M0 -15 L4 -4 L15 0 L4 4 L0 15 L-4 4 L-15 0 L-4 -4 Z" />;
}

type Bubble = { id: string; text: string; start: number; dur: number };
type Actor = Member & { x0: number; x1: number; x2: number; enter: number | null; leave: number | null; actAt: number | null; talk: Bubble | null };
type Plan = { actors: Actor[]; bubbles: Bubble[]; total: number; cam: { t: number; z: number; fx: number; fy: number }[]; shakeAt: number | null; flashAt: number | null };

const at = (x: number) => (x / 100) * W;

/** Turns a scene into a timeline: walk-ins, then each speech in turn (the camera follows the speaker), actions, walk-outs. */
function plan(scene: TaScene, kids: Set<string>): Plan {
  const members = scene.cast ?? [];
  let t = 300;
  const actors: Actor[] = members.map((m) => {
    const x1 = at(m.x);
    return { ...m, x0: m.from === "left" ? -70 : m.from === "right" ? W + 70 : x1, x1, x2: m.exit === "left" ? -90 : m.exit === "right" ? W + 90 : x1, enter: null, leave: null, actAt: null, talk: null };
  });
  let k = 0;
  for (const a of actors) if (a.from) a.enter = 150 + 260 * k++;
  t = k ? 150 + 260 * (k - 1) + WALK + 200 : 500;
  // Actions of characters who don't speak happen together, before the speeches.
  const silent = actors.filter((a) => a.act && !a.say);
  silent.forEach((a, i) => { a.actAt = t + i * 180; });
  if (silent.length) t += silent.some((a) => a.act === "rise" || a.act === "bow") ? 1700 : 1200;
  const bubbles: Bubble[] = [];
  for (const a of actors) {
    if (!a.say) continue;
    const dur = Math.max(2400, Math.min(6500, 1500 + a.say.length * 65));
    const b = { id: a.id, text: a.say, start: t, dur };
    if (a.act) a.actAt = a.act === "rise" ? t : t + 150;
    if (a.act === "rise") b.start = t + 900;
    a.talk = b;
    bubbles.push(b);
    t = b.start + dur + 200;
  }
  const leaving = actors.filter((a) => a.exit);
  leaving.forEach((a, i) => { a.leave = t + i * 250; });
  if (leaving.length) t += WALK + 250 * (leaving.length - 1);
  const read = Math.min(15000, 900 + scene.caption.length * 45);
  const total = Math.max(t + 900, 6000, read);

  // Camera: wide, then a damped move to each speaker (kept inside the scene), back to wide at the end.
  const cam: Plan["cam"] = [{ t: 0, z: 1, fx: W / 2, fy: H / 2 }];
  if (scene.camera !== "wide" && bubbles.length && actors.length > 1) {
    for (const b of bubbles) {
      const a = actors.find((x) => x.id === b.id)!;
      const prev = cam[cam.length - 1];
      cam.push({ ...prev, t: b.start });
      cam.push({ t: b.start + MOVE, z: ZOOM, fx: a.x1, fy: GROUND - (kids.has(a.id) ? 95 : 125) });
    }
    const end = bubbles[bubbles.length - 1];
    cam.push({ ...cam[cam.length - 1], t: end.start + end.dur });
    cam.push({ t: Math.min(total, end.start + end.dur + 900), z: 1, fx: W / 2, fy: H / 2 });
  } else if (scene.camera !== "wide" && actors.length) {
    // One person or no speech: a slow push in (a "Ken Burns" move) toward the cast.
    const mid = actors.reduce((n, a) => n + a.x1, 0) / actors.length;
    cam.push({ t: total, z: 1.12, fx: mid, fy: H * 0.55 });
  }
  const strong = actors.find((a) => a.actAt !== null && (a.act === "rise" || a.act === "angry" || a.act === "jump"));
  const shakeAt = scene.shake ? (strong ? strong.actAt! + (strong.act === "rise" ? 650 : 0) : 400) : null;
  const riser = actors.find((a) => a.act === "rise");
  return { actors, bubbles, total, cam, shakeAt, flashAt: riser ? riser.actAt! + 650 : scene.fx?.includes("lightning") ? 900 : null };
}

/** translate + scale that puts (fx, fy) in the middle at zoom z, never showing past the scene's edges. */
function frame(z: number, fx: number, fy: number) {
  const tx = Math.min(0, Math.max(W - W * z, W / 2 - fx * z));
  const ty = Math.min(0, Math.max(H - H * z, H * 0.5 - fy * z));
  return { tx, ty };
}

/** Camera keyframes. `depth` < 1 moves a far layer less (parallax); `unit` "%" is for the HTML speech layer. */
function camKeyframes(name: string, p: Plan, depth = 1, unit: "px" | "%" = "px") {
  const steps = p.cam.map((c) => {
    const z = 1 + (c.z - 1) * depth;
    const { tx, ty } = frame(z, c.fx, c.fy);
    const [x, y] = unit === "%" ? [(tx / W) * 100, (ty / H) * 100] : [tx, ty];
    return `${Math.min(100, (c.t / p.total) * 100).toFixed(2)}% { transform: translate(${x.toFixed(2)}${unit}, ${y.toFixed(2)}${unit}) scale(${z.toFixed(3)}); animation-timing-function: cubic-bezier(.45,.05,.25,1); }`;
  });
  return `@keyframes ${name} { ${steps.join(" ")} }`;
}

/** Part animations for one character: walk cycle while moving, talking while speaking, then the action. */
function rigFor(a: Actor, idx: number): { rig: Rig; mark: { icon: MarkKind; at: number } | null } {
  const parts: Record<keyof Omit<Rig, "blinkDelay">, string[]> = { body: [], legL: [], legR: [], upper: [], armL: [], armR: [], head: [], mouth: [], tears: [] };
  parts.upper.push(`fg-breathe 3200ms ease-in-out ${-idx * 700}ms infinite`);
  const walk = (start: number) => {
    const n = Math.ceil(WALK / CYCLE);
    parts.legL.push(`fg-leg-a ${CYCLE}ms linear ${start}ms ${n}`);
    parts.legR.push(`fg-leg-b ${CYCLE}ms linear ${start}ms ${n}`);
    parts.armL.push(`fg-arm-b ${CYCLE}ms linear ${start}ms ${n}`);
    parts.armR.push(`fg-arm-a ${CYCLE}ms linear ${start}ms ${n}`);
    parts.body.push(`fg-bob ${CYCLE / 2}ms ease-in-out ${start}ms ${n * 2}`);
  };
  if (a.enter !== null) walk(a.enter);
  if (a.leave !== null) walk(a.leave);
  if (a.talk) {
    parts.mouth.push(`fg-talk 260ms steps(1) ${a.talk.start}ms ${Math.round(a.talk.dur / 260)}`);
    parts.head.push(`fg-nod 1100ms ease-in-out ${a.talk.start}ms ${Math.max(1, Math.floor(a.talk.dur / 1100))}`);
  }
  const t = a.actAt;
  if (t !== null) {
    switch (a.act) {
      case "wave": parts.armR.push(`fg-wave 1700ms ease-in-out ${t}ms`); break;
      case "point": parts.armR.push(`fg-point 900ms ease-out ${t}ms forwards`); break;
      case "bow": parts.upper.push(`fg-bow 1500ms ease-in-out ${t}ms forwards`); break;
      case "cry": parts.head.push(`fg-droop 900ms ease-out ${t}ms forwards`); parts.tears.push(`fg-tear 1100ms ease-in ${t}ms infinite`); break;
      case "angry": parts.body.push(`fg-shake 600ms linear ${t}ms 2`); parts.armR.push(`fg-fist 900ms ease-out ${t}ms forwards`); break;
      case "jump": parts.body.push(`fg-jump 950ms ease-in-out ${t}ms`); break;
      case "happy": parts.body.push(`fg-hop 650ms ease-in-out ${t}ms 2`); break;
      case "rise": parts.body.push(`fg-rise 1400ms cubic-bezier(.3,.1,.2,1) ${t}ms both`); break;
      case "think": parts.head.push(`fg-tilt 900ms ease-out ${t}ms forwards`); break;
    }
  }
  const rig: Rig = { blinkDelay: (idx * 1.3) % 4 };
  for (const [k, v] of Object.entries(parts)) if (v.length) rig[k as keyof typeof parts] = v.join(", ");
  const icon = a.act ? MARKS[a.act] : undefined;
  return { rig, mark: icon && t !== null ? { icon, at: t + (a.act === "rise" ? 600 : 100) } : null };
}

/** What the sound engine needs from a scene's timeline: footsteps, speech, actions, effects and the mood of the music. */
function soundPlan(scene: TaScene, p: Plan): SoundPlan {
  const steps = p.actors.flatMap((a) => [a.enter, a.leave].filter((t): t is number => t !== null)
    .flatMap((t) => Array.from({ length: Math.floor(WALK / (CYCLE / 2)) }, (_, k) => t + k * (CYCLE / 2))));
  const sad = p.actors.some((a) => a.act === "cry" || a.mood === "sad");
  const tense = Boolean(scene.shake) || p.actors.some((a) => a.act === "angry");
  return {
    total: p.total,
    bg: scene.bg,
    fx: scene.fx ?? [],
    mood: tense ? "tense" : sad ? "sad" : "bright",
    steps,
    bubbles: p.bubbles.map((b) => ({ start: b.start, dur: b.dur, text: b.text })),
    acts: p.actors.filter((a) => a.act && a.actAt !== null).map((a) => ({ act: a.act!, at: a.actAt! })),
    shakeAt: p.shakeAt,
    flashAt: p.flashAt,
  };
}

/** The browser's Tamil voice, if the device has one. */
function tamilVoice() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  return window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith("ta")) ?? null;
}

/** One scene of the cartoon. Every movement is a CSS animation timed from the scene's start, so pausing freezes it exactly. */
function SceneView({ scene, story, uid, live, paused }: { scene: TaScene; story: Story; uid: string; live: boolean; paused: boolean }) {
  const cast = new Map(story.cast.map((c) => [c.id, c]));
  const kids = new Set(story.cast.filter((c) => c.look.age === "child" || c.look.kind === "parrot").map((c) => c.id));
  const p = plan(scene, kids);
  const layers = backdrop(scene.bg);
  const name = `cam-${uid}`;
  const css = live ? [camKeyframes(name, p), camKeyframes(`${name}-far`, p, 0.35), camKeyframes(`${name}-ui`, p, 1, "%")].join("\n") : "";
  const cam = (n: string) => (live ? { animation: `${n} ${p.total}ms linear 0ms both` } : undefined);
  const boatXs = p.actors.map((a) => a.x1);

  return (
    <div className={`sp-scene ${paused ? "paused" : ""} ${live ? "" : "still"}`} style={live && p.shakeAt !== null ? { animation: `sp-shake 500ms linear ${p.shakeAt}ms` } : undefined}>
      {css && <style>{css}</style>}
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={scene.title ?? scene.caption} preserveAspectRatio="xMidYMid slice">
        <g className="sp-cam" style={cam(`${name}-far`)}>{layers.far}{scene.fx?.includes("stars") && <Fx kind="stars" />}</g>
        <g className="sp-cam" style={cam(name)}>
          {layers.mid}
          {scene.fx?.filter((f) => f === "fire" || f === "smoke").map((f) => <Fx key={f} kind={f} />)}
          {layers.near}
          {scene.fx?.includes("ripples") && <Fx kind="ripples" />}
          {(scene.props ?? []).map((pr, k) => (
            <text key={k} x={at(pr.x)} y={(pr.y / 100) * H} fontSize={pr.size ?? 34} textAnchor="middle" className="sp-prop" style={live ? { animationDelay: `${300 + k * 250}ms` } : undefined}>{pr.icon}</text>
          ))}
          {scene.boat && boatXs.length > 0 && <g className="fx-bob" style={{ transformOrigin: `${(Math.min(...boatXs) + Math.max(...boatXs)) / 2}px ${GROUND}px` }}><Boat from={Math.min(...boatXs)} to={Math.max(...boatXs)} /></g>}
          <g className={scene.boat ? "fx-bob" : undefined} style={scene.boat ? { transformOrigin: `${W / 2}px ${GROUND}px` } : undefined}>
            {p.actors.map((a, idx) => {
              const who = cast.get(a.id);
              if (!who) return null;
              const { rig, mark } = live ? rigFor(a, idx) : { rig: {} as Rig, mark: null };
              const moves = [
                a.enter !== null ? `sp-move ${WALK}ms ease-in-out ${a.enter}ms both` : "",
                a.leave !== null ? `sp-leave ${WALK}ms ease-in ${a.leave}ms forwards` : "",
              ].filter(Boolean).join(", ");
              const child = who.look.age === "child";
              const style = {
                transform: `translate(${a.x1}px, ${GROUND}px)`,
                ["--x0" as string]: `${a.x0}px`, ["--x1" as string]: `${a.x1}px`, ["--x2" as string]: `${a.x2}px`, ["--gy" as string]: `${GROUND}px`,
                ...(live && moves ? { animation: moves } : {}),
              };
              const parrot = who.look.kind === "parrot";
              return (
                <g key={a.id} className="sp-actor" style={style}>
                  {parrot ? (
                    <g transform="translate(0 -70) scale(1.3)"><g className={a.act === "fly" && live ? "pw-fly" : ""} style={a.act === "fly" && live && a.actAt !== null ? { animationDelay: `${a.actAt}ms` } : undefined}><Parrot flying={a.act === "fly"} /></g></g>
                  ) : (
                    <g transform={`scale(${(a.flip ? -1 : 1) * (child ? 0.72 : 1)} ${child ? 0.72 : 1})`}><Figure look={who.look} mood={a.mood} rig={rig} /></g>
                  )}
                  {mark && <g transform={`translate(16 ${child ? -140 : -186})`}><g className="sp-mark" style={{ animationDelay: `${mark.at}ms` }}><Mark kind={mark.icon} /></g></g>}
                  {a.act === "rise" && live && a.actAt !== null && <g transform="translate(0 -80)"><Fx kind="burst" at={a.actAt + 600} /></g>}
                  <text y="22" textAnchor="middle" className="sp-name">{who.name}</text>
                </g>
              );
            })}
          </g>
          {scene.fx?.includes("splash") && <Fx kind="splash" at={600} />}
        </g>
        {scene.fx?.filter((f) => f === "rain" || f === "leaves" || f === "petals" || f === "sparkle").map((f) => <Fx key={f} kind={f} />)}
        {live && p.flashAt !== null && <rect width={W} height={H} fill="#fff" className="sp-flash" style={{ animationDelay: `${p.flashAt}ms` }} />}
        {live && scene.fx?.includes("lightning") && <path d="M380 0 L350 90 L372 90 L340 190 L400 80 L376 80 L404 0Z" fill="#fae670" className="sp-bolt" style={{ animationDelay: "900ms" }} />}
      </svg>
      {live && (
        <div className="sp-ui" style={cam(`${name}-ui`)} aria-hidden>
          {p.bubbles.map((b) => {
            const a = p.actors.find((x) => x.id === b.id)!;
            const top = ((GROUND - (kids.has(a.id) ? 120 : 172)) / H) * 100;
            return (
              <div key={b.id} className="sp-bubble" style={{ left: `${Math.min(86, Math.max(14, (a.x1 / W) * 100))}%`, top: `${top}%`, animation: `sp-say ${b.dur}ms ease ${b.start}ms both` }}>
                {b.text}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** A story as a short cartoon: rigged characters walk, talk and act; the camera follows the speaker; captions in Tamil. */
export function StoryPlayer({ story }: { story: Story }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [speak, setSpeak] = useState(false);
  const [round, setRound] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const elapsed = useRef(0);
  const since = useRef(0);
  const spoken = useRef(true);
  const sceneRun = useRef(0);
  const scene = story.scenes[i];
  const last = i === story.scenes.length - 1;
  const cast = new Map(story.cast.map((c) => [c.id, c]));
  const kids = new Set(story.cast.filter((c) => c.look.age === "child" || c.look.kind === "parrot").map((c) => c.id));
  const scenePlan = plan(scene, kids);
  const total = scenePlan.total;
  const sound = useRef<StorySound | null>(null);
  const [soundOn, setSoundOn] = useState(true);
  const audio = () => (sound.current ??= new StorySound());
  /** Called from taps and clicks: browsers only allow sound to start after one. */
  const wake = () => { audio().ensure(); audio().setMuted(!soundOn); audio().resume(); };

  useEffect(() => {
    const find = () => setVoice(tamilVoice());
    find();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.addEventListener("voiceschanged", find);
      return () => window.speechSynthesis.removeEventListener("voiceschanged", find);
    }
  }, []);

  const stopVoice = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
  };
  const go = useCallback((n: number) => {
    stopVoice();
    sceneRun.current++;
    elapsed.current = 0;
    spoken.current = true;
    setI(Math.max(0, Math.min(story.scenes.length - 1, n)));
    setRound((r) => r + 1);
  }, [story.scenes.length]);

  // Narration starts with each scene (if switched on); the scene moves on when both the cartoon and the voice are done.
  useEffect(() => {
    if (!playing || !speak || !voice || elapsed.current > 0) return;
    stopVoice();
    spoken.current = false;
    const text = [scene.caption, ...(scene.cast ?? []).filter((c) => c.say).map((c) => `${cast.get(c.id)?.name ?? ""}: ${c.say}`)].join(". ");
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice;
    u.lang = voice.lang;
    u.rate = 0.92;
    u.onend = () => { spoken.current = true; };
    window.speechSynthesis.speak(u);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, round, speak, voice]);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (!playing) return;
    const run = sceneRun.current;
    since.current = performance.now() - elapsed.current;
    const tick = () => {
      if (run !== sceneRun.current) return;
      elapsed.current = performance.now() - since.current;
      if (elapsed.current >= total + 600 && spoken.current) {
        if (last) { setPlaying(false); elapsed.current = total; }
        else go(i + 1);
        return;
      }
      timer.current = setTimeout(tick, 250);
    };
    timer.current = setTimeout(tick, 250);
    return () => {
      if (timer.current) clearTimeout(timer.current);
      // Only a pause keeps the time; a new scene starts again from zero. (The latest counter is wanted here.)
      // eslint-disable-next-line react-hooks/exhaustive-deps
      if (run === sceneRun.current) elapsed.current = performance.now() - since.current;
    };
  }, [playing, round, total, last, i, go]);

  useEffect(() => () => { stopVoice(); sound.current?.dispose(); }, []);

  // Each new scene schedules its own music and sound effects from its start; pausing suspends them with the picture.
  useEffect(() => {
    if (!started || !sound.current) return;
    sound.current.playScene(soundPlan(scene, scenePlan));
    if (!playing) sound.current.pause();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round, started]);
  useEffect(() => {
    if (!sound.current) return;
    if (playing) sound.current.resume();
    else sound.current.pause();
  }, [playing]);
  useEffect(() => { sound.current?.setMuted(!soundOn); }, [soundOn]);
  useEffect(() => { sound.current?.duck(speak); }, [speak]);

  function toggle() {
    wake();
    if (!started) setStarted(true);
    if (playing) {
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.pause();
      setPlaying(false);
    } else {
      if (last && started && elapsed.current >= total) { go(0); }
      else if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.resume();
      setPlaying(true);
    }
  }

  const done = started && !playing && last && elapsed.current >= total;
  return (
    <figure className="sp" lang="ta" aria-label={story.title ?? "Story"}>
      <div className="sp-stage" onClick={toggle}>
        <SceneView key={`${i}-${round}-${started}`} scene={scene} story={story} uid={`${uid}${i}${round}`} live={started} paused={!playing} />
        {!playing && (
          <button type="button" className={`sp-big ${started ? "small" : ""}`} aria-label={started ? "Resume" : "Play the cartoon"}>
            {done ? <RotateCcw size={started ? 20 : 30} /> : <Play size={started ? 22 : 34} />}
          </button>
        )}
        {!started && <div className="sp-poster-title">{story.title ?? "Story"}<small lang="en">{story.scenes.length} scenes · Cartoon</small></div>}
        <div className="sp-scene-no" lang="en">Scene {i + 1} / {story.scenes.length}</div>
      </div>
      <figcaption key={`cap-${i}`} className="sp-caption" aria-live="polite">
        {scene.title && <b>{scene.title}</b>}
        <span>{scene.caption}</span>
        {(scene.cast ?? []).filter((c) => c.say).map((c) => (
          <span key={c.id} className="sp-said"><b>{cast.get(c.id)?.name}:</b> “{c.say}”</span>
        ))}
      </figcaption>
      <div className="sp-bar">
        <button type="button" onClick={() => { wake(); go(i - 1); }} disabled={i === 0} aria-label="Previous scene"><ChevronLeft size={20} /></button>
        <button type="button" onClick={toggle} className="sp-play" aria-label={playing ? "Pause" : "Play"}>
          {playing ? <Pause size={18} /> : <Play size={18} />}<span lang="en">{playing ? "Pause" : started ? "Resume" : "Watch cartoon"}</span>
        </button>
        <button type="button" onClick={() => { wake(); setStarted(true); go(i + 1); }} disabled={last} aria-label="Next scene"><ChevronRight size={20} /></button>
        <div className="sp-dots" role="tablist" aria-label="Scenes">
          {story.scenes.map((s, k) => (
            <button key={k} type="button" role="tab" aria-selected={k === i} aria-label={`Scene ${k + 1}${s.title ? `: ${s.title}` : ""}`} onClick={() => { wake(); setStarted(true); go(k); }} className={k < i ? "seen" : ""} />
          ))}
        </div>
        <button type="button" onClick={() => { wake(); setSoundOn(!soundOn); }} aria-pressed={soundOn} aria-label={soundOn ? "Sound on" : "Sound off"} title={soundOn ? "Sound on" : "Sound off"}>
          {soundOn ? <Volume2 size={19} /> : <VolumeX size={19} />}
        </button>
        {voice && (
          <button type="button" onClick={() => { setSpeak(!speak); stopVoice(); spoken.current = true; }} aria-pressed={speak} aria-label="Read aloud in Tamil" title="Read aloud in Tamil">
            {speak ? <Mic size={19} /> : <MicOff size={19} />}
          </button>
        )}
      </div>
      <p className="sp-note" lang="en"><Clapperboard size={14} aria-hidden /> StudyBuddy cartoon, to help you remember the story. In the exam, use the details from the textbook.</p>
    </figure>
  );
}
