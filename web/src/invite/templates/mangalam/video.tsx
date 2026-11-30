import type { CSSProperties, ReactNode } from "react";
import { AbsoluteFill, Easing, Sequence, interpolate, random, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { formatDay, formatShortDay, formatTime } from "../../format";
import type { Invite, InviteEvent, Lang } from "../../schema";
import { Arch, Diya, Divider, EventIcon, Lotus, Mandala, Toran } from "./motifs";
import { colors, fonts, labels } from "./theme";

/*
 * Reel-size (1080x1920, 30 fps) video of the Mangalam template.
 * Everything is a pure function of the frame number: no CSS animation,
 * no timers. Scene lengths are in frames.
 */

export const FPS = 30;
const INTRO = 120;
const COUPLE = 165;
const EVENT = 105;
const OUTRO = 150;
const OVERLAP = 15; // cross-fade between scenes

export const videoDuration = (invite: Invite) =>
  INTRO + COUPLE + invite.events.length * EVENT + OUTRO - OVERLAP * (invite.events.length + 2);

export type MangalamVideoProps = { invite: Invite; lang: Lang };

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.16, 1, 0.3, 1);

/** 0 → 1 over `len` frames starting at `start`, eased. */
const prog = (frame: number, start: number, len = 24) => interpolate(frame, [start, start + len], [0, 1], { ...clamp, easing: ease });

/** Shrink long text so it stays on the line it was designed for. */
const fit = (text: string, base: number, comfortable: number) => Math.round(base * Math.min(1, comfortable / Math.max(text.length, 1)));

function Rise({ at, children, style, distance = 60 }: { at: number; children: ReactNode; style?: CSSProperties; distance?: number }) {
  const p = prog(useCurrentFrame(), at);
  return <div style={{ opacity: p, transform: `translateY(${(1 - p) * distance}px)`, ...style }}>{children}</div>;
}

/** A line that slides up from behind a mask, like the website's name reveal. */
function Unmask({ at, children, style }: { at: number; children: ReactNode; style?: CSSProperties }) {
  const p = prog(useCurrentFrame(), at, 30);
  return (
    <div style={{ overflow: "hidden", ...style }}>
      <div style={{ transform: `translateY(${(1 - p) * 110}%)` }}>{children}</div>
    </div>
  );
}

/** Draws SVG line-work by animating the dash offset of every stroked path. */
function Draw({ at, len = 60, children, style }: { at: number; len?: number; children: ReactNode; style?: CSSProperties }) {
  const p = interpolate(useCurrentFrame(), [at, at + len], [1, 0], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  return (
    <div style={{ strokeDasharray: 1, strokeDashoffset: p, ...style }}>{children}</div>
  );
}

function Petals({ count = 16 }: { count?: number }) {
  const frame = useCurrentFrame();
  const { height, width } = useVideoConfig();
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {Array.from({ length: count }, (_, i) => {
        const speed = 3 + random(`s${i}`) * 3;
        const offset = random(`o${i}`) * (height + 200);
        const y = ((frame * speed + offset) % (height + 200)) - 100;
        const x = random(`x${i}`) * width + Math.sin(frame / 28 + i) * 50;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: 22,
              height: 36,
              borderRadius: "60% 60% 60% 60% / 90% 90% 40% 40%",
              background: i % 3 ? colors.marigold : colors.rose,
              opacity: 0.8,
              transform: `rotate(${frame * (1.5 + random(`r${i}`) * 3) + i * 40}deg)`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
}

/** Fades and gently zooms a whole scene in and out so scenes cross-dissolve. */
function Scene({ length, bg, children }: { length: number; bg: string; children: ReactNode }) {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, OVERLAP, length - OVERLAP, length], [0, 1, 1, 0], clamp);
  const scale = interpolate(frame, [0, length], [1.05, 1], clamp);
  return (
    <AbsoluteFill style={{ background: bg, opacity }}>
      <AbsoluteFill style={{ transform: `scale(${scale})`, alignItems: "center" }}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
}

function SpinningMandala({ size, color, opacity, at = 0, top = "50%" }: { size: number; color?: string; opacity: number; at?: number; top?: string }) {
  const frame = useCurrentFrame();
  return (
    <Draw at={at} len={75} style={{ position: "absolute", top, left: "50%", width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2, opacity, transform: `rotate(${frame * 0.12}deg)` }}>
      <Mandala size={size} color={color} />
    </Draw>
  );
}

function Garland() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const drop = spring({ frame, fps, config: { damping: 9, mass: 0.9 } });
  return (
    <div style={{ position: "absolute", top: 0, left: 0, right: 0, transform: `translateY(${(drop - 1) * 340}px)` }}>
      <Toran time={frame / fps} style={{ display: "block", width: "100%" }} />
    </div>
  );
}

function Intro({ lang }: { lang: Lang }) {
  return (
    <Scene length={INTRO} bg={colors.ivory}>
      <SpinningMandala size={1500} opacity={0.3} />
      <Garland />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: 48 }}>
        <Rise at={28} style={{ fontFamily: fonts.deva, fontSize: 64, color: colors.maroon }}>
          {labels.invocation.hi}
        </Rise>
        <Rise at={40}>
          <Divider width={420} />
        </Rise>
        <Unmask at={48} style={{ fontFamily: fonts.display(lang), fontSize: 92, fontWeight: 600, color: colors.maroon, padding: "0 60px", textAlign: "center", lineHeight: 1.25 }}>
          {labels.weddingInvitation[lang]}
        </Unmask>
      </AbsoluteFill>
    </Scene>
  );
}

function Couple({ invite, lang }: MangalamVideoProps) {
  const frame = useCurrentFrame();
  const display = fonts.display(lang);
  const bride = invite.bride.name[lang];
  const groom = invite.groom.name[lang];
  const lotus = prog(frame, 100, 30);
  return (
    <Scene length={COUPLE} bg={colors.ivory}>
      <SpinningMandala size={1700} opacity={0.2} at={-200} />
      <Garland />
      <div style={{ position: "absolute", top: 330, bottom: 240, left: 110, right: 110 }}>
        <Draw at={10} len={70} style={{ position: "absolute", inset: 0 }}>
          <Arch style={{ width: "100%", height: "100%" }} />
        </Draw>
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", textAlign: "center", padding: "300px 120px 60px", gap: 14 }}>
          <Rise at={28} style={{ fontFamily: fonts.body, fontSize: 36, color: colors.inkSoft, lineHeight: 1.4 }}>
            {invite.blessings[lang]}
          </Rise>
          <Unmask at={44} style={{ fontFamily: display, fontWeight: 600, color: colors.maroon, fontSize: fit(bride, 118, 11), lineHeight: 1.25, marginTop: 30 }}>
            {bride}
          </Unmask>
          <Rise at={56} style={{ fontFamily: fonts.body, fontSize: 30, color: colors.inkSoft }}>
            {invite.bride.parents[lang]}
          </Rise>
          <Rise at={64} style={{ fontFamily: display, fontStyle: lang === "en" ? "italic" : "normal", fontSize: 64, color: colors.gold }}>
            {labels.weds[lang]}
          </Rise>
          <Unmask at={72} style={{ fontFamily: display, fontWeight: 600, color: colors.maroon, fontSize: fit(groom, 118, 11), lineHeight: 1.25 }}>
            {groom}
          </Unmask>
          <Rise at={84} style={{ fontFamily: fonts.body, fontSize: 30, color: colors.inkSoft }}>
            {invite.groom.parents[lang]}
          </Rise>
          <Rise at={94} style={{ marginTop: 28 }}>
            <Divider width={360} />
          </Rise>
          <Rise at={100} style={{ fontFamily: fonts.body, fontSize: 40, fontWeight: 600, color: colors.ink, marginTop: 12 }}>
            {formatShortDay(invite.weddingDate, lang)} · {invite.city[lang]}
          </Rise>
        </AbsoluteFill>
      </div>
      <div style={{ position: "absolute", bottom: 70, transform: `scale(${lotus})`, transformOrigin: "50% 100%" }}>
        <Lotus size={260} />
      </div>
    </Scene>
  );
}

function EventScene({ event, index, total, lang }: { event: InviteEvent; index: number; total: number; lang: Lang }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dark = index % 2 === 1;
  const fg = dark ? colors.ivory : colors.maroon;
  const soft = dark ? colors.goldLight : colors.inkSoft;
  const pop = spring({ frame: frame - 8, fps, config: { damping: 10 } });
  const name = event.name[lang];
  return (
    <Scene length={EVENT} bg={dark ? colors.maroon : colors.paper}>
      <SpinningMandala size={1500} color={dark ? colors.goldLight : colors.gold} opacity={dark ? 0.28 : 0.3} at={-200} top="34%" />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", textAlign: "center", padding: "0 90px", gap: 26 }}>
        <div
          style={{
            width: 260,
            height: 260,
            borderRadius: "50%",
            background: colors.ivory,
            border: `3px solid ${colors.gold}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            transform: `scale(${pop}) rotate(${(1 - pop) * -120}deg)`,
            marginBottom: 30,
          }}
        >
          <EventIcon kind={event.kind} size={150} />
        </div>
        <Rise at={14} style={{ fontFamily: fonts.body, fontSize: 30, letterSpacing: 6, color: soft }}>
          {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
        </Rise>
        <Unmask at={20} style={{ fontFamily: fonts.display(lang), fontWeight: 600, fontSize: fit(name, 170, 8), lineHeight: 1.3, color: fg }}>
          {name}
        </Unmask>
        <Rise at={32}>
          <Divider width={420} color={dark ? colors.goldLight : colors.gold} />
        </Rise>
        <Rise at={38} style={{ fontFamily: fonts.body, fontSize: 50, fontWeight: 600, color: fg }}>
          {formatDay(event.startsAt, lang)}
        </Rise>
        <Rise at={44} style={{ fontFamily: fonts.body, fontSize: 46, color: soft }}>
          {formatTime(event.startsAt, lang)}
        </Rise>
        <Rise at={50} style={{ fontFamily: fonts.body, fontSize: 42, color: soft, lineHeight: 1.35 }}>
          {event.venue[lang]}
        </Rise>
      </AbsoluteFill>
    </Scene>
  );
}

function Outro({ invite, lang }: MangalamVideoProps) {
  const frame = useCurrentFrame();
  const display = fonts.display(lang);
  const first = (n: string) => n.split(" ")[0];
  return (
    <Scene length={OUTRO} bg={colors.maroon}>
      <SpinningMandala size={1600} color={colors.goldLight} opacity={0.3} at={-200} top="40%" />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", textAlign: "center", padding: "0 90px 260px", gap: 30, color: colors.ivory }}>
        <Unmask at={14} style={{ fontFamily: display, fontWeight: 600, fontSize: 96, lineHeight: 1.3 }}>
          {labels.awaiting[lang]}
        </Unmask>
        <Rise at={30}>
          <Divider width={420} color={colors.goldLight} />
        </Rise>
        <Rise at={38} style={{ fontFamily: display, fontSize: 84, fontWeight: 600, color: colors.goldLight, lineHeight: 1.3 }}>
          {first(invite.bride.name[lang])} & {first(invite.groom.name[lang])}
        </Rise>
        <Rise at={48} style={{ fontFamily: fonts.body, fontSize: 44 }}>
          {formatShortDay(invite.weddingDate, lang)} · {invite.city[lang]}
        </Rise>
        <Rise at={60} style={{ fontFamily: fonts.body, fontSize: 36, color: colors.goldLight, marginTop: 30 }}>
          {labels.withLove[lang]}
        </Rise>
        <Rise at={66} style={{ fontFamily: display, fontSize: 52 }}>
          {invite.withLove[lang]}
        </Rise>
      </AbsoluteFill>
      <div style={{ position: "absolute", bottom: 110, display: "flex", alignItems: "flex-end", gap: 50 }}>
        {[120, 160, 200, 160, 120].map((size, i) => {
          const p = prog(frame, 70 + i * 5, 20);
          const flicker = 1 + 0.12 * Math.sin(frame * 0.9 + i * 1.7) + 0.06 * Math.sin(frame * 2.3 + i);
          return (
            <div key={i} style={{ opacity: p, transform: `translateY(${(1 - p) * 80}px)` }}>
              <Diya size={size} flameScale={flicker} />
            </div>
          );
        })}
      </div>
    </Scene>
  );
}

export function MangalamVideo({ invite, lang }: MangalamVideoProps) {
  // Each scene starts OVERLAP frames before the previous one ends.
  const lengths = [INTRO, COUPLE, ...invite.events.map(() => EVENT), OUTRO];
  const place = (i: number) => ({
    from: lengths.slice(0, i).reduce((sum, len) => sum + len - OVERLAP, 0),
    durationInFrames: lengths[i],
  });
  return (
    <AbsoluteFill style={{ background: colors.ivory }}>
      <Sequence {...place(0)}>
        <Intro lang={lang} />
      </Sequence>
      <Sequence {...place(1)}>
        <Couple invite={invite} lang={lang} />
      </Sequence>
      {invite.events.map((event, i) => (
        <Sequence key={event.id} {...place(i + 2)}>
          <EventScene event={event} index={i} total={invite.events.length} lang={lang} />
        </Sequence>
      ))}
      <Sequence {...place(lengths.length - 1)}>
        <Outro invite={invite} lang={lang} />
      </Sequence>
      <Petals />
      {/* Thin gold frame over everything */}
      <AbsoluteFill style={{ inset: 28, border: `2px solid ${colors.gold}`, opacity: 0.7, width: "auto", height: "auto" }} />
    </AbsoluteFill>
  );
}
