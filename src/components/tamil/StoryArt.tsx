import type { CSSProperties, ReactNode } from "react";
import type { TaLook } from "@/lib/content";

// Cartoon art for the story player, drawn in a 640 × 360 scene.
// Backdrops come in three layers (far, mid, near) so the camera can move them at different speeds (parallax).
// Characters are rigged like a 2D skeleton: body → legs, upper body → arms, head → eyes, mouth.
// Each part takes a CSS animation, so the player can make a character walk, talk, bow, jump or cry.
export const W = 640;
export const H = 360;
export const GROUND = 318;

const sky = (id: string, top: string, bottom: string) => (
  <defs>
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor={top} />
      <stop offset="1" stopColor={bottom} />
    </linearGradient>
  </defs>
);

function Tree({ x, y, s = 1, c = "#2f855a" }: { x: number; y: number; s?: number; c?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className="fx-sway">
        <rect x="-5" y="-40" width="10" height="42" fill="#7b4a2a" />
        <circle cx="0" cy="-58" r="28" fill={c} />
        <circle cx="-18" cy="-44" r="18" fill={c} />
        <circle cx="18" cy="-44" r="18" fill={c} />
        <circle cx="-8" cy="-66" r="9" fill="#fff" opacity="0.12" />
      </g>
    </g>
  );
}
function Palm({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-3 0 Q2 -50 8 -95 L13 -95 Q8 -50 4 0Z" fill="#8a5a33" />
      <g className="fx-sway">
        {[-60, -25, 15, 50, 85].map((a) => (
          <path key={a} d="M10 -95 q30 -14 55 4 q-28 -6 -55 -1z" fill="#2f855a" transform={`rotate(${a} 10 -95)`} />
        ))}
      </g>
    </g>
  );
}
function Hut({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-40" y="-45" width="80" height="45" fill="#d6a86b" />
      <path d="M-52 -42 L0 -88 L52 -42Z" fill="#a0522d" />
      <rect x="-10" y="-30" width="20" height="30" fill="#5b3a1e" />
      <rect x="18" y="-34" width="14" height="12" fill="#5b3a1e" />
    </g>
  );
}
function Cloud({ x, y, s = 1, delay = 0 }: { x: number; y: number; s?: number; delay?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className="fx-drift" style={{ animationDelay: `${-delay}s` }} fill="#fff" opacity="0.9">
        <ellipse cx="0" cy="0" rx="46" ry="18" />
        <ellipse cx="28" cy="-10" rx="30" ry="16" />
        <ellipse cx="-24" cy="-6" rx="22" ry="13" />
      </g>
    </g>
  );
}
function Stars() {
  return (
    <g fill="#fff">
      {[[40, 30], [120, 70], [210, 25], [300, 60], [380, 22], [470, 50], [560, 28], [610, 80], [90, 120], [520, 110], [250, 100], [340, 130]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 3 ? 1.4 : 2.2} className="fx-twinkle" style={{ animationDelay: `${(i * 0.37) % 2.4}s` }} />
      ))}
    </g>
  );
}
function Water({ y, h, c, light }: { y: number; h: number; c: string; light: string }) {
  return (
    <g>
      <rect x="-40" y={y} width={W + 80} height={h} fill={c} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <path key={i} d={`M${(i * 113) % 600} ${y + 10 + (i % 3) * (h / 4)} q14 -5 28 0 q14 5 28 0`} stroke={light} strokeWidth="3" fill="none"
          strokeLinecap="round" className="fx-ripple-line" style={{ animationDelay: `${-i * 0.6}s` }} />
      ))}
    </g>
  );
}

export type Layers = { far: ReactNode; mid: ReactNode; near: ReactNode };

/** A backdrop as three layers. Unknown names fall back to a plain sky and ground. */
export function backdrop(bg: string): Layers {
  switch (bg) {
    case "river":
      return {
        far: <>{sky("s-river", "#7cc4f0", "#d9f1ff")}<rect x="-80" y="-60" width={W + 160} height={H + 120} fill="url(#s-river)" /><circle cx="540" cy="60" r="26" fill="#fde68a" /><Cloud x={120} y={60} /><Cloud x={400} y={40} s={0.8} delay={9} /></>,
        mid: <><path d="M-40 190 Q160 150 320 185 T680 175 V360 H-40Z" fill="#6fae5a" /><Tree x={70} y={200} s={0.9} /><Tree x={580} y={196} s={1.1} c="#276749" /></>,
        near: <><Water y={232} h={70} c="#2b7bb9" light="#bfe3ff" /><rect x="-40" y="296" width={W + 80} height="80" fill="#8bbf5e" /><Palm x={500} y={300} s={0.9} /></>,
      };
    case "forest":
      return {
        far: <>{sky("s-forest", "#8fd3a8", "#e8f7d8")}<rect x="-80" y="-60" width={W + 160} height={H + 120} fill="url(#s-forest)" /></>,
        mid: <>{[30, 120, 210, 300, 390, 480, 570].map((x, i) => <Tree key={x} x={x} y={250 + (i % 2) * 8} s={1.4} c={i % 2 ? "#276749" : "#2f855a"} />)}</>,
        near: <><rect x="-40" y="270" width={W + 80} height="110" fill="#5a8f3c" />{[60, 250, 450].map((x) => <Tree key={x} x={x} y={300} s={0.7} c="#38a169" />)}</>,
      };
    case "palace":
      return {
        far: <>{sky("s-pal", "#f6c177", "#fde8c8")}<rect x="-80" y="-60" width={W + 160} height={H + 120} fill="url(#s-pal)" /><Cloud x={80} y={50} s={0.7} /></>,
        mid: (
          <g fill="#e9d5a8" stroke="#b7925a" strokeWidth="2">
            <rect x="150" y="110" width="340" height="190" />
            <path d="M150 110 L320 40 L490 110Z" fill="#c0842f" />
            <rect x="290" y="70" width="60" height="40" />
            {[180, 240, 380, 440].map((x) => <rect key={x} x={x} y="150" width="24" height="150" />)}
            <path d="M300 300 V220 a20 20 0 0 1 40 0 V300Z" fill="#7a4b1c" />
            <path d="M320 40 V18 l22 7 -22 7" fill="#e53e3e" stroke="none" className="fx-flag" />
          </g>
        ),
        near: <><rect x="-40" y="300" width={W + 80} height="80" fill="#c9a46a" /><rect x="-40" y="300" width={W + 80} height="6" fill="#00000022" /></>,
      };
    case "court":
      return {
        far: <>{sky("s-court", "#5b2a86", "#2d1b4e")}<rect x="-80" y="-60" width={W + 160} height={H + 120} fill="url(#s-court)" /></>,
        mid: (
          <g>
            {[60, 170, 470, 580].map((x) => <rect key={x} x={x - 14} y="40" width="28" height="270" fill="#a47be0" opacity="0.6" />)}
            <rect x="250" y="150" width="140" height="120" rx="10" fill="#d69e2e" />
            <rect x="268" y="120" width="104" height="60" rx="30" fill="#b7791f" />
            <path d="M-40 30 H680" stroke="#f6e05e" strokeWidth="6" />
            {[110, 530].map((x) => <g key={x} transform={`translate(${x} 110)`}><path d="M-6 0 h12 l-2 24 h-8z" fill="#b7791f" /><path d="M0 -18 q8 10 0 18 q-8 -8 0 -18" fill="#f6ad55" className="fx-flame" /></g>)}
          </g>
        ),
        near: <><rect x="-40" y="300" width={W + 80} height="80" fill="#6b46c1" /><rect x="-40" y="300" width={W + 80} height="6" fill="#00000022" /></>,
      };
    case "village":
    case "field":
      return {
        far: <>{sky("s-vil", "#9bd7ff", "#fff3d6")}<rect x="-80" y="-60" width={W + 160} height={H + 120} fill="url(#s-vil)" /><circle cx="560" cy="60" r="30" fill="#fbd38d" className="fx-glow" /><Cloud x={160} y={70} s={0.9} /><Cloud x={380} y={45} s={0.7} delay={12} /></>,
        mid: (
          <>
            <path d="M-40 210 Q180 170 340 205 T680 195 V360 H-40Z" fill={bg === "field" ? "#9ccc65" : "#b5d98a"} />
            {bg === "field" && [0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M-40 ${235 + i * 18} H680`} stroke="#7cb342" strokeWidth="5" />)}
            {bg === "village" && <><Hut x={120} y={262} s={1.1} /><Hut x={470} y={250} s={0.9} /><Palm x={300} y={250} s={1} /></>}
          </>
        ),
        near: <><rect x="-40" y="300" width={W + 80} height="80" fill={bg === "field" ? "#8d6e3f" : "#c9a46a"} />{bg === "village" && <Palm x={600} y={305} s={1.1} />}</>,
      };
    case "home":
      return {
        far: <rect x="-80" y="-60" width={W + 160} height={H + 120} fill="#f3e3c3" />,
        mid: (
          <>
            <rect x="-40" y="0" width={W + 80} height="40" fill="#e2c99b" />
            <rect x="70" y="80" width="120" height="100" rx="6" fill="#9bd7ff" stroke="#8b5e34" strokeWidth="8" />
            <path d="M130 80 V180 M70 130 H190" stroke="#8b5e34" strokeWidth="5" />
            <rect x="430" y="90" width="140" height="18" fill="#8b5e34" />
            <rect x="450" y="60" width="26" height="30" fill="#c05621" />
            <rect x="490" y="66" width="22" height="24" fill="#2b6cb0" />
            <path d="M560 36 v26" stroke="#4a5568" strokeWidth="2" /><path d="M548 62 h24 l-6 14 h-12z" fill="#fefcbf" className="fx-glow" />
          </>
        ),
        near: <><rect x="-40" y="296" width={W + 80} height="80" fill="#b7844f" /><rect x="200" y="300" width="240" height="16" rx="6" fill="#e9b949" opacity="0.8" /></>,
      };
    case "school":
      return {
        far: <rect x="-80" y="-60" width={W + 160} height={H + 120} fill="#e6eef7" />,
        mid: <><rect x="140" y="50" width="360" height="160" rx="8" fill="#2f5d3a" stroke="#8b5e34" strokeWidth="10" /><path d="M180 100 h120 M180 130 h200 M180 160 h90" stroke="#e2f0d9" strokeWidth="5" strokeLinecap="round" /></>,
        near: <><rect x="-40" y="296" width={W + 80} height="80" fill="#a0aec0" /><rect x="40" y="250" width="90" height="12" fill="#8b5e34" /><rect x="510" y="250" width="90" height="12" fill="#8b5e34" /></>,
      };
    case "city":
      return {
        far: <>{sky("s-city", "#90cdf4", "#e2e8f0")}<rect x="-80" y="-60" width={W + 160} height={H + 120} fill="url(#s-city)" /><Cloud x={500} y={50} s={0.7} /></>,
        mid: (
          <>
            {[[20, 120, 90], [120, 80, 70], [200, 140, 100], [310, 60, 80], [400, 110, 90], [500, 70, 70], [580, 130, 60]].map(([x, y, w], i) => (
              <g key={i}>
                <rect x={x} y={y} width={w} height={300 - y} fill={["#4a5568", "#718096", "#2d3748"][i % 3]} />
                {Array.from({ length: Math.floor((300 - y) / 30) }, (_, r) => (
                  <rect key={r} x={x + 12} y={y + 14 + r * 30} width={w - 24} height="10" fill="#fefcbf" opacity="0.7" />
                ))}
              </g>
            ))}
          </>
        ),
        near: <><rect x="-40" y="296" width={W + 80} height="80" fill="#4a5568" /><path d="M-40 328 H680" stroke="#f7fafc" strokeWidth="4" strokeDasharray="30 22" /></>,
      };
    case "sea":
      return {
        far: <>{sky("s-sea", "#63b3ed", "#ebf8ff")}<rect x="-80" y="-60" width={W + 160} height={H + 120} fill="url(#s-sea)" /><circle cx="110" cy="70" r="28" fill="#fbd38d" className="fx-glow" /></>,
        mid: <><Water y={170} h={140} c="#2b6cb0" light="#90cdf4" /><g className="fx-bob" style={{ transformOrigin: "430px 205px" }}><g transform="translate(430 205)"><path d="M-50 0 H50 L35 22 H-35Z" fill="#8b5e34" /><path d="M0 0 V-70 L40 -10Z" fill="#f7fafc" /></g></g></>,
        near: <><rect x="-40" y="296" width={W + 80} height="80" fill="#f6e05e" opacity="0.85" /><Palm x={60} y={300} s={1} /></>,
      };
    case "night":
      return {
        far: <>{sky("s-night", "#0b1033", "#2a2f6b")}<rect x="-80" y="-60" width={W + 160} height={H + 120} fill="url(#s-night)" /><Stars /><circle cx="520" cy="80" r="44" fill="#fefcbf" opacity="0.15" className="fx-glow" /><circle cx="520" cy="80" r="34" fill="#fefcbf" /></>,
        mid: <><path d="M-40 230 Q200 200 360 228 T680 220 V360 H-40Z" fill="#1c2a4a" /><Tree x={90} y={235} s={1.1} c="#1e3a2f" /></>,
        near: <rect x="-40" y="300" width={W + 80} height="80" fill="#22304f" />,
      };
    case "garden":
      return {
        far: <>{sky("s-gar", "#a7e3ff", "#fff0f5")}<rect x="-80" y="-60" width={W + 160} height={H + 120} fill="url(#s-gar)" /><Cloud x={320} y={55} s={0.8} /></>,
        mid: <><rect x="-40" y="220" width={W + 80} height="140" fill="#7cc576" /><Tree x={80} y={230} s={1.2} c="#38a169" /><Tree x={570} y={226} s={1.3} c="#2f855a" /></>,
        near: (
          <>
            {Array.from({ length: 16 }, (_, i) => (
              <g key={i} transform={`translate(${20 + i * 40} ${248 + (i % 3) * 18})`}>
                <path d="M0 0 V22" stroke="#2f855a" strokeWidth="3" />
                <g className="fx-sway" style={{ animationDelay: `${-i * 0.3}s` }}><circle r="8" fill={["#f56565", "#ed64a6", "#f6e05e", "#9f7aea"][i % 4]} /><circle r="3" fill="#fff" /></g>
              </g>
            ))}
            <rect x="-40" y="304" width={W + 80} height="76" fill="#68a95f" />
          </>
        ),
      };
    case "stage":
      return {
        far: <rect x="-80" y="-60" width={W + 160} height={H + 120} fill="#1a1032" />,
        mid: <><ellipse cx="320" cy="300" rx="260" ry="40" fill="#fbd38d" opacity="0.25" className="fx-glow" /><path d="M-40 0 H130 Q110 180 140 360 H-40Z" fill="#9b2c2c" /><path d="M680 0 H510 Q530 180 500 360 H680Z" fill="#9b2c2c" /></>,
        near: <><path d="M-40 0 H680 V40 Q320 70 -40 40Z" fill="#c53030" /><rect x="-40" y="300" width={W + 80} height="80" fill="#5a3a1e" /></>,
      };
    case "hill":
      return {
        far: <>{sky("s-hill", "#90cdf4", "#f0fff4")}<rect x="-80" y="-60" width={W + 160} height={H + 120} fill="url(#s-hill)" /><Cloud x={500} y={70} s={0.8} /></>,
        mid: (
          <>
            <path d="M-40 260 L120 110 L220 220 L330 70 L470 230 L560 130 L680 210 V360 H-40Z" fill="#4a7c59" />
            <path d="M330 70 L300 110 L330 105 L360 112Z" fill="#f7fafc" />
            <path d="M318 120 Q326 200 312 300" stroke="#bee3f8" strokeWidth="14" fill="none" opacity="0.9" />
            <path d="M318 120 Q326 200 312 300" stroke="#fff" strokeWidth="4" fill="none" strokeDasharray="10 14" className="fx-fall" />
          </>
        ),
        near: <><rect x="-40" y="296" width={W + 80} height="80" fill="#5a8f3c" /><Tree x={90} y={300} s={0.8} /><Tree x={540} y={300} s={0.9} /></>,
      };
    case "sky":
      return {
        far: <>{sky("s-sky", "#4fd1c5", "#e6fffa")}<rect x="-80" y="-60" width={W + 160} height={H + 120} fill="url(#s-sky)" /></>,
        mid: <>{[[90, 80, 0], [300, 50, 7], [500, 100, 14]].map(([x, y, d]) => <Cloud key={x} x={x} y={y} delay={d} />)}</>,
        near: <rect x="-40" y="300" width={W + 80} height="80" fill="#81c784" />,
      };
    default:
      return {
        far: <>{sky("s-def", "#b794f4", "#faf5ff")}<rect x="-80" y="-60" width={W + 160} height={H + 120} fill="url(#s-def)" /></>,
        mid: null,
        near: <rect x="-40" y="300" width={W + 80} height="80" fill="#9f7aea" />,
      };
  }
}

/** Water and a long boat in front of everyone (Guha's boat on the Ganges). */
export function Boat({ from, to }: { from: number; to: number }) {
  return (
    <g>
      <Water y={292} h={90} c="#2b7bb9" light="#bfe3ff" />
      <path d={`M${from - 30} ${GROUND - 4} H${to + 30} L${to + 8} ${GROUND + 26} H${from - 8} Z`} fill="#8b5e34" stroke="#5b3a1e" strokeWidth="3" />
      <path d={`M${from - 22} ${GROUND + 6} H${to + 22}`} stroke="#a47148" strokeWidth="3" />
    </g>
  );
}

const SKIN = ["#8d5524", "#a0662f", "#c68642", "#e0ac69"];

/** CSS animations for each part of a rigged character (empty = idle). */
export type Rig = {
  body?: string;
  legL?: string;
  legR?: string;
  upper?: string;
  armL?: string;
  armR?: string;
  head?: string;
  mouth?: string;
  tears?: string;
  blinkDelay?: number;
};
const a = (animation?: string): CSSProperties | undefined => (animation ? { animation } : undefined);

/** A rigged person. Feet at (0, 0); about 150 tall (children smaller). */
export function Figure({ look, mood = "calm", rig = {} }: { look: TaLook; mood?: string; rig?: Rig }) {
  const female = look.sex === "f";
  const old = look.age === "old";
  const skin = look.skin ?? SKIN[1];
  const cloth = look.cloth ?? (female ? "#d53f8c" : "#3182ce");
  const hairC = old ? "#d9d9d9" : "#1a1a1a";
  const brow = mood === "angry" ? "M-11 -137 l7 3 M11 -137 l-7 3" : mood === "sad" ? "M-11 -135 l7 -2 M11 -135 l-7 -2" : "";
  const mouth =
    mood === "happy" ? <path d="M-6 -121 q6 6 12 0" stroke="#4a2511" strokeWidth="2" fill="none" />
    : mood === "sad" ? <path d="M-6 -118 q6 -5 12 0" stroke="#4a2511" strokeWidth="2" fill="none" />
    : mood === "surprised" ? <circle cx="0" cy="-120" r="3" fill="#4a2511" />
    : mood === "angry" ? <path d="M-6 -120 h12" stroke="#4a2511" strokeWidth="2" />
    : <path d="M-5 -121 q5 3 10 0" stroke="#4a2511" strokeWidth="2" fill="none" />;
  const veil = look.extra === "veil";
  const legC = female ? skin : "#2d3748";
  return (
    <g className="fg-body" style={a(rig.body)}>
      <g className="fg-leg" style={a(rig.legL)}><rect x="-11" y="-55" width="9" height="55" rx="3" fill={legC} /><rect x="-13" y="-4" width="12" height="5" rx="2" fill="#3b2a1a" /></g>
      <g className="fg-leg" style={a(rig.legR)}><rect x="2" y="-55" width="9" height="55" rx="3" fill={legC} /><rect x="1" y="-4" width="12" height="5" rx="2" fill="#3b2a1a" /></g>
      <g className="fg-upper" style={a(rig.upper)}>
        {(look.hair === "long" || (female && !look.hair)) && !veil && <path d="M-19 -134 Q-24 -95 -16 -88 H16 Q24 -95 19 -134Z" fill={hairC} />}
        {female ? <path d="M-15 -104 H15 L26 -12 H-26Z" fill={cloth} /> : <path d="M-17 -104 H17 L14 -50 H-14Z" fill={cloth} />}
        {!female && <path d="M-14 -52 H14 L15 -36 H-15Z" fill="#f7fafc" />}
        {look.extra === "shawl" && <path d="M-16 -104 L16 -60 L12 -55 L-18 -98Z" fill="#f6e05e" />}
        <g className="fg-arm" style={a(rig.armL)}>
          <rect x="-26" y="-102" width="8" height="46" rx="4" fill={cloth} />
          <circle cx="-22" cy="-55" r="4.5" fill={skin} />
        </g>
        <g className="fg-arm" style={a(rig.armR)}>
          <rect x="18" y="-102" width="8" height="46" rx="4" fill={cloth} />
          <circle cx="22" cy="-55" r="4.5" fill={skin} />
        </g>
        {old && <path d="M30 -56 L36 0" stroke="#7b4a2a" strokeWidth="4" strokeLinecap="round" />}
        <g className="fg-head" style={a(rig.head)}>
          {look.hair === "bun" && <circle cx="0" cy="-152" r="9" fill={hairC} />}
          <rect x="-5" y="-112" width="10" height="9" fill={skin} />
          {veil && <path d="M-21 -128 Q-22 -156 0 -156 Q22 -156 21 -128 L24 -98 H-24Z" fill={cloth} />}
          <circle cx="0" cy="-128" r={veil ? 14 : 17} fill={skin} />
          {!veil && look.hair !== "bald" && look.hair !== "cap" && look.extra !== "turban" && (
            <path d={female || look.hair === "long" ? "M-18 -130 Q-16 -150 0 -147 Q16 -150 18 -130 Q8 -142 -18 -130Z" : "M-17 -130 Q-15 -149 0 -147 Q15 -149 17 -130 Q2 -140 -17 -130Z"} fill={hairC} />
          )}
          {look.hair === "cap" && <path d="M-16 -136 Q0 -158 16 -136Z" fill="#f7fafc" stroke="#cbd5e0" />}
          <circle cx="-6" cy="-128" r="2.4" fill="#e53e3e" opacity={mood === "happy" ? 0.25 : 0} transform="translate(-4 6)" />
          <g className="fg-eyes" style={{ animationDelay: `${rig.blinkDelay ?? 0}s` }}>
            <circle cx="-6" cy="-130" r="2" fill="#1a1a1a" />
            <circle cx="6" cy="-130" r="2" fill="#1a1a1a" />
          </g>
          {brow && <path d={brow} stroke="#1a1a1a" strokeWidth="2" />}
          {mouth}
          <ellipse cx="0" cy="-119" rx="4" ry="3.2" fill="#4a2511" className="fg-mouth" style={a(rig.mouth)} />
          {look.extra === "beard" && <path d="M-14 -124 Q0 -98 14 -124 Q8 -114 0 -114 Q-8 -114 -14 -124Z" fill={hairC} />}
          {look.extra === "specs" && <g stroke="#1a1a1a" strokeWidth="1.6" fill="none"><circle cx="-6" cy="-130" r="5" /><circle cx="6" cy="-130" r="5" /><path d="M-1 -130 h2" /></g>}
          {look.extra === "crown" && <path d="M-15 -142 L-15 -158 L-8 -150 L0 -162 L8 -150 L15 -158 L15 -142Z" fill="#ecc94b" stroke="#b7791f" />}
          {look.extra === "turban" && <path d="M-18 -134 Q-20 -158 0 -158 Q20 -158 18 -134 Q0 -146 -18 -134Z" fill="#f6ad55" />}
          {look.extra === "feather" && <path d="M10 -144 q14 -26 6 -40 q-10 18 -12 38Z" fill="#38a169" />}
          {rig.tears && (
            <g fill="#63b3ed">
              <ellipse cx="-7" cy="-124" rx="1.8" ry="2.6" className="fg-tear" style={a(rig.tears)} />
              <ellipse cx="7" cy="-124" rx="1.8" ry="2.6" className="fg-tear" style={a(rig.tears)} />
            </g>
          )}
        </g>
      </g>
    </g>
  );
}

/** A rigged parrot: body bob and flapping wings. */
export function Parrot({ flying = false }: { flying?: boolean }) {
  return (
    <g className="pw-body">
      <path d="M-4 -2 L-14 24 L-2 6Z" fill="#2f855a" />
      <ellipse cx="0" cy="-20" rx="14" ry="20" fill="#38a169" />
      <path d="M-4 -28 q-26 -6 -30 12 q16 -2 30 2Z" fill="#2f855a" className={flying ? "pw-wing fast" : "pw-wing"} />
      <circle cx="0" cy="-44" r="11" fill="#48bb78" />
      <path d="M9 -46 q10 2 4 10 q-4 -3 -6 -6Z" fill="#e53e3e" />
      <circle cx="3" cy="-47" r="2" fill="#1a1a1a" />
      <path d="M-5 -36 q5 4 10 0" stroke="#e53e3e" strokeWidth="2" fill="none" />
    </g>
  );
}

/** Scene effects (2D VFX). Each loops softly, except the one-shot flash and splash. */
export function Fx({ kind, at = 0 }: { kind: string; at?: number }) {
  const d = (ms: number) => ({ animationDelay: `${ms}ms` });
  switch (kind) {
    case "rain":
      return (
        <g stroke="#bee3f8" strokeWidth="2" strokeLinecap="round" opacity="0.8">
          {Array.from({ length: 46 }, (_, i) => (
            <line key={i} x1={(i * 53) % 700 - 20} y1={-20 - ((i * 37) % 200)} x2={(i * 53) % 700 - 26} y2={-6 - ((i * 37) % 200)} className="fx-rain" style={{ animationDelay: `${-(i * 0.13) % 0.8}s` }} />
          ))}
        </g>
      );
    case "fire":
      return (
        <g transform="translate(560 300)">
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(${(i - 1) * 22} 0)`}>
              <path d="M0 0 q-22 -30 0 -70 q22 40 0 70" fill="#d04a00" className="fx-flame" style={{ animationDelay: `${-i * 0.11}s` }} />
              <path d="M0 0 q-12 -18 0 -42 q12 24 0 42" fill="#fae670" className="fx-flame" style={{ animationDelay: `${-i * 0.07}s` }} />
            </g>
          ))}
          {[0, 1, 2, 3].map((i) => <circle key={i} cx={(i - 1.5) * 14} cy="-80" r="12" fill="#666" className="fx-smoke" style={{ animationDelay: `${i * 0.4}s` }} />)}
        </g>
      );
    case "burst":
      // The sacrificial fire flaring up behind someone who rises: a one-shot burst.
      return (
        <g className="fx-burst" style={d(at)}>
          {Array.from({ length: 12 }, (_, i) => (
            <path key={i} d="M0 -30 L6 -90 L-6 -90Z" fill={i % 2 ? "#fae670" : "#f6ad55"} transform={`rotate(${i * 30})`} />
          ))}
          <circle r="34" fill="#fbd38d" opacity="0.7" />
        </g>
      );
    case "smoke":
      return <g>{[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={100 + i * 110} cy="290" r="18" fill="#cbd5e0" className="fx-smoke" style={{ animationDelay: `${i * 0.5}s` }} />)}</g>;
    case "sparkle":
      return (
        <g fill="#fae670">
          {[[120, 80], [220, 140], [330, 60], [430, 120], [520, 70], [270, 210], [470, 200]].map(([x, y], i) => (
            <path key={i} d="M0 -9 L2.4 -2.4 L9 0 L2.4 2.4 L0 9 L-2.4 2.4 L-9 0 L-2.4 -2.4Z" transform={`translate(${x} ${y})`} className="fx-sparkle" style={{ animationDelay: `${i * 0.35}s` }} />
          ))}
        </g>
      );
    case "leaves":
    case "petals":
      return (
        <g>
          {Array.from({ length: 12 }, (_, i) => (
            <ellipse key={i} cx={(i * 57) % 640} cy={-20} rx="6" ry="3" fill={kind === "petals" ? ["#f687b3", "#fbb6ce", "#f6e05e"][i % 3] : ["#d69e2e", "#68d391", "#dd6b20"][i % 3]}
              className="fx-leaf" style={{ animationDelay: `${-(i * 0.9) % 7}s` }} />
          ))}
        </g>
      );
    case "splash":
      return (
        <g transform="translate(320 300)" className="fx-splash" style={d(at)}>
          {[-50, -25, 0, 25, 50].map((x, i) => <circle key={i} cx={x * 0.4} cy="0" r="5" fill="#bee3f8" className="fx-drop" style={{ ["--dx" as string]: `${x}px`, animationDelay: `${at}ms` }} />)}
          <ellipse rx="10" ry="3" fill="none" stroke="#e2f3ff" strokeWidth="3" className="fx-ring" style={d(at)} />
        </g>
      );
    case "ripples":
      return (
        <g fill="none" stroke="#e2f3ff" strokeWidth="2">
          {[[180, 268], [420, 276], [300, 255]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="22" ry="5" className="fx-ripple" style={{ animationDelay: `${i * 0.8}s` }} />)}
        </g>
      );
    case "stars":
      return <Stars />;
    default:
      return null;
  }
}
