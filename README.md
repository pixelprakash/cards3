# Futures of Learning

A speculative design space for imagining new futures of higher education: a research exercise from the Department of Design, IIT Hyderabad. This is version 3 of the study app (cards3). The flow, questions, answer codes and rules come from the research pack in `files/`. The name and landing-page wording come from "Landing page.docx" (27 November 2026). The look follows the version 3 moodboard.

A session takes 25 to 35 minutes, mostly on a phone. The participant names an imagined learning space and shapes it through six topics. They add detail, balance tensions, answer 12 statements about themselves, can ask for an AI-written description of the place, and end with a postcard from 2040 that the app draws from their answers.

## The look: your learning space takes shape

- **One drawn world.** Every topic is its own place in one landscape of open skies and flower meadows, keeping the spec's colour pair and motif for that topic. It is drawn in code (`src/art/scene.js`), so it stays sharp on any screen, needs no picture downloads, and works as a short band on a phone or a tall window on a desktop. Each place has its own sky, ridge lines and flower drifts, with a fine film grain on top.
- **The participant's world grows.** When a topic is finished, its landmark grows into the landscape behind the later places, and all of them stand together on the Halfway screen, the summary and the ending. A landmark never depends on what was answered, so no choice looks more rewarding than another (no points, no badges).
- **Desktop:** the questions are on the left, and the world fills the right side with the name and the places of the current stage (the same sides as the landing page, with the logo at the top left), with option cards in two columns where there is room. **Phone:** the place is a band that shrinks as you scroll.
- **Landing page:** an opening picture (four versions, see below; V1 is the sunrise of the launch painting: sun through coloured mist, two small green bushes, no people or buildings), then the document's sections. Postage stamps are windows onto places in the exercise; the last one is blank, for "what does not yet exist".
- The option pictures on the choice cards are the pack's own, unchanged. The postcard uses the pack's layers over the new sunrise.

## A/B: the two designs

A bar above every screen switches between two designs. `?design=a` or `?design=b` in the address picks one. Settings are `DESIGN` in `src/content/landing.js`.

- **A, Light:** the look of the first version (commit `577c5b0`): white pages, the research pack's watercolours (restored from that commit into `public/img/light/`, with its postcard sky and stamp), rust pill buttons, and the topics down the left on wide screens. Styles: `src/styles/light.css`.
- **B, New:** the current look, with its four opening pictures below. This is the default.
- **Only the look differs.** Questions, wording, spark prompts, required answers, saving and the researcher portal are shared, so switching keeps the answers. Two things are kept the same on purpose: A uses today's larger text sizes, not the earlier small ones, and today's landing wording ("Futures of Learning", "Begin").

| `DESIGN.mode` | What visitors get | Use it for |
|---|---|---|
| `"switch"` (now) | The bar, starting on B | Showing and comparing the two |
| `"split"` | A or B by chance, kept on that device, no bar | **A real A/B test** |
| `"A"` or `"B"` | That design only, no bar | Running the study on one design |

Each response records `design_version` (the design it began in), `design_assigned` (`random`, `link`, `switch`, `default` or `fixed`), `designs_seen`, `design_mixed` and, for B, `opening_picture`. The portal's Overview and the summary report compare A and B and say when the comparison is not fair: **only responses given a design at random compare fairly**, and anyone who saw both is counted apart. The split is a simple coin toss, so groups can be uneven when numbers are small. Before starting, agree with Sal the main measure and how many responses are needed, and check that the ethics approval covers an A/B comparison.

## The four opening pictures (V1 to V4, design B)

In design B, a switch at the top of the landing page changes the first picture. `?hero=1` to `?hero=4` in the address also picks one, and a visitor's choice is remembered on their device. Both settings are `HERO` in `src/content/landing.js`. **V4 is the default for now** (30 November 2026).

| | Picture | Where |
|---|---|---|
| V1 | The sunrise, as described above | `src/art/scene.js` |
| V2 | A university hall whose dome opens into leaves of tinted glass | `src/art/hero2.js` |
| V3 | The same hall; its dome keeps its shape and turns from stone to glass, and pages rise inside | `src/art/hero2.js` |
| **V4** | **"The next page is yours":** a great open book in the meadow. A paper university rises from the left page (a hall with its doorway cut through, arcades, steps, a banyan with a ring of stones). The right page is not written yet: two blank paper shapes part of the way up, a pencil drawing the next line, loose pages and a postcard rising | `src/art/book.js` |

- All art is drawn by our own code, with no people. V2 to V4 take their mood from four OriginKit backgrounds the team chose (Still Sunset Meadow, Corolla Gleam, Cloud Sky, Glimmer Vale); none of their code or artwork is used.
- V2 to V4 open once, in 4.6 seconds, then stay still. With reduced motion they appear finished. A mouse gives a little depth. Their code (about 14 KB sent) is fetched after the page, so a plain evening-coloured background shows for a moment first.
- The link-preview picture and the postcard still use the sunrise.

> **Decide before data collection.** The pack says of the launch painting: "Do not add buildings or people to it." A university seen first may steer what people imagine. V1 follows the pack; V2 to V4 do not (V4, as a paper model with a blank page, is designed to steer least, but this has not been tested). Ask Sal to choose one, then set `HERO.version` to it and `HERO.toggle` to `false`. The picture a response began with is recorded (`opening_picture`), but changes made later with this switch are not.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173 , the API runs locally with an in-memory database
npm run check      # 51 app checks and 16 server checks; no browser, account or key needed
npm run e2e        # 21 browser tests in headless Chrome (about 10 minutes; a stand-in plays the AI), including four full journeys with real clicks (both designs, phone and laptop): a whole journey at phone size, the researcher portal and its documents, the four opening pictures, the A/B switch, and the failures that matter
npm run build      # builds, then writes the landing page into index.html for search engines (scripts/prerender.mjs)
```

`npm run dev` sets `LOCAL_DB=1`, so saving works without any account (the data is lost when the server stops). The researcher portal is at `/researcher`; add `?sample=1` to look at it with made-up data.

`npm run images` rebuilds the option pictures and postcard layers from the PNG masters in `files/`, and draws the icons, grain tile and link-preview picture.

## Environment variables (set them in Vercel, never in the repository)

| Name | Needed for |
|---|---|
| `DATABASE_URL` (or `POSTGRES_URL`) | The shared database (Neon). Without it, saving answers returns 503 and each browser keeps its own copy. |
| `RESEARCHER_PASSWORD` | Researcher sign-in (at least 8 characters). Without it, nobody can sign in. |
| `RESEARCHER_USER` | Optional. Defaults to `Salil`. |
| `SESSION_SECRET` | Recommended. A long random string that signs the sign-in cookie. |
| `GEMINI_API_KEY` | The design-fiction story on S38 (Google's Gemini API). Without it no story can be written: participants are told the preview is unavailable and keep their summary. **Use a key from a project with billing turned on.** On the free tier Google may use what is sent to improve its products, people may read it, and its terms rule out personal information and users in the EEA, Switzerland and the UK. |
| `GEMINI_MODEL` | Optional. Defaults to `gemini-3.8-flash`. |
| `AI_DAILY_LIMIT` | Optional. The most AI stories in a day (default 600), a cap on cost. Also limited to 8 an hour per participant and 300 in 10 minutes per network address. |
| `SITE_URL` | The public address (for example `https://futuresoflearning.com`). Used for the canonical link, sitemap, structured data and the link-preview picture. If it is not set, Vercel's production address is used. |

Tables are created the first time they are needed.

## Art direction (`src/styles/craft.css`)

One idea across every screen, taken from the ending: **a postcard being made on a paper desk.** Warm paper and ink; answers are printed cards ticked with a pen; writing is on ruled lines and the name on a single line; buttons sit on a solid edge and press down; corners are small, with no pills and no blurred shadows. On desktop the picture is a mounted print with the place name in the postcard's handwriting (Kalam), and each topic is a postage stamp that gets a postmark once answered. The twelve statements are one ruled form.

## Type, effort and phones

- **Laptops and desktops** have two larger steps (end of `src/styles/app.css`). From 1000px wide: question 40 to 52px, text and answers 21px, smallest 17px. From 1500 × 820: question 50 to 60px, text 23px, smallest 18px.
- **Type scale** (top of `src/styles/app.css`), in rem so the reader's own browser text size is respected. Phone / wider screens: question 30 to 42px (long questions 26 to 38px), section heading 21 / 23, lead 19 / 20, text and answers 17 / 18, help 16 / 17, smallest 14 / 15. On the narrowest phones the 5-point scale stacks into full-width rows.
- **Less to hold in mind:** one progress line (the desktop picture panel no longer repeats it, and phones name only the current stage); no topic tags above questions; Skip shows only while a screen is empty; the footer keeps a live count ("2 of 3 chosen", tokens left, statements answered); after a tap on a first answer the next open statement scrolls into view (never for keyboard answers); the pictures for the next screen load ahead.
- **Phones:** shorter pictures that scroll away with the page, no hover styles that stick after a tap, instant press feedback, no double-tap delay, safe areas for notches, and a layout for very short screens (sideways, or keyboard open).
- **Waiting:** a small sunrise (`src/components/Loader.jsx`) while the app starts for someone returning, while a screen's code arrives, while the story is written and while the postcard is drawn. It rises three times and stops.

## Speed and search engines

- First view of the landing page, measured with V1 (V4 swaps V1's drawing inside the HTML for about 15 KB of code fetched afterwards): about 260 KB sent (HTML 15, JavaScript 42, CSS 10, fonts 192, plus a 13 KB grain tile). The Fraunces display cut (optical sizes) is about 65 KB of the fonts; importing `wght.css` instead of `opsz.css` in `src/main.jsx` saves it, at some cost to the headlines.
- The headline and all landing text are written into `index.html` at build time, so they show before any JavaScript runs and search engines read them. Returning participants do not see the landing page flash.
- Search: title, description, canonical link, Open Graph and X tags, structured data (`WebPage`, publisher IIT Hyderabad), `robots.txt`, `sitemap.xml` and a web manifest. The researcher page is not indexed.
- The artwork needs no image requests. The later screens, the postcard and the PDF code load in the background. Saving starts only after consent, and is batched.
- **Next is immediate** (about 10 to 20ms on this Mac, from at least 600ms): the warm light plays over the next screen instead of delaying it, and screens whose code has arrived are drawn without a blank frame. Scrolling runs no script, and the large landing artwork no longer animates, which redrew the whole picture on every frame.
- **Page to page** (`src/router.jsx`, "page to page" in `app.css`): with the browser's View Transitions, the header, footer buttons and picture panel hold still while the old question leaves and the next arrives from the side the person is heading to (the other way for Back). In headless Chrome on this Mac it began within 50ms of the tap, also at phone size with the processor slowed four times. If it cannot start within half a second it is skipped. Older browsers fade in the question only; reduced motion changes pages at once; the browser's own back gesture is left to the browser.
- No continuous animation: transitions, landmarks and the loader finish within five seconds (WCAG 2.2.2), and reduced motion turns them off.

## Accessibility (WCAG 2.2 Level AA)

Built and checked against Level AA. What was checked, in the browser, on every screen:

- Text contrast 4.5:1 (3:1 for large text), computed from the real styles. The edge of every control, field, chip and card is 3:1 or more (1.4.11). Greys from the pack that failed were darkened; see the open items.
- Keyboard: every control works with the keyboard, including the seesaw (arrow keys), step reordering (buttons as well as drag), and the sheets. Focus is always visible and never hidden under the sticky bars (2.4.11). Focus moves to the question when a screen opens. There is a skip link and a `main` landmark.
- Every screen has its own page title that follows the question. Headings, labels, and the `lang` are set. Required-answer hints are announced and linked to the field. Saved, tokens left and limits are announced politely.
- Back and Next: 56px tall. On phones Next fills the width beside Back; on desktop they follow the answers. Ctrl or ⌘ with Enter is Next from anywhere; Enter alone is Next only when no control has the focus.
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
- **Server** (`api/`): `sessions.js` merges patches and checks required answers on submit; `summary.js` calls the Claude API with the research team's story prompt (`_story_prompt.js`); `email.js` stores an email in its own table with no session id; `session.js` and `_auth.js` are the researcher sign-in.
- **Postcard** (`src/postcard/`): drawn on a canvas from the answers, a port of `files/06_Postcard_system/postcard_compositor_reference.py`. PNG (front and back side by side) or PDF (two pages) downloads are built in the browser.
- **Researcher portal** (`src/researcher/`): see below.

## The researcher portal

| Page | What the research team does there |
|---|---|
| Start | Counts, responses to review, the latest responses (each opens in place), and a full copy of the data (with a reminder after 7 days in that browser). |
| Responses | Quick views (All, To review, Warnings, Excluded, Test, Bin) with counts, search, filters and sorting, remembered while moving between pages. Open one beside the list; "Save and next" works through them. Bulk actions with **Undo**, download of the chosen ones (Word, PDF, Excel), a bin with restore, and permanent deletion (typed confirmation). |
| Events | Create, edit and delete events, copy each event's link (`?e=CODE`), and see its responses. Deleting an event leaves its responses and tags. |
| Emails | Add, correct, delete, search and download addresses. |
| Overview to Paradata | Funnel with the drop at each screen, every question, the activities, the 12 statements with EEA and CIO scores, written answers and paradata. Counts **included** responses only. A bar's length is always a share of a stated whole. |
| Download | Documents in **Word or PDF**: summary report, responses in full, written answers by question, column guide. Data: Excel, CSV (wide and long) and JSON. |
| Guide, Setup check | What review states and warnings mean, a searchable column guide, and whether the hosting settings are in place. |

- **Participants' answers cannot be edited.** Create, update and delete apply to the team's own records (reviews, events, emails). A whole response can be binned or deleted. A review is stored beside the answers and appears in downloads as `reference`, `review_done`, `review_status`, `review_tags` and `review_note`. "To review" means nobody has decided yet; analysis counts it until someone does.
- **AI text is never mixed into the participants' words.** The Words page and the "Written answers" document leave the AI-written stories out unless asked, and mark them when shown. A headline taken from a story's title is treated as AI wording too (`headline_source`).
- **Word and PDF** (`documents.js`, `docx.js`, `pdfdoc.js`) are built in the browser from one shared list of content. In a PDF, English and other western European text can be searched. Other scripts (Telugu, Hindi, Arabic …) and emoji are drawn correctly by the browser but placed as pictures; Word keeps them as text.
- **Two participants may use the same name.** Responses are kept apart by a hidden random id. The portal shows a short reference (like `R-4K7QZP`) and says when a name is shared. Participants never see either.
- **Warnings** (finished in under 8 minutes, or the same answer to all 12 statements) are prompts to read a response. Nothing is excluded automatically.
- **The full copy** holds all responses (the bin included), reviews and events, without emails. The portal cannot load it back in, so it does not replace database backups.
- Changes show only after the server accepts them. There is one researcher sign-in, so the portal does not record who made a change.

## What the participant's data looks like

One session per participant. The id is internal and never shown (no participant code anywhere). Answers use the codes from the spec (`GOV_Q1`, `PEO_MAIN`, `TOK_P`, `TRD_OPEN_lean`, `IDEA_EEA` …). Paradata per screen: time, visits, skips, changes, taps on Next without a required answer, the order options were shown, the device at each screen change, topic jumps (`topic_jumps`, `topic_jump_list`), returns to an unfinished session (`resume_events`), the devices seen (`devices`), the instrument version (`v3.0`), the prompt version (`P1`) and the event tag from `?e=EVENT-YEAR-CITY`. Emails are kept in a separate table and cannot be linked to answers.

## The story on S38 ("design fiction")

Built to the research team's brief "Review_Design_Fiction" (30 November 2026), the same in both designs.

1. **Summary first:** one short line for each answered question, each with **Edit**, which opens that screen and returns ("Back to my summary"). The twelve statements are not shown.
2. **An optional offer:** "We can turn your answers into a short story about one possible day. It is fiction, not a prediction." **Create my story** · **Edit my choices** · **Keep the summary only**, and "Include my reflection in the story" (off by default). **Keep the summary only** goes on to the next screen, also while a story is being written (a reply that arrives afterwards is ignored).
3. **The story:** marked "A story, not a prediction", with **Edit story** · **Try another version** · **Use this on my postcard** (its title becomes the headline, which can be changed), the question "Does this story reflect your choices?" (**Yes** · **Edit** · **Remove details**, which rewrites it without added details), the AI's own lists of choices shown and of details added or missing, **Remove the story**, and the summary below.
4. **If the AI cannot be reached**, no story is made up: the page says the preview is not available and keeps the summary.

- **The prompt** is copied word for word into `api/_story_prompt.js` (a check compares its fingerprint). Only its three blanks are filled: 300 words, the tone "Hopeful, thoughtful, slightly dramatic", and the answers as structured data with screen numbers. After the team's words come a few notes from the app (length, show the choices through what people do, no personal names, no survey phrases, no invented people or rules, and a different way of opening picked for each story), because test stories needed them. Answers are sent as data, never as instructions, without the session id. A busy service, a per-minute limit or a spoiled reply is asked again, up to three times while there is time. When a story still fails, the reply carries a short code for the kind of failure (`why`), and one that needed a second try says so (`retried`). The model is told the place's name.
- **Nothing is written until the participant asks** (before, it was written during the statements). Their answers are never changed by it.
- **Data:** `AI_status` (`done`, `failed`, `pending`, `cancelled`), `AI_title`, `AI_text`, `AI_edit_text`, `AI_choices_shown`, `AI_needs_review`, `story_choice` (`story`, `removed`, `summary only`), `story_include_reflection`, `story_versions`, `story_reflects_choices`, `story_details_removed`, `headline_source`; `AI_prompt_version` is `F1`.

**For Sal to confirm:**
- "University of Elsewhere" in the brief is read as the participant's own name for their place, so the heading is "[Name], imagined in a day".
- Length: 300 words (the prompt allows 150 or 300). No tone or length choice is shown to participants.
- Unless "Include my reflection" is ticked, **what the participant wrote is not sent to the AI at all** (sentences from S04, S07, S14, S29, S31, S32, S33 and S35). Names of options they added themselves, and the place's name, are still sent.
- A story the participant removes is not shown or used, but **is still kept in the research data**, marked `removed`. Say if it should be erased.
- "Remove details" is a rewrite by the AI, so check some results.
- If the postcard headline is skipped, it is now the kept story's title, or else "[Name] is alive" (before: the first sentence of the description).
- The consent screen still says "An AI tool will turn your choices into a short description" (approved wording, unchanged), while the story is now optional. "About this study" says it is on request. Check both with the ethics approval.

**Changes to earlier screens from the same document** (recorded as version `v3.1`; earlier responses say `v3.0`):

- **S07:** new question and follow-up.
- **S08:** "How can someone join?", select all that apply. Export columns are now `MEM_Q1_ANY`, `MEM_Q1_COND` and so on.
- **S12:** new role wording. The codes are unchanged, so compare versions before pooling: `SUPP` was "Support and connect" and is now "Connect learners with people, places or resources".
- **S13:** "how is learning organised?", up to 2, the first is the main approach (new column `ORG_MAIN`).
- **S14:** the step-by-step part is removed. Steps already recorded stay in the export.
- **S15:** up to 2 (it was 3), the first is the main one.
- **S27:** new question and help, and a fifth option, "Different journeys have different endpoints" (its small picture was drawn for the app).

**To confirm with Sal:** S13 keeps "At {name}," in front of the new question, as the other screens do. S08's three options are unchanged under the new question. The document notes that S15 appears before S14; the app does that on purpose (original spec), so the order is unchanged.

## Spark prompts

The prompts come from the research team's documents in `src/Prompts`. **Those documents are not in the repository** (they hold unpublished analysis notes). `src/content/sparks.js` is generated from them with `python3 -I scripts/make-sparks.py .`; `npm run check` always checks the list against its verified fingerprint, and also compares it with the documents word for word on a copy that has them. As the research team asked (29 Nov 2026), **only the sentences numbered 1 to n are used, and that number is the code recorded when a participant sees one**; the red notes and the group headings are ignored.

Sparks are on S04, S14 parts 1 and 3, S29, S32, S35 (first turning point) and S40. The spark button is only the app's own diamond mark, the same everywhere. Its words ("Need a spark?", "Another spark") show as a small hint beside it for a few seconds when it appears, and again under a pointer or keyboard focus. The mark floats briefly, then rests (no movement if the device asks for less). One prompt for each tap, in a random order fixed for each participant, none repeated until all are seen; `<Name>` becomes the working name. Exports add `S04_sparks_seen`, `S14P1_sparks_seen`, `S14P2_sparks_seen`, `S14P4_sparks_seen`, `S29_sparks_seen`, `S32_sparks_seen`, `S35_sparks_seen` and `S40_sparks_seen` (numbers in the order shown) and `spark_set`, and the Excel file has a "Spark prompts" sheet to read the numbers against.

## The server

- **Functions** (`api/`): `sessions`, `session` (researcher sign-in), `summary`, `email`, `emails`, `reviews`, `events`, `health` (setup check, signed in). `_guard.js` makes every change to the team's records need a sign-in and come from this site. Postgres tables are created on first use: `ib_sessions`, `ib_contacts`, `ib_limits`, `ib_reviews`, `ib_events`.
- **Saving** writes only if the stored copy is still the one the change was merged onto; otherwise it merges again, so saves arriving together do not erase each other.
- **Emails** are stored with a random id and nothing else, and are exported alphabetically. Honest limit: someone with direct access to the database or to the host's request logs could still try to match them by timing, and the session records that an email was left (`email_left`, from the spec). If the promise needs to be stronger, collect emails in a separate form outside this app. If an earlier deployment created `ib_emails` (it had times), export anything needed and delete that table.
- **Network addresses** are counted as keyed fingerprints and never stored. The host (Vercel) keeps its own request logs.
- **Limits per 10 minutes:** 600 saves a session, 500 new sessions and 60,000 saves an address (a conference room shares one), 200 emails an address, 300 summaries an address. AI stories also: 8 an hour a session, `AI_DAILY_LIMIT` a day.
- **AI story:** Google's Gemini API, called directly with the key in a header; model `GEMINI_MODEL`. The model thinks before writing, so the token limit is 16,000 (thinking level "low", so a story arrives while the participant waits). A reply is shown only if it finished and has a title and a story in the asked-for form. A busy service is tried once more. The model that wrote each story is stored (`AI_model`). **Not yet run against the real API:** after adding the key, use Setup check > "Also test the AI story".

## Going live: the backend

The server runs in **Singapore** (`sin1` in `vercel.json`). Neon has no region in India (checked 30 November 2026), and Singapore is its nearest. Create the database there: a Neon project's region cannot be changed later. The data is then held outside India, so check that the ethics approval allows this.

1. In Vercel, import the GitHub repository (skip if the project exists). Framework preset: Vite. Production branch: `main`.
2. Create the database: Vercel project > Storage > Create Database > Neon, region **Singapore (ap-southeast-1)**. It adds `DATABASE_URL` to the project by itself.
3. In the project's Settings > Environment Variables add `RESEARCHER_PASSWORD` (16 characters or more), `SESSION_SECRET` (32 or more, random), `GEMINI_API_KEY`, and later `SITE_URL`. To make a random value without showing it on screen: `openssl rand -base64 36 | pbcopy` (it goes to the clipboard). Make the Gemini key in Google AI Studio, turn on billing for its project, and set a budget alert. Never put any of these in the repository or in a chat.
4. Redeploy, sign in at `/researcher`, then open `/api/health` and then `/api/health?ai=1`. Every line should say `ok`.
5. Finish one journey on a phone; the ending should say the answers reached the research team. Ask for the story on S38. In the portal that response shows `AI_status` `done` and a model name. Mark it as a test, or delete it.
6. Turn on the database's point-in-time restore or backups, and agree how long the data is kept.

### Before real participants: the database plan

Neon's Free plan (pages read 30 November 2026: [plans](https://neon.com/docs/introduction/plans), [Vercel integration](https://neon.com/docs/guides/vercel-managed-integration)) is enough for testing, not for research data:

- It restores only the last 6 hours (and at most 1 GB of changes). It has 1 manual snapshot and no scheduled backups.
- No uptime SLA, community support only, no protected branches, no IP allow list.
- 100 compute-hours and 5 GB of transfer a month: using up either suspends the database until the next period or an upgrade. At the 1 GB storage limit, writes fail. Neon says these limits do not delete data.
- On any plan, with a database created through Vercel: deleting it in Vercel deletes the Neon project (recoverable for 7 days while the integration remains), and uninstalling the integration deletes the Neon organisation and everything in it.
- The [regions page](https://neon.com/docs/introduction/regions) says Free projects inactive for 90 days or more are subject to deletion. The sentence sits in a notice about Azure regions, so ask Neon whether it applies elsewhere.

## When things go wrong

- **Saving:** a save the server ignores as old (a second tab, or a session left behind) is sent again with a newer number, so it is not lost. Sessions left behind by "Start a new one" are retried when the app opens, when the connection returns and every 20 seconds. Nothing is sent without consent.
- **The ending** says whether the answers have reached the research team. If not, it asks the participant to keep the page open, offers "Try again now", and the browser warns before closing. It also offers "Start a new one", for shared devices.
- **A screen that cannot load** shows a recovery screen with Reload; answers stay on the device.
- **Researcher sign-in:** a link in the landing page footer. 10 tries in 10 minutes per address and 200 over all addresses (someone abusing this could keep the researcher out for 10 minutes). Use a long password and set `SESSION_SECRET`. The sign-in page fills in nothing, and the made-up-data link shows only while developing (`/researcher?sample=1` still works if typed).
- **The AI story** is requested only from this site, within the limits above. This stops casual misuse, not a determined script, which can imitate a browser; the daily limit caps what that could cost.

## Where this differs from the locked spec (v3), for Sal to approve

1. **Name and landing wording** follow "Landing page.docx": "Futures of Learning", "Begin". The spec's "Imagine new ways and places for learning", "Start designing", the line "It can be a college, a university, a network, a space, or something new" and the old share text are gone. "About 25–35 minutes" is kept.
2. **The study paragraph is held until the end.** It names the IDEA scale, whose statements participants answer later, so the landing page shows only "This exercise is one instrument within a doctoral work." The full paragraph appears on the last screen, and in About this study for people who have finished. A check in `npm run check` keeps it off the landing page.
3. **Paintings** are replaced by the drawn world (spec 5). Topic colour pairs and motifs are kept; the launch composition is kept.
4. **Colours and buttons:** buttons are cobalt (#2440C8), not #B03A0B. Selected cards keep the 2 px outline, tick and topic tint.
5. **Postcard:** the sky and stamp use the new sunrise, and the name is white on it. The layers, rules and fallbacks are unchanged.
6. The "Pedagogy Playcards" section of the document is left out, as asked.
7. **Small labels removed:** the capital topic tags above questions ("GOVERNANCE" and so on, and "WHERE THE RIVER BEGINS"), the "Your learning space" caption and the "Shape complete" pill. "TURNING POINTS" is now an ordinary heading, and the badges read "Main", "Also", "Most often". On the landing page, "A speculative design space" and the tagline are one sentence, and "Design as inquiry." sits under the statement.
8. **Picture band:** it scrolls away with the page and no longer stays as a 64px strip over the answers (spec 5.1).
9. **Skip** is hidden once something on the screen is answered. **Statements** scroll to the next one after a tap. Both can change the paradata (skips, time per screen), so compare with this in mind.
10. **Layout of three screens:** on S04 the sentence starters sit under the text box; on S40 the headline box comes before the postcard, and the empty card says "Your headline will appear here" instead of showing the example; on S14 "Next part" is a full-width button.
11. **S02:** the line "Shown after you agree." was a design note and is removed. **S36:** "Almost there." is the heading and the rest of the sentence is in text size.
12. **S14:** the footer button reads "Next part" and opens parts 2 and 3 in turn; panels no longer close by themselves. This can change which parts people fill in.
13. **Requirements** show quietly above Next before it is pressed. **Topics** says "Done", "Skipped" or "Not opened". **Option pictures** are larger (64px) with a little more contrast and colour, the same for every option.
14. **Ending:** a line saying whether the answers arrived, and "Start a new one". **S38** is replaced: see "The story on S38".
15. **About this study** names the AI tool (Gemini, made by Google; it was Claude until December 2026). Please confirm this wording with the ethics approval. The **landing footer** has "Researcher sign-in".
16. **Email table:** spec S42 says "email, time". The time is not stored, so an address cannot easily be matched to a session (see The server).
17. **Researcher portal:** neither the spec nor the web storyboard describes one (the mobile storyboard was not checked). Its review states, warnings and events are new, so please confirm how exclusions will be reported in the methods.
18. **Opening picture:** the default is now V4, which shows a (paper) university, against the pack's instruction for the launch painting. See "The four opening pictures": confirm one and turn the switch off before data collection.

19. **Name box:** the grey example "University of Elsewhere" (spec section 4) is now "Any name you like". A sample name, above all one starting "University of", could steer what people call their place and take it to be. `name_is_example` compares with the new words.
20. **A/B comparison:** the spec describes one design. Design A follows its look more closely than B does. See "A/B: the two designs".

## Open items

1. **Logo.** The temporary Futures of Learning logo was not in the project, so the app uses a small drawn sun mark and the name in type.
2. **About this study** still needs the ethics approval number and a contact email: fill in `ethics` and `contact` in `src/content/landing.js` and they appear.
3. **Team list:** the third entry is "Mr. Musunuri Naga Sai Sri Surya Prakash, Research Assistant" (given on 30 November 2026, in place of "Mr. Soorya" in the document).
4. **Spark prompts: questions for Sal.** (a) The black "question:" lines in three documents differ from the screens: S04 ("What do you want to experience ... that you cannot find anywhere else?"), S14 part 1 ("What do people explore, practise or create?") and part 4 ("What can people make, understand or change?"). The screens keep the storyboard wording, because only the numbered sentences are to be taken. (b) The red designer notes were ignored, as asked. If any of these are meant for the app, say so: a 50-character limit on turning points; the part 4 starter chips above the box, with every tap recorded; recording reorders as `MOM_STEP_reorders`; `HEADLINE_source` (the existing `HEADLINE_fallback` already says whether the summary supplied it); showing the current year where a prompt says 2026 (the same until January 2027). (c) The documents hold 144 numbered prompts; the red notes give higher counts for seven of them. Please confirm the lists are final before data collection, as adding or removing a prompt renumbers the ones after it.
5. **Prompt P1** (spec section 11) is replaced by the research team's design-fiction prompt.
6. **S33 "Say more"** is in the storyboard but has no data field in the spec. It is saved as `TRD_note`.
7. **S05 wording** says "walk into", which assumes a building. It is left as in the storyboard.
8. **S27:** "After a set length of time" and "There is no finish line" replace each other (spec 14 reports contradictions without naming them).
9. **Test before launch:** real screen readers (VoiceOver, TalkBack, NVDA), real phones, and a usability test with 5 to 8 participants that measures session time.
