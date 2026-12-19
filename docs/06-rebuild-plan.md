# Rebuild plan: our own copy of "For DAD"

Written 2026-12-18. Read with `02-creative-plan.md` (the idea) and `04-engineering-plan.md` / `eng-E1-architecture.md` (the build).

## 1. Repo and ownership (decided with the owner)
- This folder is a **clone** of someone else's repo: `https://github.com/Kikks/for-dad-hof-lekki` (the current `origin`).
- **We do not work on that repo and never push to it.**
- We build **our own version**. It lives on **our own GitHub** (CodeLikeAkin), in a **new repo**, like a fork.
- Steps:
  1. Keep the clone as a read-only reference. Rename `origin` to `upstream` (`git remote rename origin upstream`) so a stray `git push` cannot reach Kikks' repo. Also disable pushing to it (`git remote set-url --push upstream no_push`).
  2. Make a new empty repo under CodeLikeAkin. **Ask the owner first** (creating a repo and pushing are outward-facing).
  3. Add it as `origin` and push `main`. **Ask the owner first** again, right before the push.
  4. Hosting: our own Vercel project from our own repo. **Ask the owner first** before any deploy. The `.vercelignore` and `vercel.json` already exist.
- Before the first push, check the history and files for anything that should not be on our repo: Kikks' name or credits (`CREDITS.md`), private notes, `.env`, raw media. Keep honest credit for work we took from the original.
- Open question for the owner: is the original author fine with us reusing their code, or do we only reuse the plan and docs? Check before anything goes public.

## 2. Smooth scrolling (learning from David Whyte Experience, 2026-12-18)
- The owner likes the scroll feel of the David Whyte Experience (Immersive Garden / Mooders; Awwwards Site of the Month).
- **Verified:** davidwhyte.com sets the `lenis` class on `<html>`, so it uses **Lenis**. We already use Lenis (see `eng-00-contract.md`, `eng-E1-architecture.md`). No new tool needed.
- **Not verified:** the live experience itself (the page I opened was a subscription page), so its exact duration, easing and phone behaviour are unmeasured. Find it through its [Awwwards entry](https://www.awwwards.com/sites/david-whyte-experience) and measure before copying numbers.
- What to do in our build:
  - Tune by eye for a slow, reverent glide. Current setup is `lerp: .1`. Compare it with `duration` about 1.2 to 1.6 s plus an exponential ease-out, which gives a longer soft landing. Pick one and keep it in one place (`src/core/scroll.ts`).
  - Keep `syncTouch: false`: phones keep native scroll (better feel, cheaper on old Android).
  - Keep Lenis driven by the GSAP ticker and feeding ScrollTrigger and the WebGL canvas, so scroll, type and light move as one.
  - Keep reduced motion on native scroll, no Lenis.
  - The smooth glide supports "scrolling is walking": it gives weight and momentum. Do not overdo it. Stopping at the doors and the Turn should still feel deliberate.
- Test on a real phone and a laptop before calling it done.

## 3. Other style learnings so far
- Nomadic Tribe opens with "Best experienced with sound", like our "Walk in with sound" gate.
- Still to study (nothing opened or measured yet): Mouthful of Dust, The Boat, Igloo, Lusion. See the style hunt notes.

## 3b. Status
- 2026-12-18: `origin` renamed to `upstream`, push disabled (`no_push`). Done.
- New repo under CodeLikeAkin: not created yet (needs the owner's yes).
- 2026-12-18, Stage 4 quick fixes (Sonnet): button safe strips, Heritage sun haze re-tinted, DAD word warm and bigger, Song photo graded warm, phone gutter 20px → 28px.
- 2026-12-18, Stage 4 gold line (Opus): rebuilt to the Pick 3 spec. New `src/gl/trail.ts`: one line in the page itself, in a lane measured from the layout, fading softly around anything in its lane. `goldline.ts` keeps only the unspool and the rewrite strings. QA script `scripts/qa/line-check.js`: 0 touches at 375, 768 and 1440 wide. The line rests in Witnesses (until that rebuild), Song, Turn, Prayer and the desktop Walkway corridor.
- 2026-12-18, Stage 4 Witnesses cards (Opus): rebuilt to the Pick 1 spec. One constant backplate and one shade, one witness per screen, cards fade in and out through the shade with no edges, photo half and words half, alternating sides on desktop, phone photo on top. Opacity and transform only (a soft name blur on desktop with a mouse). Reduced motion: plain fades. New optional `quote` per witness in `story.ts`. The line now walks through Witnesses; it rests in Film until the Doors rebuild (Film's screen scales, so its lane was unreliable at 768). Line check 0 touches at 375, 768, 1440. Screens in `docs/build/`. Not committed.
- 2026-12-18, Stage 4 Walkway on phone (Opus): rebuilt to the Pick 2 spec. Phone and tablet get one sticky depth stage: one photo at a time rises from the depth, holds lit with its words, grows toward you and leaves to its side; the light behind moves on the clock (ink, HOF Blue, dusk, Lamp Gold). Opacity and transform only, pre-painted light layers. Reduced motion: a plain list. Faces centred from each photo's focal point. The gold line fades out over the stage and returns after. Line check 0 touches at 375, 768, 1440. Desktop corridor unchanged. Screens in `docs/build/walkway-*.jpg`. Not committed.

## 3c. The element upgrade loop (owner's rule, 2026-12-18)
If an element in the current build is not good, we do not patch it. We find a better one online, tear it down, understand it, and build our own version.
Per element:
1. **Audit.** Score the current element (phone first, then desktop) against the QA list in `05-qa-round1.md` and the Review 2026-12-18 screenshots. Mark keep / fix / replace.
2. **Hunt.** For each "replace", find 2 to 3 global examples of the best version of that element (Awwwards, FWA, Codrops, Igloo, Lusion, Mouthful of Dust, The Boat, Whyte).
3. **Teardown.** Fill `C:\Users\Public\VantageStudio\templates\reference-read.md` per pick: what moves, trigger, feel, the real technique, cost on a cheap Android, reduced-motion behaviour, and a "could not capture" box.
4. **Build our own.** Our palette, type, copy and brand. Never copy another site's assets or code.
5. **Check.** Phone 390px and tablet 768px screenshots, looked at one by one, before it is called done.

Known weak elements to audit first (from QA round 1 and the overlap screenshots): Skip / Chapters buttons overlapping text on phone and tablet; the gold floor line crossing text and faces; This Way unspool; Walkway photo focal points; Witnesses cards; The Turn (doors, crowd reveal); Heritage sun; FATHER scene empty states; Song layout.

## 3d. Which model for which stage
Switch model per chat or stage. Costs differ a lot, so use the cheapest one that does the job well.
| Stage | Work | Model |
|---|---|---|
| 1 Audit | Run site, look at screenshots, score, write report | **Sonnet 5.5** |
| 2 Hunt | Browse and search galleries, list candidates | **Sonnet 5.5** (Haiku 5.5 only for pure link-gathering) |
| 3 Teardown | Read how effects really work (shaders, scroll, audio), measure, write the spec | **Opus 5.5** |
| 4 Build, hard parts | The Turn, gold line, sun, WebGL, audio engine, scroll feel | **Opus 5.5** |
| 4 Build, simple parts | Layout fixes, overlaps, spacing, copy swaps | **Sonnet 5.5** |
| 5 Go live | Git, repo, Vercel (asks first at every step) | **Sonnet 5.5** |
Owner's rule (2026-12-18): if Fable 5.2 is not used, use the best Opus (Opus 5.5) for anything hard, and only when the job needs it. Sonnet 5.5 is for the light stages. Fable 5.2 is optional, for a design call Opus gets wrong twice.
Start a fresh chat per stage (see `07-next-chat-prompt.md`) so each one stays cheap.

## 4. Rules that carry over
- No age, no emoji, no admin UI, no dates on content. See `02-creative-plan.md`.
- Every placeholder stays obviously replaceable through the one content file.
- Ask the owner before: pushing, deploying, creating the repo, or changing anything outward-facing.
