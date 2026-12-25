# blxl showcase site specification

Status: normative implementation spec for the blxl showcase site in `/home/kyza/Projects/blxl`.
Target: Blood 0.0.22 generator + plain HTML/CSS/JS with vendored **VanJS 1.5.2**.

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
a PNG preview/download, or bring a PNG/JPEG/WebP and get a lossless `.jxl`. Nothing is
uploaded.

- **Status:** pre-alpha. Decoder covers the JPEG XL feature set tracked in
  `docs/CHECKLIST.md`; encoder is lossless modular only; VarDCT lossy encoding is not
  implemented.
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
  and is reachable/searchable, while the initial page stays terse. Benchmark full tables
  also live in a collapsed `<details>`; the chart carries the numbers.
- Measured on 2026-12-24 in headless Chromium 159 over CDP with the same method across pages:
  old blxl site 1,677 total / 1,355 prose words; this version 1,340 total / 899 prose words;
  Blood's live site (`https://blood-lang.org/`) 1,580 total / 893 prose words. Per-band
  visible-text/ prose for this version: hero 104/78, converter 111/68, results 202/92,
  benchmarks 277/155, decoder 185/131, encoder 190/104, interfaces 95/61, provenance 78/78,
  limits 112/112, footer 20/20.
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
| `--accent-ink` | `#ff7a85` | errors and partial/unsupported warnings |
| `--white` | `#ffffff` | text on accent |

`color-scheme: dark` is set on `:root`. A fixed, pointer-transparent SVG noise overlay adds
grain at 4% opacity; it causes no layout and no DOM mutations.

- Catppuccin colours (`#1e1e2e`, `#181825`, `#f38ba8`, …) are forbidden.
- Radii: 4 / 6 / 9 / 14 px; content max 1120 px; rail 220 px at ≥1000 px; gap 32 px.
- Type: system sans for prose; `ui-monospace` for labels, stats, code, option syntax.
  Wordmark 72 px (52 px ≤760, 42 px ≤520).
- Focus ring: `:focus-visible { outline: 2px solid var(--text); outline-offset: 2px; }`.

### 3.2 Layout

Page order: hero → converter → results → benchmarks → decoder → encoder → interfaces →
provenance → limits → footer.

- ≥1000 px: two-column band (220 px sticky rail + body); hero copy + 340 px pipeline card.
- 760–999 px: single column, rail stacked above body.
- ≤760 px: 16 px gutters, 32 px band padding, converter stacks, benchmark value under bar.
- ≤520 px: wordmark 42 px, hero tiles 2×2, pipeline vertical, buttons full width except
  chips/tabs, tables become stacked blocks, option rows wrap, revealer controls fit width.
- No horizontal overflow at 1280×900, 900×1200 or 420×900 (`documentElement.scrollWidth <=
  innerWidth`).

## 4. Page sections

### 4.1 Hero

- Eyebrow `ISO/IEC 18181 · JPEG XL` with accent dot; wordmark `blxl`; pitch
  `a JPEG XL codec written in Blood.`
- Badges: `pre-alpha`, `decoder: full feature set`, `encoder: lossless modular only`,
  `Blood 0.0.22`; caveat `VarDCT lossy encode: not yet.`
- Pipeline card `JPEG XL` / `codec pipeline`: `.jxl` (`input`) → `codec.wasm` (`worker`,
  accent, pulsing) → `.png · .jxl` (`output`); foot `no upload · no server · no size limit`.
- Stat tiles: `decoded` `120 / 120`, `within 6.1e-5` `113 / 120`,
  `conformance decoded` `38 / 38`, `conformance match` `34 / 38`.
- Build panel `build and run` with `Copy Commands` (changes to `Copied` for 1.5 s) and:
  ```
  blood build jxl_wasm.root --target wasm32-unknown-unknown --emit cdylib -o ./bin/codec.wasm
  blood run site.main -- --codec ./bin/codec.wasm --out site/dist
  cd site/dist && python3 -m http.server 8765 --bind 127.0.0.1
  ```
- Links: `github.com/Kyza/blxl` → <https://github.com/Kyza/blxl>; `specification` →
  <https://www.iso.org/standard/85066.html>.
- Animated backdrop: `.hero-bg` with `.hero-glow` (14 s radial bloom), `.hero-grid` (24 s
  moving 48 px grid), `.hero-ring` (32 s dashed orbit). Pipeline node and arrows pulse.
  The hero entrance uses a 340 ms `riseIn`.

### 4.2 Converter + revealer

- Rail: `CONVERTER`; `local wasm · worker · nothing uploaded.`; `drop a file, choose one,
  or try a sample.`
- Drop zone: `drop .jxl / png / jpeg / webp`, `local wasm · no upload`, button
  `Choose File`. Hidden `<input id="file" type="file">` accepts
  `.jxl,.png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp`.
- Sample buttons: `gradient_lossless.jxl` (159 B, modular), `gradient_lossy.jxl` (458 B,
  VarDCT), `orientation2_flip_horizontal.jxl` (52 B, orientation), `has_permutation.jxl`
  (2295 B, 2143 × 1050). Active sample gets `.active`.
- Status line `#status` (`role="status" aria-live="polite"`) states: `waiting for a file`,
  `converting…`, `decoded {w} × {h} ({c} channels)`, `encoded {w} × {h} lossless`,
  `the decoder could not read this jpeg xl file`, `the browser could not decode this image`,
  `the encoder could not encode this image`, `the codec failed to load`, `conversion failed`.
- Stats `#converter-stats`: `File`, `Input`, `Output`, `Time`; `Time` is the worker codec
  call interval only (`t0 = performance.now()` immediately before the final
  `ex.blxl_decode`/`ex.blxl_encode`, `t1` immediately after, `elapsedMs = t1 - t0`;
  formatted `formatMs(Math.round(elapsedMs * 10))`). File size formatting follows the
  previous spec (`B`, one-decimal `KB`, two-decimal `MB`).
- Download link `#download` appears only after success: `Download {base}.png` for decode or
  `Download {base}.jxl` for encode.
- Worker boundary code panel lists the postMessage and timing lines and `wasm exports:
  blxl_decode / blxl_encode`.

#### Revealer (normative)

`createRevealer({before, after, beforeLabel, afterLabel, width, height})` is a reusable
two-image comparison built with plain DOM + CSS (no library):

- Stacked `<img>` layers in `.reveal-stage`; the top (`after`) layer uses
  `clip-path: inset(0 0 0 N%)` (CSS also declares the 50% default `inset(0 0 0 50%)`).
- A 2 px vertical `.reveal-divider` and a pill `.reveal-handle` at the same left position.
- The handle is `role="slider"` with `tabindex="0"`, `aria-label="Reveal position"`,
  `aria-valuemin="0"`, `aria-valuemax="100"`, `aria-valuenow` and `aria-valuetext`
  (`"N percent revealed"`), and a visible numeric percentage `.reveal-pct` (`N%`).
- A native `<input type="range" class="reveal-range" min="0" max="100" step="1">` below the
  image is kept in sync with the handle.
- Pointer dragging anywhere on the stage (`pointerdown` / `pointermove` / `pointerup` /
  `pointercancel`, pointer capture, `touch-action: none`) sets the percentage from
  `(clientX - stage.left) / stage.width`.
- Keyboard on the handle: `ArrowLeft`/`ArrowDown` −1, `ArrowRight`/`ArrowUp` +1,
  `PageDown` −10, `PageUp` +10, `Home` 0, `End` 100. The range input also updates it.
- Side labels `.reveal-tag-before` / `.reveal-tag-after` sit over the image.
- Stage width is `min(100%, Wpx)` with `aspect-ratio: width / height`; the image scales to
  fit a 420 × 300 box so small images upscale with `image-rendering: pixelated` and large
  ones shrink without clipping.
- **When shown:**
  - Uploaded raster (PNG/JPEG/WebP): left `Original` = object URL of the uploaded file;
    right `Decoded .jxl` = PNG from the worker's round-trip decode of the produced `.jxl`
    codestream (the worker decodes its own output **after** timing; reported `Time` is still
    only the encode call).
  - Bundled sample `.jxl`: left `Native Reference` = `./samples/<base>.png`, decoded at
    build time by the native Blood codec; right `Wasm Decode` = PNG from the browser wasm
    decode.
  - Arbitrary uploaded `.jxl`: no second reference exists, so the single `#preview` image
    is shown (same as before).
- Each new result resets the slider to 50%. Old object URLs are revoked.

### 4.3 Results

- Rail: `RESULTS`; `120-file corpus vs libjxl v0.13.0 djxl.`
- Stat tiles: `corpus decode` `120 / 120`, `within 6.1e-5` `113 / 120`,
  `shape mismatches` `0`, `conformance decode` `38 / 38`, `conformance match` `34 / 38`.
- Table of the 7 files above `6.1e-5` (exact values):
  `candle.jxl` `0.00128174` `602`;
  `tirr_photo.jxl` `0.00042462` `18314`;
  `multiple_layers_noise_spline.jxl` `0.000348091` `4458`;
  `conformance_test_images/bike.jxl` `0.000248387` `3`;
  `conformance_test_images/bike_5.jxl` `0.000248387` `3`;
  `conformance_test_images/animation_spline.jxl` `7.7337e-05` `29`;
  `conformance_test_images/animation_spline_5.jxl` `7.7337e-05` `29`.
- Note: `jxl_cli also differs (candle 0.00128, tirr_photo 0.2718, bike 0.000248,
  multiple_layers 0.000366, animation_spline 0.000154).` and
  `tolerance 6.1e-5 · 2026-12-24 · ./jxl_tools compare FILE.jxl`.
- Gates code panel: `blood check && blood test`, `bandage`,
  `blood lint jxl blxl djxl cjxl tools jxl_wasm site bench`.
- Recorded outcomes:
  - `blood check → ok: check`
  - `blood test → picked=402 executed=402 passed=402 failed=0 (fresh run with BLOOD_NO_VERDICT_CACHE=1)`
  - `bandage → no findings in 111 files` (current full output: `no findings in 111 files` /
    `1.6% duplicated, 25 suppressed`)
  - `blood lint jxl blxl djxl cjxl tools jxl_wasm site bench → ok: 0 lint findings`
- Code panel with the `jxl_wasm/main.blood (blxl_decode)` snippet (unchanged ABI).
- Source caption: `source: docs/CHECKLIST.md · README.md · jxl_wasm/main.blood`.

### 4.4 Benchmarks

All numbers are the current measured results in `README.md` (hyperfine 2.0.0, 2026-12-24,
24-thread machine, runs 20, warmup 3, `jxl_cli` at
`~/Projects/.reference/jxl-rs/target/release/jxl_cli`), in mean ms · MP/s (speed ratio vs
blxl), plus peak RSS mean (max) MiB. `benchThreads` toggles `threads: 1 (matched)` and
`threads: max (machine default)`; bars are shorter = faster, global linear scale per mode.

| File | threads | blxl (Blood) | libjxl (djxl) | jxl-rs (jxl_cli) | blxl RSS | djxl RSS | jxl_cli RSS |
|---|---|---|---:|---:|---:|---:|---:|
| `zoltan_tasi_unsplash.jxl` (896×1080) | 1 | 33.54 ms · 28.849 MP/s (1.00x) | 43.22 ms · 22.388 MP/s (0.78x) | 34.45 ms · 28.088 MP/s (0.97x) | 17.12 (max 17.24) | 43.81 (max 43.90) | 19.85 (max 19.97) |
| `green_queen_vardct_e3.jxl` (438×589) | 1 | 8.48 ms · 30.427 MP/s (1.00x) | 12.85 ms · 20.076 MP/s (0.66x) | 9.91 ms · 26.044 MP/s (0.86x) | 7.40 (max 7.68) | 19.14 (max 19.27) | 10.49 (max 10.62) |
| `gradient_lossy.jxl` (64×48) | 1 | 0.83 ms · 3.694 MP/s (1.00x) | 2.51 ms · 1.225 MP/s (0.33x) | 1.28 ms · 2.406 MP/s (0.65x) | 3.91 (max 4.04) | 9.53 (max 9.63) | 6.62 (max 6.91) |
| `gradient_lossless.jxl` (64×48) | 1 | 1.05 ms · 2.922 MP/s (1.00x) | 2.78 ms · 1.104 MP/s (0.38x) | 1.43 ms · 2.142 MP/s (0.73x) | 3.88 (max 3.96) | 9.17 (max 9.24) | 5.91 (max 6.11) |
| `zoltan_tasi_unsplash.jxl` (896×1080) | max | 15.87 ms · 60.975 MP/s (1.00x) | 24.07 ms · 40.208 MP/s (0.66x) | 16.30 ms · 59.353 MP/s (0.97x) | 39.27 (max 40.10) | 52.79 (max 53.35) | 31.84 (max 32.25) |
| `green_queen_vardct_e3.jxl` (438×589) | max | 5.96 ms · 43.303 MP/s (1.00x) | 9.08 ms · 28.420 MP/s (0.66x) | 7.46 ms · 34.559 MP/s (0.80x) | 11.80 (max 12.18) | 20.67 (max 21.12) | 12.48 (max 12.84) |
| `gradient_lossy.jxl` (64×48) | max | 0.95 ms · 3.230 MP/s (1.00x) | 3.23 ms · 0.951 MP/s (0.29x) | 1.87 ms · 1.643 MP/s (0.51x) | 3.91 (max 4.00) | 9.51 (max 9.71) | 6.80 (max 7.00) |
| `gradient_lossless.jxl` (64×48) | max | 1.10 ms · 2.785 MP/s (1.00x) | 3.52 ms · 0.874 MP/s (0.31x) | 1.92 ms · 1.601 MP/s (0.57x) | 3.93 (max 4.07) | 9.51 (max 9.64) | 6.14 (max 6.33) |

- Headline: `blxl faster than both references on 4/4 images at 1 and max threads.`
- Legend: `blxl (Blood)`, `libjxl (djxl)`, `jxl-rs (jxl_cli)`, `shorter = faster`;
  thread tabs `threads: 1`, `threads: max`; full tables in a collapsed `<details>`.
- Current bench suite shown in code panels: `./bin/bench --sizes` (blxl 1,841,896 B ·
  djxl 1,060,224 B · cjxl 453,416 B · codec.wasm 1,131,005 B), `./bin/bench --all`
  (`decode=ok corpus=ok encode=ok sizes=ok conformance=fail tiny=skipped transcode=skipped`),
  `./bin/bench --conformance` (`10 passed, 10 failed, 4 skipped (24 cases)`; the 10 fails
  are due to 8-bit quantized/dithered `ref.png` and libjxl `djxl` matches blxl's
  max_abs/rmse to six decimals; 4 animation/grayscale_jpeg cases have no `ref.png`),
  `./bin/bench --tiny` (cjxl_tiny comparison; skipped until built),
  `./bin/bench --transcode` (jxltran comparison; skipped until built).
- Encode benchmark facts: `flowers-lossless.png` 203.88 vs 318.30 ms (1 thread);
  `codec_wiki.png` 1004.42 vs 796.04 ms (1 thread); gb82 35 files 10,731,144 B in 15.97 s
  vs 9,459,644 B in 12.26 s at `-d 0`. Do not claim encoding is faster in every case.
- Source caption: `source: README.md (Benchmarks) · docs/BENCH.md · docs/CHECKLIST.md`.

### 4.5 Decoder

- Rail: `DECODER`; `ISO/IEC 18181 · modular + VarDCT.`
- Feature cards (current):
  - `entropy`: hybrid uint, huffman, ANS, context maps, LZ77
  - `modular`: MA tree, predictors, RCT, palette, squeeze, multi-group tiles
  - `VarDCT`: IDCT 2–256, rDCT, AFV, Hornuss, dequant, block context, LF/HF, groups, LF smoothing
  - `render`: gaborish, EPF, upsampling, chroma 4:2:0/4:2:2/4:4:0, YCbCr, XYB→RGB, dither, orientation
  - `features`: patches, splines, blending, noise synthesis
  - `frames`: multi-frame/animation, 4 reference slots, LF frames, preview frames, progressive VarDCT
  - `channels`: alpha/spot channels, ICC parsing, float bit depths, frame name/duration, premultiplied alpha
  - `api`: decode_codestream, decode_codestream_f32, parse_jxl_file, metadata_out, preview_out, orig_icc_out
- Remaining gap callout (`not yet`): `CMS/ICC transforms · JPEG reconstruction ·
  downsampling · incremental API · official conformance suite · 7 files outside 6.1e-5.`
- Commands code panel: `./blxl info FILE.jxl`, `./blxl debug FILE.jxl`, `blood test`.
- ABI output layout code panel (unchanged 16-byte header: status, width/codestream length,
  height/0, channels/0, payload).
- Full djxl option suite: `optionSuite('djxl', DJXL_OPTIONS, './djxl in.jxl out.png',
  'docs/reference/djxl-help.txt · -vv')`.
- Source caption.

### 4.6 Encoder

- Rail: `ENCODER`; `lossless modular · round-trips blxl · jxl_cli · djxl.`
- Facts:
  - `lossless modular · 1–16 bit · 1/2/3/4 channels · multi-group`
  - `ANS entropy · MA-tree contexts · 14 predictors · RCT · palette · squeeze`
  - `ISOBMFF container · --container=0|1`
  - `metadata boxes: ICC / Exif / XMP (library API)`
  - `round-trips through blxl · jxl_cli · djxl`
- Callout (`lossless modular only`): `cjxl -d > 0 warns and writes lossless modular.
  VarDCT lossy encode: not yet.`
- Commands: `./cjxl photo.png photo.jxl -d 0`, `./blxl decode photo.jxl out.png`,
  `./djxl photo.jxl out.png`.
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

**cjxl (61):** 6 supported, 5 partial, 39 ignored, 11 rejected.
- supported: `-V/--version`, `--quiet`, `-v/--verbose`, `-h/--help`, `--container=0|1`,
  `--disable_output`.
- partial: `-d/--distance` (0 = lossless; >0 warns and writes lossless modular),
  `-q/--quality` (mapped to distance; 100 = lossless), `-e/--effort` (validated 1..10,
  11 with `--allow_expert_options`, echoed; no encoder effect),
  `-m/--modular` (1 forces modular; 0 falls back to lossless with warning),
  `--allow_expert_options` (allows effort 11; encoder ignores effort).
- ignored (parsed but no encoder effect): `-a/--alpha_distance`, `--strip_alpha`,
  `-p/--progressive`, `--group_order`, `--compress_boxes`, `--brotli_effort`,
  `-j/--lossless_jpeg`, `--num_threads`, `--photon_noise_iso`, `--intensity_target`,
  `-x/--dec-hints`, `--buffering`, `--jpeg_reconstruction_lfs`,
  `--allow_jpeg_reconstruction`, `--codestream_level`, `--faster_decoding`,
  `--premultiply`, `--keep_invisible`, `--center_x`, `--center_y`, `--progressive_ac`,
  `--qprogressive_ac`, `--progressive_dc`, `--resampling`, `--ec_resampling`,
  `--already_downsampled`, `--upsampling_mode`, `--epf`, `--gaborish`,
  `--override_bitdepth`, `--noise`, `--jpeg_reconstruction_cfl`, `--num_reps`,
  `--streaming_input`, `--streaming_output`, `--output_mode`, `--dots`, `--patches`,
  `--frame_indexing`.
- rejected (printed in `-v -v -v -v` help but `parse_cjxl_args` returns `Unknown argument`):
  `--disable_perceptual_optimizations`, `-I/--iterations`, `-C/--modular_colorspace`,
  `-g/--modular_group_size`, `-P/--modular_predictor`, `-E/--modular_nb_prev_channels`,
  `--modular_palette_colors`, `--modular_lossy_palette`, `-X/--pre-compact`,
  `-Y/--post-compact`, `-R/--responsive`.

**djxl (28):** 13 supported, 5 partial, 10 ignored.
- supported: `-V/--version`, `--quiet`, `-v/--verbose`, `-h/--help`,
  `--bits_per_sample`, `--disable_output`, `--output_extra_channels`, `--output_frames`,
  `--icc_out`, `--orig_icc_out`, `--background`, `--alpha_blend`, `--print_read_bytes`.
- partial: `--output_format` (png/apng, pnm family, npy, exif/xmp/jumbf; jpg/exr/pgx
  rejected), `--num_threads` (validated; pool width comes from `BLOOD_THREADS`),
  `--allow_partial_files` (tolerates truncated trailing box; no partial preview),
  `--preview_out` (writes preview only for `.npy` output), `--metadata_out` (JSON for
  `.npy` output).
- ignored: `--display_nits`, `--color_space`, `-s/--downsampling`, `-j/--pixels_to_jpeg`,
  `-J/--reconstruct_jpeg`, `-q/--jpeg_quality`, `--num_reps`, `--use_sjpeg`,
  `--norender_spotcolors`, `--no_coalescing`.

`--background` accepts `black`, `white` or `#RRGGBB` (requires `--alpha_blend`).

### 5.3 Option browser interaction

- Collapsed `<details id="cjxl-options">` and `<details id="djxl-options">`; summary shows
  tool name and option count.
- Inside:
  - search input (`type="search"`, placeholder `filter <tool> options`) filters rows live
    (matches name, short flag, syntax, description, status, note, example); matching groups
    open automatically; group counts update; empty groups hide;
  - status count chips (supported / partial / ignored / rejected);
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
  (`png/pnm/npy/exif/xmp/jumbf + option suite`), `cjxl drop-in`
  (`lossless modular, --container=0/1`), `jxl_wasm`
  (`wasm32 cdylib exports blxl_decode, blxl_encode`), `site`
  (`HTML + VanJS 1.5.2 + codec wasm worker`).
- Code panels list the implemented djxl flags (`--preview_out`, `--orig_icc_out`,
  `--alpha_blend`, `--background`, `--output_extra_channels`, `--output_frames`,
  `--allow_partial_files`, `--print_read_bytes`) and encoder metadata boxes
  (`jxl.MetadataBox`, `jxl.wrap_jxl_container_with_boxes`,
  `jxl.encode_modular_lossless_with_boxes`; boxes ICC/Exif/XMP).
- Source caption.

### 6.2 Provenance

- Band id `provenance`, label `PROVENANCE`.
- Exact statement: `a Blood implementation of JPEG XL (ISO/IEC 18181), drawing on jxl-rs,
  libjxl, libjxl-tiny and jxltran.`
- Facts: `ISO/IEC 18181-1:2024 · -2:2026 · -3:2025 · -4:2022`;
  `Blood 0.0.22 · workspace.blood`;
  `jxl-rs · libjxl · libjxl-tiny · jxltran · BSD-3-Clause · JPEG XL Project Authors ·
  licenses/ · NOTICE.md`;
  `pure Blood: no unsafe · no FFI · UI: HTML/CSS/JS + VanJS 1.5.2 MIT + codec wasm worker`.
- Five links: github.com/Kyza/blxl, github.com/libjxl/libjxl, github.com/libjxl/jxl-rs,
  github.com/anomalyco/blood, ISO/IEC 18181-1:2024 (exact URLs in `site.js`).

### 6.3 Limits

- `encoder`: `VarDCT lossy · multi-threaded encode: not yet. cjxl -d > 0 warns → lossless
  modular.`
- `decoder`: `7/120 corpus > 6.1e-5 (max 0.00128). CMS/ICC · JPEG reconstruction ·
  downsampling · incremental API: not yet.`
- `cli`: `--num_threads: parsed; pool uses BLOOD_THREADS. Ignored flags: see suites.
  cjxl -vvvv modular flags: rejected.`
- `performance`: `Decode faster on 4/4 bench images at 1 and max threads. Corpus 184 files:
  2.55× with threads.`
- `site`: `no size cap; bounded by browser memory.`
- Roadmap: `VarDCT lossy encoder.`; `multi-threaded encoding.`;
  `CMS/ICC transforms · JPEG reconstruction · downsampling · incremental API · official
  conformance suite · 7 corpus files.`

### 6.4 Footer

`blxl 0.1.0 · Blood 0.0.22 · BSD-3-Clause (JPEG XL Project Authors)`, the same five links,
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
    (`supported`, `partial`, `parsed, ignored`, `rejected`).
  - Images have alt text (`Image preview`, side labels for the reveal layers).
  - Contrast uses the palette above; subtle text is only for captions/metadata.

## 8. Technical architecture

### 8.1 Files

| Path | Role |
|---|---|
| `site/package.blood` | Package `site`, entry `site.main`; deps `jxl` and `blxl` (`.Path`), caps/test_caps `[.Fs, .Env, .Stdio, .Scheduler]`, batches `site` (`site/main.blood`) and `tests` (`site/site_tests.blood`, `site/site_crip_tests.blood`), test_dep crip v0.6.0 (`caps: [.Fs]`). |
| `site/main.blood` | Native Blood site generator. Reads `site/*` assets and copies `testdata/` samples; decodes each sample with `jxl.parse_jxl_file` + `jxl.decode_codestream` and writes `samples/<base>.png` via `blxl.png_bytes` / `png_bytes_rgb` / `png_bytes_gray_alpha` / `png_bytes_gray`; writes `.nojekyll` and `codec.wasm`. Exits 1 with an `error: ...` stderr line on failure. |
| `site/index.html` | HTML shell: title `blxl — JPEG XL in Blood`, description, stylesheet, module script, `<div id="app">`, hidden file input. |
| `site/style.css` | All styling, palette, animations, revealer, option suite, responsive rules. |
| `site/site.js` | VanJS 1.5.2 app + main-thread glue + embedded option data. No codec call. |
| `site/codec-worker.js` | Module worker: lazily loads `codec.wasm`, runs `blxl_decode`/`blxl_encode`, measures codec time, round-trip decodes encode output after timing, transfers buffers. |
| `site/vendor/van-1.5.2.js` | VanJS 1.5.2 (4,864 B, MIT). |
| `site/site_tests.blood` | Static asset + option-completeness + claims tests. |
| `site/site_crip_tests.blood` | crip fault-injection tests for the generator over `std.sys.MemFs` (valid sample bytes are loaded from `testdata/gradient_lossless.jxl`; checks copied samples, reference PNGs, text outputs). |
| `jxl_wasm/main.blood` | Wasm ABI (`blxl_decode`, `blxl_encode`), unchanged. |
| `site/dist/` | Generated (not committed). |

Generated `site/dist` contents (exact):

```
index.html
style.css
site.js
codec-worker.js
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

### 8.2 Generator (`site/main.blood`)

1. Parse `--out DIR` (default `site/dist`) and `--codec FILE` (default `bin/codec.wasm`).
2. Read `site/index.html`, `site/style.css`, `site/site.js`, `site/codec-worker.js`,
   `site/vendor/van-1.5.2.js`, `site/vendor/LICENSE`; error + exit 1 on failure.
3. Remove and recreate `out_dir`, `out_dir/vendor`, `out_dir/samples`.
4. Write the six assets, `.nojekyll`, and for each of the four samples: copy the `.jxl`
   and write the native reference `.png` (same base name).
5. Read `--codec FILE` and write `out_dir/codec.wasm`.
6. Print `wrote site to <out> (codec <out>/codec.wasm)` to stderr; exit 0.
7. `main()` provides `std.tasks.PoolTasks`; `reference_png` requires `std.tasks.Tasks`;
   errors use `eprint_line` (`write_err_bytes_no_sigpipe(...) ?? ()`) so stderr faults do
   not change the exit code. All catches print `std.sys.IoKind.message(kind)` or
   `jxl.Error.message(e)`.

### 8.3 Worker protocol (`site/codec-worker.js`)

```
// request:   { id, fileName, bytes }   bytes transferred
// decode ok: { id, ok: true, kind: 1, width, height, channels, samples, elapsedMs }
// encode ok: { id, ok: true, kind: 2, width, height, channels,
//                decodedWidth, decodedHeight, decodedChannels, output, decoded, elapsedMs }
// error:     { id, ok: false, kind: 0, error }
```

- The decode path is unchanged: copy input, call `blxl_decode` with a 16-byte header; if
  `rc == 0 && status == 2`, read `w`,`h`,`c` and reallocate `16 + w*h*c`; no size limit;
  `rc == 0` → `the decoder could not read this jpeg xl file`.
- The encode path is unchanged up to timing: `createImageBitmap` → `OffscreenCanvas` →
  `getImageData`; channel count 4 if any alpha != 255 else 3; build `width, height,
  channels` + samples; call `blxl_encode`; if `rc == 0 && status == 2`, reallocate from
  `16 + header[4]`. After timing and freeing buffers, decode the produced codestream back
  through the same wasm decoder (`const roundtrip = decode(ex, output)`); a failed
  round-trip returns `the encoder could not encode this image`. `elapsedMs` is strictly
  the final `blxl_encode` interval.
- No 1024 size cap, no "too large" rejection, no `surface.wasm`.

### 8.4 Build and test commands

```sh
blood check
BLOOD_NO_VERDICT_CACHE=1 blood test
bandage
blood lint jxl blxl djxl cjxl tools jxl_wasm site bench
BLOOD_WASM_LD=/usr/bin/wasm-ld blood build jxl_wasm.root --target wasm32-unknown-unknown --emit cdylib -o ./bin/codec.wasm
blood run site.main -- --codec ./bin/codec.wasm --out site/dist
cd site/dist && python3 -m http.server 8765 --bind 127.0.0.1
```

### 8.5 Tests (`site/site_tests.blood`)

- `site shell loads the vendored VanJS module`: index.html shell, accept attribute, no
  canvas/surface.wasm/host.js.
- `stylesheet uses the Blood ink palette, revealer and motion primitives`: palette tokens,
  no Catppuccin, responsive breakpoints, reduced-motion query, revealer/option/keyframe
  classes.
- `page uses VanJS state and keeps codec calls in the worker`: import, state/derive, worker
  creation/message, exact status strings, preview strings, no codec identifiers in
  `site.js`, no setInterval/rAF, no size-limit strings.
- `page has the draggable before/after revealer and motion hooks`: revealer function,
  slider role/ARIA, clipPath updates, pointer and keyboard handling, range input, motion
  hooks, labels.
- `codec worker measures around the codec call, round-trips and sets no size limits`:
  exact timing snippets, round-trip decode fields, error strings, no 1024/too large.
- `vendored VanJS is the single-file MIT ES module`.
- `every cjxl and djxl help option is present in the site option data`: the option
  completeness contract in Section 5.1 (50 cjxl + 28 djxl captured lines; 89 records).
- `site claims are current: provenance, benchmarks, gates and limits`: provenance wording,
  all 12 current decode numbers per mode, hyperfine/date, conformance summary, bench
  modes, current gates (`picked=402`, `no findings in 111 files`, `ok: 0 lint findings`),
  and sa-4 features.
- `generator copies the HTML, VanJS, worker, codec and native reference assets`: generator
  paths/strings, reference PNG helpers, jxl/blxl deps and Scheduler.
- `site_crip_tests.blood` (2 tests) attacks the generator's `std.sys.Fs` and
  `std.sys.Stdio` over `std.sys.MemFs`, seeding valid `gradient_lossless.jxl` bytes to
  exercise the native reference PNG path; success checks exact text outputs, copied sample
  bytes and PNG signatures; stale files are removed; errors are clean exit 1 with stderr.

### 8.6 Performance budgets

- Initial load: `index.html` + `style.css` + `site.js` + `vendor/van-1.5.2.js` only.
  Measured at implementation time: `index.html` 561 B, `style.css` 31,443 B,
  `site.js` 90,491 B, `van-1.5.2.js` 4,864 B → total 127,359 B (~124.4 KiB), under
  the 150 KiB budget. `codec.wasm` is fetched only inside the worker on first conversion.
- `codec.wasm` is ~1.13 MB, lazy-loaded in the worker only; no codec call on the main
  thread.
- One worker and one wasm instance for the page lifetime; object URLs revoked; one
  conversion in flight at a time.
- Zero network requests for user file data; only local static assets (`codec.wasm`,
  JS/CSS, `samples/*`).

## 9. Acceptance criteria

### Build/artifacts

- A1. `blood check` → `ok: check`.
- A2. `BLOOD_NO_VERDICT_CACHE=1 blood test` → all pass, `picked=402 executed=402
  passed=402 failed=0 skipped=0 refused=0` (includes 9 site asset tests and 2 crip
  generator tests; exact count may be higher only if new tests are added).
- A3. `bandage` → `no findings in 111 files`; `blood lint jxl blxl djxl cjxl tools jxl_wasm
  site bench` → `ok: 0 lint findings`.
- A4. `blood run site.main -- --codec ./bin/codec.wasm --out site/dist` creates exactly the
  files in Section 8.1, including all four reference PNGs; `codec.wasm` has zero imports
  and exports `memory`, `blood_alloc`, `blood_free`, `blxl_decode`, `blxl_encode`.
- A5. `site/dist/samples/` has the four `.jxl` files (159, 458, 52, 2295 B) and four PNG
  references.

### Browser (headless Chromium 159 over CDP, local server)

- B1. Page loads with zero console errors/warnings.
- B2. Initial resource entries contain only `index.html`, `style.css`, `site.js`,
  `vendor/van-1.5.2.js`; `codec.wasm` is absent until a conversion.
- B3. All four sample buttons decode; statuses, dims, stats and download labels match;
  each shows the revealer with both images loaded (`naturalWidth`/`naturalHeight` match
  decoded dims), labels `Native Reference` / `Wasm Decode`, `role="slider"`,
  `aria-valuenow="50"` initially, and the divider/clip-path.
- B4. Dragging with the mouse changes the percentage/clip-path (`50` → `75` in the
  verification run); keyboard `Home`/`ArrowRight`/`End` yields `0`/`1`/`100`.
- B5. Uploading a PNG encodes; status `encoded W × H lossless`; revealer labels `Original`
  / `Decoded .jxl`, both images load, and the download is `.jxl`.
- B6. Both option suites are closed initially; opening shows all rows (61 cjxl, 28 djxl),
  filter works, and toggling options updates the builder command (e.g.
  `./cjxl photo.png photo.jxl --distance=1.0`; `./djxl in.jxl out.png --alpha_blend
  --background=#ff0000`).
- B7. No horizontal overflow at 1280×900, 900×1200, 420×900; no clipped text; revealer and
  option suite usable at all three widths.
- B8. Idle DOM mutations over 1 s = 0 (MutationObserver) while CSS hero animation runs.
- B9. `prefers-reduced-motion: reduce` disables non-essential motion and still reveals all
  content.
- B10. Visible word count at 1280×900: ≤ ~1,580 total (measured 1,340) and ≤ ~900 prose
  (measured 899).
