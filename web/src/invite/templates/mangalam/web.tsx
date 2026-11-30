"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { formatDay, formatTime } from "../../format";
import type { Invite, Lang } from "../../schema";
import { Arch, Diya, Divider, EventIcon, Lotus, Mandala, Toran } from "./motifs";
import { colors, fonts, labels } from "./theme";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const PETALS = 14;

function useCountdown(target: string) {
  // null until mounted, so server and client render the same markup.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  if (now === null) return null;
  const s = Math.max(0, Math.floor((new Date(target).getTime() - now) / 1000));
  return [Math.floor(s / 86400), Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60), s % 60];
}

export function MangalamInvite({ invite }: { invite: Invite }) {
  const root = useRef<HTMLDivElement>(null);
  const [lang, setLang] = useState<Lang>("en");
  const [opened, setOpened] = useState(false);
  const t = (l: { en: string; hi: string }) => l[lang];
  const display = { fontFamily: fonts.display(lang) };
  // Letter-spacing breaks Devanagari conjuncts, so small caps styling is English-only.
  const caps = lang === "en" ? "tracking-[3px] uppercase" : "";
  const countdown = useCountdown(invite.weddingDate);

  // The page cannot scroll until the doors have opened.
  useEffect(() => {
    document.documentElement.style.overflow = opened ? "" : "hidden";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [opened]);

  const { contextSafe } = useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.to("[data-spin]", { rotation: 360, duration: 150, repeat: -1, ease: "none", transformOrigin: "50% 50%" });
        gsap.to("[data-seal]", { scale: 1.06, duration: 1.4, repeat: -1, yoyo: true, ease: "sine.inOut" });

        // Falling petals.
        gsap.utils.toArray<HTMLElement>("[data-petal]").forEach((el) => {
          const fall = () =>
            gsap.fromTo(
              el,
              { y: "-10vh", x: gsap.utils.random(-30, 30), rotation: gsap.utils.random(0, 360), opacity: 0.85 },
              {
                y: "110vh",
                x: `+=${gsap.utils.random(-80, 80)}`,
                rotation: `+=${gsap.utils.random(180, 540)}`,
                duration: gsap.utils.random(9, 16),
                ease: "none",
                onComplete: fall,
              },
            );
          gsap.delayedCall(gsap.utils.random(0, 10), fall);
        });

        gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
          gsap.from(el, { opacity: 0, y: 44, duration: 1, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 86%" } });
        });

        gsap.utils.toArray<HTMLElement>("[data-event]").forEach((el, i) => {
          gsap.from(el, {
            opacity: 0,
            x: i % 2 ? 70 : -70,
            duration: 1,
            ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 84%" },
          });
          gsap.from(el.querySelector("[data-event-icon]"), {
            scale: 0,
            rotation: -120,
            duration: 0.9,
            ease: "back.out(2)",
            scrollTrigger: { trigger: el, start: "top 80%" },
          });
        });

        gsap.from("[data-thread]", {
          scaleY: 0,
          transformOrigin: "top center",
          ease: "none",
          scrollTrigger: { trigger: "[data-events]", start: "top 70%", end: "bottom 70%", scrub: 0.6 },
        });

        // Line-work that draws itself when it scrolls into view.
        gsap.utils.toArray<HTMLElement>("[data-draw]").forEach((svg) => {
          const paths = svg.querySelectorAll("path, circle:not([fill])");
          gsap.set(paths, { strokeDasharray: 1, strokeDashoffset: 1 });
          gsap.to(paths, {
            strokeDashoffset: 0,
            duration: 1.6,
            ease: "power2.inOut",
            stagger: 0.012,
            scrollTrigger: { trigger: svg, start: "top 85%" },
          });
        });

        gsap.to("[data-wheel]", {
          rotation: 200,
          ease: "none",
          scrollTrigger: { trigger: "[data-countdown]", start: "top bottom", end: "bottom top", scrub: 0.8 },
        });

        gsap.utils.toArray<SVGElement>("[data-flame]").forEach((flame) => {
          gsap.to(flame, {
            scaleY: () => gsap.utils.random(1.08, 1.28),
            scaleX: () => gsap.utils.random(0.82, 0.96),
            duration: () => gsap.utils.random(0.12, 0.3),
            repeat: -1,
            yoyo: true,
            repeatRefresh: true,
            ease: "sine.inOut",
          });
        });

        gsap.from("[data-lotus] path", {
          scale: 0,
          transformOrigin: "50% 100%",
          duration: 0.9,
          ease: "back.out(1.6)",
          stagger: 0.07,
          scrollTrigger: { trigger: "[data-lotus]", start: "top 88%" },
        });
      });
    },
    { scope: root },
  );

  const open = contextSafe(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setOpened(true);
      return;
    }
    gsap
      .timeline({ defaults: { ease: "power3.inOut" } })
      .to("[data-seal-wrap]", { scale: 0, rotation: 200, opacity: 0, duration: 0.8 })
      .to("[data-door='left']", { xPercent: -100, duration: 1.4 }, "-=0.2")
      .to("[data-door='right']", { xPercent: 100, duration: 1.4 }, "<")
      .add(() => setOpened(true))
      .from("[data-toran]", { yPercent: -100, duration: 1.1, ease: "bounce.out" }, "-=0.9")
      .fromTo("[data-hero-arch] path", { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.8 }, "-=0.9")
      .from("[data-hero-line] > *", { yPercent: 110, duration: 0.9, stagger: 0.14, ease: "power4.out" }, "-=1.3")
      .from("[data-hero-fade]", { opacity: 0, y: 16, duration: 0.7, stagger: 0.12 }, "-=0.6");
  });

  const line = "block overflow-hidden";
  const shareUrl = `https://wa.me/?text=${encodeURIComponent(`${t(invite.bride.name)} ${t(labels.weds)} ${t(invite.groom.name)}`)}`;

  return (
    <div
      ref={root}
      lang={lang}
      className="relative overflow-x-clip"
      style={{ background: colors.ivory, color: colors.ink, fontFamily: fonts.body }}
    >
      {/* Language switch, always available */}
      <div className="fixed top-3 right-3 z-[60] flex overflow-hidden rounded-full border" style={{ borderColor: colors.gold, background: colors.ivory }}>
        {(["en", "hi"] as const).map((l) => (
          <button
            key={l}
            type="button"
            aria-pressed={lang === l}
            onClick={() => setLang(l)}
            className="h-11 min-w-12 px-3 text-sm font-semibold"
            style={lang === l ? { background: colors.maroon, color: colors.ivory } : { color: colors.maroon }}
          >
            {l === "en" ? "EN" : "हिं"}
          </button>
        ))}
      </div>

      {/* Doors: the closed invitation */}
      {!opened && (
        <div className="fixed inset-0 z-50 flex">
          {(["left", "right"] as const).map((side) => (
            <div key={side} data-door={side} className="relative h-full w-1/2 overflow-hidden" style={{ background: colors.maroon }}>
              <div
                className="absolute top-1/2 aspect-square w-[min(150vw,900px)] -translate-y-1/2"
                style={side === "left" ? { right: 0, transform: "translate(50%, -50%)" } : { left: 0, transform: "translate(-50%, -50%)" }}
              >
                <Mandala size="100%" color={colors.goldLight} strokeWidth={0.5} style={{ opacity: 0.5 }} />
              </div>
              <div className="absolute inset-y-4 w-px" style={{ background: colors.goldLight, opacity: 0.6, [side === "left" ? "right" : "left"]: 10 }} />
            </div>
          ))}
          <div data-seal-wrap className="absolute inset-0 flex flex-col items-center justify-center gap-5 px-6 text-center" style={{ color: colors.ivory }}>
            <p className="text-xl" style={{ fontFamily: fonts.deva, color: colors.goldLight }}>
              {labels.invocation.hi}
            </p>
            <p className="text-[clamp(34px,9vw,64px)] leading-tight font-semibold" style={display}>
              {t(invite.bride.name).split(" ")[0]} <span style={{ color: colors.goldLight }}>&</span> {t(invite.groom.name).split(" ")[0]}
            </p>
            <button
              type="button"
              data-seal
              onClick={open}
              className="flex size-36 items-center justify-center rounded-full border-2 px-4 text-base font-semibold shadow-xl"
              style={{ background: colors.ivory, color: colors.maroon, borderColor: colors.goldLight }}
            >
              {t(labels.open)}
            </button>
          </div>
        </div>
      )}

      {/* Petals */}
      <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden" aria-hidden="true">
        {Array.from({ length: PETALS }, (_, i) => (
          <span
            key={i}
            data-petal
            className="absolute -top-6 block h-4 w-2.5 rounded-[60%_60%_60%_60%/90%_90%_40%_40%] opacity-0"
            style={{ left: `${(i * 97) % 100}%`, background: i % 3 ? colors.marigold : colors.rose }}
          />
        ))}
      </div>

      {/* Hero */}
      <section className="relative flex min-h-svh flex-col items-center overflow-hidden px-5 pb-16">
        <div data-toran className="w-full max-w-3xl">
          <Toran className="block w-full" />
        </div>
        <div data-spin className="pointer-events-none absolute top-1/2 left-1/2 w-[min(170vw,980px)] -translate-x-1/2 -translate-y-1/2 opacity-25">
          <Mandala size="100%" />
        </div>
        <p data-hero-fade className="relative mt-2 text-xl" style={{ fontFamily: fonts.deva, color: colors.maroon }}>
          {labels.invocation.hi}
        </p>
        <div className="relative mt-6 flex w-full max-w-md flex-1 flex-col items-center justify-center px-8 pt-24 pb-12 text-center">
          <div data-hero-arch className="absolute inset-0">
            <Arch className="size-full" />
          </div>
          <p data-hero-fade className={`relative max-w-[15rem] text-xs leading-relaxed ${caps}`} style={{ color: colors.inkSoft }}>
            {t(labels.together)}
          </p>
          <h1 className="relative mt-5 text-[clamp(44px,12vw,72px)] leading-[1.05] font-semibold" style={{ ...display, color: colors.maroon }}>
            <span data-hero-line className={line}>
              <span className="block">{t(invite.bride.name).split(" ")[0]}</span>
            </span>
            <span data-hero-line className={line}>
              <span className="block text-[0.5em] italic" style={{ color: colors.gold }}>
                {t(labels.weds)}
              </span>
            </span>
            <span data-hero-line className={line}>
              <span className="block">{t(invite.groom.name).split(" ")[0]}</span>
            </span>
          </h1>
          <div data-hero-fade className="relative mt-6">
            <Divider />
          </div>
          <p data-hero-fade className="relative mt-4 text-lg" style={{ color: colors.ink }}>
            {formatDay(invite.weddingDate, lang)}
          </p>
          <p data-hero-fade className="relative text-lg" style={{ color: colors.inkSoft }}>
            {t(invite.city)}
          </p>
        </div>
        <p data-hero-fade className={`relative mt-6 text-xs ${caps}`} style={{ color: colors.inkSoft }}>
          {t(labels.scroll)} ↓
        </p>
      </section>

      {/* Families */}
      <section className="mx-auto flex max-w-2xl flex-col items-center gap-6 px-6 py-24 text-center">
        <div data-lotus>
          <Lotus />
        </div>
        <p data-reveal className="text-lg leading-relaxed" style={{ color: colors.inkSoft }}>
          {t(invite.blessings)}
        </p>
        <p data-reveal className={`text-base ${caps}`} style={{ color: colors.gold }}>
          {t(labels.invite)}
        </p>
        <div data-reveal>
          <h2 className="text-[clamp(36px,9vw,56px)] leading-tight font-semibold" style={{ ...display, color: colors.maroon }}>
            {t(invite.bride.name)}
          </h2>
          <p className="mt-1" style={{ color: colors.inkSoft }}>
            {t(invite.bride.parents)}
          </p>
        </div>
        <div data-reveal>
          <Divider />
        </div>
        <div data-reveal>
          <h2 className="text-[clamp(36px,9vw,56px)] leading-tight font-semibold" style={{ ...display, color: colors.maroon }}>
            {t(invite.groom.name)}
          </h2>
          <p className="mt-1" style={{ color: colors.inkSoft }}>
            {t(invite.groom.parents)}
          </p>
        </div>
      </section>

      {/* Events */}
      <section className="px-5 py-24" style={{ background: colors.paper }}>
        <h2 data-reveal className="text-center text-[clamp(38px,9vw,60px)] font-semibold" style={{ ...display, color: colors.maroon }}>
          {t(labels.celebrations)}
        </h2>
        <ol data-events className="relative mx-auto mt-14 flex max-w-xl flex-col gap-10">
          <div data-thread className="absolute top-0 bottom-0 left-8 w-px" style={{ background: colors.gold }} aria-hidden="true" />
          {invite.events.map((ev) => (
            <li key={ev.id} data-event className="relative flex gap-5">
              <div
                data-event-icon
                className="relative z-10 flex size-16 shrink-0 items-center justify-center rounded-full border"
                style={{ background: colors.ivory, borderColor: colors.gold }}
              >
                <EventIcon kind={ev.kind} size={36} />
              </div>
              <div className="flex-1 rounded-2xl border p-5" style={{ background: colors.ivory, borderColor: colors.goldLight }}>
                <h3 className="text-3xl leading-tight font-semibold" style={{ ...display, color: colors.maroon }}>
                  {t(ev.name)}
                </h3>
                <p className="mt-2 font-semibold">{formatDay(ev.startsAt, lang)}</p>
                <p style={{ color: colors.inkSoft }}>
                  {formatTime(ev.startsAt, lang)} · {t(ev.venue)}
                </p>
                {ev.mapsUrl && (
                  <a
                    href={ev.mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex h-11 items-center rounded-full border px-5 text-sm font-semibold"
                    style={{ borderColor: colors.maroon, color: colors.maroon }}
                  >
                    {t(labels.directions)} →
                  </a>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Countdown */}
      <section data-countdown className="relative overflow-hidden px-6 py-28 text-center" style={{ background: colors.maroon, color: colors.ivory }}>
        <div data-wheel className="pointer-events-none absolute top-1/2 left-1/2 w-[min(160vw,860px)] -translate-x-1/2 -translate-y-1/2 opacity-30">
          <Mandala size="100%" color={colors.goldLight} />
        </div>
        <p data-reveal className="relative text-lg" style={{ color: colors.goldLight }}>
          {t(labels.countdown)}
        </p>
        <div data-reveal className="relative mx-auto mt-8 grid max-w-lg grid-cols-4 gap-3">
          {([labels.days, labels.hours, labels.minutes, labels.seconds] as const).map((label, i) => (
            <div key={label.en} className="rounded-2xl border py-4" style={{ borderColor: colors.goldLight }}>
              <div className="text-[clamp(30px,8vw,52px)] leading-none font-semibold tabular-nums" style={{ fontFamily: fonts.display("en") }}>
                {countdown ? String(countdown[i]).padStart(2, "0") : "--"}
              </div>
              <div className="mt-1 text-sm" style={{ color: colors.goldLight }}>
                {t(label)}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Closing */}
      <section className="relative flex flex-col items-center gap-6 px-6 pt-24 pb-16 text-center">
        <div data-draw className="w-40">
          <Mandala size="100%" />
        </div>
        <h2 data-reveal className="text-[clamp(34px,8vw,54px)] leading-tight font-semibold" style={{ ...display, color: colors.maroon }}>
          {t(labels.awaiting)}
        </h2>
        <div data-reveal className="flex flex-col items-center gap-1">
          <p className={`text-sm ${caps}`} style={{ color: colors.gold }}>
            {t(labels.rsvp)}
          </p>
          {invite.contacts.map((c) => (
            <a key={c.phone} href={`tel:${c.phone.replace(/\s/g, "")}`} className="flex h-11 items-center text-lg underline-offset-4 hover:underline">
              {t(c.name)} · {c.phone}
            </a>
          ))}
        </div>
        <div data-reveal>
          <p style={{ color: colors.inkSoft }}>{t(labels.withLove)}</p>
          <p className="text-2xl font-semibold" style={{ ...display, color: colors.maroon }}>
            {t(invite.withLove)}
          </p>
        </div>
        <a
          data-reveal
          href={shareUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-13 items-center rounded-full px-8 font-semibold"
          style={{ background: colors.maroon, color: colors.ivory }}
        >
          {t(labels.share)}
        </a>
        <div className="mt-8 flex items-end gap-3" aria-hidden="true">
          {[40, 54, 68, 54, 40].map((s, i) => (
            <Diya key={i} size={s} />
          ))}
        </div>
      </section>
    </div>
  );
}
