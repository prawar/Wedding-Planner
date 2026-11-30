import { createContext, useContext, type CSSProperties, type ReactNode } from "react";
import { AbsoluteFill, Audio, Easing, Img, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { formatDay, formatShortDay, formatTime } from "../../format";
import type { Invite, InviteEvent, Lang } from "../../schema";
import { Toran } from "../mangalam/motifs";

/*
 * "Haveli": an illustrated journey along a Rajasthani street.
 *
 * Everything lives on one wide "world" plane that a virtual camera pans and
 * zooms across. Names appear on a cloth scroll, and each event is a painted
 * scene inside a carved window that the camera pushes into. The whole film is
 * a pure function of the frame number.
 *
 * Artwork: public/templates/haveli (see meta.json for the measured sizes).
 */

export const FPS = 30;
const W = 1080;
const H = 1920;
const art = (name: string) => staticFile(`templates/haveli/${name}`);

// ---- World layout -------------------------------------------------------

const TILE_W = 3413;
/** Plain stretches of wall in each street tile where a scroll or window can hang. */
const SLOTS = { a: [1060, 2400], b: [1250, 2150] };
const tileKind = (i: number) => (i % 2 === 0 ? "a" : "b");
const tileFlipped = (i: number) => Math.floor(i / 2) % 2 === 1;

function slotXs(count: number) {
  const xs: number[] = [];
  for (let i = 0; xs.length < count; i++) {
    const local = SLOTS[tileKind(i)].map((x) => (tileFlipped(i) ? TILE_W - x : x)).sort((p, q) => p - q);
    xs.push(...local.map((x) => i * TILE_W + x));
  }
  return xs.slice(0, count);
}

const GROUND = 1715; // where feet stand
const WALL_BASE = 1655; // seated figures sit back against the wall, behind the elephant's path

// Scroll (920x1466 artwork, blank centre measured at [187,119]–[731,1266])
const SCROLL = { scale: 0.66, top: 600, w: 920, h: 1466, inner: [187, 119, 731, 1266] as const, tassel: 1385 };
const SCROLL_CAM = { y: 866, z: 1.4 };
const TEXT_SCALE = 1.34;

// Window frame (946x1480 artwork, opening measured at [215,326]–[731,1240])
const FRAME = { scale: 0.7, top: 250, w: 946, h: 1480, opening: [215, 323, 731, 1240] as const };
/** The part of the opening the camera lands on: 9:16, clear of the arch corners. */
const TARGET = { w: 440, top: 453 };
const WINDOW_CAM = {
  y: FRAME.top + (TARGET.top + (TARGET.w * 16) / 9 / 2) * FRAME.scale,
  z: W / (TARGET.w * FRAME.scale),
};

// ---- Timeline -----------------------------------------------------------

const T = { introPan: 80, scrollZoom: 45, scrollHold: 215, pan: 62, zoomIn: 38, scene: 112, zoomOut: 28, closingHold: 165, monogram: 120 };

type Key = { f: number; x: number; y: number; z: number; ex: number };

function buildTimeline(invite: Invite) {
  const n = invite.events.length;
  const slots = slotXs(n + 2);
  const [introX, closingX] = [slots[0], slots[n + 1]];
  const keys: Key[] = [];
  let f = 0;
  const key = (dur: number, x: number, y: number, z: number, ex: number) => {
    f += dur;
    keys.push({ f, x, y, z, ex });
  };
  const parked = (x: number) => x + 700; // the elephant walks on and waits just past a close-up

  key(0, 560, 960, 1, -520);
  key(T.introPan, introX, 960, 1, introX - 300);
  key(T.scrollZoom, introX, SCROLL_CAM.y, SCROLL_CAM.z, parked(introX));
  const introScroll = { x: introX, unrollAt: f - 30, textAt: f + 8 };
  key(T.scrollHold, introX, SCROLL_CAM.y, SCROLL_CAM.z + 0.06, parked(introX));

  const events = invite.events.map((event, i) => {
    const x = slots[i + 1];
    key(T.pan, x, 960, 1, x - 310);
    key(T.zoomIn, x, WINDOW_CAM.y, WINDOW_CAM.z, x - 240);
    const start = f;
    key(T.scene, x, WINDOW_CAM.y - 14, WINDOW_CAM.z * 1.07, x + 120);
    const end = f;
    key(T.zoomOut, x, 960, 1, x + 260);
    return { event, x, start, end };
  });

  key(T.pan, closingX, 960, 1, closingX - 330);
  key(T.scrollZoom, closingX, SCROLL_CAM.y, SCROLL_CAM.z, parked(closingX));
  const closingScroll = { x: closingX, unrollAt: f - 30, textAt: f + 8 };
  key(T.closingHold, closingX, SCROLL_CAM.y, SCROLL_CAM.z + 0.05, parked(closingX));
  const monogramAt = f - 8;
  key(T.monogram, closingX, SCROLL_CAM.y, SCROLL_CAM.z + 0.12, parked(closingX));

  return { keys, slots, introScroll, closingScroll, events, monogramAt, duration: f, tiles: Math.ceil((n + 2) / 2) };
}

export const haveliDuration = (invite: Invite) => buildTimeline(invite).duration;

/** When each event's scene is on screen, for interactive overlays on the website. */
export const haveliEventWindows = (invite: Invite) => buildTimeline(invite).events.map(({ event, start, end }) => ({ event, start, end }));

const inOut = Easing.inOut(Easing.cubic);
const out = Easing.bezier(0.16, 1, 0.3, 1);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

function sample(keys: Key[], frame: number, prop: "x" | "y" | "z" | "ex") {
  const i = Math.max(1, keys.findIndex((k) => k.f >= frame));
  const [a, b] = [keys[i - 1], keys[i] ?? keys[keys.length - 1]];
  if (b.f === a.f) return b[prop];
  return interpolate(frame, [a.f, b.f], [a[prop], b[prop]], { ...clamp, easing: inOut });
}

const rise = (frame: number, at: number, len = 22) => interpolate(frame, [at, at + len], [0, 1], { ...clamp, easing: out });

// ---- Typography ---------------------------------------------------------

const font = {
  script: (lang: Lang) => (lang === "hi" ? '"Tiro Devanagari Hindi", serif' : '"Great Vibes", cursive'),
  serif: (lang: Lang) => (lang === "hi" ? '"Tiro Devanagari Hindi", serif' : '"Cormorant Garamond", serif'),
  body: '"Mukta", sans-serif',
  deva: '"Tiro Devanagari Hindi", serif',
};

const text = {
  invocation: "॥ श्री गणेशाय नमः ॥",
  title: { en: "Wedding Invitation", hi: "शुभ विवाह निमंत्रण" },
  cordially: { en: "We cordially invite you to the wedding celebration of", hi: "के शुभ विवाह में आप सादर आमंत्रित हैं" },
  with: { en: "with", hi: "संग" },
  blessings: { en: "Heavenly Blessings", hi: "आशीर्वाद" },
  awaiting: { en: "Awaiting to Welcome You", hi: "आपकी प्रतीक्षा में" },
  rsvp: { en: "RSVP", hi: "संपर्क" },
  withLove: { en: "With Love", hi: "सप्रेम" },
} as const;

const fit = (s: string, base: number, comfortable: number) => Math.round(base * Math.min(1, comfortable / Math.max(Array.from(s).length, 1)));
const firstLetter = (s: string) => [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(s)][0]?.segment ?? "";

// ---- Camera -------------------------------------------------------------

/*
 * Each world element is placed on screen individually from the camera
 * position, rather than scaling one giant container: a single layer tens of
 * thousands of pixels wide exceeds the browser's texture limits when zoomed
 * and renders as garbage. Anything off screen is skipped.
 */
type Cam = { x: number; y: number; z: number };
const CamContext = createContext<Cam>({ x: W / 2, y: H / 2, z: 1 });
const useCam = () => useContext(CamContext);
const toScreen = (c: Cam, x: number, y: number) => ({ left: (x - c.x) * c.z + W / 2, top: (y - c.y) * c.z + H / 2 });
function onScreen(c: Cam, x: number, y: number, w: number, h: number, pad = 260) {
  const { left, top } = toScreen(c, x, y);
  return left < W + pad && left + w * c.z > -pad && top < H + pad && top + h * c.z > -pad;
}

/** An image at world position (x, y) with world size (w, h). */
function WImg({ src, x, y, w, h, style }: { src: string; x: number; y: number; w: number; h: number; style?: CSSProperties }) {
  const c = useCam();
  if (!onScreen(c, x, y, w, h)) return null;
  return <Img src={src} style={{ position: "absolute", ...toScreen(c, x, y), width: w * c.z, height: h * c.z, ...style }} />;
}

/** A small group laid out in world units and scaled as one piece. */
function WGroup({ x, y, w, h, children }: { x: number; y: number; w: number; h: number; children: ReactNode }) {
  const c = useCam();
  if (!onScreen(c, x, y, w, h, 700)) return null;
  return <div style={{ position: "absolute", ...toScreen(c, x, y), width: w, height: h, transformOrigin: "0 0", transform: `scale(${c.z})` }}>{children}</div>;
}

// ---- World pieces -------------------------------------------------------

function Street({ tiles }: { tiles: number }) {
  return (
    <>
      {Array.from({ length: tiles }, (_, i) => (
        <WImg key={i} src={art(`street-${tileKind(i)}.jpg`)} x={i * TILE_W} y={0} w={TILE_W + 2} h={H} style={{ transform: tileFlipped(i) ? "scaleX(-1)" : undefined }} />
      ))}
      {/* A carved pillar hides each join between two street paintings. */}
      {Array.from({ length: tiles - 1 }, (_, i) => (
        <Pillar key={i} x={(i + 1) * TILE_W} />
      ))}
    </>
  );
}

function Pillar({ x }: { x: number }) {
  const stone = "linear-gradient(90deg,#a9742c 0%,#e2b260 22%,#f0c87c 50%,#d9a650 78%,#9c6a26 100%)";
  return (
    <WGroup x={x - 110} y={0} w={220} h={H}>
      <div style={{ position: "absolute", left: 30, right: 30, top: 0, bottom: 0, background: stone, boxShadow: "0 0 40px rgba(80,40,0,.45)" }} />
      {[0, 150, 1560, H - 150].map((top, i) => (
        <div key={i} style={{ position: "absolute", left: i % 3 === 0 ? 0 : 14, right: i % 3 === 0 ? 0 : 14, top, height: i % 3 === 0 ? 150 : 60, background: stone, borderRadius: 10, boxShadow: "0 6px 14px rgba(80,40,0,.35)" }} />
      ))}
      {/* marigold garland wound down the shaft */}
      {Array.from({ length: 34 }, (_, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            top: 230 + i * 39,
            left: 110 - 17 + Math.sin(i * 0.9) * 46,
            width: 34,
            height: 34,
            borderRadius: "50%",
            background: i % 2 ? "#e9862a" : "#f2a93b",
            boxShadow: "inset -4px -5px 8px rgba(140,60,0,.45)",
          }}
        />
      ))}
    </WGroup>
  );
}

// Elephant artwork split into a body and four legs (see scripts/process-art.py).
const ELEPHANT = { w: 1288, h: 985, legTop: 680, legH: 305, legs: [[60, 195], [330, 155], [590, 180], [850, 202]] as const };

function Elephant({ x, speed, frame }: { x: number; speed: number; frame: number }) {
  const s = 0.58;
  const walking = Math.min(1, Math.abs(speed) / 5);
  const step = frame * 0.3;
  const bob = Math.abs(Math.sin(step)) * -8 * walking;
  const tilt = Math.sin(step) * 0.9 * walking + Math.sin(frame * 0.05) * 0.35;
  return (
    <WGroup x={x - (ELEPHANT.w * s) / 2} y={GROUND - ELEPHANT.h * s} w={ELEPHANT.w * s} h={ELEPHANT.h * s}>
      <div style={{ position: "absolute", inset: 0, transformOrigin: "50% 100%", transform: `translateY(${bob}px) rotate(${tilt}deg)`, filter: "drop-shadow(0 18px 14px rgba(90,50,0,.35))" }}>
        {/* Legs swing from the hip in diagonal pairs; the body is drawn over the joints. */}
        {ELEPHANT.legs.map(([lx, lw], i) => {
          const phase = step + (i % 2 ? Math.PI : 0);
          const swing = Math.sin(phase) * 9 * walking;
          const lift = Math.max(0, Math.cos(phase)) * -10 * walking;
          return (
            <Img
              key={i}
              src={art(`elephant-leg${i}.webp`)}
              style={{ position: "absolute", left: lx * s, top: ELEPHANT.legTop * s, width: lw * s, height: ELEPHANT.legH * s, transformOrigin: "50% 22%", transform: `translateY(${lift}px) rotate(${swing}deg)` }}
            />
          );
        })}
        <Img src={art("elephant-body.webp")} style={{ position: "absolute", left: 0, top: 0, width: ELEPHANT.w * s, height: ELEPHANT.h * s }} />
      </div>
    </WGroup>
  );
}

function WindowScene({ x, event }: { x: number; event: InviteEvent }) {
  const s = FRAME.scale;
  const [ox, oy, ox2, oy2] = FRAME.opening;
  const left = x - (FRAME.w * s) / 2;
  return (
    <>
      <WImg src={art(`scene-${sceneFor(event.kind)}.jpg`)} x={left + ox * s} y={FRAME.top + oy * s} w={(ox2 - ox) * s} h={(oy2 - oy) * s} style={{ objectFit: "cover" }} />
      <WImg src={art("frame.webp")} x={left} y={FRAME.top} w={FRAME.w * s} h={FRAME.h * s} style={{ filter: "drop-shadow(0 14px 18px rgba(80,40,0,.5))" }} />
    </>
  );
}

function Scroll({ x, unrollAt, frame, flipMan, children }: { x: number; unrollAt: number; frame: number; flipMan?: boolean; children: ReactNode }) {
  const s = SCROLL.scale;
  const w = SCROLL.w * s;
  const full = SCROLL.tassel * s;
  const open = interpolate(frame, [unrollAt, unrollAt + 48], [70 * s, full], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const left = x - w / 2;
  const [ix, iy, ix2, iy2] = SCROLL.inner;
  const sway = Math.sin(frame * 0.06) * 0.5;
  const manS = 0.5;
  return (
    <WGroup x={left} y={SCROLL.top} w={w} h={SCROLL.h * s}>
      <Img
        src={art("man.webp")}
        style={{ position: "absolute", left: w / 2 - (708 * manS) / 2, top: 62 - 976 * manS, width: 708 * manS, transformOrigin: "50% 100%", transform: `${flipMan ? "scaleX(-1) " : ""}rotate(${Math.sin(frame * 0.05) * 0.8}deg)` }}
      />
      <div style={{ position: "absolute", left: 0, top: 0, width: w, transformOrigin: "50% 0%", transform: `rotate(${sway}deg)`, filter: "drop-shadow(0 16px 16px rgba(80,40,0,.4))" }}>
        {/* the cloth, revealed from the rod downwards */}
        <div style={{ height: open, overflow: "hidden" }}>
          <Img src={art("scroll.webp")} style={{ display: "block", width: w }} />
        </div>
        {/* the tassel hem rides the bottom edge as it unrolls */}
        <div style={{ position: "absolute", top: open - 2, left: 0, width: w, height: (SCROLL.h - SCROLL.tassel) * s, overflow: "hidden" }}>
          <Img src={art("scroll.webp")} style={{ display: "block", width: w, marginTop: -SCROLL.tassel * s }} />
        </div>
        {/* text sits on the blank centre and is clipped by the same edge */}
        <div style={{ position: "absolute", left: 0, top: 0, width: w, height: open, overflow: "hidden" }}>
          <div
            style={{ position: "absolute", left: ix * s, top: iy * s, width: (ix2 - ix) * s, height: (iy2 - iy) * s, display: "flex", alignItems: "center", justifyContent: "center" }}
          >
            {/* Type is set at a comfortable size, then scaled to fill the cloth. */}
            <div style={{ width: `${100 / TEXT_SCALE}%`, flexShrink: 0, transform: `scale(${TEXT_SCALE})`, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", color: "#6B1D2A", padding: "0 10px", boxSizing: "border-box" }}>
              {children}
            </div>
          </div>
        </div>
      </div>
    </WGroup>
  );
}

/** One line on a scroll that fades up when its turn comes. */
function Line({ at, frame, children, style }: { at: number; frame: number; children: ReactNode; style?: CSSProperties }) {
  const p = rise(frame, at);
  return <div style={{ opacity: p, transform: `translateY(${(1 - p) * 14}px)`, ...style }}>{children}</div>;
}

const Rule = () => <div style={{ width: 120, height: 1, background: "#B0843A", margin: "8px 0" }} />;

// ---- Screen-space layers ------------------------------------------------

const sceneFor = (kind: InviteEvent["kind"]) => (({ mehendi: "mehendi", haldi: "haldi", sangeet: "sangeet", wedding: "wedding", reception: "reception", other: "mehendi" }) as const)[kind];

const sceneInk = {
  mehendi: { title: "#B0185A", body: "#5A2340", glow: "rgba(255,255,255,.85)" },
  haldi: { title: "#B5561A", body: "#6A3A12", glow: "rgba(255,250,225,.9)" },
  sangeet: { title: "#F6DFA6", body: "#FFF4DC", glow: "rgba(8,12,40,.9)" },
  wedding: { title: "#F8E3B0", body: "#FFF6E2", glow: "rgba(4,24,40,.9)" },
  reception: { title: "#FBE3C4", body: "#FFF6EC", glow: "rgba(50,14,50,.9)" },
} as const;

function EventCaption({ event, start, end, lang }: { event: InviteEvent; start: number; end: number; lang: Lang }) {
  const frame = useCurrentFrame();
  if (frame < start - 6 || frame > end + 6) return null;
  const ink = sceneInk[sceneFor(event.kind)];
  const fade = interpolate(frame, [end - 14, end], [1, 0], clamp);
  const at = (i: number) => rise(frame, start + 4 + i * 7, 24);
  const row = (i: number, style: CSSProperties, children: ReactNode) => (
    <div style={{ opacity: at(i), transform: `translateY(${(1 - at(i)) * 40}px)`, ...style }}>{children}</div>
  );
  const name = event.name[lang];
  const shadow = `0 0 18px ${ink.glow}, 0 0 6px ${ink.glow}`;
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 210, textAlign: "center", opacity: fade, textShadow: shadow }}>
      {row(0, { fontFamily: font.script(lang), fontSize: fit(name, lang === "hi" ? 150 : 190, 9), lineHeight: 1.25, color: ink.title, padding: "0 60px" }, name)}
      {row(1, { width: 300, height: 2, background: ink.title, margin: "6px 0 18px", boxShadow: shadow }, null)}
      {row(2, { fontFamily: font.serif(lang), fontWeight: 600, fontSize: 58, color: ink.body }, formatDay(event.startsAt, lang))}
      {row(3, { fontFamily: font.serif(lang), fontSize: 50, color: ink.body, marginTop: 2 }, formatTime(event.startsAt, lang))}
      {row(4, { fontFamily: font.serif(lang), fontSize: 46, color: ink.title, marginTop: 12, padding: "0 90px", lineHeight: 1.2 }, event.venue[lang])}
    </AbsoluteFill>
  );
}

function Twinkles({ start, end }: { start: number; end: number }) {
  const frame = useCurrentFrame();
  if (frame < start || frame > end) return null;
  const fade = interpolate(frame, [start, start + 15, end - 12, end], [0, 1, 1, 0], clamp);
  return (
    <AbsoluteFill style={{ opacity: fade }}>
      {Array.from({ length: 34 }, (_, i) => {
        const glow = 0.5 + 0.5 * Math.sin(frame * (0.08 + random(`tw${i}`) * 0.14) + i * 2.1);
        const size = 4 + random(`ts${i}`) * 7;
        return (
          <div key={i} style={{ position: "absolute", left: random(`tx${i}`) * W, top: random(`ty${i}`) * H * 0.52, width: size, height: size, borderRadius: "50%", background: "#FFF4C8", opacity: glow * 0.9, boxShadow: `0 0 ${size * 2.4}px ${size * 0.7}px rgba(255,236,170,${glow * 0.55})` }} />
        );
      })}
    </AbsoluteFill>
  );
}

function Petals() {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {Array.from({ length: 18 }, (_, i) => {
        const speed = 3.2 + random(`ps${i}`) * 3.4;
        const y = ((frame * speed + random(`po${i}`) * (H + 200)) % (H + 200)) - 100;
        const x = random(`px${i}`) * W + Math.sin(frame / 26 + i) * 60;
        return (
          <div key={i} style={{ position: "absolute", left: x, top: y, width: 24, height: 38, borderRadius: "60% 60% 60% 60% / 90% 90% 40% 40%", background: i % 3 ? "#F2A93B" : "#E27A9A", boxShadow: "inset -3px -4px 6px rgba(120,40,0,.3)", opacity: 0.9, transform: `rotate(${frame * (1.4 + random(`pr${i}`) * 3) + i * 40}deg)` }} />
        );
      })}
    </AbsoluteFill>
  );
}

/** Marigold garland across the top of street shots; drifts against the pan for depth. */
function Garland({ camX, zoom }: { camX: number; zoom: number }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const opacity = interpolate(zoom, [1.45, 2.2], [1, 0], clamp);
  if (opacity <= 0) return null;
  const drop = spring({ frame, fps, config: { damping: 10 } });
  const shift = -((camX * 1.25) % 600);
  return (
    <div style={{ position: "absolute", top: (drop - 1) * 380 - (zoom - 1) * 260, left: shift - 600, width: W + 1800, opacity, display: "flex", filter: "drop-shadow(0 10px 10px rgba(80,40,0,.35))" }}>
      {[0, 1, 2].map((i) => (
        <Toran key={i} strands={13} time={frame / fps + i} flowers={["#D62F6B", "#FFF6E6"]} style={{ width: 960, height: 304, flexShrink: 0, marginRight: -46 }} />
      ))}
    </div>
  );
}

const Vignette = () => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(60,20,0,.38) 100%)", pointerEvents: "none" }} />
);

function Opening({ lang }: { lang: Lang }) {
  const frame = useCurrentFrame();
  const fade = interpolate(frame, [70, 96], [1, 0], clamp);
  if (fade <= 0) return null;
  const a = rise(frame, 8, 30);
  const b = rise(frame, 22, 30);
  const shadow = "0 3px 18px rgba(70,30,0,.75), 0 0 4px rgba(70,30,0,.6)";
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 860, opacity: fade, color: "#FFF6E0", textShadow: shadow, textAlign: "center" }}>
      <div style={{ fontFamily: font.deva, fontSize: 58, opacity: a, transform: `translateY(${(1 - a) * 40}px)` }}>{text.invocation}</div>
      <div style={{ fontFamily: font.script(lang), fontSize: lang === "hi" ? 104 : 150, lineHeight: 1.2, marginTop: 14, opacity: b, transform: `translateY(${(1 - b) * 50}px)` }}>{text.title[lang]}</div>
    </AbsoluteFill>
  );
}

function Monogram({ invite, lang, at }: { invite: Invite; lang: Lang; at: number }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < at) return null;
  const veil = interpolate(frame, [at, at + 28], [0, 0.9], clamp);
  const pop = spring({ frame: frame - at - 12, fps, config: { damping: 13, mass: 0.9 } });
  const names = `${invite.bride.name[lang].split(" ")[0]} & ${invite.groom.name[lang].split(" ")[0]}`;
  const p = (d: number) => rise(frame, at + 34 + d, 26);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", background: `rgba(253,246,232,${veil})`, textAlign: "center" }}>
      <div style={{ position: "relative", width: 820, height: 820, transform: `scale(${pop}) rotate(${(1 - pop) * -40}deg)` }}>
        <Img src={art("wreath.webp")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", transform: `rotate(${frame * 0.1}deg)`, filter: "drop-shadow(0 10px 18px rgba(90,40,0,.3))" }} />
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", fontFamily: font.script(lang), fontSize: lang === "hi" ? 150 : 190, color: "#8E1F4E", lineHeight: 1 }}>
          <div>
            {firstLetter(invite.bride.name[lang])}
            <span style={{ fontSize: "0.5em", color: "#B0843A", padding: "0 14px" }}>&</span>
            {firstLetter(invite.groom.name[lang])}
          </div>
        </AbsoluteFill>
      </div>
      <div style={{ fontFamily: font.script(lang), fontSize: lang === "hi" ? 100 : 130, color: "#6B1D2A", marginTop: 20, opacity: p(0), transform: `translateY(${(1 - p(0)) * 40}px)`, lineHeight: 1.25 }}>{names}</div>
      <div style={{ fontFamily: font.serif(lang), fontWeight: 600, fontSize: 56, color: "#3B2A26", marginTop: 6, opacity: p(8) }}>
        {formatShortDay(invite.weddingDate, lang)} · {invite.city[lang]}
      </div>
    </AbsoluteFill>
  );
}

// ---- The film -----------------------------------------------------------

export type HaveliVideoProps = { invite: Invite; lang: Lang };

export function HaveliVideo({ invite, lang }: HaveliVideoProps) {
  const frame = useCurrentFrame();
  const tl = buildTimeline(invite);
  const [cx, cy, cz] = [sample(tl.keys, frame, "x"), sample(tl.keys, frame, "y"), sample(tl.keys, frame, "z")];
  const ex = sample(tl.keys, frame, "ex");
  const speed = ex - sample(tl.keys, frame - 1, "ex");

  const serif = font.serif(lang);
  const script = font.script(lang);
  const a = tl.introScroll.textAt;
  const c = tl.closingScroll.textAt;
  const bride = invite.bride.name[lang].split(" ")[0];
  const groom = invite.groom.name[lang].split(" ")[0];
  const nameSize = lang === "hi" ? 50 : 66;
  const lastEvent = tl.events[tl.events.length - 1];

  return (
    <AbsoluteFill style={{ background: "#D9A650", overflow: "hidden" }}>
      {/* World: camera centre (cx, cy) maps to the middle of the frame at zoom cz */}
      <CamContext.Provider value={{ x: cx, y: cy, z: cz }}>
      <AbsoluteFill style={{ overflow: "hidden", }}>
        <Street tiles={tl.tiles} />

        <WImg src={art("musicians.webp")} x={1830} y={WALL_BASE - 264 - Math.abs(Math.sin(frame * 0.2)) * 4} w={340} h={(340 * 793) / 1021} />

        {tl.events.map(({ event, x }) => (
          <WindowScene key={event.id} x={x} event={event} />
        ))}

        <Scroll x={tl.introScroll.x} unrollAt={tl.introScroll.unrollAt} frame={frame}>
          <Line at={a} frame={frame} style={{ fontFamily: font.deva, fontSize: 19 }}>{text.invocation}</Line>
          <Line at={a + 10} frame={frame} style={{ fontFamily: serif, fontSize: 17, lineHeight: 1.35, marginTop: 14, color: "#5A3A32" }}>{invite.blessings[lang]}</Line>
          <Line at={a + 24} frame={frame} style={{ fontFamily: serif, fontStyle: lang === "en" ? "italic" : "normal", fontSize: 18, lineHeight: 1.3, marginTop: 14 }}>{text.cordially[lang]}</Line>
          <Line at={a + 40} frame={frame} style={{ fontFamily: script, fontSize: fit(bride, nameSize, 9), lineHeight: 1.3, marginTop: 14, color: "#A01446" }}>{bride}</Line>
          <Line at={a + 50} frame={frame} style={{ fontFamily: serif, fontSize: 15, lineHeight: 1.3, color: "#5A3A32" }}>{invite.bride.parents[lang]}</Line>
          <Line at={a + 62} frame={frame} style={{ fontFamily: serif, fontStyle: lang === "en" ? "italic" : "normal", fontSize: 22, margin: "8px 0", color: "#B0843A" }}>{text.with[lang]}</Line>
          <Line at={a + 74} frame={frame} style={{ fontFamily: script, fontSize: fit(groom, nameSize, 9), lineHeight: 1.3, color: "#A01446" }}>{groom}</Line>
          <Line at={a + 84} frame={frame} style={{ fontFamily: serif, fontSize: 15, lineHeight: 1.3, color: "#5A3A32" }}>{invite.groom.parents[lang]}</Line>
          <Line at={a + 98} frame={frame}><Rule /></Line>
          <Line at={a + 104} frame={frame} style={{ fontFamily: serif, fontWeight: 600, fontSize: 21 }}>{formatShortDay(invite.weddingDate, lang)}</Line>
          <Line at={a + 110} frame={frame} style={{ fontFamily: serif, fontSize: 19 }}>{invite.city[lang]}</Line>
        </Scroll>

        <Scroll x={tl.closingScroll.x} unrollAt={tl.closingScroll.unrollAt} frame={frame} flipMan>
          <Line at={c} frame={frame} style={{ fontFamily: script, fontSize: lang === "hi" ? 34 : 44, lineHeight: 1.25, color: "#A01446" }}>{text.awaiting[lang]}</Line>
          <Line at={c + 14} frame={frame}><Rule /></Line>
          <Line at={c + 22} frame={frame} style={{ fontFamily: script, fontSize: lang === "hi" ? 26 : 32, marginTop: 10, color: "#B0843A" }}>{text.blessings[lang]}</Line>
          <Line at={c + 30} frame={frame} style={{ fontFamily: serif, fontSize: 16, lineHeight: 1.35, color: "#5A3A32" }}>{invite.blessings[lang]}</Line>
          <Line at={c + 46} frame={frame} style={{ fontFamily: script, fontSize: lang === "hi" ? 26 : 32, marginTop: 16, color: "#B0843A" }}>{text.rsvp[lang]}</Line>
          {invite.contacts.map((contact, i) => (
            <Line key={contact.phone} at={c + 54 + i * 8} frame={frame} style={{ fontFamily: serif, fontSize: 18, lineHeight: 1.4 }}>
              {contact.name[lang]} · {contact.phone}
            </Line>
          ))}
          <Line at={c + 78} frame={frame} style={{ fontFamily: script, fontSize: lang === "hi" ? 26 : 32, marginTop: 16, color: "#B0843A" }}>{text.withLove[lang]}</Line>
          <Line at={c + 86} frame={frame} style={{ fontFamily: serif, fontWeight: 600, fontSize: 20, lineHeight: 1.3 }}>{invite.withLove[lang]}</Line>
        </Scroll>

        <WImg src={art("woman.webp")} x={tl.closingScroll.x + 185} y={GROUND - 1482 * 0.46} w={774 * 0.46} h={1482 * 0.46} style={{ transform: `scaleX(-1) rotate(${Math.sin(frame * 0.07) * 0.7}deg)`, transformOrigin: "50% 100%", filter: "drop-shadow(0 14px 12px rgba(90,50,0,.35))" }} />

        {/* Street life between the stops */}
        <WImg src={art("peacock.webp")} x={tl.slots[1] + 560} y={WALL_BASE - 300 + Math.sin(frame * 0.09) * 3} w={296} h={300} style={{ transformOrigin: "70% 100%", transform: `rotate(${Math.sin(frame * 0.05) * 1.5}deg)` }} />
        {tl.events.length >= 3 && (
          <WImg src={art("flowerseller.webp")} x={(tl.slots[2] + tl.slots[3]) / 2 - 190} y={WALL_BASE - 316 - Math.abs(Math.sin(frame * 0.11)) * 3} w={330} h={316} />
        )}
        <WImg
          src={art("potwoman.webp")}
          x={(lastEvent.x + tl.closingScroll.x) / 2 - 420 + (frame - lastEvent.end) * 2.2}
          y={GROUND - 640 + Math.abs(Math.sin(frame * 0.33)) * -7}
          w={292}
          h={640}
          style={{ transformOrigin: "50% 100%", transform: `rotate(${Math.sin(frame * 0.165) * 1.6}deg)`, filter: "drop-shadow(0 12px 10px rgba(90,50,0,.3))" }}
        />

        <Elephant x={ex} speed={speed} frame={frame} />
      </AbsoluteFill>
      </CamContext.Provider>

      {tl.events.map(({ event, start, end }) =>
        ["sangeet", "wedding", "reception"].includes(sceneFor(event.kind)) ? <Twinkles key={event.id} start={start - 10} end={end + 8} /> : null,
      )}
      {tl.events.map(({ event, start, end }) => (
        <EventCaption key={event.id} event={event} start={start} end={end} lang={lang} />
      ))}
      <Garland camX={cx} zoom={cz} />
      <Vignette />
      <Opening lang={lang} />
      <Petals />
      <Monogram invite={invite} lang={lang} at={tl.monogramAt} />
      <Audio
        src={art("music.mp3")}
        volume={(f) => interpolate(f, [0, 20, tl.duration - 50, tl.duration - 2], [0, 0.9, 0.9, 0], clamp)}
      />
    </AbsoluteFill>
  );
}
