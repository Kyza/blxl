# blxl showcase site specification

Status: normative implementation spec for the blxl showcase site in `/home/kyza/Projects/blxl`.
Target: Blood 0.0.23 generator + plain HTML/CSS/JS with vendored **VanJS 1.5.2**.

## 0. Sources and provenance

Read for this spec:

- `README.md`, `AGENTS.md`, `docs/CHECKLIST.md`, `docs/BENCH.md`, `docs/PORT_MAP.md`, `docs/DEPLOY.md`
- `docs/reference/cjxl-help.txt` (libjxl v0.13.0 `cjxl` help capture, 19,701 B),
  `docs/reference/djxl-help.txt` (libjxl v0.13.0 `djxl` help capture, 7,057 B),
  `docs/reference/cjxl_tiny-help.txt`, and `blxl/cjxl_help.blood` (`CJXL_HELP_4` for the
  `-v -v -v -v` modular group)
- `site/main.blood`, `site/package.blood`, `site/index.html`, `site/style.css`, `site/site.js`,
  `site/codec-worker.js`, `site/site_tests.blood`, `site/site_crip_tests.blood`
- `jxl_wasm/main.blood` (the wasm ABI), `jxl/api/decoder.blood`, `jxl/encode/modular.blood`,
  `blxl/output.blood`, `blxl/cjxl.blood`, `blxl/djxl.blood`
- `testdata/` (bundled samples)
- Blood's official site source at `/home/kyza/Projects/blood/site` was studied for visual
  language and motion ideas only (dark ink-black ground, one crimson accent, animated hero
  field, scroll reveals, interactive stage). No code, brand text, font files, images or CSS
  were copied. Everything on this site is local static HTML/CSS/JS + inline SVG/Canvas-free
  CSS motion; no CDN or network asset is requested.

**Provenance wording (normative).** blxl is a Blood implementation of JPEG XL
(ISO/IEC 18181) that draws on jxl-rs, libjxl, libjxl-tiny and jxltran. The site states
exactly that; libjxl v0.13.0 djxl is the output reference for conformance comparisons. The band that states this is `<section id="provenance">` with label
`PROVENANCE`.

**Implementation rule.** The showcase UI is plain HTML/DOM built by **VanJS 1.5.2**
(`site/vendor/van-1.5.2.js`, single ES module, no dependencies, no transpiler, no npm
install). There is no UI wasm and no canvas-based UI. `codec.wasm` runs only inside the
codec Web Worker.

## 1. Purpose and positioning

Explain and demonstrate blxl by letting a visitor decode and encode a real file in the
browser with the actual Blood codec. The showcase is a working proof: bring a `.jxl` and get
a PNG preview/download, or bring a PNG/JPEG/WebP and get a `.jxl` (the showcase converter's
default encode command is `./cjxl photo.png photo.jxl -d 0`, so uploads encode lossless
modular; the converter flag selectors can choose lossy `-d`/`-q`, `--effort`, `--modular`,
`--container` and `--num_threads`. Empty wasm args still follow cjxl's default distance 1.0
VarDCT; RGBA with VarDCT is rejected). Nothing is uploaded.

- **Status:** pre-alpha. Decoder covers the JPEG XL feature set tracked in
  `docs/CHECKLIST.md`; encoder covers lossless modular and VarDCT lossy (`cjxl -d > 0`,
  libjxl-tiny-derived; the wasm showcase converter follows the same rule).
- **Tone:** terse fragments, labels, tables, charts, code panels and interactive controls.
  No marketing adjectives, no exclamation marks, no emoji.

## 2. Word budget and visual principles

The page is measured with the same method as Blood's site: `document.body.innerText` word
count for total visible words, and visible text excluding `<pre>`, `<code>`, `<svg>`,
`<script>`, `<style>` for prose words.

- **Budget (normative):** initial visible page at 1280×900 is **≤ ~1,580 total visible
  words** (target 1,000–1,500) and **≤ ~900 prose words** excluding code/pre/svg.
- **How the budget is met:** the complete cjxl/djxl option reference lives in collapsed
  `<details>` groups (`#cjxl-options`, `#djxl-options`), so every option exists in the DOM
  and is reachable/searchable, while the initial page stays terse. All benchmark tables
  (featured decode, 184-row full corpus, encode, tiny, transcode, conformance) and the
  219-row corpus browser also live in collapsed `<details>`; the visible benchmark
  headline, summary rows and legend carry the key numbers.
- Measured on 2026-12-25 in headless Chromium 159 over CDP at 1280×900 with the full
  `corpus.json`: this version **2,928 total visible words / 1,951 visible prose words**
  (excluding `<pre>`, `<code>`, `<svg>`, `<script>`, `<style>`, `.code-panel`, `.code` and
  closed `<details>` content). For comparison, Blood's live site (`https://blood-lang.org/`)
  is 1,580 total / 893 prose words; the previous blxl site revision measured 2,713 total /
  1,741 prose words with the same visible-prose method (the 215 added words are the
  remaining cjxl option, encode-speed, decoder-optimization and idiomatic-review copy), and
  2,461 total / 1,614 prose words before that (2,297 total / 1,462 prose earlier, 1,689
  total / 1,006 prose before that). The rest of the increase over the older revisions comes
  from the always-visible additions: the hero tool chips, the hero wins row and the
  top-level binary-sizes block (the memory chart stays inside the featured `<details>`,
  closed initially). (The detached-clone
  `count_prose.py` expression, because it calls `innerText` on a disconnected node, falls
  back to `textContent` and counts closed `<details>` content: it reports 1,689 total /
  6,589 prose for the earlier version and 1,340 / 3,010 for the one before.)
- Prefer visual evidence over sentences: stat tiles, tables, charts, bars, diagrams, code
  panels, copy buttons, animated reveal and interactive option builder.
- At most one short line per band rail; every number has a source in the band's caption or
  code panel.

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
- Language colours are applied consistently to the implementation legend
  (`.impl-legend-item.lang-* .impl-name`), chart legend swatches (`.bar-*`), chart bars and
  chart labels (`.bench-line .name.tool-*`), table column headers
  (`.data-table th.tool-*`, `.sizes-table th.tool-*`) and the binary-size matrix producer
  headers and value columns. Hero tool chips list what Blood
  implements, so every chip (`.hero-tool.hero-blood`) uses Blood crimson. Table body cells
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
- Painted-red stamp highlight (Blood's `BloodStamp`): `.stamp` is black `#0a0a0a` bold uppercase type (`padding: 0 calc(0.5ch - 0.04em) 0 0.5ch`, `letter-spacing: .04em`, `white-space: nowrap`, `isolation: isolate`) over `.stamp::before` (`position: absolute; z-index: -1; inset: -1px 0; border-radius: 2px; background: var(--accent); filter: var(--stamp-ink); transition: background-color .15s ease; pointer-events: none;`). Four SVG wear cuts (`--stamp-ink: url(#blxl-stamp-ink)`, with `-2`/`-3`/`-4` via `.stamp:nth-of-type(4n + 2/3/4)`), defined by the hidden `.stamp-defs` SVG in `index.html` (never `display: none`; `.stamp-defs { position: absolute; width: 0; height: 0; overflow: hidden; pointer-events: none; }`).

### 3.2 Layout

Page order: hero → converter → results → benchmarks → decoder → encoder → interfaces →
provenance → limits → footer.

- ≥1000 px: two-column band (220 px sticky rail + body); hero copy + 340 px pipeline card;
  hero stats 4 columns, hero wins 3 columns.
- 760–999 px: single column, rail stacked above body; hero stats and hero wins 2 columns.
- ≤760 px: 16 px gutters, 32 px band padding, benchmark value under bar.
- ≤520 px: wordmark 42 px, hero tiles 2×2, hero wins 1 column, pipeline vertical, buttons
  full width except chips/tabs, tables become stacked blocks, option rows wrap, revealer
  controls fit width.
- No horizontal overflow at 1280×900, 900×1200 or 420×900 (`documentElement.scrollWidth <=
  innerWidth`).

## 4. Page sections

### 4.1 Hero

- Eyebrow `ISO/IEC 18181 · JPEG XL` with accent dot; wordmark `blxl`; pitch
  `a JPEG XL codec written in Blood.` with `JPEG XL` and `Blood` wrapped in
  `<span class="stamp">` (black uppercase type on the worn crimson stamp block; the DOM text
  remains exactly `a JPEG XL codec written in Blood.`).
- Badges: `pre-alpha`, `decoder: modular + VarDCT`, `encoder: modular + VarDCT`,
  `Blood 0.0.23`; caveat `VarDCT lossy: libjxl-tiny-derived; alpha uses a modular extra
  channel (wasm converter still needs -d 0 for alpha).`
- Pipeline card `JPEG XL` / `codec pipeline`: `.jxl` (`input`) → `codec.wasm` (`worker`,
  accent, pulsing) → `.png · .jxl` (`output`); foot `no upload · no server · no size limit`.
- Stat tiles: `decoded` `120 / 120`, `within 6.1e-5` `120 / 120`,
  `conformance decoded` `38 / 38`, `conformance match` `34 / 38`.
- Tool chips (`.hero-tools`, `.hero-tool tool-<name>`), right below the caveat and visible
  at initial load: `Blood implements:` followed by `blxl` (combined CLI), `djxl` (drop-in
  decoder), `cjxl` (drop-in encoder), `jxltran` (drop-in transcoder / rewriter),
  `cjxl_tiny` (tiny VarDCT PFM encoder), `jxl` (JPEG XL library) and `jxl_wasm` (WebAssembly
  converter). The benchmark harness (`bench`) is not a hero chip; it stays in the tools /
  benchmark modes. Each chip has its tool colour and a `title`
  with the role; the names are always visible text (never colour alone). The row wraps and
  stays inside the viewport at 1280×900, 900×1200 and 420×900.
- CLI feature parity card grid (`#hero-parity`, `.hero-parity`), directly after the hero
  tool chips and before the benchmark wins row: exactly four cards, one per drop-in CLI tool
  with a reference counterpart (`djxl`, `cjxl`, `jxltran`, `cjxl_tiny`). There is no `blxl`
  parity card: `blxl` stays in `.hero-tools` as the combined CLI of those same four
  implementations, so its parity is the four compared tools combined and it gets no separate
  card or parity figure. Each card shows `<tool> <N>% parity` and
  `<supported>/<total> supported` plus partial/ignored as secondary detail:
  `djxl 86% parity 24/28 supported · 4 partial`,
  `cjxl 61% parity 37/61 supported · 9 partial · 15 ignored`,
  `jxltran 99% parity 67/68 supported · 1 partial` and
  `cjxl_tiny 100% parity 1/1 supported`. Parity is the fully supported percentage only:
  `parity = supported`, `parityPct = parityPercent(supported, total)` (`round(supported /
  total * 100)`); partial and ignored options are rendered with `parityDetailLabel()` and
  explicitly do not count. Below that label, `heroParityStrip()` renders each card's `detail`
  in `.hero-parity-note-item`, so the reasons are visible instead of hidden on hover:
  - `djxl`: `Partial: --output_format rejects EXR (no EXR encoder yet); --use_sjpeg falls
    back to normal JPEG (Blood pkg/image has no sjpeg path); --preview_out and --metadata_out
    only write for .npy output`.
  - `cjxl`: `Partial: --distance/--quality (0 = lossless modular; >0 libjxl-tiny-derived
    VarDCT, not full libjxl quality; quality maps to distance, 100 = lossless), --modular,
    --dec-hints (only color_space, icc_pathname, exif, xmp, jumbf, strip), --buffering (hint;
    output always buffered), --streaming_input (PPM/PGM accepted; other inputs fall back;
    input read in full), --streaming_output (buffered, byte-identical), --output_mode
    (-1/0/1 buffered jxlc; 2 jxlp), --allow_expert_options (only unlocks --effort=11).
    Blocked on Blood: --compress_boxes, --brotli_effort (no brotli encoder);
    --lossless_jpeg, --allow_jpeg_reconstruction, --jpeg_reconstruction_lfs,
    --jpeg_reconstruction_cfl (pixels only, no JPEG reconstruction). Not implemented yet:
    --photon_noise_iso, --noise, --dots, --patches, --modular_lossy_palette, --pre-compact,
    --post-compact, --disable_perceptual_optimizations, --override_bitdepth.`
  - `jxltran`: `--brob=compress blocked on Blood pkg/brotli encoder, all other options
    implemented`.
  - `cjxl_tiny`: `Only documented option: -d DISTANCE (0 = lossless, >0 VarDCT tiny
    encoder)`.
  It carries the note
  `parity = fully supported options / documented reference options · partial options are not
  counted · full details and statuses are in the option suites below`. `cjxl` and `djxl` are
  computed live from `CJXL_OPTIONS` / `DJXL_OPTIONS` via `parityCounts` / `parityPercent`
  and get their `detail` in `cliParityEntries()`; `jxltran` and `cjxl_tiny` come from
  `CLI_PARITY_FIXED` with source comments.
  `.hero-parity` is a CSS
  grid: `grid-template-columns: repeat(4, minmax(0, 1fr))` on desktop, 2 columns at
  ≤999px and 1 column at ≤520px. Each `.hero-parity-item` is a flex-column card with
  `border-radius: var(--radius-md)` (6px, not a pill), `background: var(--surface)`,
  `border: 1px solid var(--border)`, a `3px` left accent in `var(--tool-color)`, padding,
  and keeps `role="listitem"`, `data-tool`, `data-parity` and `data-fully-supported` inside
  the `role="list"` container.
- Wins row (`#hero-wins`, `.hero-stats.hero-wins`), directly below the accuracy/conformance
  tiles: three tiles computed at runtime from `./bench.json` (never hardcoded; `…` while it
  loads, `benchmark data unavailable` when the fetch fails):
  - `speed wins` — full 184-file corpus decode wins per tool from `corpus.rows[].winner`
    (current data: `Blood blxl 57 · C++ libjxl djxl 0 · Rust jxl-rs jxl_cli 127`; total mean
    ms `blxl` 16,107.8, `djxl` 24,345.6, `jxl_cli` 14,351.5; Blood beats `djxl` on 181/184
    and `jxl_cli` on 57/184) plus the
    featured decode total and
    per-tool wins across threads 1 + max (`featured 20 · Blood blxl 4 · C++ libjxl djxl 0 ·
    Rust jxl-rs jxl_cli 16`; total mean ms `blxl` 1295.6, `djxl` 1841.7, `jxl_cli` 1091.3;
    blxl wins `photographic/zoltan_tasi_unsplash.jxl` threads 1 and max,
    `photographic/dice.jxl` max and `features/green_queen_vardct_e3.jxl` max).
  - `memory wins` — lowest `rss_mean_mib` per featured decode row across threads 1 + max
    (`Blood blxl 2 · C++ libjxl djxl 0 · Rust jxl-rs jxl_cli 18`; Blood has lower RSS than
    `djxl` on 20/20 rows and than `jxl_cli` on 2/20; featured RSS avg `blxl` 49.9,
    `djxl` 73.9, `jxl_cli` 36.4 MiB), the encode low-RSS counts
    (`Blood blxl 0 · C++ libjxl cjxl 8`
    of 8) and whether Blood is lowest on tiny/transcode RSS (`tiny/transcode: Blood lower`).
  - `binary size wins` — count of comparable our binaries (`ratio < 1`, excluding the
    combined `blxl` and `codec.wasm`, which have no reference counterpart):
    `0 of 4 smaller` (current comparables: djxl, cjxl, jxltran, cjxl_tiny; blxl is the
    combined CLI and no reference implements everything it does). The totals read from
    `sizes.totals` (`Blood (including combined blxl + codec.wasm) 6 binaries:
    15,820,396 B / 15,449.61 KiB · references 4: 1,866,328 B / 1,822.59 KiB = 8.48x`), with
    the ratio in warning amber while it is above 1 and green when below 1.
- Build panel `build and run` with `Copy Commands` (changes to `Copied` for 1.5 s) for the
  `blxl` binary (the main deliverable):
  ```
  blood build blxl.main -o ./blxl
  ./blxl help
  ./blxl decode image.jxl out.png
  ./blxl cjxl photo.png photo.jxl -d 0
  ./blxl jxltran image.jxl out.jxl
  ./blxl cjxl_tiny photo.pfm photo.jxl
  ```
  Every subcommand is listed by `./blxl help` (`help`, `decode`, `cjxl`, `jxltran`,
  `cjxl_tiny`).
- Links: `github.com/Kyza/blxl` → <https://github.com/Kyza/blxl>; `specification` →
  <https://www.iso.org/standard/85066.html>.
- Animated backdrop: `.hero-bg` with `.hero-glow` (14 s radial bloom), `.hero-grid` (24 s
  moving 48 px grid), `.hero-ring` (32 s dashed orbit). Pipeline node and arrows pulse.
  The hero entrance uses a 340 ms `riseIn`.

### 4.2 Blocked on Blood (0.0.23)

- `blockedBand()` is mounted immediately after `hero()` and before `converterBand()` in
  `mount()`. It renders a band with id `blocked`, rail label `BLOCKED ON BLOOD`,
  explanation `what Blood 0.0.23 does not expose yet.` and a `.callout.danger` titled
  `Blocked on Blood (0.0.23)`.
- The callout lists the three facts:
  - `jxltran --brob=compress`: Blood 0.0.23 `pkg/brotli` exposes only decompression and
    has no Brotli encoder. `jxltran` prints the reference-compatible error and exits
    non-zero. Open Blood issue: <https://github.com/anomalyco/blood/issues/2490> and open
    PR: <https://github.com/anomalyco/blood/pull/3136>, both linked in the callout.
  - Target-architecture conditional compilation: Blood 0.0.23 has no user-visible
    `@cfg(target_arch)` or `target_arch` query for pure-Blood code. `@target_feature` is
    restricted to the `std`/compiler realm and accepts only `avx512_v4`, `avx512_vnni`,
    `avx512_vbmi2` and `avx512_bitalg`; `std.cpu` exposes only those four runtime probes
    (no `has_avx2`, no `arch()`). `blxl` is Blood plus one small native C helper
    (`jxl/native/quant_bias.c`) compiled per target and statically linked, with no `unsafe`;
    the pure-Blood reciprocal fallback in `jxl/vardct/approx_rcp.blood` remains ungated,
    and wasm FMA parity falls back to software `fmaf`. Open Blood issues:
    <https://github.com/anomalyco/blood/issues/270> and
    <https://github.com/anomalyco/blood/issues/3049>, both linked in the callout.
  - JPEG/GIF metadata passthrough: Blood 0.0.23 `pkg/image` decode returns pixels only,
    so JPEG/GIF ICC/Exif/XMP metadata passthrough is unavailable. PNG metadata is parsed
    directly by `blxl/input.blood`. Open Blood issue:
    <https://github.com/anomalyco/blood/issues/6064>, linked in the callout.
- `URL_BLOOD_2490`, `URL_BLOOD_3136`, `URL_BLOOD_270`, `URL_BLOOD_3049` and
  `URL_BLOOD_6064` are the link constants used by `blockedBand()`.
- `LIMITATIONS` starts with a `blood` entry summarising the same three blocks (noting Blood
  plus the small native C helper `jxl/native/quant_bias.c` and no `unsafe`), and `ROADMAP`
  lists target-architecture conditional compilation for pure-Blood code (Blood issues #270
  and #3049) and JPEG/GIF metadata passthrough alongside its existing items.

### 4.3 Converter + revealer

- Rail: `CONVERTER`; `local wasm · worker · nothing uploaded.`; `drop a file, choose one,
  or try a sample.`
- **Combined full-width converter card (normative):** one card spans the whole `.body`
  column — there is no `.converter-top` / `.converter-left` two-column split. The card is
  `div#dropzone.dropzone` (`class` becomes `dropzone has-preview` once an image is loaded,
  and `dropzone … dragging` while a drag is over the window; drag-over highlight covers the
  whole card). It contains:
  - **Empty state:** the card itself is the dropzone: `.dropzone-icon`, `.dropzone-title`
    `drop .jxl / png / jpeg / webp`, `.dropzone-sub` `local wasm · no upload`, primary
    button `Choose File` (clicks `#file`), and `.preview-empty-meta` with
    `Image preview` + `choose a file to preview it here.` and the `.render-badge`
    (`render: native JXL` or `render: canvas`) inside `div.preview-frame`.
  - **Loaded state:** an integrated `.preview-toolbar` (`Image preview`, the dimensions
    from `ui.previewDims`, the `.render-badge`, and a `Choose File` replace button) above
    `div.preview-frame`.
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
    card shows `.preview-loading` inside `.preview-frame.preview-frame-loading`:
    `.preview-spinner` (`@keyframes preview-spin`), a label (`reading file…`,
    `decoding…` or `encoding…`, `rendering preview…`), an indeterminate
    `.preview-progress` / `.preview-progress-bar` (`@keyframes preview-sweep`) and a phase
    stepper `.preview-phases` (`reading file`, `decoding`/`encoding`, `rendering preview`)
    with the active phase `.preview-phase.active`. No fake percentages are shown: the wasm
    codec is one synchronous call, so the UI shows phase progress plus the indeterminate bar.
    `prefers-reduced-motion: reduce` disables the animations. The status line still says
    `converting…`.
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
  `./cjxl photo.png photo.jxl -d 0`, so a dropped PNG/JPEG/WebP encodes with the modular
  lossless encoder and the live gauge shows `lossless ✓ · max Δ 0 · 0 pixels differ · vs
  original PNG`. The converter flag selectors switch between lossless and lossy (`-d` /
  `-q`, mutually exclusive), `--effort`, `--modular`, `--container=1` and `--num_threads`;
  the resulting command updates `ui.activeEncodeCommand` / `ui.activeDecodeCommand` live
  and is shown in `.converter-flags-command` and `.preview-command`. Empty wasm args and
  `-d > 0` without `--modular=1` use cjxl's default distance 1.0 / VarDCT; `-d 0`,
  `--modular=1` or `--quality=100` encode modular lossless. Native `cjxl` keeps
  Gray/Gray+alpha input in Gray colour space and writes VarDCT alpha as a modular extra
  channel; the wasm showcase converter still expands grayscale input to RGB for VarDCT and
  rejects four-channel RGBA input with status 3 and the exact message `VarDCT encoding does
  not support alpha channels; use --modular=1 or -d 0 to encode with modular lossless
  instead.`, shown in `#status` and `.preview-error`.
- Stats `#converter-stats`: `File`, `Input`, `Output`, `Time`; `Time` is the worker codec
  call interval only (`t0 = performance.now()` immediately before the final
  `ex.blxl_decode`/`ex.blxl_encode`, `t1` immediately after, `elapsedMs = t1 - t0`;
  formatted `formatMs(Math.round(elapsedMs * 10))`). File size formatting follows the
  previous spec (`B`, one-decimal `KB`, two-decimal `MB`).
- Download link `#download` appears only after success: `Download {base}.png` for decode or
  `Download {base}.jxl` for encode.
- Worker boundary code panel lists the postMessage and timing lines and the option-aware
  wasm exports (`blxl_decode_args` / `blxl_encode_args`; legacy `blxl_decode` /
  `blxl_encode` unchanged).

#### Converter flag selectors (normative)

A compact panel `div#converter-flags.converter-flags` is rendered directly inside
`converterBand()` before the dropzone, so it is part of the converter and visible before the
samples and status line. It shows only flags the wasm converter actually applies
(`jxl_wasm/main.blood`); the full option suites remain below.

- Header: `.code-title` `converter flags`, caption
  `only flags applied by the wasm converter are shown · full option suites are below`,
  and a button `#apply-flags.btn.primary.sm.converter-flags-apply` labelled
  `Apply & Convert`.
- Encode group (`role="group"`, label `encode · cjxl-style`), ids and defaults:
  - `#flag-distance` — `distance (-d)`, number `0..25` step `0.1`, default `0` (lossless),
    hint `0 = lossless · 0..25`.
  - `#flag-quality` — `quality (-q)`, number `0..100` step `1`, placeholder `optional`,
    disabled while distance has a value; hint
    `0..100 · mutually exclusive with distance · clear distance to use`.
  - `#flag-effort` — `effort (-e)`, number `1..10` step `1`, default `7`, shown with
    `#flag-effort-value`; hint `1..10 · default 7`.
  - `#flag-modular` — checkbox `modular (--modular=1)`, hint `force modular lossless`.
  - `#flag-container` — checkbox `container (--container=1)`, hint
    `ISOBMFF container wrapper`.
  - `#flag-encode-threads` — `num_threads (--num_threads)`, number min `-1`, default `-1`,
    hint `-1 = all cores`.
- Decode group (`role="group"`, label `decode · djxl-style`):
  - `#flag-downsampling` — `<select>` with options `1`, `2`, `4`, `8` (default `1`), hint
    `1/2/4/8 · output scale`.
  - `#flag-color-space` — text input, placeholder `RGB_D65_SRG_Per_SRG`, hint
    `optional · e.g. RGB_D65_SRG_Per_SRG`.
  - `#flag-display-nits` — number min `0`, default `0`, hint `0 = off`.
  - `#flag-decode-threads` — `num_threads (--num_threads)`, number min `-1`, default `-1`,
    hint `-1 = all cores`.
  - `#flag-norender-spotcolors` — checkbox `norender_spotcolors`, hint
    `skip spot-colour rendering`.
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

A visible `.preview-gauge` panel (`#preview-gauge`) sits inside the preview card directly
under `.preview-frame` / the revealer. It is rendered in `previewCard()` whenever a result
exists and in `loadingCard()` while a job is in flight (with `measuring…` placeholders and
class `preview-gauge-loading`, plus the note `live gauge · Blood wasm runs in the browser.`).
It always shows:

1. **Conversion quality** (`#gauge-quality`, `conversion quality`):
   - Encode (PNG/JPEG/WebP upload): the worker returns the exact source RGBA pixels it
     encoded (`reply.source`, from `readPixelsExact`); the gauge compares them with the wasm
     round-trip decoded pixels (`reply.decoded`, `reply.decodedWidth/Height/Channels`). Text
     is `lossless ✓ · max Δ 0 · 0 pixels differ · vs original PNG` (format name from the
     extension) only when the round-trip is exact, or `max Δ N · P pixels differ · PSNR dB ·
     vs original PNG` otherwise. Color tone `good` when max Δ is 0, `warn` up to 2, `bad`
     above. With the default encode command (`./cjxl photo.png photo.jxl -d 0`) an encode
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
2. **Live speed** (`#gauge-speed`, `live speed`): `{reply.elapsedMs} ms · {MP} MP · {MP/s}
   MP/s` computed from the worker's codec-call `elapsedMs`, the image megapixels
   (`width * height / 1e6`) and `MP/s = MP / (elapsedMs / 1000)`.
3. **Parity gap / threshold** (`#gauge-parity`, `parity`): computed only from the live pixel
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
4. The gauge updates on every conversion (sample click, upload, `Run In Converter`) and is
   cleared in `revokeUrls()`/`clearOutput()` on errors. On an error the preview returns to the
   empty prompt and no stale gauge is shown.
5. **Report issue on parity FAIL (normative):** `formatParityGap` also returns `passed`
   (`true` on PASS, `false` on FAIL, `null` when no reference exists). Only when
   `passed === false` (`maxDiff / 255 > 6.1e-5`) `previewGauge()` renders
   `<a id="report-issue" class="btn primary sm report-issue" target="_blank"
   rel="noopener">Report Issue on GitHub</a>` inside the gauge. `buildIssueUrl()` builds
   `https://github.com/Kyza/blxl/issues/new?title=<encoded>&body=<encoded>` with title
   `Converter parity FAIL: <file> (<encode|decode>)` and a body containing converter kind,
   active command, file name, dimensions, input size, output size, conversion quality text,
   parity gap text, speed text, browser user agent, and the line
   `Attach the input file only if it can be shared publicly.` The body never contains image
   bytes. The button is hidden when parity passes or no reference exists, and is cleared in
   `revokeUrls()` / `clearOutput()` (`ui.issueUrl.val = ''`).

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
- The worker always calls `blxl_decode_args` / `blxl_encode_args` with the UTF-8 command
  line (`args`), so CLI validation is the shared Blood CLI parser. Status-3 parser/validation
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
  is wired in native `djxl` only; the wasm converter parses and ignores it.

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

- Rail: `RESULTS`; `120-file corpus vs libjxl v0.13.0 djxl.`
- Stat tiles: `corpus decode` `120 / 120`, `within 6.1e-5` `120 / 120`,
  `shape mismatches` `0`, `conformance decode` `38 / 38`, `conformance match` `34 / 38`.
- Table of the 7 files that were above `6.1e-5` before the final parity pass, now all within
  it with 0 samples over (exact values):
  `candle.jxl` `1.33514e-05` `0`;
  `tirr_photo.jxl` `5.9773e-05` `0`;
  `multiple_layers_noise_spline.jxl` `2.6226e-06` `0`;
  `conformance_test_images/bike.jxl` `1.37091e-05` `0`;
  `conformance_test_images/bike_5.jxl` `1.37091e-05` `0`;
  `conformance_test_images/animation_spline.jxl` `1.19209e-06` `0`;
  `conformance_test_images/animation_spline_5.jxl` `1.19209e-06` `0`.
- Note: `jxl_cli also differs (candle 0.00128, tirr_photo 0.2718, bike 0.000248,
  multiple_layers_noise_spline 0.000366, animation_spline 0.000154).` and
  `tolerance 6.1e-5 · 2026-12-25 · ./jxl_tools compare FILE.jxl`.
- Gates code panel (`statusPanel('gates', [...], true)`, lines wrapped in `.tok.tok-cmd`):
  `blood check && blood test`, `bandage`,
  `blood lint cli jxl blxl djxl cjxl jxltran cjxl_tiny tools jxl_wasm site bench`.
- Recorded outcomes (`statusPanel('recorded outcomes', GATES_OUTCOMES)` — exact strings
  kept, tokens wrapped in `.tok.tok-good` / `.tok.tok-bad` / `.tok.tok-warn`):
  - `blood check → ok: check` (`ok: check` good/green)
  - `blood test → picked=672 executed=672 passed=672 failed=0 (fresh run with BLOOD_NO_VERDICT_CACHE=1)`
    (`picked=672`, `executed=672`, `passed=672`, `failed=0` good/green; a non-zero
    `failed=` is bad/red). Full output: `ok listed=0 picked=672 executed=672 passed=672
    failed=0 skipped=0 refused=0`.
  - `bandage → no findings in 177 files · 1.9% duplicated, 59 suppressed` (good/green) —
    current full output: `no findings in 177 files` / `1.9% duplicated, 59 suppressed`;
  - `bandage complexity → no findings in 177 files · 8 suppressed` (good/green) — current
    full output: `no findings in 177 files` / `8 suppressed`
  - `blood lint cli jxl blxl djxl cjxl jxltran cjxl_tiny tools jxl_wasm site bench → ok: 0 lint findings`
    (good/green)
- Code panel with the `jxl_wasm/main.blood (blxl_decode)` snippet (unchanged ABI).
- Source caption: `source: docs/CHECKLIST.md · README.md · jxl_wasm/main.blood`.

### 4.5 Benchmarks

All benchmark data shown on the page comes from **`site/bench.json`**, produced separately
by the bench tool's site-export mode. `site.main` never runs benchmarks:

```
./bin/bench --site-json site/bench.json --runs 20 --warmup 3 --threads both
```

To iterate faster, either regenerate the already-served data directly with
`./bin/bench --site-json site/dist/bench.json --runs 20 --warmup 3 --threads both` (no site
rebuild; note `site.main` recreates `site/dist`, so write `bench.json` to `dist` after running
`site.main` if you use this path), or run `site.main` with `--bench FILE` to pick another
export (default `site/bench.json`). If the bench file is missing, `site.main` prints
`note: bench data not found at <file>; site will show benchmark data unavailable`, exits 0,
and does not write `<out>/bench.json`; the page then shows the graceful
`benchmark data unavailable` state (the live conversion gauge does not read `bench.json`).

`site/site.js` fetches `./bench.json` at runtime; there are no hardcoded benchmark numbers
in `site.js`. If the fetch fails, every benchmark block shows the short note
`benchmark data unavailable` instead of crashing. The document is
`{"schema":"blxl-site-bench-v1", ...}` with `generated_utc`, `command`, `runs`, `warmup`,
`threads`, `hyperfine`, `host`, `corpus_root`, `corpus_runs`, `corpus_warmup`, `tools`,
`decode`, `corpus`, `encode`, `tiny`, `transcode`, `sizes` and `conformance`.
Current tracked export: 118,041 B, generated `2026-12-26T06:10:33.092905738Z`, runs 20,
warmup 3, threads `1` and `max`, `host` `Intel(R) Core(TM) Ultra 9 290HX Plus`, 24 logical
CPUs, command
`/home/kyza/Projects/blxl/bin/bench --site-json site/bench.json --runs 20 --warmup 3 --threads both`.
Decode winners across the 20 featured rows: `jxl_cli` 16, `blxl` 4
(`photographic/zoltan_tasi_unsplash.jxl` threads 1 and max,
`photographic/dice.jxl` max, `features/green_queen_vardct_e3.jxl` max), `djxl` 0; total
mean ms `blxl` 1295.6, `djxl` 1841.7, `jxl_cli` 1091.3. RSS row winners: `jxl_cli` 18,
`blxl` 2 (`conformance/alpha_nonpremultiplied.jxl` threads 1 and max); Blood has lower RSS
than `djxl` on 20/20 rows and than `jxl_cli` on 2/20;
featured RSS avg `blxl` 49.9, `djxl` 73.9, `jxl_cli` 36.4 MiB. Corpus winners
across the 184 rows: `jxl_cli` 127, `blxl` 57, `djxl` 0; total mean ms `blxl` 16,107.8,
`djxl` 24,345.6, `jxl_cli` 14,351.5; Blood beats `djxl` on 181/184 and `jxl_cli` on 57/184.
Encode (4 samples; sizes identical in both modes, so the 4-sample total is the same per
mode): Blood total 825,429 B vs libjxl 866,269 B (0.9529x, -40,840 B). Max-thread encode
ms Blood/libjxl: flowers 164.0/92.6, night 130.8/66.1, codec_wiki 494.0/132.9, gui
238.4/57.8; single-thread: flowers 343.49/318.7, night 351.36/185.15, codec_wiki
1465.98/787.67, gui 681.32/262.78. Peak RSS max MiB Blood/libjxl: flowers 105.6/43.1, night
101.6/35.4, codec_wiki 389.6/165.3, gui 211.0/97.6. Tiny: ours 3.4948 ms / 2,852 B vs ref
4.5665 ms / 2,458 B. Transcode: ours 1.0831 ms / 420,065 B vs ref 1.8342 ms / 420,065 B.

- **Implementations legend** (`implLegend()`, `#impl-legend`, near the top of the band):
  four groups:
  - `Blood · blxl` — Blood: combined CLI `blxl` plus Blood binaries `djxl`, `cjxl`,
    `jxltran`, `cjxl_tiny`, `codec.wasm`; encoder + decoder + transcoder (crimson).
  - `C++ · libjxl` — C++ reference: `djxl`, `cjxl`, `jxltran`; encoder + decoder +
    transcoder (pink).
  - `C++ · libjxl-tiny` — C++ tiny encoder: `cjxl_tiny`; tiny encoder only (pink). Tiny is
    C++ (libjxl-tiny), **not Rust**; Blood also has its own Blood-port `cjxl_tiny` binary.
  - `Rust · jxl-rs` — Rust reference: `jxl_cli`; decoder only, no JPEG XL encoder (orange).
  Every chart legend, chart series, table header, table `data-label` and binary-size column
  uses these names: `Blood · blxl`, `C++ · libjxl djxl`, `C++ · libjxl cjxl`,
  `Rust · jxl-rs jxl_cli`,
  `C++ · libjxl-tiny cjxl_tiny`, and paired `Blood · cjxl_tiny` /
  `C++ · libjxl-tiny cjxl_tiny`, `Blood · jxltran` / `C++ · libjxl jxltran`.
- **Decode tool registry**: `DECODE_TOOLS` in display order:
  `blxl`, `djxl`, `jxl_cli`. `ENCODE_TOOLS`:
  `blxl`, `cjxl`. Every table, chart and winner calculation iterates these
  registries; a missing tool renders as `—` (`.num` cell with
  `title="not available: this tool failed or did not produce a result for this file"`) and is
  excluded from winner selection. `NULL_CELL = '—'`, `NULL_CELL_TITLE` is that title.

- **Featured decode** (`decode`): **10 real `.jxl` files from `testdata/corpus/jxl/`** —
  all four `photographic/*.jxl` plus diverse features/conformance files
  (`features/green_queen_vardct_e3.jxl`, `features/green_queen_modular_e3.jxl`,
  `features/bitdepth_16.jxl`, `conformance/bike_5.jxl`,
  `conformance/alpha_nonpremultiplied.jxl`,
  `conformance/patches_lossless.jxl`). The synthetic `gradient_lossy.jxl` /
  `gradient_lossless.jxl` are converter samples only and never appear in a benchmark
  table. Per file and per thread mode (`"1"`, `"max"`) the JSON carries width, height,
  bytes, the exact per-tool commands and for `blxl`, `djxl`, `jxl_cli`:
  `mean_ms`, `stddev_ms`, `min_ms`, `max_ms`, `median_ms`, `mps`,
  `ratio` (vs blxl), `rss_mean_mib`, `rss_max_mib`, plus `winner` (the fastest non-null
  tool). A tool that failed on a file is `null` in the export. The page shows
  speed bar charts for both thread modes (threads 1 and max; there is no thread-selection
  tab), each with one bar per non-null tool (shorter = faster, global linear scale per mode),
  separate **speed** tables for threads 1 and max (`file` plus
  `Blood · blxl`, `C++ · libjxl djxl`, `Rust · jxl-rs jxl_cli`),
  separate `peak memory (RSS, MiB) · shorter = less memory` charts for both
  thread modes, and separate **memory** tables for threads 1 and max (`file` plus the same
  three tools with `RSS (MiB)`). Null cells render `—` with the explanatory `title` and are
  never invented numbers; the winner is always the fastest non-null tool. Speed, memory and
  binary/output size are never mixed in one table.
- **Full corpus decode** (`corpus`): **all 184 `.jxl` files under `testdata/corpus/jxl/`**
  measured at threads 1 with `runs=3`, `warmup=1` (hyperfine per file, all three decoders;
  metadata recorded in `corpus.runs` / `corpus.warmup`). Each row has `suite`, `name`
  (relative to the jxl suite), `path`, `width`, `height`, `bytes`, `blxl`, `djxl`,
  `jxl_cli` (`mean_ms`, `mps`, or `null` when a tool failed)
  and `winner`. Current non-null counts: blxl 184, djxl 184, jxl_cli 184;
  null cells render `—` with the same explanatory title. The page shows
  totals/averages and the full 184-row **speed** table inside a closed `<details>`; the input
  size column is labelled `input bytes` (never `size`, so it cannot be mistaken for binary or
  output size).
- **Encode** (`encode`): 4 real PNG images from `testdata/corpus/gb82/` and
  `testdata/corpus/gb82-sc/` (`gb82/flowers-lossless.png`, `gb82/night-lossless.png`,
  `gb82-sc/codec_wiki.png`, `gb82-sc/gui.png`) at threads 1 and max, `blxl` (our `cjxl`)
  vs `libjxl` (`cjxl`) with `mean_ms`, `stddev_ms`, `min_ms`, `max_ms`,
  `median_ms`, `mps`, `ratio`, `rss_mean_mib`, `rss_max_mib`, `output_bytes`, `bpp`,
  `size_ratio` and `winner`. The page renders separate encode **speed** tables (`file`,
  `Blood · blxl`, `C++ · libjxl cjxl`), **memory** tables (`file`,
  `Blood · blxl RSS (MiB)`, `C++ · libjxl cjxl RSS (MiB)`) and **output size** tables
  (`file`, `Blood · blxl size`, `C++ · libjxl cjxl size`) for
  both thread modes inside a closed `<details>`.
- **Tiny / transcode** (`tiny`, `transcode`): Blood `cjxl_tiny` vs C++ libjxl-tiny
  `cjxl_tiny` (256×192 PFM sample, `-d 1.0`) and Blood `jxltran` vs C++ libjxl
  `jxltran` (`--container=no` on a real corpus `.jxl`), both with the same statistics,
  output size, commands and `winner`. Each is rendered as separate **speed** (`input`,
  `Blood · cjxl_tiny`, `C++ · libjxl-tiny cjxl_tiny` / `Blood · jxltran`,
  `C++ · libjxl jxltran`; `.pair-table`), **memory** (`input`, `Blood · <tool> RSS (MiB)`,
  `C++ · libjxl… <tool> RSS (MiB)`) and **output size** (`input`, `Blood · <tool> size`,
  `C++ · libjxl… <tool> size`) tables. Tiny is C++ (libjxl-tiny), not Rust.
- **Sizes** (`sizes`): `bench --sizes` rows (`name`, `kind`, `path`, `bytes`, `kib`,
  `reference`, `ratio`) and `totals` (`ours_bytes`, `ours_count`, `reference_bytes`,
  `reference_count`, `jxl_cli_bytes`, `ratio`). `reference_bytes`/`reference_count` are
  the 4 references other than `jxl_cli` (`ref djxl`, `ref cjxl`, `ref jxltran`,
  `ref cjxl_tiny`); `jxl_cli_bytes` is
  reported separately. The combined `blxl` entry has no reference counterpart:
  `reference` is `""` and `ratio` is `null` in the export (the UI also treats `blxl` as
  no-reference when an older export still has a `ref djxl` link). Current measured sizes
  (11 entries in `sizes.binaries`): Blood `blxl` 4,879,008 B, `djxl` 2,322,296 B,
  `cjxl` 3,495,296 B, `jxltran` 1,361,040 B, `cjxl_tiny` 973,232 B, `codec.wasm`
  2,789,524 B; C++ libjxl `ref djxl` 362,768 B, `ref cjxl` 207,104 B, `ref jxltran`
  986,664 B; C++ libjxl-tiny `ref cjxl_tiny` 309,792 B; Rust jxl-rs `jxl_cli`
  80,877,936 B.
  Totals: Blood (including combined blxl + codec.wasm) 6 binaries 15,820,396 B /
  15,449.61 KiB vs references 4 binaries 1,866,328 B / 1,822.59 KiB = 8.48x, plus
  `Rust · jxl-rs jxl_cli` 80,877,936 B / 78,982.36 KiB.
  - **Visible binary sizes matrix** (`benchSizesBlock()`, `#bench-sizes`, top level of the
    benchmarks band — not inside a closed `<details>`): a `.sizes-table.size-matrix` with
    the 4 implementation producers as columns (`Blood · blxl`, `C++ · libjxl`,
    `C++ · libjxl-tiny`, `Rust · jxl-rs`) and the 7 binary kinds as rows (`blxl`, `djxl`,
    `cjxl`, `jxltran`, `cjxl_tiny`, `codec.wasm`, `jxl_cli`). All 11 entries in
    `sizes.binaries` appear exactly once:
    `Blood · blxl` holds the 6 Blood binaries; `C++ · libjxl` holds `ref djxl`,
    `ref cjxl`, `ref jxltran`; `C++ · libjxl-tiny` holds `ref cjxl_tiny`;
    `Rust · jxl-rs` holds `jxl_cli`. Each populated cell shows the byte count (`.size-ours` for Blood,
    `.size-ref` for references, coloured with the producer's `--tool-color` via
    `.size-cell.tool-*`) with KiB as a secondary line (`.size-kib`) and the export path in
    `title`; where the export name differs from the row (`ref djxl`, `ref cjxl`,
    `ref jxltran`, `ref cjxl_tiny`), `.size-bin-name` shows its language + implementation
    label via `sizeBinLabel()`/`SIZE_BIN_LABEL`. Cells for anything an implementation does
    not produce are literally empty `<td class="num size-blank">` cells — no `n/a`, `—` or
    `-` (in particular `Rust · jxl-rs` × `cjxl` is blank); current matrix has 11 populated
    and 17 blank cells. Captions: `blank = this implementation does not produce that
    binary.`, `blxl is the combined CLI; no reference implements everything it does.`,
    `C++ · libjxl includes the reference djxl, cjxl and jxltran binaries.`,
    `C++ · libjxl-tiny produces cjxl_tiny.`,
    `Rust · jxl-rs (jxl_cli) is a separate reference implementation.`
    Ratios are shown only where a counterpart exists (`.size-ratio` with `.size-ratio-bad`
    warning amber above 1 and `.size-ratio-good` green below 1); `blxl` and `codec.wasm`
    have no reference and no ratio. The `.size-totals` line is `Blood (including combined
    blxl + codec.wasm) 6 binaries 15,820,396 B / 15,449.61 KiB vs references 4 binaries
    1,866,328 B / 1,822.59 KiB = 8.48x · Rust · jxl-rs jxl_cli 80,877,936 B / 78,982.36
    KiB · Blood binaries are currently larger than the references.` All numbers come from
    `sizes` in `bench.json`. The raw `codePanel('binary sizes', sizesLines())` copy stays at
    the end of the band; `sizesLines()` prints each paired Blood binary and its reference on
    one line (both byte/KiB values, ratio, reference label) and skips the separate
    `kind: "reference"` duplicate rows, while reference-only binaries keep one line each.
- **Conformance** (`conformance`): `status`, `summary` (`passed`, `failed`, `skipped`,
  `total`) and `cases` (the libjxl/bench-compatible rows). Current run: 10 passed, 10
  failed, 4 skipped (24 cases); the 10 fails are due to 8-bit quantized/dithered
  `ref.png` and libjxl `djxl` matches blxl's max_abs/rmse to six decimals.
  - Status cell renders a `.status-pill` with visible text: `PASS` (`.pill-pass`, green),
    `FAIL` (`.pill-fail`, red) or `SKIP` (`.pill-skip`, amber). Each `<tr>` carries
    `conf-row conf-pass|conf-fail|conf-skip` (subtle row tint and a coloured left bar).
  - `peak error` and `rmse` cells get `.conf-over` (red bold) when over the limit
    (`frame0_compare_npy.actual_peak_error > peak_error` or
    `actual_rmse > rmse_limit`; `peak_error` falls back to `rmse_limit` when absent) and
    `.conf-ok` (green) when within; skipped rows with no comparison show `n/a`.
    Current run: 17 over-limit cells and 23 within-limit cells.
- **Win highlighting:** every benchmark speed table (featured decode, full corpus,
  encode, tiny, transcode) marks the fastest cell per row (lowest `mean_ms`; all ties are
  marked) with `td.win` **and** a visible `▲` mark (`span.win-mark`) plus
  `title="fastest (lowest mean ms)"` — never colour alone. The pure JS helpers
  `winIndex(values)` and `winFlags(values)` compute the winners; `toolWinFlags(tools)`
  maps them to the tool cells. `winCell(text, isWin, label)` applies the ONE uniform Blood
  red winner style (`rgba(220, 31, 58, .16)` background, inset 2px left bar, bold) to the
  winner only; there are no per-tool winner classes and table body cells are not coloured
  by tool (column headers use the language colours). The `BENCH_TABLE_PROBLEMS []` /
  `BENCH_COUNTS` (`decode [10,10]`, `corpus 184`, `encode [4,4]`, `pairs [1,1]`,
  `winCells 214`) contract is unchanged.
- **Memory usage:** the featured decode chart block shows, right after the two speed charts,
  two `peak memory (RSS, MiB)` charts with `benchMemoryChart('1')` and
  `benchMemoryChart('max')`, each under its own mini-label (`peak memory (RSS, MiB) ·
  threads: 1 (matched) · shorter = less memory` and `... threads: max (machine default) ...`)
  — the same 10 real corpus images, one bar per non-null tool
  (`blxl`/`djxl`/`jxl_cli`) scaled to the max `rss_mean_mib`
  in that mode, values `mean (max N)` MiB, coloured with the same tool colours
  (`.mem-list`, `.mem-item`, `.mem-bar`). Separate memory tables follow for threads 1 and
  max (`benchMemoryTable`, encode `encodeMemoryTable`, pair `pairMemoryTable`). RSS cells
  are not tool-coloured; a null tool renders `—` with the explanatory title, and the lowest
  mean RSS per row gets `.rss-win` with the same Blood red background/left bar as `.win`,
  bold, plus a visible `▼` (`span.rss-mark`) and
  `title="lowest memory (lowest mean RSS)"`. There are 80 RSS cells (60 decode, 16 encode,
  2 tiny, 2 transcode) and 30 `.rss-win` cells/marks (one per row across the decode, encode,
  tiny and transcode tables).
- **Legend:** `Blood · blxl` (crimson `#dc1f3a`), `C++ · libjxl djxl` (Linguist C++ pink
  `#f34b7d`), `Rust · jxl-rs jxl_cli` (Linguist Rust orange `#dea584`),
  `C++ · libjxl cjxl` (C++ pink), `C++ · libjxl-tiny cjxl_tiny` (C++ pink),
  `shorter = faster · ▲ = fastest · ▼ = lowest RSS`.
  There are no thread-selection tabs: both thread modes (threads 1 and threads max) are
  rendered for every speed and memory chart and table. The same language colours are used on
  chart bars, chart labels, table headers, implementation legend and size-matrix producer
  headers and values; only the winner highlight stays uniform Blood red.
- **Bench modes code panel** (`statusPanel('bench modes', modesLines())`) is derived from
  `bench.json` and colour-coded via the same status tokens: `--sizes` values, `--all`
  section statuses (`decode=ok corpus=ok encode=ok sizes=ok conformance=fail tiny=ok
  transcode=ok`; `=ok` tokens green, `=fail` red, `=skipped` amber), `--conformance`
  summary (`10 passed` green, `10 failed` red, `4 skipped` amber), `--tiny`,
  `--transcode` and `--encode` rows.
- Source caption: `source: <command> · generated <generated_utc> · <hyperfine> · runs N ·
  warmup N · corpus runs 3 · Blood blxl <path> · C++ libjxl djxl <path> · Rust jxl-rs jxl_cli
  <path>`.

#### Corpus browser

`site/main.blood` scans `testdata/corpus/{jxl,gb82,gb82-sc}` at build time, copies every
image and each suite's `LICENSE` into `site/dist/corpus/<suite>/...` (skipping
`archives/`, `.gitignore`, `README.md` and `generate_references.sh`) and writes
`site/dist/corpus.json`:

```json
{"source":"imazen/codec-corpus","release":"v1.1.0","available":true,
 "suites":[{"name":"jxl","available":true,"images":184,"license":"corpus/jxl/LICENSE"}, ...],
 "images":[{"suite":"jxl","name":"conformance/bike.jxl",
             "path":"corpus/jxl/conformance/bike.jxl",
             "bytes":0,"width":0,"height":0}, ...]}
```

Dimensions come from the JXL file header (`jxl.parse_jxl_file` + `jxl.read_file_header`)
for `.jxl` and from the PNG IHDR chunk for `.png`. When `testdata/corpus` is absent the
generator still exits 0, prints a `note: corpus not found ...` line and writes
`corpus.json` with `"available":false` and an empty `images` array. The page renders a
closed `<details id="corpus-browser">` listing **all 219 images** (184 jxl + 25 gb82 + 10
gb82-sc) with suite, dimensions, bytes and a downloadable link whose href is the served
`corpus/<suite>/<name>` path, plus counts per suite and the `imazen/codec-corpus v1.1.0`
credit and per-suite LICENSE links. If unavailable the page shows `corpus unavailable`.

### 4.6 Decoder

- Rail: `DECODER`; `ISO/IEC 18181 · modular + VarDCT.`
- Feature cards (current):
  - `entropy`: hybrid uint, huffman, ANS, context maps, LZ77
  - `modular`: MA tree, predictors, RCT, palette, squeeze, multi-group tiles
  - `VarDCT`: IDCT 2–256, rDCT, AFV, Hornuss, dequant, block context, LF/HF, groups, LF smoothing
  - `render`: gaborish, EPF, upsampling, chroma 4:2:0/4:2:2/4:4:0, YCbCr, XYB→RGB, CMS colour transforms, Rec.2408 tone mapping, dither, orientation
  - `features`: patches, splines, blending, noise synthesis
  - `frames`: multi-frame/animation, 4 reference slots, LF frames, preview frames, progressive VarDCT, partial decode
  - `channels`: alpha/spot channels, ICC parsing, float bit depths, frame name/duration, premultiplied alpha
  - `api`: decode_codestream, decode_codestream_f32, decode_codestream16, decode_codestream_frames_f32, decode_codestream_f32_partial, decode_codestream_f32_with_callback, streaming Decoder (BOX/BOX_COMPLETE/FRAME_PROGRESSION/JPEG_RECONSTRUCTION events, box getters), parse_jxl_file, metadata_out, preview_out, icc_out, orig_icc_out, no_coalescing, APNG, File.has_box
- Remaining gap callout (`not yet`): `CMYK/LUT ICC profiles · wasm converter ignores JPEG
  reconstruction and JPEG output flags.`
- Commands code panel: `./blxl info FILE.jxl`, `./blxl debug FILE.jxl`, `blood test`.
- ABI output layout code panel (unchanged 16-byte header: status, width/codestream length,
  height/0, channels/0, payload).
- Full djxl option suite: `optionSuite('djxl', DJXL_OPTIONS, './djxl in.jxl out.png',
  'docs/reference/djxl-help.txt · -vv')`.
- Source caption.

### 4.7 Encoder

- Rail: `Blood · blxl encoder (jxl_wasm) · modular + VarDCT · round-trips Blood · C++
  libjxl · Rust jxl-rs.`
- Facts:
  - `lossless modular · 1–16 bit · 1/2/3/4 channels · multi-group`
  - `VarDCT lossy: cjxl -d > 0 · distance, --effort (quant field, CfL, AQ), --resampling/--already_downsampled, --epf, --gaborish, --faster_decoding, --intensity_target, --container; -d 0 stays lossless modular`
  - `progressive: --progressive (-p) · --progressive_ac (3 passes, 4/2 downsampling) · --qprogressive_ac (2 passes, shift 1, downsampling 2) · --progressive_dc (VarDCT LF frames 1/2) · --group_order/--center_x/--center_y (center-first TOC)`
  - `parity options: --ec_resampling · --upsampling_mode (0 nearest, 1 pixel dots) · --keep_invisible · --alpha_distance · --output_mode (2 = jxlp) · --num_reps · --frame_indexing`
  - `modular tuning: --modular_predictor · --modular_colorspace · --modular_group_size · --modular_nb_prev_channels · --modular_palette_colors · --iterations · --responsive`
  - `streaming hints: --streaming_input (PPM/PGM, fallback warning) · --streaming_output (buffered) · --buffering (-1..3 hint)`
  - `encode speed: encoder pass 2 (cdbc078, merged a0a642e): 35 PNGs 20,491.7 ms → 8.718 s ± 0.047 s default threads (5.36x vs original 46,729.1 ms), peak RSS 830.2 → 563.9 MiB; BLOOD_THREADS=1 39,285.9 → 23.692 s; 4-sample max ms flowers 199.7 → 180.82, night 363.2 → 169.93, codec_wiki 1601.3 → 642.90, gui 925.7 → 307.26; codec_wiki max RSS 707.8 → 438.70 MiB; output byte-identical 9,358,455 B vs libjxl 9,459,644 B (0.9893x)`
  - `VarDCT alpha: modular extra channel · Gray and Gray+alpha stay Gray; --strip_alpha on both paths (native cjxl; wasm converter still rejects RGBA VarDCT)`
  - `ANS entropy · MA-tree contexts · 14 predictors · RCT · palette · squeeze`
  - `ISOBMFF container · --container=0|1`
  - `input formats: PNG 1/2/4/8/16-bit, interlaced, tRNS, metadata · PNM · PAM · PFM · PGX · JPEG · GIF · APNG (first frame) · JXL`
  - `metadata boxes: ICC / Exif / XMP / JUMBF (CLI and library API)`
  - `metadata options: -x color_space / icc_pathname / exif / xmp / jumbf / strip`
  - `EncodeOptions: frame_name, extra_channel_name, alpha_associated, codestream_level · cjxl --codestream_level=5|10, --premultiply=-1|0|1`
  - `round-trips through Blood blxl · Rust jxl-rs jxl_cli · C++ libjxl djxl`
- Callout (`modular + VarDCT`): `cjxl -d > 0 writes VarDCT (libjxl-tiny-derived); -d 0 or
  --modular=1 stays lossless modular. Native cjxl supports VarDCT alpha and Gray/Gray+alpha;
  the wasm converter still rejects RGBA VarDCT.`
- Commands: `./cjxl photo.png photo.jxl -d 1`, `./cjxl photo.png photo.jxl -d 0`,
  `./blxl decode photo.jxl out.png`, `./djxl photo.jxl out.png`.
- The showcase wasm converter (`jxl_wasm/main.blood`) applies the same rule as `cjxl`:
  empty args default to distance 1.0; `lossless = distance == 0.0 || modular == 1`, so
  `-d 0`, `--modular=1` or `--quality=100` call `jxl.encode_modular_lossless_container`,
  while other args call `jxl.encode_vardct_srgb` with `--effort`, `--distance`/`--quality`
  and `--container=1` (grayscale input expanded to RGB; RGBA returns status 3 with
  `VarDCT encoding does not support alpha channels; use --modular=1 or -d 0 to encode with
  modular lossless instead.`). The legacy `blxl_encode` export stays modular lossless.
- Input formats are PNG 1/2/4/8/16-bit + Adam7 interlace + tRNS + metadata, PNM, PAM, PFM,
  PGX, JPEG, GIF, APNG (first frame) and JXL. Metadata/ICC passthrough and `-x color_space=...`,
  `-x icc_pathname=...`, `-x exif=...`, `-x xmp=...`, `-x jumbf=...`, `-x strip=...` are
  supported (`jxl/encode/color_encoding_writer.blood`, `jxl/icc/icc_encode.blood`).
- API code panel: `encode_modular_lossless`,
  `encode_modular_lossless_samples`, `encode_modular_lossless_container`,
  `encode_modular_lossless_with_boxes`.
- Full cjxl option suite: `optionSuite('cjxl', CJXL_OPTIONS, './cjxl photo.png photo.jxl',
  'docs/reference/cjxl-help.txt · -vvvv')`.
- Source caption.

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

**cjxl (61):** 37 supported, 9 partial, 15 ignored, 0 rejected.
- supported: `-V/--version`, `--quiet`, `-v/--verbose`, `-h/--help`, `--container=0|1`,
  `--disable_output`, `--num_threads` (honored: caps encode workers; `-1` default, `0` = 1
  worker/no multithreading, `N` = min(N, pool width); the encode status line prints the
  effective count), `--codestream_level` (native cjxl: `-1` default, `5` or `10`; 5/10 force
  a container with a `jxll` box, 10 writes level 10; invalid values print
  `Setting --codestream_level failed.` / `EncodeImageJXL() failed.` and exit 1; the wasm
  converter parses and ignores it), `--premultiply` (native cjxl: `1` = associated alpha,
  `0` or `-1` = non-premultiplied; validated only for alpha input, invalid values print
  `premultiply must be one of: -1, 0, 1.` / `EncodeImageJXL() failed.` and exit 1; the wasm
  converter parses and ignores it), `-e/--effort` (validated 1..10, 11 with
  `--allow_expert_options`; honored by VarDCT: quant field, CfL at effort >= 5, AQ at
  effort >= 7, gaborish default at effort >= 5 and distance-based EPF; native and wasm),
  `--strip_alpha` (native cjxl: `-1` encoder chooses (strip opaque on lossy, keep on
  lossless), `0` keep, `1` strip, `2` strip if fully opaque; both paths; wasm converter
  ignores), `--intensity_target` (native cjxl: `>0` writes tone-mapping metadata and scales
  opsin absorbance; `0` uses PQ 10000, HLG 1000, SDR default; both paths; wasm converter
  ignores), `--faster_decoding` (native cjxl VarDCT: 0..4; tier 2 drops EPF pass 0, tier
  3+ drops EPF, tier 4 disables gaborish; wasm converter ignores), `--resampling` (native
  cjxl: 1/2/4/8 box downsample + signal upsampling on VarDCT and modular; default `-1`
  uses 2 for distance >= 10; wasm converter ignores), `--already_downsampled` (native cjxl:
  input is already downsampled, display size is width*resampling x height*resampling;
  requires `--resampling >= 0`; wasm converter ignores), `--epf` (native cjxl VarDCT: `-1`
  derives from distance, `0..3` explicit EPF iterations; wasm converter ignores),
  `--gaborish` (native cjxl VarDCT: `-1` libjxl default, `0` off, `1` on (inverse gaborish
  in XYB); wasm converter ignores), `-p/--progressive` (native cjxl: implies
  `--progressive_ac`, `--progressive_dc=1` and `--group_order=1` when unset; wasm converter
  ignores), `--progressive_ac` (native cjxl: 3 AC passes (2x2, 3x3, full; shift 0;
  downsampling 4, 2) for VarDCT and modular; wasm converter ignores), `--qprogressive_ac`
  (native cjxl: 2 AC passes (shift 1 then 0; downsampling 2) for VarDCT and modular; wasm
  converter ignores), `--progressive_dc` (native cjxl VarDCT: `1` = one modular LF frame at
  `lf_level` 1, `2` = two modular LF frames at `lf_level` 2 then 1; ignored for modular per
  libjxl; `>2` or with resampling rejected; wasm converter ignores), `--group_order` (native
  cjxl: `1` = center-first TOC group permutation, `0` = scanline order; wasm converter
  ignores), `--center_x` / `--center_y` (native cjxl: center for center-first group
  ordering; require `--group_order=1`; `-1` = image center; wasm converter ignores),
  `-a/--alpha_distance` (native cjxl VarDCT alpha: `0` = lossless alpha, `-1` follows the
  frame distance, `0..25` explicit; negative or >25 fails `Setting alpha distance failed.` /
  `EncodeImageJXL() failed.` and exits 1; wasm converter ignores), `--keep_invisible` (native
  cjxl: `0` zeroes RGB where alpha is 0, `1` preserves it; `-1` default preserves for
  lossless and zeroes for lossy; wasm converter ignores), `--ec_resampling` (native cjxl:
  `-1/1/2/4/8` extra-channel resampling for VarDCT and modular alpha; defaults to the
  colour resampling and clamps up to it; writes frame-header `ec_upsampling` and codes the
  extra channel at `ceil(display / ec_resampling)`; wasm converter ignores),
  `--upsampling_mode` (native cjxl: `-1` default kernels, `0` nearest neighbour, `1` pixel
  dots (custom 5x5 weights at 2x/4x/8x); mode `2` is accepted only at factor 1 and rejected
  at 2/4/8 with `JxlEncoderSetUpsamplingMode() failed.`; wasm converter ignores),
  `-P/--modular_predictor` (native cjxl modular: `-1` automatic, `0..13` fixed, `14` best of
  5/6, `15` variable per context leaf; wasm converter ignores),
  `-C/--modular_colorspace` (native cjxl modular: `-1` automatic, `0` no RCT, `1..41` forced
  RCT; wasm converter ignores), `-g/--modular_group_size` (native cjxl modular: `-1`
  automatic, `0..3` `group_size_shift` (`128 << shift`); wasm converter ignores),
  `-E/--modular_nb_prev_channels` (native cjxl modular: `-1` default, `0` none, `1` one,
  `2..11` two previous-channel properties; wasm converter ignores),
  `--modular_palette_colors` (native cjxl modular: `-1` default, `0` disables the palette,
  `N` caps the palette at N colours; wasm converter ignores), `-I/--iterations` (native cjxl
  modular: `-1` automatic, `0` disables the MA tree, `1..100` percent of pixels sampled for
  tree learning; wasm converter ignores), `-R/--responsive` (native cjxl modular: `1`
  enables squeeze and default RCT 6, `0` disables, `-1` default; wasm converter ignores),
  `--num_reps` (native cjxl: repeats encoding and reports libjxl-style min/second/geomean
  stats; `0` non-quiet prints `JPEGXL_TOOLS_CHECK: stats.Print(num_worker_threads)` and exits
  1, quiet writes 0 bytes and exits 0; wasm converter ignores), `--frame_indexing` (native
  cjxl: starting with `1` appends the single-frame `jxli` box (`OFCi` = codestream header
  length, `TNUM=1`, `TDEN=1000`, `Ti=0`, `Fi=1`); wasm converter ignores).
- partial: `-d/--distance` (0 = lossless modular; >0 VarDCT lossy; the wasm converter
  follows the same rule: empty args/default distance 1.0 -> VarDCT, while the site's default
  encode command passes `-d 0`), `-q/--quality` (mapped
  to distance; 100 = lossless), `-m/--modular` (1 = force modular lossless; 0 = encoder
  chooses), `-x/--dec-hints` (`-x key=value` supports `color_space`, `icc_pathname`,
  `exif`, `xmp`, `jumbf`, `strip`), `--allow_expert_options` (allows effort 11),
  `--buffering` (native cjxl: `-1..3` accepted as a buffering hint; output is always
  buffered; wasm converter ignores), `--streaming_input` (native cjxl: PPM/PGM accepted;
  other inputs print `Warning PPM/PGM streaming decoding failed, trying non-streaming
  mode.` and fall back; input is read in full; wasm converter ignores),
  `--streaming_output` (native cjxl: accepted; output is buffered and byte-identical to the
  default; wasm converter ignores), `--output_mode` (native cjxl: `-1/0/1` write a buffered
  `jxlc` codestream; `2` writes a `jxlp` container with `ftyp` minor 1 and the codestream
  header in the first box; invalid values fail `Setting option id 40 failed.` /
  `EncodeImageJXL() failed.` and exit 1; wasm converter ignores).
- ignored (parsed and validated, no encoder effect): `--compress_boxes` and `--brotli_effort`
  (Blood `pkg/brotli` has no encoder), `-j/--lossless_jpeg`, `--allow_jpeg_reconstruction`,
  `--jpeg_reconstruction_lfs`, `--jpeg_reconstruction_cfl` (parsed/validated only: Blood
  `pkg/image` decodes pixels only and has no JPEG DCT coefficients/metadata for
  encoder-side lossless transcode/reconstruction), `--photon_noise_iso` / `--noise` (no
  noise synthesis/encoding path), `--dots` (dot generation not ported), `--patches` (patch
  dictionary/frame patches not ported), `--override_bitdepth`, plus the remaining
  level-4 modular/experimental options `--disable_perceptual_optimizations`,
  `--modular_lossy_palette` (no lossy modular palette quantization; accepted and the
  progressive warning is preserved), `-X/--pre-compact` and `-Y/--post-compact`
  (channel-wise palette and per-group local modular transforms are not implemented; parsed
  and validated only). The 4 remaining level-4 options whose per-option note reads `parsed
  and validated; no effect` are `--disable_perceptual_optimizations`,
  `--modular_lossy_palette`, `--pre-compact` and `--post-compact` (the badge still reads
  `parsed, ignored`). Native cjxl additionally supports VarDCT alpha (a modular extra
  channel) and keeps Gray/Gray+alpha input in Gray colour space; the wasm converter still
  expands grayscale to RGB and rejects RGBA VarDCT.

**djxl (28):** 24 supported, 4 partial, 0 ignored.
- supported: `-V/--version`, `--quiet`, `-v/--verbose`, `-h/--help`,
  `--bits_per_sample`, `--disable_output`, `--output_extra_channels`, `--output_frames`,
  `--icc_out` (writes output ICC profile, synthesized when needed), `--orig_icc_out` (writes
  original ICC profile), `--background`, `--alpha_blend`, `--print_read_bytes`,
  `--num_reps` (decodes N times, default 1), `--norender_spotcolors` (disables spot-colour
  rendering; native and wasm), `--no_coalescing` (writes one output per layer with libjxl
  names), `--num_threads` (honored: caps decode/render workers; `-1` default, `0` = 1
  worker/no multithreading, `N` = min(N, pool width); the decode status line prints the
  effective count), `--display_nits` (Rec.2408 tone map to peak nits; `0` = off; native and
  wasm), `--color_space` (matrix/TRC ICC transforms; invalid description fails with
  `Failed to parse color space <x>.`; native and wasm; CMYK/LUT ICC profiles are not
  converted), `--allow_partial_files` (native djxl: partial progressive decode; truncated
  non-progressive files still error with `Input file is truncated and there is no preview
  available yet.`; the wasm converter parses and ignores it), `-j/--pixels_to_jpeg`
  (native djxl: decodes to pixels and writes a lossy JPEG via `pkg/image.jpeg_encode`,
  baseline 4:4:4, default quality 95; skips the fallback warning; the wasm converter
  ignores it), `-q N/--jpeg_quality=N` (native djxl: JPEG quality 1..100, `0` clamps to
  1, default 95, values above 100 fail with `Encode failed`; implies `--pixels_to_jpeg`; the
  wasm converter ignores it), `--downsampling` (native djxl: libjxl progressive-pass hint
  with full output dimensions and the ds8 DC pause — `DecodeOptions.progressive_downsampling`
  via `Passes.downsampling_target` / `passes_for_downsampling`; the wasm converter maps
  2/4/8 to `downsampling_shift` 1/2/3, 1 and other values = 0), `-J/--reconstruct_jpeg`
  (native djxl: lossless JPEG reconstruction from `jbrd`, byte-identical to libjxl `djxl`
  on the corpus `jbrd` files; validates that the output is JPEG and that
  `--pixels_to_jpeg`/`--jpeg_quality` are absent, and reports
  `Error: could not decode losslessly to JPEG.` with exit 1 when reconstruction is
  unavailable; the wasm converter ignores it).
- partial: `--output_format` (png/apng, jpg/jpeg (lossless jbrd reconstruction when
  present), pnm family, pgx, npy, exif/xmp/jumbf; exr rejected), `--use_sjpeg` (accepted;
  `pkg/image` has no sjpeg path, so the normal JPEG encoder is used; the wasm converter
  ignores it), `--preview_out` (writes preview only for `.npy` output), `--metadata_out`
  (JSON for `.npy` output).

JPEG output behavior (native djxl, `.jpg`/`.jpeg`/`--output_format=jpg|jpeg`): without
`-j`/`-q` it tries lossless reconstruction from `jbrd`; on success it prints
the normal `JPEG XL decoder ...` banner, `Reconstructed to JPEG.`, and the libjxl
`Width x Height, N MP/s, N MB/s, N threads.` stats line (MB/s from the reconstructed
JPEG size; `--quiet` suppresses all of this), then writes the original JPEG bytes.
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
  - groups are nested `<details class="opt-group">` matching the help sections:
    cjxl: `Basic options` (6), `Advanced options` (16), `More advanced options` (17),
    `Options for experimentation / benchmarking` (12), `Modular mode options` (10);
    djxl: `Basic options` (4), `Advanced options` (10),
    `Options for experimentation / benchmarking` (14).
- Changing a checkbox or value updates the builder command in the next VanJS update and
  flashes `.builder-cmd` (200 ms `cmdFlash`); no interval or loop runs while idle.

## 6. Interfaces, provenance, limits, footer

### 6.1 Interfaces

- Rail: `INTERFACES`; `4 surfaces.`
- Tabs `Library`, `CLI`, `WASM` (`role="tab"`, `aria-selected`, VanJS `ui.tab`) switch code
  panels: library API list, CLI build/use commands, wasm build + ABI header.
- Surface cards: `jxl library` (`namespace jxl`), `blxl CLI`
  (`info, decode, debug, djxl, cjxl, version, help`), `djxl drop-in`
  (`png/pnm/pgx/npy/exif/xmp/jumbf + option suite`), `cjxl drop-in`
  (`modular lossless + VarDCT lossy, --container=0/1, resampling/loop filter/alpha/progressive/group-order/modular tuning options`), `jxl_wasm`
  (`wasm32 cdylib exports blxl_decode_args, blxl_encode_args` (legacy
  `blxl_decode`/`blxl_encode` unchanged)), `site`
  (`HTML + VanJS 1.5.2 + codec wasm worker`).
- Code panels list the implemented djxl flags (`--color_space`, `--display_nits`,
  `--preview_out`, `--icc_out`, `--orig_icc_out`, `--alpha_blend`, `--background`,
  `--output_extra_channels`, `--output_frames`, `--allow_partial_files`,
  `--print_read_bytes`, `--num_reps`, `--norender_spotcolors`, `--no_coalescing`) and
  encoder metadata boxes (`jxl.MetadataBox`, `jxl.wrap_jxl_container_with_boxes`,
  `jxl.encode_modular_lossless_with_boxes`; boxes ICC/Exif/XMP/JUMBF, CLI and library
  API).
- Source caption.

### 6.2 Provenance

- Band id `provenance`, label `PROVENANCE`.
- Exact statement: `a Blood implementation of JPEG XL (ISO/IEC 18181), drawing on jxl-rs,
  libjxl, libjxl-tiny and jxltran.`
- Facts: `ISO/IEC 18181-1:2024 · -2:2026 · -3:2025 · -4:2022`;
  `Blood 0.0.23 · workspace.blood`;
  `jxl-rs · libjxl · libjxl-tiny · jxltran · BSD-3-Clause · JPEG XL Project Authors ·
  licenses/ · NOTICE.md`;
  `Blood + small native C helper (jxl/native/quant_bias.c, statically linked) · no unsafe · UI: HTML/CSS/JS + VanJS 1.5.2 MIT + codec wasm worker`.
- Five links: github.com/Kyza/blxl, github.com/libjxl/libjxl, github.com/libjxl/jxl-rs,
  github.com/anomalyco/blood, ISO/IEC 18181-1:2024 (exact URLs in `site.js`).

### 6.3 Limits

- `blood`: `Blocked on Blood 0.0.23: jxltran --brob=compress has no Brotli encoder;
  target-architecture conditional compilation is unavailable for pure-Blood code (blxl is
  Blood plus a small native C helper in jxl/native/quant_bias.c, no unsafe, so the
  pure-Blood reciprocal fallback in jxl/vardct/approx_rcp.blood cannot be gated per target)
  and wasm FMA falls back to software fmaf; JPEG/GIF ICC/Exif/XMP metadata passthrough is
  unavailable because pkg/image decode returns pixels only.`
- `encoder`: `VarDCT lossy uses the libjxl-tiny-derived encoder; native cjxl supports
  VarDCT alpha (modular extra channel), Gray/Gray+alpha, resampling, EPF/gaborish/
  faster_decoding, intensity_target, CfL/AQ, progressive AC/DC (--progressive,
  --progressive_ac, --qprogressive_ac, --progressive_dc), center-first group order
  (--group_order/--center_x/--center_y), ec_resampling, upsampling_mode, keep_invisible,
  alpha_distance, modular tuning, output_mode, streaming hints, num_reps and frame_indexing.
  No JPEG/GIF metadata passthrough; APNG/GIF input uses the first frame only; JPEG input is
  a pixel re-encode, not lossless transcode. G20 remaining: frame settings, debug/stats,
  JPEG transcode; documented blockers: pre/post-compact, photon_noise/noise, dots, patches,
  modular_lossy_palette, compress_boxes/brotli_effort. The wasm converter still rejects
  RGBA VarDCT and ignores native-only cjxl options.`
- `decoder`: `120/120 corpus within 6.1e-5 (max 5.9773e-05). CMS converts matrix/TRC ICC
  profiles and --display_nits applies the Rec.2408 tone map; CMYK/LUT ICC profiles are not
  converted. JPEG output is implemented: lossless reconstruction from jbrd for
  .jpg/.jpeg/--output_format=jpg|jpeg and -J/--reconstruct_jpeg, plus pixel output
  (-j/--pixels_to_jpeg, -q/--jpeg_quality; grayscale input writes 3-component RGB).
  Streaming events: BOX, BOX_COMPLETE, FRAME_PROGRESSION and JPEG_RECONSTRUCTION;
  output-buffer callbacks are not emitted.`
- `cli`: `--num_threads is honored by djxl and cjxl. --color_space, --display_nits and
  --allow_partial_files are wired in djxl (--allow_partial_files native only);
  --reconstruct_jpeg/-J is supported in native djxl (wasm converter ignores). cjxl honors
  --codestream_level, --premultiply, --strip_alpha, --intensity_target, --resampling,
  --already_downsampled, --epf, --gaborish, --faster_decoding, --effort, --progressive/-p,
  --progressive_ac, --qprogressive_ac, --progressive_dc, --group_order, --center_x,
  --center_y, --ec_resampling, --upsampling_mode, --keep_invisible, --alpha_distance,
  --modular_predictor, --modular_colorspace, --modular_group_size,
  --modular_nb_prev_channels, --modular_palette_colors, --iterations, --responsive,
  --output_mode, --streaming_input, --streaming_output, --buffering, --num_reps and
  --frame_indexing (native; the wasm converter only applies --distance/--quality, --effort,
  --container, --modular and --num_threads). --downsampling is wired in native djxl (libjxl
  progressive-pass hint, full output dimensions; ds8 DC pause) and mapped to
  downsampling_shift in the wasm converter. Remaining parsed-only cjxl flags:
  --disable_perceptual_optimizations, --modular_lossy_palette, --pre-compact and
  --post-compact (see option suites).`
- `performance`: `Two decode passes closed the post-parity gap: scratch reuse,
  straight-line 8/16/32-point IDCT kernels, f32 approx reciprocal correction and vector
  dequant fast path, then eight-column f32x8 IDCT for 64/128/256 blocks, vectorized
  RGB/RGBA interleave, zero-clone patch planes and streamed 8-bit XYB decode. Measured
  native single-thread has_permutation -16.2%, tirr_photo -20.8%, max-thread tirr_photo
  -27.2%; 8-bit PPM has_permutation -19.3% time / -18.3% RSS, zoltan -12.0% / -13.9%.
  Third decode pass (merged at 35bbc5d, branch commits db28c59 and 8c0b8e5): bitset MA-tree
  matcher, in-place RCT, row-wise staging and fewer plane copies; 184-file corpus 14,534.11
  → 13,267.83 ms (-8.7%) threads 1 and 4,837.90 → 4,186.42 ms (-13.5%) max, 4 new outputs
  (e.g. codec_wiki max 115.45 → 75.14 ms, RSS 214.1 → 168.2 MiB), bit-exact on 188 files.
  Decoder pass 2 (312fa70, merged e9dbf47): general row-streaming f32 decode/output
  (StreamRowsInfo, stream_rows_info, decode_codestream_f32_rows, stream_frame_planes,
  stream_interleave_rows) so CLI .npy writes row chunks without full interleaved
  materialization; release_non_output_buffers; bitset matcher loops over real property
  count; WP cached xsize; hybrid_read_config_420 inline; AnsReader.read inlines alias decode
  body. Verified bit-exact 188/188 files at threads 1 and max. CLI corpus threads=1 (2 reps
  min, same-run): 16,434.5 → 15,754.1 ms (-4.14%), mean peak RSS 51.96 → 43.73 MiB
  (-15.8%), wins vs jxl_cli 49/184 → 59/184, RSS wins 0/184 → 7/184; jxl_cli same-run
  13,864.8 ms; in-process bench --corpus --runs 3: 13,262.96 → 13,008.40 ms (-1.92%);
  progressive_5 RSS 267.0 → 142.1 MiB; bitdepth_16 RSS 104.6 → 65.1 MiB; added streaming
  f32 rows test (+1). Blood still trails jxl_cli overall (15,754.1 vs 13,864.8 ms same-run).
  Encoder pass 2 (cdbc078, merged a0a642e): weighted SampleCache dedup (FNV-1a open
  addressing, multiplicity weights, adaptive probe disable), indexed property
  dispatch/validated CONTEXT_BIN_TABLE, candidate token stream reuse/preallocation, eager
  release of per-class buffers; 35-PNG encode 20,491.7 ms → 8.718 s ± 0.047 s default
  threads (5.36x vs original 46,729.1 ms), peak RSS 830.2 → 563.9 MiB; BLOOD_THREADS=1
  39,285.9 → 23.692 s; output still byte-identical 9,358,455 B (35/35); 4-sample max ms
  flowers 199.7 → 180.82, night 363.2 → 169.93, codec_wiki 1601.3 → 642.90,
  gui 925.7 → 307.26; codec_wiki max RSS 707.8 → 438.70 MiB; context_bin test added (+1).
  Hot-loop LoopTrap checks removed (static profile total 1332/8670 → 1198/6700); full
  file-by-file idiomatic review complete (99 files, 863 insertions / 966 deletions). wasm is
  still somewhat slower than pre-parity because parity-required FMA lowers to software fmaf.
  Per-row decoder/encoder winners are highlighted in the benchmark tables and blxl is not
  fastest on every image. Pass 3 (encoder 861e370, decoder b848837, merged aac568d/db698f5)
  plus the native C 8-lane dequant bias helper (015c8d2, merged 0b85b6a) cut 35-PNG encode
  to 7.789 s / 499.7 MiB (output still 9,358,455 B) and 184-file CLI t1 decode 16,360.7 →
  15,831.7 ms (-3.2%, 184/184 bit-exact; zoltan -6.0%, effort_3 -7.7%).`
- `site`: `no size cap; bounded by browser memory.`
- Roadmap: `jxltran --brob=compress (Blood brotli has no encoder).`;
  `CMYK/LUT ICC profiles · remaining G20 encoder items (frame settings, debug/stats) ·
  encoder-side JPEG transcode · cjxl blockers: pre/post-compact, photon_noise/noise, dots,
  patches, modular_lossy_palette, compress_boxes/brotli_effort.`

### 6.4 Footer

`blxl 0.1.0 · Blood 0.0.23 · BSD-3-Clause (JPEG XL Project Authors)`, the same five links,
and `Back To Top` (smooth scroll unless `prefers-reduced-motion: reduce`).

## 7. Motion and accessibility

- **Motion (CSS only, no rAF/setInterval):**
  - `@keyframes heroGlow`, `heroGrid`, `heroRing`, `pipePulse`, `arrowSlide`, `riseIn`,
    `cmdFlash`, `pulseDot`.
  - Hero animations pause when the hero is off-screen (IntersectionObserver toggles
    `.hero-paused`).
  - Bands use `.reveal` → `.in` with IntersectionObserver; children stagger via
    `transition-delay` up to 210 ms. Benchmark bars grow from `width: 0` to
    `width: var(--w)` in 500 ms on reveal.
  - Micro transitions (buttons, cards, tabs, drop zone, reveal handle) are 150–180 ms.
  - `@media (prefers-reduced-motion: reduce)` disables animations/transitions and shows all
    revealed content immediately; JS also adds `.in` without waiting when reduced motion is
    requested.
  - **Idle DOM mutations over 1 s = 0** (verified with MutationObserver); no timer or
    animation loop mutates the DOM.
- **Accessibility:**
  - Every control is a native button/link/input or has proper ARIA: status is
    `role="status" aria-live="polite"`; reveal handle is `role="slider"` with value attrs;
    range input has `aria-label`; option toggles and value inputs have aria-labels; tabs
    use `role="tab"`/`aria-selected`.
  - Full keyboard access: Tab order follows the page; samples, download, tabs, copy
    buttons, details summaries, reveal handle arrows/Home/End and the native range input
    all work from the keyboard.
  - Focus ring never suppressed (`2px solid var(--text)`, offset 2 px).
  - No colour-only information: status text is always present; option statuses use words
    (`supported`, `partial`, `parsed, ignored`; the `rejected` badge/status is defined but
    no current cjxl or djxl option uses it).
  - Images have alt text (`Image preview`, side labels for the reveal layers).
  - Contrast uses the palette above; subtle text is only for captions/metadata.

## 8. Technical architecture

### 8.1 Files

| Path | Role |
|---|---|
| `site/package.blood` | Package `site`, entry `site.main`; deps `jxl` and `blxl` (`.Path`), caps/test_caps `[.Fs, .Env, .Stdio, .Scheduler]`, batches `site` (`site/main.blood`) and `tests` (`site/site_tests.blood`, `site/site_crip_tests.blood`), test_dep crip v0.6.0 (`caps: [.Fs]`). |
| `site/main.blood` | Native Blood site generator. Reads `site/*` assets and `site/bench.json`; copies `testdata/` samples; scans `testdata/corpus/{jxl,gb82,gb82-sc}`, copies images + LICENSE into `out/corpus/<suite>/...` and emits `out/corpus.json`; decodes each sample with `jxl.parse_jxl_file` + `jxl.decode_codestream` and writes `samples/<base>.png` via `blxl.png_bytes` / `png_bytes_rgb` / `png_bytes_gray_alpha` / `png_bytes_gray`; writes `.nojekyll` and `codec.wasm`. Exits 1 with an `error: ...` stderr line on failure. |
| `site/bench.json` | Tracked `bench --site-json` export: every benchmark number and command the page shows (see Section 4.5). |
| `site/index.html` | HTML shell: title `blxl: JPEG XL in Blood`, description, stylesheet, module script, hidden `<svg class="stamp-defs" width="0" height="0" aria-hidden="true">` with the four `blxl-stamp-ink`/`-2`/`-3`/`-4` SVG wear filters (`feTurbulence` seed 7/19/31/43 + `feDisplacementMap`, not `display: none`), `<div id="app">`, hidden file input. |
| `site/style.css` | All styling, palette, inline link colour, painted-red `.stamp` highlight, animations, full-width revealer/preview, win-cell highlight, option suite, responsive rules. |
| `site/site.js` | VanJS 1.5.2 app + main-thread glue + embedded option data; fetches `./bench.json` and `./corpus.json` at runtime and renders all benchmark/chart/table/sizes/modes/conformance/corpus blocks from them. No codec call and no hardcoded benchmark numbers. |
| `site/codec-worker.js` | Module worker: lazily loads `codec.wasm`, runs `blxl_decode_args`/`blxl_encode_args` (legacy `blxl_decode`/`blxl_encode` unchanged), measures codec time, round-trip decodes encode output after timing, transfers buffers. |
| `site/vendor/van-1.5.2.js` | VanJS 1.5.2 (4,864 B, MIT). |
| `site/site_tests.blood` | Static asset + option-completeness + claims + bench.json/corpus tests. |
| `site/site_crip_tests.blood` | crip fault-injection tests for the generator over `std.sys.MemFs` (valid sample bytes are loaded from `testdata/gradient_lossless.jxl`; seeds `site/bench.json`; checks copied samples, reference PNGs, text outputs and the unavailable `corpus.json`). |
| `jxl_wasm/main.blood` | Wasm ABI (`blxl_decode`, `blxl_decode_args`, `blxl_encode`, `blxl_encode_args`); empty encode args use cjxl distance 1.0 VarDCT, `-d 0`/`--modular=1` use modular lossless, legacy `blxl_encode` stays modular lossless. |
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

- Every encode/decode job goes through the option-aware exports: `blxl_decode_args(inPtr, inLen, argPtr, argLen, outPtr, outSize)` and
  `blxl_encode_args(inPtr, inSize, argPtr, argLen, outPtr, outSize)`.
  `args` is the UTF-8 active CLI command line (`ui.activeDecodeCommand` /
  `ui.activeEncodeCommand`; empty or filename-only args are the defaults). The worker
  allocates the args bytes in wasm memory and frees them after every call.
- Decode: copy input, call `blxl_decode_args` with a 16-byte header; if `rc == 0 &&
  status == 2`, read `w`,`h`,`c` and reallocate `16 + w*h*c` (a status-2 CLI error probe has
  height/channels 0, so the message length in field 4 is used instead); no size limit.
  Downsampling (`--downsampling=2|4|8`) really changes the output dimensions (2/4/8 map to
  `downsampling_shift` 1/2/3; 1 and other values map to 0), and
  `--norender_spotcolors` sets `DecodeOptions.render_spotcolors` to false in the wasm
  decoder (same flag supported by native `djxl`); the spot-color conformance fixture
  (`testcases/spot/input.jxl`) decodes to `decoded 600 × 400 (6 channels)` with both, and
  the default vs `--norender_spotcolors` decoded pixels differ (FNV-1a digests differ, max
  Δ 255). `--color_space` and `--display_nits` are wired in `blxl_decode_args`; invalid
  `--color_space` returns status 3 with `Failed to parse color space <x>.`; `--allow_partial_files`
  is accepted by the parser but not wired in the wasm path.
- Encode: `readPixels()` first tries WebCodecs `ImageDecoder` + `VideoFrame.copyTo(pixels, { format: 'RGBA' })`
  (`readPixelsExact()`, with magic-byte type sniffing) so the encoder receives the exact
  source pixels with no canvas color-management rounding. If `ImageDecoder` is unavailable
  or fails it falls back to `createImageBitmap(blob, { colorSpaceConversion: 'none' })`
  (then plain `createImageBitmap(blob)` if the options are rejected) drawn into
  `new OffscreenCanvas(width, height, { colorSpace: 'srgb' })` (then plain
  `new OffscreenCanvas(width, height)`) with `getContext('2d', { colorSpace: 'srgb',
  willReadFrequently: true })` (then plain `getContext('2d')`). Channel count 4 if any
  alpha != 255 else 3; build `width, height, channels` + samples; call
  `blxl_encode_args`; on `rc == 0 && status == 2` reallocate from `16 + header[4]`.
  The reply also carries `source` (the exact RGBA pixels that were encoded) for the live
  gauge. `--container=1` produces an ISOBMFF container, default/`--container=0` a bare
  codestream. Empty args use cjxl's default distance 1.0 and therefore encode VarDCT
  lossy; the site's default command is `./cjxl photo.png photo.jxl -d 0`, and `-d 0`,
  `--modular=1` or `--quality=100` encode modular lossless. Grayscale input is expanded to
  RGB for VarDCT.
  RGBA input with VarDCT returns status 3 with `VarDCT encoding does not support alpha
  channels; use --modular=1 or -d 0 to encode with modular lossless instead.`. The legacy
  `blxl_encode` export stays modular lossless. `--codestream_level` and `--premultiply` are
  parsed but not applied by the wasm encoder (like all other recognized cjxl flags not listed
  above); native `cjxl` applies them. After timing and freeing buffers, decode the
  produced codestream back through the wasm decoder with default options (`const roundtrip
  = decode(ex, output, '')`); a failed round-trip returns `the encoder could not encode this
  image`. `elapsedMs` is strictly the final `blxl_encode_args` interval. With `-d 0`,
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
cd site/dist && python3 -m http.server 8765 --bind 127.0.0.1
```

### 8.5 Tests (`site/site_tests.blood`)

- `site shell loads the vendored VanJS module`: index.html shell, accept attribute, no
  canvas/surface.wasm/host.js, and the hidden `.stamp-defs` SVG with the four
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
  `preview-dims`, `preview-loading`, `preview-progress`, `preview-phase`, `reading file…`,
  `decoding…`, `encoding…`, `rendering preview…`, no `converter-top`/`converter-left`),
  native-JXL detection/canvas helpers (`probeJxlSupport`, `JXL_PROBE_DATA_URL`,
  `data:image/jxl;base64,`, `render: native JXL`, `render: canvas`, `data-jxl-native`,
  `samplesToCanvas`, `fillSamples`, `preview-canvas`, 1/2/3/4 channels), the hero helpers
  (`heroToolChips`, `heroWinsRow`, `heroSpeedTile`, `heroMemoryTile`, `heroSizeTile`,
  `heroWinsPlaceholder`, `corpusWinnerCounts`, `countToolWins`, `toolRssFlags`), the colour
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
  setInterval/rAF, no size-limit strings.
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
  `parityPercent` rounding, `parityDetailLabel` partial/ignored detail strings, the
  `djxl`/`cjxl` `detail` strings in `cliParityEntries()` (partial reasons, EXR not
  implemented yet, cjxl `Blocked on Blood:` vs `Not implemented yet:` groups), the
  `cjxl_tiny` single `-d DISTANCE` explanation, the definition note, `heroToolChips(),
  heroParityStrip(),` placement, 4-card grid CSS (`repeat(4, minmax(0, 1fr))`, `6px` radius,
  no `100% parity` for djxl or `75%` for cjxl), no `blxl` parity card, and the README title/
  parity definitions/table/order before `Blocked on Blood`.
- `converter flag selectors cover the wasm-applied flags`: default encode/decode commands,
  the exact `WASM_ENCODE_FLAGS` / `WASM_DECODE_FLAGS` lists, all eleven control ids and
  defaults, command-builder tokens, distance/quality mutual exclusion, debounced auto-rerun,
  `Apply & Convert`, caption text and the flag CSS classes.
- `parity FAIL renders a prefilled GitHub issue report button`: `URL_ISSUE_NEW`, title and
  body fields, `encodeURIComponent` URL construction, button id/class/text, `passed`
  gating, gauge update call sites, `ui.issueUrl.val = ''` clears, and `.report-issue` CSS.
- `site claims are current: provenance, benchmarks, gates and limits`: provenance wording,
  absence of the old benchmark numbers in `site.js`, current gates (`picked=672`, `no
  findings in 177 files`, `1.9% duplicated, 59 suppressed`, `bandage complexity → no findings
  in 177 files · 8 suppressed`, `ok: 0 lint findings`, lint list with `cli` and `jxltran
  cjxl_tiny`), negative assertions for `picked=670` and `no findings in 175 files`,
  `--num_threads is honored by djxl and cjxl`, and sa-4 features. It also
  asserts the upfront `blockedBand()` (`blocked`/`BLOCKED ON BLOOD`, mounted between
  `hero()` and `converterBand()`, title `Blocked on Blood (0.0.23)`, the brotli, target-arch
  and pkg/image facts, both Blood issue URLs, the matching `LIMITATIONS` entry and the new
  `ROADMAP` items), the current hero badges/caveat, both `within 6.1e-5` tiles as `120 / 120`, the
  VarDCT encoder facts/callout (`modular + VarDCT`, `libjxl-tiny-derived`, native cjxl alpha
  and Gray/Gray+alpha, wasm converter still rejects RGBA VarDCT, progressive AC/DC and
  center-first group order), the new encoder facts
  (input formats, `ICC / Exif / XMP / JUMBF (CLI and library API)`, `-x color_space /
  icc_pathname / exif / xmp / jumbf / strip`, `EncodeOptions` G20 options), the new
  limitations/roadmap strings, the decoder gap list, encoder/decoder limits, the
  G18/G4/G19 feature strings (`CMS colour transforms, Rec.2408 tone mapping`, `partial
  decode`, `decode_codestream16`, `decode_codestream_frames_f32`,
  `decode_codestream_f32_partial`, `decode_codestream_f32_with_callback`, `streaming Decoder
  (BOX/BOX_COMPLETE/FRAME_PROGRESSION/JPEG_RECONSTRUCTION events, box getters)`,
  `File.has_box`), and the updated cjxl/djxl option statuses (`0 = lossless modular; >0
  VarDCT lossy`, `1 = force modular lossless; 0 = encoder chooses`, the 4 remaining level-4
  options as `parsed and validated; no effect` with no rejected options, `-x` partial,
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
  `--group_order`/`--center_x`/`--center_y` supported, `--lossless_jpeg` ignored
  (parsed/validated only), `-j`/
  `--pixels_to_jpeg` and `-q`/`--jpeg_quality` supported, `-J`/`--reconstruct_jpeg`
  supported, `--use_sjpeg` partial, `--output_format` note `png/apng, jpg/jpeg (lossless jbrd
  reconstruction when present), ...; exr rejected`, no `parsed; JPEG output unsupported` /
  `parsed; JPEG reconstruction not implemented` notes, and status totals 61 supported / 13
  partial / 15 ignored). It also asserts `statusEncoded` returns `encoded ${width} × ${height}`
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
  ds8 DC pause)`, `wasm converter maps 2/4/8 to downsampling_shift 1/2/3`), and the worker's `blxl_decode_args` /
  `blxl_encode_args` calls, `textEncoder.encode(args)`, status-3 handling and absence of
  legacy direct calls (`ex.blxl_decode(`, `ex.blxl_encode(`).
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

### 8.6 Performance budgets

- Initial load: `index.html` + `style.css` + `site.js` + `vendor/van-1.5.2.js`, then the
  two runtime data fetches `bench.json` and `corpus.json`. Measured: `index.html` 1,907 B,
  `style.css` 48,910 B, `site.js` 183,966 B, `van-1.5.2.js` 4,864 B → 239,647 B
  (~234.0 KiB) of code; `bench.json` 118,041 B (corpus.json 268 B when `testdata/corpus`
  is absent, 31,331 B with the full corpus) fetched at mount. `codec.wasm` is fetched only
  inside the worker on first conversion.
- `codec.wasm` is ~2.79 MB (2,789,524 B), lazy-loaded in the worker only; no codec call on
  the main thread.
- One worker and one wasm instance for the page lifetime; object URLs revoked; one
  conversion in flight at a time.
- Zero network requests for user file data; only local static assets (`codec.wasm`,
  JS/CSS, `bench.json`, `corpus.json`, `samples/*`, `corpus/*` on demand).

## 9. Acceptance criteria

### Build/artifacts

- A1. `blood check` → `ok: check`.
- A2. `BLOOD_NO_VERDICT_CACHE=1 blood test` → all pass, `ok listed=0 picked=672
  executed=672 passed=672 failed=0 skipped=0 refused=0` (includes the
  site/bench tests and the merged VarDCT/parity/CMS/G18/G4/G19/G20/JPEG-output/JPEG-reconstruction tests).
- A3. `bandage` → `no findings in 177 files` / `1.9% duplicated, 59 suppressed`;
  `bandage complexity` → `no findings in 177 files` / `8 suppressed`;
  `blood lint cli jxl blxl djxl cjxl jxltran cjxl_tiny tools jxl_wasm site bench` →
  `ok: 0 lint findings`.
- A4. `blood run site.main -- --codec ./bin/codec.wasm --out site/dist` creates the files
  in Section 8.1, including all four reference PNGs, `bench.json` (when the bench file
  exists), `corpus.json` and all 219 corpus images + 3 LICENSE files under `corpus/`;
  `codec.wasm` has zero imports and exports `memory`, `blood_alloc`, `blood_free`,
  `blxl_decode`, `blxl_decode_args`, `blxl_encode`, `blxl_encode_args` (plus the internal
  `__wasm_call_ctors` and `__blood_last_trap_ptr`). With `--bench FILE` it copies that file to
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
- B8. Idle DOM mutations over 1 s = 0 (MutationObserver) while CSS hero animation runs.
- B9. `prefers-reduced-motion: reduce` disables non-essential motion and still reveals all
  content.
- B10. Visible word count at 1280×900: 2,928 total and 1,951 visible prose (the ~1,580 /
  ~900 budget is exceeded and documented in Section 2).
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
  and the page does not throw (the hero wins tiles also show `benchmark data unavailable`).
- B14. Combined converter card: at initial load `#dropzone` is the only converter card
  (no `.converter-top` / `.converter-left`), it contains `drop .jxl / png / jpeg / webp`,
  `local wasm · no upload`, `Choose File`, `Image preview`, `choose a file to preview it
  here.`, `.preview-frame` and the render badge (`render: canvas` on Helium, `render:
  native JXL` when the probe succeeds); dropping a file on the window still decodes it;
  dragenter puts `dragging` on the whole card with the accent border and dragleave removes
  it.
- B15. Colour coding in the DOM: recorded-outcomes tokens `.tok-good` for `ok: check`,
  `picked=672`, `executed=672`, `passed=672`, `failed=0`, `no findings in 177 files`,
  `1.9% duplicated, 59 suppressed`, `bandage complexity → no findings in 177 files · 8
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
- B16. Metric separation and prominence: `#featured-benchmarks` (when open) contains both
  speed charts (threads 1 and max, each under its own mini-label), two speed-only tables,
  then both `peak memory (RSS, MiB)` charts (threads 1 and max) and two memory-only tables;
  `#bench-sizes` is top-level (not inside a `<details>`), shows the sizes matrix, the
  `blank = this implementation does not produce that binary.` / `blxl is the combined CLI; no
  reference implements everything it does.` captions, and totals `Blood (including combined
  blxl + codec.wasm) 6 binaries 15,820,396 B / 15,449.61 KiB vs references 4 binaries
  1,866,328 B / 1,822.59 KiB = 8.48x · Rust · jxl-rs jxl_cli 80,877,936 B / 78,982.36 KiB ·
  Blood binaries are currently larger than the references.`
- B17. Hero: `.hero-tools` shows all 7 chips (`blxl`, `djxl`, `cjxl`, `jxltran`,
  `cjxl_tiny`, `jxl`, `jxl_wasm`) in Blood crimson (they are Blood
  implementations; `.hero-tool.hero-blood`), all inside the
  viewport at 1280×900, 900×1200 and 420×900; `bench` is not a hero chip; `#hero-wins` shows
  `speed wins` (`Blood blxl 57 · C++ libjxl djxl 0 · Rust jxl-rs jxl_cli 127` plus featured
  `Blood blxl 4 · C++ libjxl djxl 0 · Rust jxl-rs jxl_cli 16`), `memory wins`
  (`Blood blxl 2 · C++ libjxl djxl 0 · Rust jxl-rs jxl_cli 18`,
  encode `Blood blxl 0 · C++ libjxl cjxl 8`) and
  `binary size wins` (`0 of 4 smaller`, Blood total `15,820,396 B / 15,449.61 KiB` including
  the combined blxl + codec.wasm); the build panel shows the six `blxl` commands.
- B18. Loading state: clicking a sample (e.g. `has_permutation.jxl`) shows
  `.preview-loading` inside `.preview-frame` while the job is in flight (label
  `decoding…`/`rendering preview…`, `.preview-progress`, phase stepper with one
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
  `Rust · jxl-rs`), hero chips are labelled `Blood implements:`, chart legends/series, table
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
  table headers, size-matrix producer headers and size cells; hero chips are all Blood
  crimson; winner highlight stays uniform Blood red. Forcing a >8
  diff in the native `<img>` render triggers the automatic canvas fallback, badge
  `render: canvas (native JXL mismatch)`, and a gauge note; all of this with zero console
  errors/warnings, zero idle mutations, and no horizontal overflow at 420×900.
- B25. Upfront Blocked on Blood band: `#blocked` sits immediately after the hero and before
  `#converter`; the `.callout.danger` is titled `Blocked on Blood (0.0.23)`, lists the
  brotli, target-arch and pkg/image limits, and links
  <https://github.com/anomalyco/blood/issues/2490>,
  <https://github.com/anomalyco/blood/pull/3136>,
  <https://github.com/anomalyco/blood/issues/270>,
  <https://github.com/anomalyco/blood/issues/3049> and
  <https://github.com/anomalyco/blood/issues/6064>.
- B26. Title and up-front parity: `document.title` is exactly `blxl: JPEG XL in Blood`;
  `#hero-parity` sits after `.hero-tools` and before `#hero-wins`, and renders exactly four
  cards with `data-tool` values `djxl`, `cjxl`, `jxltran`, `cjxl_tiny` and zero `blxl`
  items: `djxl 86% parity 24/28 supported · 4 partial` (detail `Partial: --output_format
  rejects EXR (no EXR encoder yet); --use_sjpeg falls back to normal JPEG (Blood pkg/image
  has no sjpeg path); --preview_out and --metadata_out only write for .npy output`),
  `cjxl 61% parity 37/61 supported · 9 partial · 15 ignored` (detail covering the partial
  options, `Blocked on Blood:` for `--compress_boxes`/`--brotli_effort` and the four JPEG
  reconstruction flags, and `Not implemented yet:` for `--photon_noise_iso`, `--noise`,
  `--dots`, `--patches`, `--modular_lossy_palette`, `--pre-compact`, `--post-compact`,
  `--disable_perceptual_optimizations`, `--override_bitdepth`),
  `jxltran 99% parity 67/68 supported · 1 partial` (detail `--brob=compress blocked on
  Blood pkg/brotli encoder, all other options implemented`) and
  `cjxl_tiny 100% parity 1/1 supported` (detail `Only documented option: -d DISTANCE (0 =
  lossless, >0 VarDCT tiny encoder)`). Computed style: `.hero-parity` is a
  grid with four columns on desktop (`repeat(4, minmax(0, 1fr))`), `.hero-parity-item`
  `border-radius` is `6px` (`var(--radius-md)`), not `999px`, with `background:
  var(--surface)`, `border: 1px solid var(--border)` and a `3px` tool-colour left accent.
  README starts with `# blxl: JPEG XL in Blood` and has the same four-row table before
  `Blocked on Blood`, defining `partial` and `ignored` above the table, filling the Details
  cell for all four rows, and the note that `blxl` is the combined CLI whose
  `djxl`/`cjxl`/`jxltran`/`cjxl_tiny` subcommands are the same implementations as the four
  rows, so it has no separate row or parity figure (not "not compared" as if its parity were
  unknown).
- B27. Converter flag selectors: `#converter-flags` renders inside `#converter` before
  `#dropzone`; the default commands are `./cjxl photo.png photo.jxl -d 0` and
  `./djxl in.jxl out.png`; the eleven controls `#flag-distance`, `#flag-quality`,
  `#flag-effort`, `#flag-modular`, `#flag-container`, `#flag-encode-threads`,
  `#flag-downsampling`, `#flag-color-space`, `#flag-display-nits`,
  `#flag-norender-spotcolors`, `#flag-decode-threads` update
  `#flag-encode-command`/`#flag-decode-command` live; distance and quality clear/disable
  each other; `#apply-flags` runs the active command for the loaded input (or only updates
  the command when no input is loaded).
- B28. Parity FAIL report button: PASS/no-reference hide `#report-issue`; FAIL shows it with
  text `Report Issue on GitHub` and href `https://github.com/Kyza/blxl/issues/new?title=...&body=...`
  where the decoded title is `Converter parity FAIL: <file> (<encode|decode>)` and the body
  includes converter, command, file, dimensions, input size, output size, conversion
  quality, parity gap, speed, user agent and the public-sharing line, with no image bytes.
