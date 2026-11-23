# Imagine new ways and places for learning

A speculative design space for new learning models in higher education. This is version 3 of the study app (cards3): a new flow, new words, new pictures and new screens, built from the handover pack in `files/` (design spec, storyboards, paintings, option scenes, brand files, postcard system). It keeps the research purpose of the earlier app.

A session takes 25 to 35 minutes, mostly on a phone. The participant names an imagined learning space, shapes it through six topics, adds detail, balances tensions, answers 12 statements about themselves, reads an AI-written description of the place, and ends with a postcard from 2040 that the app draws from their answers.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173 , the API runs locally with an in-memory database
npm run check      # 26 checks that need no browser
npm run build
```

`npm run dev` sets `LOCAL_DB=1`, so saving works without any account (the data is lost when the server stops). The researcher dashboard is at `/researcher`; add `?sample=1` to look at it with made-up data.

To change a picture: edit the PNG master in `files/`, then run `npm run images` (it writes WebP files to `public/img/`).

## Environment variables (set them in Vercel, never in the repository)

| Name | Needed for |
|---|---|
| `DATABASE_URL` (or `POSTGRES_URL`) | The shared database (Neon). Without it, saving answers returns 503 and each browser keeps its own copy. |
| `RESEARCHER_PASSWORD` | Researcher sign-in (at least 8 characters). Without it, nobody can sign in. |
| `RESEARCHER_USER` | Optional. Defaults to `Salil`. |
| `SESSION_SECRET` | Recommended. A long random string that signs the sign-in cookie. |
| `ANTHROPIC_API_KEY` | The AI summary on S38. Without it the participant sees their answers as a short list, as the spec says. |
| `ANTHROPIC_MODEL` | Optional. Defaults to `claude-sonnet-5-5`. |
| `SITE_URL` | Optional. The public address, so shared links get an absolute preview-image address. Vercel's own address is used if this is not set. |

Tables are created the first time they are needed.

## Speed

The first page (landing) is about 209 KB, 144 KB over the wire: Preact and the router are 45 KB, the first three screens 28 KB, and the two fonts and one painting make up the rest. Before this pass it was about 500 KB, 230 KB over the wire.

- The first three screens load first. The rest of the journey and the ending (summary, postcard, PDF, Kalam font) are separate chunks fetched in the background while the participant reads, so Next never waits.
- The next screen's painting is fetched in the background while the current one is on show.
- The two fonts the first page needs are preloaded. Option scenes are saved at 168 px (they are shown at 54 px). The shared-link picture is a JPEG (45 KB, was 382 KB). Icons are small PNGs.
- Saving starts only after the participant has agreed to take part, and is batched (about 2 s after the last change, and on every screen change). Opening the page costs no database write.
- The painting band reads its size once and only sets a CSS variable on scroll (no layout work per frame). The postcard blur is done by shrinking and enlarging, which is quick on a phone and works in every browser.

## Accessibility (WCAG 2.2 Level AA)

Built and checked against Level AA. What was checked, in the browser, on every screen:

- Text contrast 4.5:1 (3:1 for large text), computed from the real styles. The edge of every control, field, chip and card is 3:1 or more (1.4.11). Greys from the pack that failed were darkened; see the open items.
- Keyboard: every control works with the keyboard, including the seesaw (arrow keys), step reordering (buttons as well as drag), and the sheets. Focus is always visible and never hidden under the sticky bars (2.4.11). Focus moves to the question when a screen opens. There is a skip link and a `main` landmark.
- Every screen has its own page title that follows the question. Headings, labels, and the `lang` are set. Required-answer hints are announced and linked to the field. Saved, tokens left and limits are announced politely.
- Reflow at 320 px, text spacing (1.4.12), and 200% zoom do not clip or scroll sideways. Touch targets are 40 px or more (24 px is the minimum).
- Reduced motion is respected everywhere (spec section 15). No sound, no flashing.
- Paintings have alt text, option scenes are decorative. The postcard canvases have text descriptions.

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

## Open items for the research team

These are marked in the code and listed here so nothing is missed.

1. **Spark prompts.** The pack says "the 10 prompts" but does not list them. The ten in `SPARKS` (`src/content/screens.js`) were written for the build. Approve or replace them.
2. **About this study (S43).** The pack marks the purpose, team, logos, ethics number, AI provider and contact email as "added by the research team". They are placeholders in `ABOUT`.
3. **Prompt P1** (`api/summary.js`) is the spec's wording. Sal approves the final text. P1 mentions "the 2040 headline", but the headline is written after the summary (S40 comes after S38), so it cannot be used.
4. **S33 "Say more".** The storyboard shows a "Say more" box under the seesaws, but the spec's data list has no field for it. It is saved as `TRD_note`.
5. **S05 wording.** The storyboard says "walk into [Name]", which assumes a building. The spec asks for place-neutral words in new text. Left as in the storyboard.
6. **Colour contrast.** The small grey label (#8A867E) is 3.6:1 on white. It is darkened to #6F6B63 (5.2:1). Two topic colours are darkened where text uses them: Governance #C2603A becomes #B65A37 and Learning organisation #B87A1E becomes #996519. Paintings and fills keep the pack's colours.
7. **One contradiction rule.** Spec section 14 says contradictory answers were accepted but does not say which. On S27, "After a set length of time" and "There is no finish line" replace each other.
8. **Paintings.** The pack lists the weakest drafts to repaint first: Time and pathways (S27), Pedagogy (S14), and the small scenes for Explain and Guide (S12).
9. **Usability test** with 5 to 8 participants, measuring session time.
10. **Test data.** The 15 test records named in the spec belong to the old app's database. This app starts with an empty database.
