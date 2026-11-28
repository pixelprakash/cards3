# Futures of Learning

A speculative design space for imagining new futures of higher education: a research exercise from the Department of Design, IIT Hyderabad. This is version 3 of the study app (cards3). The flow, questions, answer codes and rules come from the research pack in `files/`. The name and landing-page wording come from "Landing page.docx" (27 November 2026). The look follows the version 3 moodboard.

A session takes 25 to 35 minutes, mostly on a phone. The participant names an imagined learning space and shapes it through six topics. They add detail, balance tensions, answer 12 statements about themselves, read an AI-written description of the place, and end with a postcard from 2040 that the app draws from their answers.

## The look: your learning space takes shape

- **One drawn world.** Every topic is its own place in one landscape of open skies and flower meadows, keeping the spec's colour pair and motif for that topic. It is drawn in code (`src/art/scene.js`), so it stays sharp on any screen, needs no picture downloads, and works as a short band on a phone or a tall window on a desktop. Each place has its own sky, ridge lines and flower drifts, with a fine film grain on top.
- **The participant's world grows.** When a topic is finished, its landmark grows into the landscape behind the later places, and all of them stand together on the Halfway screen, the summary and the ending. A landmark never depends on what was answered, so no choice looks more rewarding than another (no points, no badges).
- **Desktop:** the world fills the left side with the name and the journey; the questions are on the right, with option cards in two columns where there is room. **Phone:** the place is a band that shrinks as you scroll.
- **Landing page:** the sunrise of the launch painting (sun through coloured mist, two small green bushes, no people or buildings), then the document's sections. Postage stamps are windows onto places in the exercise; the last one is blank, for "what does not yet exist".
- The option pictures on the choice cards are the pack's own, unchanged. The postcard uses the pack's layers over the new sunrise.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173 , the API runs locally with an in-memory database
npm run check      # 31 checks that need no browser
npm run build      # builds, then writes the landing page into index.html for search engines (scripts/prerender.mjs)
```

`npm run dev` sets `LOCAL_DB=1`, so saving works without any account (the data is lost when the server stops). The researcher dashboard is at `/researcher`; add `?sample=1` to look at it with made-up data.

`npm run images` rebuilds the option pictures and postcard layers from the PNG masters in `files/`, and draws the icons, grain tile and link-preview picture.

## Environment variables (set them in Vercel, never in the repository)

| Name | Needed for |
|---|---|
| `DATABASE_URL` (or `POSTGRES_URL`) | The shared database (Neon). Without it, saving answers returns 503 and each browser keeps its own copy. |
| `RESEARCHER_PASSWORD` | Researcher sign-in (at least 8 characters). Without it, nobody can sign in. |
| `RESEARCHER_USER` | Optional. Defaults to `Salil`. |
| `SESSION_SECRET` | Recommended. A long random string that signs the sign-in cookie. |
| `ANTHROPIC_API_KEY` | The AI summary on S38. Without it the participant sees their answers as a short list, as the spec says. |
| `ANTHROPIC_MODEL` | Optional. Defaults to `claude-sonnet-5-5`. |
| `SITE_URL` | The public address (for example `https://futuresoflearning.com`). Used for the canonical link, sitemap, structured data and the link-preview picture. If it is not set, Vercel's production address is used. |

Tables are created the first time they are needed.

## Speed and search engines

- First view of the landing page: about 260 KB sent (HTML 15, JavaScript 42, CSS 10, fonts 192, plus a 13 KB grain tile). The Fraunces display cut (optical sizes) is about 65 KB of the fonts; importing `wght.css` instead of `opsz.css` in `src/main.jsx` saves it, at some cost to the headlines.
- The headline and all landing text are written into `index.html` at build time, so they show before any JavaScript runs and search engines read them. Returning participants do not see the landing page flash.
- Search: title, description, canonical link, Open Graph and X tags, structured data (`WebPage`, publisher IIT Hyderabad), `robots.txt`, `sitemap.xml` and a web manifest. The researcher page is not indexed.
- The artwork needs no image requests. The later screens, the postcard and the PDF code load in the background. Saving starts only after consent, and is batched.
- No continuous animation: the sunrise and the growing landmarks finish within five seconds (WCAG 2.2.2), and reduced motion turns them off.

## Accessibility (WCAG 2.2 Level AA)

Built and checked against Level AA. What was checked, in the browser, on every screen:

- Text contrast 4.5:1 (3:1 for large text), computed from the real styles. The edge of every control, field, chip and card is 3:1 or more (1.4.11). Greys from the pack that failed were darkened; see the open items.
- Keyboard: every control works with the keyboard, including the seesaw (arrow keys), step reordering (buttons as well as drag), and the sheets. Focus is always visible and never hidden under the sticky bars (2.4.11). Focus moves to the question when a screen opens. There is a skip link and a `main` landmark.
- Every screen has its own page title that follows the question. Headings, labels, and the `lang` are set. Required-answer hints are announced and linked to the field. Saved, tokens left and limits are announced politely.
- Reflow at 320 px, text spacing (1.4.12), and 200% zoom do not clip or scroll sideways. Touch targets are 40 px or more (24 px is the minimum).
- Reduced motion is respected everywhere (spec section 15). No sound, no flashing.
- Each drawn place has a text description; option pictures are decorative. The postcard canvases have text descriptions.
- Text on the painted landing page was measured against the actual pixels: the lowest is 5.3:1 for large text and 5.5:1 for body text (320 px wide).

Not done: a test with real screen readers (VoiceOver, TalkBack, NVDA) and with real users who use assistive technology. Do this before launch.

## How it works

- **Preact (with its React compatibility layer) + Vite**, a small built-in hash router (`#/s/S06`), plain CSS. The code is written as React; `vite.config.js` aliases `react` to `preact/compat`. Fraunces, Inter and Kalam are self-hosted from npm packages.
- **All wording and answer codes** are in `src/content/screens.js`, copied from the spec and storyboards. Screen ids (S01 to S47) are the pack's ids.
- **Flow and rules** are in `src/flow/`: screen order, topics and the progress line, the picking rules (first tap = main, limits, own option), and the required answers. `required.js` runs in the browser and again on the server.
- **Saving.** The browser keeps a copy and sends only the parts that changed (`src/state/sync.js`), one request at a time and in order, with retry and back-off. No `keepalive`. A save that fails is kept and tried again; after two failures the participant sees the offline screen (S45). "Start again" always works.
- **Server** (`api/`): `sessions.js` merges patches and checks required answers on submit; `summary.js` calls the Claude API with prompt P1; `email.js` stores an email in its own table with no session id; `session.js` and `_auth.js` are the researcher sign-in.
- **Postcard** (`src/postcard/`): drawn on a canvas from the answers, a port of `files/06_Postcard_system/postcard_compositor_reference.py`. PNG (front and back side by side) or PDF (two pages) downloads are built in the browser.
- **Researcher dashboard** (`src/researcher/`): overview and funnel, every question, the activities (tokens, practices, tensions, how it begins), the 12 statements with EEA and CIO scores, all the words people wrote, paradata, a participant sheet, and downloads (Excel, CSV wide and long, JSON, emails).

## What the participant's data looks like

One session per participant. The id is internal and never shown (no participant code anywhere). Answers use the codes from the spec (`GOV_Q1`, `PEO_MAIN`, `TOK_P`, `TRD_OPEN_lean`, `IDEA_EEA` …). Paradata per screen: time, visits, skips, changes, taps on Next without a required answer, the order options were shown, the device at each screen change, the instrument version (`v3.0`), the prompt version (`P1`) and the event tag from `?e=EVENT-YEAR-CITY`. Emails are kept in a separate table and cannot be linked to answers.

## Where this differs from the locked spec (v3), for Sal to approve

1. **Name and landing wording** follow "Landing page.docx": "Futures of Learning", "Begin". The spec's "Imagine new ways and places for learning", "Start designing", the line "It can be a college, a university, a network, a space, or something new" and the old share text are gone. "About 25–35 minutes" is kept.
2. **The study paragraph is held until the end.** It names the IDEA scale, whose statements participants answer later, so the landing page shows only "This exercise is one instrument within a doctoral work." The full paragraph appears on the last screen, and in About this study for people who have finished. A check in `npm run check` keeps it off the landing page.
3. **Paintings** are replaced by the drawn world (spec 5). Topic colour pairs and motifs are kept; the launch composition is kept.
4. **Colours and buttons:** buttons are cobalt (#2440C8), not #B03A0B. Selected cards keep the 2 px outline, tick and topic tint.
5. **Postcard:** the sky and stamp use the new sunrise, and the name is white on it. The layers, rules and fallbacks are unchanged.
6. The "Pedagogy Playcards" section of the document is left out, as asked.

## Open items

1. **Logo.** The temporary Futures of Learning logo was not in the project, so the app uses a small drawn sun mark and the name in type.
2. **About this study** has no ethics approval number, AI provider details or contact email yet. The pack asks the research team to add them.
3. **Team list:** "Mr. Soorya" has no role in the document, so none is shown.
4. **Spark prompts.** The pack does not list "the 10 prompts". The ten in `SPARKS` were written for the build.
5. **Prompt P1** mentions the 2040 headline, but the headline is written after the summary.
6. **S33 "Say more"** is in the storyboard but has no data field in the spec. It is saved as `TRD_note`.
7. **S05 wording** says "walk into", which assumes a building. It is left as in the storyboard.
8. **S27:** "After a set length of time" and "There is no finish line" replace each other (spec 14 reports contradictions without naming them).
9. **Test before launch:** real screen readers (VoiceOver, TalkBack, NVDA), real phones, and a usability test with 5 to 8 participants that measures session time.
