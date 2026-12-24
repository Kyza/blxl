# blxl showcase site specification

Status: implementation spec for the Blood-native showcase site in `/home/kyza/Projects/blxl`.
Target: Blood 0.0.22, `pkg/ui` + `ui.web.Surface`, `wasm32-unknown-unknown`.
This document is the source of truth for `site/`, `site/dist`, and the browser glue.

## 0. Sources and cleanroom declaration

Read for this spec:

- `README.md`, `AGENTS.md`, `docs/CHECKLIST.md`, `docs/PORT_MAP.md`, `docs/DEPLOY.md`
- `site/main.blood` and `site/package.blood` (the superseded HTML-string generator)
- `jxl_wasm/main.blood` (the wasm ABI)
- `bench/main.blood`, `tools/main.blood`, `blxl/main.blood`, `jxl/api/decoder.blood`,
  `jxl/encode/modular.blood` (exact command, ABI and API names)
- Blood 0.0.22 sources under `~/Projects/blood/`: `pkg/ui/README.md`,
  `pkg/ui/web/README.md`, `pkg/ui/web/surface.blood`, `pkg/ui/web/js/*`,
  `pkg/ui/tokens/spec.blood`, `pkg/ui/tokens/theme.blood`, `pkg/ui/kit/*`,
  `docs/guide/ui.md`, `docs/guide/ffi.md`, `tools/ui-preview/*`

External reference studied for principles only: <https://blood-lang.org> (read 2026-12-24).

**Cleanroom rule for this spec.** Nothing is copied from Blood's official site: no text, no
code, no CSS, no fonts, no images, no assets and no exact layout. The Blood site is used only to
extract general design principles (Section 2). The blxl site uses Blood's own native UI
components and tokens, with original blxl copy grounded in this repository's documented results.
Every number below is either taken from the repository docs/commands named next to it, or marked
`to be measured`.

---

## 1. Purpose, audience and product positioning

### Purpose

Explain and demonstrate **blxl**, a cleanroom Blood implementation of JPEG XL
(ISO/IEC 18181), by letting a visitor decode and encode a real file in the browser with the
actual Blood codec. The site is a working proof, not a marketing page.

### Audience

- Developers who know JPEG XL or Blood and want to see whether the claims are real.
- Evaluators checking cleanroom provenance, standards compliance and current limitations.
- Anyone who has a `.jxl` or an ordinary image and wants to try the codec without installing
  anything or uploading a file.

### Positioning

- **Product:** `blxl` — a JPEG XL codec written in Blood: core library `jxl`, combined CLI
  `blxl`, drop-in `djxl`/`cjxl`, WebAssembly converter `jxl_wasm`, and this showcase site.
- **Promise:** bring your own file; decode `.jxl` to a PNG preview and download, or encode
  PNG/JPEG/WebP as a lossless `.jxl`; everything runs locally in WebAssembly; nothing is
  uploaded.
- **Status:** pre-alpha. The decoder covers the feature set tracked in `docs/CHECKLIST.md`;
  the encoder is lossless modular only (no VarDCT lossy encoder yet); performance is
  unoptimized scalar single-threaded; 113/120 corpus files match `djxl` within `6.1e-5` and
  7 differ numerically (Section 4.3).
- **Tone:** terse, factual, lowercase prose; every claim is paired with a number, source path
  or exact command; limitations appear next to the claim, not buried.

---

## 2. Design principles distilled from Blood's official site

These are general principles, stated in our own words. They are not copied content.

| Principle | What it means | How it applies to blxl |
|---|---|---|
| The product is the proof | Show a claim by running code, not by describing it. | The converter is the first substantive band and runs the real `jxl_wasm` exports in a worker. Sample files make it work without a file on disk. |
| Claim + evidence + artifact | Every claim has a measured number and the exact snippet/command that produced it. | Results, benchmarks and gates use exact numbers from `docs/CHECKLIST.md`/`README.md`, with the command and source file listed. Unmeasured values say `to be measured`. |
| One accent, used semantically | Dark neutral ground, one accent colour for the primary path and active state, never decoration. | `ui.Theme.dark()` accent `#dc2626` marks the primary action, active tab and the download action. Everything else is text/muted/subtle/border. |
| Type hierarchy over type quantity | Uppercase tracked labels, lowercase prose, monospace for system text/code/stats. | Section labels are uppercase mono 11.5 pt; prose is system-ui; code, stats, filenames and commands are mono. No custom webfonts. |
| Repeated section rhythm | One consistent band template: label, 1–2 sentence explanation, optional imperative instruction, demo/evidence, code/command. | Every band after the hero uses the same `rail(label + explanation + instruction) + body(demo + evidence)` shape (two columns at ≥1000 px, stacked at 780 px and below). |
| Terse voice, honest caveats | Short sentences, lowercase, no exclamation marks, no hype. State what is not done. | Copy rules in Section 7; limitations appear in the hero, encoder band and dedicated limits band. |
| Small, instant, self-contained demos | A demo should be immediately interactive and explain itself in one line. | Converter accepts drop, picker and bundled samples; the only imperative is "choose a file, drop one anywhere on this page, or try a bundled sample." |
| Exact commands and copyable setup | Give the command that reproduces the result. | Hero build/run block has a copy button; benchmark and test blocks show the exact commands. |
| Restraint in chrome | No decorative gradients, glows, emoji or stock imagery. | Flat surfaces, hairlines, one accent; the only imagery is the decoded preview. |

---

## 3. Visual system

### 3.1 Theme: Blood-style, not Catppuccin

The old `site/main.blood` used a Catppuccin Mocha palette (`#1e1e2e`, `#181825`,
`#f38ba8`, etc.). That palette is **removed**. The site uses Blood's native dark theme
directly:

```blood
let t = ui.Theme.dark()
```

`ui.Theme.dark()` (defined in `pkg/ui/view.blood`) provides exactly:

| Token | Value | Use on the site |
|---|---|---|
| `bg` | `#111113` | Page ground; also the HTML `<body>` background |
| `surface` | `#18181b` | Cards, code panels, converter drop zone, tab rail, stat panel |
| `border` | `#27272a` | 1 pt card/code borders, tab rail, stat rows |
| `text` | `#f4f4f5` | Headings, primary prose, stat values |
| `muted` | `#a1a1aa` | Secondary prose, explanations, inactive tabs |
| `subtle` | `#71717a` | Section labels, metadata, captions, code comments |
| `accent` | `#dc2626` | Primary button fill, active tab underline/indicator, section index marker, focus/active emphasis |

Rules:

- Read colours from `ui.Theme.dark()` (or pass `.Dark` to `ui.kit.*`). Do not introduce a
  second palette, gradients, glow shadows or purple/teal Catppuccin colours.
- `ui.kit.*` components take `ui.tokens.Theme` (`.Dark`), not `ui.Theme`; pass `.Dark` to
  every kit call so the kit uses `ui.Theme.dark()` internally (`kit_theme`).
- Derive hover/pressed states with `ui.Color.over_srgb(base, text, alpha)` or the kit's own
  state helpers; do not hard-code new hex colours.
- Measured contrast against `#111113`: `text` `#f4f4f5` = 17.16:1; `muted` `#a1a1aa` = 7.36:1;
  `subtle` `#71717a` = 3.90:1; `accent` `#dc2626` = 3.91:1; white `#ffffff` on `accent` =
  4.83:1; kit `FeedbackTone.Danger` `#fb9890` = 8.98:1.
  - Body copy uses `text` or `muted` (AA pass).
  - `subtle` is for uppercase labels, captions and non-essential metadata at ≥11.5 pt medium;
    do not use it for long prose.
  - `accent` is a surface/border/underline colour. Use kit primary buttons (white label on
    accent, 4.83:1). Do **not** use `#f4f4f5` text on `accent` (4.39:1) or small accent text.
  - Error status uses `ui.kit` danger ink (`#fb9890`, 8.98:1) or `ui.kit.callout(...,
    .Danger, ...)`, not bare accent text.

### 3.2 Tokens: spacing, radius, borders

Use the scales from `pkg/ui/tokens/spec.blood`:

| Constant | Value | Application |
|---|---:|---|
| `ui.tokens.SPACE_XS` | 4 | chip gap, tight stat gap |
| `ui.tokens.SPACE_SM` | 8 | inline control gap, compact list gap |
| `ui.tokens.SPACE_MD` | 12 | button gaps, small card padding |
| `ui.tokens.SPACE_LG` | 16 | card padding, paragraph gap, narrow gutter |
| `ui.tokens.SPACE_XL` | 24 | content gutter at ≥780 px, band gap |
| `ui.tokens.SPACE_2XL` | 32 | band vertical padding at narrow widths, large gap |
| `ui.tokens.RADIUS_NONE` | 0 | flat bands, tables |
| `ui.tokens.RADIUS_SM` | 4 | badges, small chips |
| `ui.tokens.RADIUS_MD` | 6 | buttons, code panels, inputs |
| `ui.tokens.RADIUS_LG` | 8 | cards, demo panels, preview slot |
| `ui.tokens.RADIUS_XL` | 12 | drop zone, hero command panel |
| `ui.tokens.BORDER_HAIRLINE` | 1 | every border and divider |
| `ui.tokens.BORDER_FOCUS` | 2 | focus ring (provided by ui.web/host) |

Local multiples of the scale (allowed because the scale stops at 32):

- `BAND_PAD_Y = 48.0` wide (3 × `SPACE_LG`), `32.0` compact (2 × `SPACE_LG`).
- `BODY_GAP = 16.0`; `RAIL_GAP = 32.0`; `CONTENT_MAX_W = 1120.0`; `RAIL_W = 220.0`.
- Every value should be expressed via these constants or `ui.tokens.*`; no magic numbers
  scattered through `draw`.

### 3.3 Typography

The `ui.web` host (`pkg/ui/web/js/render.js` `FACES`) maps Blood faces to system fonts:
`sans` = `system-ui`, `mono` = `ui-monospace, SFMono-Regular, Menlo, monospace`.
There are no downloaded fonts and no `FACE_USER` registration in the web host. Face constants
come from `pkg/ui/gpu/abi.blood`: `FACE_REGULAR`, `FACE_MEDIUM`, `FACE_SEMIBOLD`,
`FACE_BOLD`, `FACE_MONO`, `FACE_LIGHT`, `FACE_TABULAR_MONO`.

| Role | Style | Copy treatment |
|---|---|---|
| Hero wordmark | `Font.sized(56.0, FACE_SEMIBOLD)` at ≥780; `40.0` at <520 | `blxl` (lowercase) |
| Hero pitch | 20 pt `FACE_REGULAR` wide / 17 pt compact, `text` | lowercase sentence |
| Section heading | 20 pt `FACE_SEMIBOLD`, `text` | lowercase prose |
| Body prose | 15 pt `FACE_REGULAR`, `text`; line layout from `ui.View` | lowercase prose, wraps |
| Rail label / eyebrow | 11.5 pt `FACE_MEDIUM` (or kit `section_heading`), `muted` or `subtle` | UPPERCASE, e.g. `CONVERTER` |
| Explanation | 13.5–14 pt `FACE_REGULAR`, `muted` | lowercase, 1–3 sentences |
| Instruction | 13.5 pt `FACE_MEDIUM`, `text` | imperative, lowercase |
| Code / commands | 12.5 pt `FACE_MONO`; one `v.text` leaf per line | preserve exact command/path text; wrap by splitting or natural wrap |
| Stats / numeric values | 13 pt `FACE_MONO`/`FACE_TABULAR_MONO`, `text`; labels 11.5 pt `FACE_MEDIUM` `subtle` | `File`, `Input`, `Output`, `Time`; byte/ms values |
| Buttons | `ui.kit.ButtonSize`: Sm 11.5 / Md 13 / Lg 14 pt | lowercase labels, no icons required |
| Captions / source lines | 11.5 pt `FACE_MONO` or `FACE_REGULAR`, `subtle` | e.g. `source: docs/CHECKLIST.md` |

`ui.View.text` wraps when the container is narrower than one line. Code blocks still use
explicit lines (one leaf per line) and must keep lines ≤ 88 characters so they do not wrap at
780 px with 24 px gutters; if a line is longer, split it or reduce to the essential excerpt.

### 3.4 Layout grid and responsive behaviour

Root layout (all visible UI is a `ui.View` inside `ui.web.Surface`):

```
v.col("root", ui.Box { h: .Fill, style: bg(t.bg) })        // full viewport
  v.scroll("page", ui.Box { h: .Fill, w: .Fill }, ...)      // data-capture-scroll="true"
    v.col("content", ui.Box { max_w: 1120.0, align: .Center, gap: 0.0 }, ...)
      hero band
      converter band
      results band
      benchmarks band
      decoder band
      encoder band
      interfaces band
      cleanroom band
      limits band
      footer band
```

Note: `v.col` defaults to `w: .Fill, h: .Hug` (`ui.Box` in `pkg/ui/slab/slab.blood`).
Use `max_w` for the content measure and an outer container with `align: .Center` (or
`justify: .Center` on a row) to centre it. The scroll container must keep the full height so the
page scrolls in the browser; `#surface` uses `data-capture-scroll="true"` so host.js forwards
wheel/page keys to Blood.

Breakpoints, computed in `draw` from `v.vp()` (the non-marking viewport read; do not use
`v.width()`/`v.height()` in hot paths because they mark the frame viewport-dependent and force
rebuilds on every resize):

| Width | Name | Layout |
|---:|---|---|
| ≥ 1000 px | wide | Two-column band: rail fixed `220 pt` (`gap 32 pt`), body `Fill`. Gutters 24 pt. Content max 1120 pt. Hero wordmark 56 pt. |
| 780–999 px | compact (the desktop preview width) | Single column. Rail label + explanation + instruction stacked above the demo/code body. Gutters 24 pt. Content width 732 pt at 780 px. All bands, buttons and code remain readable without horizontal scroll. |
| < 520 px | narrow | Single column. Gutters 16 pt. Hero wordmark 40 pt, body 14–15 pt. Buttons stack vertically and span the content width. |

Band template:

- Each band after the hero starts with a hairline (`ui.kit.divider_h(..., .Dark)`), vertical
  padding `BAND_PAD_Y`, and:
  - `rail`: uppercase label, explanation, instruction, optional status badges;
  - `body`: live demo / evidence panels, then code/command panel or source line.
- The hero has no rail: wordmark, pitch, status badges, caveat, copyable build block, links.
- Never let text or preview overflow horizontally; use wrapping and vertical stacking.
- Recompute layout on resize through the host (`ResizeObserver` in host.js calls `resize()`).

---

## 4. Information architecture

Page order (top to bottom). Every band states what the user sees, what it proves, what the
interaction is, and what data/source it uses.

### 4.1 Hero

- **Label:** none (full-width top band, bottom hairline).
- **User sees:**
  - Wordmark `blxl` (lowercase, 56 pt wide / 40 pt narrow).
  - One-line pitch: `a JPEG XL codec written in Blood.`
  - Sub-line: `decode and encode JPEG XL locally in your browser. the codec runs in
    WebAssembly on your machine; nothing is uploaded.`
  - Status badges (`ui.kit.badge`, scheme `.Dark`): `pre-alpha`, `decoder: full feature set`,
    `encoder: lossless modular only`, `Blood 0.0.22`.
  - Honest caveat, visible above the fold:
    `the decoder follows ISO/IEC 18181 and is checked against libjxl v0.13.0 djxl. the
    encoder writes lossless modular codestreams only; VarDCT lossy encoding is not implemented
    yet.`
  - Copyable build/run block (mono, surface panel, `copy` button):
    ```
    blood build jxl_wasm.root --target wasm32-unknown-unknown --emit cdylib -o ./bin/codec.wasm
    blood build site --target wasm32-unknown-unknown --emit cdylib -o ./bin/surface.wasm
    blood run site.main
    cd site/dist && python3 -m http.server 8765 --bind 127.0.0.1
    ```
  - Links/buttons: `github.com/Kyza/blxl` (opens
    <https://github.com/Kyza/blxl>), `specification` or `source` (optional jump actions).
- **What it proves:** identity, scope, privacy ("nothing is uploaded"), current status and
  the exact way to build the page locally.
- **Interaction:** `copy` copies the four-line command block to the clipboard
  (`navigator.clipboard.writeText`; action 9); link buttons open in a new tab; page scrolls.
- **Data/source:** constants in `site/app.blood`; commands from Section 6.3; version
  `blxl 0.1.0` (`blxl/main.blood` `VERSION`), Blood 0.0.22 (`workspace.blood`).
- **Acceptance:** all text visible at 780 px; caveat not below the fold; copy button reports no
  error and clipboard contains the exact four lines.

### 4.2 Converter (the centerpiece live demo)

- **Label:** `CONVERTER`
- **User sees:**
  - Explanation: `decode a .jxl file to a png preview and download, or encode a png, jpeg or
    webp as a lossless JPEG XL file. the conversion runs in a web worker, so the page stays
    responsive.`
  - Instruction: `choose a file, drop one anywhere on this page, or try a bundled sample.`
  - Drop zone (`surface`, 1 pt border, radius 12, min height 96): `drop a .jxl, png, jpeg or
    webp here`; primary button `choose file`.
  - Sample row (`try a sample:` + buttons):
    - `gradient_lossless.jxl`
    - `gradient_lossy.jxl`
    - `orientation2_flip_horizontal.jxl`
    - `has_permutation.jxl`
  - Status line (exact strings in Section 5.3), `Image preview` slot (fixed height 260 pt wide
    / 220 pt compact; placeholder text `Image preview` / `choose a file to preview it here.`).
  - Stats panel with exactly four rows: `File`, `Input`, `Output`, `Time`; values are `—`
    before a result. Caption under the stats: `time is measured inside the worker around the
    codec call only; it excludes file read, transfer, image decode, canvas and png encoding.`
  - Download button `download <output name>` (Primary, hidden or disabled until a result).
  - Compact code panel showing the worker boundary excerpt:
    ```js
    // site/site.js (main thread)
    worker.postMessage({ id, fileName, bytes }, [bytes])
    // site/codec-worker.js (worker)
    const t0 = performance.now()
    const rc = codec.blxl_decode(inPtr, inLen, outPtr, outLen) >>> 0
    const t1 = performance.now()
    ```
    plus the ABI export names `blxl_decode` / `blxl_encode`.
- **What it proves:** the Blood decoder and encoder actually run in the browser, on the
  visitor's machine, with no upload; the UI thread stays responsive; the reported time is
  codec time only.
- **Interaction:** hidden file picker, drag-and-drop anywhere on `#surface`, sample buttons,
  download button; all findings are in Section 5.
- **Data/source:** `jxl_wasm/main.blood` ABI; `testdata/` samples copied to
  `site/dist/samples/`; `site/site.js`; `site/codec-worker.js`.
- **Acceptance:** Section 10 items C1–C14.

### 4.3 Conformance / results

- **Label:** `RESULTS`
- **User sees:**
  - Explanation: `the decoder was measured against libjxl v0.13.0 djxl on the 120-file
    jxl-rs decoder corpus. 120 files decode; 113 match djxl within 6.1e-5 max absolute error.`
  - Top stat row (mono):
    - `120 / 120 decode`
    - `113 / 120 within 6.1e-5`
    - `0 shape mismatches`
    - `38 / 38 conformance images decode`
    - `34 / 38 conformance images within 6.1e-5`
  - Table of the 7 files outside `6.1e-5` (from `docs/CHECKLIST.md`):
    | file | max abs error vs djxl | samples over 6.1e-5 |
    |---|---:|---:|
    | `candle.jxl` | `0.00128174` | `602` |
    | `tirr_photo.jxl` | `0.00042462` | `18314` |
    | `multiple_layers_noise_spline.jxl` | `0.000348091` | `4458` |
    | `conformance_test_images/bike.jxl` | `0.000248387` | `3` |
    | `conformance_test_images/bike_5.jxl` | `0.000248387` | `3` |
    | `conformance_test_images/animation_spline.jxl` | `7.7337e-05` | `29` |
    | `conformance_test_images/animation_spline_5.jxl` | `7.7337e-05` | `29` |
  - Note: `jxl_cli also differs from djxl on these files (candle.jxl 0.00128, tirr_photo.jxl
    0.2718, bike.jxl 0.000248, multiple_layers_noise_spline.jxl 0.000366,
    animation_spline.jxl 0.000154); blxl's tirr_photo.jxl output is closer to djxl than
    jxl_cli's.`
  - How measured paragraph: `decode with blxl and libjxl v0.13.0 djxl; compare image shape and
    normalized max absolute channel difference; tolerance 6.1e-5. measured 2026-12-24; numbers
    recorded in docs/CHECKLIST.md. the conformance report script is an open checklist item;
    per-file pixel diff is available with ./jxl_tools compare FILE.jxl.`
  - Gates block:
    ```
    blood check && blood test
    bandage
    blood lint jxl blxl djxl cjxl tools jxl_wasm site bench
    ```
    with exact recorded outcomes: `blood check` → `ok: check`; `blood test` →
    `picked=273 executed=273 passed=273 failed=0` (fresh run with
    `BLOOD_NO_VERDICT_CACHE=1`); `bandage` → `no findings in 96 files` (`2.2% duplicated,
    22 suppressed`); lint → `ok: 0 lint findings`.
  - Short code snippet from `jxl_wasm/main.blood` (`blxl_decode`):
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
- **What it proves:** decoder correctness at scale, the exact numerical tolerance, honest
  disclosure of the 7 exceptions, and the test gates.
- **Interaction:** static evidence (the live decode is in the converter). A `copy` button for
  the gates block is optional.
- **Data/source:** `docs/CHECKLIST.md` lines 7–36 and 229–231; `README.md` "Output parity";
  `tools/main.blood` `compare_command`.
- **Acceptance:** every displayed number matches `docs/CHECKLIST.md` verbatim; no number is
  rounded in a way that hides the 7 failures.

### 4.4 Performance benchmarks

- **Label:** `BENCHMARKS`
- **User sees:**
  - Explanation: `single-threaded Blood decoder vs multithreaded libjxl v0.13.0 djxl and
    jxl-rs jxl_cli. reference timings include process startup. the Blood decoder is scalar and
    single-threaded; these are pre-optimization numbers and optimization work is in progress.`
  - Exact table from `README.md` ("Benchmarks"):
    | file | blxl (Blood) | libjxl (djxl) | jxl-rs (jxl_cli) |
    |---|---:|---:|---:|
    | `zoltan_tasi_unsplash.jxl` (896×1080, 20 groups) | `84.2 ms · 11.50 MP/s` | `29.7 ms · 32.57 MP/s` | `13.4 ms · 72.51 MP/s` |
    | `green_queen_vardct_e3.jxl` (438×589, 6 groups) | `61.7 ms · 4.18 MP/s` | `14.9 ms · 17.31 MP/s` | `7.4 ms · 34.83 MP/s` |
    | `gradient_lossy.jxl` (64×48) | `10.2 ms · 0.30 MP/s` | `7.9 ms · 0.39 MP/s` | `2.9 ms · 1.04 MP/s` |
    | `gradient_lossless.jxl` (64×48) | `0.40 ms · 7.69 MP/s` | `4.6 ms · 0.67 MP/s` | `2.3 ms · 1.35 MP/s` |
  - Commands block:
    ```
    blood build bench.main -o ./bin/bench
    ./bin/bench zoltan_tasi_unsplash.jxl --reps 3
    ./bin/bench green_queen_vardct_e3.jxl --reps 3
    ./bin/bench gradient_lossy.jxl --reps 3
    ./bin/bench gradient_lossless.jxl --reps 3
    ```
  - Source line: `source: README.md (Benchmarks), docs/CHECKLIST.md (Benchmarks, 2026-12-24)`.
- **What it proves:** the project's speed claims are measured, including the fact that the
  decoder is currently slower than both references; it does not sell a speed win.
- **Interaction:** static table + copyable commands.
- **Data/source:** `README.md` lines 92–106; `docs/CHECKLIST.md` lines 193–201;
  `bench/main.blood`.
- **Acceptance:** all four rows are present with exact values; the "pre-optimization" caveat is
  visible; no invented "faster" claim.

### 4.5 Decoder capability showpiece

- **Label:** `DECODER`
- **User sees:**
  - Explanation: `the decoder implements the JPEG XL feature set tracked in
    docs/CHECKLIST.md: modular and VarDCT frames, entropy coding, transforms, rendering
    stages and multi-frame features.`
  - Grouped capability list (exact scope from `README.md`/`docs/CHECKLIST.md`):
    - `entropy: hybrid uint, huffman, ANS, context maps, LZ77`
    - `modular: MA tree, predictors, RCT, palette, squeeze, multi-group tiles`
    - `VarDCT: IDCT 2–256, rDCT, AFV, Hornuss, dequant matrices, block context map, colour
      correlation, coefficient order, LF/HF metadata, LF groups, groups, adaptive LF smoothing`
    - `render: gaborish, EPF, upsampling, chroma upsampling 4:2:0/4:2:2/4:4:0, YCbCr,
      XYB→RGB, dither, orientation`
    - `features: patches, splines, blending, noise synthesis`
    - `frames: multi-frame/animation coalescing, 4 reference slots, LF frames, preview frames,
      multi-pass progressive VarDCT`
    - `channels: extra channels (alpha, spot colour), compressed ICC profile parsing,
      16-bit/32-bit float bit depths, want_icc linear-sRGB output rule`
    - `api: decode_codestream, decode_codestream_f32, parse_jxl_file`
  - Explicit gap callout (`ui.kit.callout` with tone `.Warn` or a plain bordered note):
    `not yet: frame name/duration metadata, premultiplied alpha, general CMS/ICC transforms,
    JPEG reconstruction, output downsampling, incremental decoder API, official conformance
    suite, 7 files outside 6.1e-5.`
  - A "try it" instruction pointing at the converter: `decode a sample above; gradient_lossy.jxl
    exercises the VarDCT path and gradient_lossless.jxl the modular path.`
  - Commands:
    ```
    ./blxl info FILE.jxl
    ./blxl debug FILE.jxl
    blood test
    ```
  - Code snippet: the `jxl_wasm/main.blood` call sequence (`parse_jxl_file` then
    `decode_codestream`), and the ABI output layout for decoded pixels.
- **What it proves:** the decoder is not a subset; it covers the documented feature set, with
  the remaining gaps named.
- **Interaction:** the live converter's decode path (including the VarDCT sample
  `gradient_lossy.jxl` and the modular sample `gradient_lossless.jxl`).
- **Data/source:** `README.md` "What it does"; `docs/CHECKLIST.md` lines 38–112;
  `docs/PORT_MAP.md` lines 41–100.
- **Acceptance:** every listed feature exists in `docs/CHECKLIST.md` as `[x]`; every item in
  the gap callout exists as `[ ]`; no omitted limitation.

### 4.6 Encoder capability showpiece

- **Label:** `ENCODER`
- **User sees:**
  - Explanation: `the encoder writes lossless modular JPEG XL: 1, 3 or 4 channels, 8- or
    16-bit integer samples, multi-group tiles and optional ISOBMFF container wrapping. output
    round-trips through blxl, jxl_cli and djxl.`
  - Facts:
    - `bit writer; gradient predictor; fixed canonical Huffman prefix codes; (4, 2, 0)
      hybrid uint`
    - `group size 256 × 256 (group_size_shift=1), tested at 1500 × 1200`
    - `YCoCg RCT (rct_type 6) for 3+ channels`
    - `optional ISOBMFF container wrapping; cjxl --container=0/1`
    - `not yet: VarDCT lossy encoding; palette/squeeze transforms; ANS entropy; better
      predictor/tree selection; container metadata boxes (ICC/Exif/XMP); 16-bit PNG input
      (16-bit PNM works)`
  - Prominent honest callout: `cjxl -d > 0 currently warns and writes a lossless modular
    codestream. cjxl options such as -e, --progressive_*, --resampling, --lossless_jpeg,
    --modular and --effort are parsed and ignored.`
  - Live instruction: `use the converter above: choose a png, jpeg or webp and download the
    lossless .jxl.`
  - Commands:
    ```
    ./cjxl photo.png photo.jxl -d 0
    ./blxl decode photo.jxl out.png
    ./djxl photo.jxl out.png
    ```
  - Code snippet from `jxl/encode/modular.blood`:
    ```blood
    pub fn encode_modular_lossless(width: u64, height: u64, channels: u64, samples: [u8]) -> Vec<u8> fails { Error }
    pub fn encode_modular_lossless_samples(width: u64, height: u64, channels: u64, samples: [u32], bits_per_sample: u32) -> Vec<u8> fails { Error }
    pub fn encode_modular_lossless_container(width: u64, height: u64, channels: u64, samples: [u32], bits_per_sample: u32, use_container: bool) -> Vec<u8> fails { Error }
    ```
- **What it proves:** encoding is real and interoperable, and exactly which encoder features
  are not implemented.
- **Interaction:** encode a PNG/JPEG/WebP in the live converter, download `.jxl`, decode it
  again.
- **Data/source:** `README.md` "What it does"; `docs/CHECKLIST.md` lines 114–137;
  `docs/PORT_MAP.md` lines 102–137; `jxl/encode/modular.blood`.
- **Acceptance:** the VarDCT-not-implemented warning is visible; no copy implies lossy
  encoding works.

### 4.7 Interfaces

- **Label:** `INTERFACES`
- **User sees:**
  - Explanation: `one codec, four surfaces: a Blood library, a combined blxl cli, drop-in djxl
    and cjxl binaries, and a wasm converter that powers this page.`
  - A 3-tab control (`ui.kit.tabs`, labels `library`, `cli`, `wasm`, variant `.Underline`,
    theme `.Dark`) with the active tab held in Blood `Model.tab`:
    - **library tab:**
      ```
      jxl.parse_jxl_file(data)
      jxl.decode_codestream(codestream)
      jxl.decode_codestream_f32(codestream)
      jxl.encode_modular_lossless(width, height, channels, samples)
      jxl.encode_modular_lossless_samples(width, height, channels, samples, bits_per_sample)
      jxl.wrap_jxl_container(codestream)
      ```
    - **cli tab:**
      ```
      blood build blxl.main -o ./blxl
      blood build djxl.main -o ./djxl
      blood build cjxl.main -o ./cjxl
      ./blxl info image.jxl
      ./blxl decode image.jxl out.png
      ./djxl image.jxl out.ppm
      ./cjxl photo.png photo.jxl -d 0
      ```
    - **wasm tab:**
      ```
      blood build jxl_wasm.root --target wasm32-unknown-unknown --emit cdylib -o ./bin/codec.wasm
      // exports: blxl_decode, blxl_encode (see jxl_wasm/main.blood)
      ```
      plus the ABI header:
      ```
      u32 status   0 = ok, 1 = decode/encode error, 2 = output buffer too small
      u32 width    (decode) image width;  (encode) codestream byte length
      u32 height   (decode) image height; (encode) 0
      u32 channels (decode) 1..4;         (encode) 0
      bytes         (decode) interleaved u8 samples; (encode) JPEG XL codestream
      ```
  - Short list of concrete surfaces:
    - `jxl` library (namespace `jxl`)
    - `blxl` combined CLI: `info`, `decode`, `debug`, `djxl`, `cjxl`, `version`, `help`
    - `djxl` drop-in: PNG/PPM/PGM/PAM/PFM/npy output, `--metadata_out`, `--icc_out`
    - `cjxl` drop-in: lossless modular, `--container=0/1`
    - `jxl_wasm`: wasm32 cdylib exports `blxl_decode`, `blxl_encode`
    - `bench`: benchmark harness
    - this showcase site (Blood UI wasm + codec wasm worker)
- **What it proves:** the same codec powers the library, CLIs and the browser converter.
- **Interaction:** the `library`/`cli`/`wasm` tabs change the displayed code; code is
  selectable/copyable via a copy action if implemented (the tab state lives in Blood).
- **Data/source:** `README.md` "Usage"/"Showcase site"; `blxl/main.blood`; `jxl_wasm/main.blood`;
  `docs/DEPLOY.md`.
- **Acceptance:** all three tabs render and switch with keyboard and pointer; `blxl_decode` and
  `blxl_encode` exports are only in `codec.wasm`, never in `surface.wasm`.

### 4.8 Cleanroom / specification

- **Label:** `CLEANROOM`
- **User sees:**
  - Explanation: `blxl is a cleanroom implementation of JPEG XL. it follows ISO/IEC 18181 and
    the Rust decoder jxl-rs (BSD-3-Clause). it has never copied libjxl C++ source; libjxl
    v0.13.0 is the black-box output oracle.`
  - Facts list:
    - `ISO/IEC 18181-1:2024 — core coding system`
    - `ISO/IEC 18181-2:2026 — file format`
    - `ISO/IEC 18181-3:2025 — conformance testing`
    - `ISO/IEC 18181-4:2022 — reference software`
    - `the 2019 committee draft on arXiv (1908.03565) predates the final bitstream; the
      implementation follows the final standard.`
    - `Blood 0.0.22, pinned by workspace.blood (toolchain: "0.0.22")`
    - `jxl-rs is BSD-3-Clause, copyright the JPEG XL Project Authors; license and patent files
      are in licenses/ and NOTICE.md`
    - `the codec is pure Blood: no unsafe code, no FFI. the showcase UI uses pkg/ui and
      ui.web for the browser host.`
    - `every ported Blood file names its source file and the BSD-3-Clause license of the JPEG
      XL Project.`
  - Link buttons: `github.com/Kyza/blxl`, `github.com/libjxl/libjxl`,
    `github.com/libjxl/jxl-rs`, `github.com/anomalyco/blood`,
    `ISO/IEC 18181-1:2024` (<https://www.iso.org/standard/85066.html>).
- **What it proves:** provenance, legal license handling, exact standard and toolchain.
- **Interaction:** link buttons open external URLs in a new tab; no live codec demo here.
- **Data/source:** `README.md` "Specification"/"License and provenance"; `NOTICE.md`;
  `licenses/*`; `AGENTS.md`; `docs/PORT_MAP.md`.
- **Acceptance:** all five links present and open correct URLs; statement "never copied libjxl
  C++ source" and "djxl oracle" present.

### 4.9 Limitations and roadmap

- **Label:** `LIMITS`
- **User sees:**
  - Explanation: `what blxl does not do yet, and what comes next.`
  - Grouped limitations (all exact):
    - `encoder: VarDCT lossy encoding is not implemented; cjxl -d > 0 warns and writes lossless
      modular; cjxl option semantics (-e, --progressive_*, --resampling, --lossless_jpeg,
      --modular, --effort, …) are parsed and ignored; no palette/squeeze transforms, no ANS
      entropy, no container metadata boxes (ICC/Exif/XMP), no 16-bit PNG input.`
    - `decoder: 7 of 120 corpus files differ from djxl by more than 6.1e-5 (max 0.00128);
      conformance images 34/38 within 6.1e-5; not yet: frame name/duration metadata,
      premultiplied alpha, general CMS/ICC transforms, JPEG reconstruction, output
      downsampling, incremental decoder API, official conformance suite.`
    - `cli flags parsed but ignored: --preview_out, --orig_icc_out, --downsampling,
      --num_threads, --alpha_blend, --background, --output_extra_channels, --output_frames,
      --allow_partial_files, --print_read_bytes.`
    - `performance: scalar single-threaded decoder, no SIMD; benchmark numbers in this page are
      pre-optimization.`
    - `site: no size limits are imposed by the page: the converter accepts any image the
      browser can decode and the wasm memory can hold (this is a test — to see how far the
      codec can be pushed); preview size is bounded by browser memory; the site is rebuilt
      automatically by the `.github/workflows/site.yml` GitHub Action on every push to trunk
      (GitHub Pages deploy runs only once the repository is public).`
  - Roadmap (ordered):
    1. `optimize the decoder: parallelise independent groups/LF groups, SIMD hot loops, remove
       LoopTrap checks from hot loops (25 findings), cut allocation churn (169.4k heap allocs,
       81.0k buffer copies per 1 MP decode); re-run ./bin/bench and record new numbers.`
    2. `VarDCT lossy encoder.`
    3. `encoder features: palette/squeeze, ANS entropy, metadata boxes, 16-bit PNG input.`
    4. `remaining decoder items: frame metadata, premultiplied alpha, CMS/ICC transforms, JPEG
       reconstruction, downsampling, incremental API, official conformance suite, 7 differing
       files.`
- **What it proves:** no overclaiming; the reader knows exactly what is missing.
- **Interaction:** static list; no hidden content.
- **Data/source:** `docs/CHECKLIST.md` (all `[ ]` items), `docs/PORT_MAP.md` "Known gaps",
  `docs/DEPLOY.md`.
- **Acceptance:** every limitation above appears; "VarDCT lossy encoder" never appears as done.

### 4.10 Footer

- **Label:** none; top hairline.
- **User sees:** `blxl 0.1.0 · Blood 0.0.22 · BSD-3-Clause (JPEG XL Project Authors)` plus
  link buttons: `github.com/Kyza/blxl`, `libjxl`, `jxl-rs`, `Blood`,
  `ISO/IEC 18181-1:2024`; a `back to top` button.
- **What it proves:** provenance and navigation.
- **Interaction:** links open external URLs in a new tab; `back to top` scrolls to the hero
  (action 7; can be implemented by dispatching a large negative wheel event or by focusing the
  root scroll container).
- **Data/source:** `blxl/main.blood` `VERSION = "blxl 0.1.0"`; `licenses/*`; Blood 0.0.22.
- **Acceptance:** all links open; back-to-top returns to hero.

---

## 5. Live converter interaction specification

This band is the centerpiece. It must behave identically for the hidden file picker,
drag-and-drop and bundled samples.

### 5.1 Accepted input

- **JPEG XL:** detected when the filename ends with `.jxl` (case-insensitive), or the bytes
  start with the bare codestream signature `FF 0A`, or the bytes start with the container
  signature `00 00 00 0C 4A 58 4C 20 0D 0A 87 0A`.
  - Output: decoded preview + `.png` download.
- **Browser images:** PNG, JPEG, WebP; `accept=".jxl,.png,.jpg,.jpeg,.webp,image/png,
  image/jpeg,image/webp"`.
  - Output: source preview + lossless `.jxl` download.
  - No size limit: the converter never rejects an image based on width, height or pixel
    count. Every image the browser can decode is handed to the encoder, and every decodable
    `.jxl` is handed to the decoder. This is a test — to see how far the codec can be
    pushed. The only bound is available browser/wasm memory.
- The hidden `<input id="file" type="file">` accepts a single file. Drop accepts the first
  dropped file. While a conversion is in flight, further input is ignored (the busy guard must
  prevent overlapping worker jobs).
- Channel selection for image encoding: if every alpha byte is 255, encode 3 channels RGB;
  otherwise encode 4 channels RGBA.

### 5.2 Worker boundary and timing (normative)

**The converter must not run on the UI thread.**

- `surface.wasm` is the Blood UI wasm only. It does not contain `jxl` or `jxl_wasm`.
- `codec.wasm` is the separate wasm built from `jxl_wasm` (exports `blxl_decode`,
  `blxl_encode`) and is loaded **inside a Web Worker** (`site/codec-worker.js`).
- The main thread reads the file and posts the raw file bytes (`ArrayBuffer`) to the worker
  with transferables:
  ```js
  worker.postMessage({ id, fileName, bytes }, [bytes])
  ```
- The main thread immediately sets the Blood UI model to `KIND_WORKING`, which renders
  `converting…`, then returns to the browser event loop. The Blood UI (scrolling, focus,
  hover, redraws) must remain responsive while the worker runs.
- The worker reports the conversion result (and, for decode, the raw decoded samples; for
  encode, both the preview pixels and the `.jxl` bytes) back to the main thread. The main
  thread then draws the preview, creates the download blob/anchor, updates the stats and calls
  the Blood UI model update.
- **Timing is measured inside the worker around the codec call only:**
  - `const t0 = performance.now()` immediately before the wasm export call being reported
    (`codec.blxl_decode(...)` or `codec.blxl_encode(...)`),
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
    linear memory, output copying, canvas drawing, PNG encoding (`canvas.toBlob`), Blob/object
    URL creation, download anchor updates, `host.send()` and all Blood UI work.
  - The `Time` stat and status update use only `elapsedMs` (stored as
    `elapsed_tenths_ms = round(elapsedMs * 10)` in Blood, formatted one decimal place, e.g.
    `12.3 ms`). Show the caption in 4.2 next to the stat.
- If the codec wasm or worker fails to load, report `the codec failed to load` without
  crashing the Blood UI.

### 5.3 Exact UI strings

All UI strings are lowercase prose. Keep these exact values (they are also the `site/app.blood`
constants and tests):

| State | Status line | Other UI |
|---|---|---|
| idle | `waiting for a file` | preview placeholder `Image preview` / `choose a file to preview it here.`; stats `—`; no download button |
| working | `converting…` | busy guard active; download hidden until done |
| decoded | `decoded {width} × {height} ({channels} channels)` | preview drawn; download label `download {base}.png` |
| encoded | `encoded {width} × {height} lossless` | preview drawn from source image; download label `download {base}.jxl` |
| decode failed | `the decoder could not read this jpeg xl file` | no download; error ink (kit danger), not bare accent |
| image decode failed | `the browser could not decode this image` | no download |
| encode failed | `the encoder could not encode this image` | no download |
| codec load failed | `the codec failed to load` | no download |
| unknown failure | `conversion failed` | no download |

Stats rows (exact labels): `File`, `Input`, `Output`, `Time`. Values:
- `File`: basename of the input file (or sample name), `—` when no result.
- `Input`: byte count formatted as `B`, `KB` (1 decimal) or `MB` (2 decimals), `—` when no
  result.
- `Output`: byte count of the produced file (PNG for decode, `.jxl` for encode), same format.
- `Time`: `format_ms(round(elapsedMs * 10))` from the worker measurement; `—` when no result.

Output filenames: strip the final extension from the input name and append `.png` (decode) or
`.jxl` (encode). For input with no dot, append the extension to the whole name.

### 5.4 Preview constraint in `ui.web` (normative)

The v0.0.22 browser host (`pkg/ui/web/js/render.js`) draws only quad and text planes; it does
not paint the `images` plane (`ImageInst` is copied over the ABI but there is no image drawing
in `render.js`), and `ui.image` is not usable as a web preview. Therefore:

- The Blood UI reserves a fixed-height preview slot (`Image preview`) with a surface
  background and hairline border.
- The glue JS positions an HTML `<canvas id="preview">` absolutely over that slot's rectangle,
  read from the frame's controls (`frame.controls` entry whose accessible name is
  `Image preview`). If the control is absent, the preview is hidden.
- Decoded `.jxl` samples are turned into `ImageData` on the main thread and drawn to that
  canvas; image inputs are drawn from the preview pixels returned by the worker.
- For downloading a decoded `.jxl`, the same canvas is converted with
  `canvas.toBlob(resolve, 'image/png')`. For encoded images, the worker's `.jxl` bytes become
  the download blob directly.
- This is a conscious constraint of v0.0.22 `ui.web`; do not try to render images through
  `ui.image` or the images plane in the Blood UI.

### 5.5 Bundled samples

The generator copies these files from `testdata/` into `site/dist/samples/` so a visitor can
click a sample without choosing a file:

| Button | Source | Size | Result |
|---|---|---:|---|
| `gradient_lossless.jxl` | `testdata/gradient_lossless.jxl` | 159 B | modular lossless decode; `decoded 64 × 48 (3 channels)` |
| `gradient_lossy.jxl` | `testdata/gradient_lossy.jxl` | 458 B | VarDCT decode; `decoded 64 × 48 (3 channels)` |
| `orientation2_flip_horizontal.jxl` | `testdata/jxl-rs/orientation2_flip_horizontal.jxl` | 52 B | orientation decode; `decoded 100 × 256 (3 channels)` |

Clicking a sample fetches `samples/<name>` on the local origin and feeds the bytes through the
same pipeline as a picked/dropped file. The buttons are Blood buttons whose `Msg` sets
`Model.action` to the corresponding sample action; the glue polls `site_take_action` and fetches
the file. No sample bytes are embedded in the JS.

### 5.6 Drag and drop

Listen on `#surface` (the whole page): `dragenter`, `dragover` → `preventDefault()`;
`dragleave`; `drop` → `preventDefault()`, take `e.dataTransfer.files[0]`, feed it to the same
handler as the picker. The Blood UI may show a visual state if the drop target triggers a
message, but a simple drop-anywhere surface is enough.

### 5.7 Interaction rules

- Before calling the worker: set status `converting…`, clear/hide the previous preview and any
  previous download button, disable overlapping conversions (`busy = true`), and let the Blood
  UI paint this state before the worker starts.
- On worker result: clear `busy`, draw preview (for decode, from samples; for encode, from
  returned RGBA pixels), create the download URL/blob and update the `<a id="download">`
  element (`href`, `download`, `textContent`), call `site_set_result(...)`, then `host.send()`
  so Blood paints the result, status and stats.
- Revoke the previous object URL before creating a new one.
- On error: clear preview, clear download, update model with `KIND_ERROR` and the error
  string, call `host.send()`.
- Never block the main thread with codec work; there is no `await ex.blxl_*` on the main
  thread.

---

## 6. Technical architecture

### 6.1 Components and files

| Path | Role |
|---|---|
| `site/package.blood` | Package `site`, entry `site.main`, deps `ui` (with `allow_ffi: true`, `allow_callbacks: ["blood_ui_live_relayout_cb"]`), `ui.web` (`allow_ffi: true`); `caps: [.Fs, .Env, .Stdio]` for the native generator; `ffi: Ffi { symbols: [...] }` listing the wasm exports. **No `jxl` or `jxl_wasm` dependency in the UI wasm.** |
| `site/app.blood` | Blood UI `Model`, `Msg`, `draw(s, mut v)`, `on(mut s, msg, cmds) -> ui.Cmds<Msg>`, pure helpers (`format_bytes`, `format_ms`, `output_name`, `status_decoded`, `status_encoded`, `apply_result`), action/kind constants, `site_tests.blood`. Uses `ui.Theme.dark()` and `ui.kit` with `.Dark`; no browser calls. |
| `site/frame.blood` | Wasm export wrapper over `ui.web.Surface<Msg>`: `open_surface`, `close_surface`, `step_surface`, `edit_surface`, `read_surface_*`, plus the converter bridge exports `site_set_result` and `site_take_action`. Model in `std.hot` box keyed by `handle`. |
| `site/main.blood` | Native site generator: reads `site/index.html`, `site/site.js`, `site/codec-worker.js`, finds fetched `ui.web` and `ui` packages under `.blood/pkgs`, copies host JS and `linux/shaders.wgsl.inc` as `ui.wgsl`, applies the two documented host patches, copies `--wasm` and `--codec` wasm files, copies sample files, writes `site/dist`. Options: `--out DIR` (default `site/dist`), `--wasm FILE` (default `bin/surface.wasm`), `--codec FILE` (default `bin/codec.wasm`). |
| `site/index.html` | Minimal bootstrap (Section 6.4). |
| `site/site.js` | Main-thread glue: captures the Blood host, polls actions, handles file input/drag-drop, posts bytes to worker, handles worker messages, draws preview canvas, creates PNG/JXL download blob, calls Blood model exports. No codec calls. |
| `site/codec-worker.js` | Web Worker: lazily fetches/instantiates `codec.wasm`, runs `blxl_decode` / `blxl_encode`, measures codec time with `performance.now()`, handles image decode for PNG/JPEG/WebP input, returns buffers. |
| `site/site_tests.blood` | Blood unit tests for pure helpers and model transitions (picked up by `blood test`). |
| `.github/workflows/site.yml` | GitHub Action: rebuilds `codec.wasm`, `surface.wasm` and `site/dist` on every push to `trunk` (and `workflow_dispatch`), uploads the `site-dist` artifact, and deploys `site/dist` to GitHub Pages once the repository is public. |
| `jxl_wasm/main.blood` | Existing wasm ABI (`blxl_decode`, `blxl_encode`); do not change its ABI. |
| `testdata/` | Source of the bundled `.jxl` samples. |
| `bin/surface.wasm` | Built UI-only wasm (generated; not committed). |
| `bin/codec.wasm` | Built codec wasm (generated; not committed). |
| `site/dist/` | Generated site (not committed). |

`site/dist` must contain exactly these runtime files (plus the copied UI host modules):

```
index.html
site.js
codec-worker.js
surface.wasm
codec.wasm
ui.wgsl
abi.js
trap.js
host.js
window.js
render.js
editor.js
samples/gradient_lossless.jxl
samples/gradient_lossy.jxl
samples/orientation2_flip_horizontal.jxl
samples/has_permutation.jxl
.nojekyll
```

### 6.2 Blood UI app contract

- Implement `site.draw(s: Model, mut v: ui.View<Msg>)` and
  `site.on(mut s: Model, move msg: Msg, move cmds: ui.Cmds<Msg>) -> ui.Cmds<Msg>`.
  In Blood 0.0.22 the manual `ui.web.Surface` loop uses `ui.web.Surface.step_with`, whose
  `on` callback signature is `|mut A, move Msg, move ui.Cmds<Msg>| -> ui.Cmds<Msg>`
  (see `pkg/ui/web/surface.blood` and `tools/ui-preview/frame.blood`); an `on` that returns
  `ui.Cmds<Msg>` is required, not the `void` form used by `ui.app.run`.
- `frame.blood` opens the surface with
  `ui.web.Surface.open<Msg>(width, height, reduced)` and stores `State { model: Model,
  surface: ui.web.Surface<Msg> }` with `std.hot.box_new` / `try_box_take` / `box_put` /
  `try_box_drop`.
- Exports (listed in `site/package.blood` `ffi.symbols`):
  - `open_surface(width: f32, height: f32, reduced: bool) -> u64`
  - `close_surface(handle: u64) -> bool`
  - `step_surface(handle: u64, now_ns: u64, kind: u32, mods: u32, a: i32, b: i32, mut header: [u32]) -> u32`
  - `edit_surface(handle: u64, id: u64, time_ns: u64, basis: u64, command: u32, anchor: u32, caret: u32, data: [u8]) -> bool`
  - `read_surface_text`, `read_surface_quads`, `read_surface_tris`, `read_surface_icons`,
    `read_surface_runs`, `read_surface_glyphs`, `read_surface_strokes`, `read_surface_images`,
    `read_surface_clips`, `read_surface_controls`, `read_surface_names`,
    `read_surface_surfaces`
  - Exact bridge export signatures:
    ```blood
    @export("site_set_result")
    pub fn site_set_result(
        handle: u64, kind: u32, width: u32, height: u32, channels: u32,
        file_name: [u8], in_len: u64, out_len: u64, elapsed_tenths_ms: u64,
        error_text: [u8],
    ) -> bool

    @export("site_take_action")
    pub fn site_take_action(handle: u64) -> u32
    ```
- `step_surface` calls `s.surface.step_with(mut s.model, now_ns, kind, mods, a, b, draw, on)`
  and `ui.web.write_header(h, mut header)`; all `read_surface_*` functions call the matching
  `s.surface.copy_*`.
- Model fields (minimum): `status_text: str`, `status_error: bool`, `file_name: str`,
  `output_name: str`, `input_len: u64`, `output_len: u64`, `elapsed_tenths_ms: u64`,
  `has_result: bool`, `kind: u32`, `action: u32`, `tab: u64`.
- Action constants (`Model.action`, read once and cleared by `site_take_action`):
  - `0 ACTION_NONE`
  - `1 ACTION_PICK` → `#file.click()`
  - `2 ACTION_DOWNLOAD` → `#download.click()`
  - `3 ACTION_OPEN_BLXL` → `https://github.com/Kyza/blxl`
  - `4 ACTION_OPEN_BLOOD` → `https://github.com/anomalyco/blood`
  - `5 ACTION_OPEN_LIBJXL` → `https://github.com/libjxl/libjxl`
  - `6 ACTION_OPEN_JXLRS` → `https://github.com/libjxl/jxl-rs`
  - `7 ACTION_SCROLL_TOP`
  - `8 ACTION_SCROLL_BOTTOM`
  - `9 ACTION_COPY_COMMANDS`
  - `10 ACTION_SAMPLE_GRADIENT_LOSSLESS`
  - `11 ACTION_SAMPLE_GRADIENT_LOSSY`
  - `12 ACTION_SAMPLE_ORIENTATION`
  - `13 ACTION_OPEN_ISO` → `https://www.iso.org/standard/85066.html`
- Result kinds: `KIND_ERROR = 0`, `KIND_DECODED = 1`, `KIND_ENCODED = 2`, `KIND_WORKING = 3`.
- Status formatting lives in Blood (`site/app.blood`), not in JS:
  - `format_bytes(n)` → `B`, `KB` (1 decimal), `MB` (2 decimals).
  - `format_ms(tenths_ms)` → `"{whole}.{tenths} ms"`.
  - `output_name(file_name, decoded)` → strip final extension, add `.png` or `.jxl`.
  - `status_decoded(w, h, c)` → exact string in 5.3.
  - `status_encoded(w, h)` → exact string in 5.3.

### 6.3 Build and run commands (exact)

From the workspace root (`/home/kyza/Projects/blxl`):

```sh
export BLOOD_WASM_LD="$(rustc --print sysroot)/lib/rustlib/x86_64-unknown-linux-gnu/bin/gcc-ld/wasm-ld"
blood build jxl_wasm.root --target wasm32-unknown-unknown --emit cdylib -o ./bin/codec.wasm
blood build site --target wasm32-unknown-unknown --emit cdylib -o ./bin/surface.wasm
blood run site.main -- --wasm ./bin/surface.wasm --codec ./bin/codec.wasm --out site/dist
cd site/dist && python3 -m http.server 8765 --bind 127.0.0.1
# open http://127.0.0.1:8765
```

Defaults: `--wasm bin/surface.wasm`, `--codec bin/codec.wasm`, `--out site/dist`, so
`blood run site.main` alone works after the two wasm builds. The generator must fail with a
clear stderr message if any input wasm/source file is missing.

The existing native build/test commands remain:

```sh
blood check && blood test
blood build blxl.main -o ./blxl
blood build djxl.main -o ./djxl
blood build cjxl.main -o ./cjxl
blood build bench.main -o ./bin/bench
```

`blood build site --target wasm32-unknown-unknown --emit cdylib` is the UI-only wasm; because
`site` also contains the native generator `site.main`, the package manifest must keep the UI
exports and the generator separate, and the wasm must export no codec symbols. If Blood's
packaging requires splitting, put the UI exports in a `site_ui` package and keep the generator
in `site`; the deliverable contract (`surface.wasm` exports, `codec.wasm` exports) is unchanged.

### 6.4 Minimal HTML bootstrap (`site/index.html`)

Only a minimal host shell; all visible content is drawn by the Blood UI.

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>blxl — JPEG XL in Blood</title>
<meta name="description" content="blxl: a JPEG XL (ISO/IEC 18181) decoder and encoder written in Blood.">
<style>
  html, body { margin: 0; height: 100%; overflow: hidden; background: #111113; color: #f4f4f5; }
  #surface { width: 100vw; height: 100vh; }
  #preview { position: fixed; z-index: 10; display: none; pointer-events: none; border-radius: 8px;
    background: repeating-conic-gradient(#27272a 0% 25%, #18181b 0% 50%) 50% / 20px 20px; }
</style>
</head>
<body>
<div id="surface" data-capture-scroll="true" role="group" aria-label="blxl showcase">
  <canvas id="back" aria-hidden="true"></canvas>
  <canvas id="labels" aria-hidden="true"></canvas>
  <div id="access"></div>
</div>
<canvas id="preview" aria-hidden="true"></canvas>
<input type="file" id="file" hidden
  accept=".jxl,.png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp">
<a id="download" hidden></a>
<script type="module" src="./site.js"></script>
<script type="module" src="./host.js"></script>
</body>
</html>
```

- Required host elements: `#surface`, `#back`, `#labels`, `#access` (host.js `start()`
  throws if any are missing). There are no other elements besides the four above, the hidden
  file input, the preview canvas and the hidden download anchor.
- `#preview` is the only visible non-Blood canvas; it is positioned over the Blood preview
  slot by `site.js`.
- `#file` and `#download` are hidden.
- The CSS hex values are the theme `bg`/`text` (`#111113`, `#f4f4f5`) and the preview
  checker colours from the theme (`#18181b`, `#27272a`); do not add other colours.
- Module order: `site.js` first (registers `globalThis.__bloodOnFrame` and its action poll),
  then `host.js` (auto-starts when `#surface` exists). If host startup fails, the failure is
  reported on the console (no visible `#error` sink is part of the minimal bootstrap).

### 6.5 Host JS source and the documented patches

`site/main.blood` finds the fetched packages under `.blood/pkgs/*` by reading each
`package.blood` for `name: "ui.web"` and `name: "ui"` (do not hard-code a hash). It copies
these unmodified files from `ui.web/js/` into `site/dist`: `abi.js`, `trap.js`, `host.js`,
`window.js`, `render.js`, `editor.js`; copies `pkg/ui/linux/shaders.wgsl.inc` to
`site/dist/ui.wgsl`; and applies exactly these small host patches across two files (each
pattern must match the source exactly once; the generator exits non-zero if a pattern is
missing or occurs more than once):

1. `window.js`: in the object returned by `openWindow`, expose `handle` and `exports: e`.
   Exact source anchor:
   ```js
   return {
     get dead() { return dead },
   ```
   becomes:
   ```js
   return {
     handle,
     exports: e,
     get dead() { return dead },
   ```
2. `host.js`: after the call to `openWindow`, publish the host for the glue. Exact source
   anchor:
   ```js
   ui = await openWindow(bytes, posFinite(surface.clientWidth), height, matchMedia('(prefers-reduced-motion: reduce)').matches)
   ```
   becomes:
   ```js
   ui = await openWindow(bytes, posFinite(surface.clientWidth), height, matchMedia('(prefers-reduced-motion: reduce)').matches)
   globalThis.__bloodHost = { ui, send: (...args) => send(...args) }
   ```
3. `host.js`: after each painted frame, notify the glue. Exact source anchor:
   ```js
   paint(frame)
   sync(frame, type === ev.down)
   ```
   becomes:
   ```js
   paint(frame)
   sync(frame, type === ev.down)
   globalThis.__bloodOnFrame?.(frame)
   ```
4. `host.js` (accessibility announcements, recommended): after
   `teardown.announce = announcer.announce`, add:
   ```js
   if (globalThis.__bloodHost) globalThis.__bloodHost.announce = announcer.announce
   ```
   so `site.js` can call `host.announce(message)` when the status changes (the announcer uses
   the polite/assertive live regions created by `ensureLiveRegions`).

Why this shape: `pkg/ui/web/js/host.js` instantiates the wasm itself and hides the instance;
the two patches expose the instance/handle and the repaint path without vendoring a modified
copy into the repository. `host.js` hard-codes `load('surface.wasm')`, so the UI wasm file
must be named `surface.wasm`; `render.js` fetches `ui.wgsl` relative to itself, so the
generator writes it next to `host.js`.

### 6.6 Glue JS (`site/site.js`) responsibilities

- Wait for `globalThis.__bloodHost` (poll every 20 ms, as in the existing prototype).
- On `globalThis.__bloodOnFrame(frame)`: store `latestFrame`; position `#preview` over the
  `Image preview` control rectangle (`frame.controls` → `rect` [x, y, w, h], converted to
  viewport coordinates with `#surface.getBoundingClientRect()`, with an 8 px inset and
  aspect-fit). Hide the canvas when there is no result or no slot.
- Poll `host.ui.exports.site_take_action(host.ui.handle)` after pointer/key events and every
  40 ms; dispatch the action constants in 6.2. `ACTION_PICK` calls the hidden input's
  `.click()`; `ACTION_DOWNLOAD` clicks the hidden anchor when it has an `href`;
  `ACTION_COPY_COMMANDS` calls `navigator.clipboard.writeText(COMMANDS)`; sample actions fetch
  `./samples/<name>` and feed the bytes to the same handler; link actions use
  `window.open(url, '_blank', 'noopener')`.
- Wire the hidden file input `change` event and drag/drop on `#surface`.
- `handleFile(file)` / `handleBytes(fileName, arrayBuffer)`:
  1. If `state.busy`, return.
  2. `state.busy = true`; hide previous preview and download; call `updateModel(KIND_WORKING,
     0, 0, 0, "", 0, 0, 0, "")` so Blood paints `converting…`; return to the event loop.
  3. `const bytes = await arrayBufferFrom(file)`; create the worker lazily:
     `new Worker('./codec-worker.js', { type: 'module' })`; assign a monotonically increasing
     `id`; `worker.postMessage({ id, fileName, bytes }, [bytes])`. The bytes buffer is
     transferred, not copied.
  4. Return. Do not call any codec function on the main thread.
- On worker `message`:
  - Ignore messages with a stale `id`.
  - If `!ok`: hide preview/download, `updateModel(KIND_ERROR, 0, 0, 0, "", 0, 0, 0, error)`;
    busy = false.
  - If decode: draw `samples` (channels 1/2/3/4 → RGBA) to `#preview`; create PNG bytes via
    `canvas.toBlob(..., 'image/png')`; create/replace object URL; set anchor `href`/`download`
    (`*.png`) and text; `updateModel(KIND_DECODED, width, height, channels, fileName,
    inputLen, outputLen, elapsedMs, "")`.
  - If encode: draw returned RGBA pixels to `#preview`; create Blob from returned `.jxl`
    bytes; set anchor `href`/`download` (`*.jxl`); `updateModel(KIND_ENCODED, width, height,
    channels, fileName, inputLen, outputLen, elapsedMs, "")`.
  - Position the preview, set busy = false.
- `updateModel(...)` allocates the name/error byte strings in the **surface** wasm via
  `host.ui.exports.blood_alloc`, writes them into `host.ui.exports.memory.buffer`, calls
  `host.ui.exports.site_set_result(host.ui.handle, kind, w, h, c, namePtr, nameLen,
  BigInt(inLen), BigInt(outLen), BigInt(Math.round(elapsedMs * 10)), errPtr, errLen)`,
  frees the buffers with `blood_free`, then calls `host.send()` to repaint. `host.ui.handle`
  comes from the patched `window.js`.
- `site.js` must never reference `blxl_decode` or `blxl_encode`.

### 6.7 Web Worker (`site/codec-worker.js`) responsibilities

```js
// Worker protocol (plain object messages)
// request:  { id: u32, fileName: str, bytes: ArrayBuffer }   // bytes transferred
// decode ok: { id, ok: true, kind: 1, width, height, channels, samples: ArrayBuffer, elapsedMs }
// encode ok: { id, ok: true, kind: 2, width, height, channels, pixels: ArrayBuffer, output: ArrayBuffer, elapsedMs }
// error:    { id, ok: false, kind: 0, error: str }
```

- Lazily (on first message, or at worker start) fetch `codec.wasm` relative to the worker
  (`new URL('./codec.wasm', self.location.href)`), `WebAssembly.instantiate(bytes, {})`,
  call `__wasm_call_ctors()` if exported.
- Use the existing ABI helpers from the old `site/main.blood` `APP_JS` (or the prototype
  `site/site.js`) adapted to the worker: `blood_alloc(n, 16) >>> 0`, `blood_free(p, n)`,
  `memory.buffer` views, 16-byte little-endian header:
  - offset 0: `u32 status` (0 ok, 1 decode/encode error, 2 output buffer too small)
  - offset 4: `u32 width` (decode) or `u32 codestream length` (encode)
  - offset 8: `u32 height` (decode) or 0 (encode)
  - offset 12: `u32 channels` (decode) or 0 (encode)
  - offset 16..: decode interleaved u8 samples; encode JPEG XL codestream
- Decode path:
  1. Copy input bytes into wasm (`alloc(bytes.length)`, set view).
  2. Allocate 16-byte output; call `blxl_decode(inPtr, inLen, outPtr, 16) >>> 0`.
  3. If `rc == 0 && status == 2`: read `w,h,c` from header, free/reallocate
     `16 + w*h*c`, call `blxl_decode` again. There is no size limit and no "too large"
     rejection: any image size the decoder can produce is accepted, bounded only by available
     wasm memory.
  4. If `rc == 0`: error `the decoder could not read this jpeg xl file` (if the larger
    allocation itself fails, report `conversion failed`).
  5. Copy the payload bytes into a standalone `Uint8Array`/`ArrayBuffer`, free wasm buffers,
     return `{ width, height, channels, samples, elapsedMs }`.
  6. Timing: see 5.2 (t0 immediately before the first `blxl_decode`, t1 immediately after
     the final `blxl_decode`).
- Encode path:
  1. Browser-decode the image bytes inside the worker with
     `createImageBitmap(new Blob([bytes]))`; create an `OffscreenCanvas(w, h)` (or
     `new OffscreenCanvas`), draw the bitmap, `getImageData(0, 0, w, h)`.
  2. No size check: any width/height the browser decoded is encoded — there is no 1024 × 1024
     (or any other) limit; this is a test to see how far the codec can be pushed.
  3. Determine `channels = 4` if any alpha byte != 255, else 3. Build the wasm input:
     `u32 width, u32 height, u32 channels` + interleaved samples (RGB or RGBA).
  4. Allocate a 4096-byte output buffer; call `blxl_encode(inPtr, inLen, outPtr, outSize)`.
     If `rc == 0 && status == 2`, read `len = header[4]`, free/reallocate `16 + len`, call
     `blxl_encode` again.
  5. If `rc == 0`: return error `the encoder could not encode this image` (or the browser
     image decode error `the browser could not decode this image` if createImageBitmap fails).
  6. Copy the `.jxl` payload bytes, also prepare RGBA preview pixels for the main thread,
     free buffers, return both buffers (transferable).
  7. Timing: t0 immediately before the reported `blxl_encode` call, t1 immediately after it;
     `elapsedMs = t1 - t0` (see 5.2 for the size-probe case); exclude `createImageBitmap`,
     `OffscreenCanvas`, `getImageData`, wasm memory copies, and postMessage.
- Verify before shipping that `codec.wasm` exports `memory`, `__wasm_call_ctors` (optional),
  `blood_alloc`, `blood_free`, `blxl_decode`, `blxl_encode`. The existing
  `bin/blxl.wasm` (604,079 bytes) exported exactly those plus no imports; the new
  `codec.wasm` built from `jxl_wasm.root` must do the same.

### 6.8 Data flow and boundaries

```
visitor file / bundled sample
        │  File input / drop / fetch('./samples/<name>')
        ▼
site/site.js  (main thread, browser glue)
        │  1. busy guard; updateModel(KIND_WORKING) → site_set_result() + host.send()
        │     Blood UI paints "converting…" (surface.wasm renders quads/text only)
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
        │  draw preview canvas / canvas.toBlob('image/png')
        │  Blob for .png (decode) or .jxl (encode) → object URL → #download anchor
        │  site_set_result(KIND_DECODED|KIND_ENCODED, w, h, c, name, inLen, outLen, elapsedMs)
        │  host.send() → Blood UI paints preview slot, status, stats, download label
        ▼
site/frame.blood → site/app.blood (surface.wasm)
   Model + ui.web.Surface<Msg>; no codec, no jxl jxl_wasm, zero wasm imports.
```

Boundaries (must not be crossed):

- **Blood UI (`surface.wasm`)** owns all visible text, layout, status formatting, stats
  formatting, action selection; it has zero wasm imports and does no file/network/codec work.
- **Glue JS (`site.js`)** owns browser APIs (File, DragEvent, canvas, Blob, URL, clipboard,
  Worker, DOM anchor), positions the preview canvas over the Blood slot, and forwards result
  data into the Blood model. It never calls codec exports.
- **Worker (`codec-worker.js`)** owns `codec.wasm` and codec calls only; it has no UI state and
  no DOM (OffscreenCanvas/createImageBitmap are its only browser APIs). It measures codec time.
- **Codec wasm (`codec.wasm`)** is the existing `jxl_wasm` ABI, untouched. It has no imports
  and exports `blxl_decode`/`blxl_encode`.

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

      - name: Build site wasm
        env:
          BLOOD_WASM_LD: /usr/bin/wasm-ld
        run: blood build site --target wasm32-unknown-unknown --emit cdylib -o ./bin/surface.wasm

      - name: Generate site
        run: blood run site.main -- --wasm ./bin/surface.wasm --codec ./bin/codec.wasm --out site/dist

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
  `deploy` job is skipped while the repository is private (`github.event.repository.private
  == false`): `Kyza/blxl` is intentionally private and there is no deploy until it becomes
  public. Once public, `deploy` publishes `site/dist` to GitHub Pages on every `trunk` push.
  GitHub Pages must then be enabled for the repository with Source = GitHub Actions in the
  repository settings (Settings → Pages → Build and deployment → Source: GitHub Actions);
  `GITHUB_TOKEN` cannot enable Pages itself, so the workflow does not try to. If Pages is
  not enabled, the `build` job and the `site-dist` artifact still succeed and only the
  `deploy` job fails. The local server workflow in 6.3 remains supported.
- `BLOOD_WASM_LD: /usr/bin/wasm-ld` is the `wasm-ld` installed by Ubuntu's `lld` package (the
  local equivalent is `$(rustc --print sysroot)/lib/rustlib/x86_64-unknown-linux-gnu/bin/gcc-ld/wasm-ld`).

---

## 7. Voice and copy guidelines

- Write in short, declarative sentences. Lowercase prose and labels; keep proper names, code,
  paths, and acronyms as-is (`JPEG XL`, `ISO/IEC 18181`, `Blood 0.0.22`, `libjxl v0.13.0`,
  `djxl`, `cjxl`, `jxl_cli`, `pkg/ui`).
- No exclamation marks, no emoji, no marketing adjectives (`blazing`, `lightning-fast`,
  `revolutionary`, `seamless`, `powerful`, `ultimate`).
- State every claim with its evidence: a number, an exact command, or a source path. If a
  number was not measured, write `to be measured`; never extrapolate or invent.
- Pair every positive claim with its limit in the same band:
  - "decoder implements the tracked feature set" → name the 7 differing files and missing
    features.
  - "encoder" → say lossless modular only and that VarDCT lossy is not implemented.
  - "benchmarks" → include the table and the pre-optimization note.
- Use exact command strings and filenames in monospace; do not abbreviate commands or alter
  flags.
- Error and status messages are plain, specific, lowercase sentences (Section 5.3), never
  "oops", "something went wrong", or generic spinner copy.
- Prefer concrete verbs: `decode`, `encode`, `download`, `choose a file`, `try a sample`.
- Every section can be read as: claim → evidence (number/command/demo) → limitation → source.

Examples:

| Do not write | Write |
|---|---|
| "Blazing-fast JPEG XL in your browser!" | `a JPEG XL codec written in Blood. decode and encode JPEG XL locally in your browser; nothing is uploaded.` |
| "Full encoder support" | `encoder: lossless modular (1/3/4 channels, 8/16-bit, multi-group, YCoCg RCT, optional container). VarDCT lossy encoding is not implemented yet.` |
| "Pixel-perfect decoder" | `120 / 120 corpus files decode; 113 / 120 match djxl within 6.1e-5 max abs error; the 7 exceptions are listed below.` |
| "Fast wasm processing" | `the converter runs in a web worker; the page stays responsive while it works. time is measured around the codec call only.` |
| "Click here to upload your image" | `choose a file, drop one anywhere on this page, or try a bundled sample.` (Nothing is uploaded.) |

---

## 8. Accessibility, responsiveness and performance budgets

### Accessibility

- **Keyboard:** every Blood control is a focusable HTML button (ui.web `semantics` projection
  in `#access`). Tab order follows the visual order; Enter/Space activates `choose file`,
  sample buttons, `download`, tabs, copy, link buttons and `back to top`. Verify with keyboard
  only (no pointer).
- **Focus ring:** the ui.web host style provides `:focus-visible` outline
  (`1.5px solid #dee2e7`, offset) on `#access button`; do not suppress or override it.
- **Accessible names:** every button has a meaningful label (its visible lowercase text).
  The preview slot is exposed with name `Image preview`. Status changes are announced via
  `host.announce(status)` when available (patched host.js, Section 6.5) and the status text
  is visible.
- **Contrast:** use the theme pairs in 3.1: `text` and `muted` pass AA on bg/surface;
  `subtle` only for labels/metadata; `accent` only as surface/underline or kit primary button
  (white on accent = 4.83:1); error ink uses kit danger (`#fb9890`, 8.98:1).
- **Reduced motion:** pass `matchMedia('(prefers-reduced-motion: reduce)').matches` into
  `ui.web.Surface.open` (host.js already does this). Use `ui.Window.prefer(.Reduced)`
  semantics through the surface; avoid decorative animation. With the OS/DevTools preference
  set to reduce, content still appears, tabs switch, and the converter works.
- **No colour-only information:** status text includes words (`decoded`, `encoded`,
  `converting…`, error text), not just colour.
- **Alt/roles:** `#back` and `#labels` are `aria-hidden="true"`; `#preview` is
  `aria-hidden="true"` (the Blood preview slot carries the accessible name).
- **Metadata:** `<html lang="en">`, title `blxl — JPEG XL in Blood`, description as in 6.4.

### Responsiveness

- Verify at 1280 px (wide two-column), 1000 px (wide boundary), 780 px (compact single column;
  the desktop preview width), 520 px (compact), and 360 px (narrow). Requirements:
  - no horizontal scrollbar / no clipped text or buttons at any width;
  - rail label, explanation and instruction stay above their demo at <1000 px;
  - code lines fit at 780 px (≤ 88 chars, 12.5 pt mono) and wrap without overflow below;
  - preview canvas fits inside the preview slot at every width;
  - tabs (`library`/`cli`/`wasm`) remain usable at 360 px;
  - page scrolls via wheel, touch/trackpad, PageUp/PageDown and Tab-to-controls.
- Use `v.vp()` for breakpoint checks in `draw`; avoid `v.width()`/`v.height()` because in
  Blood 0.0.22 they mark the frame viewport-dependent and rebuild on every resize.

### Performance budgets

- **Initial load:** `surface.wasm` + host JS + `site.js` + `ui.wgsl` + `index.html` only.
  `codec.wasm` must not be requested until the first conversion (worker is created lazily).
  - Budget: `surface.wasm` ≤ 1 MiB; initial JS + wgsl + html ≤ 150 KiB;
    `codec.wasm` ≤ 800 KiB (existing `bin/blxl.wasm` was 604,079 bytes; record actual
    sizes after the first build; if a budget is exceeded, document the measured size and the
    reason in `docs/DEPLOY.md`).
- **Main thread during conversion:** no codec work and no > 50 ms long task attributable to
  conversion; the status `converting…` is painted before the worker result arrives; scrolling,
  focus and hover continue while the worker runs.
- **Worker reuse:** one worker and one `codec.wasm` instance for the page lifetime; repeated
  conversions do not refetch/reinstantiate.
- **Timing accuracy:** reported `Time` is strictly the worker's codec-call interval (5.2);
  do not replace it with wall-clock time.
- **Memory:** revoke previous object URLs; drop buffers after use; one conversion in flight at
  a time.
- **Network:** zero requests for user file data; only static local assets
  (`surface.wasm`, `codec.wasm`, JS, `ui.wgsl`, `samples/*` on demand).

---

## 9. Non-goals

- No file upload, backend, server-side conversion, cookies, analytics, or telemetry. The
  file never leaves the browser.
- The GitHub Action (`.github/workflows/site.yml`, Section 6.9) rebuilds the site on every
  push to `trunk`; its GitHub Pages deploy job runs only once the repository is public (the
  repository is intentionally private) and Pages is enabled with Source = GitHub Actions. The
  local server workflow (`docs/DEPLOY.md`) remains supported.
- No fake or extrapolated benchmarks; no speed claims beyond the measured table; no
  "faster than libjxl" claim.
- No VarDCT lossy encoder claims, no quality slider, no "lossy encode" label. The converter
  must always say `lossless` for encoded output.
- No copying of Blood's official site text, code, CSS, fonts, assets, or exact layout; no
  custom webfont downloads; no Catppuccin palette.
- No light theme, theming switcher, login, comments, or account features.
- No main-thread codec execution, not even as a fallback (the worker is required).
- No changes to `jxl_wasm`'s ABI or to the codec packages; the site consumes the existing
  `blxl_decode`/`blxl_encode` exports.
- No saving of sample files as huge blobs in JS; samples are fetched from `samples/`.

---

## 10. Acceptance criteria (definition of done)

Run from `/home/kyza/Projects/blxl` (or the implementation worktree). All items must be
verified in a real browser, not only by a DOM mock.

### A. Build and artifacts

- [ ] A1. `blood check` → `ok: check`.
- [ ] A2. `blood test` → `picked=273 executed=273 passed=273 failed=0` (or the current
      count, with no failures); the site's pure helper tests are included.
- [ ] A3. `bandage` → `no findings in 96 files` (or no findings) and
      `blood lint jxl blxl djxl cjxl tools jxl_wasm site bench` → `ok: 0 lint findings`.
- [ ] A4. The exact commands in 6.3 succeed and create `bin/surface.wasm`,
      `bin/codec.wasm` and `site/dist/` with every file listed in 6.1.
- [ ] A5. `surface.wasm` has zero imports and no `blxl_decode`/`blxl_encode` exports. Verify:
      ```sh
      cd site/dist
      node -e 'const fs=require("fs"); WebAssembly.compile(fs.readFileSync("surface.wasm")).then(m=>{ console.log(WebAssembly.Module.imports(m)); console.log(WebAssembly.Module.exports(m).map(e=>e.name)) })'
      # expect imports []; exports include open_surface, step_surface, ...,
      # site_set_result, site_take_action; NO blxl_decode / blxl_encode
      node -e 'const fs=require("fs"); WebAssembly.compile(fs.readFileSync("codec.wasm")).then(m=>{ console.log(WebAssembly.Module.imports(m)); console.log(WebAssembly.Module.exports(m).map(e=>e.name)) })'
      # expect imports []; exports include blxl_decode, blxl_encode, memory, blood_alloc, blood_free
      ```
- [ ] A6. `site/dist/samples/` contains the four sample files and their sizes match
      `159`, `458`, `52`, `2295` bytes respectively (`curl -s http://127.0.0.1:8765/samples/gradient_lossless.jxl | wc -c` → `159`).
- [ ] A7. `.github/workflows/site.yml` exists and matches Section 6.9: triggers on push to
      `trunk` and `workflow_dispatch`; installs Blood 0.0.22; installs `clang` and `lld`;
      builds `bin/codec.wasm` and `bin/surface.wasm` with `BLOOD_WASM_LD: /usr/bin/wasm-ld`;
      runs the site generator; uploads the `site-dist` artifact and the Pages artifact; the
      `deploy` job (on `trunk` pushes when the repository is public, `github.event.repository.private == false`)
      calls `actions/configure-pages@v5` and `actions/deploy-pages@v4`. The YAML parses (e.g.
      `python3 -c 'import yaml; yaml.safe_load(open(".github/workflows/site.yml"))'`). `docs/DEPLOY.md`
      documents the workflow and how to enable Pages (Source = GitHub Actions).

### B. Serve and visual system

- [ ] B1. Start `cd site/dist && python3 -m http.server 8765 --bind 127.0.0.1` and open
      `http://127.0.0.1:8765` in a real browser (Chrome/Chromium). No console errors on load.
- [ ] B2. Page background is `#111113`; visible surfaces are `#18181b` with `#27272a` hairline
      borders; text is `#f4f4f5`; accent `#dc2626` is used only for primary/active emphasis.
      No Catppuccin colours, gradients, glows, emoji or downloaded webfonts. DevTools Network
      shows only local origin requests (no font/CDN requests).
- [ ] B3. Sections appear in this order: hero, converter, results, benchmarks, decoder,
      encoder, interfaces, cleanroom, limits, footer.
- [ ] B4. At viewport width 780 px (and 360 px): no horizontal scroll, no clipped text,
      rails stack above demos below 1000 px, code lines fit/wrap, all buttons are reachable.
      At 1280 px the rail/body two-column layout is visible.
- [ ] B5. Keyboard-only navigation reaches every interactive control with a visible focus
      ring; `library`/`cli`/`wasm` tabs switch with Enter/Space; all footer/cleanroom links
      open their exact URLs.

### C. Converter behaviour (main thread UI + worker codec)

- [ ] C1. Initial status is exactly `waiting for a file`; preview placeholder says
      `Image preview` and `choose a file to preview it here.`; stats are `—`; no download
      button.
- [ ] C2. Clicking `choose file` opens the system file picker. Choosing a `.jxl` file and
      dropping a `.jxl` file on the page both work.
- [ ] C3. Clicking the sample `gradient_lossless.jxl` results in status
      `decoded 64 × 48 (3 channels)`, a visible preview of the sample, `File` =
      `gradient_lossless.jxl`, `Input` = `159 B`, `Output` = the PNG byte count, `Time` =
      `<n>.<d> ms`, and a download button labelled `download gradient_lossless.png`. The
      downloaded PNG opens and shows the decoded image.
- [ ] C4. Clicking the sample `gradient_lossy.jxl` results in status
      `decoded 64 × 48 (3 channels)` and a visible preview (decoded through the VarDCT path).
- [ ] C5. Clicking the sample `orientation2_flip_horizontal.jxl` results in status
      `decoded 100 × 256 (3 channels)` and a visible, correctly oriented preview.
- [ ] C6. Encoding a PNG/JPEG/WebP:
      ```sh
      convert -size 64x48 gradient:black-white /tmp/blxl-sample.png
      ```
      Choose `/tmp/blxl-sample.png` → status `encoded 64 × 48 lossless`; download button
      `download blxl-sample.jxl`. Feed the downloaded `.jxl` back into the converter → it
      decodes with the same 64 × 48 dimensions and the same visual image.
- [ ] C7. **No size limit:** encode an image larger than 1024 × 1024, e.g.
      `convert -size 1025x10 xc:red /tmp/over-1024.png` (or a larger one such as
      2048 × 1536): it produces status `encoded 1025 × 10 lossless` (no rejection), a
      `.jxl` download, and the page stays responsive while the worker runs. Decoding a
      `.jxl` larger than 1024 × 1024 also succeeds with no "too large" error.
- [ ] C8. Dropping a non-image/non-JXL file (e.g. `testdata/gradient.ppm`) produces
      `the browser could not decode this image` (or another exact error from 5.3), no
      download button, and the next valid file still works.
- [ ] C9. **Worker isolation:** with DevTools open, Network shows `codec.wasm` requested by the
      worker (not the main document) on the first conversion; `surface.wasm` is the only wasm
      loaded by the page script; `site.js` contains no `blxl_decode`/`blxl_encode` call;
      `codec-worker.js` contains both calls. `window.__bloodHost.ui.exports` has
      `site_set_result`/`site_take_action` but **not** `blxl_decode`/`blxl_encode`.
- [ ] C10. **Responsiveness:** choose `testdata/jxl-rs/has_permutation.jxl` (2143 × 1050, 16-bit)
      or a large image; the status changes to `converting…` immediately and the page remains
      scrollable and interactive before the result appears. No main-thread codec call appears
      in a Performance profile; no long task attributable to conversion on the main thread.
- [ ] C11. **Timing boundary:** in `site/codec-worker.js`, `t0 = performance.now()` is
      immediately before the reported `codec.blxl_decode`/`codec.blxl_encode` call and
      `t1 = performance.now()` immediately after it (the final call if a size probe was
      needed); `elapsedMs = t1 - t0`. The displayed `Time` equals
      `format_ms(round(elapsedMs * 10))` and is not the wall-clock time from file selection.
      Optional verification: temporarily insert a 500 ms delay before `t0` (or after `t1`) in
      a local copy; the status takes ~500 ms longer to appear but the displayed `Time` is
      unchanged.
- [ ] C12. While a conversion is running, choosing another file/sample is ignored (no
      overlapping jobs, no stale result overwrites the newer one).
- [ ] C13. The status line changes are announced to assistive technology (if
      `host.announce` is wired) and every state has a text message, not colour alone.
- [ ] C14. No user file bytes are sent over the network: DevTools Network shows no request
      whose body contains the selected file; the only requests are the static site assets.

### D. Standards, copy and evidence

- [ ] D1. Every number on the page matches this spec and its named source; the corpus table
      includes all 7 differing files with exact values; benchmarks include all 4 rows and the
      pre-optimization caveat.
- [ ] D2. VarDCT lossy encoding is explicitly marked not implemented; no copy claims it
      works; the encoder band says `lossless modular` only.
- [ ] D3. Cleanroom band states ISO/IEC 18181, Blood 0.0.22, jxl-rs BSD-3-Clause and libjxl
      v0.13.0 as output oracle, and links to the five URLs in 4.8/4.10.
- [ ] D4. No text, code, CSS, font or asset is copied from `https://blood-lang.org`; the
      site uses only `ui.Theme.dark()`, `ui.tokens` and `ui.kit` `.Dark` components.

### E. Reviewer quick pass (in Chrome)

1. `cd site/dist && python3 -m http.server 8765 --bind 127.0.0.1`, open
   `http://127.0.0.1:8765`.
2. Set viewport 780 × 900: confirm B2/B3/B4. Set 1280 × 900: confirm two-column bands.
3. Click `gradient_lossless.jxl`: confirm C1/C3/C9; download and open the PNG.
4. Run `convert -size 64x48 gradient:black-white /tmp/blxl-sample.png`, choose it: confirm
   C6; download `.jxl`, feed it back: confirm round-trip.
5. Run `convert -size 1025x10 xc:red /tmp/too-wide.png`, choose it: confirm C7.
6. Choose `testdata/jxl-rs/has_permutation.jxl`: confirm C10; check DevTools Sources/Network
   for C9/C11/C14.
7. Press Tab through the page: confirm B5; switch the three interface tabs; open footer links.
8. Verify A1–A7 from the command line.

---

## Open questions for kyza

Decisions (resolved by the parent, 2026-12-24):

1. No size limits in the website converter: both the encoder and the decoder accept any
   image size the browser can decode / the wasm memory can hold. The 1024 × 1024 encode
   limit and the "too large" decode path are removed — this is a test to see how far the
   codec can be pushed.
2. Yes — include `testdata/jxl-rs/has_permutation.jxl` (2143 × 1050, 2295 B) as a fourth
   bundled sample button, since it is tiny and makes the worker's `converting…` state visible.
   (Section 5.5/A6 therefore lists four samples.)
3. The hero build block shows the full exact build + serve command sequence (all lines), not
   just `blood run site.main`.
4. The repository is intentionally private (`Kyza/blxl`); there is no deploy until it becomes
   public. The workflow's `deploy` job is skipped while
   `github.event.repository.private == true` and deploys to GitHub Pages on `trunk` pushes
   once the repository is public and Pages is enabled with Source = GitHub Actions.
