# planet based ✺ studio site

## ⚡ CURRENT (2026-11-12): the Blocks site is UP at planetbased.io
- Home = the "Blocks" editorial direction (source of truth: protos/editorial-r1/c/index.html, copied to /index.html + img/ fonts/ video/ at ship). Register (protos/editorial-r1/B/) is the local backup, uncommitted.
- Palette: studio green #356B47 (painted-canvas backdrop recolored, img/green-backdrop-4.webp), sea glass #B1D9DC, paper #F1F2E3, ink #0E1112. Type (12-25, Ivy): TWO fonts, Newsreader + Ubuntu Sans Mono for labels. Newsreader is ONE weight everywhere (--wt 380, the logo's); the studio line alone is 550 because it sits on the brightest paint. Three sizes: --title (headline, card titles), --lead (studio paragraph), --text (everything small). Never tune a line on its own; change the variable. The logo word is outlined Newsreader (opsz 72, wght 380) in TWO places: logo/hero-logo-data.js and the loader svg in index.html; change both. Desktop: word, headline and address are 20% smaller since 12-24; the folded logo stays one grid column wide. "gives energy back." and the slider end on the third column's string (--fit in logo/story.css sets the size from the grid, song.js ends the slider there); "Technology that" is the same size, so it ends a little short. A font or weight change there means re-measuring the .13065. The studio line is paper white (--oat-hi) on desktop only, where its corner is bright green; on phones it matches the logo (Ivy). pb monogram = outlined Source Serif.
- Objects: Midjourney cutouts (sun, bees, newt, flowers, cottage, orange tree) in assets/cut, made with tools/lift.swift + tools/decontam.py; zoom-check every cutout on green AND paper.
- The bird-sound wall lives at /living-walls/ (moved from the home page; <base href="/"> keeps its paths).
- 12-23: the hero IS the first project card, seen close. On scroll it tips back like a table, the sun, flowers and bee lift off over their own shadows, and it lands as the card, still playable (logo/hero-dock.js, "laid back + loose", Ivy's pick; phones too since 12-25; 12-26: there the tall first screen lands as a card the SAME SIZE as the others, its foot rising while it is tipped back; where each cutout comes down = at/size in PARTS; phones glide after the scroll on every frame and keep their layers ready from the end of the entrance, because iPhone Safari froze when they changed mid-move: test phone motion in an iPhone SIMULATOR, Chrome never showed it). One transform on #dockRig moves the frame and hero together. #dockCard repeats the song card's labels: change both. On phones every card's strip shows only the date and the status, joined by a line (Ivy, 12-26). Anything that measures the hero in px must go through HeroDock.flat() or divide by HeroDock.k (phones, landed: also .slide for a flower's drag, .text for the slider; inside() is only the picture). The roaming bee lifts off too (12-25): roam() in hero-dock.js moves a wrapper round it (.bee-lift), so its own flight keeps running; near the peony it rides the peony.
- 12-23: the whole instrument follows the colour slider (logo/sound.js mix()): sun side = pops, moon side = the recordings (guitar cleaned and retuned), oatmeal = both. New voices reuse the file names, so bump the ?v= on the .m4a fetch when they change.
- Next: Beekeeper + Living Walls videos, sound (real recordings, not synth), mobile pass.
- Everything below this section is HISTORY from the July coming-soon build; the oatmeal ground and Bricolage wordmark are retired.


The site for Ivy's design studio. Domain: planetbased.io (chosen, not yet purchased -- Porkbun).
This is a STUDIO site, not a portfolio page. First product eventually: Bio Indicators.

## Locked decisions

- **Ground:** darker oatmeal `--oat: #c9beac`, ink `#262019`. Clean, warm, never clinical.
- **Wordmark:** PLANET BASED, Bricolage Grotesque 800, all caps. No italic serifs anywhere.
- **Mono:** Ubuntu Sans Mono for all chrome.
- **Hero wall: wall6.jpg, LOCKED (7-19).** Her call, confirmed: "looks the most real" beats prettier-but-AI -- the unseen-bird mechanic requires believing a bird could be in there. Grade lives in the SHADER now (brightness .955, saturate 1.02; the CSS filter on the img is the no-WebGL fallback). Other walls kept on disk. Upscale verdict (tested both ways): the Pixelmator 2x upscale WON over the raw MJ export for wall6 (raw was blurry) -- judge per-image, no blanket rule. Master is 8832px wide; code resamples to <=3200 before GPU upload (past texture limits otherwise).
- **No enter button, no fake doors.** "Coming soon" is stated in the brand sub-line, nothing pretends to navigate. When the parallax gallery exists, entering gets designed for real.

## The unseen bird -- SHIPPED 7-19 (v1)

- **Cast (5, all Aotearoa NZ, real xeno-canto recordings in `sounds/` + vault):** tūī, korimako/bellbird, pīwakawaka/fantail (Ken George, Whakatāne), riroriro/grey warbler (craig wilson, CC BY 4.0), kōkako (Meena Haribal, Tiritiri Matangi).
- ⚡ **License flag:** riroriro is CC BY (commercial-safe). The other four are CC BY-NC-SA -- fine while the site is a coming-soon page, MUST revisit before the studio takes paid client work (swap recordings or ask recordists).
- **Mechanic:** "✺ TURN THE SOUND ON" arms audio (browser-gesture rule). Hover a zone: the song plays (highpass 80Hz, gain fades in/out), displacement wavefronts ripple outward from the hiding spot driven by the recording's live amplitude history (week-29 Creative Tech technique: animation data the shader reads), and a waveform thread rises from the foliage as the only portrait. Chip = species + recordist + place + xeno-canto link. Footer "sound credits" panel renders the full contract.
- **Zone placer:** open `?place` -- drag rings, `[` `]` resize, `C` copies JSON (also auto-saves to localStorage so her placements override the defaults). Get her JSON and hardcode it into CAST when she's happy.
- **Run it:** `./serve.sh` → localhost:4321. file:// works only as fallback (Chrome blocks WebGL textures + analyser data from file://; audio still plays).
- **Before deploy:** trim/compress sounds (~14MB now), serve WebP+JPEG wall, add favicon, reduced-motion already respected.
- **"The unseen bird" (hero mechanic, NOT built yet):** hover zones = real xeno-canto bird recordings (credits required) + audio-amplitude foliage tremble + live waveform thread as the only "portrait." NO depicted birds, ever -- her call: AI birds would misrepresent real species next to their real songs, and in real life you hear birds you never see.
- **Enter button** → future full-page Parallax Infinity Scroll gallery (4 cols x 3 rows, per-column height loop + speed, staggered starts; spec in memory `project_planetbased_studio_site.md`). Until then: coming-soon behavior.
- About + Contact stay tucked (footer links), never a nav bar.

## Next

1. Zone-placer dev mode: click the wall to drop sound zones, assign birds, save coords.
2. Pull real recordings for her cast (bioacoustics skill; Tūī included).
3. Tremble shader + waveform thread + species/recordist chip.
4. Image optimization at deploy time (masters are ~15MB; serve WebP + JPEG + blur placeholder).
5. git init + GitHub Pages + planetbased.io DNS at Porkbun (same flow as ivygrzy.com).

## Rules carried from the global CLAUDE.md

Ornamental symbols not emojis (✺ ❀ ✷ ❋ ❁ ✿ ❖ ◆), no em dashes in copy, no banned public-copy phrases, radius via `--radius`, cache-bust `?v=N` once deployed.
