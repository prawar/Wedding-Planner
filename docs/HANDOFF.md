# Handoff: wedding invite platform

Read this first, then `docs/invite-platform-research-and-plan.md`, `docs/art-tooling.md` and
`web/README.md`.

## What we are building

A self-service platform where a couple picks a template, fills one form, and gets two outputs
from the same data: a responsive invite website and a reel-size (1080x1920) video. The video is
a paid add-on. English and Hindi. The owner is an individual, not a company.

The quality bar is an illustrated "story" invite: a camera travelling through a painted
Rajasthani street, names on a cloth scroll, each event as a painted scene. The owner's
reference is an Instagram reel by another studio; we follow the storytelling approach only and
must not copy its artwork.

## Repo state

- Repo `prawar/Wedding-Planner`, branch `claude/invitation-video-website-research-7cm5t1`.
  It is the only branch, so no pull request exists.
- App lives in `web/`. Run with `cd web && npm install && npm run dev`, then open
  `http://127.0.0.1:3000`. Dev and start scripts bind to localhost on purpose.

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind v4, shadcn/ui, GSAP, Remotion 4 for
video, Zod for the invite schema, fonts from `@fontsource`.

Next.js 16 differs from older versions; `web/AGENTS.md` says to read
`node_modules/next/dist/docs/` before writing Next-specific code.

## What exists

| Area | Where | Status |
|---|---|---|
| Home page | `web/src/app/page.tsx`, `web/src/components/home/` | Built, GSAP motion |
| Template gallery | `web/src/app/templates/page.tsx` | Built, style filters; only Haveli and Mangalam are real |
| Invite schema and sample | `web/src/invite/schema.ts`, `sample.ts` | Every text has `en` and `hi` |
| Haveli template (main one) | `web/src/invite/templates/haveli/` | Video and website invite built |
| Mangalam template (minimal line-art) | `web/src/invite/templates/mangalam/` | Video and website invite built; the owner found it too basic |
| Invite routes | `/i/sample-haveli`, `/i/sample` | Sample data only |
| Video entry | `web/src/remotion/` | Compositions `Haveli` and `Mangalam` |
| Artwork | `web/public/templates/haveli/` | AI-generated, original; sizes in `meta.json` |
| Art scripts | `web/scripts/process-art.py`, `upscale.py`, `make-music.py` | Cut-outs, Real-ESRGAN upscale, synthesised music |

Render a video: `npm run video:render` (Haveli, English), add
`-- --props='{"lang":"hi"}'` for Hindi. About 4.5 minutes per render on 4 CPU cores.
Rendered videos are not in the repo (`web/out` is ignored).

## How Haveli works

- `video.tsx` builds a timeline from the invite: intro scroll, one carved window per event,
  closing scroll, monogram ending. Length grows with the number of events (56 s for four).
- A virtual camera pans and zooms over a wide street made of two repeating paintings. Each
  element is positioned on screen individually. Do not go back to scaling one giant container:
  it exceeds browser texture limits when zoomed and renders garbage. CSS blur on the world
  layer caused the same glitch.
- The elephant is split into a body and four legs that swing while it moves.
- `web.tsx` plays the same composition with `@remotion/player`, driven by scroll position, and
  adds directions, countdown, RSVP numbers and a play-as-video button. The player is rendered
  only in the browser, because it breaks Next's prerender otherwise.

## Not built yet

1. Editor: form on the left, live preview on the right (designs are on the Claude design
   canvas; sections are Couple, Families, Events, Photos, Opening and music, Guests and links).
2. Database, login, saving invites, real slugs.
3. Payments (Razorpay planned) and a render queue for videos.
4. Guest personalisation and stored RSVPs.
5. More templates.

## Known gaps and open items

- Brand name, prices and contact are placeholders in `web/src/lib/site.ts`.
- All names, venues and phone numbers are made-up sample data.
- The music is synthesised from code and has not been checked by ear.
- Hindi wording needs a native reader's review; times show "pm" in Latin letters.
- People inside the event scenes do not move; `docs/art-tooling.md` suggests Meta Animated
  Drawings for that, and rembg or BiRefNet to replace green-screen cut-outs.
- Not tested on a real phone. On tall phones the scroll-driven film is cropped at the sides.
- Artwork was generated with Figma's image tool on the owner's personal Figma team (file
  "Invite template artwork"), which uses paid credits. Local generation needs a GPU.
- Licences were researched from secondary sources only. Confirm Remotion, GSAP and any model
  licence before selling. Remotion is free for individuals and companies of up to 3 people.

## Working preferences

- The owner wants rich, illustrated, heavily animated results, not minimal ones.
- Keep editing minimal for couples: form fields only, no free-form design changes.
- Commit author for cloud commits is "Claude"; the owner's personal git identity applies to
  repos under `~/personal/` on their Mac.
