import type { CSSProperties, ReactNode } from "react";
import type { InviteEvent } from "../../schema";
import { colors } from "./theme";

/*
 * Hand-drawn SVG motifs. Pure functions of their props (no hooks, no CSS
 * classes that matter for layout) so the website and the video share them.
 * Stroked paths carry pathLength="1" so either renderer can "draw" them by
 * animating stroke-dashoffset from 1 to 0.
 */

type SvgProps = { size?: number | string; color?: string; style?: CSSProperties; className?: string };

const petal = (r0: number, r1: number, w: number) => {
  const mid = -(r0 + r1) / 2;
  return `M0 ${-r0} Q${w} ${mid} 0 ${-r1} Q${-w} ${mid} 0 ${-r0}Z`;
};

const ring = (n: number, render: (angle: number, i: number) => ReactNode) =>
  Array.from({ length: n }, (_, i) => render((360 / n) * i, i));

export function Mandala({ size = 400, color = colors.gold, style, className, strokeWidth = 0.7 }: SvgProps & { strokeWidth?: number }) {
  const line = { fill: "none", stroke: color, strokeWidth, pathLength: 1 } as const;
  return (
    <svg viewBox="-100 -100 200 200" width={size} height={size} style={style} className={className} aria-hidden="true">
      <circle r="10" {...line} />
      {ring(8, (a, i) => <path key={`a${i}`} d={petal(12, 36, 9)} transform={`rotate(${a})`} {...line} />)}
      <circle r="38" {...line} />
      {ring(16, (a, i) => <path key={`b${i}`} d={petal(40, 62, 7)} transform={`rotate(${a})`} {...line} />)}
      <circle r="64" {...line} />
      {ring(24, (a, i) => <path key={`c${i}`} d={petal(66, 86, 6)} transform={`rotate(${a + 7.5})`} {...line} />)}
      <circle r="88" {...line} />
      {ring(48, (a, i) => <circle key={`d${i}`} r="1.1" cx="0" cy="-93" transform={`rotate(${a})`} fill={color} />)}
      <circle r="98" {...line} strokeWidth={strokeWidth * 0.6} />
    </svg>
  );
}

const archPath =
  "M20 420 L20 172 Q20 122 60 110 Q62 72 104 62 Q120 30 150 14 Q180 30 196 62 Q238 72 240 110 Q280 122 280 172 L280 420";

/** Cusped temple-style arch, drawn as a double gold line. */
export function Arch({ color = colors.gold, style, className }: SvgProps) {
  return (
    <svg viewBox="0 0 300 420" preserveAspectRatio="none" style={style} className={className} aria-hidden="true">
      <path d={archPath} fill="none" stroke={color} strokeWidth="1.6" pathLength={1} />
      <path d={archPath} fill="none" stroke={color} strokeWidth="0.7" pathLength={1} transform="translate(15 16) scale(0.9 0.962)" />
      <circle cx="150" cy="6" r="3" fill={color} />
    </svg>
  );
}

/**
 * Marigold garland (toran). On the web each strand sways with the
 * `toran-strand` CSS animation; the video passes `time` (seconds) instead and
 * the sway is computed, because CSS animations do not render frame-accurately.
 */
export function Toran({ strands = 13, time, style, className, flowers = [colors.marigold, colors.saffron] }: { strands?: number; time?: number; style?: CSSProperties; className?: string; flowers?: [string, string] }) {
  const width = 600;
  const gap = width / (strands - 1);
  return (
    <svg viewBox={`0 0 ${width} 190`} style={style} className={className} aria-hidden="true" preserveAspectRatio="xMidYMin meet">
      <path d={`M0 6 H${width}`} stroke={colors.gold} strokeWidth="2" />
      {Array.from({ length: strands }, (_, i) => {
        const beads = 4 + Math.round(4 * Math.abs(Math.cos((i / (strands - 1)) * Math.PI * 2)));
        const x = i * gap;
        const sway = time === undefined ? undefined : `rotate(${Math.sin(time * 1.7 + i * 0.7) * 3.2} ${x} 6)`;
        return (
          <g
            key={i}
            className={time === undefined ? "toran-strand" : undefined}
            transform={sway}
            style={time === undefined ? { animationDelay: `${-i * 0.37}s` } : undefined}
          >
            <path d={`M${x} 6 V${20 + beads * 15}`} stroke={colors.leaf} strokeWidth="1" />
            {Array.from({ length: beads }, (_, b) => (
              <circle key={b} cx={x} cy={18 + b * 15} r="7" fill={flowers[b % 2]} stroke="rgba(90,30,10,.35)" strokeWidth="0.6" />
            ))}
            <path d={`M${x} ${14 + beads * 15} q-7 12 0 24 q7 -12 0 -24Z`} fill={colors.leaf} />
          </g>
        );
      })}
    </svg>
  );
}

export function Lotus({ size = 120, color = colors.rose, style, className }: SvgProps) {
  return (
    <svg viewBox="-70 -70 140 80" width={size} style={style} className={className} aria-hidden="true">
      {[-64, -40, -20, 20, 40, 64, 0].map((a) => (
        <path key={a} d="M0 0 Q15 -30 0 -62 Q-15 -30 0 0Z" transform={`rotate(${a})`} fill={color} fillOpacity={a === 0 ? 0.95 : 0.6} stroke={colors.maroon} strokeWidth="0.8" />
      ))}
      <path d="M-58 4 Q0 14 58 4" fill="none" stroke={colors.leaf} strokeWidth="1.6" />
    </svg>
  );
}

/** Oil lamp. The flame group is tagged so the renderer can make it flicker. */
export function Diya({ size = 64, flameScale = 1, style, className }: SvgProps & { flameScale?: number }) {
  return (
    <svg viewBox="-40 -64 80 84" width={size} style={style} className={className} aria-hidden="true">
      <g data-flame="" transform={`scale(${2 - flameScale} ${flameScale})`} style={{ transformOrigin: "0px -14px", transformBox: "view-box" }}>
        <path d="M0 -14 Q14 -30 0 -58 Q-14 -30 0 -14Z" fill={colors.marigold} />
        <path d="M0 -16 Q7 -27 0 -42 Q-7 -27 0 -16Z" fill="#FFF3C4" />
      </g>
      <path d="M-34 -12 Q0 34 34 -12 Q0 -2 -34 -12Z" fill={colors.saffron} stroke={colors.maroon} strokeWidth="1" />
      <path d="M-14 16 H14" stroke={colors.maroon} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function Divider({ color = colors.gold, width = 220, style, className }: { color?: string; width?: number | string; style?: CSSProperties; className?: string }) {
  return (
    <svg viewBox="0 0 220 16" width={width} style={style} className={className} aria-hidden="true">
      <path d="M0 8 H92 M128 8 H220" stroke={color} strokeWidth="1" />
      <path d="M110 1 L117 8 L110 15 L103 8Z" fill={color} />
      <circle cx="97" cy="8" r="1.6" fill={color} />
      <circle cx="123" cy="8" r="1.6" fill={color} />
    </svg>
  );
}

/** Small line icon for each kind of ceremony. */
export function EventIcon({ kind, size = 44, color = colors.maroon }: { kind: InviteEvent["kind"]; size?: number; color?: string }) {
  const s = { fill: "none", stroke: color, strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  const art: Record<InviteEvent["kind"], ReactNode> = {
    // paisley
    mehendi: (
      <>
        <path d="M12 26 C4 14 12 4 22 6 C32 8 32 22 22 22 C17 22 16 16 20 14" {...s} />
        <path d="M12 26 C16 30 24 30 28 26" {...s} />
      </>
    ),
    // sun
    haldi: (
      <>
        <circle cx="18" cy="18" r="6.5" {...s} />
        {ring(8, (a, i) => <path key={i} d="M18 5 V8.5" transform={`rotate(${a} 18 18)`} {...s} />)}
      </>
    ),
    // dholak
    sangeet: (
      <>
        <ellipse cx="9" cy="18" rx="4" ry="9" {...s} />
        <ellipse cx="27" cy="18" rx="4" ry="9" {...s} />
        <path d="M9 9 H27 M9 27 H27 M12 11 L24 25 M12 25 L24 11" {...s} />
      </>
    ),
    // sacred fire
    wedding: (
      <>
        <path d="M18 5 C25 13 26 18 22 23 C21 19 19 17 18 15 C17 17 15 19 14 23 C10 18 11 13 18 5Z" {...s} />
        <path d="M8 27 H28 M11 31 H25" {...s} />
      </>
    ),
    // sparkle
    reception: (
      <>
        <path d="M18 5 L21 15 L31 18 L21 21 L18 31 L15 21 L5 18 L15 15Z" {...s} />
      </>
    ),
    other: <circle cx="18" cy="18" r="9" {...s} />,
  };
  return (
    <svg viewBox="0 0 36 36" width={size} height={size} aria-hidden="true">
      {art[kind]}
    </svg>
  );
}
