"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Player, type PlayerRef } from "@remotion/player";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { formatDay, formatTime } from "../../format";
import type { Invite, Lang } from "../../schema";
import { FPS, HaveliVideo, haveliDuration, haveliEventWindows } from "./video";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/*
 * The website invite is the same illustrated journey as the video, but the
 * guest drives it: scrolling moves through the film frame by frame. Below the
 * journey are the practical parts a video cannot offer: directions, a live
 * countdown, contacts and sharing.
 */

const ink = {
  maroon: "#6B1D2A",
  gold: "#B0843A",
  sand: "#F3DDB0",
  paper: "#FBF3E2",
  soft: "#6A4A3A",
  deep: "#3A1A0C",
};
const ui = {
  en: {
    hint: "Scroll to walk through the invitation",
    watch: "Watch as a video",
    close: "Close",
    directions: "Directions",
    celebrations: "The Celebrations",
    countdown: "The auspicious day arrives in",
    days: "days",
    hours: "hours",
    minutes: "minutes",
    seconds: "seconds",
    rsvp: "RSVP",
    withLove: "With love",
    share: "Share on WhatsApp",
    skip: "Skip to details",
  },
  hi: {
    hint: "निमंत्रण देखने के लिए नीचे स्क्रॉल करें",
    watch: "वीडियो के रूप में देखें",
    close: "बंद करें",
    directions: "रास्ता देखें",
    celebrations: "मांगलिक कार्यक्रम",
    countdown: "शुभ घड़ी आने में शेष",
    days: "दिन",
    hours: "घंटे",
    minutes: "मिनट",
    seconds: "सेकंड",
    rsvp: "संपर्क",
    withLove: "सप्रेम",
    share: "व्हाट्सऐप पर भेजें",
    skip: "सीधे विवरण देखें",
  },
} as const;

function useCountdown(target: string) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  if (now === null) return null;
  const s = Math.max(0, Math.floor((new Date(target).getTime() - now) / 1000));
  return [
    Math.floor(s / 86400),
    Math.floor((s % 86400) / 3600),
    Math.floor((s % 3600) / 60),
    s % 60,
  ];
}

export function HaveliInvite({ invite }: { invite: Invite }) {
  const root = useRef<HTMLDivElement>(null);
  const player = useRef<PlayerRef>(null);
  const [lang, setLang] = useState<Lang>("en");
  const [frame, setFrame] = useState(0);
  const [watching, setWatching] = useState(false);
  const duration = useMemo(() => haveliDuration(invite), [invite]);
  const windows = useMemo(() => haveliEventWindows(invite), [invite]);
  const inputProps = useMemo(() => ({ invite, lang }), [invite, lang]);
  const countdown = useCountdown(invite.weddingDate);
  // The film player only exists in the browser; the server sends its poster.
  const mounted = countdown !== null;
  const t = ui[lang];
  const serif =
    lang === "hi"
      ? '"Tiro Devanagari Hindi", serif'
      : '"Cormorant Garamond", serif';
  const script =
    lang === "hi" ? '"Tiro Devanagari Hindi", serif' : '"Great Vibes", cursive';

  // Scroll position -> film frame.
  useGSAP(
    () => {
      const state = { frame: 0 };
      gsap.to(state, {
        frame: duration - 1,
        ease: "none",
        scrollTrigger: {
          trigger: "[data-journey]",
          start: "top top",
          end: "bottom bottom",
          scrub: 0.6,
        },
        onUpdate: () => {
          const f = Math.round(state.frame);
          player.current?.seekTo(f);
          setFrame(f);
        },
      });
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
        gsap.from(el, {
          opacity: 0,
          y: 40,
          duration: 0.9,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 88%" },
        });
      });
    },
    { scope: root, dependencies: [duration] },
  );

  const current = windows.find(
    (w) => frame >= w.start + 12 && frame <= w.end - 6,
  );
  const pill =
    "inline-flex h-11 items-center rounded-full px-5 text-sm font-semibold shadow-lg";

  return (
    <div
      ref={root}
      lang={lang}
      style={{
        background: ink.deep,
        color: ink.maroon,
        fontFamily: '"Mukta", sans-serif',
      }}
    >
      {/* Journey: a tall scroll track with the film pinned inside it */}
      <div
        data-journey
        style={{ height: `${Math.round((duration / FPS) * 26)}svh` }}
      >
        <div
          className="sticky top-0 flex h-svh items-center justify-center overflow-hidden"
          style={{ background: "linear-gradient(rgba(40,16,4,.72), rgba(40,16,4,.72)), center / cover url(/templates/haveli/street-b.jpg)" }}
        >
          <div
            className="relative h-svh shrink-0"
            style={{ aspectRatio: "9 / 16" }}
          >
            {!mounted && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src="/templates/haveli/street-a.jpg"
                alt=""
                className="size-full object-cover"
              />
            )}
            {mounted && (
              <Player
                ref={player}
                component={HaveliVideo}
                inputProps={inputProps}
                durationInFrames={duration}
                compositionWidth={1080}
                compositionHeight={1920}
                fps={FPS}
                style={{ width: "100%", height: "100%" }}
                acknowledgeRemotionLicense
              />
            )}
          </div>

          <div className="pointer-events-none absolute inset-0 mx-auto flex max-w-[56.25svh] flex-col justify-between p-3">
            <div className="pointer-events-auto flex justify-end">
              <div
                className="flex overflow-hidden rounded-full border shadow-lg"
                style={{ borderColor: ink.gold, background: ink.paper }}
              >
                {(["en", "hi"] as const).map((l) => (
                  <button
                    key={l}
                    type="button"
                    aria-pressed={lang === l}
                    onClick={() => setLang(l)}
                    className="h-11 min-w-12 px-3 text-sm font-semibold"
                    style={
                      lang === l
                        ? { background: ink.maroon, color: ink.paper }
                        : { color: ink.maroon }
                    }
                  >
                    {l === "en" ? "EN" : "हिं"}
                  </button>
                ))}
              </div>
            </div>

            <div className="pointer-events-auto flex flex-col items-center gap-2 pb-2">
              {current?.event.mapsUrl && (
                <a
                  href={current.event.mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className={pill}
                  style={{ background: ink.paper, color: ink.maroon }}
                >
                  {t.directions}: {current.event.name[lang]} →
                </a>
              )}
              {frame < 40 && (
                <>
                  <p
                    className="rounded-full px-4 py-2 text-center text-sm font-semibold"
                    style={{
                      background: "rgba(58,26,12,.72)",
                      color: ink.paper,
                    }}
                  >
                    {t.hint} ↓
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setWatching(true)}
                      className={pill}
                      style={{ background: ink.maroon, color: ink.paper }}
                    >
                      ▶ {t.watch}
                    </button>
                    <a
                      href="#details"
                      className={pill}
                      style={{ background: ink.paper, color: ink.maroon }}
                    >
                      {t.skip}
                    </a>
                  </div>
                </>
              )}
              <div
                className="h-1 w-full overflow-hidden rounded-full"
                style={{ background: "rgba(251,243,226,.35)" }}
                aria-hidden="true"
              >
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${(frame / (duration - 1)) * 100}%`,
                    background: ink.paper,
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Details */}
      <div id="details" style={{ background: ink.paper }}>
        <section className="mx-auto max-w-xl px-5 py-20">
          <h2
            data-reveal
            className="text-center text-[clamp(44px,11vw,68px)] leading-tight"
            style={{ fontFamily: script, color: "#A01446" }}
          >
            {t.celebrations}
          </h2>
          <ol className="mt-10 flex flex-col gap-5">
            {invite.events.map((ev) => (
              <li
                key={ev.id}
                data-reveal
                className="overflow-hidden rounded-3xl border"
                style={{ borderColor: ink.sand, background: "#fff" }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/templates/haveli/scene-${sceneFile(ev.kind)}.jpg`}
                  alt=""
                  loading="lazy"
                  className="h-44 w-full object-cover"
                  style={{ objectPosition: "50% 78%" }}
                />
                <div className="p-5">
                  <h3
                    className="text-3xl font-semibold"
                    style={{ fontFamily: serif }}
                  >
                    {ev.name[lang]}
                  </h3>
                  <p className="mt-1 font-semibold" style={{ color: ink.deep }}>
                    {formatDay(ev.startsAt, lang)} ·{" "}
                    {formatTime(ev.startsAt, lang)}
                  </p>
                  <p style={{ color: ink.soft }}>{ev.venue[lang]}</p>
                  {ev.mapsUrl && (
                    <a
                      href={ev.mapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-3 inline-flex h-11 items-center rounded-full border px-5 text-sm font-semibold"
                      style={{ borderColor: ink.maroon }}
                    >
                      {t.directions} →
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section
          className="px-5 py-20 text-center"
          style={{ background: ink.maroon, color: ink.paper }}
        >
          <p data-reveal className="text-lg" style={{ color: ink.sand }}>
            {t.countdown}
          </p>
          <div
            data-reveal
            className="mx-auto mt-6 grid max-w-md grid-cols-4 gap-3"
          >
            {([t.days, t.hours, t.minutes, t.seconds] as const).map(
              (label, i) => (
                <div
                  key={label}
                  className="rounded-2xl border py-4"
                  style={{ borderColor: ink.gold }}
                >
                  <div
                    className="text-[clamp(28px,8vw,48px)] leading-none font-semibold tabular-nums"
                    style={{ fontFamily: '"Cormorant Garamond", serif' }}
                  >
                    {countdown ? String(countdown[i]).padStart(2, "0") : "--"}
                  </div>
                  <div className="mt-1 text-sm" style={{ color: ink.sand }}>
                    {label}
                  </div>
                </div>
              ),
            )}
          </div>
        </section>

        <section className="mx-auto flex max-w-xl flex-col items-center gap-5 px-5 py-20 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            data-reveal
            src="/templates/haveli/wreath.webp"
            alt=""
            className="w-40"
          />
          <div data-reveal>
            <p
              className="text-3xl"
              style={{ fontFamily: script, color: ink.gold }}
            >
              {t.rsvp}
            </p>
            {invite.contacts.map((c) => (
              <a
                key={c.phone}
                href={`tel:${c.phone.replace(/\s/g, "")}`}
                className="flex h-11 items-center justify-center text-lg underline-offset-4 hover:underline"
              >
                {c.name[lang]} · {c.phone}
              </a>
            ))}
          </div>
          <div data-reveal>
            <p style={{ color: ink.soft }}>{t.withLove}</p>
            <p className="text-2xl font-semibold" style={{ fontFamily: serif }}>
              {invite.withLove[lang]}
            </p>
          </div>
          <a
            data-reveal
            href={`https://wa.me/?text=${encodeURIComponent(`${invite.bride.name[lang]} & ${invite.groom.name[lang]}`)}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-13 items-center rounded-full px-8 font-semibold"
            style={{ background: ink.maroon, color: ink.paper }}
          >
            {t.share}
          </a>
        </section>
      </div>

      {/* The same film, played with music */}
      {watching && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 p-3"
          style={{ background: "rgba(20,8,2,.94)" }}
          role="dialog"
          aria-modal="true"
          aria-label={t.watch}
        >
          <div
            className="min-h-0 flex-1"
            style={{ aspectRatio: "9 / 16", maxWidth: "100%" }}
          >
            <Player
              component={HaveliVideo}
              inputProps={inputProps}
              durationInFrames={duration}
              compositionWidth={1080}
              compositionHeight={1920}
              fps={FPS}
              controls
              autoPlay
              style={{ width: "100%", height: "100%" }}
              acknowledgeRemotionLicense
            />
          </div>
          <button
            type="button"
            onClick={() => setWatching(false)}
            className={pill}
            style={{ background: ink.paper, color: ink.maroon }}
          >
            {t.close}
          </button>
        </div>
      )}
    </div>
  );
}

const sceneFile = (kind: Invite["events"][number]["kind"]) =>
  ({
    mehendi: "mehendi",
    haldi: "haldi",
    sangeet: "sangeet",
    wedding: "wedding",
    reception: "reception",
    other: "mehendi",
  })[kind];
