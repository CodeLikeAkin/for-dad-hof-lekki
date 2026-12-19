# 09 Hunt (Stage 2), 2026-12-18

Hunt only. Nothing torn down, nothing built, no site files changed. Global sites only. Screenshots and frame strips are in `docs/hunt/`.

## How I looked (and what the limits were)
- Found sites through Awwwards tag lists (storytelling, scrolling, immersive, memorial, doors, thread...) and Codrops tutorials. Web search alone was weak for this.
- Opened them in headless Edge on the real GPU (scroll steps, frame strips) and in the in-app browser. I stepped the scroll in jumps and looked at frames. I did **not** watch continuous motion, hear sound, or test a real phone.
- Frame strips saved: `curve-p-strip.jpg`, `depth-p-strip.jpg`, `fcp2-p-strip.jpg` (FC Porto), `hist-p-strip.jpg`, `whyte-p-strip.jpg`. One Thread was only seen live in the in-app browser (no saved file).
- **Could not see (honest list):** Nomadic Tribe (stuck on its loader, even in the in-app browser), Igloo (only the opening hero), Lusion (loader), Mouthful of Dust (stops at an acknowledgement gate), Getty Persepolis (stuck on a loader at 50%), Obama Oral History (blocked as a bot), Codrops Curve Gallery on desktop (Cloudflare human check, I did not try to bypass it), Through Sliding Doors past its start screen only as a card carousel.
- Phone cost below is my estimate from what the page uses (WebGL or plain CSS/SVG). Nothing was measured on an Android.

## 1. Gold line system
| # | Candidate | What it does | Fits because | Phone cost |
|---|---|---|---|---|
| A | **One Thread** (Yogi Suria, Awwwards Site of the Day, 14 Dec 2026) https://ysuriadesign.co/ | A glowing red thread is the path the camera flies along, in 6 chapters (counter 00/06). All words live in the corners and a small HUD, never on the thread. Seen: entry, first 3 scroll steps (WebGL, motion blur between chapters). | The "line is the way you walk" idea, and text parked away from the line. Wrong look (red sci-fi), right logic. | Heavy. Full WebGL. Tier 3 only. |
| B | **Codrops: curved path animations with GSAP** (17 Dec 2025) https://tympanus.net/codrops/2025/12/17/building-responsive-scroll-triggered-curved-path-animations-with-gsap/ | Tutorial: an SVG curve plus MotionPath, scroll drives progress, curve re-fits on resize. Article only, I did not open a live demo. | Exactly the gold line as a drawn path that stays responsive on phones. | Light. Plain SVG and GSAP, fine on cheap Android. |
| C | **David Whyte Experience** (Awwwards Site of the Month, Dec 2024) https://davidwhyte.com/experience/ | Painted landscape layers slide past. Text fades in and out softly over them as you scroll (seen on phone). A thin white path line is visible in one desktop frame, not confirmed. | The reverent pace and how type dissolves instead of colliding. | Medium to heavy (WebGL, slow 30 s first load). |

**Pick: B as the base, with A's rule.** Draw our own SVG gold line in GSAP. Rule from A: the line has "lanes" and fades or steps aside wherever type or a face sits. Use A for the feel only, not as code.

## 2. The Turn (180 degree turn and crowd landing)
I found **no live site** that does "turn around and see a crowd walking toward you with the sun behind them". This is the weakest hunt. These are the closest pieces:
| # | Candidate | What it does | Fits because | Phone cost |
|---|---|---|---|---|
| A | **FC Porto Memorial** https://memorial.fcporto.pt/ (Awwwards Site of the Day, Apr 2026) | Slow dark cross-fades of real crowd and stadium photos and footage (aerial crowd, a man seen from behind facing the stands) behind one big title. Seen on phone behind its "click to begin" gate. | How to land on a real crowd with warmth, not a collage. | Medium (full-screen video or image fades). |
| B | **One Thread** (above) | Blur-streaked camera swing between chapters, which is the whip-pan feel. | The motion-blur snap between "behind" and "in front". | Heavy if WebGL, but the blur can be faked on a video. |
| C | **Codrops: Blender camera path gallery** (7 Jul 2026) https://tympanus.net/Tutorials/CurveGallery/ | The camera follows a path authored in Blender and driven by scroll. Seen on phone (photos fly along a curve). | A path can end with a 180 degree yaw, so the turn is just the end of the path. | Heavy (Three.js). |

**Pick: build our own, not copy a site.** A scroll-scrubbed filmed shot (members walking toward camera, sun behind) with a short blur whip-pan into it, landing like A (one title, soft dark grade, no tiles). It needs the filmed footage (production ask 1 in the creative plan). Until it arrives, a still of the crowd with sun glow and slow push-in is the stand-in.

## 3. The doors and the light behind them
Also weak. No live site found with doors parting onto a room of light.
| # | Candidate | What it does | Fits because | Phone cost |
|---|---|---|---|---|
| A | **Codrops: layered zoom scroll (Telescope style)** (29 Oct 2025) https://tympanus.net/codrops/2025/10/29/building-a-layered-zoom-scroll-effect-with-gsap-scrollsmoother-and-scrolltrigger/ | Scroll pushes you through stacked layers with a masked image between split text. Article only, not opened live. | The "walk through the doors" push: panels slide apart and you travel into what is behind. | Light to medium (CSS 3D and GSAP). |
| B | **Getty: Persepolis Reimagined** http://www.getty.edu/persepolis (Awwwards Site of the Day) | Grey pre-dawn grade with grain, a gold ornament counter. Stuck at the loader, I only saw the first mood. | Pre-dawn mood and gold on blue-grey, like our start of the walk. | Heavy (WebGL, long load). |
| C | **Through Sliding Doors** (Rosie's Place, Honorable Mention) https://through-sliding-doors.rosiesplace.org.au/ | Illustrated story-card carousel on a night street. Seen. | Not a fit: flat illustration, no light behind a door. Rejected. | Medium. |

**Pick: build our own, helped by A.** Two tall panels that slide apart, with a real light source behind them (a soft bloom plus rays that widen as the gap grows, warm Dawn colour `#F7D9A8`), then a push-through zoom like A. Same design for the Film doors and the Turn. Avoids the "flat cream rectangle" by giving the light depth (rays, haze, a floor glow).

## 4. Walkway on phone
| # | Candidate | What it does | Fits because | Phone cost |
|---|---|---|---|---|
| A | **Codrops Depth Gallery** (Mar 2026) demo https://tympanus.net/Tutorials/DepthGallery/ | Images stack in depth. Scroll moves the camera through them. The background colour tints to each image's palette. Seen on phone: one clean image at a time, tint shifts between photos. In my steps it stalled after the 4th frame, so the later images are not seen. | Faces stay whole and one at a time. The tint maps to our blue-to-gold clock. | Medium (Three.js, small scenes, fine on tier 2). |
| B | **Codrops Curve Gallery** (Jul 2026) https://tympanus.net/Tutorials/CurveGallery/ | Photos fly toward you along a curved path as you scroll, five path choices. Seen on phone. | Feels like walking a route. | Heavy. And on a phone the pile of overlapping blurred photos covers faces. |
| C | **Codrops layered zoom** (above, A in section 3) | Layered z-depth with plain CSS and GSAP. Not seen live. | Cheapest way to a "photo grows toward you and exits" stack. | Light. |

**Pick: A's idea, built on C's cheap method.** Depth stack, one photo at a time, background tint per photo, and each photo grows toward you and exits to its side. Use a CSS 3D fallback on weak phones, Three.js only where the device can take it. Never overlap faces (B shows why).

## 5. Witnesses cards
| # | Candidate | What it does | Fits because | Phone cost |
|---|---|---|---|---|
| A | **FC Porto Memorial** https://memorial.fcporto.pt/ | One large serif name, a small caps role under it, and slow cross-fading real photos and footage behind it. Dark grade, no seams. Seen on phone behind its first screen, not the later pages. | Exactly the "name and role over atmosphere" card, and it is a tribute to a person. Close in type to our Cormorant. | Medium. |
| B | **197 Historias Ilustradas** https://www.197historiasilustradas.com/ (Awwwards Site of the Day) | A wall of small portraits drifting in a loose grid after a quiet one-line opener. Seen on phone. | A different idea: an honour-guard wall of faces. Illustrated and on white, so off our palette, idea only. | Medium. |
| C | **Obama Presidency Oral History** (Columbia, Honorable Mention) https://obamaoralhistory.columbia.edu/ | Testimony site. Blocked my test browser, not seen. | Would be the closest "testimony" format. Unverified. | Unknown. |

**Pick: A.** One witness per screen. Name big, role small, the witness's photo (or later their video) breathing behind it with a slow cross-fade into the next witness. No hard edge between cards: the next one fades in through the same dark.

## Recommended list for the teardown
1. Gold line: Codrops curved-path (B) plus One Thread's lane rule (A).
2. The Turn: FC Porto landing (A) plus One Thread's blur whip (B). Needs filmed footage.
3. Doors and light: our own design helped by Codrops layered zoom (A).
4. Walkway phone: Codrops Depth Gallery (A), cheap CSS fallback.
5. Witnesses: FC Porto Memorial (A).

Teardown order I would use: 5, 4, 1, then 3 and 2 together (they share the doors).
