# blxl showcase site specification

Status: normative implementation spec for the blxl showcase site in `/home/kyza/Projects/blxl`.
Target: Blood 0.0.24 generator + plain HTML/CSS/JS with vendored **VanJS 1.5.2**.

## 0. Sources and provenance

Read for this spec:

- `README.md`, `AGENTS.md`, `docs/CHECKLIST.md`, `docs/BENCH.md`, `docs/PORT_MAP.md`, `docs/DEPLOY.md`
- `docs/reference/cjxl-help.txt` (libjxl v0.13.0 `cjxl` help capture, 19,701 B),
  `docs/reference/djxl-help.txt` (libjxl v0.13.0 `djxl` help capture, 7,057 B),
  `docs/reference/cjxl_tiny-help.txt`, and `blxl/cjxl_help.blood` (`CJXL_HELP_4` for the
  `-v -v -v -v` modular group)
- `site/main.blood`, `site/package.blood`, `site/index.html`, `site/style.css`, `site/site.js`,
  `site/codec-worker.js`, `site/serve.blood`, `site/serve_impl.blood`,
  `site/site_tests.blood`, `site/site_crip_tests.blood`
- `jxl_wasm/main.blood` (the wasm ABI), `jxl/api/decoder.blood`, `jxl/encode/modular.blood`,
  `blxl/output.blood`, `blxl/cjxl.blood`, `blxl/djxl.blood`
- `testdata/` (bundled samples)
- Blood's official site source at `/home/kyza/Projects/blood/site` was studied for visual
  language and motion ideas only (dark ink-black ground, one crimson accent, animated hero
  field, scroll reveals, interactive stage). No code, brand text, font files, images or CSS
  were copied. Everything on this site is local static HTML/CSS/JS with inline SVG and one
  canvas 2D hero animation; no CDN or network asset is requested.

**Provenance wording (normative).** blxl is a Blood implementation of JPEG XL
(ISO/IEC 18181) that draws on jxl-rs, libjxl, libjxl-tiny and jxltran. The site states
exactly that; libjxl v0.13.0 djxl is the output reference for conformance comparisons. The
statement lives in the closed `#provenance-reference` details inside `<section id="reference">`.

**Implementation rule.** The showcase UI is plain HTML/DOM built by **VanJS 1.5.2**
(`site/vendor/van-1.5.2.js`, single ES module, no dependencies, no transpiler, no npm
install), with native canvas 2D and inline SVG for visuals. There is no UI wasm. `codec.wasm`
runs only inside the codec Web Worker.

## 1. Purpose and positioning

Explain and demonstrate blxl by letting a visitor decode and encode a real file in the
browser with the actual Blood codec. The showcase is a working proof: bring a `.jxl` and get
a PNG preview/download, or bring a PNG/JPEG/WebP and get a `.jxl` (the showcase converter's
default encode command is `./cjxl photo.png photo.jxl -d 0`, so uploads encode lossless
modular; the converter flag selectors can choose lossy `-d`/`-q`, `--effort`, `--modular`,
`--container` and `--num_threads`. Empty wasm args still follow cjxl's default distance 1.0
VarDCT; RGBA with VarDCT writes alpha as a modular extra channel). Nothing is uploaded.

- **Status:** pre-alpha. Decoder covers the JPEG XL feature set tracked in
  `docs/CHECKLIST.md`; encoder covers modular (lossless at `-d 0`, XYB lossy at `--modular=1
  -d > 0`), VarDCT lossy (`cjxl -d > 0`, libjxl-tiny-derived; the wasm showcase converter
  follows the same rule) and lossless JPEG transcode with `jbrd` generation (B1; baseline and
  progressive 8-bit 1/3-component JPEG, with pixel fallback for unsupported classes). Inputs:
  PNG/PNM/PAM/PFM/PGX/JPEG/GIF/APNG/WebP/JXL; WebP is
  decoded through Blood `pkg/image` (`blxl/input.blood` `is_webp`/`read_webp`), and JPEG uses
  Blood `pkg/image` with the native libjpeg fallback (`blxl/native/jpeg_decode.c`,
  `blxl/jpeg_native.blood`) for streams it rejects, with metadata resync for a missing-0xFF
  APP1 marker.
- **Tone:** terse fragments, labels, tables, charts, code panels and interactive controls.
  No marketing adjectives, no exclamation marks, no emoji.

## 2. Word budget and visual principles

The page is a visual presentation, not a documentation book. Measured in headless Chromium
over CDP on the final build at 1280×900: **1124 total visible words**
(`document.body.innerText`) and **620 visible prose words** (excluding `<pre>`, `<code>`,
`<svg>`, `<script>`, `<style>` and closed `<details>`). The target is ≤ 1,500 total visible
words; the pre-polish baseline was 1,149 total / 384 prose. Per band: hero 144, blocked 20,
parity 123, converter 230, results 37, benchmarks 473, codec 53, reference 24, footer 20.
Only benchmarks exceeds 250 visible words because the speed cockpit renders all 10 featured
images × 3 decoders at once plus the three-language corpus totals strip; the raw bench
commands, modes and binary sizes stay folded into one closed `<details id="bench-raw">`. At
390×844 the same 1124 total visible words are measured with no horizontal overflow.

How the budget is kept: all reference tables, option suites, commands, ABI code, worker
boundary, gates and limits live in closed `<details>`; the visible page is visual-first:
an animated hero codec canvas, radial parity gauges, big result score rings, an interactive
benchmark cockpit (Speed / Memory / Encode Size / Binary Size tabs, threads 1/max toggle),
a per-language corpus totals strip, a 184-cell corpus winner heatmap / lossless PNG
compression-size comparison with Speed / Memory / Compression Size metrics, and an
interactive codec map. Every chart renders from `site/bench.json` at runtime (no hardcoded
benchmark numbers) and keeps loading/`benchmark data unavailable` states.

## 3. Visual system
## 3. Visual system

### 3.1 Palette

Warm ink-black ground, one printed crimson accent, white type (Blood-style):

| Token | Value | Use |
|---|---|---|
| `--bg` | `#0a0a0a` | page ground, code insets |
| `--surface` | `#111111` | cards, panels, drop zone, option suite |
| `--border` | `#252525` | 1 px borders and rules |
| `--text` | `#f5f2ec` | headings, primary values |
| `--muted` | `#a8a39b` | secondary labels |
| `--subtle` | `#8a857d` | captions, metadata |
| `--accent` | `#dc1f3a` | primary action, active tab, blxl series, section labels |
| `--accent-ink` | `#ff7a85` | errors, partial/unsupported warnings, inline links (hover `--white` + underline) |
| `--good` | `#3fb950` | pass / ok markers and bars (borders, bars) |
| `--good-ink` | `#7ee787` | pass / ok / within-limit text |
| `--warn` | `#d29922` | skipped / warn markers (borders, bars) |
| `--warn-ink` | `#e3b341` | skipped / warn / size-ratio warning text |
| `--bad` | `#f85149` | fail / over-limit markers (borders, bars) |
| `--bad-ink` | `#ff7b72` | fail / over-limit text |
| `--good-bg` / `--warn-bg` / `--bad-bg` | `rgba(63,185,80,.12)` / `rgba(210,153,34,.12)` / `rgba(248,81,73,.12)` | soft translucent status tints |
| `--lang-blood` | `#dc1f3a` | Blood brand crimson (no GitHub Linguist entry for Blood) |
| `--lang-cpp` | `#f34b7d` | GitHub Linguist C++ pink (libjxl, libjxl-tiny) |
| `--lang-rust` | `#dea584` | GitHub Linguist Rust orange (jxl-rs) |
| `--tool-blxl` | `#dc1f3a` | blxl / Blood series (crimson) |
| `--tool-djxl` | `#f34b7d` | C++ · libjxl djxl series (Linguist C++ pink) |
| `--tool-jxlrs` | `#dea584` | Rust · jxl-rs jxl_cli series (Linguist Rust orange) |
| `--tool-cjxl` | `#f34b7d` | C++ · libjxl cjxl series (Linguist C++ pink, encode) |
| `--tool-jxltran` | `#f34b7d` | C++ · libjxl jxltran (Linguist C++ pink) |
| `--tool-tiny` | `#f34b7d` | C++ · libjxl-tiny cjxl_tiny (Linguist C++ pink) |
| `--tool-lib` | `#f34b7d` | Blood `jxl` library chip (hero override keeps Blood crimson) |
| `--tool-wasm` | `#dc1f3a` | Blood `jxl_wasm` chip (crimson) |
| `--tool-ref` | `#f34b7d` | reference series / reference binaries (C++ pink) |
| `--blood-djxl` | `#dc1f3a` | Blood CLI parity djxl (crimson) |
| `--blood-cjxl` | `#ff5c72` | Blood CLI parity cjxl (plasma) |
| `--blood-jxltran` | `#fab387` | Blood CLI parity jxltran (peach) |
| `--blood-cjxl_tiny` | `#f5d9c4` | Blood CLI parity cjxl_tiny (cream) |
| `--white` | `#ffffff` | text on accent |

`color-scheme: dark` is set on `:root`. A fixed, pointer-transparent SVG noise overlay adds
grain at 4% opacity; it causes no layout and no DOM mutations.

- Semantic status tokens are always paired with words (PASS/FAIL/SKIP, ok/fail/skipped,
  `▲` fastest, `▼` lowest RSS); colour is never the only signal. Gates/outcomes: ok/passed
  green, fail red, skipped/warn amber. Conformance: PASS green, FAIL red, SKIP amber pills +
  row tints; over-limit peak error / rmse red, within-limit green.
- Language colours follow **GitHub Linguist**: C++ `#f34b7d` (pink), Rust `#dea584`
  (orange). Blood has no Linguist language
  entry, so Blood keeps its brand crimson `#dc1f3a`. These are defined as `--lang-blood`,
  `--lang-cpp`, `--lang-rust` (classes `.lang-blood`,
  `.lang-cpp`, `.lang-rust`) and mapped onto `--tool-*`:
  - Blood crimson `#dc1f3a`: `Blood · blxl`, `Blood · djxl`, `Blood · cjxl`,
    `Blood · jxltran`, `Blood · cjxl_tiny` (`.tool-blxl`).
  - C++ pink `#f34b7d`: `C++ · libjxl djxl`, `C++ · libjxl cjxl`,
    `C++ · libjxl jxltran`, `C++ · libjxl-tiny cjxl_tiny`
    (`.tool-djxl`, `.tool-cjxl`, `.tool-tiny`).
  - Rust orange `#dea584`: `Rust · jxl-rs jxl_cli`
    (`.tool-jxlrs`).
  Every language above is represented on the page.
- CLI parity gauges are **Blood's own CLI implementations**, not the C++ reference: the
  four parity cards use `.parity-djxl`, `.parity-cjxl`, `.parity-jxltran`,
  `.parity-cjxl_tiny` with `--blood-djxl` `#dc1f3a`, `--blood-cjxl` `#ff5c72`,
  `--blood-jxltran` `#fab387`, `--blood-cjxl_tiny` `#f5d9c4` for rings/tool names, plus
  cream/peach notes (`#f4b6bb`, `#ffc1b0`, `#ffd6b4`, `#ffe8da`). They do not paint
  themselves with the C++ Linguist pink `#f34b7d` (`rgb(243, 75, 125)`).
- Language colours are applied consistently to the implementation legend
  (`.impl-legend-item.lang-* .impl-name`), chart legend swatches (`.bar-*`), chart bars and
  chart labels (`.bench-line .name.tool-*`), table column headers
  (`.data-table th.tool-*`, `.sizes-table th.tool-*`) and the binary-size matrix producer
  headers and value columns. The hero no longer has tool chips; hero codec panels use the
  same crimson active accent. Table body cells
  are not coloured by tool; no `.rss-blxl` / `.rss-djxl` / `.rss-jxlrs` / `.rss-cjxl` /
  `.rss-ref` rules exist.
- Winner highlight is ONE uniform Blood red style on every benchmark table
  (`.data-table td.win`, `.data-table td.rss-win`): `rgba(220, 31, 58, .16)` background,
  `inset 2px 0 0 var(--accent)` bar, bold, with `▲` (speed) or `▼` (lowest RSS). Only the
  winning cell per row is highlighted. There are no `.win-blxl`, `.win-djxl`, `.win-jxlrs`,
  `.win-cjxl` or `.win-ref` classes and no per-tool RSS cell colours.
- Binary-size cells use their producer's language colour via `.size-cell.tool-*` on the
  `<td>` (`--tool-color`); ratios are shown only where a counterpart exists
  (`.size-ratio-bad` warning amber above 1, `.size-ratio-good` green below 1).

- Catppuccin colours (`#1e1e2e`, `#181825`, `#f38ba8`, …) are forbidden.
- Radii: 4 / 6 / 9 / 14 px; content max 1120 px; rail 220 px at ≥1000 px; gap 32 px.
- Type: system sans for prose; `ui-monospace` for labels, stats, code, option syntax.
  Wordmark 72 px (52 px ≤760, 42 px ≤520).
- Focus ring: `:focus-visible { outline: 2px solid var(--text); outline-offset: 2px; }`.
- Links: global `a { color: var(--accent-ink); text-decoration: none; }`, `a:hover { color: var(--white); text-decoration: underline; text-underline-offset: 3px; }`. `.btn` links keep their button colour (`--text`, `--white` for `.btn.primary`) and no underline on hover; `.corpus-link` stays `--accent-ink` with `--text` hover.
- Painted-red stamp highlight (Blood's `BloodStamp`): `.stamp` is black `#0a0a0a` bold uppercase type (`padding: 0 0.15ch 0 0.5ch`, `letter-spacing: .04em`, `white-space: nowrap`, `isolation: isolate`) over `.stamp::before` (`position: absolute; z-index: -1; inset: -1px 0; border-radius: 2px; background: var(--accent); filter: var(--stamp-ink); transition: background-color .15s ease; pointer-events: none;`). Four SVG wear cuts (`--stamp-ink: url(#blxl-stamp-ink)`, with `-2`/`-3`/`-4` via `.stamp:nth-of-type(4n + 2/3/4)`), defined by the hidden `.stamp-defs` SVG in `index.html` (never `display: none`; `.stamp-defs { position: absolute; width: 0; height: 0; overflow: hidden; pointer-events: none; }`).

### 3.2 Layout

Page order: hero → blocked → parity → converter → results → benchmarks → codec → reference
→ footer.

- Desktop (≥1000 px): hero is a single ~980 px column with the codec canvas above the fold;
  bands use the 220 px sticky rail + body grid; parity and result rings are 4-column;
  heatmap is a 20-column grid (184 cells, 20 per row; `.heatmap` uses the real corpus rows);
  the corpus totals strip is a 3-column grid directly above the heatmap; the Limits &
  Roadmap section is a single-column `.limits-grid` (interfaces keep `.feature-grid`).
- 760–999 px: single column, rail stacked above body; parity/result/chip grids 2 columns,
  heatmap 16 columns, corpus totals 1 column.
- ≤760 px: 16 px gutters, 32 px band padding, benchmark value under bar; touch-friendly
  controls (`.btn.sm`, `.codec-stage`, `.bench-tab`, `.mode-btn`, `.heat-filter`,
  `.heat-metric`, `.parity-gauge`, `.sample-btn`) have `min-height: 38px`; Limits & Roadmap
  stays one roomy column.
- ≤520 px: wordmark 42 px, parity/result/chip grids 1 column, hero canvas 220 px tall,
  heatmap 10 columns, buttons full width except chips/tabs, tables become stacked blocks,
  option rows wrap.
- Hero canvas 330 px tall at 1280×900 (top 303 px, above the fold) and 220 px at 390×844.
- No horizontal overflow at 1280×900 or 390×844 (`documentElement.scrollWidth <= innerWidth`).

## 4. Page sections

## 4. Page sections

### 4.1 Hero

- Eyebrow `ISO/IEC 18181 · JPEG XL` with accent dot; wordmark `blxl`; pitch
  `a JPEG XL codec written in Blood.` with `JPEG XL` and `Blood` wrapped in
  `<span class="stamp">` (the DOM text remains exactly `a JPEG XL codec written in Blood.`).
- Badges: `pre-alpha`, `decoder: modular + VarDCT`, `encoder: modular + VarDCT`,
  `Blood 0.0.24`.
- Hero codec showcase (`heroCodec()`, `#hero-codec.hero-codec`):
  - `.codec-head`: `JPEG XL codec pipeline` and `#codec-label` (`aria-live="polite"`) showing
    the active stage's one-line note.
  - `.codec-frame` containing `canvas#codec-canvas.codec-canvas` (`role="img"`,
    `aria-label="animated JPEG XL codec pipeline: source pixels to transform blocks to entropy bitstream to rendered pixels"`).
  - `.codec-stages` tablist with four buttons (`.codec-stage`, `data-stage`):
    `source` → `Source Pixels` (`source pixels · RGBA input, decoded locally`),
    `blocks` → `Transform Blocks` (`transform blocks · VarDCT DCT 2–256 · modular MA tree`),
    `bitstream` → `Entropy Bitstream` (`entropy bitstream · hybrid uint · ANS · Huffman`),
    `pixels` → `Rendered Pixels` (`rendered pixels · XYB → RGB · CMS · Rec.2408`).
    Active state is `.active` plus `aria-selected`.
  - `.codec-buttons`: `#codec-toggle` (`Pause`/`Play`), `#codec-step`, `#codec-reset`.
  - Canvas 2D drawing (native browser APIs, no external library): four viscous Blood
    panels SRC / DCT / ANS / RGB (layered deep-maroon → crimson → plasma gradients,
    congealing blobs, wet gloss highlights, stippled backdrop, uneven serum droplets that
    swell and travel between panels). The animation phase is continuous and monotonic:
    `codecPhase()` returns `codecView.frame / 60`; `canvas.dataset.phase` records it, and
    stage dwell is tracked separately by `codecView.stageFrame` (advance when
    `stageFrame >= 90`). A `requestAnimationFrame` loop increments
    `canvas.dataset.frame`; the canvas records `data-playing`, `data-stage`,
    `data-reduced`, `data-activation`, `data-scanner-pos`, `data-scanner-velocity` and
    `data-scanner-direction`. Phase never resets at 90/180/360 frames or when cycling
    Rendered Pixels → Source Pixels.
  - **ANS steadiness (normative):** the bitstream gel grid is seeded per cell
    (`bloodHash(i * 17 + j * 31 + 5)`), occupancy is stable (`base > 0.34`), and only a
    slow continuous swell (`0.5 + 0.5 * Math.sin(i * 0.42 + j * 0.31 + phase * 0.55)`)
    modulates brightness/height. No per-frame random boolean bit flipping.
  - **Directional scanner trail (normative):** `scannerState(phase, speed, offset)` returns
    a smooth `pos = 0.5 + 0.5 * Math.sin(u)` and signed velocity
    `vel = 0.5 * Math.cos(u) * speed`. `drawScanTrail(ctx, px, py, pw, ph, pos, vel)`
    paints a fading gradient behind the scanner (opposite to the motion direction): when
    `vel >= 0` the gradient extends to the left (`x - len → x`), when `vel < 0` it flips to
    the right (`x + len → x`). It is applied to both the ANS bitstream scanner and the
    rendered-pixels scanner, and handles the wrap by a triangle fold (no reverse sweep).
  - **Active panel easing (normative):** `codecView.weights` (initially
    `[1, 0, 0, 0]`) eases toward the selected stage every frame (`updateCodecWeights`,
    exponential smoothing `k = 1 - Math.exp(-dt / 45)`), interpolating each panel's
    border/background/glow via `mixRgba()`. When paused, `settleCodecVisual()` keeps
    running until settled. `canvas.dataset.activation` exposes the four weights and the
    stage buttons stay synced with the selected stage.
  - Clicking a stage selects it, updates the label and redraws at the current phase; it
    resets only the stage dwell timer so the next advance is not immediate and does not
    jump the canvas. Pause stops the rAF loop and freezes the frame; Step pauses and
    advances one stage; Reset returns to stage 0 / frame 0 / dwell 0.
  - `prefers-reduced-motion: reduce`: the loop does not auto-start, `data-reduced="true"`,
    `data-playing="false"`, toggle reads `Play`, and a meaningful static frame (phase 0.35)
    is drawn. Pressing Play is explicit opt-in.
- Hero results at a glance (`heroStats()` / `#hero-stats`): four compact cells `Decoded
  120/120`, `Within 6.1e-5 120/120`, `Conformance Decoded 38/38`, `Conformance Match
  38/38`, all derived from `bench.json` at runtime.
- Hero wins strip (`heroWins()` / `#hero-wins`): `Speed Wins` (`Blood 93 / Rust 91 / C++
  0`), `Memory Wins` (`Blood 48 / Rust 136 / C++ 0`), `Binary Size` (`8.48×` plus
  `{ours B} vs {ref B} = {ours_count} vs {ref_count} binaries / {jxl_cli B} Rust jxl_cli`),
  and `Tests` (`852/852`, `all suites · 0 failed` from `VERIFIED_TEST_COUNT`). The hero runs
  the Blood `hero-stats` / `hero-wins` grid; cell sizes and spacing were increased for
  legibility.
- Hero local-corpus benchmark strip (`heroLocalBench()` / `#hero-local`, rendered right
  after `heroWins()` and above `heroCodec()`): driven only by `ui.benchData.val.local_corpus`
  (schema `blxl-local-corpus-v1`, written by `bench --local-summary` from
  `bench/local_summary.blood`). It shows the aggregate corpus header
  (`{images} images · {GB} · {phone_images} phone images · {immich_images} Immich images`),
  an `aggregate only · no private images, names, paths or per-file rows` line, four cards
  and a reliability footer. Every ratio, percentage, MB value and count is derived from the
  `local_corpus` fields in `site.js` (`localSizeNote`, `localTimeNote`, `localMb`,
  `localWinsText`); no benchmark value is hardcoded. Cards: `Lossless Encode` (`-d 0`:
  `blxl_over_ref_bytes`, `ref_over_blxl_time`, faster/smaller counts), `Lossless Pixels`
  (`-d 0 -j 0`), `Lossy Encode` (`-d 1 -j 0`), and `Decode` (`decode.lossy_blxl`:
  `blxl_over_djxl_time`, `blxl_over_jxl_cli_time`, median RSS for blxl/djxl/jxl_cli,
  fastest counts, plus `decode.lossless_blxl` ratios/fastest). Losing ratios are shown
  plainly (`BlXL … larger` / `BlXL … slower`). Reliability footer: `decode_ok / decode_ops`
  decode ops, `decode_fail`, `shape_mismatches_between_decoders`, lossless/lossy encode ok
  counts, libjxl ok counts, and the failure-cause counts (`unique_images_any_encode_failure`,
  `blxl_jpeg_fails`, `libjxl_jpeg_lossless_fails`, `libjxl_png_fails_sbit` /
  `libjxl_png_fails`, `webp_*`, `unreadable_*`). Loading and unavailable states:
  `loading local corpus benchmark…` before `benchData` arrives,
  `local corpus benchmark unavailable` on `benchError` or a missing/unknown-schema
  `local_corpus`. Styling: `.hero-local`, `.hero-local-head`, `.hero-local-grid`,
  `.local-card`, `.local-big`, `.local-note`, `.local-wins`, `.local-lossless`,
  `.hero-local-reliability`, `.local-rel-row`, `.local-rel-causes`,
  `.hero-local-unavailable`; grid is 4 columns desktop, 2 at `<=999px`, 1 at `<=520px`.
- Build commands live in `<details class="hero-build" open>` (`Build And Run`, 6 commands,
  Copy Commands button, GitHub + Specification links), styled as a Blood console panel
  (layered radial/linear gradients, inset highlight, accent top rule, `▾` summary marker,
  mono command lines with `$` prompts, highlighted `blood`/`node` binary tokens).
- The old hero tool-chip wall, hero parity strip and pipeline card were removed; the
  corresponding facts live in the parity band, results band, benchmarks band and codec map.
  The hero stats and wins strips were restored in the converter/hero polish and are shown
  above the codec showcase.

### 4.2 Blocked on Blood + CLI parity

- `blockedBand()` (`#blocked`): rail `BLOCKED ON BLOOD`, explanation `Blood 0.0.24 gaps.`.
  The visible strip is a title `Blocked On Blood` and one clickable chip
  (`data-blocked` = `target-arch`). Clicking a chip opens
  `#blocked-details` and marks the matching `.blocked-item` active. The closed details holds
  the full one-item explanation (the target_arch text and Blood issue
  links), starting with `target-arch` active.
- `parityBand()` (`#parity`): four compact radial gauges in `#parity-gauges` (`.parity-card`
  `.parity-gauge` buttons, `data-tool`, `data-parity`, `data-fully-supported`,
  `data-parity-pct`). Each has an inline `<svg class="gauge-ring">` with `.gauge-ring-bg`
  and `.gauge-ring-fg` (dash array from the live percentage), `.gauge-pct`, `.gauge-tool`,
  `.gauge-count`, and a one-line `.gauge-note`. Clicking sets `ui.parityActive` and updates
  `#parity-live`, which is visually hidden (`.parity-live.sr-only`, 1×1 px clipped) with
  `aria-live="polite"` and the exact text
  `${e.key}: ${e.supported}/${e.total} supported · ${e.note}` (no duplicated counts).
  - `djxl` 89% (`25/28`) note: `3 partial · .npy-only flags not implemented yet ·
    --use_sjpeg blocked on Blood pkg/image`.
  - `cjxl` 85% (`52/61`) note: `${partial} partial` → `9 partial`.
  - `jxltran` 100% (`68/68`) note: `all options implemented, including --brob=compress`.
  - `cjxl_tiny` 100% (`1/1`) note: `100% = 1/1: only -d DISTANCE (0 = lossless, >0 VarDCT
    tiny)`.
  - Counts are computed live from `CJXL_OPTIONS` / `DJXL_OPTIONS` via `parityCounts()` and
    `parityPercent()`; `jxltran` / `cjxl_tiny` come from `CLI_PARITY_FIXED`.
  - The card class is `parity-card parity-<key>` (never `tool-*`); CSS maps
    `.parity-djxl` / `.parity-cjxl` / `.parity-jxltran` / `.parity-cjxl_tiny` to the
    Blood palette (`--blood-djxl #dc1f3a`, `--blood-cjxl #ff5c72`,
    `--blood-jxltran #fab387`, `--blood-cjxl_tiny #f5d9c4`), with cream/peach notes. No
    parity card computes to C++ pink `rgb(243, 75, 125)`.
  The cjxl note no longer has a Blood-blocked suffix: all four JPEG reconstruction options are
  supported (B1).
  The 650-char cjxl paragraph is not rendered. The band ends with a short note that `blxl` is
  the combined CLI of the four and has no separate parity row.
### 4.3 Converter + revealer

- Rail: `CONVERTER`; `local wasm · worker · nothing uploaded.`; `drop a file, choose one,
  or try a sample.`
- **Combined full-width converter card (normative):** one card spans the whole `.body`
  column — there is no `.converter-top` / `.converter-left` two-column split. The card is
  `div#dropzone.dropzone` (`class` becomes `dropzone has-preview` once an image is loaded,
  and `dropzone … dragging` while a drag is over the window; drag-over highlight covers the
  whole card). It contains:
  - **Empty state:** the card itself is the dropzone: `.dropzone-icon`, `.dropzone-title`
    `drop .jxl / png / jpeg / webp or paste`, `.dropzone-sub` `local wasm · no upload`,
    primary button `Choose File` (clicks `#file`), `sourceControls()` (`Paste From
    Clipboard` + the URL link input/`Load Link` row), and `.preview-empty-meta` with
    `Image preview` + `choose a file to preview it here.` and the `.render-badge`
    (`render: native JXL` or `render: canvas`) inside `div.preview-frame`.
  - **Loaded state:** an integrated `.preview-toolbar` (`Image preview`, the dimensions
    from `ui.previewDims`, the `.render-badge`, and a `Choose File` replace button),
    `sourceControls()` (so clipboard and link input stay available for replacing the
    current image), and `div.preview-frame`.
    The preview frame has `padding: 0`; the revealer stage, single `#preview` `<img>` or
    single `#preview` `<canvas>` spans 100% of the card's content width edge-to-edge,
    clipped by the card's `overflow: hidden` and border radius. `.preview-img` stays
    `width: 100%; max-width: 100%; height: auto; object-fit: contain;
    image-rendering: pixelated`, `.preview-canvas` is `width: 100%; height: auto;
    image-rendering: pixelated`, and the revealer stage stays `width: 100%` with
    `aspect-ratio: width / height`.
  - **Loading state (normative):** `ui.loading` and `ui.loadingStage`
    (`reading` / `codec` / `rendering`) are set in `beginJob`, `handleFile`, `runSample` and
    `acceptReply`. While `ui.loading.val` is true `converterBand` renders `loadingCard()`
    instead of the empty upload prompt (even though `clearOutput` reset `previewUrl`). The
    card shows `.preview-loading` inside `.preview-frame.preview-frame-loading` with
    distinct direction classes and data attributes:
    - Encode: frame class `loading-encode`, `.preview-loading.loading-encode`,
      `data-loading-kind="encode"`, `data-loading-direction="forward"`, spinner
      `.preview-spinner.spinner-encode` (square pixel-clot), forward flow
      `.preview-flow` `Pixels → Blocks → Bitstream` with `→` arrows and `.flow-node`
      `node-pixels` / `node-blocks` / `node-bitstream`, progress
      `.preview-progress.progress-encode` (`aria-label="encoding"`), phase labels
      `Reading Image` / `Encoding` / `Rendering Preview`.
    - Decode: frame class `loading-decode`, `.preview-loading.loading-decode`,
      `data-loading-kind="decode"`, `data-loading-direction="reverse"`, spinner
      `.preview-spinner.spinner-decode` (circular ANS ring), reverse flow
      `Bitstream → ANS → Pixels` rendered right-to-left with `←` arrows and `.flow-node`
      `node-bitstream` / `node-ans` / `node-pixels`, progress
      `.preview-progress.progress-decode` (`aria-label="decoding"`), phase labels
      `Reading Codestream` / `Decoding` / `Rendering Pixels`.
    `.preview-spinner` has `@keyframes preview-spin` (encode clockwise sweep, decode reverse
    sweep), the progress bar uses `@keyframes preview-sweep` (encode left-to-right, decode
    right-to-left, 270deg gradient), and `.preview-phases` shows the active phase
    `.preview-phase.active`. No fake percentages are shown: the wasm codec is one
    synchronous call, so the UI shows phase progress plus the indeterminate bar.
    `prefers-reduced-motion: reduce` disables the animations. The status line still says
    `converting…`. The Codec Map tabs already distinguish direction (decode order
    `Bitstream → Entropy → Transforms → Render → Pixels`, encode order
    `Pixels → Transform → Entropy → Bitstream`, with per-direction stage notes), so no
    extra Codec Map change was needed.
  - **Native JXL detection and canvas fallback (normative):** `probeJxlSupport()` runs once
    at mount: `new Image()` with `JXL_PROBE_DATA_URL` (the 52-byte
    `orientation2_flip_horizontal.jxl` as `data:image/jxl;base64,…`); `onload` sets
    `ui.jxlNative = true`, `onerror` sets it false. The detected mode is shown as the
    `.render-badge` (`render: native JXL` / `render: canvas`) and as
    `data-jxl-native="true|false"` on `#dropzone` and `<html>`. When native JXL is
    supported, the JXL bytes are rendered directly with `<img id="preview">` (uploaded
    `.jxl` blob, sample `./samples/<name>.jxl`, or encode output blob of type `image/jxl`).
    When not supported (the common Chromium/Helium case) the decoded worker samples are
    drawn with `putImageData` into `<canvas id="preview">` via `samplesToCanvas()` /
    `fillSamples()` (handling 1, 2, 3 and 4 channels), with `width`/`height` attributes;
    the revealer's after side uses the same canvas inside `.reveal-after`; the download
    button still produces the PNG blob for decode and the `.jxl` blob for encode.
    **Native render sanity check (normative):** when a JXL result is shown through the
    native `<img>` path, `checkNativePreview()` loads the same JXL URL in a probe
    `<img>` (`loadImageElement`), draws it into a canvas, and compares it with the
    wasm-decoded pixels (`ui.previewCanvas`). If `max Δ > NATIVE_RENDER_TOLERANCE` (8;
    allows wasm/native decode rounding up to ~2 plus canvas color rounding), the site
    automatically falls back to the canvas preview, changes the badge to
    `render: canvas (native JXL mismatch)`, and shows
    `native JXL render mismatch (max Δ N); showing canvas preview` in the gauge. If the
    probe fails to load, the badge becomes `render: canvas (native JXL unavailable)` and
    the gauge note says `native JXL render unavailable; showing canvas preview`. Probe
    errors are handled with `onerror`/`catch` and never log console errors or warnings.
  - Hidden `<input id="file" type="file">` still accepts
    `.jxl,.png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp`.
  - Window-level `dragenter`/`dragleave`/`drop` listeners still call `handleFile(files[0])`
    (drop anywhere), and the toolbar / empty-state `Choose File` buttons click `#file`.
- Sample buttons: `gradient_lossless.jxl` (159 B, modular), `gradient_lossy.jxl` (458 B,
  VarDCT), `orientation2_flip_horizontal.jxl` (52 B, orientation), `has_permutation.jxl`
  (2295 B, 2143 × 1050). Active sample gets `.active`.
- Status line `#status` (`role="status" aria-live="polite"`) states: `waiting for a file`,
  `converting…`, `decoded {w} × {h} ({c} channels)`, `encoded {w} × {h}`,
  `the decoder could not read this jpeg xl file`, `the browser could not decode this image`,
  `the encoder could not encode this image`, `the codec failed to load`, `conversion failed`.
  The encode status is deliberately lossless-neutral: the gauge reports whether the round-trip
  is exact or lossy.
- **Encode default vs `-d 0` (normative):** the default active encode command is
  `./cjxl photo.png photo.jxl -d 0`, so a dropped PNG/WebP encodes with the modular
  lossless encoder and the live gauge shows `lossless ✓ · max Δ 0 · 0 pixels differ · vs
  original PNG`. **JPEG photos default to lossy VarDCT `-d 1`** (`isJpegInput()` checks
  MIME `image/jpeg`, `.jpg`/`.jpeg` name, or magic bytes `FF D8 FF`;
  `setDefaultDistanceForInput()` sets `#flag-distance` to `1` and leaves it at `0` for
  non-JPEG inputs). This avoids the huge/slow lossless re-encode of an already-lossy
  camera JPEG; the hint `JPEG photos default to lossy -d 1; set -d 0 for lossless.` is
  shown in the flags panel. Editing `#flag-distance` or `#flag-quality` sets
  `distanceOverridden = true` so the automatic default never overwrites a user choice; the
  JPEG default applies to file input, drag/drop, clipboard and link-loaded JPEGs. The
  converter flag selectors switch between lossless and lossy (`-d` / `-q`, mutually
  exclusive), `--effort`, `--modular`, `--container=1` and `--num_threads`;
  the resulting command updates `ui.activeEncodeCommand` / `ui.activeDecodeCommand` live
  and is shown in `.converter-flags-command` and `.preview-command`. Empty wasm args and
  `-d > 0` without `--modular=1` use cjxl's default distance 1.0 / VarDCT; `-d 0`,
  `--modular=1` or `--quality=100` encode modular lossless. Native `cjxl` keeps
  Gray/Gray+alpha input in Gray colour space and writes VarDCT alpha as a modular extra
  channel; the wasm showcase converter expands grayscale input to RGB for VarDCT and writes
  four-channel RGBA alpha as a lossless modular extra channel (the native default
  `--alpha_distance=0`, non-premultiplied), so RGBA `-d 1` (and empty args) produce a
  4-channel VarDCT codestream whose alpha round-trips exactly.
- **Cohesive Blood stats system (normative):** `#preview-gauge` and `#converter-stats` are
  merged into ONE panel inside the converter card: `div#converter-stats.converter-stats.preview-stats`
  (class adds `preview-stats-loading` while `ui.loading.val`), rendered in both empty/loading
  and loaded states. It has a shared `.stats-head` (`Conversion Stats` + `.stats-sub`
  `converted image · wasm`, or `measuring wasm codec…` while loading), a `.stats-grid` of
  five `statCell()` cells (`File` `#stat-file`, `Input` `#stat-input`, `Output`
  `#stat-output`, `Time` `#stat-time`, `Size Ratio` `#stat-ratio` = `output / input` to two
  decimals + `x`), then `previewGauge()` rows (`Conversion Quality` `#gauge-quality`,
  `Live Speed` `#gauge-speed`, `Parity` `#gauge-parity`, `Destruction Check`
  `#gauge-destruction`), then the integrated `#size-meter` (`.size-meter-label` /
  `.size-meter-track` / `.size-meter-fill`, `source KB → output KB · ratio`). Empty and
  loading states use `awaiting input` / `measuring…` placeholders. All values use
  `animatedText()` (`MOTION_MS = 180`) and honor `prefers-reduced-motion`. Shared Blood
  styling: cream `#fff3ea` type, deep maroon glass, crimson dividers, inset highlights.
  Responsive: 5 columns at desktop, 3 columns ≤760 px, 2 columns ≤520 px with the last cell
  spanning both columns. The same panel updates together on every conversion and never
  renders separate floating stat cards.
- Stats `#converter-stats`: `File`, `Input`, `Output`, `Time`, `Size Ratio`; `Time` is the
  worker codec call interval only: `t0 = performance.now()` immediately before the first
  `ex.blxl_decode_args_cached`/`ex.blxl_encode_args_cached` call and `t1` immediately after
  the call that produced the result (the matching cached retry on a status-2 probe), with
  `elapsedMs = t1 - t0` formatted by `formatMs(Math.round(elapsedMs * 10))`. File size
  formatting follows the previous spec (`B`, one-decimal `KB`, two-decimal `MB`).
- Download link `#download` appears only after success: `Download {base}.png` for decode or
  `Download {base}.jxl` for encode, in `.download-row` inside `#dropzone` between the stats
  panel and the flags.
- Worker boundary code panel lists the postMessage and timing lines and the option-aware
  wasm exports (`blxl_decode_args_cached` / `blxl_encode_args_cached`; `blxl_decode_args` /
  `blxl_encode_args` and legacy `blxl_decode` / `blxl_encode` unchanged).

#### Clipboard and link input (normative)

- `sourceControls()` renders in the empty preview state and in the loaded preview toolbar:
  a Title Case button `#paste-clipboard` labelled `Paste From Clipboard` and a
  `.link-row` with `input#link-url.link-input` (placeholder `https://…/image.png or .jxl`,
  Enter runs the loader) and `#load-link` labelled `Load Link`.
- Clipboard button `pasteFromClipboard()` calls `navigator.clipboard.read()` and scans
  clipboard items for `CLIPBOARD_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp',
  'image/gif']`; an image item becomes a `File` named by `clipboardFileName(type)`
  (`clipboard.png` / `.jpg` / `.webp` / `.gif`) and goes through `handleFile()`. A
  `text/plain` item is trimmed; if it looks like an image URL it goes to the link loader.
  If the Clipboard API is missing/denied it shows the hint
  `clipboard access was blocked · press Ctrl+V to paste an image or image link` (never a
  silent failure).
- A document-level `paste` listener (`handlePasteEvent`) ignores events whose target is an
  `input`, `textarea`, `select` or contenteditable element (`pasteTargetIsEditable`), so
  pasting into flag inputs still works. For other targets it accepts clipboard image files
  (or the first clipboard file, so magic-byte JPEGs work) and passes them to `handleFile()`
  (renamed `clipboard.<ext>` when the clipboard name is generic), or a pasted image URL
  string to the link loader.
- Link loader `loadFromUrl(raw)` / `loadFromLinkInput()` accepts `http(s)://` URLs and
  `data:image/...` URLs. It fetches client-side, derives a filename from the URL path with
  the query stripped (fallback `link.png` / `link.jxl`), and classifies by content type or
  extension: `.jxl` or `image/jxl` decode; PNG/JPEG/WebP/GIF encode. Unknown content types
  show `unsupported link content: <type>`; unsupported extensions show
  `unsupported link: expected .jxl / png / jpeg / webp`; network/CORS failures show
  `could not load <url>: network or CORS blocked · download the file and drop it here`
  (HTTP errors show `HTTP <status> · download the file and drop it here`). Link-loaded bytes
  go through the same `handleFile()`/job/gauges/stats/download pipeline, including the JPEG
  `-d 1` default, lossy expected-loss messaging and native comparison where applicable.
  The local wasm/no-upload wording stays accurate: only the user-supplied URL is fetched by
  the browser; image bytes are never uploaded to blxl.
- Dropping a URL (`text/uri-list` or text) on the window routes to `loadFromUrl()`.

#### Output destruction checker (normative)

- Independent of the roundtrip-vs-`reply.source` gauge:
  `DESTRUCTION_TOLERANCE = 0`, `DESTRUCTION_NATIVE_TOLERANCE = 2`,
  `DESTRUCTION_LOSSY_MIN_PSNR = 20`.
- Lossless encode (`mode.lossless`): the original input blob is decoded on the main thread
  with the orientation-correct `decodeImageToRgba()` (fixed `decodeImageExact`), and its
  pixels are compared with the decoded JXL round-trip pixels (`compareDestruction()`). A
  shape mismatch or any channel diff above tolerance `0` marks the result DESTROYED.
- Lossless decode paths: against the bundled reference PNG (`decodeImageToRgba`, tolerance
  `0`) or the native JXL render (`nativeRenderRgba`, tolerance `2` for browser 8-bit
  rounding). Shape mismatches are DESTROYED.
- Lossy encode (`-d > 0`): `compareLossyDestruction()` flags only shape mismatch, alpha
  presence/absence mismatch (`alphaMismatch()`), or `PSNR < 20 dB`; normal `-d 1`/`-d 2`
  expected loss (e.g. JPEG `-d 1` at PSNR 40.07 dB) passes and never shows FAIL or the issue
  button. Adjusted decode flags skip the destruction check with an explicit
  `not checked · expected decode adjustment` note.
- DESTROYED state: `#gauge-destruction` reads `DESTROYED · <detail>`, tone `bad`, the
  stats panel shows `div#destruction-alert.destruction-alert` (`role="alert"`) with the
  detail, `#dropzone` gets class `destroyed` (red border/glow), and the existing
  `#report-issue` `Report Issue on GitHub` button is rendered with a URL built by
  `buildDestructionIssueUrl()` (title `Converter output DESTROYED: <file> (<kind>)`, body
  includes command, file, dimensions, sizes, quality, parity, destruction detail, speed,
  user agent and the public-sharing line). Passing checks show `pass · max Δ N · P pixels
  differ` (lossless) or `pass · expected loss · PSNR N dB ≥ 20 dB · max Δ N` (lossy) and do
  not show the alert or button.

#### EXIF orientation (normative)

- Both `site/codec-worker.js` `readPixelsExact()` and `site/site.js` `decodeImageExact()`
  copy the CODED pixels (`frame.codedWidth` / `codedHeight`, `image.codedWidth` /
  `codedHeight`) and then call `orientRgba(pixels, width, height, rotation, flip)` to
  rotate clockwise by `rotation` (0/90/180/270) and apply horizontal `flip`. Neither
  function uses `displayWidth` or `displayHeight`. This fixes the sheared/destroyed JXL for
  EXIF orientations that swap width/height (verified for all 8 EXIF orientations with
  60×40 synthetic JPEGs: worker/reply dims match `createImageBitmap`, source matches the
  oriented bitmap within max Δ 1, lossless round-trip max Δ 0, and `blxl`, `djxl` and
  `jxl_cli` all decode to the source pixels with max Δ 0).

#### Converter flag selectors (normative)

A compact panel `div#converter-flags.converter-flags` is rendered **inside the image
preview card** (`#dropzone`), below the preview frame, stats panel and download row, in
both the empty state and the loaded state, so flags can be set before choosing a file. It
is never a separate card below the converter and never appears above the image. It shows
a subset of the flags the wasm converter applies (the UI controls; the ABI forwards many
more, see `jxl_wasm/main.blood`); the full option suites remain below in the reference band.

- Header: `.code-title` `Converter Flags`, caption
  `only flags applied by the wasm converter are shown · full option suites are below`,
  and a button `#apply-flags.btn.primary.sm.converter-flags-apply` labelled
  `Apply & Convert`.
- Encode group (`role="group"`, label `Encode · cjxl-style`), ids and defaults:
  - `#flag-distance` — `Distance (-d)`, number `0..25` step `0.1`, default `0` (lossless),
    hint `0 = lossless · 0..25`.
  - `#flag-quality` — `Quality (-q)`, number `0..100` step `1`, placeholder `optional`,
    disabled while distance has a value; hint
    `0..100 · mutually exclusive with distance · clear distance to use`.
  - `#flag-effort` — `Effort (-e)`, number `1..10` step `1`, default `7`; hint
    `1..10 · default 7`.
  - `#flag-modular` — checkbox `Modular (--modular=1)`, hint `force modular (lossless at -d 0)`.
  - `#flag-container` — checkbox `Container (--container=1)`, hint
    `ISOBMFF container wrapper`.
  - `#flag-encode-threads` — `Num Threads (--num_threads)`, number min `-1`, default `-1`,
    hint `-1 = all cores`.
- Decode group (`role="group"`, label `Decode · djxl-style`):
  - `#flag-downsampling` — `<select>` with options `1`, `2`, `4`, `8` (default `1`), hint
    `1/2/4/8 · output scale`.
  - `#flag-color-space` — text input, placeholder `RGB_D65_SRG_Per_SRG`, hint
    `optional · e.g. RGB_D65_SRG_Per_SRG`.
  - `#flag-display-nits` — number min `0`, default `0`, hint `0 = off`.
  - `#flag-decode-threads` — `Num Threads (--num_threads)`, number min `-1`, default `-1`,
    hint `-1 = all cores`.
  - `#flag-norender-spotcolors` — checkbox `Norender Spotcolors`, hint
    `skip spot-colour rendering`.
- **Converter order (normative):** inside `#dropzone.dropzone`:
  `loadingCard()|emptyPreview()|previewCard()` (preview frame / revealer) →
  `converterStats()` (`#converter-stats`: stats grid → `previewGauge()` → `#size-meter`) →
  `.download-row` (`#download`, when a result exists) → `#converter-flags` → closes
  `#dropzone`. After the card: `.samples` → `#status` → `#wasm-abi` details. This replaces
  the old order where `#converter-stats`, `#size-meter` and `#converter-flags` were
  separate siblings below the card.
- Command readout `.converter-flags-command` contains `#flag-encode-command` and
  `#flag-decode-command` bound to `ui.activeEncodeCommand` and `ui.activeDecodeCommand`.
  Builders `encodeCommandFromFlags()` / `decodeCommandFromFlags()` start from
  `ENCODE_BASE_COMMAND = './cjxl photo.png photo.jxl'` and
  `DECODE_BASE_COMMAND = './djxl in.jxl out.png'`. Defaults produce exactly
  `./cjxl photo.png photo.jxl -d 0` and `./djxl in.jxl out.png`.
  Encode emits `-d <distance>` when distance is non-empty, else `-q <quality>` when quality
  is non-empty; `-e <effort>` when effort is not `7`; `--modular=1`; `--container=1`;
  `--num_threads=<N>` when not `-1`. Decode emits `--downsampling=<N>` when not `1`;
  `--color_space=<desc>`; `--display_nits=<N>` when not `0`; `--norender_spotcolors`;
  `--num_threads=<N>` when not `-1`.
- Selecting distance clears and disables quality; selecting quality clears and disables
  distance; clearing either re-enables the other.
- Any control input updates both active commands immediately (`updateConvertCommands()`).
  Changing a control schedules a debounced (450 ms) `runActiveCommand(kind)` only when
  `jobState.lastSource` exists, is for the same kind, and the converter is not busy. The
  `Apply & Convert` button (`applyFlags()`) updates the commands and calls
  `runActiveCommand(src.kind)` when an input is loaded; with no input it only updates the
  command and leaves the status waiting (it does not open the file picker).

#### Live conversion gauge (normative)

A visible `.preview-gauge` panel (`#preview-gauge`) is the gauge section of the unified
`converterStats()` panel inside the converter card, below the stats grid and above the
integrated size meter. It is rendered in empty, loading and loaded states; while `ui.loading.val`
is true it has class `preview-gauge-loading` with `measuring…` placeholders and the note
`live gauge · Blood wasm runs in the browser.` It always shows:

1. **Conversion Quality** (`#gauge-quality`, label `Conversion Quality`):
   - Encode (PNG/JPEG/WebP upload): the worker returns the exact source RGBA pixels it
     encoded (`reply.source`, from `readPixelsExact`); the gauge compares them with the wasm
     round-trip decoded pixels (`reply.decoded`, `reply.decodedWidth/Height/Channels`). Text
     is `lossless ✓ · max Δ 0 · 0 pixels differ · vs original PNG` (format name from the
     extension) only when the round-trip is exact, or `max Δ N · P pixels differ · PSNR dB ·
     vs original PNG` otherwise. Color tone `good` when max Δ is 0, `warn` up to 2, `bad`
     above. For a lossy encode (see below) the quality tone is `info` instead. With the default encode command (`./cjxl photo.png photo.jxl -d 0`) an encode
     shows `lossless ✓ · max Δ 0 · 0 pixels differ · vs original PNG`; selecting distance 1
     or quality 90 in the converter flags and applying shows lossy stats (`max Δ > 0`).
   - Decode (sample or uploaded `.jxl`): the wasm pixels come directly from the worker
     samples (`samplesToRgba(reply.width, reply.height, reply.channels, reply.samples)`),
     never from a canvas readback.
     - if the input has a bundled `./samples/<name>.png` reference (the four converter
       samples): compare against that bundled reference first, label
       `vs bundled libjxl reference PNG` (the generator writes it from the native Blood
       decoder). All four samples render `lossless ✓ · max Δ 0 · 0 pixels differ · vs
       bundled libjxl reference PNG` and `threshold 6.1e-5: PASS`;
     - otherwise if `ui.jxlNative` and a native `<img>` render succeeds: compare against the
       native JXL render drawn to a canvas, label `vs native JXL render`;
     - for an uploaded `.jxl` with no native render and no bundled reference:
       `no reference available` (never guessed).
   - `setDecodeComparison()` renders the decode quality/parity rows. On a native mismatch
     (> tolerance) the preview falls back to the canvas and the gauge note explains it
     (`native JXL render mismatch (max Δ N); showing canvas preview` or
     `native JXL render unavailable; showing canvas preview`).
2. **Live Speed** (`#gauge-speed`, label `Live Speed`): `{reply.elapsedMs} ms · {MP} MP · {MP/s}
   MP/s` computed from the worker's codec-call `elapsedMs`, the image megapixels
   (`width * height / 1e6`) and `MP/s = MP / (elapsedMs / 1000)`.
3. **Parity gap / threshold** (`#gauge-parity`, label `Parity`): computed only from the live pixel
   comparison; the gauge never reads `./bench.json` and never compares the wasm run with
   recorded C++/Rust/C tools. `PARITY_THRESHOLD = 6.1e-5` (the same tolerance shown elsewhere
   on the site, labeled `PARITY_THRESHOLD_LABEL = '6.1e-5'`); normalized max error is
   `maxDiff / 255` (`maxChannelDiff` also returns `mse`, `rmse`, `normalizedMax` and
   `normalizedRmse`). `formatParityGap(cmp, hasReference)` renders:
   - with a reference (encode vs the exact source pixels; decode vs the bundled reference PNG
     when available, otherwise the native JXL render):
     `parity gap: max Δ N (X.XXXe±Y normalized) · P pixels differ · PSNR Z dB · threshold
     6.1e-5: PASS` when `maxDiff / 255 <= PARITY_THRESHOLD` (for 8-bit pixels that means
     `maxDiff == 0`), otherwise `... · threshold 6.1e-5: FAIL`. Tone is `good` on PASS and
     `bad` on FAIL.
   - without a reference: `no reference available · threshold 6.1e-5: not checked` with tone
     `muted` (never left blank and never judged against the benchmark table).
   - **Lossy encode (normative):** `encodeMode(command)` parses the running encode command
     (`jobState.lastCommand`): `--modular=1` (or `-m`), `-d 0`/`--distance=0`, or
     `-q 100`/`--quality=100` is lossless; `-d N` with N > 0 is `lossy encode (distance N)`;
     `-q N` with N < 100 is `lossy encode (quality N)`; no distance/quality is
     `lossy encode (default distance 1)`. Lossless keeps the exact `formatParityGap(cmp, true)`
     PASS/FAIL check, tones and issue report unchanged. Lossy encodes set both quality and
     parity tone to `info` (`#fab387`), never show `FAIL`, never generate the issue report
     link, and render
     `lossy encode (distance N) · max Δ N · M pixels differ · PSNR xx dB vs original PNG · expected loss (6.1e-5 parity threshold not applied)`
     (with the real max Δ, differing pixel count and PSNR).
   - **Adjusted decode flags (normative):** `decodeAdjustment(command)` detects
     `--downsampling=N` (N != 1), `--color_space=...`, `--display_nits=N` (N != 0) and
     `--norender_spotcolors` in the running decode command. When set, the gauge uses `info`
     tone, never `FAIL`, never generates the issue report link, and explains the output was
     adjusted: with a like-sized reference,
     `decode adjusted (<flags>) · max Δ N · M pixels differ · PSNR xx dB <reference> · expected adjustment (6.1e-5 parity threshold not applied)`;
     when no like-sized reference exists (e.g. `--downsampling=2` changes dimensions),
     quality reads `output adjusted by <flags>` and parity reads
     `decode adjusted (<flags>) · reference comparison skipped · expected adjustment (6.1e-5 parity threshold not applied)`.
     Changing distance `0 → lossy → 0` re-runs via `scheduleFlagRun`'s 450 ms debounce and
     returns the gauge to the lossless PASS state.
4. The gauge updates on every conversion (sample click, upload, `Run In Converter`) and is
   cleared in `revokeUrls()`/`clearOutput()` on errors. On an error the preview returns to the
   empty prompt and no stale gauge is shown.
5. **Report issue on parity FAIL (normative):** `formatParityGap` also returns `passed`
   (`true` on PASS, `false` on FAIL, `null` when no reference exists). Only when
   `passed === false` (`maxDiff / 255 > 6.1e-5`) **and the encode is lossless / the decode
   has no pixel-changing adjustment** `previewGauge()` renders
   `<a id="report-issue" class="btn primary sm report-issue" target="_blank"
   rel="noopener">Report Issue on GitHub</a>` inside the gauge. `buildIssueUrl()` builds
   `https://github.com/Kyza/blxl/issues/new?title=<encoded>&body=<encoded>` with title
   `Converter parity FAIL: <file> (<encode|decode>)` and a body containing converter kind,
   active command, file name, dimensions, input size, output size, conversion quality text,
   parity gap text, speed text, browser user agent, and the line
   `Attach the input file only if it can be shared publicly.` The body never contains image
   bytes. The button is hidden when parity passes or no reference exists, and is cleared in
   `revokeUrls()` / `clearOutput()` (`ui.issueUrl.val = ''`). The same `#report-issue`
   button is also activated by the destruction checker with the
   `Converter output DESTROYED` issue URL (see Output destruction checker).

#### CLI commands and option suites (normative)

- Both option suites (`#cjxl-options`, `#djxl-options`) contain an editable command line:
  a `<textarea class="code builder-cmd builder-cmd-input">` that updates live as option
  checkboxes/fields change and can also be typed or pasted into. `Copy Command` copies it,
  `Reset` clears the selected options and restores the default command.
- Each suite has a `Run In Converter` button (`.run-in-converter`). It runs that exact
  command line against the current input in the wasm converter without re-uploading.
- Active commands live in state: `ui.activeEncodeCommand` (default `./cjxl photo.png
  photo.jxl -d 0`) and `ui.activeDecodeCommand` (default `./djxl in.jxl out.png`). Editing a
  suite's textarea updates the corresponding active command; checking options updates it
  too. PNG/JPEG/WebP uploads encode with the active cjxl command; `.jxl` uploads and bundled
  samples decode with the active djxl command. The preview/loading toolbar shows
  `command: <active command>` so it is clear which flags were applied.
- Re-running with the same input reuses the stored source (`jobState.lastSource`: the
  uploaded `File` or sample name) and re-runs the conversion with the new args. If there is
  no input yet, `Run In Converter` scrolls to the converter and opens the `#file` picker and
  shows a hint in `#status`; if the current input is the wrong kind (e.g. a PNG while
  running djxl options), it shows a `.preview-hint` banner plus the `#status` hint and does
  not crash or clear the preview.
- The worker always calls `blxl_decode_args_cached` / `blxl_encode_args_cached` with the
  UTF-8 command line (`args`), so CLI validation is the shared Blood CLI parser and status-3
  probe/retry results are preserved exactly like success probes. Status-3 parser/validation
  errors are returned verbatim (`cliError: true`) and shown prominently in both `#status`
  (`.status-line.error`) and the `.preview-error` banner with the active command — never
  swallowed. Defaults (`./cjxl photo.png photo.jxl -d 0`, `./djxl in.jxl out.png`) keep
  the default behavior: lossless modular bare codestream encode, default decode.
- `--container=1` encodes an ISOBMFF container (`00 00 00 0c 4a 58 4c 20 0d 0a 87 0a`);
  default / `--container=0` is a bare codestream. `--downsampling=1|2|4|8` in the wasm
  converter maps 2/4/8 to `DecodeOptions.downsampling_shift` 1/2/3 (1 and any other value
  map to 0, so `1` leaves dimensions unchanged), while native `djxl` accepts and ignores it
  (libjxl's progressive-pass hint). `--color_space=...` and `--display_nits=N` are wired in
  both native `djxl` and the wasm converter (`blxl_decode_args` sets
  `DecodeOptions.output_color`/`use_output_color` and `desired_intensity_target`; an invalid
  color space is status 3 with `Failed to parse color space <x>.`). `--allow_partial_files`
  and `--no_coalescing` are wired in both native `djxl` and the wasm converter.

#### Revealer (normative)

`createRevealer({before, after, afterCanvas, beforeLabel, afterLabel, width, height})` is a
reusable two-way comparison built with plain DOM + CSS (no library):

- Stacked layers in `.reveal-stage`: the before layer is an `<img>`; the top (`after`) layer
  is an `<img>` (native JXL or PNG) or a `<canvas>` (`afterCanvas` in canvas fallback mode),
  and it uses `clip-path: inset(0 0 0 N%)` (CSS also declares the 50% default
  `inset(0 0 0 50%)`).
- A 2 px vertical `.reveal-divider` and a pill `.reveal-handle` at the same left position.
- The handle is `role="slider"` with `tabindex="0"`, `aria-label="Reveal position"`,
  `aria-valuemin="0"`, `aria-valuemax="100"`, `aria-valuenow` and `aria-valuetext`
  (`"N percent revealed"`), and a visible numeric percentage `.reveal-pct` (`N%`).
- There is **no** bottom `<input type="range">` / `.reveal-range` / `.reveal-controls`;
  clicking/dragging the preview and the keyboard-accessible handle are the only controls.
- Pointer dragging anywhere on the stage (`pointerdown` / `pointermove` / `pointerup` /
  `pointercancel`, pointer capture, `touch-action: none`) sets the percentage from
  `(clientX - stage.left) / stage.width`.
- Keyboard on the handle: `ArrowLeft`/`ArrowDown` −1, `ArrowRight`/`ArrowUp` +1,
  `PageDown` −10, `PageUp` +10, `Home` 0, `End` 100.
- Side labels `.reveal-tag-before` / `.reveal-tag-after` sit over the image.
- Stage width is `100%` of the `.preview-frame` content area (`width: 100%` in CSS, no
  inline width cap) with `aspect-ratio: width / height`; the stage and the single
  `#preview` image/canvas span the full width of the combined converter card at desktop and
  mobile widths. There is no 420 × 300 display cap: `.preview-img`
  is `width: 100%; height: auto; max-width: 100%` with no `max-height: 300px`, no
  `.preview-img.small` 192 px rule and no `.reveal-controls` max-width. Images keep their
  aspect ratio (`object-fit: fill` on the aspect-ratio stage; `contain` on the single
  preview) and use `image-rendering: pixelated`.
- **When shown:**
  - Uploaded raster (PNG/JPEG/WebP): left `Original` = object URL of the uploaded file;
    right `Decoded .jxl` = canvas from the worker's round-trip decode of the produced
    `.jxl` codestream (native JXL `<img>` when supported; the worker decodes its own output
    **after** timing; reported `Time` is still only the encode call).
  - Bundled sample `.jxl`: left `Native Reference` = `./samples/<base>.png`, decoded at
    build time by the native Blood codec; right `Wasm Decode` = canvas from the browser
    wasm decode (or `<img src="./samples/<name>.jxl">` when native JXL is supported).
  - Arbitrary uploaded `.jxl`: no second reference exists, so the single `#preview` canvas
    (or native JXL `<img>`) is shown.
- Each new result resets the slider to 50%. Old object URLs are revoked.

### 4.4 Results

- Rail: `RESULTS`; `120-file corpus vs libjxl v0.13.0 djxl.`.
- `#result-rings` (`.score-grid`) holds four clickable `.score-ring` buttons from
  `RESULT_METRICS`: `120/120` Corpus Decoded, `120/120` Within 6.1e-5, `38/38`
  Conformance Decoded and `38/38` Conformance Match (max error `4.29954e-05` on
  `upsampling.jxl`/`upsampling_5.jxl`). Each renders an inline SVG ring (`.score-svg`,
  `.score-bg`, `.score-fg` with dash array), `.score-orbit` (112 × 112 px), `.score-value`
  (16 px, centered, `data-count` so it counts up) and `.score-label` (Title Case, no
  uppercase transform); `data-metric` / `data-value` / `aria-pressed`. Clicking updates
  `#result-live` with the metric's one-line note. Measured text clearance from the inner
  stroke at 1280×900 and 390×844: max corner radius 34.3 px vs inner ring radius 40.67 px
  (~6.37 px padding); the old 34 px font no longer exists.
- Two stat tiles: `Shape Mismatches` `0` and `Tolerance` `6.1e-5` (animated values).
- Closed `<details id="result-details">` holds the 7-file max-error table (`CORPUS_DIFFS`),
  the jxl_cli diff note, tolerance/date/command line, `gates` status panel, `recorded
  outcomes` status panel (`GATES_OUTCOMES`) and the `jxl_wasm/main.blood` ABI snippet.

### 4.5 Benchmarks

All benchmark data comes from `site/bench.json` fetched at runtime; no benchmark number is
hardcoded in `site/site.js`. If the fetch fails all blocks show `benchmark data unavailable`;
before it resolves they show `loading benchmarks…`.

- Rail `BENCHMARKS`; visible headline from `benchHeadline()`.
- **Benchmark cockpit** (`#bench-cockpit`, `.bench-cockpit`):
  - Tabs (`.bench-tab`, `data-tab`): `Speed`, `Memory`, `Encode Size`, `Binary Size`,
    tracked by `ui.benchTab`.
  - Thread toggle (`.mode-btn`, `data-mode`): `1 Thread`, `Max Threads`, tracked by
    `ui.benchMode` and applied to speed / memory / encode-size charts.
  - There is no `Replay race` button / `#bench-replay` / `replayBenchmarks` /
    `ui.benchReplay`.
  - Every bar/number animates from 0 to its final value on initial reveal, tab switch, mode
    switch and metric switch (`animateMotion` / `animateAfterUpdate`, ≤180 ms ease-out,
    final text written verbatim, reduced motion shows final state immediately).
  - Speed panel: `benchChart(mode)` — 10 featured real corpus images × 3 decoders
    (`blxl`, `djxl`, `jxl_cli`) as bars with ms values; active tool filter shows 30 bars.
    Memory panel: `benchMemoryChart(mode)` — 30 RSS bars with MiB values.
    Encode Size panel: `encodeSizeChart(mode)` — 4 real PNG samples × (`blxl`, `cjxl`)
    output-byte bars with byte labels. Binary Size panel: `binarySizeChart()` — SVG donut
    plus Blood/reference bars driven by `sizes.totals` (`Blood 6 binaries 15,820,396 B`
    vs `References 4 binaries 1,866,328 B` = `8.48x` on current data).
- **Corpus totals strip** (`#corpus-totals`, `.corpus-totals`, 3 cards desktop / 1 column ≤999 px):
  at the top of `#corpus-heatmap-block`, directly above `#corpus-heatmap`, computed live from `site/bench.json` by
  `corpusTotals()` / `corpusTotalCard()` (3 columns: Speed Total in ms, Memory Total in
  MiB, Compression Size Total in B). The strip is a reactive function so it fills as soon as
  `bench.json` resolves.
  - Speed Total = sum of `corpus.rows[*].<tool>.mean_ms`; winner = lowest. Fresh data:
    Blood 17,139.10 ms, Rust 15,012.67 ms, C++ 25,455.85 ms → winner Rust (15.01 s vs 17.14 s).
  - Memory Total = sum of `corpus.rows[*].<tool>.rss_mean_mib`; winner = lowest. Fresh
    data: Blood 7,573.89 MiB, Rust 6,212.84 MiB, C++ 14,876.59 MiB → winner Rust
    (6,212.84 MiB; per-file means Blood 41.16, Rust 33.77, C++ 80.85 MiB).
  - Compression Size Total = sum of `encode.rows[*].modes.max` (or `'1'`) `blxl.output_bytes`
    and `cjxl.output_bytes` at the same lossless `-d 0` settings. Fresh data: input
    1,169,685 B; Blood 825,429 B (1.42× vs input); C++ 866,269 B (1.35× vs input) → winner
    Blood; Rust shows `No encoder` / `decode-only` (never a fabricated size).
  - Winner rows carry `.winner` and a `Winner` badge, winner-line text
    `Winner: <language> · <margin> <unit> lower than 2nd · <ratio>×`, and every numeric
    value animates via `[data-count]`.
- **Corpus winner heatmap** (`#corpus-heatmap-block`): `.heatmap` renders one button per corpus
  file (184 cells) in a 20-column grid (16 at ≤999 px, 10 at ≤520 px). The first corpus
  row is preselected when bench data loads (when `ui.corpusSelected.val === null`) so
  `#corpus-detail` is populated on first render. Metric buttons (`.heat-metric`, `data-metric`)
  switch `ui.corpusMetric`:
  - `Speed` (default): lowest decode `mean_ms`; filter pills are `All`, `Blood`, `Rust`, `C++`
    (`data-filter` = `all`, `blxl`, `jxl_cli`, `djxl`). Fresh legend counts: `Blood (blxl)
    48`, `Rust (jxl_cli) 136`, `C++ (djxl) 0`.
  - `Memory`: lowest corpus tool `rss_mean_mib`; fresh `bench.json` has corpus RSS fields
    `rss_min_mib` / `rss_mean_mib` / `rss_max_mib`, so the cells, winner counts, selected-cell
    detail (language names, mean and min–max memory, dominance over second place) work with
    no `memory data unavailable`. Old data without corpus RSS still falls back to
    `heat-none` cells, `memory data unavailable` detail and 0 legend counts.
  - `Compression Size`: replaces the old shared-input bpp view. `compressionComparison()`
    reads the 4 PNG rows in `site/bench.json` (`-d 0` lossless, identical settings) and
    `compressionGrid()` renders a `.heatmap.compression-grid` with one `.compression-cell`
    per file (`data-file`, `data-input`, `data-blxl`, `data-cjxl`): input bytes, Blood
    `blxl` output bytes + ratio vs input and C++ `cjxl` output bytes + ratio vs input as
    bars. Fresh data: `gb82/flowers-lossless.png` 444,102 / 445,655; `gb82/night-lossless.png`
    148,383 / 176,696; `gb82-sc/codec_wiki.png` 192,713 / 199,164; `gb82-sc/gui.png` 40,231 /
    44,754 (Blood/C++). Rust `jxl_cli` is decode-only (verified from `--help`), so every cell
    explicitly shows `Rust (jxl_cli): no encoder`; no Rust output size is ever shown. The
    detail line reports totals, per-encoder ratios vs input, per-file wins and the same
    Rust no-encoder note.
  - Cells carry `data-index`, `data-file`, `data-winner`, `data-dominance`, `data-runner-up`,
    `style="--lead: N%"` and `title`/`aria-label` with the exact ratio, runner-up and winner
    line (e.g. `Rust 41.14 ms vs Blood 47.30 ms · 1.15× faster`). A `.heat-lead` inner meter
    is proportional to dominance (`second_best / winner`, mapped 1.0 → 0 and 2.0 → 1) for
    Speed/Memory. The dominance reference legend shows `1.0× tie`, `1.25×`, `1.5×`, `2.0×+`.
  - Clicking a cell sets `ui.corpusSelected` and fills `#corpus-detail` with the file name,
    `winner <Language> (<tool>)`, the winner line and per-language times (`Blood (blxl)`,
    `Rust (jxl_cli)`, `C++ (djxl)`). Filter buttons (`.heat-filter`) dim non-matching cells
    (`.dimmed`).
- **Raw bench reference** (`#bench-raw`, closed by default): one `<details class="bench-details">`
  with summary `Raw Bench Commands & Output` / `commands · modes · binaries` containing the
  `bench suite` command panel, `bench modes` status panel and `binary sizes` code panel.
- Closed `<details>` reference blocks keep the full data source/implementation legend,
  featured speed/memory charts and tables (both thread modes), full 184-row corpus table,
  encode speed/memory/output-size tables, tiny/transcode/conformance tables, the binary
  size matrix (`benchSizesBlock`).
- Corpus browser stays as its own closed details.

### 4.6 Codec map

- `codecBand()` (`#codec`) replaces the old decoder/encoder feature-card walls with
  `codecMap()` (`#codec-map`):
  - Direction tabs `Decode` / `Encode` (`ui.codecDirection`): decode order
    `Bitstream → Entropy → Transforms → Render → Pixels`; encode order
    `Pixels → Transform → Entropy → Bitstream`.
  - Five (decode) / four (encode) clickable `.codec-map-stage` buttons; clicking selects the
    stage (`ui.codecMapStage`), highlights the active track/stage and updates
    `#codec-map-label` with one short note.
  - Four stat chips: `standard ISO/IEC 18181`, `decoder modular + VarDCT`,
    `encoder modular + VarDCT`, `in browser codec.wasm`.
- Closed `<details id="decoder-reference">` keeps the decoder feature grid, not-yet callout,
  blxl commands, ABI layout and the full searchable `djxl` option suite.
- Closed `<details id="encoder-reference">` keeps the encoder facts (including modular LZ77
  encoding), modular + VarDCT
  callout, VarDCT-alpha caveat, commands, `jxl/encode/modular.blood` signatures and the full
  searchable `cjxl` option suite.
### 4.7 Post-parity maintenance display (kyza, 2026-12-26)

After the remaining missing JXL features and the input failures from the local private benchmark
corpus are fixed, the project settles into issue-driven maintenance.
The site should then:

- include all fixes and show the codec at (or very close to) 100% JPEG XL feature parity;
- put the broad performance details from the 6,000-image benchmark up front on the website
  (above the fold / hero area), not only in the deep benchmark tables;
- show aggregate-only results — never private images, file names, paths, or per-file rows;
- report honest numbers regardless of which tool wins.

Implemented by `bench/local_summary.blood` + `heroLocalBench()` (see §4.1):

- Tool: `bench --local-summary --analysis FILE --rows FILE [--json OUT] [--merge BENCH_JSON]`
  (mode in `bench/options.blood` / `bench/main.blood`). `local_corpus_value(analysis_text,
  rows_text)` parses `analysis.json` and `rows.jsonl` with `std.json.Value` and builds a strict
  whitelist object with `schema: "blxl-local-corpus-v1"`, `corpus {images, bytes, phone_images,
  immich_images}`, `encode {lossless, lossless_pixel, lossy}` (paired, blxl/libjxl time and bytes,
  `ref_over_blxl_time`, `blxl_over_ref_bytes`, faster/smaller counts), `decode {lossless_blxl,
  lossless_libjxl, lossy_blxl, lossy_libjxl}` (paired, time ratios, per-tool time/median/p95/
  fastest/RSS median/max), `checks` (decode op/failure counts, shape/dimension check counts) and
  `failures` (failure-cause counts plus encode ok/fail counts from `overall`). `rows.jsonl` is
  reduced to counts and an `input_bytes` sum; only `input_bytes` and `source_kind` are read.
  No path, filename, hash, `by_source`/`by_format` block or row array is copied.
- Merge: `merge_local_corpus(existing_text, local_corpus)` parses the existing bench JSON with
  `std.json.Value`, replaces `local_corpus` in place (or appends it), preserves every other
  member in order, encodes compact JSON and writes atomically with `std.sys.Fs.write_atomic`.
- Data: `site/bench.json` carries the aggregate-only `local_corpus` member; it holds no private
  image names, paths, hashes, row arrays or source/media metadata.
- Display: `heroLocalBench()` renders it in the hero above the codec animation, deriving every
  percentage/delta from the fields (never hardcoding numbers) and stating both wins and losses.
- Tests: `bench/local_summary_tests.blood` (whitelisting, synthetic fixture privacy check,
  malformed/incomplete input, merge preservation/append, CLI parsing) and the `site_tests.blood`
  test `hero local corpus strip renders aggregate-only benchmark numbers from bench.json`.

## 5. Full cjxl and djxl option suites

### 5.1 Source of truth and sync

- cjxl options come from `docs/reference/cjxl-help.txt` (50 unique option lines across the
  `-h`, `-v`, `-v -v`, `-v -v -v` captures) plus the 11 additional options shown by
  `cjxl -v -v -v -v` (`CJXL_HELP_4` in `blxl/cjxl_help.blood`) — 61 total.
- djxl options come from `docs/reference/djxl-help.txt` (28 unique option lines) —
  28 total.
- The option data is embedded in `site/site.js` as `CJXL_OPTIONS` and `DJXL_OPTIONS`
  (allowed by the site architecture: no fetch needed, all local). Each record has:
  `group`, `syntax` (exact help option line), `name` (canonical long flag), `short`,
  `status`, `note`, `token` (default token inserted into the command builder), `example`
  (a concrete full invocation), `desc` (the help description).
- `site/site_tests.blood` parses both help files, dedupes option lines by section capture,
  and asserts:
  - cjxl has 50 unique captured option lines and djxl has 28;
  - every line appears verbatim as `syntax: "..."` in `site/site.js`;
  - every long flag appears as `name: "--..."` in `site/site.js`;
  - the data has 89 records (61 + 28), each with `example`, `desc` and `status`.
  It also asserts selected representative entries (`--modular_predictor=0..15`,
  `--background=#ff0000`, `--alpha_blend`).
- If `docs/reference/*-help.txt` changes, add/update the corresponding records in
  `site/site.js`; the test fails until every new option line is present.

### 5.2 Honest implementation status

Statuses are rendered as badges in every option row and in the suite header counts.

**cjxl (61):** 52 supported, 9 partial, 0 ignored, 0 rejected.
- supported: `-V/--version`, `--quiet`, `-v/--verbose`, `-h/--help`, `--container=0|1`,
  `--disable_output`, `--num_threads` (honored: caps encode workers; `-1` default, `0` = 1
  worker/no multithreading, `N` = min(N, pool width); the encode status line prints the
  effective count), `--codestream_level` (native cjxl: `-1` default, `5` or `10`; 5/10 force
  a container with a `jxll` box, 10 writes level 10; invalid values print
  `Setting --codestream_level failed.` / `EncodeImageJXL() failed.` and exit 1; the wasm
  converter applies it), `--premultiply` (native cjxl: `1` = associated alpha,
  `0` or `-1` = non-premultiplied; validated only for alpha input, invalid values print
  `premultiply must be one of: -1, 0, 1.` / `EncodeImageJXL() failed.` and exit 1; the wasm
  converter applies it), `-e/--effort` (validated 1..10, 11 with
  `--allow_expert_options`; honored by VarDCT: quant field, CfL at effort >= 5, AQ at
  effort >= 7, gaborish default at effort >= 5 and distance-based EPF; native and wasm),
  `--strip_alpha` (native cjxl: `-1` encoder chooses (strip opaque on lossy, keep on
  lossless), `0` keep, `1` strip, `2` strip if fully opaque; both paths; wasm converter
  forwards explicit 0/1/2, default preserves alpha), `--intensity_target` (native cjxl: `>0` writes tone-mapping metadata and scales
  opsin absorbance; `0` uses PQ 10000, HLG 1000, SDR default; both paths; wasm converter
  applies), `--faster_decoding` (native cjxl VarDCT: 0..4; tier 2 drops EPF pass 0, tier
  3+ drops EPF, tier 4 disables gaborish; wasm converter applies), `--resampling` (native
  cjxl: 1/2/4/8 box downsample + signal upsampling on VarDCT and modular; default `-1`
  uses 2 for distance >= 10; wasm converter applies), `--already_downsampled` (native cjxl:
  input is already downsampled, display size is width*resampling x height*resampling;
  requires `--resampling >= 0`; wasm converter applies), `--epf` (native cjxl VarDCT: `-1`
  derives from distance, `0..3` explicit EPF iterations; wasm converter applies),
  `--gaborish` (native cjxl VarDCT: `-1` libjxl default, `0` off, `1` on (inverse gaborish
  in XYB); wasm converter applies), `-p/--progressive` (native cjxl: implies
  `--progressive_ac`, `--progressive_dc=1` and `--group_order=1` when unset; wasm converter
  applies), `--progressive_ac` (native cjxl: 3 AC passes (2x2, 3x3, full; shift 0;
  downsampling 4, 2) for VarDCT and modular; wasm converter applies), `--qprogressive_ac`
  (native cjxl: 2 AC passes (shift 1 then 0; downsampling 2) for VarDCT and modular; wasm
  converter applies), `--progressive_dc` (native cjxl VarDCT: `1` = one modular LF frame at
  `lf_level` 1, `2` = two modular LF frames at `lf_level` 2 then 1; ignored for modular per
  libjxl; `>2` or with resampling rejected; wasm converter applies), `--group_order` (native
  cjxl: `1` = center-first TOC group permutation, `0` = scanline order; wasm converter
  applies), `--center_x` / `--center_y` (native cjxl: center for center-first group
  ordering; require `--group_order=1`; `-1` = image center; wasm converter applies),
  `-a/--alpha_distance` (native cjxl VarDCT alpha: `0` = lossless alpha, `-1` follows the
  frame distance, `0..25` explicit; negative or >25 fails `Setting alpha distance failed.` /
  `EncodeImageJXL() failed.` and exits 1; wasm converter applies), `--keep_invisible` (native
  cjxl: `0` zeroes RGB where alpha is 0, `1` preserves it; `-1` default preserves for
  lossless and zeroes for lossy; wasm converter forwards explicit 0/1, default preserves alpha), `--ec_resampling` (native cjxl:
  `-1/1/2/4/8` extra-channel resampling for VarDCT and modular alpha; defaults to the
  colour resampling and clamps up to it; writes frame-header `ec_upsampling` and codes the
  extra channel at `ceil(display / ec_resampling)`; wasm converter applies),
  `--upsampling_mode` (native cjxl: `-1` default kernels, `0` nearest neighbour, `1` pixel
  dots (custom 5x5 weights at 2x/4x/8x); mode `2` is accepted only at factor 1 and rejected
  at 2/4/8 with `JxlEncoderSetUpsamplingMode() failed.`; wasm converter applies),
  `-P/--modular_predictor` (native cjxl modular: `-1` automatic, `0..13` fixed, `14` best of
  5/6, `15` variable per context leaf; wasm converter applies),
  `-C/--modular_colorspace` (native cjxl modular: `-1` automatic, `0` no RCT, `1..41` forced
  RCT; wasm converter applies), `-g/--modular_group_size` (native cjxl modular: `-1`
  automatic, `0..3` `group_size_shift` (`128 << shift`); wasm converter applies),
  `-E/--modular_nb_prev_channels` (native cjxl modular: `-1` default, `0` none, `1` one,
  `2..11` two previous-channel properties; wasm converter applies),
  `--modular_palette_colors` (native cjxl modular: `-1` default, `0` disables the palette,
  `N` caps the palette at N colours; wasm converter applies), `-I/--iterations` (native cjxl
  modular: `-1` automatic, `0` disables the MA tree, `1..100` percent of pixels sampled for
  tree learning; wasm converter applies), `-R/--responsive` (native cjxl modular: `1`
  enables squeeze and default RCT 6, `0` disables, `-1` default; wasm converter applies),
  `--num_reps` (native cjxl: repeats encoding and reports libjxl-style min/second/geomean
  stats; `0` non-quiet prints `JPEGXL_TOOLS_CHECK: stats.Print(num_worker_threads)` and exits
  1, quiet writes 0 bytes and exits 0; wasm converter ignores), `--frame_indexing` (native
  cjxl: starting with `1` appends the single-frame `jxli` box (`OFCi` = codestream header
  length, `TNUM=1`, `TDEN=1000`, `Ti=0`, `Fi=1`); wasm converter ignores),
  `--compress_boxes` (native cjxl + library API: enabled by default, wraps Exif/XMP metadata
  boxes into `brob` boxes via `jxl/native/brotli_shim.c`; `--compress_boxes=0` leaves raw
  boxes; wasm converter ignores), `--brotli_effort` (native cjxl + library API: Brotli effort
  `0..11`, default `9`; negative effort maps to `4` in the Brotli wrapper; wasm converter
  ignores), `--photon_noise_iso`
  (native cjxl + library API: libjxl SimulatePhotonNoise 8x10-bit LUT at start of LfGlobal +
  FLAG_ENABLE_NOISE on VarDCT/modular regular frames (LF/DC frames unflagged); wasm converter
  applies), `--noise` (native cjxl + library API: 0 = disable, 1 = libjxl adaptive noise model
  on VarDCT (modular clears non-photon noise like libjxl); default -1 stays off; wasm converter
  applies), `--modular_lossy_palette` (native cjxl modular: lossy palette with explicit
  colours, explicit delta palette entries (AverageAll predictor 13) and the implicit cube
  palette; wasm converter applies), `-X/--pre-compact` (native cjxl modular: global channel
  palette when distinct sample values are below PERCENT of the nominal range; wasm converter
  applies), `-Y/--post-compact` (native cjxl modular: local (per-group) channel palettes in
  the HF group sections when distinct sample values are below PERCENT of the nominal range;
  wasm converter applies), `--dots` (native cjxl VarDCT: `0` disabled, `1` generate dot
  dictionary, `-1` default off and byte-identical; wasm converter ignores), `--patches`
  (native cjxl VarDCT: `0` disabled, `1` generate patch dictionary, `-1` default off and
  byte-identical; wasm converter ignores), `--disable_perceptual_optimizations` (native cjxl
  VarDCT: original profile and no perceptual heuristics; explicit dots/patches fail with
  `Error.Unsupported`; wasm converter ignores), `--override_bitdepth` (native cjxl VarDCT:
  `0` input bit depth, `32` float32, `1..24` explicit integer depth; other values fail with
  `InvalidBitsPerSample`; wasm converter ignores), `-j/--lossless_jpeg` (B1; native cjxl:
  lossless transcode for baseline and progressive 8-bit 1/3-component JPEG, 4:4:4 / 4:2:2 /
  4:2:0, restarts, multi-group, Exif/XMP/ICC passthrough writes a JPEG-transcode codestream +
  `jbrd`; unsupported classes fall back to pixel encode without `jbrd`; oversized tail_data
  >4,260,096 bytes fails; wasm converter ignores), `--allow_jpeg_reconstruction` (native cjxl:
  1 default stores `jbrd`; 0 keeps the transcode codestream but drops `jbrd`; wasm converter
  ignores), `--jpeg_reconstruction_lfs` (native cjxl: -1 default, 0 disable, 1 enable adaptive
  LF smoothing; wasm converter ignores), `--jpeg_reconstruction_cfl` (native cjxl: 0 disables
  chroma-from-luma for 4:4:4 3-component JPEG, 1/default enables; wasm converter ignores).
- partial: `-d/--distance` (0 = lossless modular; >0 VarDCT lossy, or XYB lossy modular with
  `--modular=1`; the wasm converter
  follows the same rule: empty args/default distance 1.0 -> VarDCT, while the site's default
  encode command passes `-d 0`), `-q/--quality` (mapped
  to distance; 100 = lossless), `-m/--modular` (1 = force modular encoding (lossless at
  `-d 0`, XYB lossy at `-d >0`); 0 = encoder chooses), `-x/--dec-hints` (`-x key=value` supports `color_space`, `icc_pathname`,
  `exif`, `xmp`, `jumbf`, `strip`), `--allow_expert_options` (allows effort 11; native and wasm validation),
  `--buffering` (native cjxl: `-1..3` accepted as a buffering hint; output is always
  buffered; wasm converter ignores), `--streaming_input` (native cjxl: PPM/PGM accepted;
  other inputs print `Warning PPM/PGM streaming decoding failed, trying non-streaming
  mode.` and fall back; input is read in full; wasm converter ignores),
  `--streaming_output` (native cjxl: accepted; output is buffered and byte-identical to the
  default; wasm converter ignores), `--output_mode` (native cjxl: `-1/0/1` write a buffered
  `jxlc` codestream; `2` writes a `jxlp` container with `ftyp` minor 1 and the codestream
  header in the first box; invalid values fail `Setting option id 40 failed.` /
  `EncodeImageJXL() failed.` and exit 1; wasm converter ignores).
- ignored: none. B1 implemented `-j/--lossless_jpeg`, `--allow_jpeg_reconstruction`,
  `--jpeg_reconstruction_lfs` and `--jpeg_reconstruction_cfl`; all seven formerly parsed-only
  options are also implemented: `--dots`, `--patches`,
  `--disable_perceptual_optimizations`, `--override_bitdepth`, `--modular_lossy_palette`,
  `-X/--pre-compact` and `-Y/--post-compact` (see supported above). Native cjxl
  additionally supports VarDCT alpha (a modular extra channel) and keeps Gray/Gray+alpha
  input in Gray colour space; the wasm converter expands grayscale to RGB and encodes RGBA
  VarDCT alpha as a lossless modular extra channel.

**djxl (28):** 25 supported, 3 partial, 0 ignored.
- supported: `-V/--version`, `--quiet`, `-v/--verbose`, `-h/--help`,
  `--bits_per_sample`, `--disable_output`, `--output_extra_channels`, `--output_frames`,
  `--icc_out` (writes output ICC profile, synthesized when needed), `--orig_icc_out` (writes
  original ICC profile), `--background`, `--alpha_blend`, `--print_read_bytes`,
  `--num_reps` (decodes N times, default 1), `--norender_spotcolors` (disables spot-colour
  rendering; native and wasm), `--no_coalescing` (writes one output per layer with libjxl
  names; native and wasm), `--num_threads` (honored: caps decode/render workers; `-1` default, `0` = 1
  worker/no multithreading, `N` = min(N, pool width); the decode status line prints the
  effective count), `--display_nits` (Rec.2408 tone map to peak nits; `0` = off; native and
  wasm), `--color_space` (matrix/TRC and LUT-based ICC transforms (`mft1`/`mft2`/`mft3`/`mAB`/
  `mBA` in `A2B0`/`B2A0`, PCS `XYZ`/`Lab`, including CMYK with `ExtraChannel.Black`); invalid
  description fails with `Failed to parse color space <x>.`; native and wasm), `--allow_partial_files` (native djxl: partial progressive decode; truncated
  non-progressive files still error with `Input file is truncated and there is no preview
  available yet.`; the wasm converter applies it), `-j/--pixels_to_jpeg`
  (native djxl: decodes to pixels and writes a lossy JPEG via `pkg/image.jpeg_encode`,
  baseline 4:4:4, default quality 95; skips the fallback warning; the wasm converter
  ignores it), `-q N/--jpeg_quality=N` (native djxl: JPEG quality 1..100, `0` clamps to
  1, default 95, values above 100 fail with `Encode failed`; implies `--pixels_to_jpeg`; the
  wasm converter ignores it), `--downsampling` (native djxl: libjxl progressive-pass hint
  with full output dimensions and the ds8 DC pause — `DecodeOptions.progressive_downsampling`
  via `Passes.downsampling_target` / `passes_for_downsampling`; the wasm converter maps
  2/4/8 to `downsampling_shift` 1/2/3, 1 and other values = 0), `-J/--reconstruct_jpeg`
  (native djxl: lossless JPEG reconstruction from `jbrd`, byte-identical to libjxl `djxl`
  on the corpus `jbrd` files and on resampled JPEGs; validates that the output is JPEG and that
  `--pixels_to_jpeg`/`--jpeg_quality` are absent, and reports
  `Error: could not decode losslessly to JPEG.` with exit 1 when reconstruction is
  unavailable; the wasm converter ignores it), `--output_format` (png/apng, jpg/jpeg
  (lossless jbrd reconstruction when present), pnm family, pgx, npy, exr, exif/xmp/jumbf;
  EXR is OpenEXR 2.0 scanline with HALF `B,G,R` or `A,B,G,R` channels, `NO_COMPRESSION`,
  header attributes including `dataWindow`/`displayWindow`, `chromaticities` and
  `whiteLuminance`, forced linear `RGB_D65_SRG_Rel_Lin` with
  `Warning: colorspace ignored for EXR output` when `--color_space` conflicts, and RGB
  premultiplied when alpha is unassociated).
- partial: `--use_sjpeg` (accepted;
  `pkg/image` has no sjpeg path, so the normal JPEG encoder is used; the wasm converter
  ignores it), `--preview_out` (writes preview only for `.npy` output), `--metadata_out`
  (JSON for `.npy` output).

JPEG output behavior (native djxl, `.jpg`/`.jpeg`/`--output_format=jpg|jpeg`): without
`-j`/`-q` it tries lossless reconstruction from `jbrd`; on success it prints
the normal `JPEG XL decoder ...` banner, `Reconstructed to JPEG.`, and the libjxl
`Width x Height, N MP/s, N MB/s, N threads.` stats line (MB/s from the reconstructed
JPEG size; `--quiet` suppresses all of this), then writes the original JPEG bytes.
Resampled JPEGs reconstruct at the post-upsampling frame size and are byte-identical to
libjxl `djxl` (`girl-lossless-resampling2.jxl`: 3,823 B JXL generated from
`site/fixtures/girl-lossless.jpg` with `/usr/sbin/cjxl --quiet --resampling=2` →
4,849 B 288×288 JPEG); XYB and Modular codestreams with valid `jbrd` return
`Error.Unsupported` matching libjxl `dec_frame.cc:214-225`, and the non-1/3 component
guard is retained (libjxl `cjxl` itself refuses CMYK JPEG reconstruction). The non-quiet
stats line reports the reconstructed JPEG dimensions (288×288) where libjxl reports the
codestream dimensions (576×576) — cosmetic only, not a reconstruction failure.
Files without `jbrd` print
`Warning: could not decode losslessly to JPEG. Retrying with --pixels_to_jpeg...`
(suppressed by `--quiet`) and fall back to pixel JPEG at quality 95. `-j`/`--pixels_to_jpeg`
skips reconstruction and the warning. `-q N`/`--jpeg_quality=N` implies pixels and sets the
quality. Pixel output is a baseline 4:4:4 JPEG from `pkg/image.jpeg_encode`; alpha and
grayscale inputs are written as valid 3-component RGB JPEGs (the libjxl reference writes
1-component L for grayscale because `pkg/image` has no grayscale mode).
`-J`/`--reconstruct_jpeg` requires lossless reconstruction and fails with
`Error: could not decode losslessly to JPEG.` (exit 1) when `jbrd` is absent or invalid.

`--background` accepts `black`, `white` or `#RRGGBB` (requires `--alpha_blend`).

### 5.3 Option browser interaction

- Collapsed `<details id="cjxl-options">` and `<details id="djxl-options">`; summary shows
  tool name and option count.
- Inside:
  - search input (`type="search"`, placeholder `filter <tool> options`) filters rows live
    (matches name, short flag, syntax, description, status, note, example); matching groups
    open automatically; group counts update; empty groups hide;
  - status count chips (supported / partial / ignored / rejected; the rejected chip is only
    rendered when its count is > 0, and the current cjxl and djxl data has 0 rejected);
  - command builder: base command `./cjxl photo.png photo.jxl` or `./djxl in.jxl out.png`,
    selected count, `Copy Command`, `Reset`, and a live `<pre class="code builder-cmd">`;
  - per-option toggle checkbox, editable value input (disabled until toggled; prefilled with
    the default token), status badge, description, implementation note, full example
    command, and a per-row copy button;
  - groups are nested `<details class="opt-group">` matching the help sections (displayed
    via `OPTION_GROUP_TITLES` in Title Case): cjxl `Basic Options` (6), `Advanced Options`
    (16), `More Advanced Options` (17), `Options For Experimentation / Benchmarking` (12),
    `Modular Mode Options` (10); djxl `Basic Options` (4), `Advanced Options` (10),
    `Options For Experimentation / Benchmarking` (14); suite summary `<tool> Options`.
- Changing a checkbox or value updates the builder command in the next VanJS update and
  flashes `.builder-cmd` (200 ms `cmdFlash`); no interval or loop runs while idle.

## 6. Interfaces, provenance, limits, footer

- `referenceBand()` (`#reference`) groups three closed `<details class="reference-details">`
  blocks so the visible page stays visual-first:
  - `#interfaces-reference` (`Interfaces`): Library/CLI/WASM tabs (`ui.tab`), code panels,
    interface feature grid, djxl flags and metadata box notes.
  - `#provenance-reference` (`Provenance`): provenance wording
    `a Blood implementation of JPEG XL (ISO/IEC 18181), drawing on jxl-rs, libjxl,
    libjxl-tiny and jxltran.`, ISO/Blood/license list, five link buttons.
  - `#limits-reference` (`Limits & Roadmap`): the `LIMITATIONS` cards in one roomy column
    via `.feature-grid.limits-grid` (`grid-template-columns: 1fr`, 14 px gap, 18 px 20 px
    card padding, 14 px / 1.65 text, maroon glass gradient) and the `ROADMAP` list with
    larger gaps/line-height. Interfaces and other feature grids keep the shared
    `.feature-grid` auto-fit layout unchanged.
- Footer (`footerBand()`): `blxl 0.1.0 · Blood 0.0.24 · BSD-3-Clause (JPEG XL Project
  Authors)`, five links and `Back To Top` (instant scroll under reduced motion).

## 7. Motion and accessibility

- **Hero codec canvas** is the one deliberate ambient showcase animation:
  `requestAnimationFrame` loop, `canvas.dataset.frame` and monotonic `canvas.dataset.phase`
  advance while `data-playing="true"`, `#codec-toggle` pauses/resumes, `#codec-step` pauses
  and advances a stage, `#codec-reset` returns to stage 0/frame 0/dwell 0. Stage dwell is a
  separate counter (`stageFrame >= 90`), so stage cycling never resets the visual phase.
  The ANS gel grid is seeded and only swells slowly (no per-frame random bit flipping); the
  scanner draws a fading motion trail behind it, flipping with the sign of its velocity and
  folding at wrap; active-panel border/background/glow weights ease in and out over ~200 ms
  (`updateCodecWeights`, `mixRgba`, `settleCodecVisual`) and stay in sync with the stage
  buttons. `canvas.dataset` exposes `activation`, `scanner-pos`, `scanner-velocity` and
  `scanner-direction`.
- **Indeed-still-make-it-move system (normative):** `MOTION_MS = 180`. `motionEnabled()`
  returns false under `prefers-reduced-motion: reduce`. `animateText(el, target)` tweens
  standalone numbers from 0 to the exact target with cubic ease-out and writes `target`
  verbatim at the end (digit runs inside identifiers such as `RGB_D65_SRG_Per_SRG` are left
  intact); `animateBars(root)` tweens `.bench-bar`, `.bin-bar`, `.heat-lead` widths from 0
  (stagger up to 5 × 16 ms); `animateNumbers(root)` tweens `[data-count]` elements;
  `animateRings(root)` tweens ring strokes; `animateMotion(root)` runs all three, and
  `animateAfterUpdate(target)` opts in after a VanJS DOM update. Bars and numbers animate on
  initial band reveal, benchmark tab/mode/metric switches, corpus cell selection and
  converter updates. Under reduced motion the final values are written immediately.
- **Blood visual language:** layered deep-maroon → crimson → plasma gradients, glossy inner
  highlights, stippled/clotted grain, translucent serum range bands, drip/hatch textures on
  bench bars, heatmap cells (`heat-lead` inner dominance meter), gauges/rings and active
  tabs/buttons. Active states stay ≤ 200 ms (`.18s` ease-out) and reduced motion keeps
  static states.
- **Reduced motion:** under `prefers-reduced-motion: reduce` the canvas does not auto-start,
  draws the phase 0.35 static frame, `data-reduced="true"`, `data-playing="false"`, and the
  button reads `Play`. All `animateText` / `animateBars` / `animateNumbers` / `animateRings`
  calls render final values immediately (no tween), and CSS `@media (prefers-reduced-motion:
  reduce)` disables transitions and reveals all bands immediately.
- **Title Case controls:** every clickable button/tab/chip label is Title Case
  (`Copy Commands`, `Apply & Convert`, `Choose File`, `Back To Top`, `1 Thread`,
  `Max Threads`, `Encode Size`, `Binary Size`, `Report Issue on GitHub`,
  `Run In Converter`, etc.), with no `text-transform: uppercase` on controls. Code/flag tokens
  (`--brob=compress`, `--brotli_effort`, `cjxl_tiny`, `-d DISTANCE`, `target_arch`) keep exact
  casing.
- **Micro-interactions:** all hover/tab/chip/bar transitions are ≤ 200 ms with ease-out
  (`.15s`–`.18s`); band reveals are `.18s`; benchmark bars transition width in `.18s`.
  `heroGlow`/`heroGrid`/`heroRing` remain ambient CSS backdrop animations and are paused
  off-screen via `.hero-paused`.
- **Content safety:** bands reveal with IntersectionObserver; reduced motion adds `.in`
  immediately; the page's DOM is built by VanJS so no script means no content, but no
  animation hides content once revealed.
- **Accessibility:** all interactive visuals are native `<button>`/tabs with
  `aria-label`/`aria-pressed`/`aria-selected` (`codec-stage`, `parity-gauge`, `score-ring`,
  `bench-tab`, `mode-btn`, `heat-cell`, `codec-map-stage`, `blocked-chip`); heat cells carry
  file + winner + exact ratio + runner-up in `aria-label`; `#codec-label`, `#parity-live`
  (`.sr-only`, visually hidden), `#result-live`, `#codec-map-label`, `#size-meter` are
  `aria-live="polite"`. Focus ring is `2px solid var(--text)` offset 2 px. No colour-only
  information. At ≤760 px small interactive controls have a 38 px minimum height.
## 8. Technical architecture

### 8.1 Files

| Path | Role |
|---|---|
| `site/package.blood` | Package `site`, entry `site.main`; deps `jxl` and `blxl` (`.Path`), caps/test_caps `[.Fs, .Env, .Stdio, .Scheduler, .Net]`, batches `site` (`site/main.blood`), `serve` (`site/serve.blood`, `site/serve_impl.blood`) and `tests` (`site/site_tests.blood`, `site/site_crip_tests.blood`), test_dep crip v0.6.0 (`caps: [.Fs]`). |
| `site/serve.blood` | `namespace site.serve`; the single `pub fn main() -> u8` root shim for `blood run site.serve` / `blood build site.serve`, delegating to `site.serve_impl.serve()`. |
| `site/serve_impl.blood` | `namespace site.serve_impl`; Blood static development server (`pub fn serve() -> u8`, root `site/dist`, port `8765`, `--root`/`--port`, HTTP/1.1 GET/HEAD, Content-Type by extension, `Cache-Control: no-store`, log to stderr `METHOD /path STATUS bytes`, `/__blxl_reload` fingerprint, HTML hot-reload injection preserving `scrollY` in `sessionStorage`). |
| `site/main.blood` | Native Blood site generator. Reads `site/*` assets and `site/bench.json`; copies `testdata/` samples; scans `testdata/corpus/{jxl,gb82,gb82-sc}`, copies images + LICENSE into `out/corpus/<suite>/...` and emits `out/corpus.json`; decodes each sample with `jxl.parse_jxl_file` + `jxl.decode_codestream` and writes `samples/<base>.png` via `blxl.png_bytes` / `png_bytes_rgb` / `png_bytes_gray_alpha` / `png_bytes_gray`; writes `.nojekyll` and `codec.wasm`. Exits 1 with an `error: ...` stderr line on failure. |
| `site/bench.json` | Tracked `bench --site-json` export: every benchmark number and command the page shows (see Section 4.5). |
| `site/index.html` | HTML shell: title `blxl: JPEG XL in Blood`, description, stylesheet, module script, hidden `<svg class="stamp-defs" width="0" height="0" aria-hidden="true">` with the four `blxl-stamp-ink`/`-2`/`-3`/`-4` SVG wear filters (`feTurbulence` seed 7/19/31/43 + `feDisplacementMap`, not `display: none`), `<div id="app">`, hidden file input. |
| `site/style.css` | All styling, palette (including Blood CLI parity tokens), inline link colour, painted-red `.stamp` highlight, viscous Blood textures, animation primitives, full-width revealer/preview, win-cell highlight, option suite, single-column Limits & Roadmap, responsive rules. |
| `site/site.js` | VanJS 1.5.2 app + main-thread glue + embedded option data; fetches `./bench.json` and `./corpus.json` at runtime and renders all benchmark/chart/table/sizes/modes/conformance/corpus blocks from them. No codec call and no hardcoded benchmark numbers. |
| `site/codec-worker.js` | Module worker: lazily loads `codec.wasm`, runs `blxl_decode_args_cached`/`blxl_encode_args_cached` with an 8-byte ticket so a status-2 probe is followed by a cached retry (one full codec pass; legacy `blxl_decode`/`blxl_encode` unchanged), measures codec time across probe through result, round-trip decodes encode output after timing, transfers buffers. |
| `site/vendor/van-1.5.2.js` | VanJS 1.5.2 (4,864 B, MIT). |
| `site/site_tests.blood` | Static asset + option-completeness + claims + bench.json/corpus tests. |
| `site/site_crip_tests.blood` | crip fault-injection tests for the generator over `std.sys.MemFs` (valid sample bytes are loaded from `testdata/gradient_lossless.jxl`; seeds `site/bench.json`; checks copied samples, reference PNGs, text outputs and the unavailable `corpus.json`). |
| `jxl_wasm/main.blood` | Wasm ABI (`blxl_decode`, `blxl_decode_args`, `blxl_encode`, `blxl_encode_args`, `blxl_decode_args_cached`, `blxl_encode_args_cached`, `blxl_release_ticket`); the `*_cached` exports preserve a status-2 probe result across the matching retry via an 8-byte ticket; empty encode args use cjxl distance 1.0 VarDCT, `-d 0`/`--modular=1` use modular lossless, legacy `blxl_encode` stays modular lossless. |
| `site/dist/` | Generated (not committed). |

Generated `site/dist` contents (exact):

```
index.html
style.css
site.js
codec-worker.js
bench.json
corpus.json
corpus/jxl/** (184 .jxl images + LICENSE)
corpus/gb82/** (25 .png images + LICENSE)
corpus/gb82-sc/** (10 .png images + LICENSE)
vendor/van-1.5.2.js
vendor/LICENSE
codec.wasm
.nojekyll
samples/gradient_lossless.jxl
samples/gradient_lossless.png
samples/gradient_lossy.jxl
samples/gradient_lossy.png
samples/orientation2_flip_horizontal.jxl
samples/orientation2_flip_horizontal.png
samples/has_permutation.jxl
samples/has_permutation.png
```

When `testdata/corpus` is absent, `corpus/**` is omitted and `corpus.json` contains
`{"source":"imazen/codec-corpus","release":"v1.1.0","available":false,"suites":[...],"images":[]}`.

### 8.2 Generator (`site/main.blood`)

1. Parse `--out DIR` (default `site/dist`), `--codec FILE` (default `bin/codec.wasm`) and
   `--bench FILE` (default `site/bench.json`), in that order; unknown flags/args are ignored.
2. Read `site/index.html`, `site/style.css`, `site/site.js`, `site/codec-worker.js`,
   `site/vendor/van-1.5.2.js`, `site/vendor/LICENSE`; error + exit 1 on failure. Check the
   bench path with `std.sys.Fs.exists(bench_path)`: if present read it (error + exit 1 on
   read failure); if missing, do **not** fail and do **not** write `<out>/bench.json` —
   print `note: bench data not found at <bench_path>; site will show benchmark data
   unavailable` to stderr and continue with exit 0.
3. Remove and recreate `out_dir` and `out_dir/vendor`.
4. Write the assets (`index.html`, `style.css`, `site.js`, `codec-worker.js`,
   `vendor/van-1.5.2.js`, `vendor/LICENSE`), `bench.json` only when the bench file existed,
   `.nojekyll`, and for each of the four samples: copy the `.jxl` and write the native
   reference `.png` (same base name).
5. Scan `testdata/corpus/{jxl,gb82,gb82-sc}`: copy every image (`.jxl`, `.png`, `.jpg`,
   `.jpeg`, `.webp`) and each suite's `LICENSE` to `out_dir/corpus/<suite>/...`, parse
   dimensions (JXL header or PNG IHDR), and write `out_dir/corpus.json`. Skip `archives/`,
   `.gitignore`, `README.md`, `generate_references.sh`. A missing corpus prints a note and
   writes `corpus.json` with `"available":false`.
6. Read `--codec FILE` and write `out_dir/codec.wasm`.
7. Print `wrote site to <out> (codec <out>/codec.wasm)` to stderr; exit 0. The generator never
   runs benchmarks: `site/bench.json` is produced separately by
   `./bin/bench --site-json site/bench.json --runs 20 --warmup 3 --threads both` (or
   `./bin/bench --site-json site/dist/bench.json ...` after a build to iterate on served
   data without rebuilding; note `site.main` recreates `<out>`).
8. `main()` provides `std.tasks.PoolTasks`; `reference_png` requires `std.tasks.Tasks`;
   errors use `eprint_line` (`write_err_bytes_no_sigpipe(...) ?? ()`) so stderr faults do
   not change the exit code. All catches print `std.sys.IoKind.message(kind)` or
   `jxl.Error.message(e)`.

### 8.3 Worker protocol (`site/codec-worker.js`)

```
// request:   { id, op: 'decode'|'encode', fileName, bytes, args }   bytes transferred
// decode ok: { id, ok: true, kind: 1, width, height, channels, samples, elapsedMs }
// encode ok: { id, ok: true, kind: 2, width, height, channels, source,
//                decodedWidth, decodedHeight, decodedChannels, output, decoded, elapsedMs }
// error:     { id, ok: false, kind: 0, error, cliError? }
```

- Every encode/decode job goes through the option-aware cached exports:
  `blxl_decode_args_cached(inPtr, inLen, argPtr, argLen, ticketPtr, 8, outPtr, outSize)` and
  `blxl_encode_args_cached(inPtr, inSize, argPtr, argLen, ticketPtr, 8, outPtr, outSize)`.
  `args` is the UTF-8 active CLI command line (`ui.activeDecodeCommand` /
  `ui.activeEncodeCommand`; empty or filename-only args are the defaults). The worker
  allocates the args bytes and an 8-byte zeroed ticket in wasm memory, releases the ticket
  (`blxl_release_ticket(ticketPtr, 8)`) and frees both after every call.
  The cached ABI keeps exactly the plain exports' output layout and status-2 probe semantics:
  the probe computes the full result, writes `status=2` plus the required sizes, stores the
  result in a `std.hot` box keyed by op + input FNV-1a hash/length + exact args bytes, and
  writes the box handle into the ticket; the matching retry consumes the box once and copies
  the stored 16-byte header + payload into `out` without rerunning the codec. A retry with a
  different op, input or args discards the entry and runs the codec normally. The plain
  `blxl_decode`, `blxl_decode_args`, `blxl_encode` and `blxl_encode_args` exports keep
  recomputing on every call with unchanged status-2 semantics.
  `ticket` is a caller-allocated 8-byte little-endian handle buffer, zeroed before the first
  call; a ticket shorter than 8 bytes disables caching but keeps the result correct.
- Decode: copy input, call `blxl_decode_args_cached` with a 16-byte header; if `rc == 0 &&
  status == 2`, read `w`,`h`,`c` and reallocate `16 + w*h*c` (a status-2 CLI error probe has
  height/channels 0, so the message length in field 4 is used instead), then call
  `blxl_decode_args_cached` again with the same input, args and ticket so the cached probe
  result is copied out; no size limit.
  Downsampling (`--downsampling=2|4|8`) really changes the output dimensions (2/4/8 map to
  `downsampling_shift` 1/2/3; 1 and other values map to 0), and
  `--norender_spotcolors` sets `DecodeOptions.render_spotcolors` to false in the wasm
  decoder (same flag supported by native `djxl`); the spot-color conformance fixture
  (`testcases/spot/input.jxl`) decodes to `decoded 600 × 400 (6 channels)` with both, and
  the default vs `--norender_spotcolors` decoded pixels differ (FNV-1a digests differ, max
  Δ 255). `--color_space` and `--display_nits` are wired in `blxl_decode_args`; invalid
  `--color_space` returns status 3 with `Failed to parse color space <x>.`; `--allow_partial_files`
  and `--no_coalescing` are wired in `blxl_decode_args` too.
- Encode: `readPixels()` first tries WebCodecs `ImageDecoder` + `VideoFrame.copyTo(pixels, { format: 'RGBA' })`
  (`readPixelsExact()`, with magic-byte type sniffing) so the encoder receives the exact
  source pixels with no canvas color-management rounding. It copies the CODED frame
  dimensions (`frame.codedWidth`, `frame.codedHeight`) and calls
  `orientRgba(pixels, width, height, frame.rotation, frame.flip)` to apply the frame's
  clockwise rotation (0/90/180/270) and horizontal flip before returning display-oriented
  pixels. `displayWidth` / `displayHeight` are never used. If `ImageDecoder` is unavailable
  or fails it falls back to `createImageBitmap(blob, { colorSpaceConversion: 'none' })`
  (then plain `createImageBitmap(blob)` if the options are rejected) drawn into
  `new OffscreenCanvas(width, height, { colorSpace: 'srgb' })` (then plain
  `new OffscreenCanvas(width, height)`) with `getContext('2d', { colorSpace: 'srgb',
  willReadFrequently: true })` (then plain `getContext('2d')`). Channel count 4 if any
  alpha != 255 else 3; build `width, height, channels` + samples; call
  `blxl_encode_args_cached`; on `rc == 0 && status == 2` reallocate from `16 + header[4]`
  and call `blxl_encode_args_cached` again with the same ticket so the probe result is
  copied out.
  The reply also carries `source` (the exact RGBA pixels that were encoded) for the live
  gauge. `--container=1` produces an ISOBMFF container, default/`--container=0` a bare
  codestream. Empty args use cjxl's default distance 1.0 and therefore encode VarDCT
  lossy; the site's default command is `./cjxl photo.png photo.jxl -d 0`, and `-d 0`,
  `--modular=1` or `--quality=100` encode modular lossless. Grayscale input is expanded to
  RGB for VarDCT.
  RGBA input with VarDCT writes the alpha channel as a modular extra channel (lossless by
  default, matching native cjxl's `--alpha_distance=0`); the decoded image has 4 channels
  and the RGB pixels match the same image encoded without alpha. The legacy
  `blxl_encode` export stays modular lossless. The wasm encoder applies the single-output
  cjxl options listed in the `jxl_wasm/main.blood` header (including `--codestream_level`
  and `--premultiply`); multi-output and metadata flags remain parsed and ignored. After timing and freeing buffers, decode the
  produced codestream back through the wasm decoder with default options (`const roundtrip
  = decode(ex, output, '')`); a failed round-trip returns `the encoder could not encode this
  image`. `elapsedMs` spans the first `blxl_encode_args_cached` call through the call that
  produced the result (the cached retry, not just the cheap copy). With `-d 0`,
  uploading an opaque PNG through the site and decoding the produced JXL with `./bin/blxl
  decode` is pixel-exact (max diff 0); with the default VarDCT command the gauge reports
  lossy differences (`max Δ > 0`).
- Status 3 (CLI/option error): header field 4 is the message byte length and the UTF-8
  message is in the payload at offset 16. The worker replies
  `{ id, ok: false, kind: 0, error: message, cliError: true }`; `site.js` throws it as
  `KnownError` and shows the exact Blood message in `#status` and the `.preview-error`
  banner — never swallowed.
- No 1024 size cap, no "too large" rejection, no `surface.wasm`.

### 8.4 Build and test commands

```sh
blood check
BLOOD_NO_VERDICT_CACHE=1 blood test
bandage
blood lint cli jxl blxl djxl cjxl jxltran cjxl_tiny tools jxl_wasm site bench
export BLOOD_WASM_LD="$(rustc --print sysroot)/lib/rustlib/x86_64-unknown-linux-gnu/bin/gcc-ld/wasm-ld"
blood build jxl_wasm.root --target wasm32-unknown-unknown --emit cdylib -o ./bin/codec.wasm
./bin/bench --site-json site/bench.json --runs 20 --warmup 3 --threads both
blood run site.main -- --codec ./bin/codec.wasm --out site/dist
# fast iteration: write updated bench data directly into the served dist (no site rebuild;
# site.main recreates site/dist, so do this after site.main)
./bin/bench --site-json site/dist/bench.json --runs 20 --warmup 3 --threads both
# or pick another bench export (default is site/bench.json; missing prints a note and skips)
blood run site.main -- --codec ./bin/codec.wasm --out site/dist --bench site/bench.json
# dev server (Blood, hot reload preserving scrollY)
blood run site.serve -- --root site/dist --port 8765
# or build the binary
blood build site.serve -o ./bin/blxl-serve
./bin/blxl-serve --root site/dist --port 8765
```

### 8.5 Tests (`site/site_tests.blood`)

- `site shell loads the vendored VanJS module`: index.html shell, accept attribute, no
  static canvas in index.html/surface.wasm/host.js (the hero canvas is created by `site.js`),
  and the hidden `.stamp-defs` SVG with the four
  `blxl-stamp-ink`/`-2`/`-3`/`-4` filter ids, `feTurbulence` and `feDisplacementMap`.
- `stylesheet uses the Blood ink palette, revealer and motion primitives`: palette tokens,
  no Catppuccin, responsive breakpoints, reduced-motion query, revealer/option/keyframe
  classes, global link rules (`a { color: var(--accent-ink); text-decoration: none; }`,
  `a:hover` to `--white` with underline), `.btn:hover`/`.btn.primary:hover` keeping button
  colours and no underline, `.stamp-defs`, `.stamp` with the four `:nth-of-type` ink
  variants and `.stamp::before` (`background: var(--accent); filter: var(--stamp-ink);`),
  full-width preview rules (no `.preview-img.small`, no `max-width: 420px`, no
  `max-height: 300px`, `.reveal-stage` `width: 100%`), `.data-table td.win` / `.win-mark` /
  `.corpus-link` / `.bench-unavailable`; no `.converter-top` / `.converter-left`; the
  combined card rules (`.dropzone.has-preview`, `.preview-toolbar`, `.preview-frame`,
  `.preview-empty`); hero chips/wins rules (`.hero-tools`, `.hero-tool`, `.hero-wins`,
  `.win-stat`, `.stat-note`); semantic tokens (`--good: #3fb950`, `--good-ink: #7ee787`,
  `--warn: #d29922`, `--warn-ink: #e3b341`, `--bad: #f85149`, `--bad-ink: #ff7b72`,
  `--good-bg`, `--warn-bg`, `--bad-bg`, `--lang-blood: #dc1f3a`, `--lang-cpp: #f34b7d`,
  `--lang-rust: #dea584`,
  `--tool-blxl: #dc1f3a`, `--tool-djxl: #f34b7d`, `--tool-jxlrs: #dea584`,
  `--tool-cjxl: #f34b7d`, `--tool-jxltran: #f34b7d`, `--tool-tiny: #f34b7d`,
  `--tool-lib: #f34b7d`, `--tool-wasm: #dc1f3a`,
  `--tool-ref: #f34b7d` and `.lang-blood`/`.lang-cpp`/`.lang-rust` classes); the gauge rules
  (`.preview-gauge`, `.preview-gauge-loading`, `.gauge-row`, `.gauge-label`,
  `.gauge-value`, `.gauge-value.good/warn/bad/muted`, `.gauge-note`; absence of
  `.gauge-refs`, `.gauge-ref`, `.gauge-ref-label`, `.gauge-ratio`); `.tok-good`/`.tok-bad`/`.tok-warn`/`.tok-muted`/`.tok-cmd`;
  `.status-pill`/`.pill-pass`/`.pill-fail`/`.pill-skip`/`.conf-pass`/`.conf-fail`/
  `.conf-skip`/`.conf-over`/`.conf-ok`; absence of `.win-blxl`/`.win-djxl`/`.win-jxlrs`/
  `.win-cjxl`/`.win-ref` and of `.rss-blxl`… rules; presence of
  `th.tool-blxl/djxl/jxlrs/cjxl/tiny` and
  `.name.tool-blxl/djxl/jxlrs/cjxl/tiny`;
  `.hero-tool.hero-blood`; `.bar-blxl`/`.bar-djxl`/`.bar-jxlrs`/
  `.bar-cjxl`/`.bar-ref`;
  `.mem-list`/`.mem-bar`/`.rss-cell`/`.rss-win`/
  `.rss-mark`; `.bench-sizes`/`.sizes-table`/`.size-kind`/`.size-ours`/`.size-ref`/
  `.size-kib`/`.size-bin-name`/`.size-ratio`/`.size-ratio-bad`/`.size-ratio-good`/
  `.size-totals`; absence of `.size-bar`/`.size-other`; loading/native classes
  (`.preview-frame-loading`, `.preview-loading`, `.preview-spinner`, `preview-spin`,
  `.preview-loading-label`, `.preview-progress`, `.preview-progress-bar`, `preview-sweep`,
  `.preview-phases`, `.preview-phase.active`, `.render-badge`, `.render-badge.native`,
  `.render-badge.canvas`, `.preview-canvas`).
- `page uses VanJS state and keeps codec calls in the worker`: import, state/derive, worker
  creation/message, exact status strings, preview strings, fetches `./bench.json` and
  `./corpus.json`, `benchmark data unavailable`, `winIndex`/`winFlags`/`winCell`,
  corpus browser ids/classes, the hero pitch line
  `p({ class: 'pitch' }, 'a ', span({ class: 'stamp' }, 'JPEG XL'), ' codec written in ', span({ class: 'stamp' }, 'Blood'), '.'),`
  with exactly two `span({ class: 'stamp' }, ...)` stamps and the exact text tokens
  `a `, ` codec written in `, `.`, the combined converter helpers/classes (`emptyPreview`,
  `previewCard`, `loadingCard`, `loadingLabel`, `loadingPhase`, `preview-toolbar`,
  `preview-dims`, `preview-loading`, `preview-progress`, `preview-phase`, `reading image…`,
  `reading codestream…`, `decoding…`, `encoding…`, `rendering preview…`,
  `rendering pixels…`, `data-loading-kind`, `data-loading-direction`, `preview-flow`,
  `flow-node`, `spinner-encode`, `spinner-decode`, no `converter-top`/`converter-left`),
  native-JXL detection/canvas helpers (`probeJxlSupport`, `JXL_PROBE_DATA_URL`,
  `data:image/jxl;base64,`, `render: native JXL`, `render: canvas`, `data-jxl-native`,
  `samplesToCanvas`, `fillSamples`, `preview-canvas`, 1/2/3/4 channels), the visual
  redesign helpers (`heroCodec`, `createCanvas`, `drawCodecCanvas`, `syncCodecUi`,
  `toggleCodecAnimation`, `selectCodecStage`, `stepCodecAnimation`, `resetCodecAnimation`,
  `initCodecVisual`, `CODEC_STAGES` with the four source/blocks/bitstream/pixels notes,
  `parityBand`, `parityGauge`, `parityNote`, `resultRing`,
  `benchCockpit`, `encodeSizeChart`, `binarySizeChart`, `corpusHeatmap`, `corpusDetail`,
  `codecBand`, `codecMap`, `referenceBand`, counted state
  transitions for bench tabs/mode/heatmap selection/filter/parity/result/codec map/blocked),
  `corpusWinnerCounts`, `countToolWins`, `toolRssFlags`, the colour
  helpers/classes (`toneLine`, `tokenTone`, `statusPanel`, `conformanceStatus`,
  `pill-pass`/`pill-fail`/`pill-skip`, `conf-over`/`conf-ok`), the metric-separated table
  helpers (`benchTable`, `benchMemoryTable`, `corpusTable`, `encodeTable`,
  `encodeMemoryTable`, `encodeSizeTable`, `pairSpeedTable`, `pairMemoryTable`,
  `pairSizeTable`, `input bytes`, no `pairTable`), the sizes matrix (`SIZE_PRODUCERS`,
  `SIZE_MATRIX`, `sizeMatrixCell`, `SIZE_BIN_LABEL`, `sizeBinLabel`, the 4 producer labels,
  all 11 binary labels, blank caption, blxl combined-CLI caption, separate-reference caption,
  totals label), the raw sizes panel (`sizesLines` pairing and skipping duplicate references),
  the decode/encode registries (`DECODE_TOOLS`, `ENCODE_TOOLS`, `NULL_CELL
  = '—'`, `NULL_CELL_TITLE`), the live gauge helpers (`previewGauge`, `updateEncodeGauge`,
  `updateDecodeGauge`,
  `maxChannelDiff`, `qualityText`, `formatParityGap`, `PARITY_THRESHOLD`,
  `encodeMode`, `decodeAdjustment`, `formatExpectedDifference`, `commandTokens`,
  `flagNumeric`, `jobState.lastCommand`,
  `PARITY_THRESHOLD_LABEL`, `NATIVE_RENDER_TOLERANCE`,
  `checkNativePreview`, `nativeRenderCompare`, `decodeImageExact`, `sniffImageType`,
  `lossless ✓ · max Δ 0 · 0 pixels differ`, `pixels differ · PSNR`, `vs original `,
  `vs native JXL render`, `vs bundled libjxl reference PNG`, `no reference available`,
  `parity gap: max Δ`, `normalized`, `threshold 6.1e-5: PASS`, `threshold 6.1e-5: FAIL`,
  `no reference available · threshold 6.1e-5: not checked`, absence of
  `gaugeCompareBlock`, `findBenchRow`, `gauge-ref`, `corpus median`, `featured row`,
  `live vs ` and `benchmark data unavailable; showing live speed only.`, plus
  `render: canvas (native JXL mismatch)`, `render: canvas (native JXL unavailable)`), the
  memory/sizes helpers
  (`benchMemoryChart`, `benchSizesBlock`, `fmtKib`, `peak memory (RSS, MiB)`, `rss-win`,
  `rss-mark`, `size-ours`, `size-ref`, `size-ratio-bad`, `size-ratio-good`), no
  `benchThreads` and no thread-selection tab labels, no
  `win-blxl`/`win-djxl`/`win-jxlrs`/`win-cjxl`/`win-ref`, no old hardcoded benchmark
  numbers (`33.54 ms`, `28.849 MP/s`, `const BENCHMARKS`, `picked=402`, `no findings in
  111 files`, `pool uses BLOOD_THREADS`), no codec identifiers in `site.js`, no
  `setInterval`, `requestAnimationFrame` present for the hero canvas, no size-limit strings.
- `page has the draggable before/after revealer and motion hooks`: revealer function,
  slider role/ARIA, clipPath updates, pointer and keyboard handling, **no** range input
  (`type: 'range'`, `reveal-range`, `reveal-controls` absent), `return div({ class:
  'revealer' }, stage)`, motion hooks, labels, full-width aspect-ratio stage with no
  `dispW` / `previewSmall`.
- `codec worker measures around the codec call, round-trips and sets no size limits`:
  exact timing snippets, round-trip decode fields, error strings, no 1024/too large;
  exact source pixels via `sniffImageType` / `readPixelsExact` / `new ImageDecoder({ data:
  bytes, type })` / `copyTo(pixels, { format: 'RGBA' })`, the `createImageBitmap(blob, {
  colorSpaceConversion: 'none' })` + `new OffscreenCanvas(width, height, { colorSpace:
  'srgb' })` fallback and `source` returned in the encode reply.
- `vendored VanJS is the single-file MIT ES module`.
- `every cjxl and djxl help option is present in the site option data`: the option
  completeness contract in Section 5.1 (50 cjxl + 28 djxl captured lines; 89 records).
- `site title and CLI parity percentages are up front`: exact `<title>blxl: JPEG XL in
  Blood</title>`, `CLI_PARITY_FIXED` (only `jxltran` and `cjxl_tiny`), `djxl`/`cjxl` counts
  computed from `CJXL_OPTIONS`/`DJXL_OPTIONS`, `parity = e.supported` and
  `parityPercent` rounding, `parityDetailLabel` partial/ignored detail strings, `parityNote`
  trimmed one-line notes (djxl .npy + `--use_sjpeg` blocked on Blood; cjxl
  `${partial} partial`; jxltran
  `all options implemented, including --brob=compress`; cjxl_tiny `100% = 1/1: only -d
  DISTANCE`), absence of the old long
  `Partial 9:` / `Partial: --output_format` paragraphs, `parityBand`/`parityGauge`
  markup (`data-tool`, `data-parity`, `data-fully-supported`, `#parity-gauges`,
  `#parity-live`, `.gauge-ring`, `.gauge-ring-fg`), new CSS classes
  (`.parity-grid`, `.parity-gauge`, `.score-grid`, `.score-ring`, `.heatmap`, `.heat-cell`,
  `.heat-blxl`, `.heat-jxl_cli`, `.bench-cockpit`, `.bench-tab`, `.mode-btn`, `.bin-chart`,
  `.bin-donut`, `.codec-canvas`, `.codec-map`, `.codec-map-stage`, `.size-meter`,
  `.reference-details`), the README four-row parity table (short Details cells, blocked vs
  not implemented yet, cjxl_tiny 100% = 1/1 explanation), no `blxl` parity row, and the
  README disclaimer that `blxl` is the combined CLI.
- `converter flag selectors cover the wasm-applied flags`: default encode/decode commands,
  the `WASM_ENCODE_FLAGS` / `WASM_DECODE_FLAGS` UI control lists (the ABI forwards more, see `jxl_wasm/main.blood`), all eleven control ids and
  defaults, command-builder tokens, distance/quality mutual exclusion, debounced auto-rerun,
  `Apply & Convert`, caption text and the flag CSS classes.
- `parity FAIL renders a prefilled GitHub issue report button`: `URL_ISSUE_NEW`, title and
  body fields, `encodeURIComponent` URL construction, button id/class/text, `passed`
  gating, gauge update call sites, `ui.issueUrl.val = ''` clears, and `.report-issue` CSS.
- `site claims are current: provenance, benchmarks, gates and limits`: provenance wording,
  absence of the old benchmark numbers in `site.js`, current gates (`picked=852`, `no
  findings in 210 files`, `2.1% duplicated, 69 suppressed`, `bandage complexity → no findings
  in 210 files · 8 suppressed`, `ok: 0 lint findings`, lint list with `cli` and `jxltran
  cjxl_tiny`), negative assertions for `picked=847`, `picked=828`, `no findings in 202 files`,
  `2.1% duplicated, 67 suppressed`, `picked=794`, `executed=794`, `passed=794`,
  `no findings in 192 files`, `2.2% duplicated, 66 suppressed`,
  `bandage complexity → no findings in 192 files · 8 suppressed`, `picked=791`,
  `executed=791`, `passed=791`,
  `no findings in 191 files`, `bandage complexity → no findings in 191 files · 8 suppressed`,
  `const VERIFIED_TEST_COUNT = 791`, `picked=790`, `executed=790`, `passed=790`,
  `const VERIFIED_TEST_COUNT = 790`, `picked=789`, `executed=789`, `passed=789`,
  `picked=771`, `executed=771`, `passed=771`,
  `no findings in 187 files`, `2.2% duplicated, 65 suppressed`, `const VERIFIED_TEST_COUNT =
  771`, `picked=764`, `executed=764`, `passed=764`,
  `no findings in 186 files`, `2.1% duplicated, 63 suppressed`, `picked=751`, `executed=751`,
  `passed=751`, `no findings in 185 files`, `2.0% duplicated, 60 suppressed`,
  `2.0% duplicated`, `const VERIFIED_TEST_COUNT = 764`, `const VERIFIED_TEST_COUNT = 751`,
  `picked=743`, `picked=736`, `no findings in 184 files`,
  `2.0% duplicated, 61 suppressed`, `picked=670` and `no findings in 175 files`,
  `--num_threads is honored by djxl and cjxl`, and sa-4 features. It also
  asserts the upfront `blockedBand()` (`blocked`/`BLOCKED ON BLOOD`, mounted between
  `hero()` and `converterBand()`, title `Blocked On Blood (0.0.24)`, one item with the
  target-arch facts, Blood issue URLs `#270` and `#3049`, the matching `LIMITATIONS` entry and the new
  `ROADMAP` items), the current hero badges/caveat, both `within 6.1e-5` tiles as `120 / 120`, the
  VarDCT encoder facts/callout (`modular + VarDCT`, `libjxl-tiny-derived`, native cjxl alpha
  and Gray/Gray+alpha, wasm converter writes RGBA VarDCT alpha, progressive AC/DC and
  center-first group order), the new encoder facts
  (input formats, modular LZ77 encoding, `ICC / Exif / XMP / JUMBF (CLI and library API)`, `-x color_space /
  icc_pathname / exif / xmp / jumbf / strip`, `EncodeOptions` G20 options), the new
  limitations/roadmap strings, the decoder gap list, encoder/decoder limits, the
  G18/G4/G19 feature strings (`CMS colour transforms, Rec.2408 tone mapping`, `partial
  decode`, `decode_codestream16`, `decode_codestream_frames_f32`,
  `decode_codestream_f32_partial`, `decode_codestream_f32_with_callback`, `streaming Decoder
  (BOX/BOX_COMPLETE/FRAME_PROGRESSION/JPEG_RECONSTRUCTION events, box getters)`,
  `File.has_box`), and the updated cjxl/djxl option statuses (`0 = lossless modular; >0
  VarDCT lossy`, `1 = force modular encoding (lossless at -d 0, XYB lossy at -d >0); 0 =
  encoder chooses`, all seven formerly parsed-only options (`--dots`, `--patches`,
  `--disable_perceptual_optimizations`, `--override_bitdepth`, `--modular_lossy_palette`,
  `--pre-compact`, `--post-compact`) supported with no rejected options, `-x` partial,
  `--alpha_distance`/`--keep_invisible`/`--ec_resampling`/`--upsampling_mode` supported,
  modular tuning `--modular_predictor`/`--modular_colorspace`/`--modular_group_size`/
  `--modular_nb_prev_channels`/`--modular_palette_colors`/`--iterations`/`--responsive`
  supported, `--buffering`/`--streaming_input`/`--streaming_output`/`--output_mode`
  partial, `--num_reps`/`--frame_indexing` supported, `--num_reps`,
  `--norender_spotcolors`, `--no_coalescing`, ICC notes, `--color_space`/`--display_nits`/
  `--allow_partial_files` supported, `--downsampling` supported, `--codestream_level`/
  `--premultiply` supported, `--effort`/`--strip_alpha`/`--intensity_target`/`--resampling`/
  `--already_downsampled`/`--epf`/`--gaborish`/`--faster_decoding` supported,
  `--progressive`/`--progressive_ac`/`--qprogressive_ac`/`--progressive_dc`/
  `--group_order`/`--center_x`/`--center_y` supported, `--compress_boxes`/`--brotli_effort`
  supported, `--lossless_jpeg`/`--allow_jpeg_reconstruction`/`--jpeg_reconstruction_lfs`/
  `--jpeg_reconstruction_cfl` supported (B1; no ignored cjxl options), `-j`/
  `--pixels_to_jpeg` and `-q`/`--jpeg_quality` supported, `-J`/`--reconstruct_jpeg`
  supported, `--use_sjpeg` partial, `--output_format` supported with note
  `png/apng, jpg/jpeg (lossless jbrd reconstruction when present), pnm family, pgx, npy,
  exr, exif/xmp/jumbf` and EXR details in the decoder feature copy, no `exr rejected`, no
  `parsed; JPEG output unsupported` / `parsed; JPEG reconstruction not implemented` notes,
  and status totals 77 supported / 12 partial / 0 ignored). It also asserts `statusEncoded`
  returns `encoded ${width} × ${height}`
  (no `lossless` suffix) and rejects the superseded gate counts (including `picked=661`,
  `picked=630`,
  `picked=649`, `picked=657`, `22 supported`, `6 partial`, `picked=627`, `no findings in 168 files`, `no
  findings in 170 files`, `1.5% duplicated, 37 suppressed`, `1.9% duplicated, 55 suppressed`, `2.0%
  duplicated`, `0.8% duplicated, 29 suppressed`), stale wasm-lossless caveats, rejected
  level-4 notes, old ICC
  notes, old partial/streaming gap text, the superseded `post-parity performance regression`
  / `Post-parity decode regression is still open` / `JPEG reconstruction/output` strings and
  encoder callout text.
- The converter/JPEG tests also assert language naming (`Blood · blxl`, `C++ · libjxl`,
  `Rust · jxl-rs`, `C++ · libjxl-tiny`, no `Rust (Tiny)` / `Rust · libjxl-tiny`), the
  option-aware ABI constants (`ABI_DECODE_ARGS`, `ABI_ENCODE_ARGS`), the editable command
  (`builder-cmd-input`, `Run In Converter`, `preview-command`, `preview-error`,
  `preview-hint`), `setActiveCommand` / `activeCommandLine` / `runActiveCommand`, the
  `--downsampling` note (`native djxl: libjxl progressive-pass hint (full output dimensions;
  ds8 DC pause)`, `wasm converter maps 2/4/8 to downsampling_shift 1/2/3`), and the worker's
  `blxl_decode_args_cached` / `blxl_encode_args_cached` calls, ticket allocation/release,
  single span timing (`t0` before the first call, `t1` after the result call),
  `textEncoder.encode(args)`, status-3 handling and absence of legacy direct calls
  (`ex.blxl_decode(`, `ex.blxl_encode(`).
- `tracked bench.json carries every benchmark section and real images only`: schema,
  metadata, `tools`, `decode`, `corpus`, `encode`, `tiny`, `transcode`, `sizes`,
  `conformance` + summary; the four photographic files; no `gradient_lossy.jxl` /
  `gradient_lossless.jxl`; at least 194 `"suite":"jxl","name":` rows (10 featured + 184
  corpus).
- `generator copies the HTML, VanJS, worker, codec and native reference assets`: generator
  paths/strings including `site/bench.json`, `corpus.json`, `CORPUS_SUITES` (`gb82`,
  `gb82-sc`), `testdata/corpus`, `write_corpus`, `scan_corpus_suite`,
  `corpus_image_dimensions`, `LICENSE`, absence of `archives`/`.gitignore`; reference PNG
  helpers, jxl/blxl deps and Scheduler.
- New focused tests added by the website tweak pass: `motion helpers animate bars and
  numbers and honor reduced motion`; `clickable controls use Title Case and parity uses
  Blood colours`; `hero codec pipeline steadies ANS, trails the scanner and eases panels`;
  `converter orders image before flags and shares one stats system`; `results rings fit
  their text and conformance match is 38/38`; `corpus totals and compression compare
  compute from bench.json`; `encode mode and decode adjustments avoid false parity
  failures`. Total site tests: 20.
- `site_crip_tests.blood` (3 tests) attacks the generator's `std.sys.Fs` and
  `std.sys.Stdio` over `std.sys.MemFs`, seeding valid `gradient_lossless.jxl` bytes and
  `site/bench.json` to exercise the native reference PNG path; success checks exact text
  outputs, copied sample bytes, PNG signatures, and the unavailable `corpus.json`
  (`"available":false`); stale files are removed; errors are clean exit 1 with stderr.
  The third test runs with `--bench site/custom-bench.json` and no bench file: it asserts
  exit 0, the `note: bench data not found at ...` stderr line, no `site/dist/bench.json`,
  and that seeding the custom file makes the next run copy it to `site/dist/bench.json`.
- `bench/bench_tests.blood` covers `--site-json` parsing, `winner2`/`winner3`, `tool_json`,
  `corpus_tool_json`, `tools_json`, `site_mode_key`, `corpus_relative` and
  `site_document_json` root/field shape.

### 8.6 Dev server (`site/serve.blood`, `site/serve_impl.blood`)

- `blood run site.serve -- --root site/dist --port 8765` or
  `blood build site.serve -o ./bin/blxl-serve` then
  `./bin/blxl-serve --root site/dist --port 8765`.
- Defaults: root `site/dist`, port `8765`, bind address `127.0.0.1`; `--root DIR` and
  `--port N` override (invalid port prints an error and exits 2).
- HTTP/1.1, one request per connection, `Connection: close`, `Content-Length`,
  `Cache-Control: no-store`. GET and HEAD are supported; any other method gets
  `405 Method Not Allowed` (`method not allowed\n`). Missing files get
  `404 Not Found` (`not found\n`); there is no directory listing. Content-Type comes from
  `std.mime.from_path` (fallback `application/octet-stream`).
- `/` and directory paths map to `index.html`; query strings/fragments are stripped; paths
  containing `..`, `\` or NUL are rejected with 404 (traversal is blocked before reading).
- `GET /__blxl_reload` returns a plain-text 64-bit FNV-1a fingerprint token
  (16 lowercase hex digits) computed over every entry under the served root from relative
  path, byte length and modification time in nanoseconds. It is never request-logged.
- HTML responses get an inline `<script>` injected before `</body>` (or appended if absent).
  The script polls `/__blxl_reload` every 500 ms with `cache: 'no-store'`; when the token
  changes it saves `String(window.scrollY)` under `sessionStorage` key `__blxl_reload_scroll`,
  reloads the page, and after reload restores the saved position immediately and on the next
  animation frames with `window.scrollTo(0, y)` (then removes the key). The token is embedded
  with `std.json.encode` so it is safe as a JS string literal.
- Every non-reload request logs one stderr line: `METHOD /path STATUS bytes` (query stripped,
  status numeric, e.g. `GET / 200 1907`, `GET /missing 404 10`, `POST / 405 19`).
- Startup logs `serving <root> at http://127.0.0.1:<port>/ (hot reload enabled)` and the
  listener is closed via `defer` if the function exits.

### 8.7 Performance budgets

Measured asset byte sizes (final build):
`index.html` 1,907 B, `style.css` 110,328 B, `site.js` 273,339 B, `codec-worker.js`
14,529 B, `vendor/van-1.5.2.js` 4,864 B → 404,967 B (~395.5 KiB) of code;
`bench.json` 164,875 B (corpus rows now carry RSS fields),
`corpus.json` 31,331 B with the full corpus (268 B when
`testdata/corpus` is absent), `codec.wasm` 2,932,387 B (lazy-loaded in the worker only).
The page fetches `bench.json` and `corpus.json` at mount; no UI wasm and no codec call on
the main thread. One worker and one wasm instance for the page lifetime; object URLs are
revoked; one conversion is in flight at a time. Zero network requests for user file data;
only local static assets are requested.

## 9. Acceptance criteria

### Build/artifacts

- A1. `blood check` → `ok: check`.
- A2. `BLOOD_NO_VERDICT_CACHE=1 blood test` → all pass, `ok listed=0 picked=852
  executed=852 passed=852 failed=0 skipped=0 refused=0` (includes the
  site/bench tests and the merged VarDCT/parity/CMS/G18/G4/G19/G20/JPEG-output/JPEG-reconstruction/JPEG-transcode tests).
- A3. `bandage` → `no findings in 210 files` / `2.1% duplicated, 69 suppressed`;
  `bandage complexity` → `no findings in 210 files` / `8 suppressed`;
  `blood lint cli jxl blxl djxl cjxl jxltran cjxl_tiny tools jxl_wasm site bench` →
  `ok: 0 lint findings`.
- A4. `blood run site.main -- --codec ./bin/codec.wasm --out site/dist` creates the files
  in Section 8.1, including all four reference PNGs, `bench.json` (when the bench file
  exists), `corpus.json` and all 219 corpus images + 3 LICENSE files under `corpus/`;
  `codec.wasm` has zero imports and exports `memory`, `blood_alloc`, `blood_free`,
  `blxl_decode`, `blxl_decode_args`, `blxl_encode`, `blxl_encode_args`,
  `blxl_decode_args_cached`, `blxl_encode_args_cached`, `blxl_release_ticket` (plus the
  internal `__wasm_call_ctors` and `__blood_last_trap_ptr`). With `--bench FILE` it copies that file to
  `<out>/bench.json`; when the bench file is missing it exits 0, prints the note, and
  writes no `<out>/bench.json`.
- A5. `site/dist/samples/` has the four `.jxl` files (159, 458, 52, 2295 B) and four PNG
  references.
- A6. `./bin/bench --site-json site/bench.json --runs 20 --warmup 3 --threads both`
  produces a valid `blxl-site-bench-v1` JSON with `decode` (10 real corpus images, both
  thread modes, 3 decoders), `corpus` (184 rows), `encode` (4 real PNGs, both modes),
  `tiny`, `transcode`, `sizes` (11 binaries), `conformance`; `site/main.blood`
  copies it to `site/dist/bench.json`. A missing `testdata/corpus` still yields exit 0 and an
  unavailable `corpus.json` (`site_crip_tests.blood` proves this on MemFs), and `--bench` /
  missing-bench behavior is covered in `site_crip_tests.blood`.

### Browser (headless Chromium 159 over CDP, local server)

- B1. Page loads with zero console errors/warnings.
- B2. Initial resource entries contain only `style.css`, `site.js`, `vendor/van-1.5.2.js`,
  `bench.json` and `corpus.json`; `codec.wasm` is absent until a conversion.
- B3. All four sample buttons decode; statuses, dims, stats and download labels match;
  each shows the revealer with both sides loaded (canvas `width`/`height` attributes or
  native `<img>` `naturalWidth`/`naturalHeight` match decoded dims), labels `Native
  Reference` / `Wasm Decode`, `role="slider"`, `aria-valuenow="50"` initially, and the
  divider/clip-path. No `<input type="range">` / `.reveal-range` exists in the revealer.
- B3a. Full-width combined preview: at 1280×900, 1920×1080, 900×1200 and 420×900,
  `.reveal-stage` width / `.preview-frame` content width == 1.0 and `#preview` width /
  stage width == 1.0 (the stage and image/canvas are 818 px at 1280×900 / 1920×1080,
  835 px at 900×1200 and 371 px at 420×900, each equal to the `#dropzone` card's content
  width); stage aspect matches the image's natural aspect, and the single `#preview`
  canvas/image on an arbitrary uploaded `.jxl` also spans the card content width. No
  horizontal page overflow at any of the four sizes. The card itself spans the `.body`
  column (card content 818 px vs body 820 px at 1280×900, the 2 px being the card's
  left+right border).
- B4. Dragging with the mouse changes the percentage/clip-path (`50` → `75` in the
  verification run); keyboard `Home`/`ArrowRight`/`End` yields `0`/`1`/`100`.
- B5. Uploading a PNG encodes; status `encoded W × H`; revealer labels `Original`
  / `Decoded .jxl`, both sides load, and the download is `.jxl`. With the default command
  (`./cjxl photo.png photo.jxl -d 0`) the gauge is
  `lossless ✓ · max Δ 0 · 0 pixels differ · vs original PNG` and the parity line shows
  `threshold 6.1e-5: PASS`; selecting distance `1` (or clearing distance and selecting
  quality `90`) and clicking `Apply & Convert` re-runs the same input and shows `FAIL`
  with the `Report Issue on GitHub` button.
- B6. Both option suites are closed initially; opening shows all rows (61 cjxl, 28 djxl),
  filter works, and toggling options updates the builder command (e.g.
  `./cjxl photo.png photo.jxl --distance=1.0`; `./djxl in.jxl out.png --alpha_blend
  --background=#ff0000`). `--num_threads` is `supported` with the honored-worker note.
- B7. No horizontal overflow at 1280×900, 900×1200, 420×900; no clipped text; revealer and
  option suite usable at all three widths.
- B8. Hero canvas animation changes `canvas.dataset.frame` over time while
  `data-playing="true"`; paused frames stay constant; DOM outside the canvas has no idle
  mutations (the rAF loop draws to canvas and updates dataset.frame only).
- B9. `prefers-reduced-motion: reduce` disables non-essential motion, still reveals all
  content, and leaves the hero canvas static at frame 0 (`data-reduced="true"`,
  `data-playing="false"`, toggle `Play`).
- B10. Visible word count at 1280×900: **1124 total** and **620 prose** (excluding
  pre/code/svg/script/style/closed details); per band: hero 144, blocked 20, parity 123,
  converter 230, results 37, benchmarks 473, codec 53, reference 24, footer 20. At
  390×844 the same 1124 total words with no horizontal overflow.
  (Pre-polish baseline: 1,149 total / 384 prose, benchmarks 629. Target ≤ 1,500.)
- B11. Corpus browser renders 219 rows and 219 download links plus 3 LICENSE links; all
  222 hrefs return HTTP 200; every row's suite/name/dimensions/bytes and href matches
  `site/dist/corpus.json`; counts per suite are 184 jxl / 25 gb82 / 10 gb82-sc and the
  `imazen/codec-corpus v1.1.0` credit is shown.
- B12. Benchmark tables (decoded from `site/bench.json`): featured decode speed = 10 real
  corpus images only (both modes), memory = 10 rows per mode, full corpus = 184 rows
  (input column `input bytes`), encode speed/memory/output size = 4 rows per mode each,
  tiny/transcode = 1 row each (speed/memory/size), conformance = 24 rows; every speed row
  has exactly one `td.win` cell on the lowest `mean_ms` with a `▲` mark; every memory row
  has exactly one `.rss-win` cell with a `▼` mark; every shown ms/MP/s/MiB/ratio string
  matches the JSON values; 214 speed win cells total in the verification run.
- B13. If `bench.json` fetch fails, the benchmark blocks show `benchmark data unavailable`
  and the page does not throw.
- B14. Combined converter card: at initial load `#dropzone` is the only converter card
  (no `.converter-top` / `.converter-left`), it contains `drop .jxl / png / jpeg / webp`,
  `local wasm · no upload`, `Choose File`, `Image preview`, `choose a file to preview it
  here.`, `.preview-frame` and the render badge (`render: canvas` on Helium, `render:
  native JXL` when the probe succeeds); dropping a file on the window still decodes it;
  dragenter puts `dragging` on the whole card with the accent border and dragleave removes
  it.
- B15. Colour coding in the DOM: recorded-outcomes tokens `.tok-good` for `ok: check`,
  `picked=852`, `executed=852`, `passed=852`, `failed=0`, `no findings in 210 files`,
  `2.1% duplicated, 69 suppressed`, `bandage complexity → no findings in 210 files · 8
  suppressed`, `ok: 0 lint findings`;
  `.tok-bad` for `conformance=fail` and `10 failed`; `.tok-warn`
  for `4 skipped`; conformance pills 10 PASS / 10 FAIL / 4 SKIP with 17 `.conf-over` and
  23 `.conf-ok` cells; no per-tool winner classes exist; all 214 `.win` cells and all 30
  `.rss-win` cells share the same uniform Blood red highlight (`rgba(220, 31, 58, .16)`
  background, `inset 2px 0 0 rgb(220, 31, 58)`, bold); `#bench-sizes` is a 7-row × 4
  implementation-producer matrix (plus the binary label column) with all 11 produced binary
  values and 17 literally empty blank cells, a literally empty `Rust · jxl-rs` × `cjxl`
  cell, no `n/a`/`—`/`-` in blank cells, no ratio on `blxl`/`codec.wasm`, and
  `.size-ratio-bad` only on the 4 comparables.
- B16. Interactive benchmark cockpit: `#bench-cockpit` shows `Speed` by default with 30
  bars (10 real corpus images × blxl/djxl/jxl_cli); clicking tabs switches to `Memory`
  (30 RSS bars), `Encode Size` (4 PNGs × blxl/cjxl output bytes) and `Binary Size` (SVG
  donut + Blood 6 binaries 15,820,396 B vs references 4 binaries 1,866,328 B = 8.48x);
  clicking `1 Thread`/`Max Threads` changes `.bench-list[data-threads]`. There is no
  `#bench-replay`, `Replay race`, `replayBenchmarks` or `ui.benchReplay`. Every bar width
  and numeric readout animates in (mid-animation and final values verified; reduced motion
  shows final values immediately). The 184-cell corpus heatmap is visible (not in details):
  184 `.heat-cell` buttons in a 20-column grid with `heat-blxl`/`heat-jxl_cli`/`heat-djxl`,
  `data-file`, `data-winner`, `data-dominance`, `data-runner-up`, `--lead`, exact-title and
  aria-label including ratio + runner-up, and a `.heat-lead` inner dominance meter. The
  corpus totals strip (`#corpus-totals`) sits directly above `#corpus-heatmap` with three cards: Speed
  Total (Blood 17,139.10 ms, Rust 15,012.67 ms, C++ 25,455.85 ms; winner Rust), Memory
  Total (Blood 7,573.89 MiB, Rust 6,212.84 MiB, C++ 14,876.59 MiB; winner Rust) and
  Compression Size Total (input 1,169,685 B, Blood 825,429 B, C++ 866,269 B; winner Blood;
  Rust `No encoder`/`decode-only`). The first cell is preselected on load
  (`conformance/alpha_nonpremultiplied.jxl`, winner `Rust (jxl_cli)`), `#corpus-detail` is
  populated on first render, and clicking fills it with file, `winner <Language> (<tool>)`,
  the winner line and all three language times. Speed legend counts are `Blood (blxl) 48`,
  `Rust (jxl_cli) 136`, `C++ (djxl) 0`. Metric buttons `Speed`/`Memory`/`Compression Size`
  switch the heatmap: `Memory` works with the refreshed `bench.json` RSS fields (no
  `memory data unavailable`), shows mean/min–max and winner counts; `Compression Size`
  shows the 4-file lossless PNG comparison (`-d 0`) with Blood `blxl` and C++ `cjxl`
  output bytes and ratios vs input, and `Rust (jxl_cli): no encoder` in every cell (no
  fabricated Rust size). Old data without corpus RSS still falls back to
  `memory data unavailable`. Dominance legend shows `1.0× tie`, `1.25×`, `1.5×`, `2.0×+`.
  Full tables and the size matrix remain inside closed details, and `#bench-raw` is a closed
  details holding the raw bench commands, modes and binary sizes.
- B17. Hero: `#hero-codec` sits above the fold with a non-zero canvas
  (`#codec-canvas`, 948×330 CSS px at 1280×900, 326×220 at 390×844) and zero old
  `.hero-tools`/`.hero-wins`/hero parity markup. Four stage buttons
  (`source`/`blocks`/`bitstream`/`pixels`) update `#codec-label`, canvas `data-stage` and
  `aria-selected`; `#codec-toggle` flips `data-playing` and the button text (`Pause`/`Play`);
  `#codec-step` pauses and advances; `#codec-reset` returns to `source`/frame 0. `data-phase`
  is continuous/monotonic across 90/180/360-frame boundaries and stage cycles (measured 45
  samples over 5.4 s: 0 resets, 3 stage changes, phase 1.5667 → 6.9), and manual stage
  selection resets only the dwell timer: after selecting `bitstream`, 150 ms and 650 ms later
  the stage is still `bitstream` with increasing phase. Stage labels are Title Case (`Source
  Pixels`, `Transform Blocks`, `Entropy Bitstream`, `Rendered Pixels`). ANS occupancy is
  seeded and only swells slowly (no per-frame bit flipping); `data-scanner-velocity` changes
  sign as the scanner moves and `data-scanner-direction` flips between `right` and `left`
  accordingly (measured sign changes within 2.4 s), with the fading trail drawn opposite the
  motion; `data-activation` eases from `1.000,0.000,0.000,0.000` toward the new stage over
  ~200 ms (measured intermediate weights after selecting stage 2, no snap). The build
  commands live in `<details class="hero-build" open>`.
- B18. Loading state: clicking a sample (e.g. `has_permutation.jxl`) shows
  `.preview-loading` inside `.preview-frame` while the job is in flight (label
  `reading codestream…`/`decoding…`/`rendering pixels…` for decode, `reading image…`/
  `encoding…`/`rendering preview…` for encode, `.preview-progress`, phase stepper with one
  `.preview-phase.active`), the empty upload prompt is not shown during loading, and the
  overlay disappears after both success and an error (bad `.jxl` upload shows the decoder
  error and returns to the empty prompt); zero console errors.
- B19. Native JXL detection / canvas fallback: when native JXL is unavailable
  (`render: canvas`, `data-jxl-native="false"`) a sample/upload renders `#preview` as a
  `<canvas>` with the decoded width/height attributes, no `img#preview`, full card display
  width, revealer after side is the canvas, and PNG encode still round-trips through a
  canvas + `.jxl` download; when the probe succeeds (`render: native JXL`,
  `data-jxl-native="true"`) `#preview` is an `<img>` whose src is the `.jxl` bytes for
  samples, uploaded `.jxl` and encode output; both paths keep the revealer drag/keyboard
  working with zero console errors. When the native render differs from the wasm-decoded
  canvas by more than `NATIVE_RENDER_TOLERANCE` (8), the badge switches to
  `render: canvas (native JXL mismatch)`, `#preview` becomes the canvas, and the gauge
  explains the fallback.
- B20. CLI-driven converter: both option suites have a `<textarea
  class="code builder-cmd builder-cmd-input">` command line that updates live from the
  checkboxes and can be typed into; `Run In Converter` re-runs the active command on the
  current input without re-upload and the preview/loading toolbar shows `command: <cmd>`.
  `--container=1` yields bytes starting `00 00 00 0c 4a 58 4c 20 0d 0a 87 0a`; default /
  `--container=0` yields a bare codestream starting `ff 0a`; `--downsampling=2` halves the
  decoded dimensions (`has_permutation.jxl` → `1072 × 525`); an invalid cjxl flag shows
  `Unknown argument: --bogus=1` and an invalid djxl value shows `Invalid flag value for
  --num_threads: must be -1, 0 or positive.` in both `#status` and `.preview-error`;
  running djxl options while a PNG is loaded shows `.preview-hint` without crashing;
  running with no input opens the `#file` picker and shows a status hint.
- B21. Language/implementation organization: `#impl-legend` at the top of the benchmarks
  names all four groups (`Blood · blxl`, `C++ · libjxl`, `C++ · libjxl-tiny`,
  `Rust · jxl-rs`), chart legends/series, table
  headers, pair table headers, sizes matrix columns and `.size-bin-name` labels use
  the language + implementation names, and no `Rust (Tiny)` / `Rust · libjxl-tiny` claim is
  emitted anywhere (Tiny is C++). Decode/encode/corpus tables show every tool; null entries
  render `—` with the explanatory title; winners are the fastest non-null tool.
- B22. Live conversion gauge: uploading an opaque PNG with the default encode command
  (`./cjxl photo.png photo.jxl -d 0`) shows `.preview-gauge` inside the card with
  `lossless ✓ · max Δ 0 · 0 pixels differ · vs original PNG` (exact source
  pixels: `codec-worker.js` `readPixels` uses WebCodecs `ImageDecoder` + `VideoFrame.copyTo`
  first, then `createImageBitmap(blob, { colorSpaceConversion: 'none' })` + `OffscreenCanvas`
  with `{ colorSpace: 'srgb' }`; decoding the site-produced JXL with `./bin/blxl decode`
  matches the original PNG with max diff 0), a `live speed` line with ms / MP / MP/s, and a
  `parity` line computed only from the live pixel comparison: `parity gap: max Δ N (X.XXXe±Y
  normalized) · P pixels differ · PSNR Z dB · threshold 6.1e-5: PASS` (or `FAIL`), where PASS
  means normalized max error <= `PARITY_THRESHOLD = 6.1e-5` (for 8-bit pixels `maxDiff == 0`),
  with tone good on PASS and bad on FAIL; a FAIL additionally renders
  `#report-issue.btn.primary.sm.report-issue` labelled `Report Issue on GitHub` whose href
  starts with `https://github.com/Kyza/blxl/issues/new` with encoded title/body, while PASS
  and no-reference results render no report button. With no reference available it shows
  `no reference available · threshold 6.1e-5: not checked` with muted tone. The gauge never reads
  `bench.json` and shows no benchmark comparison lines (`gaugeCompareBlock`, `findBenchRow`,
  `.gauge-ref*` are absent). Clicking `has_permutation.jxl` shows the gauge updated for
  decode; all four samples compare `vs bundled libjxl reference PNG` and PASS with max Δ 0;
  an uploaded
  `.jxl` with no native render shows `no reference available` and `not checked`. On an error
  the gauge is cleared and the empty prompt returns.
- B24. `--norender_spotcolors`: decoding the spot-color conformance fixture
  (`/home/kyza/Projects/.reference/conformance/testcases/spot/input.jxl`) with the default
  decode command (`./djxl in.jxl out.png`) and with
  `./djxl in.jxl out.png --norender_spotcolors` both report `decoded 600 × 400 (6
  channels)`; the downloaded PNGs have different FNV-1a digests and differ by up to Δ 255
  (a majority of pixels differ). Console errors/warnings stay `[]`.
- B23. GitHub Linguist colours and native mismatch guard: computed styles are Blood
  `#dc1f3a` (rgb(220, 31, 58)), C++ `#f34b7d` (rgb(243, 75, 125)) and Rust `#dea584`
  (rgb(222, 165, 132)) on the implementation legend,
  chart legend swatches, chart labels,
  table headers, size-matrix producer headers and size cells; winner highlight stays uniform
  Blood red. Forcing a >8
  diff in the native `<img>` render triggers the automatic canvas fallback, badge
  `render: canvas (native JXL mismatch)`, and a gauge note; all of this with zero console
  errors/warnings and no horizontal overflow at 390×844. The only continuous DOM mutation is
  the hero canvas rAF updating `canvas.dataset.frame` while playing.
- B25. Compact Blocked On Blood strip: `#blocked` sits after the hero (parity band then
  converter follow); the visible `.blocked-strip` has the title `Blocked On Blood` and one
  `.blocked-chip` button (`data-blocked` = `target-arch`). Clicking a
  chip opens `#blocked-details` and marks the matching `.blocked-item` active. The closed
  details holds the full one-item explanation and links
  <https://github.com/anomalyco/blood/issues/270> and
  <https://github.com/anomalyco/blood/issues/3049>.
- B26. Title and parity gauges: `document.title` is exactly `blxl: JPEG XL in Blood`;
  `#parity-gauges` renders exactly four `.parity-gauge` buttons (`data-tool` `djxl`, `cjxl`,
  `jxltran`, `cjxl_tiny`, zero `blxl`): `89%` (25/28), `85%` (52/61), `100%` (68/68),
  `100%` (1/1), each with a one-line `.gauge-note`: djxl
  `3 partial · .npy-only flags not implemented yet · --use_sjpeg blocked on Blood pkg/image`;
  cjxl `9 partial`;
  jxltran `all options implemented, including --brob=compress`; cjxl_tiny
  `100% = 1/1: only -d DISTANCE (0 = lossless, >0 VarDCT tiny)`. The old long cjxl paragraph
  is absent. Clicking a gauge updates `#parity-live`, which is `.parity-live.sr-only` (1×1 px,
  clipped) and reads `${e.key}: ${e.supported}/${e.total} supported · ${e.note}` (e.g.
  `djxl: 25/28 supported · 3 partial · .npy-only flags not implemented yet ·
  --use_sjpeg blocked on Blood pkg/image` then
  `cjxl: 52/61 supported · 9 partial`). README has the same four-row table with short Details cells and the
  note that `blxl` is the combined CLI with no separate row or parity figure. Computed
  colors on all four parity cards, rings, tool names, counts and notes use the Blood
  crimson/plasma/peach/cream palette; none equals the C++ Linguist pink
  `rgb(243, 75, 125)`.
- B27. Converter flag selectors: `#converter-flags` renders **inside `#dropzone`
  (the image preview card)**, below the preview frame, `#converter-stats` and the download
  row, in both empty and loaded states; it is never a separate card or above the image.
  The default commands are `./cjxl photo.png photo.jxl -d 0` and `./djxl in.jxl out.png`;
  the eleven controls
  `#flag-distance`, `#flag-quality`, `#flag-effort`, `#flag-modular`, `#flag-container`,
  `#flag-encode-threads`, `#flag-downsampling`, `#flag-color-space`, `#flag-display-nits`,
  `#flag-norender-spotcolors`, `#flag-decode-threads` update
  `#flag-encode-command`/`#flag-decode-command` live; distance and quality clear/disable
  each other; `#apply-flags` runs the active command for the loaded input (or only updates
  the command when no input is loaded). Labels are Title Case (`Converter Flags`,
  `Distance (-d)`, `Quality (-q)`, `Effort (-e)`, `Num Threads (--num_threads)`,
  `Modular (--modular=1)`, `Container (--container=1)`, `Downsampling (--downsampling)`,
  `Color Space (--color_space)`, `Display Nits (--display_nits)`, `Norender Spotcolors`,
  `Encode · cjxl-style`, `Decode · djxl-style`, `Apply & Convert`).
- B28. Parity FAIL report button: PASS/no-reference hide `#report-issue`; FAIL shows it with
  text `Report Issue on GitHub` and href `https://github.com/Kyza/blxl/issues/new?title=...&body=...`
  where the decoded title is `Converter parity FAIL: <file> (<encode|decode>)` and the body
  includes converter, command, file, dimensions, input size, output size, conversion
  quality, parity gap, speed, user agent and the public-sharing line, with no image bytes.
  Lossy encodes and adjusted decodes return `passed: null` and therefore never render it.
- B29. Polish: `#bench-raw` is one closed `<details>` containing the bench suite commands,
  bench modes and binary sizes panels (3 panels); opening it exposes the commands and sizes
  and closing restores the default view. No literal `&amp;`/`&mdash;` appears in the DOM;
  the limits summary is `Limits & Roadmap`. `#parity-live` has class
  `parity-live sr-only`, computed `1px × 1px` clipped: `rect(0px, 0px, 0px, 0px)`, and
  updates after clicking a gauge. At 390×844: no horizontal overflow (`scrollWidth = 390`),
  total visible words 1005, and `.btn.sm`, `.codec-stage`, `.bench-tab`, `.mode-btn`,
  `.heat-filter`, `.heat-metric`, `.sample-btn` all measure 38 px high; the stamp computed
  padding is tight (`0px 1.41819px 0px 4.72729px`, JPEG XL right edge 113 vs text 111, BLOOD
  right edge 311 vs text 310). No button/tab/chip computed `text-transform` is `uppercase`
  and every clickable label audit reads Title Case (`Copy Commands`, `Copy Command`,
  `Run In Converter`, `Apply & Convert`, `Choose File`, `Back To Top`,
  `Report Issue on GitHub`, `1 Thread`, `Max Threads`, `Encode Size`, `Binary Size`,
  `Source Pixels`, `Transform Blocks`, `Entropy Bitstream`, `Rendered Pixels`, etc.),
  while code tokens keep exact casing (`--brob=compress`, `--brotli_effort`, `cjxl_tiny`,
  `-d DISTANCE`, `target_arch`).
- B31. Animated bars and numbers: `MOTION_MS = 180`; `animateText`, `animateBars`,
  `animateNumbers`, `animateRings`, `animateMotion`, `animateAfterUpdate` exist; on band
  reveal parity `89%` reads intermediate values before settling to `89%`; on a benchmark
  tab switch bar widths read intermediate widths before the final width; converter stats
  read intermediate values before the final `159 B` / `468 B` sample values; with
  `prefers-reduced-motion: reduce` (`data-motion="reduced"`) final values are immediate and
  no `[data-animating="true"]` remains. Final text is always written verbatim.
- B32. Result rings: 4 rings at 112 px orbit with 16 px value text; at 1280×900 and
  390×844 max text corner radius 34.3 px < inner radius 40.67 px (~6.37 px padding); no
  `font-size: 34px`; labels are Title Case and not uppercased.
- B33. Converter order and cohesive stats: `#converter-flags` is a descendant of
  `#dropzone`; within `#dropzone` the order is preview/loading/empty → `#converter-stats`
  (five `statCell` cells File/Input/Output/Time/Size Ratio → `#preview-gauge` with
  Conversion Quality/Live Speed/Parity/Destruction Check → `#size-meter`) → optional
  `.download-row` → `#converter-flags`; after the card: `.samples` → `#status` →
  `#wasm-abi`. The stats panel has one shared header/grid/divider system (no separate
  floating stat cards), works in empty/loading/loaded states, animates numbers with
  `animatedText()` and honors reduced motion, and fits without clipping or horizontal
  overflow at 1280×900 and 390×844 (5 columns desktop, 3 at ≤760 px, 2 at ≤520 px with the
  last cell spanning both columns).
- B34. Lossless vs lossy converter: uploading
  `testdata/corpus/gb82/flowers-lossless.png` with `-d 0` shows `lossless ✓ · max Δ 0 · 0
  pixels differ · vs original PNG` and `parity gap: ... threshold 6.1e-5: PASS`, tone `good`,
  no issue link. Changing `#flag-distance` to `2` (450 ms debounce re-runs) shows
  `lossy encode (distance 2) · max Δ N · M pixels differ · PSNR xx dB vs original PNG ·
  expected loss (6.1e-5 parity threshold not applied)` with tone `info`, no `FAIL`, no
  `#report-issue`. Changing distance back to `0` returns to the lossless PASS state. (Measured
  in headless Chromium: lossless PASS; distance 2 → max Δ 121, 331,061 pixels differ,
  PSNR 33.03 dB, info tone, no issue link; back to `-d 0` → PASS.) Decode flags
  `--color_space`, `--downsampling`, `--display_nits` and `--norender_spotcolors` likewise
  produce `decode adjusted (...)` info messages, never `FAIL` or an issue link; resetting
  them returns to PASS.
- B35. Limits & Roadmap: `#limits-reference` uses `.feature-grid.limits-grid`; computed
  `grid-template-columns` is a single column (`794px` at 1280×900 and `332px` at 390×844 for
  6 cards), with 14 px gap, 18 px 20 px card padding, 14 px/1.65 text, and a roomy roadmap
  list. Interfaces still use `.feature-grid` with its auto-fit rule. Verified visually at
  1280×900 and 390×844 with no overflow.
- B30. Dev server: `blood run site.serve -- --root site/dist --port 8765` (or
  `./bin/blxl-serve`) serves `GET /` as 200 `text/html` with the reload script injected
  before `</body>`, `GET /style.css` as 200 `text/css`, `GET /__blxl_reload` as 200
  `text/plain` with a 16-hex token and `Cache-Control: no-store`, a missing file as 404, and
  `POST /` as 405. Changing a file under the served root changes the reload token; `/__blxl_reload`
  never appears in the request log and raw `../` traversal returns 404.
- B36. Clipboard and link input: `sourceControls()` renders `Paste From Clipboard`,
  `input#link-url` and `Load Link` in empty and loaded states. A synthetic clipboard paste
  of a real PNG file and of an image URL both go through `handleFile()`/`loadFromUrl()`;
  pasting while focused in a flag input is not intercepted. `Paste From Clipboard` with a
  mocked `navigator.clipboard.read()` loads an image item as `clipboard.png` and a text URL
  item as a link; a denied/unavailable Clipboard API shows
  `clipboard access was blocked · press Ctrl+V to paste an image or image link`. Link
  loading a PNG/JXL over http(s) and a `data:image/png` URL works; `.jxl` or `image/jxl`
  selects decode and image types select encode; a downloaded file derives its name from
  the URL path without the query; unsupported content type shows
  `unsupported link content: <type>`; network/CORS failure shows
  `could not load <url>: network or CORS blocked · download the file and drop it here`;
  HTTP 404 shows `HTTP 404 · download the file and drop it here`. Verified in headless
  Chromium at 1280×900 and 390×844 with zero console errors.
- B37. Distinct encode/decode loading animation: verified with a real large PNG
  (`codec_wiki.png`) and a real JXL (`bike.jxl`), capturing the loading DOM while visible:
  encode has `preview-frame-loading loading-encode`, `.preview-loading.loading-encode`,
  `data-loading-kind="encode"`, `data-loading-direction="forward"`, spinner
  `spinner-encode`, flow `Pixels → Blocks → Bitstream`, progress `progress-encode`, phases
  `Reading Image` / `Encoding` / `Rendering Preview`; decode has
  `preview-frame-loading loading-decode`, `.preview-loading.loading-decode`,
  `data-loading-kind="decode"`, `data-loading-direction="reverse"`, spinner
  `spinner-decode`, flow `Bitstream ← ANS ← Pixels`, progress `progress-decode`, phases
  `Reading Codestream` / `Decoding` / `Rendering Pixels`. Screenshots at both directions
  confirm distinct shapes, gradients, arrow direction and phase labels. No artificial delay
  is added; the loading screen appears only while a real conversion runs.
- B38. Merged converter flags: in the browser DOM `#dropzone.contains(#converter-flags)` is
  true in empty and loaded states; the preview frame precedes `#converter-stats`, which
  precedes `#converter-flags`; clicking/typing in flag inputs does not open the file picker,
  normal pasting into them works, and drag/drop still calls `handleFile()`. The old
  standalone `#converter-flags` placement outside `#dropzone` is gone.
- B39. Output destruction checker: lossless PNG encode shows
  `pass · max Δ 0 · 0 pixels differ`, no `#destruction-alert`, no `#report-issue`; lossy
  JPEG encode (`-d 1` default) shows
  `pass · expected loss · PSNR 40.07 dB ≥ 20 dB · max Δ 96`, no alert, no issue button, and
  the expected-loss parity info (never FAIL). Synthetic corruption of the decoded output
  triggers `DESTROYED · max Δ 253 · 1 pixels differ · tolerance 0`, `#gauge-destruction`
  class `bad`, `#destruction-alert`, `#dropzone.destroyed`, and `#report-issue` with href
  starting `https://github.com/Kyza/blxl/issues/new?title=Converter%20output%20DESTROYED…`;
  synthetic shape corruption triggers
  `DESTROYED · shape mismatch · output 2561×1664 vs original 2560×1664`. Verified at
  1280×900 and 390×844 with zero console errors and no overflow.
- B40. EXIF orientation: with synthetic 60×40 JPEGs for all EXIF orientations 1..8, worker
  reply dimensions equal `createImageBitmap` display dimensions (60×40 for 1–4, 40×60 for
  5–8), `reply.source` matches the oriented bitmap within max Δ 1 (browser JPEG conversion
  rounding), lossless `-d 0` round-trip max Δ 0, destruction check passes with max Δ 0, and
  the encoded JXL decodes byte-for-byte to the source pixels (max Δ 0) with `blxl decode`,
  `djxl` and `jxl_cli`. `site/codec-worker.js` `readPixelsExact` and `site/site.js`
  `decodeImageExact` contain `orientRgba`, `codedWidth`, `codedHeight`, `rotation`, `flip`
  and no `displayWidth` / `displayHeight`.
- B41. JPEG default distance: uploading or pasting/linking a JPEG sets `#flag-distance` to
  `1` and the encode command to `./cjxl photo.png photo.jxl -d 1`; a 576×576 test JPEG
  converts to 45.8 KB from 51.6 KB (0.89x) in 39.5 ms with `PSNR 40.07 dB` and the
  expected-loss parity info. Editing `#flag-distance` to `0` overrides the default and
  produces `lossless ✓ · max Δ 0 · 0 pixels differ` (154.8 KB, 506.2 ms); uploading a PNG
  afterwards returns to the `-d 0` lossless default.
