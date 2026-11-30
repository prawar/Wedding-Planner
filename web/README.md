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

One data shape (`src/invite/schema.ts`) feeds both outputs:

- `src/invite/templates/mangalam/web.tsx` – scrolling invite, animated with GSAP
- `src/invite/templates/mangalam/video.tsx` – 1080x1920, 30 fps video, animated per frame
- `src/invite/templates/mangalam/motifs.tsx` – SVG artwork shared by both

```bash
npm run video:studio                                  # preview the video in a browser
npm run video:render                                  # English, to out/mangalam.mp4
npm run video:render -- --props='{"lang":"hi"}'      # Hindi
```

The video length grows with the number of events. It has no music yet.

Brand name, contact and prices are placeholders in `src/lib/site.ts`.
Template entries in `src/lib/templates.ts` are placeholders until artwork exists.
