# Invite platform – web app

Marketing site and (later) editor for the wedding invite platform.
See `../docs/invite-platform-research-and-plan.md` for the overall plan.

## Stack

- Next.js (App Router) + React + TypeScript
- Tailwind CSS v4, brand tokens in `src/app/globals.css`
- shadcn/ui components in `src/components/ui` (form controls, badges)
- GSAP (ScrollTrigger, SplitText) for motion, in `src/components/home/home-motion.tsx`
- Fonts bundled from `@fontsource` (Playfair Display, Mukta with Devanagari)

## Run

```bash
npm install
npm run dev     # http://127.0.0.1:3000
npm run build
npm run lint
```

## What exists

- `/` home page
- `/templates` design gallery with style filters
- `/i/sample` the "Mangalam" invite template with sample data (English and Hindi)
- A reel-size video of the same template, rendered with Remotion

## Invite templates

One data shape (`src/invite/schema.ts`) feeds every template, in English and Hindi.

| Template | Website | Video |
|---|---|---|
| Haveli (illustrated street journey) | `/i/sample-haveli` | composition `Haveli` |
| Mangalam (line-art, minimal) | `/i/sample` | composition `Mangalam` |

Haveli lives in `src/invite/templates/haveli`:

- `video.tsx` – the film: a camera travelling along a painted street, 1080x1920 at 30 fps
- `web.tsx` – the website invite: the same film driven by scrolling, plus directions, countdown and RSVP
- artwork in `public/templates/haveli` (AI-generated, original; sizes in `meta.json`)
- `scripts/process-art.py` – turns raw generated images into backdrops and cut-outs
- `scripts/make-music.py` – synthesises the background track from code

```bash
npm run video:studio                                  # preview the videos in a browser
npm run video:render                                  # Haveli, English, to out/haveli.mp4
npm run video:render -- --props='{"lang":"hi"}'      # Hindi
```

The video length grows with the number of events.

Brand name, contact and prices are placeholders in `src/lib/site.ts`.
Template entries in `src/lib/templates.ts` are placeholders until artwork exists.
