# Publisher video timing measurements

Measured on 2026-10-27 from the twelve MP4 URLs exposed by the official CAMP skill selectors. These are historical publisher recordings, **not** measurements of the downloaded APK. The recording build is unknown; compatibility with global APK 12.1.1.6 is unverified. No live game input log or native execution was used.

The [machine-readable ledger](native-video-measurements.json) contains all twelve source URLs, SHA-256 hashes, verified byte counts, ffprobe metadata, and nine skill records. Every event records its adjacent encoded frame indices and actual PTS, plus retained frame paths. Source bytes and selected images remain outside the repository at `/Users/teodev/Developer/hok-reference/hero-videos/`. All twelve hashes match `/Users/teodev/Developer/hok-reference/official-hero-videos.json`.

## Measurement method and limits

Frame indices are zero-based. Each transition lies between the last absent frame and first present frame, written `(a,b]`; disappearance uses last present and first absent. Videos are nominally 30 fps. Single transition uncertainty is one frame; the difference between two transitions is bounded by approximately ±33.4 ms around the difference of their first-present PTS. These bounds describe sampling only: HUD animations, damage text delay, effect trails, recording edits and encoding can separate visible events from logical engine events. Arthur skill 1 has slightly nonuniform PTS, so the ledger uses ffprobe timestamps rather than assuming `index / 30`.

A cooldown mask or MP decrement is a **cast proxy**, not proof of the input timestamp. Integer cooldown labels are transcribed as displayed, with skill rank, equipment and cooldown reduction unknown. They must not become base cooldown tables. Missing cooldown labels in the Angela training clips do not mean zero cooldown. No scene cut is apparent inside the short measured event windows, but playback speed and editorial processing cannot be independently verified.

## Observations

| Skill | Level / first displayed cooldown | Adjacent frame boundaries | Supported timing and state |
| --- | --- | --- | --- |
| Arthur 1 | 15 / 5 | Cast mask `(30,31]`; enhanced hit and silence marker `(75,76]`; marker ends `(109,110]` | Hit occurs about 1.50 s after the cast proxy in this recording, dependent on when the basic attack is requested. Silence marker is visible about 1.13 s; this does not establish logical silence duration. No MP bar. |
| Arthur 2 | 15 / 8 | Cast mask `(13,14]`; first orbit `(20,21]`; orbit ends `(166,167]` | First orbit appears about 0.23 s after the cast proxy. VFX persists about 4.87 s from first appearance to disappearance, about 5.10 s after the cast proxy. Objects follow the caster. Basic attacks and enemy Arthur healing confound isolated damage ticks and first skill damage. |
| Arthur 3 | 4 / 26 | Cast mask `(20,21]`; Launched marker `(32,33]`; damage flash `(35,36]`; marker ends `(50,51]` | First damage flash is about 0.50 s after the cast proxy. Launched marker persists about 0.60 s. Target is level 1. Cooldown changes to 25 at frame 26; the first label is 26. Golden ground VFX persists after the initial hit, without proving additional damage. |
| Angela 1 | 15 / 4 | Cast mask + MP decrement `(42,43]`; first orb `(44,45]`; flame trails `(50,51]`; target impact `(63,64]` | Five distinct orbs form together behind the caster and swing toward a common target point. All five trails begin together, about 0.267 s after the cast proxy (sampling bounds 0.233–0.300 s). First impact is about 0.700 s after it (0.667–0.733 s). No evidence for staggered emission. |
| Angela 2 | 15 / unavailable | Green aim disappears `(74,75]`; first orb `(78,79]`; impact + stun spiral `(88,89]`; damage number `(89,90]` | One traveling projectile strikes the target. Aim disappearance is only a release proxy. First impact follows it by about 0.467 s at this distance. Lingering fire/marker VFX does not identify exact pool, slow or stun duration. |
| Angela 3 | 15 / unavailable | MP decrement + immunity marker `(56,57]`; shield `(59,60]`; beam `(63,64]`; beam/shield end `(155,156]` | Beam begins about 0.233 s after the cast proxy and remains visible about 3.067 s (3.033–3.100 s sampling bounds). Caster does not translate during the recorded beam; input is unavailable, so movement locking and rotation speed remain unmeasured. |
| Hou Yi 1 | 15 / already 8 at frame 0 | Activation before clip start | Left-censored. Enhanced/glowing attacks and extra target lines are visible. Total buff duration, initial cooldown and precise arrow count cannot be recovered reliably from this clip alone. |
| Hou Yi 2 | 15 / 4 | Cast mask `(14,15]`; first impact and damage number `(37,38]` | First impact occurs about 0.767 s after the cast proxy (0.733–0.800 s). Upward arrow precedes the target marker. Target is level 15. Slow duration cannot be measured without known target movement input. |
| Hou Yi 3 | 15 / 28 | Cast mask `(3,4]`; first projectile glow `(12,13]`; target stun spiral `(21,22]`; impact flash/number `(23,24]`; spiral ends `(50,51]` | Visible startup is about 0.300 s before projectile glow. Target stun starts about 0.600 s after the cast proxy. Spiral remains about 0.967 s at this one distance; no world speed or distance-to-stun formula follows from this observation. |

Angela beam target HP was manually checked at selected frames, including 7836 at frame 64, 7625 at 72, **7815 at 75**, and 4884 at 148 and 156 (maximum 8032). The upward step demonstrates target healing during the channel. Consecutive changes occur roughly every 6–8 encoded frames, consistent with repeated damage, but these samples do not establish a precise damage formula, native logical tick interval or post-channel burn. Exploratory OCR is retained outside the repo and is not authoritative; the ledger includes only the manually checked values.

## Changes the evidence can support

The immediate divergent Angela fireball fan should become a short formation/windup followed by converging projectiles. This clip supports simultaneous release of five trails, not staggered launch. Its impact time includes flight distance and must not become a universal fixed delay.

Arthur's earlier 4 s orbit and 0.7 s tick simulator choices disagree with the visible near-5 s orbit and the publisher's separately documented once-per-second description. A roughly 5 s effect is a reasonable provisional calibration. Exact first damage offset and tick phase remain unresolved: this clip mixes basic attacks, skill effects and passive healing. It is not valid to derive isolated tick damage from every floating number.

Angela's roughly 3 s beam needs a brief visible startup and shield, while retaining uncertainty about movement controls. Hou Yi skill 2 needs a later impact than the earlier 0.5 s cast-to-damage choice, and skill 3 needs a visible startup before projectile travel. These are provisional historical-video calibrations, not build-specific native constants. Arthur ultimate should visually leap before its impact; the recorded offset is approximately 0.5 s.

## Reproduction

The extractor validates the source hash before decoding exact frames, normalizes to 1280×720, optionally crops, and saves individual PNGs, an annotated contact sheet and a `frames.json` with actual PTS. It requires already-installed ffmpeg/ffprobe and a Python environment with Pillow. It does not launch a game or alter the source videos.

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/reference/inspect_skill_videos.py --video angela-1 --frames 42:51:1,63:64:1
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/reference/inspect_skill_videos.py --video arthur-2 --frames 13:24:1,165:168:1 --crop 500,150,350,350
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/reference/inspect_skill_videos.py --video hou-yi-3 --frames 3:4:1,12:13:1,21:24:1,50:51:1
```

Extraction verification and hash checking establish reproducibility of these images. They are not parity tests against native gameplay.
