# blxl showcase site specification

Status: implementation spec for the blxl showcase site in `/home/kyza/Projects/blxl`.
Target: Blood 0.0.22 generator + plain HTML/CSS/JS with vendored **VanJS 1.5.2**.
This document is the source of truth for `site/`, `site/dist`, and the browser glue.

## 0. Sources and implementation declaration

Read for this spec:

- `README.md`, `AGENTS.md`, `docs/CHECKLIST.md`, `docs/PORT_MAP.md`, `docs/DEPLOY.md`
- `site/main.blood`, `site/package.blood`, `site/index.html`, `site/style.css`, `site/site.js`,
  `site/codec-worker.js`, `site/site_tests.blood`, `site/site_crip_tests.blood`
- `jxl_wasm/main.blood` (the wasm ABI)
- `bench/main.blood`, `tools/main.blood`, `blxl/main.blood`, `jxl/api/decoder.blood`,
  `jxl/encode/modular.blood` (exact command, ABI and API names)
- `testdata/` (bundled samples)
- `vanjs-core@1.5.2` (`src/van.js`, 4,864 bytes, MIT) from
  <https://unpkg.com/vanjs-core@1.5.2/src/van.js>; listed in the Krausest
  js-framework-benchmark table as `vanjs-v1.5.2`

External reference studied for general principles only: <https://blood-lang.org> (read
2026-12-24).

**Implementation rule.** The showcase UI is plain HTML/DOM built by **VanJS 1.5.2**
(`site/vendor/van-1.5.2.js`, single ES module, no dependencies, no transpiler, no npm
install). The visible page uses HTML elements, CSS and VanJS reactive state; there is no
UI wasm and no canvas-based UI. Nothing is copied from Blood's official site: no text, no
code, no CSS, no fonts, no images, no assets and no exact layout.

**Provenance note.** blxl is an independent Blood implementation of JPEG XL. Viewing
source is allowed (it is not a strict cleanroom); libjxl v0.13.0 `djxl` is the black-box
output oracle. Every number below is taken from the repository docs/commands named next to
it.

---

## 1. Purpose, audience and product positioning

### Purpose

Explain and demonstrate **blxl**, a Blood implementation of JPEG XL (ISO/IEC 18181), by
letting a visitor decode and encode a real file in the browser with the actual Blood codec.
The site is a working proof, not a marketing page.

### Audience

- Developers who know JPEG XL or Blood and want to see whether the claims are real.
- Evaluators checking provenance, standards compliance and current limitations.
- Anyone who has a `.jxl` or an ordinary image and wants to try the codec without
  installing anything or uploading a file.

### Positioning

- **Product:** `blxl` — a JPEG XL codec written in Blood: core library `jxl`, combined CLI
  `blxl`, drop-in `djxl`/`cjxl`, WebAssembly converter `jxl_wasm`, and this showcase site.
- **Promise:** bring your own file; decode `.jxl` to a PNG preview and download, or encode
  PNG/JPEG/WebP as a lossless `.jxl`; everything runs locally in WebAssembly; nothing is
  uploaded.
- **Status:** pre-alpha. The decoder covers the feature set tracked in `docs/CHECKLIST.md`;
  the encoder is lossless modular only (no VarDCT lossy encoder yet); performance is
  unoptimized scalar single-threaded; 113/120 corpus files match `djxl` within `6.1e-5`
  and 7 differ numerically (Section 4.3).
- **Tone:** terse, factual, lowercase prose; every claim is paired with a number, source
  path or exact command; limitations appear next to the claim, not buried.

---

## 2. Design principles

| Principle | What it means | How it applies to blxl |
|---|---|---|
| Less wordy, more visual | Prefer labels, tiles, badges, bars and demos over paragraphs. | Short rail labels and one-line explanations; stat tiles; feature cards; a real benchmark bar chart; visual status dots and callouts. |
| The product is the proof | Show a claim by running code, not by describing it. | The converter is the first substantive band and runs the real `jxl_wasm` exports in a worker. Sample files make it work without a file on disk. |
| Claim + evidence + artifact | Every claim has a measured number and the exact snippet/command that produced it. | Results, benchmarks and gates use exact numbers from `docs/CHECKLIST.md`/`README.md`, with the command and source file listed. |
| One accent, used semantically | Dark neutral ground, one accent colour for the primary path and active state, never decoration. | Accent `#dc2626` marks the primary action, active indicator, dropzone drag state, error emphasis and the blxl chart series. |
| Type hierarchy over type quantity | Uppercase tracked labels, lowercase prose, monospace for system text/code/stats. | Labels are uppercase mono; prose is `system-ui`; code, stats, filenames and commands are mono. No custom webfonts. |
| Repeated section rhythm | One consistent band template: label, one-line explanation, optional instruction, demo/evidence, source line. | `.band` with a `.rail` (220 px at ≥1000 px, stacked below) and a `.body`; `.stat-grid`, `.feature-grid`, `.code-panel` repeat. |
| Exact commands and copyable setup | Give the command that reproduces the result. | Hero build block has a `Copy Commands` button; benchmark and gates blocks show the exact commands. |
| Restraint in chrome | No decorative gradients, glows, emoji or stock imagery. | Flat surfaces, hairlines, one accent; the only image is the decoded preview `<img>`. |

---

## 3. Visual system

### 3.1 Theme: Blood-style dark, not Catppuccin

The old Catppuccin Mocha palette (`#1e1e2e`, `#181825`, `#f38ba8`, …) is **removed**.
The CSS custom properties in `site/style.css` are:

| Token | Value | Use on the site |
|---|---|---|
| `--bg` | `#111113` | Page ground; `<body>` background; code/stat inset |
| `--surface` | `#18181b` | Cards, code panels, drop zone, preview frame, chart rows |
| `--border` | `#27272a` | 1 px card/code borders, table rules, tabs |
| `--text` | `#f4f4f5` | Headings, primary prose, stat values |
| `--muted` | `#a1a1aa` | Secondary prose, explanations, inactive labels |
| `--subtle` | `#71717a` | Captions, metadata, source lines, placeholder subtitles |
| `--accent` | `#dc2626` | Primary button fill, active tab/dropzone border, accent dot, blxl bars |
| `--accent-ink` | `#fb9890` | Error status ink and danger callout edge |
| `--white` | `#ffffff` | Label on an accent button (4.83:1) |

Rules:

- Use only these colours (plus `transparent` and CSS derived dimming); do not introduce a
  second palette, gradients, glow shadows or Catppuccin colours.
- Measured contrast against `#111113`: `text` `#f4f4f5` = 17.16:1; `muted` `#a1a1aa` =
  7.36:1; `subtle` `#71717a` = 3.90:1; `accent` `#dc2626` = 3.91:1; white `#ffffff` on
  `accent` = 4.83:1; danger ink `#fb9890` = 8.98:1.
- Body copy uses `--text` or `--muted`. `--subtle` is only for captions, source lines and
  non-essential metadata. Never use `--subtle` for long prose.
- Error status uses `--accent-ink`, not bare accent text.
- **UI text rule:** Title Case labels (`Choose File`, `Copy Commands`, `Back To Top`);
  Pascal Case buttons with spaces; sample buttons keep their exact filenames.

### 3.2 Spacing, radius, borders

| Token | Value | Application |
|---|---:|---|
| `--radius-sm` | 4 px | badges, small chips |
| `--radius-md` | 6 px | buttons, code panels, inputs |
| `--radius-lg` | 8 px | cards, preview frame, stat tiles |
| `--radius-xl` | 12 px | drop zone, hero card, build panel |
| hairline | 1 px | every border, divider, table rule |
| focus | 2 px | `:focus-visible` outline (`var(--text)`, offset 2 px) |
| content max | 1120 px | `.wrap` content measure |
| rail | 220 px | `.rail` width at ≥1000 px |
| rail/body gap | 32 px | `.band-grid` column gap |

### 3.3 Typography

- Sans: `system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif`.
- Mono: `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`.
- Hero wordmark: 64 px (48 px ≤760, 40 px ≤520), weight 700, `--text`.
- Hero pitch: 20 px (17 px ≤760). Sub/caveat: 15 px / 13.5 px `--muted`.
- Section labels / stat keys / code titles: 11.5 px mono uppercase `--muted`, letter-spacing
  0.08em.
- Rail explanation: 13.5 px `--muted`; instruction: 13.5 px semibold `--text`.
- Body/cards: 13–15 px; code: 12 px mono line-height 1.6; captions/source: 11.5 px mono
  `--subtle`.
- No downloaded webfonts.

### 3.4 Layout grid and responsive behaviour

DOM shape:

```html
<header class="hero">
  <div class="wrap"> hero copy + pipeline card + stat tiles + caveat + build panel </div>
</header>
<section class="band" id="converter">   <!-- likewise results, benchmarks, decoder,
  <div class="wrap band-grid">          encoder, interfaces, cleanroom, limits -->
    <aside class="rail"> label + explanation + instruction </aside>
    <div class="body"> ... </div>
  </div>
</section>
<footer class="footer"> ... </footer>
```

Breakpoints:

| Width | Layout |
|---:|---|
| ≥ 1000 px | Two-column band: rail 220 px + body; content max 1120 px; 24 px gutters. Hero copy + 340 px pipeline card side by side. |
| 760–999 px | Single column bands (rail stacked above body); hero single column. |
| ≤ 760 px | 16 px gutters; band padding 32 px; converter top stacks preview under drop zone; benchmark value moves under its bar. |
| ≤ 520 px | Wordmark 40 px; hero stat tiles 2 × 2; pipeline boxes stack vertically; buttons full-width except sample/tab chips; tables become stacked blocks. |

Never allow horizontal scroll. Verified at 1280×900, 900×1200 and 420×900 with zero
elements extending past `innerWidth`.

---

## 4. Information architecture

Page order: hero → converter → results → benchmarks → decoder → encoder → interfaces →
cleanroom → limits → footer.

### 4.1 Hero

- **Copy (exact):**
  - eyebrow: `ISO/IEC 18181 · JPEG XL` with an accent dot
  - wordmark: `blxl`
  - pitch: `a JPEG XL codec written in Blood.`
  - sub: `decode and encode JPEG XL locally in your browser. the codec runs in WebAssembly on your machine; nothing is uploaded.`
  - badges: `pre-alpha`, `decoder: full feature set`, `encoder: lossless modular only`, `Blood 0.0.22`
  - caveat: `the decoder follows ISO/IEC 18181 and is checked against libjxl v0.13.0 djxl. the encoder writes lossless modular codestreams only; VarDCT lossy encoding is not implemented yet.`
  - pipeline card: header `JPEG XL` / `codec pipeline`; nodes `.jxl` (`input`),
    `codec.wasm` (`worker`, accent border), `.png · .jxl` (`output`); foot
    `no upload · no server · no size limit`.
  - stat tiles: `decoded` `120 / 120`; `within 6.1e-5` `113 / 120`;
    `conformance decoded` `38 / 38`; `conformance match` `34 / 38`.
  - build panel (`build and run`), copy button `Copy Commands` (changes to `Copied` for
    1.5 s), exact commands:
    ```
    blood build jxl_wasm.root --target wasm32-unknown-unknown --emit cdylib -o ./bin/codec.wasm
    blood run site.main -- --codec ./bin/codec.wasm --out site/dist
    cd site/dist && python3 -m http.server 8765 --bind 127.0.0.1
    ```
  - links: `github.com/Kyza/blxl` → <https://github.com/Kyza/blxl>; `specification` →
    <https://www.iso.org/standard/85066.html>.
- **What it proves:** identity, privacy (nothing uploaded), status and the exact way to
  build and serve the page locally.
- **Interaction:** `Copy Commands` copies the three-line command block with
  `navigator.clipboard.writeText`; link buttons open in a new tab.
- **Acceptance:** all text visible at 780 px; caveat above the fold; clipboard receives the
  exact three lines.

### 4.2 Converter (the centerpiece live demo)

- **Label:** `CONVERTER`
- **Rail copy (exact):**
  - explanation: `decode .jxl → png preview, or encode png / jpeg / webp → lossless .jxl. runs in a web worker; the page stays responsive.`
  - instruction: `choose a file, drop one anywhere, or try a sample.`
- **Body:**
  - Drop zone: dashed 1 px border, upload icon, `drop a .jxl, png, jpeg or webp here`,
    `the codec runs in a web worker. nothing leaves your machine.`, primary button
    `Choose File`.
  - Preview frame: `Image preview` / `choose a file to preview it here.` while idle; once a
    result exists, `<img id="preview" alt="Image preview">` with the decoded or source
    image (small images under 200 px on both axes are shown at 192 px wide), and the meta
    row appears with `Image preview` and the pixel dimensions.
  - Sample row: `try a sample:` and buttons for the four bundled samples with their sizes:
    `gradient_lossless.jxl` (159 B), `gradient_lossy.jxl` (458 B),
    `orientation2_flip_horizontal.jxl` (52 B), `has_permutation.jxl` (2295 B). Each button
    has a title naming the kind (`modular`, `VarDCT`, `orientation`, `2143 × 1050`).
  - Status line (`#status`, `role="status"`, `aria-live="polite"`): exact strings in 5.3.
  - Stats (`#converter-stats`, four tiles, exact labels): `File`, `Input`, `Output`, `Time`.
    Values are `—` before a result.
  - Caption: `time is measured inside the worker around the codec call only; it excludes file read, transfer, image decode, canvas and png encoding.`
  - Download link: hidden until a result; id `download`, class `btn primary lg`, text
    `Download <output name>`, `download` attribute = `<output name>`.
  - Worker boundary code panel (`worker boundary`):
    ```js
    // site/site.js (main thread)
    worker.postMessage({ id, fileName, bytes }, [bytes])
    // site/codec-worker.js (worker)
    const t0 = performance.now()
    const rc = codec.blxl_decode(inPtr, inLen, outPtr, outLen) >>> 0
    const t1 = performance.now()
    ```
    plus the line `wasm exports: blxl_decode / blxl_encode`.
- **What it proves:** the Blood decoder and encoder run in the browser, on the visitor's
  machine, with no upload; the UI thread stays responsive; reported time is codec time only.
- **Interaction:** hidden `<input id="file" type="file">`, drag-and-drop anywhere, sample
  buttons, download link. All rules are in Section 5.
- **Data/source:** `jxl_wasm/main.blood` ABI; `testdata/` samples copied to
  `site/dist/samples/`; `site/site.js`; `site/codec-worker.js`.
- **Acceptance:** Section 10 items C1–C15.

### 4.3 Results / conformance

- **Label:** `RESULTS`
- **Rail copy (exact):** `the decoder was measured against libjxl v0.13.0 djxl on the 120-file jxl-rs decoder corpus.`
- **Stat tiles (exact values):** `120 / 120` (corpus decode), `113 / 120` (within 6.1e-5),
  `0` (shape mismatches), `38 / 38` (conformance decode), `34 / 38` (conformance match).
- **Corpus table** (headers `file`, `max abs error vs djxl`, `samples over 6.1e-5`):

  | file | max abs error vs djxl | samples over 6.1e-5 |
  |---|---:|---:|
  | `candle.jxl` | `0.00128174` | `602` |
  | `tirr_photo.jxl` | `0.00042462` | `18314` |
  | `multiple_layers_noise_spline.jxl` | `0.000348091` | `4458` |
  | `conformance_test_images/bike.jxl` | `0.000248387` | `3` |
  | `conformance_test_images/bike_5.jxl` | `0.000248387` | `3` |
  | `conformance_test_images/animation_spline.jxl` | `7.7337e-05` | `29` |
  | `conformance_test_images/animation_spline_5.jxl` | `7.7337e-05` | `29` |

- **Notes (exact):**
  - `jxl_cli also differs from djxl on these files (candle.jxl 0.00128, tirr_photo.jxl 0.2718, bike.jxl 0.000248, multiple_layers_noise_spline.jxl 0.000366, animation_spline.jxl 0.000154); blxl's tirr_photo.jxl output is closer to djxl than jxl_cli's.`
  - `decode with blxl and libjxl v0.13.0 djxl; compare image shape and normalized max absolute channel difference; tolerance 6.1e-5. measured 2026-12-24; numbers recorded in docs/CHECKLIST.md. the conformance report script is an open checklist item; per-file pixel diff is available with ./jxl_tools compare FILE.jxl.`
- **Gates panel (exact commands):**
  ```
  blood check && blood test
  bandage
  blood lint jxl blxl djxl cjxl tools jxl_wasm site bench
  ```
- **Recorded outcomes panel (exact strings):**
  ```
  blood check → ok: check
  blood test → picked=346 executed=346 passed=346 failed=0 (fresh run with BLOOD_NO_VERDICT_CACHE=1)
  bandage → no findings in 102 files (1.8% duplicated, 24 suppressed)
  blood lint jxl blxl djxl cjxl tools jxl_wasm site bench → ok: 0 lint findings
  ```
- **Code panel `jxl_wasm/main.blood (blxl_decode)`:**
  ```blood
  let jf: jxl.File = try { jxl.parse_jxl_file(data)? } catch { e => {
      provide { std.Log.Null } { std.Log.error(jxl.Error.message(e)) }
      write_u32(mut out, 0, 1)
      return 0
  } }
  let img: jxl.DecodedImage = try { jxl.decode_codestream(jf.codestream.view_of())? } catch { e => {
      provide { std.Log.Null } { std.Log.error(jxl.Error.message(e)) }
      write_u32(mut out, 0, 1)
      return 0
  } }
  ```
- **Source line:** `source: docs/CHECKLIST.md, README.md (Output parity), jxl_wasm/main.blood`
- **What it proves:** decoder correctness at scale, the exact tolerance, honest disclosure
  of the 7 exceptions, and the test gates.
- **Acceptance:** every displayed number matches `docs/CHECKLIST.md` verbatim.

### 4.4 Performance benchmarks

- **Label:** `BENCHMARKS`
- **Rail copy (exact):** `single-threaded Blood decoder vs multithreaded libjxl v0.13.0 djxl and jxl-rs jxl_cli. reference timings include process startup. the Blood decoder is scalar and single-threaded; these are pre-optimization numbers and optimization work is in progress.`
- **Chart:** a global linear millisecond scale across all four cards (max = 84.2 ms); each
  card is one benchmark row, with three bars (`blxl` accent, `djxl` muted, `jxl_cli`
  subtle) and the exact value strings:
  - `zoltan_tasi_unsplash.jxl` (`896×1080, 20 groups`): `84.2 ms · 11.50 MP/s` /
    `29.7 ms · 32.57 MP/s` / `13.4 ms · 72.51 MP/s`
  - `green_queen_vardct_e3.jxl` (`438×589, 6 groups`): `61.7 ms · 4.18 MP/s` /
    `14.9 ms · 17.31 MP/s` / `7.4 ms · 34.83 MP/s`
  - `gradient_lossy.jxl` (`64×48`): `10.2 ms · 0.30 MP/s` / `7.9 ms · 0.39 MP/s` /
    `2.9 ms · 1.04 MP/s`
  - `gradient_lossless.jxl` (`64×48`): `0.40 ms · 7.69 MP/s` / `4.6 ms · 0.67 MP/s` /
    `2.3 ms · 1.35 MP/s`
- **Legend:** `blxl (Blood)`, `libjxl (djxl)`, `jxl-rs (jxl_cli)`.
- **Reproduce panel (exact commands):**
  ```
  blood build bench.main -o ./bin/bench
  ./bin/bench zoltan_tasi_unsplash.jxl --reps 3
  ./bin/bench green_queen_vardct_e3.jxl --reps 3
  ./bin/bench gradient_lossy.jxl --reps 3
  ./bin/bench gradient_lossless.jxl --reps 3
  ```
- **Source line:** `source: README.md (Benchmarks), docs/CHECKLIST.md (Benchmarks, 2026-12-24)`
- **What it proves:** speed claims are measured, including the fact that the decoder is
  currently slower than both references on three of four rows; it does not sell a speed win.
- **Acceptance:** all four rows and all 12 values are present exactly; the
  pre-optimization caveat is visible; no invented acceleration claim.

### 4.5 Decoder capability showpiece

- **Label:** `DECODER`
- **Rail copy (exact):** `the decoder implements the JPEG XL feature set tracked in docs/CHECKLIST.md: modular and VarDCT frames, entropy coding, transforms, rendering stages and multi-frame features.`
- **Feature cards (exact groups):**
  - `entropy`: `hybrid uint, huffman, ANS, context maps, LZ77`
  - `modular`: `MA tree, predictors, RCT, palette, squeeze, multi-group tiles`
  - `VarDCT`: `IDCT 2–256, rDCT, AFV, Hornuss, dequant matrices, block context map, colour correlation, coefficient order, LF/HF metadata, LF groups, groups, adaptive LF smoothing`
  - `render`: `gaborish, EPF, upsampling, chroma upsampling 4:2:0/4:2:2/4:4:0, YCbCr, XYB→RGB, dither, orientation`
  - `features`: `patches, splines, blending, noise synthesis`
  - `frames`: `multi-frame/animation coalescing, 4 reference slots, LF frames, preview frames, multi-pass progressive VarDCT`
  - `channels`: `extra channels (alpha, spot colour), compressed ICC profile parsing, 16-bit/32-bit float bit depths, want_icc linear-sRGB output rule`
  - `api`: `decode_codestream, decode_codestream_f32, parse_jxl_file`
- **Gap callout (`not yet`):** `frame name/duration metadata, premultiplied alpha, general CMS/ICC transforms, JPEG reconstruction, output downsampling, incremental decoder API, official conformance suite, 7 files outside 6.1e-5.`
- **Try-it line (exact):** `decode a sample above; gradient_lossy.jxl exercises the VarDCT path and gradient_lossless.jxl the modular path.`
- **Commands panel:**
  ```
  ./blxl info FILE.jxl
  ./blxl debug FILE.jxl
  blood test
  ```
- **ABI layout panel:**
  ```
  u32 status   0 = ok, 1 = decode/encode error, 2 = output buffer too small
  u32 width    (decode) image width;  (encode) codestream byte length
  u32 height   (decode) image height; (encode) 0
  u32 channels (decode) 1..4;         (encode) 0
  bytes         (decode) interleaved u8 samples; (encode) JPEG XL codestream
  ```
- **Source line:** `source: README.md (What it does), docs/CHECKLIST.md, docs/PORT_MAP.md, jxl_wasm/main.blood`
- **Acceptance:** every listed feature exists in `docs/CHECKLIST.md` as `[x]`; every item in
  the gap callout exists as `[ ]`; no omitted limitation.

### 4.6 Encoder capability showpiece

- **Label:** `ENCODER`
- **Rail copy (exact):** `the encoder writes lossless modular JPEG XL: 1, 3 or 4 channels, 8- or 16-bit integer samples, multi-group tiles and optional ISOBMFF container wrapping. output round-trips through blxl, jxl_cli and djxl.`
- **Facts list (exact):**
  - `bit writer; gradient predictor; fixed canonical Huffman prefix codes; (4, 2, 0) hybrid uint`
  - `group size 256 × 256 (group_size_shift=1), tested at 1500 × 1200`
  - `YCoCg RCT (rct_type 6) for 3+ channels`
  - `optional ISOBMFF container wrapping; cjxl --container=0/1`
  - `not yet: VarDCT lossy encoding; palette/squeeze transforms; ANS entropy; better predictor/tree selection; container metadata boxes (ICC/Exif/XMP); 16-bit PNG input (16-bit PNM works)`
- **Callout (`lossless modular only`):** `cjxl -d > 0 currently warns and writes a lossless modular codestream. cjxl options such as -e, --progressive_*, --resampling, --lossless_jpeg, --modular and --effort are parsed and ignored.`
- **Try-it line (exact):** `use the converter above: choose a png, jpeg or webp and download the lossless .jxl.`
- **Commands panel:**
  ```
  ./cjxl photo.png photo.jxl -d 0
  ./blxl decode photo.jxl out.png
  ./djxl photo.jxl out.png
  ```
- **Signatures panel (`jxl/encode/modular.blood`):**
  ```blood
  pub fn encode_modular_lossless(width: u64, height: u64, channels: u64, samples: [u8]) -> Vec<u8> fails { Error }
  pub fn encode_modular_lossless_samples(width: u64, height: u64, channels: u64, samples: [u32], bits_per_sample: u32) -> Vec<u8> fails { Error }
  pub fn encode_modular_lossless_container(width: u64, height: u64, channels: u64, samples: [u32], bits_per_sample: u32, use_container: bool) -> Vec<u8> fails { Error }
  ```
- **Source line:** `source: README.md (What it does), docs/CHECKLIST.md, docs/PORT_MAP.md, jxl/encode/modular.blood`
- **Acceptance:** the VarDCT-not-implemented warning is visible; no copy implies lossy
  encoding works.

### 4.7 Interfaces

- **Label:** `INTERFACES`
- **Rail copy (exact):** `one codec, four surfaces: a Blood library, a combined blxl cli, drop-in djxl and cjxl binaries, and a wasm converter that powers this page.`
- **Tabs:** `Library`, `CLI`, `WASM` (Title Case; active tab held in VanJS state `ui.tab`,
  `role="tab"`, `aria-selected`). The visible code panel is replaced reactively.
  - **Library** (`TAB_CODE.library`):
    ```
    jxl.parse_jxl_file(data)
    jxl.decode_codestream(codestream)
    jxl.decode_codestream_f32(codestream)
    jxl.encode_modular_lossless(width, height, channels, samples)
    jxl.encode_modular_lossless_samples(width, height, channels, samples, bits_per_sample)
    jxl.wrap_jxl_container(codestream)
    ```
  - **CLI** (`TAB_CODE.cli`):
    ```
    blood build blxl.main -o ./blxl
    blood build djxl.main -o ./djxl
    blood build cjxl.main -o ./cjxl
    ./blxl info image.jxl
    ./blxl decode image.jxl out.png
    ./djxl image.jxl out.ppm
    ./cjxl photo.png photo.jxl -d 0
    ```
  - **WASM** (`TAB_CODE.wasm` + ABI header panel):
    ```
    blood build jxl_wasm.root --target wasm32-unknown-unknown --emit cdylib -o ./bin/codec.wasm
    // exports: blxl_decode, blxl_encode (see jxl_wasm/main.blood)
    ```
- **Surface cards:**
  - `jxl library` — `namespace jxl`
  - `blxl CLI` — `info, decode, debug, djxl, cjxl, version, help`
  - `djxl drop-in` — `PNG/PPM/PGM/PAM/PFM/npy output, --metadata_out, --icc_out`
  - `cjxl drop-in` — `lossless modular, --container=0/1`
  - `jxl_wasm` — `wasm32 cdylib exports blxl_decode, blxl_encode`
  - `site` — `HTML + VanJS 1.5.2 + codec wasm worker`
- **Source line:** `source: README.md (Usage, Showcase site), blxl/main.blood, jxl_wasm/main.blood, docs/DEPLOY.md`
- **Acceptance:** all three tabs render and switch with keyboard (Enter/Space) and pointer;
  codec exports exist only in `codec.wasm`, never in the page script.

### 4.8 Cleanroom / provenance

- **Label:** `CLEANROOM`
- **Rail copy (exact):** `an independent Blood implementation of JPEG XL. it follows ISO/IEC 18181 and the Rust decoder jxl-rs (BSD-3-Clause). source viewing is allowed; libjxl v0.13.0 is the black-box output oracle.`
- **Facts (exact):**
  - `ISO/IEC 18181-1:2024 — core coding system`
  - `ISO/IEC 18181-2:2026 — file format`
  - `ISO/IEC 18181-3:2025 — conformance testing`
  - `ISO/IEC 18181-4:2022 — reference software`
  - `the 2019 committee draft on arXiv (1908.03565) predates the final bitstream; the implementation follows the final standard.`
  - `Blood 0.0.22, pinned by workspace.blood (toolchain: "0.0.22")`
  - `jxl-rs is BSD-3-Clause, copyright the JPEG XL Project Authors; license and patent files are in licenses/ and NOTICE.md`
  - `the codec is pure Blood: no unsafe code, no FFI. the showcase UI is plain HTML/CSS/JS with the vendored VanJS 1.5.2 library (MIT) and a codec wasm worker.`
  - `every ported Blood file names its source file and the BSD-3-Clause license of the JPEG XL Project.`
- **Links (all five, open in a new tab):** `github.com/Kyza/blxl` →
  <https://github.com/Kyza/blxl>, `github.com/libjxl/libjxl` →
  <https://github.com/libjxl/libjxl>, `github.com/libjxl/jxl-rs` →
  <https://github.com/libjxl/jxl-rs>, `github.com/anomalyco/blood` →
  <https://github.com/anomalyco/blood>, `ISO/IEC 18181-1:2024` →
  <https://www.iso.org/standard/85066.html>.
- **Source line:** `source: README.md (Specification, License and provenance), NOTICE.md, licenses/*, AGENTS.md, docs/PORT_MAP.md`
- **Acceptance:** all five links present and correct; the “source viewing is allowed” and
  “djxl oracle” statements are present.

### 4.9 Limitations and roadmap

- **Label:** `LIMITS`
- **Rail copy (exact):** `what blxl does not do yet, and what comes next.`
- **Limitation cards (exact text, with the card label shown separately):**
  - `encoder`: `VarDCT lossy encoding is not implemented; cjxl -d > 0 warns and writes lossless modular; cjxl option semantics (-e, --progressive_*, --resampling, --lossless_jpeg, --modular, --effort, …) are parsed and ignored; no palette/squeeze transforms, no ANS entropy, no container metadata boxes (ICC/Exif/XMP), no 16-bit PNG input.`
  - `decoder`: `7 of 120 corpus files differ from djxl by more than 6.1e-5 (max 0.00128); conformance images 34/38 within 6.1e-5; not yet: frame name/duration metadata, premultiplied alpha, general CMS/ICC transforms, JPEG reconstruction, output downsampling, incremental decoder API, official conformance suite.`
  - `cli`: `flags parsed but ignored: --preview_out, --orig_icc_out, --downsampling, --num_threads, --alpha_blend, --background, --output_extra_channels, --output_frames, --allow_partial_files, --print_read_bytes.`
  - `performance`: `scalar single-threaded decoder, no SIMD; benchmark numbers in this page are pre-optimization.`
  - `site`: `no size limits are imposed by the page: the converter accepts any image the browser can decode and the wasm memory can hold (this is a test — to see how far the codec can be pushed); preview size is bounded by browser memory; the site is rebuilt automatically by the .github/workflows/site.yml GitHub Action on every push to trunk (GitHub Pages deploy runs only once the repository is public).`
- **Roadmap (ordered list, exact items):**
  1. `optimize the decoder: parallelise independent groups/LF groups, SIMD hot loops, remove LoopTrap checks from hot loops (25 findings), cut allocation churn (169.4k heap allocs, 81.0k buffer copies per 1 MP decode); re-run ./bin/bench and record new numbers.`
  2. `VarDCT lossy encoder.`
  3. `encoder features: palette/squeeze, ANS entropy, metadata boxes, 16-bit PNG input.`
  4. `remaining decoder items: frame metadata, premultiplied alpha, CMS/ICC transforms, JPEG reconstruction, downsampling, incremental API, official conformance suite, 7 differing files.`
- **Source line:** `source: docs/CHECKLIST.md ([ ] items), docs/PORT_MAP.md (Known gaps), docs/DEPLOY.md`
- **Acceptance:** every limitation above appears; “VarDCT lossy encoder” never appears as
  done.

### 4.10 Footer

- **Copy (exact):** `blxl 0.1.0 · Blood 0.0.22 · BSD-3-Clause (JPEG XL Project Authors)`
- **Links:** `github.com/Kyza/blxl`, `libjxl`, `jxl-rs`, `Blood`, `ISO/IEC 18181-1:2024`
  (same five URLs as 4.8) and a `Back To Top` button that scrolls to the top (smooth unless
  `prefers-reduced-motion: reduce`).
- **Acceptance:** all links open their exact URLs; back-to-top returns to the hero.

---

## 5. Live converter interaction specification

This band is the centerpiece. It must behave identically for the hidden file picker,
drag-and-drop and bundled samples.

### 5.1 Accepted input

- **JPEG XL:** filename ends with `.jxl` (case-insensitive), or bytes start with the bare
  codestream signature `FF 0A`, or bytes start with the container signature
  `00 00 00 0C 4A 58 4C 20 0D 0A 87 0A`.
  - Output: decoded preview + `.png` download.
- **Browser images:** PNG, JPEG, WebP; `accept=".jxl,.png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"`.
  - Output: source preview + lossless `.jxl` download.
  - **No size limit:** the converter never rejects an image based on width, height or
    pixel count. Every image the browser can decode is handed to the encoder, and every
    decodable `.jxl` is handed to the decoder. The only bound is available browser/wasm
    memory.
- The hidden `<input id="file" type="file">` accepts a single file. Drop accepts the first
  dropped file. While a conversion is in flight, further input is ignored (`jobState.busy`).
- Channel selection for image encoding: if every alpha byte is 255, encode 3 channels RGB;
  otherwise encode 4 channels RGBA.

### 5.2 Worker boundary and timing (normative)

**The converter must not run on the UI thread.**

- There is no UI wasm. `codec.wasm` is the only wasm, built from `jxl_wasm` (exports
  `blxl_decode`, `blxl_encode`) and loaded **inside a Web Worker**
  (`site/codec-worker.js`).
- The main thread reads the file and transfers the raw file `ArrayBuffer` to the worker:
  ```js
  worker.postMessage({ id, fileName, bytes }, [bytes])
  ```
- The main thread immediately clears the previous preview/download, sets the VanJS status
  state to `converting…`, yields once (`setTimeout(0)`) so that state paints, and then
  posts the job. The DOM/UI remains responsive while the worker runs.
- The worker reports the conversion result (for decode, raw decoded samples; for encode,
  both RGBA preview pixels and the `.jxl` bytes) back to the main thread. The main thread
  builds the preview `<img>`/download blob, updates the VanJS stats and status state.
- **Timing is measured inside the worker around the codec call only:**
  - `const t0 = performance.now()` immediately before the wasm export call being reported
    (`ex.blxl_decode(...)` or `ex.blxl_encode(...)`),
  - `const t1 = performance.now()` immediately after that call returns,
  - `elapsedMs = t1 - t0`.
  - The reported call is the only call in the normal case. If the ABI's status 2 requires a
    size-probe call followed by a second call with a larger output buffer, the reported call
    is the final (successful) call: allocate the larger buffer first, then take `t0`
    immediately before that call and `t1` immediately after it. No allocation or copy is
    inside the interval.
  - The interval explicitly **excludes** file read (`file.arrayBuffer()`), `postMessage`,
    worker startup, `codec.wasm` fetch/instantiation, browser image decoding
    (`createImageBitmap` / `OffscreenCanvas` / `getImageData`), copying between JS and wasm
    linear memory, output copying, canvas drawing, PNG encoding (`canvas.toBlob`), Blob/
    object URL creation, download anchor updates, and UI updates.
  - The `Time` stat uses only `elapsedMs` formatted with `formatMs(Math.round(elapsedMs * 10))`
    (one decimal place, e.g. `12.3 ms`). Show the caption in 4.2 next to the stat.
- If the codec wasm or worker fails to load, report `the codec failed to load` without
  crashing the page.

### 5.3 Exact UI strings

All UI strings are lowercase prose (UI labels/buttons follow the Title Case / Pascal Case
rule). Keep these exact values:

| State | Status line | Other UI |
|---|---|---|
| idle | `waiting for a file` | preview placeholder `Image preview` / `choose a file to preview it here.`; stats `—`; no download link |
| working | `converting…` | busy guard active; download hidden until done |
| decoded | `decoded {width} × {height} ({channels} channels)` | preview shown; download label `Download {base}.png` |
| encoded | `encoded {width} × {height} lossless` | preview drawn from source image; download label `Download {base}.jxl` |
| decode failed | `the decoder could not read this jpeg xl file` | no download; `--accent-ink` error ink |
| image decode failed | `the browser could not decode this image` | no download |
| encode failed | `the encoder could not encode this image` | no download |
| codec load failed | `the codec failed to load` | no download |
| unknown failure | `conversion failed` | no download |

Stats rows (exact labels): `File`, `Input`, `Output`, `Time`. Values:
- `File`: basename of the input file (or sample name), `—` when no result.
- `Input`: byte count formatted as `B`, `KB` (1 decimal) or `MB` (2 decimals), `—` when no
  result. Formatting matches the old Blood model exactly:
  - `n < 1024`: `${n} B`
  - `n < 1048576`: `tenths = floor((n * 10 + 512) / 1024)`, `${floor(tenths/10)}.${tenths%10} KB`
  - otherwise: `hundredths = floor((n * 100 + 524288) / 1048576)`, `${floor(hundredths/100)}.${pad2(hundredths%100)} MB`
- `Output`: byte count of the produced file (PNG for decode, `.jxl` for encode), same
  format; `—` when no result.
- `Time`: `formatMs(round(elapsedMs * 10))` where `formatMs(tenths)` is
  `${floor(tenths/10)}.${tenths%10} ms`; `—` when no result.

Output filenames: strip the final extension from the input name and append `.png` (decode)
or `.jxl` (encode). For input with no dot, append the extension to the whole name (e.g.
`noext` → `noext.jxl`; `.jxl` → `.png`).

### 5.4 Preview and download rendering (HTML, no UI canvas)

- The preview is `<img id="preview" alt="Image preview">` inside `.preview-frame`.
- Decoded `.jxl` samples are converted on the main thread to RGBA `ImageData` and drawn to
  a temporary (not attached) `<canvas>` only to obtain a PNG blob via `canvas.toBlob(...,
  'image/png')`; the blob URL is used for both the preview `<img>` and the `.png` download.
- Encoded inputs: the worker returns RGBA preview pixels; the same temporary canvas makes a
  PNG preview blob. The download blob is the worker's `.jxl` bytes directly (`image/jxl`).
- Previous preview and download object URLs are revoked before new ones are created.
- There is no visible canvas and no canvas-based UI.

### 5.5 Bundled samples

The generator copies these files from `testdata/` into `site/dist/samples/`:

| Button | Source | Size | Result |
|---|---|---:|---|
| `gradient_lossless.jxl` | `testdata/gradient_lossless.jxl` | 159 B | modular lossless decode; `decoded 64 × 48 (3 channels)` |
| `gradient_lossy.jxl` | `testdata/gradient_lossy.jxl` | 458 B | VarDCT decode; `decoded 64 × 48 (3 channels)` |
| `orientation2_flip_horizontal.jxl` | `testdata/jxl-rs/orientation2_flip_horizontal.jxl` | 52 B | orientation decode; `decoded 100 × 256 (3 channels)` |
| `has_permutation.jxl` | `testdata/jxl-rs/has_permutation.jxl` | 2295 B | 2143 × 1050 decode; `decoded 2143 × 1050 (3 channels)` |

Clicking a sample fetches `samples/<name>` on the local origin and feeds the bytes through
the same pipeline as a picked/dropped file (`runSample(name)` / `handleFile(file)` share
`beginJob`, `runCodec` and `acceptReply`). No sample bytes are embedded in the JS.

### 5.6 Drag and drop

Listeners on `window`: `dragenter`/`dragover` → `preventDefault()`; `dragenter` increments
a depth counter and toggles the drop-zone `dragging` class; `dragleave` decrements; `drop` →
`preventDefault()`, resets the class and feeds `e.dataTransfer.files[0]` to `handleFile`.
Dropping anywhere on the page works.

### 5.7 Interaction rules

- Before calling the worker: clear/hide the previous preview and download, reset stats to
  `—`, set status `converting…`, set the busy guard, and yield to the event loop so the
  working state can paint.
- On worker result: ignore a stale `id`; clear busy; build the preview blob; revoke old
  URLs; show the preview `<img>`; create the download blob/URL; update the `File`, `Input`,
  `Output`, `Time` states, the status, and set `hasResult` so the download link renders.
- On error: clear preview/download/stats, set the status to the exact error string and the
  error style, and clear busy.
- Never block the main thread with codec work; there is no `blxl_decode`/`blxl_encode`
  call in `site/site.js`. The worker is created lazily on the first conversion and reused
  for the page lifetime.

### 5.8 Fault injection with crip

`site/site_crip_tests.blood` uses **crip v0.6.0** (`https://github.com/drj613/crip.git`,
tag `v0.6.0`) as a `test_deps` entry in `site/package.blood` (with `caps: [.Fs]` so its
rivals can call `std.sys.Fs`):

- `@derive(Copy, crip.FsRival, crip.StdioRival) priv struct Foe {}`.
- Each scene provides `std.sys.MemFs`, `std.sys.Env.Test` (pushing the generator args) and
  `std.sys.Stdio.Capture`, seeds the source/sample/codec files and a stale
  `site/dist/stale.txt`, then provides `Foe.Fs` or `Foe.Stdio`, calls `site.main()`,
  calls `crip.Plot.truce()` and checks the rules.
- Rules: no trap; a return of `0` means every expected output file exists with the exact
  bytes and the stale file is gone; a return of `1` is a clean error (and, when Stdio is
  not under attack, stderr must contain an error); any other return code fails.
- crip runs on the native engine only (default, not `--vm`/`--fuzz`). The generator's
  error reporting goes through `std.sys.Stdio.write_err_bytes_no_sigpipe` so `StdioRival`
  can attack it without changing the exit code.

---

## 6. Technical architecture

### 6.1 Components and files

| Path | Role |
|---|---|
| `site/package.blood` | Package `site`, entry `site.main`, `caps: [.Fs, .Env, .Stdio]`, `test_caps: [.Fs, .Env, .Stdio]`, batches `site` (`site/main.blood`) and `tests` (`site/site_tests.blood`, `site/site_crip_tests.blood`), `test_deps` crip v0.6.0. **No `ui` or `ui.web` dependency.** |
| `site/main.blood` | Native Blood site generator (`entry: "site.main"`): reads `site/index.html`, `site/style.css`, `site/site.js`, `site/codec-worker.js`, `site/vendor/van-1.5.2.js`, `site/vendor/LICENSE`; clears and recreates `--out DIR`; writes those files, `.nojekyll`, copies `testdata/` samples into `samples/`, copies `--codec FILE` to `codec.wasm`; returns 0 on success and 1 with an `error: ...` stderr line on any failure. Options: `--out DIR` (default `site/dist`), `--codec FILE` (default `bin/codec.wasm`). |
| `site/index.html` | Minimal HTML shell: metadata, stylesheet link, module script, `<div id="app">`, hidden file input. |
| `site/style.css` | All visual styling: Blood dark CSS variables, responsive layout, drop zone, tiles, chart, tables, code panels, callouts, footer. |
| `site/site.js` | VanJS app + main-thread glue: builds the whole DOM with `van.tags`, holds reactive state (`van.state`/`van.derive`), handles file input / drag-drop / samples / copy / tabs, posts bytes to the worker, turns returned samples/pixels into PNG preview/download blobs, formats and displays the stats. Contains no codec call. |
| `site/codec-worker.js` | Module Web Worker: lazily fetches/instantiates `codec.wasm`, runs `blxl_decode`/`blxl_encode`, measures codec time with `performance.now()`, browser-decodes PNG/JPEG/WebP input, transfers buffers back. |
| `site/vendor/van-1.5.2.js` | Vendored VanJS 1.5.2 (4,864 B, single ES module, default export `{ tags, hydrate, add, state, derive }`). |
| `site/vendor/LICENSE` | VanJS MIT license. |
| `site/site_tests.blood` | Blood tests for the static assets: HTML shell, palette, VanJS usage, worker-only codec calls, timing placement, no size-limit strings, vendored library, generator file contract. |
| `site/site_crip_tests.blood` | crip fault-injection tests for the generator over `std.sys.MemFs` with `Foe.Fs` and `Foe.Stdio`. |
| `.github/workflows/site.yml` | GitHub Action described in 6.9. |
| `jxl_wasm/main.blood` | Existing wasm ABI (`blxl_decode`, `blxl_encode`); do not change its ABI. |
| `testdata/` | Source of the bundled `.jxl` samples. |
| `bin/codec.wasm` | Built codec wasm (generated; not committed; currently 1,131,005 B). |
| `site/dist/` | Generated site (not committed). |

`site/dist` must contain exactly these runtime files:

```
index.html
style.css
site.js
codec-worker.js
vendor/van-1.5.2.js
vendor/LICENSE
codec.wasm
samples/gradient_lossless.jxl
samples/gradient_lossy.jxl
samples/orientation2_flip_horizontal.jxl
samples/has_permutation.jxl
.nojekyll
```

### 6.2 Page contract (`site/site.js` + VanJS)

- Imports the vendored library with `import van from './vendor/van-1.5.2.js'`; uses
  `van.tags`, `van.state` and `van.derive` (no npm, no bundler, no transpiler).
- Required DOM hooks:
  - `#app` (mount point, in `index.html`)
  - `#file` (hidden `<input type="file">`, in `index.html`)
  - `#dropzone` (dashed drop zone; `dragging` class while dragging)
  - `#preview` (`<img>`, `alt="Image preview"`, `has-image` class once a preview exists)
  - `#status` (`role="status" aria-live="polite"`; class `error` on error, `working` while
    converting)
  - `#converter-stats` (four `.stat` tiles: File, Input, Output, Time)
  - `#download` (rendered only when `hasResult` is true)
- Reactive state in `ui`: `status`, `statusError`, `file`, `input`, `output`, `time`,
  `hasResult`, `previewUrl`, `previewDims`, `downloadUrl`, `downloadName`, `tab`,
  `dragging`, `copied`. Derived states compute `statusClass`, `previewClass`, `dropClass`.
- Formatting lives in `site.js`: `formatBytes`, `formatMs`, `outputName`, `statusDecoded`,
  `statusEncoded` with the exact rules in 5.3.
- Worker protocol:
  ```js
  // request:   { id, fileName, bytes }
  // decode ok: { id, ok: true, kind: 1, width, height, channels, samples, elapsedMs }
  // encode ok: { id, ok: true, kind: 2, width, height, channels, pixels, output, elapsedMs }
  // error:    { id, ok: false, kind: 0, error }
  ```
- No `setInterval` and no `requestAnimationFrame` loop. The page only updates when VanJS
  state changes (idle DOM mutation count over 1 s = 0, verified).

### 6.3 Build and run commands (exact)

From the workspace root:

```sh
blood build jxl_wasm.root --target wasm32-unknown-unknown --emit cdylib -o ./bin/codec.wasm
blood run site.main -- --codec ./bin/codec.wasm --out site/dist
cd site/dist && python3 -m http.server 8765 --bind 127.0.0.1
# open http://127.0.0.1:8765
```

Defaults: `--codec bin/codec.wasm`, `--out site/dist`, so `blood run site.main` alone works
after `codec.wasm` is built. The generator fails with a clear stderr `error: ...` message
and exit code 1 if any input is missing or any write fails.

Existing native build/test commands remain:

```sh
blood check && blood test
blood build blxl.main -o ./blxl
blood build djxl.main -o ./djxl
blood build cjxl.main -o ./cjxl
blood build bench.main -o ./bin/bench
```

No `surface.wasm` is built or loaded.

### 6.4 HTML shell (`site/index.html`, exact)

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>blxl — JPEG XL in Blood</title>
<meta name="description" content="blxl: a JPEG XL (ISO/IEC 18181) decoder and encoder written in Blood.">
<link rel="icon" href="data:,">
<link rel="stylesheet" href="./style.css">
<script type="module" src="./site.js"></script>
</head>
<body>
<div id="app"></div>
<input id="file" type="file" hidden
  accept=".jxl,.png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp">
</body>
</html>
```

- `site.js` is a module script; it builds all visible content under `#app`.
- The hidden file input is the only static control; `DOM.setFileInputFiles` can set it.
- There are no canvas elements, no `#surface`/`#back`/`#labels`/`#access`, no `host.js`,
  no `surface.wasm` script.

### 6.5 Vendored VanJS

- Library: **VanJS 1.5.2** (`vanjs-core`), MIT license, single file `src/van.js`,
  4,864 bytes, zero dependencies.
- Source: `https://unpkg.com/vanjs-core@1.5.2/src/van.js`; license text in
  `site/vendor/LICENSE`.
- API used: default export `van`; `van.tags` (HTML tags and the SVG namespace proxy),
  `van.state`, `van.derive`; reactive children are functions/states.
- The generator copies both vendor files into `site/dist/vendor/`. No network request to a
  CDN is made; no npm install or build step exists.

### 6.6 Generator responsibilities (`site/main.blood`)

1. Parse `--out DIR` (default `site/dist`) and `--codec FILE` (default `bin/codec.wasm`).
2. Read every input asset from `site/`; on read failure print `error: cannot read ...` and
   return 1.
3. If the output directory exists, `std.sys.Fs.remove_tree(out_dir)` it, then
   `make_dir_all(out_dir)` and `make_dir_all(out_dir/vendor)`; on failure print an error
   including `std.sys.IoKind.message(kind)` and return 1.
4. Write `index.html`, `style.css`, `site.js`, `codec-worker.js`,
   `vendor/van-1.5.2.js`, `vendor/LICENSE` and `.nojekyll`.
5. Create `samples/`, copy the four `testdata/` samples to their exact names.
6. Read `--codec FILE`, write it to `out_dir/codec.wasm`.
7. Print `wrote site to <out> (codec <out>/codec.wasm)` to stderr and return 0.

Error messages use `eprint_line`, which calls
`std.sys.Stdio.write_err_bytes_no_sigpipe(...) ?? ()`; a failed error message never changes
the exit code. All catches name `std.sys.IoKind.message(kind)` (or `std.Malformed`) so
`blood lint`'s `silent_catch` rule stays clean.

### 6.7 Web Worker responsibilities (`site/codec-worker.js`)

```js
// Worker protocol (plain object messages)
// request:   { id: u32, fileName: str, bytes: ArrayBuffer }   // bytes transferred
// decode ok: { id, ok: true, kind: 1, width, height, channels, samples: ArrayBuffer, elapsedMs }
// encode ok: { id, ok: true, kind: 2, width, height, channels, pixels: ArrayBuffer, output: ArrayBuffer, elapsedMs }
// error:    { id, ok: false, kind: 0, error: str }
```

- Lazily fetches `codec.wasm` relative to the worker (`new URL('./codec.wasm',
  self.location.href)`), `WebAssembly.instantiate(bytes, {})`, calls `__wasm_call_ctors()`
  if exported.
- ABI helpers: `blood_alloc(n, 16) >>> 0`, `blood_free(p, n)`, `memory.buffer` views,
  16-byte little-endian header:
  - offset 0: `u32 status` (0 ok, 1 decode/encode error, 2 output buffer too small)
  - offset 4: `u32 width` (decode) or `u32 codestream length` (encode)
  - offset 8: `u32 height` (decode) or 0 (encode)
  - offset 12: `u32 channels` (decode) or 0 (encode)
  - offset 16..: decode interleaved u8 samples; encode JPEG XL codestream
- Decode path: copy input bytes into wasm; allocate 16-byte output; call `blxl_decode`;
  if `rc == 0 && status == 2`, read `w,h,c` from the header, reallocate `16 + w*h*c`, call
  `blxl_decode` again. There is no size limit and no “too large” rejection. `rc == 0` →
  `the decoder could not read this jpeg xl file`; a failed larger allocation → `conversion
  failed`. Copy payload to a standalone `Uint8Array`, free buffers, return
  `{ width, height, channels, samples, elapsedMs }`.
- Encode path: `createImageBitmap(new Blob([bytes]))` → if it fails, `the browser could not
  decode this image`; draw to `OffscreenCanvas(w, h)`, `getImageData`; no size check (no
  1024 × 1024 cap); `channels = 4` if any alpha != 255 else 3; build `u32 width, u32
  height, u32 channels` + interleaved samples; allocate 4096-byte output; call `blxl_encode`;
  if `rc == 0 && status == 2`, read `len = header[4]`, reallocate `16 + len`, call again;
  on `rc == 0` → `the encoder could not encode this image`; return RGBA preview pixels and
  `.jxl` payload.
- Timing: see 5.2 (`t0` immediately before each final `blxl_decode`/`blxl_encode`, `t1`
  immediately after it; `elapsedMs = t1 - t0`).
- Verify before shipping that `codec.wasm` exports `memory`, `__wasm_call_ctors` (optional),
  `blood_alloc`, `blood_free`, `blxl_decode`, `blxl_encode` and has zero imports.

### 6.8 Data flow and boundaries

```
visitor file / bundled sample
        │  File input / drop / fetch('./samples/<name>')
        ▼
site/site.js  (main thread, VanJS DOM + state)
        │  1. busy guard; clear preview/download; set status "converting…" (VanJS state)
        │  2. bytes = await file.arrayBuffer()
        │  3. worker.postMessage({ id, fileName, bytes }, [bytes])   ← transferable ArrayBuffer
        ▼
site/codec-worker.js  (Web Worker)
        │  lazily fetch/instantiate codec.wasm (jxl_wasm)
        │  decode: t0=performance.now(); blxl_decode(...); t1=performance.now()
        │  encode: createImageBitmap + OffscreenCanvas → RGBA; no size check;
        │          t0=performance.now(); blxl_encode(...); t1=performance.now()
        │  postMessage(result, [samples|pixels, output])
        ▼
site/site.js  (main thread)
        │  temporary canvas → PNG blob for preview <img> (and PNG download for decode)
        │  Blob for .jxl download (encode) → object URL
        │  update VanJS state: status, File/Input/Output/Time, hasResult, download link
        ▼
visible DOM (<img id="preview">, #status, #converter-stats, #download)
```

Boundaries (must not be crossed):

- **UI (`site/site.js` + VanJS)** owns visible text, layout, status formatting, stats
  formatting, tabs and browser APIs (File, DragEvent, Blob, URL, clipboard, Worker). It
  never loads or calls the codec.
- **Worker (`codec-worker.js`)** owns `codec.wasm` and codec calls only; it has no UI state
  and no DOM (OffscreenCanvas/createImageBitmap are its only browser APIs). It measures
  codec time.
- **Codec wasm (`codec.wasm`)** is the existing `jxl_wasm` ABI, untouched. It has no
  imports and exports `blxl_decode`/`blxl_encode`.

### 6.9 GitHub Actions automatic site rebuild (`.github/workflows/site.yml`)

The site is rebuilt automatically on every push to `trunk` and on `workflow_dispatch`. The
workflow file (exact):

```yaml
name: site

on:
  push:
    branches: [trunk]
    paths:
      - "site/**"
      - "jxl/**"
      - "jxl_wasm/**"
      - "testdata/**"
      - "workspace.blood"
      - "package.lock"
      - ".github/workflows/site.yml"
  workflow_dispatch:

permissions:
  contents: read

concurrency:
  group: site-${{ github.ref }}
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      pages: write
      id-token: write
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Install Blood 0.0.22
        run: |
          curl -fsSLO https://github.com/anomalyco/blood/raw/HEAD/tools/install/install.sh
          sh install.sh --version 0.0.22
          echo "$HOME/.blood/bin" >> "$GITHUB_PATH"

      - name: Install clang and wasm-ld
        run: |
          sudo apt-get update
          sudo apt-get install -y clang lld

      - name: Build codec wasm
        env:
          BLOOD_WASM_LD: /usr/bin/wasm-ld
        run: blood build jxl_wasm.root --target wasm32-unknown-unknown --emit cdylib -o ./bin/codec.wasm

      - name: Generate site
        run: blood run site.main -- --codec ./bin/codec.wasm --out site/dist

      - name: Upload site artifact
        uses: actions/upload-artifact@v4
        with:
          name: site-dist
          path: site/dist

      - name: Upload Pages artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: site/dist

  deploy:
    needs: build
    if: github.event_name == 'push' && github.ref == 'refs/heads/trunk' && github.event.repository.private == false
    runs-on: ubuntu-latest
    permissions:
      pages: write
      id-token: write
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - name: Configure Pages
        uses: actions/configure-pages@v5

      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v4
```

- The `build` job always produces the `site-dist` artifact (the rebuilt `site/dist`). The
  `deploy` job is skipped while the repository is private
  (`github.event.repository.private == false`): `Kyza/blxl` is intentionally private and
  there is no deploy until it becomes public. Once public, `deploy` publishes `site/dist` to
  GitHub Pages on every `trunk` push. Pages must be enabled with Source = GitHub Actions in
  the repository settings; `GITHUB_TOKEN` cannot enable Pages itself, so the workflow does
  not try to.
- `BLOOD_WASM_LD: /usr/bin/wasm-ld` is the `wasm-ld` from Ubuntu's `lld` package.

---

## 7. Voice and copy guidelines

- Write in short, declarative sentences. Lowercase prose and labels; keep proper names,
  code, paths, and acronyms as-is (`JPEG XL`, `ISO/IEC 18181`, `Blood 0.0.22`,
  `libjxl v0.13.0`, `djxl`, `cjxl`, `jxl_cli`, `VanJS 1.5.2`).
- No exclamation marks, no emoji, no marketing adjectives (`blazing`, `lightning-fast`,
  `revolutionary`, `seamless`, `powerful`, `ultimate`).
- Prefer short labels and one-line explanations over paragraphs. Show numbers as tiles or
  bars and keep the exact evidence (commands, paths, source lines).
- State every claim with its evidence: a number, an exact command, or a source path.
- Pair every positive claim with its limit in the same band (7 differing files, lossless
  modular only, pre-optimization benchmarks, no size limits but memory-bounded).
- Error and status messages are plain, specific, lowercase sentences (Section 5.3).
- Buttons use Pascal Case with spaces (`Choose File`, `Copy Commands`, `Back To Top`); labels
  use Title Case; sample buttons keep exact filenames.

Examples:

| Do not write | Write |
|---|---|
| “Blazing-fast JPEG XL in your browser!” | `a JPEG XL codec written in Blood.` / `decode and encode JPEG XL locally in your browser. the codec runs in WebAssembly on your machine; nothing is uploaded.` |
| “Full encoder support” | `encoder: lossless modular only` + `cjxl -d > 0 currently warns and writes a lossless modular codestream.` |
| “Pixel-perfect decoder” | `120 / 120 decode` · `113 / 120 within 6.1e-5` · 7 exceptions listed |
| “Fast wasm processing” | `runs in a web worker; the page stays responsive.` |
| “Click here to upload your image” | `choose a file, drop one anywhere, or try a sample.` |

---

## 8. Accessibility, responsiveness and performance budgets

### Accessibility

- **Keyboard:** every interactive control is a native HTML button/link/input. Tab order
  follows visual order; Enter/Space activates `Choose File`, sample buttons, `Download`,
  tabs, `Copy Commands`, external links and `Back To Top`.
- **Focus ring:** `:focus-visible { outline: 2px solid var(--text); outline-offset: 2px; }`
  — not suppressed.
- **Accessible names:** every button has its visible text; the preview image has
  `alt="Image preview"`; the status is `role="status" aria-live="polite"`.
- **Contrast:** theme pairs in 3.1; error ink `#fb9890`; primary white on accent.
- **Reduced motion:** `html { scroll-behavior: auto; }` and transitions off under
  `@media (prefers-reduced-motion: reduce)`; the smooth scroll for `Back To Top` checks the
  same media query.
- **No colour-only information:** status text includes words (`decoded`, `encoded`,
  `converting…`, exact error text).
- **Metadata:** `<html lang="en">`, title `blxl — JPEG XL in Blood`, description as in 6.4.

### Responsiveness

Verified at 1280×900, 900×1200 and 420×900 (and below 1000 px the rail stacks above the
body):

- no horizontal scrollbar / no clipped text or buttons;
- the converter drop zone and preview stack below 760 px;
- code lines wrap without page overflow;
- benchmark rows and corpus tables stay readable at 420 px;
- tabs and sample buttons remain usable at 420 px;
- page scrolls normally with wheel, touch/trackpad, PageUp/PageDown and Tab.

### Performance budgets

- **Initial load:** `index.html` + `style.css` + `site.js` + `vendor/van-1.5.2.js` only.
  Measured: `index.html` 561 B, `style.css` 17,886 B, `site.js` 38,674 B, `van-1.5.2.js`
  4,864 B → total 61,985 B (60.5 KiB), well under the 150 KiB budget. `codec.wasm` is
  **not** requested until the first conversion (the worker is created lazily).
- **Codec wasm:** 1,131,005 B (~1.08 MiB), built from `jxl_wasm`, loaded only inside the
  worker. (The earlier 604,079 B / 800 KiB budget is superseded by the current codec build;
  the file is lazy-loaded and not part of the initial page.) `docs/DEPLOY.md` records the
  measured sizes.
- **Main thread during conversion:** no codec work and no >50 ms long task attributable to
  conversion; `converting…` is set before the worker starts; scrolling/focus/hover continue
  while the worker runs.
- **Worker reuse:** one worker and one `codec.wasm` instance for the page lifetime;
  repeated conversions do not refetch/reinstantiate.
- **Timing accuracy:** reported `Time` is strictly the worker's codec-call interval (5.2);
  never wall-clock time.
- **Memory:** revoke previous object URLs; drop buffers after use; one conversion in flight
  at a time.
- **Network:** zero requests for user file data; only static local assets (`codec.wasm`
  from the worker, JS, CSS, `samples/*` on demand).

---

## 9. Non-goals

- No file upload, backend, server-side conversion, cookies, analytics, or telemetry. The
  file never leaves the browser.
- No Blood native UI wasm, no `surface.wasm`, no `ui.web` host JS, no canvas UI, no
  `pkg/ui` dependency in the site.
- No npm dependency, bundler or transpiler; VanJS is the only vendored JS library (one ES
  module file + its MIT license).
- No fake or extrapolated benchmarks; no speed claims beyond the measured rows; no “faster
  than libjxl” claim.
- No VarDCT lossy encoder claims, no quality slider, no “lossy encode” label. The converter
  always says `lossless` for encoded output.
- No copying of Blood's official site text, code, CSS, fonts, assets, or exact layout; no
  custom webfont downloads; no Catppuccin palette.
- No light theme, theming switcher, login, comments, or account features.
- No main-thread codec execution, not even as a fallback (the worker is required).
- No changes to `jxl_wasm`'s ABI or to the codec packages.
- No saving of sample files as huge blobs in JS; samples are fetched from `samples/`.
- The GitHub Action rebuilds the site on every push to `trunk`; the Pages deploy job runs
  only once the repository is public and Pages is enabled with Source = GitHub Actions.

---

## 10. Acceptance criteria (definition of done)

Run from `/home/kyza/Projects/blxl` (or the implementation worktree). All items must be
verified in a real browser, not only by a DOM mock.

### A. Build and artifacts

- [ ] A1. `blood check` → `ok: check`.
- [ ] A2. `BLOOD_NO_VERDICT_CACHE=1 blood test` →
      `ok listed=0 picked=346 executed=346 passed=346 failed=0 skipped=0 refused=0`
      (including the 6 site asset tests and the 2 crip generator tests).
- [ ] A3. `bandage` → `no findings in 102 files` (`1.8% duplicated, 24 suppressed`) and
      `blood lint jxl blxl djxl cjxl tools jxl_wasm site bench` → `ok: 0 lint findings`.
- [ ] A4. The exact commands in 6.3 succeed and create `bin/codec.wasm` and `site/dist/`
      with every file listed in 6.1 (no `surface.wasm`, no `host.js`, etc.).
- [ ] A5. `codec.wasm` has zero imports and exports `memory`, `__wasm_call_ctors`
      (optional), `blood_alloc`, `blood_free`, `blxl_decode`, `blxl_encode`:
      ```sh
      cd site/dist
      node -e 'const fs=require("fs"); WebAssembly.compile(fs.readFileSync("codec.wasm")).then(m=>{ console.log(WebAssembly.Module.imports(m)); console.log(WebAssembly.Module.exports(m).map(e=>e.name)) })'
      # expect imports []; exports include blxl_decode, blxl_encode, memory, blood_alloc, blood_free
      ```
      `surface.wasm` does not exist.
- [ ] A6. `site/dist/samples/` contains the four sample files with sizes `159`, `458`,
      `52`, `2295` bytes respectively.
- [ ] A7. `.github/workflows/site.yml` exists and matches 6.9: triggers on push to `trunk`
      and `workflow_dispatch`; installs Blood 0.0.22; installs `clang` and `lld`; builds
      `bin/codec.wasm` with `BLOOD_WASM_LD: /usr/bin/wasm-ld`; runs
      `blood run site.main -- --codec ./bin/codec.wasm --out site/dist`; uploads the
      `site-dist` artifact and the Pages artifact; the `deploy` job
      (`github.event.repository.private == false`) calls `actions/configure-pages@v5` and
      `actions/deploy-pages@v4`. The YAML parses. `docs/DEPLOY.md` documents the workflow
      and how to enable Pages.

### B. Serve and visual system

- [ ] B1. Serve `site/dist` with `cd site/dist && python3 -m http.server 8765 --bind 127.0.0.1`
      (or any local port) and open it in a real browser. No console errors or warnings on
      load.
- [ ] B2. Page background `#111113`; surfaces `#18181b`; borders `#27272a`; text
      `#f4f4f5`; accent `#dc2626` only for primary/active emphasis. No Catppuccin colours,
      gradients, glows, emoji or downloaded webfonts. Network shows only local origin
      requests (`index.html`, `style.css`, `site.js`, `vendor/van-1.5.2.js` initially; no
      `codec.wasm` before the first conversion).
- [ ] B3. Sections appear in this order: hero, converter, results, benchmarks, decoder,
      encoder, interfaces, cleanroom, limits, footer.
- [ ] B4. At 1280×900, 900×1200 and 420×900: no horizontal overflow, no clipped/overlapping
      text; rails stack above bodies below 1000 px; all buttons and links are reachable.
- [ ] B5. Keyboard-only navigation reaches every control with a visible focus ring; the
      `Library`/`CLI`/`WASM` tabs switch with Enter/Space; all footer/cleanroom links open
      their exact URLs.

### C. Converter behaviour (main thread UI + worker codec)

- [ ] C1. Initial status is exactly `waiting for a file`; preview placeholder says
      `Image preview` and `choose a file to preview it here.`; stats are `—`; no download link.
- [ ] C2. `Choose File` opens the system file picker. Choosing a `.jxl` file and dropping a
      `.jxl` file on the page both work.
- [ ] C3. Clicking `gradient_lossless.jxl` results in status `decoded 64 × 48 (3 channels)`,
      a visible preview image, `File` = `gradient_lossless.jxl`, `Input` = `159 B`, `Output`
      = the PNG byte count, `Time` = `<n>.<d> ms`, and a download link labelled
      `Download gradient_lossless.png`. The downloaded PNG opens and shows the image.
- [ ] C4. Clicking `gradient_lossy.jxl` results in status `decoded 64 × 48 (3 channels)` and a
      visible preview (VarDCT path).
- [ ] C5. Clicking `orientation2_flip_horizontal.jxl` results in status
      `decoded 100 × 256 (3 channels)` and a visible, correctly oriented preview.
- [ ] C6. Encoding a PNG/JPEG/WebP (`convert -size 64x48 gradient:black-white /tmp/blxl-sample.png`)
      → status `encoded 64 × 48 lossless`; download label `Download blxl-sample.jxl`.
      Feeding the downloaded `.jxl` back decodes with the same dimensions and image.
- [ ] C7. **No size limit:** encoding 1025 × 10 or larger succeeds with no rejection, and
      decoding a `.jxl` larger than 1024 × 1024 succeeds with no “too large” error.
- [ ] C8. Dropping a non-image/non-JXL file (e.g. `testdata/gradient.ppm`) produces an exact
      error from 5.3 (e.g. `the browser could not decode this image`), no download, and the
      next valid file still works.
- [ ] C9. **Worker isolation:** `codec.wasm` is fetched by the worker, not the main
      document (the initial page makes no `codec.wasm` request). `site/site.js` contains no
      `blxl_decode`/`blxl_encode` identifier; `site/codec-worker.js` contains both calls.
      There is no `surface.wasm` and no `window.__bloodHost`. The page's own resource entries
      include only local static assets.
- [ ] C10. **Responsiveness:** choosing `testdata/jxl-rs/has_permutation.jxl` (2143 × 1050)
      or a large image changes the status to `converting…` immediately and the page remains
      scrollable/interactive before the result appears. No main-thread codec call or long task
      appears.
- [ ] C11. **Timing boundary:** in `site/codec-worker.js`, `t0 = performance.now()` is
      immediately before the reported `blxl_decode`/`blxl_encode` call and `t1 =
      performance.now()` immediately after it; `elapsedMs = t1 - t0`. Displayed `Time` equals
      `formatMs(round(elapsedMs * 10))` and is not wall-clock time from file selection.
- [ ] C12. While a conversion is running, choosing another file/sample is ignored (no
      overlapping jobs, no stale result overwriting a newer one).
- [ ] C13. Every status state has a text message (not colour alone) and the status is in an
      `aria-live="polite"` region.
- [ ] C14. No user file bytes are sent over the network: only static site assets are
      requested.
- [ ] C15. The crip fault-injection tests (`site/site_crip_tests.blood`) pass on the native
      engine, attacking the generator's `std.sys.Fs` and `std.sys.Stdio` calls over
      `std.sys.MemFs`/`std.sys.Stdio.Capture` with no traps.

### D. Standards, copy and evidence

- [ ] D1. Every number on the page matches this spec and its named source; the corpus table
      includes all 7 differing files with exact values; benchmarks include all 4 rows,
      exact values and the pre-optimization caveat.
- [ ] D2. VarDCT lossy encoding is explicitly marked not implemented; no copy claims it
      works; the encoder band says `lossless modular only`.
- [ ] D3. Cleanroom band states ISO/IEC 18181, Blood 0.0.22, jxl-rs BSD-3-Clause, source
      viewing is allowed, libjxl v0.13.0 as output oracle, and links to the five URLs in
      4.8/4.10.
- [ ] D4. No text, code, CSS, font or asset is copied from `https://blood-lang.org`; the
      UI is HTML + CSS + VanJS 1.5.2, using only the palette in 3.1 and local vendored JS.

### E. Reviewer quick pass

1. `blood run site.main -- --codec ./bin/codec.wasm --out site/dist`, then
   `cd site/dist && python3 -m http.server 8765 --bind 127.0.0.1`, open
   `http://127.0.0.1:8765`.
2. Set viewport 1280 × 900, 900 × 1200 and 420 × 900: confirm B2/B3/B4.
3. Click each of the four samples: confirm statuses, previews, stats, download labels and
   C9.
4. `convert -size 64x48 gradient:black-white /tmp/blxl-sample.png`, choose it: confirm C6;
   download `.jxl` and feed it back.
5. Choose a larger image (e.g. 1025 × 10) and `testdata/jxl-rs/has_permutation.jxl`:
   confirm C7/C10.
6. Press Tab through the page: confirm B5; switch the three interface tabs; open footer
   links.
7. Verify A1–A7 and C15 from the command line.

---

## Open questions for kyza

Decisions (resolved by the parent, 2026-12-24):

1. No size limits in the website converter: both the encoder and the decoder accept any
   image size the browser can decode / the wasm memory can hold. The 1024 × 1024 encode
   limit and the “too large” decode path are removed.
2. Include `testdata/jxl-rs/has_permutation.jxl` (2143 × 1050, 2295 B) as a fourth bundled
   sample button.
3. The hero build block shows the full exact build + serve command sequence (all lines), not
   just `blood run site.main`.
4. The repository is intentionally private (`Kyza/blxl`); there is no deploy until it
   becomes public. The workflow's `deploy` job is skipped while the repository is private and
   deploys to GitHub Pages on `trunk` pushes once the repository is public and Pages is
   enabled with Source = GitHub Actions.
5. The showcase UI is plain HTML/CSS/JS with the vendored single-file VanJS 1.5.2 library
   (MIT, no transpiler); the obsolete Blood-native canvas UI (`site/ui`, `site.ui`,
   `surface.wasm`, `ui.web`, `ui.wgsl`, host JS patches) is removed.
6. Source viewing is allowed, so the “cleanroom” wording now says the project is an
   independent Blood implementation that follows ISO/IEC 18181 and jxl-rs, with libjxl
   v0.13.0 `djxl` as the black-box output oracle.
7. Tests that use Blood services use crip v0.6.0 fault injection (`site/site_crip_tests.blood`)
   in addition to the static asset tests.
