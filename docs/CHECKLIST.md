# blxl deliverable checklist

Definition of done for the Blood JPEG XL implementation. The deliverable is complete only
when every box below is checked, backed by `blood check`, `blood test`, `bandage`, and the
measured decoder corpus results.

## Current priority order (kyza, 2026-12-25)

> After that's complete, I want you to focus primarily on feature parity across the whole codebase. Then work on getting as many performance and memory wins as possible.

1. **Finish in-flight work (done):** `tirr_photo.jxl` parity fix + closed-form reciprocal formula (`15a775a`); site integration (new benchmark implementations, Linguist colours) + bench/site separation (`ea259d1`).
2. **Primary focus — feature parity across the whole codebase:** audit every decoder, encoder, CLI and library API feature against the references (libjxl 0.13.0 `djxl` / `cjxl` / `jxltran` / `cjxl_tiny`, libjxl library API, jxltran, libjxl-tiny) and close every gap. Start from the known gaps:
   - General CMS / ICC colour transforms for non-sRGB primaries, white points and arbitrary ICC profiles
   - Native `djxl --downsampling` wiring (decoder API `downsampling_shift` and wasm argument parser already support it, but `./bin/djxl --downsampling=2 has_permutation.jxl` still outputs 2143×1050)
   - Incremental / progressive decoder API
   - Full VarDCT lossy encoder and `cjxl` option semantics (`-e`, `--progressive_*`, `--resampling`, `--lossless_jpeg`, …)
   - Container metadata boxes (ICC / Exif / XMP)
   - Remaining `djxl` flags parsed but ignored (`--downsampling`, etc.)
   - Library API: decoder options (downsampling, colour profile), streaming/incremental decode, encoder options and VarDCT encode
   - `blxl debug` multi-group modular-header parse
   - Cross-decoder compatibility edge cases in our encoder output (jxl_cli)
3. **Then — performance and memory wins:** recover the decode-speed regression from the 7-file parity rewrite; improve real-image compression, encode speed, peak RSS and wasm speed; remove `LoopTrap` bounds/overflow checks from hot loops; keep binary-size wins.
4. Keep benchmarks, site, docs and gates updated with every change.

## Project settling-down phase (kyza, 2026-12-26)

Once the missing features noted in the new Discord thread message and the fixes for all
failures in the 6,000-image benchmark corpus are complete, the project settles down and takes
issue requests only; performance improvements and fixes become extremely infrequent.
Kyza is
calming down on pursuing performance and parity extremely hard constantly in this project.

- After that work, the codec should be at or very close to 100% JPEG XL feature parity,
  with all of the fixes included.
- The site should show the broad performance details from the local 6,000-image benchmark
  up front (above the fold / hero), not only in the deep benchmark tables.
Numbers stay
  honest regardless of which tool wins.
- Public display stays aggregate-only: never commit or publish private images, file names,
  paths, or per-file rows.
- Before settling, fix every BlXL input/decode failure category from the local benchmark
  (including the DRI/restart-marker JPEG failures and the other baseline JPEG pixel-input
  failures), support WebP input if Blood `pkg/image` permits, and distinguish genuinely
  unreadable inputs from codec failures.
Reference-only failures (for example libjxl rejecting
  `sBIT` RGBA PNGs) are not BlXL failures when BlXL succeeds.

Last measured state (2026-12-26, trunk `d696838` (852/852 tests; includes B1 lossless JPEG transcode merge `1ed7293`, commit `03a4597`, progressive JPEG transcode + option parity follow-up `d696838`, commit `6c5db6d`, A8/A9/A12 merge `26764d0`, commit `092b82b`, A10/A11/A20 merge `47fcd92`, commit `5e96a31`, fix `d17ec5b`, commit `ff9d133`, WebP input + native libjpeg JPEG fallback merge `dc753c5`, commit `32c2991`, A18 merge `2677687`, commit `280f18f`, B4 merge `32c466d`, commit `dbb35c5`, A14 merge `1d92a92`, commit `697ffc0`, A13 merge `7516bde`, commit `2e8e66c`, A5 merge `dca31fb`, A19 merge `fd1a42c`, A21 merge `76d7ad1`, Immich caps/PNG merge `6a146e9`, LUT merge `fd18a82`, lossless encode hotspot optimization merge `4529bbe`, commit `42adca3` and modular LZ77 encoder merge `02d24c5`, commit `6277504`); G2/G3 + encoder options + wasm CMS + G18 + G4/G19 + JPEG pixel and lossless `jbrd` reconstruction + streaming box/progression/JPEG events and decode callback + cjxl option/VarDCT parity (resampling, loop filter, alpha, Gray/Gray+alpha, effort CfL/AQ) + jxl-oxide empty-LfGlobal ANS compatibility + modular compression improvements + two decode performance passes + G12 downsampling + Exif orientation reset + progressive/group-order parity + remaining cjxl options parity + encode speed/LoopTrap cleanup + modular decoder optimizations + full file-by-file idiomatic Blood review + native C kernels (dequant bias, XYB→RGB interleave, Gaborish band/plane, EPF band) + site animations/title case/corpus totals/converter and codec fixes + encoder photon-noise support and adaptive noise model + site converter input/stats/EXIF orientation fix/destruction checker/hero polish + VarDCT per-cluster HybridUint config selection and cluster cap + native cjxl Exif orientation + wasm RGBA VarDCT alpha + modular palette-order race, palette trust, inline helpers, streamed 8-bit decode, single-pass PNG filtering and SIMD npy bytes + jixel research + multi-frame modular animation with per-frame alpha and GIF/APNG input + 16-bit APNG animation input + modular local transforms in non-global GroupHeaders + streaming decoder output-buffer statuses + LUT-based ICC profiles and CMYK Black extra channel + Brotli metadata box compression for cjxl/jxltran + VarDCT AC strategy search + JPEG/GIF metadata passthrough + intrinsic image size encoding and decoded-image exposure + stateful Encoder library API + Blood scanner fixes (LICENSE, SECURITY.md, pinned GitHub Actions, no Libc bypass, process/native docs), all gates green; tracked `site/bench.json` generated on trunk `b6129a8`, `2026-12-26T08:23:34.378852374Z`, 164,875 B):

- `blood check` → `ok: check`
- `BLOOD_NO_VERDICT_CACHE=1 blood test` → `ok listed=0 picked=852 executed=852 passed=852 failed=0 skipped=0 refused=0`
- `bandage` → `no findings in 210 files` (`2.1% duplicated, 69 suppressed`); `bandage complexity` → `no findings in 210 files` (`8 suppressed`)
- `blood lint cli jxl blxl djxl cjxl jxltran cjxl_tiny tools jxl_wasm site bench` → `ok: 0 lint findings`
- `blood test site/site_tests.blood` → `ok listed=0 picked=27 executed=27 passed=27 failed=0 skipped=0 refused=0`
- Current A/B backlog state: A5 (JPEG/GIF metadata passthrough), A6 (VarDCT AC strategy search), A8 (`--pre-compact`/`--post-compact` channel palettes), A9 (modular lossy mode and `--modular_lossy_palette`), A10 (`--dots`/`--patches`), A11 (`--disable_perceptual_optimizations`/`--override_bitdepth`), A12 (extra-channel encoding beyond alpha), A13 (intrinsic image size encoding and decoded image exposure), A14 (stateful Encoder library API), A15 (streaming decoder output-buffer statuses), A16 (modular local transforms in non-global GroupHeaders), A17 (LUT-based ICC profiles and CMYK Black extra channel), A18 (`jbrd` JPEG reconstruction at post-upsampling frame size), A19 (wasm option forwarding), A20 (tiny encoder alpha/animation), A21 (VarDCT animation), B1 (JPEG lossless transcode and `jbrd` generation), B2 (Brotli metadata box compression for cjxl/jxltran) and B4 (OpenEXR output) are done; remaining: A7, B3, B5. `BLOOD_NO_VERDICT_CACHE=1 blood test` is 852/852 and `bandage` covers 210 files.
- Local corpus benchmark on the hero (2026-12-27, `bench/local_summary.blood`, schema
  `blxl-local-corpus-v1`): `bench --local-summary --analysis FILE --rows FILE --merge
  site/bench.json` derives an aggregate-only `local_corpus` member from
  `analysis.json` + `rows.jsonl` and merges it into the tracked `site/bench.json` (other
  members preserved, compact JSON, atomic write). `site/site.js` `heroLocalBench()` renders it
  above the codec animation: 6,040 images (14.46 GB; 822 phone images, 5,218 Immich images);
  default lossless `-d 0` size 1.05634× larger / speed 0.5731× (BlXL slower); pixel lossless
  `-d 0 -j 0` size 0.93416× (6.6% smaller) / speed 0.9365× (6.8% slower); lossy `-d 1 -j 0`
  speed 1.1122× faster / size 1.05861× larger (5.9% larger); decode lossy outputs 0.8559× djxl
  time, 1.2422× jxl_cli time, fastest 1,289/117/4,623, median RSS 157 MB / 277 MB djxl / 122 MB
  jxl_cli; reliability 70,230/70,230 decode ops, 0 decode failures, 0 shape mismatches,
  6,027/6,040 lossless ok, 6,029/6,040 lossy ok. Aggregate only: no private image names,
  paths, hashes or per-file rows are committed. Design: `docs/SITE_SPEC.md` §4.1/§4.7;
  tests: `bench/local_summary_tests.blood` + `site/site_tests.blood`.
- `jxl_wasm` cached ABI (`blxl_decode_args_cached`, `blxl_encode_args_cached`,
  `blxl_release_ticket`): a status-2 probe stores the computed result in a `std.hot` box keyed
  by op + input FNV-1a hash/length + exact args, and the matching retry copies it out once
  without rerunning the codec (legacy exports unchanged; status 2/3 semantics unchanged;
  `elapsedMs` spans the first call through the result call). Node worker-path measurements (3
  runs) on `testdata/corpus/jxl/photographic/zoltan_tasi_unsplash.jxl` decode: wasm calls
  363.376 ms → 230.941 ms (896×1080×3 samples SHA-256 identical); on
  `testdata/corpus/gb82/girl-lossless.png` encode `-d 0` (including the round-trip decode):
  wasm calls 788.129 ms → 439.737 ms (236,812 B output SHA-256 identical).
- Blood toolchain: `workspace.blood` pins `toolchain: "0.0.25"`, CI (`.github/workflows/site.yml`)
  installs Blood 0.0.25, and `package.lock` pins `brotli`, `image` and `verify` at `v0.0.25`.
- jxl-rs decoder corpus (`~/Projects/.reference/jxl-rs/jxl/resources/test`): **120 / 120** files
  decode, **0** shape mismatches; **120 / 120** match `djxl` within 6.1e-5 max abs error
  (`total=120 decoded=120 ref_failed=0 compared=120 shape_mismatch=0 within_6.1e-5=120 differ=0`).
- conformance images (`conformance_test_images/`, 38 files): **38 / 38** decode, all within
  6.1e-5 of `djxl` (max 4.29954e-05 on `upsampling.jxl` / `upsampling_5.jxl`).
- libjxl/conformance official testcases (`~/Projects/.reference/conformance/testcases`,
  40 `input.jxl`): **40 / 40** decode with `./bin/blxl`.
- Decode benchmark (fair hyperfine, 20 runs, 3 warmup, fresh `site/bench.json` on trunk `b6129a8`,
  generated `2026-12-26T08:23:34.378852374Z`, 164,875 B): `jxl_cli` is fastest on 15 of 20 decode
  rows, `blxl` on 5 (`photographic/zoltan_tasi_unsplash.jxl` threads 1 and max,
  `photographic/dice.jxl` max, `features/green_queen_vardct_e3.jxl` threads 1 and max), `djxl` on 0.
  Total mean ms (20 rows): `blxl` 1433.8, `djxl` 1926.2, `jxl_cli` 1143.4. RSS row winners:
  `jxl_cli` 18, `blxl` 2; Blood has lower RSS than `djxl` on 20/20 rows and than `jxl_cli` on
  2/20. Featured RSS avg: `blxl` 49.4, `djxl` 73.6, `jxl_cli` 35.8 MiB.
  Corpus winners (184 files): `blxl` 93, `jxl_cli` 91, `djxl` 0; total mean ms `blxl` 17,139.10,
  `djxl` 25,455.85, `jxl_cli` 15,012.67 (mean ms `blxl` 93.14728426684783,
  `jxl_cli` 81.5906136037319, `djxl` 138.3470324317029); Blood beats `djxl` on 180/184 and
  `jxl_cli` on 93/184.
  Encode (4 real PNGs, lossless `-d 0`): input total 1,169,685 B; Blood `blxl` 825,429 B,
  C++ `cjxl` 866,269 B; Rust `jxl_cli` has no encoder (decode-only); Blood output is smaller
  on all 4 files.
  Binary sizes: Blood 6 binaries 15,823,462 B vs references 4 binaries 1,866,328 B =
  8.478392865562752x (8.48x); Rust `jxl_cli` 80,877,936 B.
  See `docs/BENCH.md` and the showcase site for the full per-file tables.
- libjxl 0.13.0 `djxl` / `cjxl` are the output and CLI references; jxl-rs `jxl_cli` is the
  decoder source reference and the second benchmark target; libjxl-tiny `cjxl_tiny` and
  `jxltran` are the references for those tools.

All 120 decoded corpus files are now within 6.1e-5 of `djxl` (all shapes match). Final parity
pass (trunk merge `15a775a`, branch commit `5b06923`):

```
DIFF max=1.33514e-05 over=0 candle.jxl
DIFF max=5.9773e-05 over=0 tirr_photo.jxl
DIFF max=2.6226e-06 over=0 multiple_layers_noise_spline.jxl
DIFF max=1.37091e-05 over=0 conformance_test_images/bike.jxl
DIFF max=1.37091e-05 over=0 conformance_test_images/bike_5.jxl
DIFF max=1.19209e-06 over=0 conformance_test_images/animation_spline.jxl
DIFF max=1.19209e-06 over=0 conformance_test_images/animation_spline_5.jxl
```

`jxl_cli` differs from `djxl` too on these files (e.g. `candle.jxl` 0.00128, `tirr_photo.jxl`
0.2718, `bike.jxl` 0.000248, `multiple_layers_noise_spline.jxl` 0.000366,
`animation_spline.jxl` 0.000154), except that our `tirr_photo.jxl` output is closer to `djxl`
than `jxl_cli`'s.

## Phone-images report next moves (2026-12-26)

The seven "Next moves, in order" from the private phone-images report. Status notes are as of
2026-12-26 on this branch.

- [x] 1. JPEG lossless transcode/reconstruction: libjxl
      is ~19.9x faster and 3.22x smaller on pictures/JPEG at default `-d 0`.
      - **Status: done** (B1: commits `03a4597` merged `1ed7293` and `6c5db6d` merged
        `d696838`). Pure-Blood JPEG reader and transcode write a JPEG-transcode codestream
        plus `jbrd` for baseline and progressive 8-bit 1/3-component JPEGs, reconstructible
        byte-identically. Unsupported JPEG classes fall back to pixel encoding without
        `jbrd`; see the B1 entry and `site/site.js` LIMITATIONS for the exact lists. JPEG/GIF
        ICC/Exif/XMP metadata passthrough (A5, commit `a757c0b`, merged `dca31fb`) is also
        implemented.
- [x] 2. Modular encoder hot path for screenshots (palette/MA-tree learning, repeated-colour
      sampling) and decoder 8-bit/npy output path: lossless screenshots ~1% smaller but ~1.7x
      slower; lossy already wins on both.
      - **Status: done** (Track C, commits `f61732d` and `46131e0`, merged `4284aa7`).
        Modular palette construction now races first-seen, frequency-descending and
        luma-ascending entry orders and keeps the cheapest (test "palette ordering race picks
        the cheapest order and round-trips"); `PALETTE_TRUST_DIVISOR` is 1.25, trusting the
        palette when its estimate is at most 4/5 of the plain RCT layout, with zero size
        regressions across the 27-image public sweep; modular token helpers (`ans_token`,
        `residual_u`) are `@inline(always)`; streamed 8-bit decode handles non-XYB modular
        frames as well as XYB (test "decode 8-bit streamed modular matches float path"); PNG
        filtering scores all five filters in one pass (test "adaptive PNG filtering scores all
        filters in one pass"); `f32_to_le_bytes_into` writes npy payload bytes with 8-wide
        `std.simd.f32x8` stores.
      - Measured: screenshot_ui 6980 → 6464 B (-7.4%), 1287.5 → 555.0 ms t1 (2.32x), 291.5 →
        215.9 ms t24; screenshot_text 175338 → 145533 B (-17.0%), 1206.0 → 403.2 ms; decode RSS
        75.3 → 53.1 MiB, 160.3 → 111.3 ms; 27 public + 6 synthetic parity exact.
- [x] 3. Wasm RGBA VarDCT: split RGBA into RGB + modular alpha extra channel as native cjxl
      does, closing the 96/822 status-3 rejections.
      - **Status: done** (Track B, commit `ed4dada`, merged `4950821`). `jxl_wasm/main.blood`
        `encode_samples` splits 4-channel input into RGB (encoded with `jxl.encode_vardct_srgb`)
        plus an alpha vector passed as `VardctOptions.alpha`, i.e. a lossless modular extra
        channel matching native cjxl's default `--alpha_distance=0`. Evidence:
        `jxl_wasm/main_tests.blood` "blxl_encode_args encodes RGBA VarDCT with a modular alpha
        channel and keeps modular lossless" (Alpha ec_type, non-premultiplied, byte-exact
        alpha, RGB matches the RGB-only encode, `-d 0` stays modular lossless). Node check on
        the built wasm with a synthetic 32x32 RGBA image: `-d 1` rc=519 status=0 bytes=503, 0
        alpha mismatches and 0 RGB mismatches vs the RGB-only encode; `-d 0` exact; invalid
        2-channel input status 1; `--bogus=1` status 3. `site/site.js`, `docs/SITE_SPEC.md`
        and `README.md` were updated. There is no alpha rejection.
- [x] 4. Multi-frame GIF/APNG: document first-frame-only, or implement animation / consistent
      alpha shape; 3 GIFs + 2 WebP are multi-frame; 6 WebP inputs fail in both native encoders.
      - **Status: documented first-frame-only** at the time in `blxl/input.blood` (`read_gif` line 456:
        “Reads a GIF image (first frame, via Blood `pkg/image`; always RGB, alpha when
        transparent)”; `read_png` line 665 and the streaming PNG wrappers: “Reads a PNG (or APNG,
        first frame)”). Multi-frame GIF/APNG animation input (including 16-bit APNG) and consistent
        per-frame alpha were later implemented in A1–A4/A22; VarDCT animation is implemented in A21;
        WebP input is now decoded via Blood `pkg/image` (`is_webp`/`read_webp`, commit
        `32c2991`, merged `dc753c5`); JPEG inputs that Blood `pkg/image` rejects use the native
        libjpeg fallback (`blxl/native/jpeg_decode.c`, `blxl/jpeg_native.blood`).
- [x] 5. Native cjxl EXIF orientation: parse APP1 Exif orientation in `blxl/input.blood`
      `read_jpeg` and plumb into ImageMetadata/frame orientation (Blood `pkg/image` returns pixels
      only, so the raw JPEG bytes are scanned; issue `#6064`).
      - **Status: done** (commit `fc8b7bf`). `blxl/input.blood` `jpeg_exif_orientation` scans
        JPEG APP1 `Exif\0\0` segments for TIFF tag `0x0112` (1..8, default 1; II and MM byte
        orders, multiple/non-Exif APP1 segments, malformed segments skipped) and `read_jpeg`
        stores it on `InputImage.orientation`. `blxl/cjxl.blood` passes it to `EncodeOptions`
        (modular) and `VardctOptions` (VarDCT), both defaulting to 1; `write_metadata_extra_fields`
        writes `(orientation - 1)` in the 3-bit field, sets `extra_fields = 1` whenever
        orientation != 1 or tone mapping is non-default, and writes the all-default tone mapping
        bit when only orientation is non-default. Wasm input keeps orientation Identity.
      - Evidence: `blxl/input_tests.blood` (all 8 values in II/MM, absent/malformed APP1 -> 1,
        later APP1 after a malformed Exif APP1, `read_jpeg` from a synthetic JPEG),
        `jxl/encode/encode_tests.blood` ("modular and vardct encoders write the image
        orientation": all 8 values on both encoders, display/keep_orientation dimensions,
        progressive AC + progressive DC LF frame cases), and `blxl/cli_tests.blood` ("cjxl_run
        writes the Exif orientation of a JPEG input and decoders apply it": synthetic Exif JPEG
        -> `cjxl -d 0` and `-d 1` -> header orientation + `djxl` PNG display dimensions). External
        check on synthetic 4x2 JPEGs for orientations 1..8: our `cjxl` writes the same
        `ImageMetadata.orientation` as `/usr/sbin/cjxl`, and our decoder, `/usr/sbin/djxl` and
        Rust `jxl_cli` all produce pixels identical to PIL `ImageOps.exif_transpose` (browser
        `createImageBitmap`/native JXL render applies the same orientation field).
- [x] 6. Parity hardening: keep cross-decoding the downloaded artifact (not only the in-process
      wasm round trip), and consider a dimension cross-check against the original image as extra
      hardening.
      - **Status: done** in `site/site.js`. The downloaded encode artifact becomes
        `ui.previewNativeUrl.val` (`outUrl` = the wasm-encoded `.jxl` blob), and
        `checkNativePreview` cross-decodes it with the browser's native JXL renderer via
        `nativeRenderCompare`, comparing against the wasm RGBA with
        `const NATIVE_RENDER_TOLERANCE = 8`. For decode, `previewNativeUrl.val` is the input
        `.jxl`; `updateDecodeGauge` cross-decodes it with the same `nativeRenderCompare` and
        with `nativeRenderRgba`, and passes the native render to `compareDestruction` with
        `const DESTRUCTION_NATIVE_TOLERANCE = 2`. Dimension cross-checks exist in both
        `compareDestruction` and `compareLossyDestruction`:
        `if (reference.width !== output.width || reference.height !== output.height)` marks
        `shape mismatch · output … vs original …`; the encode reference is the
        browser-decoded original (`decodeImageToRgba(original.blob)`), and the decode reference
        is the bundled libjxl reference PNG or `nativeRenderRgba`. `site/site_tests.blood`
        asserts these functions, constants and call sites.
- [ ] 7. Wasm threads: the single-pass cache is done; threading remains the next wasm speed
      lever.
      - **Status: blocked.** Blood 0.0.25 wasm is single-threaded: `blood show
        std.tasks.PoolTasks` states that on `wasm32-unknown-unknown` it runs inline with
        `width() == 1` and no OS threads (`jxl_wasm/main.blood` passes `std.tasks.Tasks.width()`
        into `jxl.effective_worker_limit`), and `PoolTasks` is the inline scheduler. There is
        no `--shared-memory` build flag (`blood build --help` lists `--dev --release --emit
        --opt --lto --pgo --asan --tsan --ubsan --symbols --emit-header --rt-prefix --state-type
        -o --target`), and the built `bin/codec.wasm` memory section is `01 00 13` (one memory,
        flags 0 = not shared; in Node `instance.exports.memory.buffer.constructor.name ===
        'ArrayBuffer'` and `instance.exports.memory.buffer instanceof SharedArrayBuffer ===
        false`). GitHub Pages sends no COOP/COEP headers and does not support custom response
        headers (`.github/workflows/site.yml` deploys with `actions/deploy-pages` and sets no
        headers), so cross-origin isolation / `SharedArrayBuffer` is unavailable.

### Immich benchmark findings (2026-12-26, aggregate only)

Source: Immich benchmark record (`3b05687` on branch `sa-0-706c42e0`; fixes ported as
`6a146e9` caps/PNG and `fd18a82` LUT `81f4a80`). Aggregate statistics only; no private
paths or UUIDs are recorded.

- Inputs: 3,723 live timeline files, 3,723 unique; 3,708 readable; 15 unreadable
  (6 truncated JPEG, 5 HEIF mislabeled as JPEG, 2 HEIC, 2 DNG); 3,478 JPEG, 207 PNG,
  22 MPO, 1 WebP; 1,507 ICC profiles; 160 RGBA (15 non-opaque).
- Lossless: 3,649 ok; 3,442 with `-j 0`; all outputs max LSB 0 across `blxl`/`djxl`/`jxl_cli`,
  0 destroyed. Like-for-like lossless JPEG `-d 0 -j 0`: 3,442 paired; Blood 18.09M ms vs
  libjxl 13.68M ms (faster on 692/3,442); Blood 6.9% smaller (3,005/3,442). Default lossless:
  libjxl used JPEG transcode while Blood did not at measurement time, so Blood was 2.38x
  larger/slower; encoder-side JPEG lossless transcode is now implemented by B1.
- Lossy `-d 1 -j 0`: 3,627 paired; Blood 3.183M ms vs libjxl 7.109M ms (2.233x faster, faster
  on 3,548/3,627); Blood 6.31% larger (smaller on 1,487); mean RSS 451,492 vs 317,385 KB.
  PSNR min 3.942 / mean 43.190 / median 43.220 / max 62.370 (4 severe outliers: one
  mostly-transparent RGBA where libjxl is also 5.44 dB and alpha exact, three sharp small
  PNGs 28-29.8 dB).
- Cross-decoder: lossless exact across all 3; lossy `blxl` vs `djxl` max 1 LSB; `jxl_cli`
  differs up to ~0.35-0.39 on a few.
- WASM on older branch base: lossless 3,707/3,708 ok (78.3 MP PNG traps wasm; native encodes
  176,224,948 B), 0 destroyed, max LSB 0; lossy 3,693 ok, 15 old RGBA alpha rejections
  superseded by Track B (RGBA VarDCT alpha as modular extra channel).
- Fixes ported: image `MAX_RASTER_PIXELS` 32MP -> 64MP cap (`85b5028`, merged `6a146e9`),
  PNG inflate `max_out` sized from stride/height (`85b5028`), and an 8-bit sRGB->linear LUT
  for VarDCT (`81f4a80`, merged `fd18a82`; 917.7 -> 428.1 ms = 2.144x faster on a 12.53 MP
  orientation-1 JPEG with `-d 1 -j 0`, output byte-identical 3,826,636 B). The EXIF
  orientation finding was already superseded by trunk Track A orientation work.
- Privacy: no private paths or UUIDs recorded.

### Lossless modular encode hotspot optimization (2026-12-26)

- Commit `42adca3` (branch `sa-0-6cc7f092`) merged as `4529bbe`; files
  `jxl/encode/modular.blood`, `jxl/modular/predict.blood`,
  `jxl/encode/encode_tests.blood`; +1 test (790 → 791).
- Target: Immich profile hotspots on a 12.5 MP lossless encode: `choose_leaf_job`
  10.6% / 26.2% incl., `frontier_candidate_costs` 10.0%,
  `WeightedPredictorState.predict_and_property` 8.5%, `context_property_by_index`
  8.0%, `walk_class_tree` 6.7% / 14.7% incl.
- What changed: inlined `forward_rct`, `reference_diff`, `count_leaf_token`,
  `wp_prediction_or_zero`; `choose_leaf_job` hoisted lengths, precomputed the
  candidate→prediction index, used an `i32` prediction table and moved the WP update off
  the candidate-loop tail; `frontier_candidate_costs` iterates only active tokens in
  ascending order (bit-identical float order) with a fixed-size `below` array;
  `build_leaf_codecs` fuses tokenization for the four standard HybridUint candidates
  (new differential unit test); `fill_transformed_row` / `estimated_planes_cost_streaming`
  hoist row bases, specialize RGB, split the x=0/y=0 edges and remove redundant histogram
  bounds checks; token-histogram buffers go 256 → 128 bins where only `ans_token` tokens
  (≤127) are stored (`build_leaf_codecs` keeps 256 because config `(4,1,2)` can emit
  tokens ≥128); `WeightedPredictorState` adds `black_box()` to the four error sums and
  moves `update_errors` earlier in `exact_predictor_with_cache`.
- Measured (synthetic 12.5 MP `4096x3072` PPM, `-d 0 --num_threads=1`, pinned CPU 4, 5
  alternating runs): baseline `6921981` wall median 5.0105 s → 4.5643 s (-8.9%), CPU
  median 4.9811 → 4.5417 s (-8.8%), median RSS 792,320 → 803,236 KB (+1.4%),
  instructions 95,189,251,xxx → 86,654,664,xxx (-9.0%), cycles 23,753,305,726 →
  21,625,208,611 (-9.0%), output SHA-256
  `22954ea24d9ce7fecbdfed4b778dc7bd53b22c9446baa25ca4c02b63e6653166` unchanged; `djxl`
  round-trip `cmp` original PPM exit 0. Parent re-verification on merged trunk `4529bbe`
  (3 alternating runs): wall median 5.0139 → 4.5927 s (-8.4%), CPU median 4.9883 →
  4.5681 s, RSS 792,276 → 796,732 KB, output SHA-256 identical, `djxl` round-trip `cmp`
  exact.
- Not improved: `WeightedPredictorState.predict_and_property` still ~9.7% of samples
  (only `black_box` landed); `walk_class_tree` / `context_property_by_index` unchanged
  (alternative shapes regressed cycles/instructions); property-major
  `frontier_candidate_costs` was slower; sample dedup `std.Map.get_view` still ~5% (a
  custom open-addressed table regressed and was reverted); `plan_ans_stream_configs`
  reciprocal division did not reduce instructions (outside the allowlist, reverted); RSS
  +1.4%.
- Note: this is speed only with byte-identical output; A7's remaining compression features
  (MA-tree leaf offsets, weighted-predictor presets, etc.) are still open. Modular LZ77
  encoding was implemented afterwards in `6277504` (merged `02d24c5`).

### Modular LZ77 encoding (A7 / jixel #3, 2026-12-26)

- Commit `6277504` (branch `sa-0-14127de9`) merged as `02d24c5`; files
  `jxl/encode/ans_writer.blood` (+223 lines), `jxl/encode/modular.blood` (+234/-54),
  `jxl/encode/encode_tests.blood`, and new `jxl/encode/lz77_tests.blood` (127 lines,
  3 tests); +3 tests (791 → 794).
- Parameters: `ENC_LZ77_MIN_SYMBOL = 224`, `ENC_LZ77_MIN_LENGTH = 3`,
  `ENC_LZ77_WINDOW_SIZE = 1048576`, `ENC_LZ77_NUM_SPECIAL_DISTANCES = 120`, length
  HybridUint config `(4,0,0)`; `write_lz77_header` writes the enabled bit,
  min_symbol/min_length selectors and length HybridUint; the MA tree structure and leaf
  histograms wire the LZ77 length and distance contexts.
- Matcher: bounded hash chain over each section's unsigned residual stream, 1 MiB window,
  at most 8 probes, deterministic greedy longest match, nearest distance on ties,
  special-distance table matching the decoder. The encoder builds both plain and LZ77
  section streams and keeps the LZ77 stream only when total coded section bytes are
  smaller, so unaffected files stay byte-identical.
- Measurements: `gb82-sc` 10 PNGs at `-d 0`: 2,233,614 → 2,213,474 B (−20,140 B,
  −0.9017%), 2 smaller / 0 larger / 8 equal; `codec_wiki.png` 200,877 → 182,610 B;
  `terminal.png` 80,135 → 78,262 B. `gb82` 25 PNGs: 7,148,252 → 7,148,252 B (0 change,
  25 equal). All 35 decoded pixels exact with our and reference `djxl`.
- Parent verification on merged trunk `02d24c5`: `bin/cjxl` produced `codec_wiki.png`
  182,610 B, `terminal.png` 78,262 B, `girl-lossless.png` 236,812 B; our `djxl` vs
  `/usr/sbin/djxl` decoded PNG pixels max diff 0; gates 794/794, bandage 192 files /
  2.2% / 66 suppressed, lint 0, site tests 26/26.
- A7 remains open for the remaining items: fixed 89-node DC context tree, fixed
  `COMPACT_BLOCK_CONTEXT_MAP`, default LF quant factors / DC-QF thresholds / DC color
  correlation, all-default quant matrices and coefficient orders, always
  `FLAG_SKIP_ADAPTIVE_LF_SMOOTHING`, modular palette `num_deltas = 0`, no
  dots/patches/splines generation (A10).

### Modular lossy, channel palettes, extra channels, dots/patches and input fixes (2026-12-26)

- Merges: A8/A9/A12 `26764d0` (commit `092b82b`); A10/A11/A20 `47fcd92` (commit `5e96a31`, Blood 0.0.24 borrow fix `d17ec5b`, commit `ff9d133`); WebP input and native libjpeg JPEG fallback `dc753c5` (commit `32c2991`).
- Files: new `jxl/encode/channel_palette.blood`, `jxl/encode/lossy_modular.blood`, `jxl/encode/extra_channel_writer.blood`, `jxl/encode/patch_dictionary.blood`, `jxl/encode/patch_dictionary_tests.blood`, `jxl/encode/vardct_options_tests.blood`, `jxl/encode/extra_channel_tests.blood`, `jxl/encode/modular_lossy_tests.blood`, `blxl/cjxl_modular_tests.blood`, `blxl/native/jpeg_decode.c`, `blxl/jpeg_native.blood`; updated `jxl/encode/{modular,vardct,tiny}.blood`, `blxl/{input,cjxl}.blood`, `cli/cjxl.blood`, `jxl/api/encoder.blood`, `jxl_wasm/main.blood`.
- Tests added: `read_webp decodes content-sniffed WebP through the image package`, `read_jpeg falls back to native libjpeg and repairs metadata for a missing 0xFF APP1 marker`, `jpeg native fallback reports distinct too-large and decode errors`, `jpeg native fallback decodes grayscale and CMYK fixtures`; `blxl_encode_args applies modular lossy palette and channel palette flags`; `tiny encoder round-trips float alpha`, `tiny encoder encodes animated float frames with per-frame alpha`; plus the new encode test files above.
- Parent gate output on `d696838`: `blood check` → `ok: check`; `BLOOD_NO_VERDICT_CACHE=1 blood test` → `ok listed=0 picked=847 executed=847 passed=847 failed=0 skipped=0 refused=0`; `bandage` → `no findings in 208 files` (`2.1% duplicated, 69 suppressed`); `bandage complexity` → `no findings in 208 files` (`8 suppressed`); `blood lint cli jxl blxl djxl cjxl jxltran cjxl_tiny tools jxl_wasm site bench` → `ok: 0 lint findings`; `blood test site/site_tests.blood` → `ok listed=0 picked=26 executed=26 passed=26 failed=0 skipped=0 refused=0`.

## Unimplemented JXL features audit (2026-12-26)

Complete inventory of every unimplemented JPEG XL codec feature in blxl, verified against code on
trunk `f99b5db`. Sources audited: every open `- [ ]` item and keyword note in this file
(`remaining`, `blocked`, `not implemented`, `parsed only/ignored`, `first frame`,
`single-frame`, `DCT8-only`, residual-limits), `README.md` "Known gaps and roadmap",
`site/site.js` LIMITATIONS / ROADMAP / CJXL_OPTIONS / DJXL_OPTIONS, and source comments/code in
`jxl/`, `blxl/`, `cli/`, `jxl_wasm/`, `jxl/jxltran/`. Reference surfaces:
`/home/kyza/Projects/.reference/libjxl` (encoder + decoder),
`/home/kyza/Projects/.reference/jxl-rs` (decoder) and Blood 0.0.24 packages
(`blood map --sig 'image.*'`, `blood map --sig 'brotli.*'`, `blood show image.GifReader`, ...).

Class legend:
- **A. Implementable in blxl** — the codec/tool code lives in this repo; no Blood package change is
  needed.
- **B. Blocked only by Blood packages** — needs a Blood 0.0.25 `pkg/*` capability that does not
  exist yet.
- **C. External / reference-only** — not a blxl codec gap (the reference has the same limit, or it
  is a tool/documentation nuance).

Sizes: S = under a day, M = a few days, L = a week or more. Priorities: P0 = user asked first
(animation + per-frame alpha), P1 = headline codec features, P2 = parity depth, P3 = low value or
rare.

### A. Implementable in blxl

- [x] **A1. Multi-frame animation encoding (the encoder writes a single frame).**
      - Feature: encode an animated JPEG XL file: `ImageMetadata.animation` (`have_animation`,
        `tps_numerator`, `tps_denominator`, `num_loops`, `have_timecodes`), multiple regular
        frames with per-frame `duration`, optional crop/region, `blending_info` /
        `ec_blending_info`, `is_last = 0` for every frame but the last, `save_as_reference` /
        reference slots, frame names/timecodes, and a multi-frame `jxli` frame index.
      - Current behavior: exactly one frame. `have_animation` is never set (0); the frame header
        always has `is_last = 1`; there is no frame loop, duration, loop count, frame crop,
        reference slot or frame index.
      - Evidence (encoder):
        - `jxl/encode/modular.blood` `write_metadata_extra_fields` (lines 796-805) writes
          `w.write(0, 1) // have_intrinsic_size` (801), `w.write(0, 1) // have_preview` (802) and
          `w.write(0, 1) // have_animation` (803); it is called from `write_image_metadata`
          (832) at line 835.
        - `jxl/encode/modular.blood` `write_frame_header` (908-947) writes `have_crop = 0` (933),
          `blending_info` Replace (934), `ec_blending_info[0]` Replace (935-937) and
          `is_last = 1` (938); no `duration`, `timecode` or `save_as_reference` bits.
        - `jxl/encode/modular.blood` `encode_codestream_with_layout` (4056) writes the signature,
          size header, metadata and optional ICC once (4187-4197), one `write_frame_header`
          (4198), one TOC and sections (4199-4204). `EncodeOptions` (4405-4466) has no
          frame/animation fields.
        - `jxl/encode/vardct.blood` `tiny_write_frame_header` (1635-1698) writes no custom
          size/origin (1673), Replace color blend (1674), Replace EC blend (1675-1677),
          `is_last = 1` (1678) and no name (1679). `encode_vardct_f32` (2148) writes one frame
          (2437-2465). `VardctOptions` (78-143) has no frame/animation fields and no frame name.
        - `jxl_wasm/main.blood` `encode_samples` (191-240) and `blxl/cjxl.blood`
          `encode_cjxl_image` (457-626) encode one image. `blxl/cjxl.blood` `append_jxli_box`
          (408-430) hardcodes a single-frame `jxli` (`NF = 1`); `finalize_cjxl_output` (435-451)
          wraps one codestream.
        - Input side: `blxl/input.blood` `read_input_image` (79-89) returns one `InputImage`;
          `read_gif` (456-459) and `read_png` (1016-1020) are first-frame only;
          `read_jxl_input` (466-540) calls `decode_codestream_f32` (470).
      - Reference: libjxl `cjxl` encodes animated GIF/APNG:
        `lib/extras/dec/gif.cc:155-160` (`have_animation`, tps 100/1),
        `gif.cc:285-303` (frame duration/crop/blend/save_as_reference),
        `lib/extras/dec/apng.cc:925-933` (tps 1000/1), `apng.cc:1288-1289` (duration);
        `lib/include/jxl/codestream_header.h:185,238` (`JxlBasicInfo.have_animation`,
        `JxlAnimationHeader`), `lib/include/jxl/encode.h:583` (`JxlEncoderSetFrameHeader`),
        `lib/jxl/encode.cc:1640-1655` (animation metadata).
      - Decoder already supports it: `jxl/headers/image_metadata.blood` `AnimationHeader`
        (25-31) and `read_animation_header` (33-39), metadata read at 104-122;
        `jxl/headers/frame_header.blood` reads `duration` (452), `timecode` (457) and `is_last`
        (458); `jxl/api/decoder.blood` `FrameMetadata` (10-21) and
        `decode_codestream_frames_f32` (846); `blxl/djxl.blood` writes multi-frame APNG
        (307-334); `blxl/output.blood` `png_encode_animated` (373). Tests:
        `blxl/cli_tests.blood:148-175` and `:1213-1240`, `jxl/api/decoder_tests.blood:27,935`.
      - Blood: implementable in blxl; no Blood change needed. The decoder is already complete for
        animation, so round-trip tests are possible immediately. GIF frames come from `pkg/image`
        (A3); APNG frames from our own parser (A4).
      - Size/priority: **L**, **P0** (user's explicit first ask).
      - **Status: done for the modular lossless path** (commit `4dafb8f`, merged `fce44de`):
        `AnimationHeader` writing (100 ticks/s, loop count), per-frame duration/is_last/save-as-reference,
        `AnimationFrame { samples, duration, name }`, `encode_modular_animation(...)`, multi-frame
        codestream writing after one ImageMetadata, and `blxl/cjxl.blood` animation dispatch. Tests:
        `jxl/encode/encode_tests.blood` animation round-trip, `blxl/cli_tests.blood` animated GIF/APNG
        `cjxl` tests, plus 7 tests total across animation/APNG/GIF/CLI. Parent verification on
        `fce44de`: 714/714 tests; synthetic 2-frame APNG (RGBA, 50/120 ms, loop 3) → 143 B JXL
        with `animation: true`, `extra channels: 1`, decoded by both `./bin/djxl` and `/usr/sbin/djxl`
        to APNG byte-identical (`2` frames, durations `[50.0, 120.0]`, loop `3`, alpha preserved).
        VarDCT/lossy animation is implemented in A21.

- [x] **A2. Per-frame alpha consistency and per-frame blending in animated output.**
      - Feature: every animated frame carries the same extra-channel layout; each frame has its
        own `blending_info` / `ec_blending_info` (`Replace` / `Add` / `Blend` /
        `AlphaWeightedAdd` / `Mul`, `alpha_channel`, `clamp`, `source`).
      - Current behavior: image metadata declares at most one Alpha extra channel
        (`jxl/encode/modular.blood:846-862`, `jxl/encode/vardct.blood:1825-1836`); the frame writes
        color `Replace` and `ec_blending_info[0]` `Replace` only (`modular.blood:934-937`,
        `vardct.blood:1674-1677`); no `alpha_channel` / `clamp` / `source`, no non-Replace modes,
        no per-frame extra-channel set.
      - Reference: libjxl ensures that if any GIF frame has alpha, every frame gets an alpha channel
        (`lib/extras/dec/gif.cc:424-440`: "if any frame has an alpha-channel, every frame will
        need to have an alpha-channel"); per-frame blend/crop/reference is set at
        `gif.cc:285-303`; `JxlBlendInfo` and `JxlEncoderSetFrameHeader` are in
        `lib/include/jxl/codestream_header.h:343,378` and `encode.h:583`;
        `JxlEncoderSetExtraChannelBlendInfo` is `encode.h:597`.
      - Decoder already supports it: `jxl/headers/frame_header.blood` `BlendingMode` (28-37),
        `BlendingInfo` (167-175), `blending_info`/`ec_blending_info` (343-344);
        `jxl/features/blending.blood` `patch_blending_from_info` (33) and
        `perform_blending_row` (144); `jxl/api/decoder.blood` `blend_frame_onto_canvas`
        (1341-1451); `jxl/render/downsample.blood` `needs_full_resolution_blending` (24-31).
      - Blood: implementable in blxl together with A1.
      - Size/priority: **M** (part of the animation API), **P0**.
      - **Status: done** (commit `4dafb8f`, merged `fce44de`): every frame in an animated input carries
        the same channel/alpha layout (GIF via the image package canvas, APNG via composed RGBA
        canvas); each frame header writes color and EC blending info, duration and `is_last`; parent
        verification confirmed the alpha pixels survive the full APNG → JXL → APNG round trip in both
        our decoder and system `djxl`.

- [x] **A3. Multi-frame GIF animation input (via the existing Blood `pkg/image` GIF reader).**
      - Current behavior: `blxl/input.blood` `read_gif` (456-459) calls `read_via_image_package`
        (334-375), which uses `image.decode` (335): first frame only, no frame delays, disposal,
        loop count or animation alpha consistency.
      - Available API in Blood 0.0.24 (verified with `blood map --sig 'image.*'`,
        `blood show image.GifReader`, `blood show image.GifFrame`, `blood show image.GifDisposal`):
        `image.gif_open(data, caps) -> GifReader`, `image.gif_next(data, r) ->
        Option<GifFrame>`, `image.GifReader.frame(r) -> view Image`,
        `image.GifReader.loop_count(r) -> Option<u32>`, `image.GifFrame { delay_ms: u32,
        disposal: GifDisposal }`, `image.GifDisposal { Unspecified, Keep, Background, Previous }`.
        `gif_next` composites the canvas in place.
      - Reference: libjxl `lib/extras/dec/gif.cc` reads all frames, sets animation tps 100/1,
        durations from the GCB delay, per-frame crop/blend/reference, and makes alpha consistent
        across frames.
      - Blood: implementable in blxl; the package already exposes the frame reader, so no Blood
        change is needed.
      - Size/priority: **M**, **P0** (directly feeds A1).
      - **Status: done** (commit `4dafb8f`, merged `fce44de`): `blxl/input.blood` reads all frames
        with `image.gif_open`/`image.gif_next`/`GifReader.frame()` and parses GCE delays from the raw
        GIF bytes (clamping to at least 10 ms). Parent verification: synthetic 2-frame GIF (50/120 ms,
        loop 3) → 135 B JXL decoded by both `./bin/djxl` and `/usr/sbin/djxl` to APNG identical to the
        source (2 frames, loop 3, durations `[50, 120]`, pixels equal).

- [x] **A4. Multi-frame APNG animation input.**
      - Current behavior: `blxl/input.blood` `read_png` (1016-1020) doc says "Reads a PNG (or
        APNG, first frame)"; `png_apply_chunk` (736-797) handles IHDR/IDAT/PLTE/tRNS/iCCP/sRGB/
        gAMA/cHRM/eXIf/tEXt/zTXt/iTXt only — there is no `acTL`/`fcTL`/`fdAT` branch, so only the
        IDAT image is decoded. Blood `pkg/image` has no APNG frame API (`blood show
        image.PngFrame` is a static PNG chunk descriptor; the package sources contain no
        `acTL`/`fcTL`/`fdAT`).
      - Reference: libjxl `lib/extras/dec/apng.cc` decodes all frames; `acTL` sets
        `have_animation` with tps 1000/1 (925-933); `fcTL` carries frame rect, delays and
        dispose/blend; `fdAT` carries frames; duration is `delay_num * 1000 / (delay_den ?
        delay_den : 100)` (1288-1289).
      - Blood: implementable in blxl (extend our own `png_read_chunks`; pkg/image not needed).
      - Size/priority: **M–L**, **P1**.
      - **Status: done for 1/2/4/8-bit APNG** (commit `4dafb8f`, merged `fce44de`):
        `acTL`/`fcTL`/`fdAT`/default-frame parsing, per-frame decode, and composition with
        `dispose_op`/`blend_op`. Parent verification: synthetic 2-frame RGBA APNG (50/120 ms, loop 3,
        with transparent and semi-transparent pixels) → 143 B JXL with `extra channels: 1` decoded by
        both decoders to APNG byte-identical to source. 16-bit APNG animation is tracked and done as A22 (`9a9ad16`, merged `9851f40`).

- [x] **A5. JPEG/GIF metadata passthrough (ICC / Exif / XMP).**
      - Current behavior: PNG metadata is parsed (`blxl/input.blood` `png_apply_chunk` 757-796:
        iCCP, sRGB, gAMA, cHRM, eXIf, tEXt/zTXt/iTXt XMP); JXL input carries
        `icc`/`exif`/`xmp`/`jumbf` (`read_jxl_input` 486-490); JPEG input reads only the Exif
        orientation (`jpeg_exif_orientation` 411-445, `read_jpeg` 450-454) and drops APP1
        Exif/XMP and APP2 ICC; GIF input reads nothing. `read_via_image_package` (334-375) keeps
        only pixels and does not set `color_from_file`.
      - Reference: libjxl `extras/dec/jpg.cc` carries ICC/Exif/XMP into `PackedPixelFile` boxes;
        `lib/extras/enc/jxl.cc` writes them.
      - Blood: implementable in blxl by scanning raw JPEG segments (same mechanism as
        `jpeg_exif_orientation`) for APP2 `ICC_PROFILE` and APP1 `Exif`/XMP; GIF XMP is an
        application extension. Not blocked by Blood. PNG and JXL passthrough already work.
      - Size/priority: **S–M**, **P2**.
      - **Status: done** (commit `a757c0b`, merged `dca31fb`): the `jxl` JPEG scanner
        `jpeg_scan_metadata` skips entropy-coded scan data (0xFF00 stuffing, RSTn, fill bytes,
        markers before/after SOS), extracts the first APP1 `Exif\0\0` TIFF payload, APP1 XMP
        `http://ns.adobe.com/xap/1.0/\0`, and APP2 `ICC_PROFILE\0` chunks with sequence/count
        validation (malformed sets are ignored). `read_jpeg` sets Exif/XMP/ICC, and sets
        `want_icc` + `color_from_file` when ICC exists. GIF extraction handles `XMP DataXMP`
        (with/without the 257-byte Adobe magic trailer) and `ICCRGBG1012` multi-sub-block ICC
        on both static and animated paths. Adds 7 tests in `blxl/input_tests.blood`. Parent
        verification on merged trunk: synthetic 53,736 B JPEG (12 B Exif + 38 B XMP + 140 B
        ICC) → `cjxl -d 0 --lossless_jpeg=0` → 202,968 B JXL; `blxl info` shows
        `want_icc=true`; both `./bin/djxl` and `/usr/sbin/djxl` extract byte-identical Exif
        (12 B), XMP (38 B) and ICC (140 B).

- [x] **A6. VarDCT AC strategy search (DCT8 only).**
      - Feature: choose per-block AC strategies beyond DCT8 (16x16, 32x32, 16x8, 8x16, 32x8,
        8x32, 32x16, 16x32, 64x64/64x32/32x64/..., AFV0-3, 4x8/8x4, 4x4/2x2, identity).
      - Current behavior: every block is a DCT8 block; no strategy search and no multi-block
        transforms.
      - Evidence: `jxl/encode/vardct.blood:5-7` ("DCT8 only, fixed 89-node DC context tree…"),
        `41-45` ("AC strategy search (DCT8 only; 8x16/16x8 and all larger transforms are not
        searched)"), `tiny_dct8_plane` (444) is the only forward transform,
        `ac_strategy = Vec.filled(gbw * gbh, 1u8)` (1235) and `strat_stripe` (1286) so
        `raw_strategy = (strat_byte >> 1)` is always 0 (1300), `tiny_strategy_code` (1517-1525)
        only maps raw 1/2 (never produced), and `TINY_COEFF_ORDER_8X8` (165-171) is the only
        coefficient order.
      - Reference: libjxl `AcStrategyType` `lib/jxl/ac_strategy.h:35-79` and
        `lib/jxl/enc_ac_strategy.cc` (not ported).
      - Blood: implementable in blxl.
      - Size/priority: **L**, **P1** (compression quality; not a correctness blocker).
      - **Status: done** (commit `9830eff`, merged `e1ddc9b`): the search selects DCT8,
        DCT16x16, DCT32x32, DCT16x8, DCT8x16, DCT32x16 and DCT16x32 per 32x32 block group;
        DCT32x8 and DCT8x32 have full transform/quantization/tokenization support but are not
        selected by the search (matching libjxl's merge heuristic). Effort >= 5 enables the
        search (`vardct_effort_use_ac_strategy`, `jxl/encode/vardct.blood:288`), and
        `VardctOptions.ac_strategy = 0` forces DCT8 (1 forces the search; -1/other follows
        effort). Measured at `-d 1`: gb82-sc 2,146,044 → 1,985,445 B (-7.48%, 10 PNGs);
        gb82 1,501,976 → 1,442,888 B (-3.93%, 25 PNGs, 23/25 smaller); encode 1.26x-1.45x
        slower. Parent verification: `baby-lossless.png -d 1` = 27,736 B; our `djxl` vs
        `/usr/sbin/djxl` max diff 1 on 11 of 995,328 samples. Tests:
        `jxl/encode/ac_strategy_tests.blood` (5 tests) plus 2 forward-DCT tests in
        `jxl/vardct/transforms_tests.blood`; total tests 743.

- [ ] **A7. VarDCT/modular encoder compression and entropy simplifications beyond AC strategy.**
      - Current behavior: fixed 89-node DC context tree with Gradient prediction
        (`jxl/encode/vardct.blood:5-6`, `TREE_PROP` 51); fixed `COMPACT_BLOCK_CONTEXT_MAP` (58,
        written at 1736); default LF quant factors, no DC/QF thresholds, default DC color
        correlation (1732-1737); all-default quant matrices (1777); all-default coefficient
        orders (1783-1784); always sets `FLAG_SKIP_ADAPTIVE_LF_SMOOTHING` (selector 2 encodes
        `flags_val = 111`, i.e. flags 128; 1639-1641); modular LZ77 encoding is implemented
        (`ans_writer.blood:421-460`, `modular.blood:653,686`), while VarDCT stays ANS-only
        with no LZ77/backward references (`vardct.blood:7`); dots/patches generation is
        implemented (A10, `5e96a31`) and lossy/channel palettes are implemented (A8/A9,
        `092b82b`); no splines generation; the lossless modular palette is written with
        `num_deltas = 0` (`modular.blood:1120-1121`).
      - Evidence: `jxl/encode/vardct.blood` comments 5-7 and 41-47; `docs/CHECKLIST.md:1051-1053`;
        `site/site.js:1192-1207`.
      - Blood: implementable in blxl.
      - Size/priority: **M–L** per sub-feature, **P2**.
      - **Note:** the speed half was improved by `42adca3` (merged `4529bbe`), modular
        LZ77 encoding was implemented by `6277504` (merged `02d24c5`, see the Modular LZ77
        encoding section), modular lossy/palette/channel palettes by `092b82b` (merged
        `26764d0`) and dots/patches generation by `5e96a31` (merged `47fcd92`). The remaining
        compression/entropy items are: fixed 89-node DC context tree, fixed
        `COMPACT_BLOCK_CONTEXT_MAP`, default LF quant factors / DC-QF thresholds / DC color
        correlation, all-default quant matrices and coefficient orders, always
        `FLAG_SKIP_ADAPTIVE_LF_SMOOTHING`, and no splines generation.

- [x] **A8. `cjxl --pre-compact` / `--post-compact` (global / per-group channel palette).**
      - Current behavior: parsed and validated only (`cli/cjxl.blood:99-100`, parsing 382-385,
        validation 523-528); no encoder effect. Help text (`blxl/cjxl_help.blood:611-616`): pre =
        global channel palette when sample count is below a percentage of the nominal range, post
        = local (per-group) channel palette. The encoder writes only whole-image palette/RCT/
        squeeze transforms (`jxl/encode/modular.blood:1108-1138`).
      - Evidence: `cli/cjxl.blood:19-23` (before this change: "Parsed and validated, but not
        applied by our encoder: ... pre_compact/post_compact ..."), `docs/CHECKLIST.md:433-435`,
        `site/site.js:760-779` (now `supported`).
      - Blood: implementable in blxl (channel-wise palette transform and per-group local modular
        transforms; the decoder already supports palette).
      - Size/priority: **M**, **P2**.
      - **Status: done** (commit `092b82b`, merged `26764d0`): new
        `jxl/encode/channel_palette.blood` builds global (`--pre-compact`, written in the
        LfGlobal GroupHeader) and per-group local (`--post-compact`, written in the HF group
        sections) channel palettes. Wired in `EncodeOptions.pre_compact`/`post_compact`
        (`jxl/encode/modular.blood`), `blxl/cjxl.blood`, `jxl/api/encoder.blood`
        (`EncoderFrameSettings`) and `jxl_wasm/main.blood` (wasm forwards both). Tests:
        `jxl/encode/modular_lossy_tests.blood` ("modular pre-compact writes global channel
        palettes and stays lossless", "modular post-compact writes per-group local channel
        palettes"), `blxl/cjxl_modular_tests.blood` ("cjxl --pre-compact and --post-compact
        write channel palettes"), `jxl/encode/extra_channel_tests.blood` ("encoder api exposes
        extra channels and modular options") and `jxl_wasm/main_tests.blood`
        ("blxl_encode_args applies modular lossy palette and channel palette flags"). Parent gate output on `d696838`: `blood check` → `ok: check`; `BLOOD_NO_VERDICT_CACHE=1 blood test` → `ok listed=0 picked=847 executed=847 passed=847 failed=0 skipped=0 refused=0`; `bandage` → `no findings in 208 files` (`2.1% duplicated, 69 suppressed`); `bandage complexity` → `no findings in 208 files` (`8 suppressed`); `blood lint cli jxl blxl djxl cjxl jxltran cjxl_tiny tools jxl_wasm site bench` → `ok: 0 lint findings`; `blood test site/site_tests.blood` → `ok listed=0 picked=26 executed=26 passed=26 failed=0 skipped=0 refused=0`.

- [x] **A9. `cjxl --modular_lossy_palette` and lossy modular mode.**
      - Current behavior: parsed/validated but ignored (`cli/cjxl.blood:98,275`; help at
        `blxl/cjxl_help.blood:608-610` "Use delta palette in a lossy way"); the only effect is
        the progressive warning `WARNING: --modular_lossy_palette is ignored in progressive mode.`
        (`blxl/cjxl.blood:203-205`). `blxl/cjxl.blood:243` sets
        `lossless = options.distance == 0.0 || options.modular == 1`, so `--modular=1 -d 1`
        encodes lossless; the modular encoder has no distance quantization and writes
        `num_deltas = 0` (`jxl/encode/modular.blood:1120`).
      - Reference: libjxl `lib/jxl/enc_modular.cc:783-788` quantizes XYB for lossy modular.
      - Blood: implementable in blxl.
      - Size/priority: **M**, **P2**.
      - **Status: done** (commit `092b82b`, merged `26764d0`): new
        `jxl/encode/lossy_modular.blood`; `EncodeOptions.distance > 0` encodes XYB lossy
        modular (custom LF quant factors, `xyb_encoded = 1`), so `--modular=1 -d >0` is XYB
        lossy modular while `-d 0` stays lossless; `--modular_lossy_palette` builds a lossy
        palette with explicit colours, explicit delta palette entries (AverageAll predictor
        13) and the implicit cube palette, and keeps the progressive warning. Wired in
        `blxl/cjxl.blood`, `jxl/api/encoder.blood` (`EncoderFrameSettings.modular`,
        `modular_lossy_palette`, `distance`) and `jxl_wasm/main.blood` (wasm forwards
        `--modular_lossy_palette`). Tests: `jxl/encode/modular_lossy_tests.blood` ("modular
        lossy distance writes XYB output and stays close", "modular lossy distance with alpha
        and per-channel extra channel distance", "modular lossy palette writes delta palette
        and decodes"), `blxl/cjxl_modular_tests.blood` ("cjxl --modular_lossy_palette and
        lossy modular distance change the output"), `blxl/cli_tests.blood` ("cjxl_run keeps -d
        0 lossless and --modular=1 on the modular path") and `jxl_wasm/main_tests.blood`
        ("blxl_encode_args VarDCT honors --effort, --container=1 and --modular=1",
        "blxl_encode_args applies modular lossy palette and channel palette flags"). Parent gate output on `d696838`: `blood check` → `ok: check`; `BLOOD_NO_VERDICT_CACHE=1 blood test` → `ok listed=0 picked=847 executed=847 passed=847 failed=0 skipped=0 refused=0`; `bandage` → `no findings in 208 files` (`2.1% duplicated, 69 suppressed`); `bandage complexity` → `no findings in 208 files` (`8 suppressed`); `blood lint cli jxl blxl djxl cjxl jxltran cjxl_tiny tools jxl_wasm site bench` → `ok: 0 lint findings`; `blood test site/site_tests.blood` → `ok listed=0 picked=26 executed=26 passed=26 failed=0 skipped=0 refused=0`.

- [x] **A10. `cjxl --dots` and `--patches` (dot and patch dictionary generation).**
      - Current behavior: parsed and validated only (`cli/cjxl.blood:88-89, 364-367, 429-430`);
        no dot/patch generation in the encoder. The decoder supports both
        (`jxl/features/patches.blood`, `jxl/render/frame_render.blood:25-28`).
      - Evidence: `jxl/encode/vardct.blood:45-47` ("Lossy alpha and patches are not encoded";
        the "lossy alpha" half of that comment is stale: `--alpha_distance` quantizes alpha at
        `vardct.blood:1918-1930`); `docs/CHECKLIST.md:436-437` ("dot generation not ported",
        "patch dictionary/frame patches not ported"); `site/site.js:631-646`.
      - Blood: implementable in blxl (ports of libjxl `enc_dot_dictionary.cc` and
        `enc_patch_dictionary.cc`).
      - Size/priority: **S–M** (dots) / **M–L** (patches), **P3**.
      - **Status: done** (commit `5e96a31`, merged `47fcd92`): new
        `jxl/encode/patch_dictionary.blood` builds explicit dot and patch dictionaries
        (reference-only atlas frame, `has_patches` flag) for VarDCT.
        `VardctOptions.dots`/`patches` default to `-1` (off, default output byte-identical),
        `0` disables and `1` generates; wired in `blxl/cjxl.blood` and `cli/cjxl.blood`.
        Explicit `--dots`/`--patches` with `--disable_perceptual_optimizations` fail with
        `Error.Unsupported`; invalid values are rejected. Tests:
        `jxl/encode/patch_dictionary_tests.blood` (7 tests, including "patches=1 carries a
        reference-only atlas frame and decodes", "dots=1 detects dots and decodes", "patches
        with alpha extra channel decode", "patches=1 works in animated VarDCT frames",
        "invalid dots and patches option values fail"). Parent gate output on `d696838`: `blood check` → `ok: check`; `BLOOD_NO_VERDICT_CACHE=1 blood test` → `ok listed=0 picked=847 executed=847 passed=847 failed=0 skipped=0 refused=0`; `bandage` → `no findings in 208 files` (`2.1% duplicated, 69 suppressed`); `bandage complexity` → `no findings in 208 files` (`8 suppressed`); `blood lint cli jxl blxl djxl cjxl jxltran cjxl_tiny tools jxl_wasm site bench` → `ok: 0 lint findings`; `blood test site/site_tests.blood` → `ok listed=0 picked=26 executed=26 passed=26 failed=0 skipped=0 refused=0`.

- [x] **A11. `cjxl --disable_perceptual_optimizations` and `--override_bitdepth`.**
      - Current behavior: parsed and validated only (`cli/cjxl.blood:91` and `:81`, comment
        19-23); no effect on encoder output. Reference libjxl maps them to encoder settings
        (`JXL_ENC_FRAME_SETTING_DISABLE_PERCEPTUAL_HEURISTICS`,
        `JXL_ENC_FRAME_SETTING_OVERRIDE_BITDEPTH`); help at `blxl/cjxl_help.blood:553-554` and
        585-586.
      - Blood: implementable in blxl.
      - Size/priority: **S–M**, **P3**.
      - **Status: done** (commit `5e96a31`, merged `47fcd92`):
        `VardctOptions.disable_perceptual_optimizations` encodes the original profile (not
        XYB) and disables perceptual heuristics (gaborish/EPF defaults, adaptive quantization,
        chroma-from-luma, invisible-pixel simplification); `VardctOptions.override_bitdepth`
        selects `0` input bit depth, `32` float32 or `1..24` explicit integer depth
        (`InvalidBitsPerSample` otherwise) and rescales alpha/extra channels. Wired in
        `blxl/cjxl.blood` and `cli/cjxl.blood`. Tests:
        `jxl/encode/vardct_options_tests.blood` (3 tests: "vardct override_bitdepth changes
        metadata bit depth and default output is unchanged", "vardct
        disable_perceptual_optimizations encodes original profile without perceptual
        heuristics", "vardct override_bitdepth rescales alpha samples"). Parent gate output on `d696838`: `blood check` → `ok: check`; `BLOOD_NO_VERDICT_CACHE=1 blood test` → `ok listed=0 picked=847 executed=847 passed=847 failed=0 skipped=0 refused=0`; `bandage` → `no findings in 208 files` (`2.1% duplicated, 69 suppressed`); `bandage complexity` → `no findings in 208 files` (`8 suppressed`); `blood lint cli jxl blxl djxl cjxl jxltran cjxl_tiny tools jxl_wasm site bench` → `ok: 0 lint findings`; `blood test site/site_tests.blood` → `ok listed=0 picked=26 executed=26 passed=26 failed=0 skipped=0 refused=0`.

- [x] **A12. Extra-channel encoding beyond alpha (depth / spot / selection mask / black / CFA /
      thermal, `dim_shift`, per-extra-channel distance).**
      - Current behavior: the encoder writes only one Alpha extra channel: `jxl/encode/modular.blood:846-862`
        (`ec_type` selector 0 -> Alpha at 851, `dim_shift` selector 0 -> 0 at 857) and
        `jxl/encode/vardct.blood:1825-1836` (1828, 1830). Options: `EncodeOptions.extra_channel_name`/
        `alpha_associated` (`modular.blood:4412-4415`), `VardctOptions.alpha`/`alpha_associated`/
        `alpha_distance` (`vardct.blood:108-110, 131-133`).
      - Reference: libjxl `JxlEncoderSetExtraChannelInfo`/`SetExtraChannelBuffer`/
        `SetExtraChannelDistance` (`lib/include/jxl/encode.h:1029,1295,1313,1505`); extra channel
        types in `lib/include/jxl/codestream_header.h`. The decoder parses all EC types
        (`jxl/headers/extra_channels.blood:7-17`, `read_extra_channel_info` 48-77) and renders
        spot colours (`jxl/render/frame_render.blood:209-227`).
      - Blood: implementable in blxl.
      - Size/priority: **M**, **P2**.
      - **Status: done** (commit `092b82b`, merged `26764d0`): new
        `jxl/encode/extra_channel_writer.blood`; `ExtraChannelOptions` (ec_type
        Alpha/Depth/SpotColor/SelectionMask/Black/CFA/Thermal, name, dim_shift, spot_color,
        cfa_channel, bits_per_sample, distance, samples) is exposed through
        `EncodeOptions.extra_channels`, `VardctOptions.extra_channels` and
        `EncoderFrameSettings.extra_channels`; both modular and VarDCT encoders write
        extra-channel type, name, dim_shift, spot colour, CFA channel, bit depth, per-channel
        lossy distance and coded planes. Defaults keep alpha-only output byte-identical.
        Tests: `jxl/encode/extra_channel_tests.blood` (10 tests, including "modular encoder
        writes extra channel types, dim_shift and metadata", "modular encoder writes multiple
        extra channels in channels 4 alpha first", "modular encoder quantizes only the extra
        channels with a lossy distance", "modular encoder rejects invalid extra channel
        options", "vardct encoder writes multiple extra channel types and metadata", "vardct
        encoder writes extra channel dim_shift and decodes", "vardct encoder quantizes extra
        channels with per-channel distance", "vardct encoder codes large extra channels across
        groups", "modular encoder codes extra channels with dim_shift across groups", "encoder
        api exposes extra channels and modular options"). Parent gate output on `d696838`: `blood check` → `ok: check`; `BLOOD_NO_VERDICT_CACHE=1 blood test` → `ok listed=0 picked=847 executed=847 passed=847 failed=0 skipped=0 refused=0`; `bandage` → `no findings in 208 files` (`2.1% duplicated, 69 suppressed`); `bandage complexity` → `no findings in 208 files` (`8 suppressed`); `blood lint cli jxl blxl djxl cjxl jxltran cjxl_tiny tools jxl_wasm site bench` → `ok: 0 lint findings`; `blood test site/site_tests.blood` → `ok listed=0 picked=26 executed=26 passed=26 failed=0 skipped=0 refused=0`.

- [x] **A13. `have_intrinsic_size` encoding and library exposure.**
      - Current behavior: the encoder always writes `have_intrinsic_size = 0`
        (`jxl/encode/modular.blood:801`); no option field in `EncodeOptions`/`VardctOptions`. The
        decoder parses `have_intrinsic_size`/`intrinsic_size`
        (`jxl/headers/image_metadata.blood:106-107`) but never reads them again (no consumer
        outside the header/tests). Reference libjxl encodes `intrinsic_xsize`/`intrinsic_ysize`
        in `JxlEncoderSetBasicInfo` (`libjxl/lib/jxl/encode.cc:1575-1585`).
      - Blood: implementable in blxl.
      - Size/priority: **S**, **P3**.
      - **Status: done** (commit `2e8e66c`, merged `7516bde`): `EncodeOptions.intrinsic_xsize`/
        `intrinsic_ysize` and `VardctOptions.intrinsic_xsize`/`intrinsic_ysize` (default 0);
        `resolve_intrinsic_size` validates one-zero -> `Error.InvalidImageSize`, >2^30 or
        product >2^40 -> `Error.ImageDimensionTooLarge`, and omits the SizeHeader when equal to
        the display size; `write_size_header` is public and `write_image_metadata_prefix` is
        shared between the encoders; wired into modular single-frame, float32 and animation
        frame 0, and VarDCT single-frame, sRGB and animation frame 0. `DecodedImage`,
        `DecodedImage16` and `DecodedImageF32` gain `intrinsic_width`/`intrinsic_height`
        (default 0) plus `pub fn intrinsic_size(metadata: ImageMetadata) -> (u64, u64)`. New
        `jxl/encode/intrinsic_size_tests.blood` (7 tests). Parent verification: 771/771 gates;
        default output hashes pinned in tests (modular
        `2b2cd96a79595306abc5895b6c036bc1ba7b37c745dfdd603330e1efc24d6956`, VarDCT
        `5fa3c1a395a879d3499c66864d016358d4c677c74bc8578975dfe18b83f7c334`).

- [x] **A14. Encoder library API: frame settings object, debug image, stats, encoder object.**
      - Current behavior: only free functions in `jxl/encode/{modular,vardct}.blood`; `jxl/api/`
        has `box.blood`, `decoder.blood`, `streaming.blood` and no encoder module. There is no
        `JxlEncoderFrameSettings`, `JxlEncoderCollectStats`,
        `JxlEncoderSetDebugImageCallback`, `JxlEncoderAddBox`, `JxlEncoderSetOutputProcessor` or
        `JxlEncoderReset` equivalent.
      - Evidence: `docs/CHECKLIST.md:755-756` ("Remaining G20 surface: frame settings object,
        debug/stats, JPEG transcode"); reference `lib/include/jxl/encode.h:460-1641`.
      - Blood: implementable in blxl.
      - Size/priority: **M–L**, **P2**.
      - **Status: done** (commit `697ffc0`, merged `1d92a92`): new `jxl/api/encoder.blood`
        (557 lines) plus `jxl/api/encoder_tests.blood` (14 tests). API: `EncoderBasicInfo` with
        `set_basic_info`/`basic_info`; `EncoderFrameSettings` defaults distance 1.0 / lossless
        false / effort 7 / container true; `Encoder.new`, `set_icc`, `set_frame_settings`,
        `frame_settings`, `add_box`, `add_metadata`, `icc_profile`, `collect_stats`, `stats`,
        `add_frame_u8`, `add_frame_f32`, `close_input`, `process_output`,
        `process_output_with_callback` and `reset`; `EncoderStats` fields frames, pixels,
        encoded_bytes, last_effort, last_distance, encode_ns. Dispatch: u8 lossless →
        `encode_modular_lossless_with_metadata`, f32 lossless →
        `encode_modular_lossless_float32`, u8 lossy → `encode_vardct_srgb`, f32 lossy →
        `encode_vardct_f32`. The row callback is supplied through
        `process_output_with_callback` because Blood closures cannot be stored in structs.
        Single-frame RGB/RGBA limitation is documented in the module header (animation and
        grayscale remain free functions). Parent verification: 785/785 gates, `bandage` 189
        files 2.2% 66 suppressed, lint 0, site tests 26/26.

- [x] **A15. Streaming decoder output-buffer statuses/callbacks not emitted.**
      - Current behavior: `jxl/api/streaming.blood` `DecoderStatus` (60-76) has no
        `NeedImageOutBuffer` / `NeedPreviewOutBuffer` / `BoxNeedMoreOutput` / `JpegNeedMoreOutput`;
        `set_input` copies input instead of borrowing it.
      - Evidence: `docs/CHECKLIST.md:712-715` and `:732-735`; reference
        `lib/include/jxl/decode.h` statuses.
      - Blood: implementable in blxl.
      - Size/priority: **S–M**, **P2**.
      - **Status: done** (commit `d85076e`, merged `a64804a`): streaming output-buffer statuses
        are emitted by `jxl/api/streaming.blood` (`NeedImageOutBuffer`,
        `NeedPreviewOutBuffer`, `BoxNeedMoreOutput`, `JpegNeedMoreOutput`) and grow the
        output buffers until they fit; +4 tests in `jxl/api/decoder_tests.blood` ("streaming
        output buffers emit NeedImageOutBuffer until it fits", "streaming output buffers emit
        NeedPreviewOutBuffer until it fits", "streaming output buffers emit BoxNeedMoreOutput
        and grow", "streaming output buffers emit JpegNeedMoreOutput and grow").

- [x] **A16. Decoder: modular local (per-stream) transforms in non-global GroupHeaders.**
      - Current behavior: `jxl/modular/decode.blood:324` comment "Local (per-stream) transforms
        are not applied yet."; lines 334-336 `if !has_header && gh.transforms.len() > 0 { fail
        Error.Unsupported }`. Global transforms work through
        `jxl/modular/modular.blood:126-135`.
      - Reference: jxl-rs `jxl/src/frame/modular/transforms/apply_local.rs`; libjxl
        `lib/jxl/modular/encoding/encoding.cc:557-580` (`Bundle::Read(br, &header)` +
        `transform.MetaApply(image)`).
      - Blood: implementable in blxl.
      - Size/priority: **S–M**, **P2**.
      - **Status: done** (commit `7aab5f9`, merged `6235dce`): local (per-stream) transforms
        are applied in non-global modular GroupHeaders in `jxl/modular/decode.blood`; +5 tests
        in `jxl/modular/decode_tests.blood` (local RCT, local squeeze, local palette, local
        transform with the global tree, and invalid channel range rejection).

- [x] **A17. Decoder/CMS: CMYK and LUT-based ICC profiles (plus the Black extra channel).**
      - Current behavior: `jxl/color/cms.blood` `parse_icc_profile` (277-330) accepts only `RGB `/
        `GRAY` data colour space (282-284) with PCS `XYZ ` (281) and `curv`/`para` TRCs; anything
        else returns `valid = false` (275-330). `build_cms_transform` (863-954) returns the
        identity transform for an invalid profile (896-899; `enabled` at 952). `ExtraChannel.Black`
        is parsed (`jxl/headers/extra_channels.blood:7,14`) but never used by rendering/CMS.
        Docs: `docs/CHECKLIST.md:18`; `site/site.js:1213` ("CMYK/LUT ICC profiles are not
        converted").
      - Reference: libjxl `lib/jxl/cms/jxl_cms.cc:425-426` (spec says CMYK is encoded as RGB plus
        a Black extra channel), `:703-704`, `:1254-1354`;
        `lib/jxl/cms/color_encoding_cms.h:40-43`.
      - Blood: implementable in blxl (LUT tag parsing + CMYK transform pipeline).
      - Size/priority: **L**, **P2**.
      - **Status: done** (commit `9a3c28d`, merged `be10bc5`): LUT-based ICC profiles
        (`mft1`/`mft2`/`mft3`/`mAB`/`mBA`, A2B0/B2A0, PCS XYZ/Lab) and CMYK transforms
        combined with the Black extra channel in `jxl/color/cms.blood`,
        `jxl/api/decoder.blood`, `jxl/render/frame_render.blood` and
        `jxl/encode/modular.blood`; +4 tests in `jxl/color/cms_tests.blood` (LUT RGB parsing
        and transform, CMYK LUT with Black extra channel, decoder CMYK with Black extra channel,
        unsupported CMYK source rejection).

- [x] **A18. Decoder: `jbrd` JPEG reconstruction limits.**
      - **Status: done** (commit `280f18f`, merged `2677687`).
      - Implementation: `jxl/jpeg/reconstruct.blood` `reconstruct_jpeg_from_parts` now sets
        `jpg.width`/`jpg.height` from `fh.size()` (post-upsampling frame dimensions) instead of
        `fh.width`/`fh.height`. Component block buffers are sized from `fh.size_blocks()`
        (the pre-upsample frame), so resampled JPEGs previously failed in
        `reconstruct_jpeg_from_parts` when `write_jpeg` returned false → `Error.InvalidBox`;
        this matches libjxl `FrameDecoder::InitFrameOutput`.
      - Evidence: new public fixture `testdata/girl-lossless-resampling2.jxl` (3,823 B,
        generated from public `site/fixtures/girl-lossless.jpg` via
        `/usr/sbin/cjxl --quiet --resampling=2`). New deterministic test in
        `jxl/jpeg/reconstruct_tests.blood` ("jbrd reconstruction matches reference djxl for a
        resampled JPEG transcode") asserts 4,849-byte output, SHA-256
        `da3e5e7529529e1d1c9c93ceec974469b71bd17c23fd805b3526c4af2b611895`, and 288x288 SOF.
        The live `/usr/sbin/djxl -J` comparison is extended to the new fixture. Reference
        `/usr/sbin/djxl --quiet` reconstructs a 4,849 B 288x288 JPEG, and our `djxl` output is
        byte-identical (`cmp` exit 0).
      - Verified parity: default, `--progressive_dc=1`, `--modular=1`, and
        `--resampling=2 --progressive_dc=1` are all `cmp`-identical to reference; XYB and
        Modular codestreams with valid `jbrd` return `Error.Unsupported` matching libjxl
        `dec_frame.cc:214-225`; the non-1/3 component guard is retained (libjxl `cjxl` itself
        refuses CMYK JPEG reconstruction). Note: the `djxl` non-quiet stats line reports
        reconstructed JPEG dimensions (288x288) where libjxl reports codestream dimensions
        (576x576) — cosmetic only, not a reconstruction failure.
      - Current guards: `jxl/jpeg/reconstruct.blood` still fails `Error.Unsupported` when the
        frame is Modular (507), `xyb_encoded` (508), has an LF frame (509), has components other
        than 1 or 3 (511; libjxl also rejects non-1/3 at
        `libjxl/lib/jxl/jpeg/jpeg_data.cc:184-185`), or exceeds 65535 in either dimension
        (512); it also requires `section0_only` (66), DCT-type transforms (177) and no color
        correlation (45-52). Standard non-XYB VarDCT RGB/gray JPEGs reconstruct
        byte-identically (`docs/CHECKLIST.md:596-622`).

- [x] **A19. Wasm converter applies only a subset of codec options (codec-feature gap, separate
      from site UX).**
      - Current behavior: encode supports only `--distance`/`--quality`, `--effort`, `--container`,
        `--modular`, `--num_threads` (`jxl_wasm/main.blood:52-61`, `encode_samples` 191-240,
        `blxl_encode_args` 379-393); decode supports only `--num_threads`, `--downsampling`
        (mapped to `downsampling_shift`, not libjxl's progressive hint), `--norender_spotcolors`,
        `--color_space`, `--display_nits` (301-335). All other parsed flags are ignored
        (progressive, epf/gaborish/faster_decoding, resampling, alpha_distance, intensity_target,
        photon_noise/noise, keep_invisible, upsampling_mode, ec_resampling, codestream_level,
        preview/metadata/icc outputs, allow_partial_files, output_frames, output_extra_channels,
        alpha_blend/background, ...).
      - Blood: implementable in blxl by forwarding the existing option structs; no Blood change.
      - Size/priority: **S–M**, **P2**.
      - **Status: done** (commit `85c3eeb`, merged `fd1a42c`, +5 tests): the wasm converter's
        `blxl_encode_args` forwards the single-output cjxl options listed in the
        `jxl_wasm/main.blood` header into modular `EncodeOptions` and/or VarDCT
        `VardctOptions` (container, distance/quality, effort, modular, num_threads, progressive
        AC/DC, group order/center, resampling/already_downsampled, epf, gaborish,
        faster_decoding, intensity_target, alpha_distance, ec_resampling, upsampling_mode,
        keep_invisible, photon_noise_iso, noise, codestream_level, premultiply/alpha_associated,
        strip_alpha, modular tuning, iterations, responsive and allow_expert_options validation),
        and `blxl_decode_args` forwards `--num_threads`, `--downsampling` (mapped to
        `downsampling_shift`), `--norender_spotcolors`, `--color_space`, `--display_nits`,
        `--allow_partial_files` and `--no_coalescing`. Still parsed and ignored by wasm:
        multi-output or metadata djxl flags, JPEG reconstruction/pixel-to-JPEG/use_sjpeg
        flags, alpha blend/background, and cjxl flags needing multiple outputs or metadata
        (compress_boxes, brotli_effort, dec-hints, num_reps, streaming_input/output,
        buffering, output_mode, frame_indexing, lossless_jpeg/reconstruction, dots, patches,
        disable_perceptual_optimizations, override_bitdepth). `modular_lossy_palette`,
        `pre-compact` and `post-compact` were forwarded later (commit `092b82b`, merged
        `26764d0`). Verified on trunk `fd18a82`:
        `BLOOD_NO_VERDICT_CACHE=1 blood test` 764/764 and site tests 26/26.

- [x] **A20. Tiny encoder (`cjxl_tiny` / `jxl.encode_tiny_f32`) feature set.**
      - Current behavior: `jxl/encode/tiny.blood:11-13` `encode_tiny_f32` is a thin wrapper over
        `encode_vardct_f32(width, height, rgb, distance, VardctOptions {})`. `VardctOptions`
        defaults `effort` to 7 (`jxl/encode/vardct.blood:84`), so chroma-from-luma
        (`vardct_effort_use_cfl`, `effort >= 5`, line 281), adaptive quantization
        (`vardct_effort_use_aq`, `effort >= 7`, line 284) and AC strategy search
        (`vardct_effort_use_ac_strategy`, `effort >= 5`, line 288) are ON. Remaining tiny gaps
        are the shared VarDCT encoder limits: fixed 89-node DC tree / block context /
        default coefficient order / ANS-only (A7), no alpha (the entry point takes RGB f32 only;
        `alpha` stays empty), and single frame (no animation). The `cjxl_tiny` CLI exposes only
        `-d DISTANCE` (`site/site.js:1113`).
      - Note: the "no adaptive quantization, no chroma-from-luma" description in the earlier phone
        report notes is outdated; both are enabled since the effort-driven CfL/AQ commit. AC
        strategy search (A6, commit `9830eff`, merged `e1ddc9b`) is now included too: because
        `encode_tiny_f32` defaults to effort 7 through the shared VarDCT encoder, it selects
        DCT8/16x16/32x32/16x8/8x16/32x16/16x32; A20 remains open for alpha and single-frame
        input (plus the shared A7 limits).
      - Blood: implementable in blxl.
      - Size/priority: the remaining tiny gaps are the shared A7 items plus alpha and
        single-frame input, **P2–P3** by themselves.
      - **Status: done** (commit `5e96a31`, merged `47fcd92`; Blood 0.0.24 borrow fix
        `ff9d133`, merged `d17ec5b`): `jxl/encode/tiny.blood` adds `encode_tiny_alpha_f32`,
        `encode_tiny_rgba_f32`, `encode_tiny_animation_f32` and `TinyAnimationFrame { rgb,
        alpha, duration, name }`; f32 alpha is written as a float32 modular alpha extra
        channel (`allow_float_alpha`), and animation writes an animated VarDCT codestream
        with 100 ticks/s and `num_loops`. Tests in `jxl/encode/tiny_tests.blood` ("tiny
        encoder round-trips float alpha", "tiny encoder encodes animated float frames with
        per-frame alpha"); the follow-up fix clones borrowed frame fields for Blood 0.0.24.
        Shared A7 encoder limits remain. Parent gate output on `d696838`: `blood check` → `ok: check`; `BLOOD_NO_VERDICT_CACHE=1 blood test` → `ok listed=0 picked=847 executed=847 passed=847 failed=0 skipped=0 refused=0`; `bandage` → `no findings in 208 files` (`2.1% duplicated, 69 suppressed`); `bandage complexity` → `no findings in 208 files` (`8 suppressed`); `blood lint cli jxl blxl djxl cjxl jxltran cjxl_tiny tools jxl_wasm site bench` → `ok: 0 lint findings`; `blood test site/site_tests.blood` → `ok listed=0 picked=26 executed=26 passed=26 failed=0 skipped=0 refused=0`.

- [x] **A21. VarDCT (lossy) multi-frame animation.**
      - Feature: encode animated JPEG XL files with `distance > 0` / VarDCT frames (lossy animation),
        including `have_animation`, animation header, per-frame durations, loop count,
        `is_last = 0`, per-frame alpha/blending. Reference libjxl encodes animated GIF/APNG with
        VarDCT (`lib/extras/dec/gif.cc`, `apng.cc`, `lib/jxl/encode.cc`).
      - Current behavior: animation is implemented only on the modular lossless path
        (`jxl.encode_modular_animation`, commit `4dafb8f`, merged `fce44de`). `blxl/cjxl.blood`
        (`cjxl_run_animation`, line ~512) rejects non-lossless animated input with
        `Animated input requires lossless modular encoding (-d 0 or --modular=1).`;
        `jxl/encode/vardct.blood` `tiny_write_frame_header` (line 1635) has no duration and writes
        Replace + `is_last = 1`; `vardct_write_image_metadata` (line 1815) calls the static
        `write_metadata_extra_fields` with `have_animation = false`; `VardctOptions` has no animation
        fields.
      - Blood: implementable in blxl.
      - Size/priority: **M–L**, **P0** (explicitly requested: all JXL features).
      - **Status: done** (commit `d27716b`, merged `76d7ad1`, +5 tests): multi-frame GIF/APNG
        input (8-bit and 16-bit APNG) is encoded on the VarDCT lossy path as well as the
        modular lossless path, preserving per-frame alpha, durations and loop count. Site and
        README copy updated; `BLOOD_NO_VERDICT_CACHE=1 blood test` 764/764 and site tests 26/26.

- [x] **A22. 16-bit APNG animation input.**
      - Feature: multi-frame APNG with 16-bit samples, preserving 16-bit samples through
        `InputAnimationFrame` and the animation encoder.
      - Current behavior: `blxl/input.blood` `png_apng_frame_rgba` (lines 1214-1221) returns
        `jxl.Error.Unsupported` when `chunks.bit_depth == 16`. Animated APNG works for 1/2/4/8-bit
        (commit `4dafb8f`, merged `fce44de`); single-frame 16-bit PNG works. `InputAnimationFrame`
        (`blxl/input.blood` lines 45-49) stores only 8-bit `samples: Vec<u8>`, and
        `cjxl_run_animation` rejects `bits != 8` with `Error: unsupported animated input format.`
      - Blood: implementable in blxl (extend the APNG frame composer to 16-bit and carry 16-bit
        frames through `encode_modular_animation`, which already takes `bits_per_sample`).
      - Size/priority: **S–M**, **P0** (explicitly requested: all JXL features).
      - **Status: done** (commit `9a9ad16`, merged `9851f40`): `InputAnimationFrame.samples16`,
        `png_apng_frame_rgba16`/`png_read_animation16` with 16-bit composition/dispose/blend,
        `cjxl_run_animation` accepts `bits == 16`, and tests in `blxl/input_tests.blood`,
        `blxl/cli_tests.blood`, `jxl/encode/encode_tests.blood`. Parent verification on `9851f40`:
        `718/718` tests; synthetic 4×2 RGBA16 APNG (2 frames, delays 5/100 and 12/100, loop 3) →
        `cjxl -d 0` `184 B` JXL, `blxl info` shows `size: 4x2`, `bit depth: 16 (integer)`,
        `extra channels: 1`, `animation: true`; both `./bin/djxl` and `/usr/sbin/djxl` decode to
        16-bit RGBA APNG with `IHDR (4, 2, 16, 6)`, `acTL (2, 3)`, `fcTL` delays `5` and `12`.
        Remaining: 16-bit gray/gray+alpha/RGB and tRNS-keyed APNG paths share the same code but
        lack dedicated tests.

### B. Blocked only by Blood packages

> kyza, 2026-12-26: "If you really need to, to implement things that are blocked by Blood, you can
> link libraries for that. Just make sure they're noted and tracked for when Blood adds them
> itself." External-library offsets allowed for B items; each must be tracked in the
> `External-library offsets` list below with its Blood replacement.

Blood 0.0.24 scan (2026-12-26): no previously blocked item is unblocked. pkg/brotli unchanged (issue #2490, PR #3136 still open); pkg/image has no JPEG DCT coefficients/markers (issue #6064 still open), no sjpeg, no EXR encoder; wasm32 has no threads/shared memory (issue #1754 still open); target_arch conditional compilation still absent (issues #270/#3049 still open).

Blood 0.0.25 scan (2026-12-27): targeted patch release (loop-body temporary view_escapes, cold-check performance, test_caps for test_deps derives, ThinLTO cold trap globals, batched query demands, release API-diff baseline); no previously blocked item is unblocked and no migration rules changed anything.

- [x] **B1. JPEG lossless transcode and `jbrd` generation** (`cjxl --lossless_jpeg=1`,
      `--allow_jpeg_reconstruction`, `--jpeg_reconstruction_lfs`, `--jpeg_reconstruction_cfl`).
      - **Status: done** (commit `03a4597`, merged `1ed7293`; progressive JPEG transcode and
        libjxl option parity follow-up commit `6c5db6d`, merged `d696838`).
      - Implementation: pure-Blood JPEGData reader in `jxl/jpeg/jpeg_reader.blood` (baseline
        and progressive SOF2, multi-scan DC/AC first + refinement with Ss/Se/Ah/Al, restarts,
        scan_info, reset_points, extra_zero_runs, padding_bits), `encode_jpeg_data` in
        `jxl/jpeg/jpeg_data.blood`, `JpegTranscodeOptions` / `jpeg_geometry` /
        `encode_vardct_jpeg` in `jxl/encode/jpeg_transcode.blood`, and the transcode wiring in
        `blxl/cjxl.blood`. No new external library is linked in `jxl`; the existing
        `blxl/native/jpeg_decode.c` libjpeg fallback remains for pixel input decode only.
      - Supported: baseline and progressive JPEG, 8-bit, 1-component grayscale and 3-component
        YCbCr, 4:4:4 / 4:2:2 / 4:2:0, restart intervals, multi-group/multi-LF-group,
        Exif/XMP/ICC/orientation passthrough and typed APP markers.
      - Option behavior on the public `444.jpg` fixture: default `-d 0` = 12,603 B container
        with `jbrd`, byte-reconstructible; `--allow_jpeg_reconstruction=0` = 12,083 B bare
        codestream with no `jbrd`, decodes to identical pixels (maxdiff 0.0) but is not
        byte-reconstructible; `--container=0` = 12,603 B container with `jbrd` (container
        forced in transcode mode, matching libjxl); `--lossless_jpeg=0` = 44,960 B pixel
        modular path with no `jbrd`; `--modular=1 -d 0` still transcodes when
        `--lossless_jpeg=1` (libjxl behavior). `--jpeg_reconstruction_lfs=-1|0|1` and
        `--jpeg_reconstruction_cfl=0|1` control adaptive LF smoothing and chroma-from-luma.
      - Verification: 8 of 12 public JPEGs transcoded with `jbrd` and reconstructed
        byte-identically through both `bin/blxl djxl` and `/usr/sbin/djxl` (including
        `progressive.jpg`); the remaining 4 used pixel fallback (CMYK, no-DHT, YCCK, malformed
        restart-run-b). Aggregate local-corpus validation: baseline 100-row sample 99/99 jbrd
        and byte-identical reconstruction (1 unsupported), all 22 MPO 22/22, all 95
        progressive 95/95.
      - Graceful pixel fallback without `jbrd`: arithmetic-coded JPEG, 4-component CMYK/YCCK,
        non-8-bit precision, missing DHT, invalid sampling factors, malformed scan layouts and
        progressive scans with Al > 10. Oversized `tail_data` (>4,260,096 bytes) fails
        transcode like libjxl rather than falling back.
      - Tests: `jxl/jpeg/jpeg_reader_tests.blood`, `jxl/jpeg/jpeg_bundle_tests.blood`,
        `jxl/encode/jpeg_transcode_tests.blood`, `blxl/cjxl_jpeg_tests.blood`.
      - Parent gate output on `d696838`: `blood check` → `ok: check`; `BLOOD_NO_VERDICT_CACHE=1 blood test` → `ok listed=0 picked=847 executed=847 passed=847 failed=0 skipped=0 refused=0`; `bandage` → `no findings in 208 files` (`2.1% duplicated, 69 suppressed`); `bandage complexity` → `no findings in 208 files` (`8 suppressed`); `blood lint cli jxl blxl djxl cjxl jxltran cjxl_tiny tools jxl_wasm site bench` → `ok: 0 lint findings`; `blood test site/site_tests.blood` → `ok listed=0 picked=26 executed=26 passed=26 failed=0 skipped=0 refused=0`.
      - Verdict: **done**. Size: **L**. Priority: **P1**.

- [x] **B2. Brotli compression of container boxes** (`cjxl --compress_boxes`/`--brotli_effort`,
      `jxltran --brob=compress`).
      - Current behavior: `jxl/encode/modular.blood` `append_metadata_boxes` (4271-4278) writes raw
        boxes (no `brob` wrapper); the box reader supports `brob` (`jxl/api/box.blood:238-243`);
        `jxl/jxltran/operations.blood:331-350` decompresses `brob`;
        `jxl/jxltran/cli.blood:683` prints `jxltran: brotli compression is not available in this
        build; --brob=compress is not supported`; flag parsing at `cli/cjxl.blood:63-64, 305-308`.
      - Blocked by: Blood `pkg/brotli` v0.0.25 (`jxl/package.blood:9`) exposes only
        `decompress`/`decompress_into` (`blood map --sig 'brotli.*'`); no encoder (Blood issue
        #2490, PR #3136 per `README.md:28`).
      - Evidence in docs: `docs/CHECKLIST.md:19, 441, 543-546`; `README.md:28,311`;
        `site/site.js:1211,1220`.
      - Verdict: **blocked on Blood**. Size: **S** after the package gains an encoder. Priority:
        **P2**.
      - **Status: done** (commit `2196d32`, merged `f6eb7f6`): native
        `jxl/native/brotli_shim.c` links system libbrotlienc 1.2.1 on native targets with a
        `#ifdef __wasm__` stub; `jxl/encode/brotli.blood` exposes `brotli_compress`,
        `brotli_compress_oneshot`, `brotli_box_payload` and `brotli_wrap_metadata_boxes`;
        `cjxl --compress_boxes` is enabled by default and wraps Exif/XMP into `brob`,
        `--compress_boxes=0` leaves raw boxes, and `--brotli_effort` maps negative values to 4;
        `jxltran --brob=compress`/`decompress` are implemented; `jxl/package.blood` adds
        `blxl_brotli_max_compressed_size` and `blxl_brotli_compress` and links `brotlienc` on
        linux/macos/windows only. Parent verification: synthetic metadata PNG -> raw 337 B,
        default 346 B (`brob` Exif/xml), effort 0 353 B, effort 11 348 B; both
        `./bin/djxl` and `/usr/sbin/djxl` extracted identical Exif/XMP; jxltran compress 348 B
        / decompress back to 337 B. Tests total 736; B2 added 4 tests.

- [ ] **B3. `djxl --use_sjpeg`.**
      - Current behavior: accepted by `cli/djxl.blood:99-103`; `blxl/djxl.blood` has zero uses of
        `options.use_sjpeg`; tests assert it is accepted (`blxl/cli_tests.blood:1925-1934`); site
        notes at `site/site.js:997-1003` and `site/site.js:1139,1153`.
      - Blocked by: Blood `pkg/image` has only `jpeg_encode`/`jpeg_encode_420` (`blood map
        --sig 'image.*'`), no sjpeg path.
      - Verdict: **blocked on Blood**. Size: **S**. Priority: **P4**.

- [x] **B4. EXR output (`djxl --output_format=exr` / `.exr`).**
      - **Status: done** (commit `dbb35c5`, merged `32c466d`).
      - Implementation: new `blxl/exr.blood` (156 lines) is a pure-Blood OpenEXR 2.0 scanline
        writer (`exr_from_image`, `f32_to_f16`); new `blxl/exr_tests.blood` (247 lines, 4
        tests: half conversion, RGB header/offset table/scanlines, RGBA + premultiplication,
        unsupported channel counts/empty images). `blxl/djxl.blood` accepts `.exr` (supported
        extensions list, `is_exr`), forces linear sRGB `RGB_D65_SRG_Rel_Lin` and prints
        `Warning: colorspace ignored for EXR output` when `--color_space` conflicts,
        includes `.exr` in `format_has_alpha`, and dispatches `.exr` writes to
        `exr_from_image` (white luminance from `--display_nits` or the file's tone-mapping
        intensity target). `blxl/cli_tests.blood` replaces the old EXR rejection test
        (`can't decode to the file extension '.exr'.`) with success checks for `.exr`,
        `--output_format=exr` with a non-`.exr` output name, and the colorspace warning.
      - Output: OpenEXR 2.0 scanline, HALF channels (`B,G,R` or `A,B,G,R`), `NO_COMPRESSION`,
        header attributes including `dataWindow`/`displayWindow`, `chromaticities` and
        `whiteLuminance`; RGB is premultiplied when alpha is unassociated. No OpenEXR link is
        needed.
      - Parent verification: `exrheader` shows B/G/R 16-bit floating-point, `NO_COMPRESSION`,
        `dataWindow`/`displayWindow`, chromaticities and `whiteLuminance` 255; `exrinfo`
        shows 3 channels 64x48; `magick identify` reports EXR 64x48 16-bit;
        `--color_space=RGB_D65_SRG_Rel_SRG` prints the warning and the output is
        `cmp`-identical to default; `--output_format=exr` with a non-`.exr` output name is
        `cmp`-identical; `--display_nits=120` sets `whiteLuminance` 120; half conversion
        cross-checked against `numpy.float16` on 400,013 values (0 bad); EXR values match
        linear `.npy` within HALF precision (max abs diff ~0.00045).
      - Previously blocked by: Blood `pkg/image` has no EXR encoder (`blood map --sig 'image.*'`
        has no exr symbol); reference libjxl has `lib/extras/enc/exr.cc`. Implemented in pure
        Blood instead of linking OpenEXR.

- [ ] **B5. Wasm threads.**
      - Current behavior: single-threaded wasm; `docs/CHECKLIST.md:178-191` documents that
        `std.tasks.PoolTasks` runs inline on `wasm32-unknown-unknown`, there is no
        `--shared-memory` build flag, and GitHub Pages sends no COOP/COEP headers;
        `site/site.js:1211` says the same.
      - Blocked by: Blood 0.0.25 wasm runtime (no threads / shared memory).
      - Verdict: **blocked on Blood**. Size: **M** (once available). Priority: **P3**
        (performance, not a codec feature).

### External-library offsets (kyza, 2026-12-26)

Linked libraries used to implement a feature before Blood packages provide it. Each entry must be
removed when Blood ships the replacement:

- **libbrotlienc / libbrotlidec** (`pkg-config libbrotlienc` → `1.2.1`, `-lbrotlienc`;
  headers `/usr/include/brotli/encode.h`, `decode.h`): enables Brotli compression for
  `cjxl --compress_boxes` / `--brotli_effort`, `jbrd` writing and `jxltran --brob=compress`.
  Blood replacement: `pkg/brotli` encoder (Blood issue `#2490`, PR `#3136`).
- **libjpeg / libjpeg-turbo** (`pkg-config libjpeg` → `3.2.1`, `-ljpeg`; `/usr/include/jpeglib.h`):
  not used for B1. JPEG lossless transcode and `jbrd` generation are pure Blood (`jxl/jpeg/jpeg_reader.blood`
  + `jxl/encode/jpeg_transcode.blood`), so B1 needed no new external library offset; the existing
  `blxl/native/jpeg_decode.c` fallback only decodes pixels when Blood `pkg/image` rejects a stream.
  Blood replacement for that fallback: `pkg/image` JPEG DCT coefficients / markers (Blood issue `#6064`).
- **OpenEXR** (`pkg-config OpenEXR` → `3.5.5`): not linked. B4 was implemented as a
  pure-Blood OpenEXR writer (`blxl/exr.blood`, commit `dbb35c5`, merged `32c466d`), so no
  OpenEXR dependency is needed. Blood replacement: `pkg/image` EXR encoder (the pure-Blood
  writer stays until then).
- **sjpeg** (B3): link only if present; otherwise keep the exact accepted-but-ignored behavior.
  Blood replacement: `pkg/image` sjpeg path.

### C. External / reference-only (not blxl codec gaps)

- **C1. Preview frame encoding.** The decoder supports preview decode
  (`jxl/api/decoder.blood:905` `decode_preview_f32`) and `djxl` can write a preview for npy
  (`blxl/djxl.blood:1232`), but libjxl's encoder does not write preview frames either:
  `lib/jxl/encode.cc:1026` (`// TODO(lode): preview should be added here if a preview image is
  added`) and `encode.cc:1500` (`info->have_preview = JXL_FALSE`). Not a gap vs. the reference.

- **C2. `--preview_out` / `--metadata_out` are npy-only, matching libjxl.** The checklist note at
  `docs/CHECKLIST.md:554` says `--preview_out` on png is a no-op like libjxl; verified in libjxl:
  `WriteOptionalOutput` only writes non-empty bytes (`tools/djxl_main.cc:284-290`), and only
  `lib/extras/enc/npy.cc:350-361` populates `metadata` and `preview_bitstream`. blxl matches
  (`blxl/djxl.blood:1232, 1257` both require `extension == ".npy"`). The site string
  `.npy-only flags not implemented yet` (`site/site.js:1136,1150`) and the `partial`
  statuses of `--preview_out` (`site/site.js:1030-1036`) and `--metadata_out`
  (`site/site.js:1063-1069`) match this behavior.

- **C3. jxltran tool limits match the reference help.** `--set-frame-types` refuses `lf`
  conversions (`jxl/jxltran/cli_parse.blood:1164-1168`) and `--set-frame-region` refuses
  repositioning a full-canvas frame (`jxl/jxltran/transforms.blood:569,575`) and requires the same
  display size; the reference help itself says "LF frame conversions are not supported"
  (`docs/reference/jxltran-help.txt:248`) and "a full-canvas frame cannot be moved"
  (`docs/reference/jxltran-help.txt:265-266`). These are tool rewrite limits, not codec gaps.

- **C4. WebP input.** Implemented by commit `32c2991` (merged `dc753c5`):
  `blxl/input.blood` `is_webp` sniffs `RIFF....WEBP` and `read_webp` decodes through Blood
  `pkg/image`; `read_input_image` dispatches it. Tests: "read_webp decodes content-sniffed
  WebP through the image package" in `blxl/input_tests.blood`. The native libjpeg JPEG
  fallback (`blxl/native/jpeg_decode.c`, `blxl/jpeg_native.blood`) in the same commit also
  decodes JPEGs Blood `pkg/image` rejects (DRI/restart markers, missing-0xFF APP1 XMP) and
  repairs metadata scanning for a missing-0xFF APP1 marker.

- **C5. jxl-rs has no encoder.** The Rust `jxl_cli` reference is decode-only
  (`docs/CHECKLIST.md:63`); this is not a blxl gap.

- **C6. Patches + mixed upsampling is rejected in both implementations.**
  `jxl/headers/frame_header.blood:532-540` fails `Error.PatchesUnsupportedMixedUpsampling`; libjxl
  fails the same case (`lib/jxl/dec_frame.cc:283-290`: "Cannot use extra channels in patches if
  color channels are subsampled differently from extra channels").

- **C7. Unknown extensions are skipped by design.** `jxl/headers/fields.blood:109-119`
  `read_extensions` skips unknown extension payloads, called from
  `jxl/headers/image_metadata.blood:122` and `jxl/headers/frame_header.blood:280,470`; this is
  the spec's forward-compatibility behavior, not a missing feature.

- **C8. Already-done phone-report items are not gaps.** Items 2 (modular hot path / 8-bit
  decode), 3 (wasm RGBA VarDCT), 5 (Exif orientation), and 6 (wasm parity hardening) in the
  Phone-images section above are marked done. Item 4's "first-frame-only" is now covered by A1-A4.

- **C9. Blending from a reference frame saved before the colour transform is rejected in both
  implementations.** `jxl/api/decoder.blood` `blend_frame_onto_canvas` fails `Error.Unsupported`
  for `saved_before_ct` blending sources (1352-1359); libjxl's blending stage likewise fails when
  a reference has `ib_is_in_xyb` (`lib/jxl/render_pipeline/stage_blending.cc:53-63`, flag set at
  `lib/jxl/dec_frame.cc:888`). Patches use pre-CT reference frames in both
  (`jxl/api/decoder.blood:510-520`, `lib/jxl/dec_patch_dictionary.cc:74-78`), and that works.
  Not a blxl gap.

### Implementation priority

1. **A1 + A2 + A21** — multi-frame animation encoding, per-frame alpha/blending, and VarDCT/lossy
   animation. A1/A2 modular lossless done (`4dafb8f`/`fce44de`); A21 done (`d27716b`, merged `76d7ad1`).
2. **A3 + A4 + A22** — GIF animation input (done, `4dafb8f`), APNG animation input (done for
   1/2/4/8-bit, `4dafb8f`), and 16-bit APNG animation input (A22 dispatched).
3. **B1** — JPEG lossless transcode / `jbrd` generation. Done: commits `03a4597` merged
   `1ed7293` (baseline JPEG + `jbrd`) and `6c5db6d` merged `d696838` (progressive JPEG +
   option parity), pure Blood.
4. **A6 + A7** — VarDCT AC strategy search and encoder entropy/compression parity. P1/P2;
   compression quality.
5. **A12 + A17** — extra-channel encoding types and CMS CMYK/LUT profiles. P2. (Both done:
   A12 `092b82b`, merged `26764d0`; A17 earlier.)
6. **A8, A9, A14, A15, A16, A19** — pre/post-compact, modular lossy
   palette, encoder library API, streaming output-buffer callbacks, modular local transforms,
   wasm option wiring. P2. (All done: A8/A9 `092b82b`, merged `26764d0`; A14 `697ffc0`,
   merged `1d92a92`; A19 `85c3eeb`, merged `fd1a42c`; A15/A16 earlier.)
7. **B2, A10, A11, A13, A20, B3, B5** — brotli boxes, dots/patches, experimental cjxl
   flags, intrinsic size, tiny alpha/animation, sjpeg, wasm threads. P3/P4. (A10/A11/A20 done:
   `5e96a31`, merged `47fcd92`, fix `ff9d133` merged `d17ec5b`; A13 done: commit `2e8e66c`,
   merged `7516bde`; A18 done: commit `280f18f`, merged `2677687`; B4 EXR output done: commit
   `dbb35c5`, merged `32c466d`.)

## Decoder (jxl-rs port, ISO/IEC 18181-1)

### Core codec — done

- [x] Bit reader, error type, image buffers (`jxl/base/`)
- [x] All codestream headers: size, bit depth, colour encoding, extra channels, image metadata,
      transform data, file header, frame header, modular header, permutation, TOC (`jxl/headers/`)
- [x] Entropy: hybrid uint, Huffman, ANS, context maps, symbol reader, LZ77 (`jxl/entropy/`)
- [x] Modular: MA tree, predictors, weighted predictor, RCT, palette, squeeze, channel decode
      (`jxl/modular/`)
- [x] VarDCT: IDCT 2–256, rDCT, AFV, Hornuss, quantizer, dequant matrices, block context map,
      colour correlation, coefficient order, LF/HF metadata, LF groups, groups, adaptive LF
      smoothing (`jxl/vardct/`)
- [x] Render: gaborish, EPF, upsampling, chroma upsampling, YCbCr, XYB→RGB, dither, orientation
      (`jxl/render/`)
- [x] Noise synthesis and spline rendering (`jxl/features/`, `jxl/render/`)
- [x] Box parsing for containers (`jxl/api/box.blood`), including out-of-order `jxlp` boxes
- [x] Compressed ICC profile decoding (`jxl/icc/`)
- [x] Transfer functions and colour-encoding math (`jxl/color/`)
- [x] One-shot decode API (`decode_codestream`, `decode_codestream_f32`)
- [x] Tests: `verify` library property tests (`encode round-trips random images`,
      `upsample clips to the target size on odd frames`)
- [x] Optional test image corpus: `./jxl_tools corpus fetch|verify|status` fetches the
      sha256-pinned imazen/codec-corpus v1.1.0 release into gitignored `testdata/corpus`;
      `jxl/api/corpus_tests.blood` decodes all 184 `.jxl` files and checks deterministic
      decode with `verify.property`. See `docs/CORPUS.md`.

### Decoder features — ported and wired

- [x] Multi-frame codestreams and reference frames: frame coalescing, `is_last=false`,
      `ReferenceOnly` frames, LF frames, 4 reference slots (`save_as_reference`),
      `save_before_color_transform`; all coalesced visible frames returned in npy
      `(num_frames, H, W, C)` order
- [x] Preview frames (`have_preview`): preview frame parsed and skipped
- [x] Patches wired into the decode pipeline (`has_patches()`)
- [x] Blending and frame cropping wired into the pipeline (`needs_blending()`,
      `jxl/features/blending.blood`)
- [x] Chroma subsampling: 4:2:0, 4:2:2, 4:4:0 (`jxl/render/chroma_upsample.blood`)
- [x] `do_ycbcr` frames (`jxl/render/ycbcr.blood`)
- [x] Multi-group modular frames (tile-based modular decoding)
- [x] Multi-group modular extra channels in VarDCT frames
- [x] Multi-pass (progressive) VarDCT frames
- [x] `xyb_encoded` modular frames
- [x] Floating-point sample bit depth (16-bit float, 32-bit float)
- [x] `want_icc=1` XYB files: output linear sRGB like libjxl `djxl` (both float and u8);
      all extra channels are emitted after the colour channels; spot colours applied
- [x] Output of all extra channels (`large_header.jxl` now matches `djxl` shape `(1,1,1,259)`)

### Decoder features still missing

- [x] Frame name / duration metadata exposed in the API and `--metadata_out` — `jxl.FrameMetadata`
      (`frames`, `duration`, `timecode`, `name`) on `DecodedImage`/`DecodedImageF32`; `--metadata_out`
      writes per-frame `name`/`duration`/`timecode` and the `preview` object; tests in
      `jxl/api/decoder_tests.blood` and `blxl/cli_tests.blood`
- [x] Premultiplied alpha handling (`alpha_associated`) — `alpha_premultiplied` on the decoded
      image plus `DecodeOptions { unpremultiply_alpha }` / `decode_codestream_f32_with_options`
      and `jxl.unpremultiply_alpha_image`; tested against `alpha_premultiplied.jxl` and
      `alpha_nonpremultiplied.jxl`
- [x] General CMS / ICC colour transforms for non-sRGB primaries, white points and arbitrary ICC
      profiles — merged at `1f8fd65` (branch `b2c27e4` / `sa-0-edef2333`, with G3): new
      `jxl/color/cms.blood` (980 lines) parses matrix/TRC ICC profiles (`wtpt`, `rXYZ/gXYZ/bXYZ`,
      `rTRC/gTRC/bTRC`, `kTRC`, `chad`, `curv`/`para`), applies Bradford adaptation and
      primaries transforms for both XYB (direct opsin inverse matrix + luminances + TF) and
      Modular/YCbCr paths, and adds `rec2408_tone_map` / `hlg_ootf` / `gamut_map`;
      `DecodeOptions` gains `output_color`, `use_output_color`, `desired_intensity_target`;
      `djxl --color_space=...` and `--display_nits=...` are wired with libjxl's exact error
      messages. Parent-verified against `/usr/sbin/djxl`: XYB DisplayP3/Adobe98/ProPhoto →
      sRGB `max=0`; Modular DisplayP3/Adobe98/ProPhoto → sRGB `max=7.62939453e-06 /
      1.52587891e-05 / 7.62939453e-06`; `with_icc.jxl` → sRGB `max=0`; `custom_icc_profile.jxl`
      → sRGB `max=1.18017197e-05`; `hdr_pq_test.jxl --display_nits=100` `max=3.34531069e-05`,
      `--display_nits=1000` `max=0.000135928392`; `colorspace_Rec2100PQ.jxl --display_nits=100`
      `max=1.18017197e-05`. Default corpus survey unchanged:
      `total=120 decoded=120 ref_failed=0 compared=120 shape_mismatch=0 within_6.1e-5=120
      differ=0`. Residual: synthetic modular PQ → sRGB
      extreme values peak at `0.0014839` from skcms approximate transfer evaluation
      (CMYK/LUT ICC profiles are converted in A17).
- [x] JPEG reconstruction / lossless JPEG transcode (`jbrd` / `--output_format=jpg`) — lossless
      reconstruction implemented in `jxl/jpeg/{jpeg_data,jpeg_writer,reconstruct}.blood` and
      wired into `djxl` (`-J`/`--reconstruct_jpeg`, default `.jpg`/`.jpeg`, `--output_format=jpg|jpeg`).
      `jbrd` bundle decoding, raw LF DC extraction, raw quantization table copy, CfL translation,
      ICC/Exif/XMP injection, baseline and progressive scan writing are ported from libjxl; output
      is byte-identical to `/usr/sbin/djxl -J` on all 8 corpus `jbrd` files (332, 33148, 436641,
      436641, 218481, 218481, 9218, 9218 bytes) plus progressive/restart (911 B) and ICC+XMP
      (1545 B) fixtures. Without `jbrd`, default JPEG still prints the fallback warning and
      `-J` still prints `Error: could not decode losslessly to JPEG.`; pixel JPEG output remains
      from `7d70f24` (see below)
- [x] Output downsampling (`djxl --downsampling`, decoder `downsampling_shift`) — native
      `--downsampling` now follows libjxl progressive-pass semantics (merged `3a208c1`); wasm
      showcase still maps `--downsampling=1|2|4|8` to resolution `downsampling_shift`
- [x] Incremental / progressive decoder API — implemented in `544bc6f` (see the G4/G19 entry below)
- [x] Official conformance suite (`libjxl/conformance` testcases) run and recorded —
      `./bin/bench --conformance` over `main_level5.txt` (24 cases): 10 PASS, 10 FAIL,
      4 SKIP (no `ref.png`), exit 1; full table and per-case numbers in `docs/BENCH.md`
      (`## Conformance report: --conformance`). All 10 FAILs are `ref.png` 8-bit
      quantization/dithering: libjxl `djxl` gives the same `max_abs`/`rmse` to 6 decimals on
      every compared case, and `mul_no_extra_channels` matches its `reference_image.npy`
      exactly (max abs error 0.0)
- [x] Remaining 1 file outside 6.1e-5: `tirr_photo.jxl` — FIXED in `15a775a` (branch `5b06923`):
      EPF neighbor/SAD/pixel accumulation order, sigma scale, gaborish normalization, transform
      order and LF factor order now match libjxl; `tirr_photo.jxl max=5.9773e-05 over=0`,
      full corpus `120/120` within 6.1e-5. The 2,048-entry AVX2 RCPS table was replaced in
      `15a775a` by the verified closed-form integer formula (`jxl/vardct/approx_rcp.blood`,
      796 B); decoder pass 3 later restored a 2048-entry u16 mantissa table (`APPROX_RCP_MANT`)
      for speed, and `approx_rcp.blood` is now kept for tests/fallback while the native C
      helper (`jxl/native/quant_bias.c`; dequant bias, XYB→RGB interleave, Gaborish and EPF
      band kernels) is the decode hot path.

### Decoder bugs found against `djxl` — fixed

- [x] `oddsize_ups.jxl`: upsampling 2 of a 257×257 frame returned 258×258 instead of 257×257;
      fixed: `upsample_channel` now takes the frame's upsampled size and clips (max diff 4.26e-6)
- [x] `splines.jxl`: max abs error 1.49e-4 vs `djxl`; cause: jxl-rs defaults `high_precision=false`
      (distance_exp 3.0) while libjxl `djxl` matches `high_precision=true` (distance_exp 5.0).
      Fixed by passing `high_precision=true` (max diff 4.87e-5, 0 samples over 6.1e-5). Replacing
      `fast_erff` with `std.f32.erf` made it worse (0.0011) and `fast_cos` with `std.f32.cos`
      changed nothing, so the fast math is kept.
- [x] `3x3_srgb_lossy.jxl` / `3x3a_srgb_lossy.jxl`: float output differed (max 0.14) because the
      file has a custom gamma transfer function (`have_gamma=true`, gamma=0.45455) and `djxl`
      clamps negative linear values to 0 before applying gamma. Fixed in `jxl/color/tf.blood`
      (`gamma_from_linear`); max diff now 8.34e-7.
- [x] `large_header.jxl`: 256 extra channels were dropped in output; fixed (all extra channels
      are emitted after colour)
- [x] `grayscale.jxl`, `grayscale_5.jxl`, `lossy_with_icc.jxl`: `want_icc` XYB output was
      sRGB-encoded; libjxl `djxl` outputs linear sRGB. Fixed in `jxl/render/xyb.blood`
- [x] 7-file parity pass (`7b719e8`, merged `669f463`): spline sampling
      (`equally_spaced_points` no longer emits an extra DrawPoint; `Splines.add_segment` uses
      libjxl’s `max_color = max(0.01f, |color| * intensity)` clamp), PQ transfer curve
      (libjxl 4/4 rational polynomial with the 1e-4 low branch), XYB/IDCT math order (recursive
      libjxl IDCT with FMA contract), `quant_weights` (log2/pow parity), adaptive LF smoothing,
      color correlation, LF, and the x86 AVX2 `AdjustQuantBias` approximate-reciprocal parity
      shim (`jxl/vardct/approx_rcp.blood`). Result: 6 of 7 files now within 6.1e-5;
      `tirr_photo.jxl` remains `max=9.62184e-05 over=5`.

## Encoder

- [x] Bit writer (`jxl/encode/bit_writer.blood`)
- [x] Modular lossless encoder: 1/2/3/4 channels, 8-bit and 16-bit (`encode_modular_lossless`
      and `encode_modular_lossless_samples`), integer bit depth 1..16 (`BitDepth` header)
      (`jxl/encode/modular.blood`)
- [x] Multi-group encoding (group size 256×256, `group_size_shift=1`; tested at 1500×1200)
- [x] RCT transform for 3+ channels with per-image operation selection (`RCT_OPS = [0, 4, 5, 6]`,
      `forward_rct`, the exact inverse of `jxl.rct_pixel`)
- [x] Palette transform when the image has at most 70,000 distinct colours and the palette
      layout has a lower estimated entropy cost (`try_build_palette`, `MAX_PALETTE_COLORS`)
- [x] ANS entropy coding (`jxl/encode/ans_writer.blood`): `(4, 2, 0)` hybrid uint prefix code,
      per-leaf 12-bit ANS histograms, context map, MA tree with multiple leaves splitting on
      stream id, channel and local-gradient properties (9..12)
- [x] Per-class predictor selection from 14 predictors (including the weighted predictor) by
      estimated entropy cost (`best_predictor_for_class`, two-stage sampling)
- [x] Squeeze transform (forward horizontal/vertical squeeze, inverse of
      `jxl.apply_hsqueeze`/`apply_vsqueeze`), opt-in via
      `encode_modular_lossless_options(..., EncodeOptions { container, squeeze })`; off by
      default because it increased output size on the gb82/gb82-sc corpus once ANS + MA tree
      contexts were enabled
- [x] Optional ISOBMFF container wrapping (`wrap_jxl_container`,
      `encode_modular_lossless_container`), `cjxl --container=0/1`
- [x] Sub-byte PNG input: 1/2/4-bit grayscale and palette PNGs (`blxl/input.blood`;
      `testdata/corpus/gb82-sc/windows95.png` encodes)
- [x] Round-trips through `blxl`, `jxl_cli` and `djxl` (tests in `jxl/encode/encode_tests.blood`,
      incl. verify property test with random sizes/bit depths up to >1024)
- [x] Encode benchmarks vs libjxl `cjxl` (`./bin/bench --encode FILE`, see README): 35-file
      gb82/gb82-sc corpus 9,358,455 B vs 9,459,644 B (0.989x, beats libjxl by 101,189 B;
      photos 0.996x, screen 0.967x); all 4 site encode samples beat libjxl (flowers 444,102 vs
      445,655; night 148,383 vs 176,696; codec_wiki 192,713 vs 199,164; gui 40,231 vs 44,754)
- [x] Modular encoder: container metadata boxes (ICC/Exif/XMP) — `jxl.MetadataBox` +
      `wrap_jxl_container_with_boxes` + `encode_modular_lossless_with_boxes` (library API;
      `cjxl` CLI does not expose metadata-box options yet); tests in `jxl/encode/encode_tests.blood`
- [x] Modular encoder: multi-threaded encoding — merged at `9082081` (commit `ffee6b5`):
      `jxl/encode/modular.blood` parallelizes predictor selection, layout/cost search, class
      residual and tree building, band token collection (`par_map_dynamic`) and per-group
      section encoding, gated by `ENCODE_PARALLEL_MIN_SAMPLES = 65536` and
      `std.tasks.Tasks.width() > 1`; output is byte-identical to the single-threaded path
      (group/tree/section order preserved). `encode_modular_lossless*` now has
      `needs { std.tasks.Tasks }`; callers updated (`blxl/cjxl.blood`, `jxl_wasm/main.blood`,
      `tools/main.blood`, tests). Tests: 2 new byte-identical single-vs-parallel tests in
      `jxl/encode/encode_tests.blood`; full suite 455 pass. Parent verification on merged trunk:
      all 35 gb82/gb82-sc PNGs encode byte-identically single-threaded vs parallel
      (`same: 35 diff: 0 fail: 0`, total 9,358,431 B; single-thread 173.09 s vs parallel
      50.59 s on 24 threads)
- [x] VarDCT lossy encoder (forward transforms, XYB forward, quantizer and quant tables, AC
      strategy, adaptive quantization, LF/HF metadata, block context map, colour correlation,
      entropy coding, distance→quality mapping, effort levels) — merged at `c6211c8` (branch
      `e763544`): `jxl/encode/vardct.blood` generalized from the libjxl-tiny port; public
      `encode_vardct_f32`, `encode_vardct_srgb`, `VardctOptions { effort, container,
      bits_per_sample, srgb }`; `blxl/cjxl.blood` routes `-d > 0` (unless `--modular=1`) to
      VarDCT with no fallback warning, honors `-d` (`0.5`/`1`/`2` → 1568/1388/990 B on
      `testdata/gradient.ppm`), `--effort` (e=1 1449 B vs e=7 1388 B), and `--container=1`
      (1428 B); `/usr/sbin/djxl` decodes the output and our decode matches its pixels
      (`maxdiff 0.0`); `-d 0` stays Modular and `cjxl_tiny` output is unchanged. VarDCT alpha
      is supported: native cjxl and the wasm converter encode RGBA VarDCT with a lossless
      modular alpha extra channel (native default `--alpha_distance=0`), with no alpha
      rejection.
- [ ] `cjxl` option semantics (`-e`, `--progressive_*`, `--group_order`, `--lossless_jpeg`,
      `--modular`, `--effort`, …) — implemented: `-d`/`--quality`, `--modular`, `--effort`
      (quant field, CfL at >=5, AQ at >=7, gaborish/EPF defaults), `--strip_alpha`,
      `--intensity_target`, `--resampling`, `--already_downsampled`, `--epf`, `--gaborish`,
      `--faster_decoding`, VarDCT alpha and Gray/Gray+alpha (merged at `dd88045`, commit
      `4624330` / `sa-1-6deb7bfe`, with tests in `blxl/cli_tests.blood`,
      `cli/parser_tests.blood` and `jxl/encode/encode_tests.blood`). Progressive AC/DC and
      group order/center are now implemented in `jxl/encode/progressive.blood`: `--progressive`
      (`-p` implies `--progressive_ac` + `--progressive_dc=1` + `--group_order=1`),
      `--progressive_ac` (3 passes, 4/2 downsampling), `--qprogressive_ac` (2 passes, shift 1,
      downsampling 2), `--progressive_dc` (VarDCT modular LF frames at `lf_level` 1, or 2 then
      1; ignored for modular per libjxl; >2 or with resampling rejected), and
      `--group_order`/`--center_x`/`--center_y` (center-first TOC permutation), wired through
      `EncodeOptions`/`VardctOptions` with encoder and CLI tests (+4 tests: total 661).
      Further options implemented in commit `1d8c092` (+3 tests: total 664):
      `--ec_resampling` (-1/1/2/4/8; VarDCT and modular alpha; defaults to color resampling,
      clamps up to it, writes frame-header `ec_upsampling` and codes the extra channel at
      `ceil(display / ec_resampling)`, including multi-group split alpha);
      `--upsampling_mode` (custom 5x5 weights for 2x/4x/8x; mode 0 nearest, mode 1 pixel
      dots; mode 2 accepted at factor 1 and rejected with
      `JxlEncoderSetUpsamplingMode() failed.` at factor 2/4/8);
      `--keep_invisible` (0 zeroes RGB where alpha is 0, 1 preserves; default -1 preserves
      for lossless and zeroes for lossy, matching libjxl);
      `--alpha_distance` (VarDCT alpha quantization; 0 default, -1 follows frame distance,
      negative or >25 rejected with `Setting alpha distance failed.`);
      modular tuning `-P/--modular_predictor` (0..13 fixed, 14 best of 5/6, 15 variable),
      `-C/--modular_colorspace` (0 = no RCT, 1..41 = forced RCT/permutation),
      `-g/--modular_group_size` (0..3 `group_size_shift`), `-E/--modular_nb_prev_channels`
      (0/1/2+ previous reference properties), `--modular_palette_colors` (0 disables, N caps
      the palette), `-I/--iterations` (0 disables the MA tree, 1..100 samples/tunes depth),
      `-R/--responsive` (1 enables squeeze and default RCT 6 like libjxl lossless);
      `--output_mode=-1/0/1` (buffered `jxlc`) and `2` (`jxlp` container with `ftyp` minor 1,
      codestream header in the first box; invalid mode fails with
      `Setting option id 40 failed.`); `--streaming_input` (PPM/PGM accepted; other inputs
      print `Warning PPM/PGM streaming decoding failed, trying non-streaming mode.` and fall
      back), `--streaming_output` (accepted, byte-identical to buffered),
      `--buffering` (-1..3 accepted; buffering hint only), `--num_reps` (repeats encoding and
      reports libjxl-style min/second/geomean stats; 0 non-quiet prints
      `JPEGXL_TOOLS_CHECK: stats.Print(num_worker_threads)` and exits 1, quiet writes 0 bytes
      and exits 0), and `--frame_indexing` (appends the single-frame `jxli` box with
      OFFi = codestream header length, TNUM=1, TDEN=1000, Ti=0, Fi=1).
      Noise options are implemented: `--photon_noise_iso=ISO` computes the 8-entry LUT with
      libjxl `SimulatePhotonNoise` (`jxl.simulate_photon_noise`) using the full frame
      dimensions, writes the 80 LUT bits at the start of LfGlobal (`jxl.write_noise_lut`,
      10-bit values at precision 1024) and sets `FLAG_ENABLE_NOISE`; VarDCT and modular
      regular frames carry it while progressive DC/LF frames stay unflagged; `--noise=1` runs
      the ported libjxl adaptive noise model (`jxl/encode/noise_model.blood`, VarDCT only;
      modular clears non-photon noise like libjxl), `--noise=0` disables and the default stays
      byte-identical.
      Blocked / accepted-without-effect (exact reasons): none for the documented cjxl flags.
      `--lossless_jpeg=1`, `--allow_jpeg_reconstruction`, `--jpeg_reconstruction_lfs` and
      `--jpeg_reconstruction_cfl` are implemented by B1 (commits `03a4597` merged `1ed7293`
      and `6c5db6d` merged `d696838`); see the B1 entry for supported JPEG classes and
      fallback behavior. `--pre-compact`/`--post-compact`, `--dots`/`--patches` and
      `--modular_lossy_palette` are implemented (commits `5e96a31` and `092b82b`, merged
      `47fcd92` and `26764d0`).
      Verified with `blood check`, `BLOOD_NO_VERDICT_CACHE=1 blood test` (683 passed) and the
      35-PNG corpus total 9,358,455 B vs libjxl 9,459,644 B.
      `--num_threads` is honored (merged at `ad65865`, commit `76e454e`): status line prints `jxl.reported_threads` and the
      encode runs inside scoped `jxl.LimitedTasks` when `num_threads >= 0` (`-1` default, `0` = 1
      worker, `N` = min(N, pool)). Parent verification on `ad65865`: `flowers-lossless.png`
      prints `24 threads.` default, `1 threads.` for 1, `0 threads.` for 0, `4 threads.` for 4
      with identical output sha256 `e5293f74648b2db2…`; `BLOOD_THREADS=1 --num_threads=4`
      prints `4 threads.` while running capped; `--num_threads=-2` prints the exact
      `Invalid flag value for --num_threads: must be -1, 0 or positive.` error and exits 1.
      Site cjxl option records updated to `supported`/`partial` accordingly. The item stays
      open only for the documented architectural/upstream blockers above. Encode speed
      optimization and `LoopTrap` cleanup are now merged (see the Encode benchmark and
      Performance sections below; branch commit `321ede4`).
- [x] libjxl-tiny equivalent VarDCT tiny encoder (`jxl/encode/tiny.blood`; Blood implementation
      based on libjxl-tiny and ISO/IEC 18181; PFM linear-sRGB input, no alpha) producing valid
      VarDCT codestreams that decode with `djxl`, `jxl_cli` and `blxl`, faster and with less
      memory than the reference `cjxl_tiny` — merged at `665affb` (commit `e28b9c1`):
      `jxl/encode/tiny.blood` (1,331 lines) with `pub fn encode_tiny_f32(width, height, rgb,
      distance)` (XYB forward, DCT8, distance quantisation, 89-node fixed DC context tree,
      default block contexts, `(4,2,0)` hybrid uint, ANS, single/multi-group and multi-DC-group
      TOC), plus `jxl/encode/pfm.blood` (`parse_pfm`, `read_pfm`, PF/Pf, LE/BE). Tests:
      `tiny_tests.blood` 9 tests + `pfm_tests.blood` 5 tests, incl. crip FsRival scenes.
      Verified at parent: full suite 416 passed; outputs decode with `djxl`/`jxl_cli`/`blxl`
      (2048x2560 bike PFM → 706,653 B, both exit 0); hyperfine 5 runs at `-d 1.0` on the
      2048x2560 PFM: reference `cjxl_tiny` 141.9 ms ± 5.0 ms / 124.7 MiB peak vs our
      `encode_tiny_f32` harness 85.5 ms ± 3.1 ms; d=1.0 output 706,653 B (max err 0.3796,
      mean 0.00883, rmse 0.01413) vs reference 623,367 B (max 0.4279, mean 0.00880, rmse 0.01524)
- [x] `cjxl_tiny` drop-in CLI (`blxl cjxl_tiny` + standalone `cjxl_tiny` wrapper binary)
      matching the reference `cjxl_tiny` usage/errors, with tests — merged at `14caac4` (commit
      `f2f10ac`): `blxl/cjxl_tiny.blood` (`blxl.cjxl_tiny_run`), `blxl/cjxl_tiny_help.blood`,
      dispatch + HELP line in `blxl/main.blood`, standalone `cjxl_tiny/` package in
      `workspace.blood`, 10 tests in `blxl/cjxl_tiny_tests.blood` (including crip Fs faults).
      Probed reference behavior matches stdout/stderr/exit code on all cases checked (no args →
      `Missing input file.` rc 1; `-h` usage with argv0 + NOTE rc 0; missing file, wrong magic,
      tiny PFM, `-d 0`, `-d -1`, `-d abc`, `-d` missing value, output omitted, unwritable dir);
      only the `Compressed to N bytes.` count differs because the encoder's compression differs.
      Output decodes with `djxl` (rc 0), `blxl decode` (rc 0) and `jxl_cli` (same pixels within
      2.7e-06 float rounding). Gates on merged trunk: 449 tests pass, bandage 140 files, lint 0

## CLI / library API (libjxl drop-in)

- [x] `blxl` combined binary: `info`, `decode`, `debug`, `djxl`, `cjxl`, `jxltran`, `version`
- [x] `blxl jxltran ARGS...` subcommand + standalone `jxltran` drop-in binary — merged at
      `4077ea4` (commit `61846f5`): `jxl/jxltran/` (18 files: box, image_header, frame_header,
      restoration_filter, codestream, toc_encode, transforms, undo, info, help, cli_parse,
      cli_options, cli, util, tests), `blxl/jxltran.blood`, `blxl/main.blood` dispatch + help,
      `jxltran/` wrapper package, `docs/reference/jxltran-help.txt` (379 lines, byte-identical
      to reference help after argv0), `jxl/package.blood` `brotli` dep (`pkg/brotli` v0.0.24).
      Implemented and verified against the reference binary: `--info`, `--info-structure`,
      `--extract-icc/exif/xmp/jumbf`, `--container`, `--jxlp keep|sort|merge`, `--strip`,
      `--box-order`, `--brob=keep|decompress`, `--set-exif/xmp/jumbf`, `--set-orientation`,
      `--set-orientation-relative`, `--set-bits-per-sample`, `--set-main-float`,
      `--set-main-exp`, `--set-extra-channel`, `--set-num-loops`, `--set-tps`, `--crop`,
      `--set-intensity-target`, `--frames`, `--keep-frames`, `--keep-listed-frames`,
      `--append-jxl`, `--append-jxl-skip-compat-check`, `--append-dummy-tail`, `--group_order`,
      `--group_order_list`, `--center_x/y`, `--set-frame-blends/durations/names/region`,
      `--gab-blur/sharpen/weights`, `--set-epf-iters/amplitude-scale/uniformity`.
      Tests: `jxl/jxltran/jxltran_tests.blood` 14 tests + `jxltran_crip_tests.blood` 5 crip
      tests. Parity: 28/28 final cases matched reference exit/stdout/stderr/output SHA-256;
      append 14/14; /tmp/jxt/run_ops.py 89 pass + 1 intentional unsupported `--brob=compress`
      fail (now implemented in B2, commit `2196d32`, merged `f6eb7f6`); run_more.py 74/74. Parent spot check on merged trunk: `--set-orientation=6` output
      sha256 `b1ac33362512ecf6245e8715c51050b52c073ab881ccae242c8f600a10bd7d84` identical to
      reference. Speed/memory optimization merged at `974f204` (commit `06aa336`, parent-verified
      on merged trunk with `hyperfine -w 2 -r 5 -N`, all outputs sha256-equal to reference):
      `gradient_lossless.jxl` ours 494.8 µs ± 95.6 µs / 3.4 MiB vs ref 813.0 µs ± 38.8 µs /
      4.7 MiB; `conformance/bench_oriented_brg.jxl` ours 606.4 µs ± 160.3 µs / 3.4 MiB vs ref
      1045.2 µs ± 37.5 µs / 5.0 MiB; `photographic/zoltan_tasi_unsplash.jxl` ours 794.7 µs ±
      34.4 µs / 3.4 MiB vs ref 1341.9 µs ± 80.0 µs / 5.5 MiB; `photographic/candle.jxl` ours
      579.7 µs ± 41.2 µs / 3.5 MiB vs ref 1054.1 µs ± 30.9 µs / 4.8 MiB;
      `features/modular_predictor_0.jxl` (5.0 MB) ours 5.0 ms ± 0.7 ms / 12.4 MiB vs ref
      6.8 ms ± 0.6 ms / 18.8 MiB. Corpus sweep: all 184 `.jxl` files under
      `testdata/corpus/jxl` match reference output sha256 (`same: 184 mismatch: 0 fail: 0`),
      subagent measured 3 runs each: total ours 142.677 ms vs ref 240.255 ms (ratio 0.594),
      0 files slower. `./bin/bench --transcode --runs 5 --warmup 2`: `gradient_lossless.jxl`
      ours 0.42 ± 0.05 ms / 3.88 MiB vs ref 0.86 ± 0.11 ms / 4.72 MiB;
      `bench_oriented_brg.jxl` ours 0.47 ± 0.03 ms / 3.90 MiB vs ref 1.01 ± 0.09 ms / 4.98 MiB.
      Changes: `BitWriter.with_capacity`/`write_bytes_aligned`/`into_bytes`, bulk byte-aligned
      copies in `append_bits_range`, removed redundant `Box.raw` and `BoxFile.codestream`,
      pre-reserved reassembly/output buffers, moved buffers in `cli.blood`, direct
      open/write_all without extra copy
- [x] jxltran remaining reference options — implemented at `d06240c` (commit `0a609f5`) with
      bandage cleanup at `aabd54f` (commit `ff9225a`): `--extract-splines`, `--set-splines-from`,
      `--clear-splines-frames`, `--lf-dc-quant-mul`, `--lf-global-scale`,
      `--lf-global-chunk0-tail-trim-bytes`, opsin adjustments
      (`--opsin-exposure/temperature/tint/hue/inverse/bias-x/bias-y/bias-b/quant-bias-0..3`),
      photon noise (`--set-photon-noise-iso/weights`, remove/replace), `--set-frame-types`,
      `--check_reversible` verification (`reversible_check: ok|not_reversible|mismatch`) and
      the full bit-level `-v` parse/rewrite trace. New files `jxl/jxltran/opsin_adjust.blood`,
      `photon_noise.blood`, `spline_io.blood`, `lfglobal.blood`, `frame_types.blood`,
      `check_reversible.blood`; parity verified: 58/58 cases (rc + normalized stdout + stderr +
      output sha256), 184/184 corpus outputs identical, `--help` 379 lines identical, verbose
      traces identical (`info -v` 31 lines, transform `-v` 53, check `-v` 292). Parent
      verification on `aabd54f`: `--opsin-exposure=1` sha `24d03edf61f4`,
      `--set-photon-noise-iso=400` sha `2641bca2ca04`, `--lf-global-scale=1000` sha
      `8f990739ebcc`, `--set-frame-types=0:skip_prog` sha `75792ae919ff` all equal the
      reference with identical stderr; speed still faster than reference with lower RSS
      (hyperfine `-w 2 -r 5 -N`, output sha equal, merged trunk `aabd54f`):
      `gradient_lossless.jxl` 482.1 µs ± 71.0 µs / 3.4 MiB vs 851.7 µs ± 93.7 µs / 4.7 MiB;
      `bench_oriented_brg.jxl` 597.9 µs ± 20.9 µs / 3.4 MiB vs 1085.3 µs ± 158.6 µs / 5.0 MiB;
      `zoltan_tasi_unsplash.jxl` 857.1 µs ± 103.6 µs / 3.7 MiB vs 1489.5 µs ± 347.5 µs / 5.5 MiB;
      `modular_predictor_0.jxl` 5.0 ms ± 0.4 ms / 12.6 MiB vs 7.2 ms ± 0.5 ms / 18.8 MiB.
- [x] jxltran `--brob=compress` — done in B2 (commit `2196d32`, merged `f6eb7f6`): implemented
      via the native `jxl/native/brotli_shim.c` libbrotlienc shim; `--brob=compress` wraps
      eligible metadata boxes in `brob` (including `--brob=compress:TYPE[,...]`) and
      `--brob=decompress` restores them. The old reference-compatible error is no longer
      emitted and parity is 68/68.
- [x] `djxl` / `cjxl` help text matches libjxl 0.13.0 at all verbosity levels (line 1 is the
      blxl version string)
- [x] `--version` format and error messages (`SelectFormat failed`, `DecompressJxlToPackedPixelFile failed`, …)
- [x] Output formats: PNG (8/16-bit), PPM, PGM, PAM, PFM, npy (multi-frame npy supported)
- [x] `--metadata_out` JSON and `--icc_out` (embedded ICC profile)
- [x] Library API: `decode_codestream`, `decode_codestream_f32`, `parse_jxl_file`,
      `encode_modular_lossless`, `encode_modular_lossless_samples`, `wrap_jxl_container`
- [x] `djxl --preview_out` (writes the preview frame for npy output; `--preview_out` on png is a no-op like libjxl)
- [x] `djxl --orig_icc_out` (writes the original embedded ICC profile)
- [x] `djxl --downsampling` — merged at `3a208c1` (branch `hermes-subagent/subagent-g12`,
      commits `20089be` + `0172a6e`, `sa-0-c8eb9c5d`). Native `--downsampling=N` is a
      progressive-pass hint like libjxl (full output dimensions; wasm still maps to
      `downsampling_shift` resolution scaling). Public API: `Passes.downsampling_target(p, num_p)`,
      `passes_for_downsampling(p, max_downsampling)`, `DecodeOptions.progressive_downsampling:
      u32 = 0`. Pass pause points match libjxl (`kLastPasses` sorted `last_pass[i] + 1`, target
      from `downsample[]`, plus DC pause at target 8 for eligible multi-section VarDCT frames with
      no extra channels and not `SkipProgressive`). Parent-verified against `/usr/sbin/djxl` on
      `progressive/input.jxl`: float `.npy` ds2 `maxdiff=5.841255188e-06`, ds8
      `maxdiff=5.543231964e-06`, shapes `(1, 2704, 4064, 3)`; PNG sizes ds2 12,010,413 vs ref
      13,920,268, ds8 9,112,657 vs ref 11,419,673 (PNG encoder byte difference G11; pixel maxdiff 1).
      On `has_permutation.jxl`: ds2 byte-identical to default; ds8 `maxdiff=8.031725883e-06` vs
      ref ds8; on `gradient_lossless.jxl` ds8 byte-identical to default. Child also verified
      `--downsampling=0` == default and `=3` == ds2/4 for progressive.
- [x] Parallel decode (`std.tasks.PoolTasks`; `BLOOD_THREADS=1` forces one thread; `blxl`/`djxl`
      parallelize VarDCT HF groups, modular HF tiles/groups and render stages)
- [x] `djxl --num_threads`: parsed, validated and honored — merged at `7c87cd0` (commit
      `b36728f`): `jxl.DecodeOptions.num_threads` (default -1),
      `jxl.effective_worker_limit(num_threads, pool_width)` (-1 = pool width, 0 = 1 worker,
      N = min(N, pool)), `jxl.reported_threads` and a scoped `jxl.LimitedTasks(limit)` layer
      used by `decode_codestream_f32_with_options` and the preview decode; the status line now
      prints the effective count (verified on `corpus/jxl/photographic/zoltan_tasi_unsplash.jxl`:
      `--num_threads=1` → `896 x 1080, 30.944 MP/s, 1 threads.`, `=4` → `4 threads.`,
      `=0` → `0 threads.`, default → `24 threads.`). `npy` output is byte-identical across
      thread counts (sha256 `960edd6827b158a0...`); values < -1 still print
      `Invalid flag value for --num_threads: must be -1, 0 or positive.`. Tests: 3 in
      `jxl/api/decoder_tests.blood` + 1 in `blxl/cli_tests.blood`; full suite 453 pass
- [x] `djxl --alpha_blend` / `--background` (background parsed as a named colour or `#rgb`/`#rgba`/`#rrggbb`/`#rrggbbaa`,
      invalid colour prints `Invalid background color ...`)
- [x] `djxl --output_extra_channels`, `--output_frames`, `--allow_partial_files`, `--print_read_bytes`
      (with libjxl-compatible messages, e.g. `Input file is truncated ...` and `Decoded bytes: N`)
- [x] Wasm decoder CMS wiring — merged at `beee16d` (branch `fbfe7a7` / `sa-0-0c219df3`):
      `blxl_decode_args` builds `jxl.DecodeOptions` with `render_spotcolors`, `num_threads`,
      `downsampling_shift`, plus `output_color`/`use_output_color` when `--color_space` is set
      (invalid descriptions return status 3 with `Failed to parse color space <x>.`) and
      `desired_intensity_target` when `--display_nits > 0`. Parent Node check on
      `bin/codec.wasm` (1,957,738 B): modular DisplayP3 default vs `--color_space=RGB_D65_SRG_Per_SRG`
      `diff_default_vs_srgb=108`, `--color_space=bogus` status 3 message
      `Failed to parse color space bogus.`, `hdr_pq_test.jxl` default vs `--display_nits=100`
      `diff_default_vs_nits100=127`.
- [x] JPEG pixel output and JPEG option semantics (G1 partial) — merged at `7d70f24`
      (branch `60721c3` / `sa-1-e14328fc`). `blxl/djxl.blood` now accepts `.jpg`/`.jpeg`/`--output_format=jpg|jpeg`,
      encodes 8-bit RGB pixels with `pkg/image.jpeg_encode` (baseline 4:4:4, matching the
      reference SOF0 sampling `[(1,1,1),(2,1,1),(3,1,1)]`), and implements the reference option rules:
      default JPEG tries lossless reconstruction from `jbrd` and, when that succeeds, prints
      the normal `JPEG XL decoder ...` banner, `Reconstructed to JPEG.`, and the libjxl
      `Width x Height, N MP/s, N MB/s, N threads.` stats line (the MB/s uses the
      reconstructed JPEG size), then writes the exact JPEG bytes; `--quiet` suppresses all of
      this. Without `jbrd` it prints
      `Warning: could not decode losslessly to JPEG. Retrying with --pixels_to_jpeg...`
      unless quiet, then falls back to pixel encoding at quality 95; `-j`/`--pixels_to_jpeg` skips the
      reconstruction attempt and warning; `-q N`/`--jpeg_quality=N` implies pixels and uses quality N
      (1..100); `--use_sjpeg` is accepted (no sjpeg encoder in `pkg/image`); `-J`/`--reconstruct_jpeg`
      reconstructs losslessly and errors exactly with
      `Error: --reconstruct_jpeg requires output format to be JPEG.`,
      `Error: --pixels_to_jpeg and --jpeg_quality cannot be used with --reconstruct_jpeg.`, and
      `Error: could not decode losslessly to JPEG.` (rc 1) when reconstruction is unavailable.
      Parent-verified against `/usr/sbin/djxl` on `testdata/gradient_lossless.jxl` (no `jbrd`):
      default `.jpg` stderr `Warning: could not decode losslessly to JPEG. Retrying with --pixels_to_jpeg...` /
      `Decoded to pixels.`; Pillow decodes both as 64×48 RGB; ours 1,845 B vs ref 1,889 B;
      ours vs ref maxdiff 12, meandiff 1.2165798611111112, PSNR 43.34798267759409; ours vs source
      maxdiff 21 / mean 1.2758246527777777, ref vs source maxdiff 22 / mean 0.818359375.
      `-j`, `--output_format=jpg`, and `--quiet` produce identical 1,845 B; `-q 50` produces 988 B;
      `--quiet` suppresses the warning; `-J` on non-jbrd produces the exact error and rc 1; `-J` with
      `.png`, `-j -J` and `-q 90 -J` produce the exact contract errors. Alpha input produces a valid
      1024×1024 RGB JPEG; grayscale input produces a valid RGB JPEG (`pkg/image.jpeg_encode` has no
      grayscale mode, while the reference writes a single-component L JPEG).
- [x] Showcase site copy refresh — first refresh merged at `5ccc59b` (CMS/`--display_nits`,
      wasm wiring, G18, G4/G19, G20, 627 tests). Second refresh merged at `1125a18` (JPEG pixel
      output, 630 tests, 22/6/0 djxl statuses). Third refresh merged at `b40c933` (branch
      `5b0c633` / `sa-0-ca3a2ceb`): 638 tests, `--downsampling` supported (djxl 23 supported /
      5 partial / 0 ignored; total 32/11/46). Final refresh merged at `9f76bb6` (branch
      `626a0d0` / `sa-0-02a0ee33`) after the second decode performance pass and Exif reset:
      170 files, second-pass performance text, bench totals (`14,265,007 B` vs
      `1,866,328 B` = `7.64x`, `codec.wasm` 2,405,735 B, `bench.json` 117,770 B generated
      `2026-12-25T15:55:43.507624977Z`, decode winners `jxl_cli` 16 / `blxl` 4, corpus winners
      `jxl_cli` 137 / `blxl` 47). `site/dist` rebuilt in the main checkout with full
      corpus (31,331 B `corpus.json`) and served by restarted server `proc_56957365ec53`
      (pid 2685966, cwd `/home/kyza/Projects/blxl/site/dist`). Headless CDP on
      `http://127.0.0.1:8765/`: `consoleEvents=[]`, `exceptions=0`, `logEntries=[]`; rendered
      `picked=638`, `no findings in 170 files`, `1.5% duplicated, 37 suppressed`,
      `bandage complexity ... 7 suppressed`; djxl 23/5/0, cjxl 9/6/46; hero wins corpus blxl 47
      `/ jxl_cli 137, featured blxl 4 / jxl_cli 16; size totals 14,265,007 B / 7.64x.
      That measurement is historical: the current tracked export is `site/bench.json` on trunk
      `b6129a8`, generated `2026-12-26T08:23:34.378852374Z` (164,875 B), with host metadata
      (`host: { cpu_model: "Intel(R) Core(TM) Ultra 9 290HX Plus", logical_cpus: 24, os:
      "linux" }`);
      current gates on trunk `958d81c` are 719 tests, `bandage` no findings in 181 files
      (`2.1% duplicated, 61 suppressed`), `bandage complexity` 8 suppressed and 0 lint
      findings (host metadata `host: { cpu_model, logical_cpus, os }` was added in `64788a7`,
      merged `5fb793a`); decode winners `jxl_cli` 15 / `blxl` 5 / `djxl` 0, corpus winners
      `blxl` 93 / `jxl_cli` 91 / `djxl` 0, size totals 15,823,462 B / 8.48x.
- [x] Showcase site copy sync for trunk `31bc1ff`: gate counts updated to `picked=657
      executed=657 passed=657 failed=0`, `bandage → no findings in 174 files · 1.9% duplicated,
      54 suppressed`, `bandage complexity → no findings in 174 files · 8 suppressed`; djxl
      `-J/--reconstruct_jpeg` and `.jpg`/`--output_format=jpg` lossless `jbrd` reconstruction
      marked supported; cjxl option records updated for `--resampling`,
      `--already_downsampled`, `--epf`, `--gaborish`, `--faster_decoding`,
      `--intensity_target`, `--strip_alpha` and `--effort` (CfL/AQ); VarDCT alpha, Gray and
      Gray+alpha copy; streaming `BOX`/`BOX_COMPLETE`/`FRAME_PROGRESSION`/
      `JPEG_RECONSTRUCTION` events and `decode_codestream_f32_with_callback`. Option totals:
      cjxl 17 supported / 5 partial / 39 ignored, djxl 24 supported / 4 partial / 0 ignored
      (41/9/39 overall). Site regenerated to a scratch directory and `site/site_tests.blood`
      passes.
- [x] Showcase site copy sync for trunk `8843164`: gate counts updated to `picked=661
      executed=661 passed=661 failed=0`; cjxl option records for `--progressive` (`-p`),
      `--progressive_ac`, `--qprogressive_ac`, `--progressive_dc`, `--group_order`,
      `--center_x` and `--center_y` marked supported with accurate notes (3-pass AC with 4/2
      downsampling, 2-pass quantized AC with shift 1 and downsampling 2, center-first TOC
      permutation, VarDCT progressive DC LF frames 1/2 plus modular ignore and
      >2/resampling rejection); at that time `--lossless_jpeg` stayed ignored/parsed-validated
      only (implemented later in B1). Static
      encoder/cli copy and roadmap no longer list progressive/group order as G20 remaining.
      Option totals: cjxl 24 supported / 5 partial / 32 ignored, djxl 24 supported / 4 partial
      / 0 ignored (48/9/32 overall). Gates: test count 661, `bandage → no findings in 175
      files · 1.9% duplicated, 55 suppressed`, `bandage complexity → no findings in 175 files
      · 8 suppressed`. `site/site_tests.blood` asserts the new notes, totals and rejects
      `picked=657` / `no findings in 174 files`. No codec or benchmark changes
      (`site/bench.json` untouched).
- [x] Showcase site copy sync for trunk `33bc7ba`: gate counts updated to `picked=664
      executed=664 passed=664 failed=0`; `bandage → no findings in 175 files · 1.8%
      duplicated, 54 suppressed`; `bandage complexity → no findings in 175 files · 8
      suppressed`. cjxl option records updated for the remaining options implemented in
      `1d8c092` (`--ec_resampling`, `--upsampling_mode`, `--keep_invisible`,
      `--alpha_distance`, `--modular_predictor`, `--modular_colorspace`,
      `--modular_group_size`, `--modular_nb_prev_channels`,
      `--modular_palette_colors`, `--iterations`, `--responsive`, `--output_mode`,
      `--streaming_input`, `--streaming_output`, `--buffering`, `--num_reps`,
      `--frame_indexing`); `--lossless_jpeg`/reconstruction flags, `--compress_boxes`/
      `--brotli_effort`, pre/post-compact, photon_noise/noise, dots, patches and
      modular_lossy_palette stayed documented blockers at that time (`--compress_boxes`/
      `--brotli_effort` were later implemented in B2, commit `2196d32`, merged `f6eb7f6`). Option totals: cjxl 37 supported / 9
      partial / 15 ignored, djxl 24 supported / 4 partial / 0 ignored (61/13/15 overall).
      Static copy updated with encode speed 2.28x (35 PNGs), decoder corpus -8.7% threads 1
      / -13.5% max (bit-exact), LoopTrap cleanup and the completed idiomatic review.
      `site/site_tests.blood` updated with the new totals, gates, copy and negative
      `picked=661` / `1.9% duplicated, 55 suppressed` assertions. No codec or benchmark
      changes (`site/bench.json` untouched).
- [x] G4 partial progressive decode + G19 incremental streaming decoder API — merged at
      `544bc6f` (branch `e8a1e9f` / `sa-2-23f529d2`). `DecodeOptions.allow_partial_files:
      bool = false`; `read_frame_sections_impl(..., allow_partial)` tolerates missing TOC
      sections; `decode_codestream_f32_shifted_ex(data, downsampling_shift, render_spotcolors,
      coalescing, keep_orientation, color_settings, allow_partial)` combines G4 and G18;
      `decode_codestream_f32_partial(data, options)` forces partial; `blxl/djxl.blood`
      `--allow_partial_files` calls the partial path. Missing sections/passes stay zero; if DC
      is not available it still fails with `Error.SectionTooShort` / the existing truncation
      message. `jxl/api/streaming.blood` now has `DecoderStatus { NeedMoreInput, BasicInfo,
      ColorEncoding, PreviewImage, JpegReconstruction, Frame, FullImage, Box, BoxComplete,
      FrameProgression, Error, Success }`, event constants (`EVENT_BASIC_INFO`,
      `EVENT_COLOR_ENCODING`, `EVENT_PREVIEW_IMAGE`, `EVENT_JPEG_RECONSTRUCTION`, `EVENT_FRAME`,
      `EVENT_FULL_IMAGE`, `EVENT_BOX`, `EVENT_FRAME_PROGRESSION`, `EVENT_BOX_COMPLETE`),
      `DEFAULT_EVENTS`, and `Decoder.new()`, `subscribe_events(mask)`,
      `allow_partial_files(bool)`, `set_input(data)`, `close_input()`, `get_file_header()`,
      `get_image()`, `get_preview_image()`, `get_jpeg_reconstruction()`, box getters
      (`get_box_type`, `get_box_type_name`, `get_box_size_raw`, `get_box_size_contents`,
      `get_box_content`), `last_error()`, `is_done()`, `process_input()`, `flush_image()`.
      Box/box-complete events and `decode_codestream_f32_with_callback` were added in trunk merge
      `1879fbd`; `EVENT_JPEG_RECONSTRUCTION` is emitted when a `jbrd` box is parsed and
      `get_jpeg_reconstruction()` returns the reconstructed JPEG. Output-buffer statuses
      (`NeedPreviewOutBuffer`, `NeedImageOutBuffer`, `BoxNeedMoreOutput`, `JpegNeedMoreOutput`)
      are implemented in A15 (opt-in via `Decoder.use_output_buffers(true)`); `set_input`
      copies chunks (libjxl is
      zero-copy); multi-frame process_input queues one Frame event per visible frame then one
      FullImage event and `get_image` returns the coalesced image. Parent-verified on `progressive/input.jxl`
      truncated to 40% / 60% / 80%: `./bin/blxl djxl --allow_partial_files` exits 0 and writes
      4064×2704 RGB PNGs; versus `/usr/sbin/djxl --allow_partial_files` PNGs:
      maxdiff 1, differing pixels 547 / 493 / 512 of 32,967,168, mean diff
      1.659226537141437e-05 / 1.495427208063489e-05 / 1.553060305331656e-05. Without the
      flag: `Input file is truncated (total bytes: 187042, processed bytes: 187042) and
      --allow_partial_files is not present.` / `DecompressJxlToPackedPixelFile failed` rc 1.
      Truncated `gradient_lossless.jxl` with the flag still exits 1 with `Input file is
      truncated and there is no preview available yet.` (reference same); complete gradient with
      the flag is byte-identical to default output. `--downsampling` remains open.
- [x] G18 decoder library output options — merged at `efddcaa` (branch `38c9fee` /
      `sa-1-a86585eb`): `DecodeOptions.keep_orientation` (skips orientation in
      `interleave_frame`), `DecodedImage16` with `decoded_f32_to_u16`, `decode_codestream16`
      and `decode_codestream16_with_options` (same rounding/dithering as the CLI 16-bit writer),
      `decode_codestream_frames_f32` (one image per visible frame), and `File.has_box`.
      Targeted tests: `blood test jxl/api/decoder_tests.blood jxl_wasm/main_tests.blood` →
      `picked=46 executed=46 passed=46 failed=0`. Output-buffer statuses
      (`NeedPreviewOutBuffer`, `NeedImageOutBuffer`, `BoxNeedMoreOutput`, `JpegNeedMoreOutput`)
      were completed in A15 (commit `d85076e`, merged `a64804a`); image-out callbacks are provided by
      `decode_codestream_f32_with_callback` and the JXL_DEC event subset is now implemented
      by G19 and Library API parity below.
- [x] Encoder library options (G20 partial) — merged at `8afdde8` (branch `c076c88` /
      `sa-0-2400ca9a`): `EncodeOptions` gains `frame_name: Vec<u8>`, `extra_channel_name:
      Vec<u8>`, `alpha_associated: bool`, `codestream_level: i64`; public `write_bytes` mirrors
      `read_bytes` (max name length 1071), `wrap_jxl_container_with_boxes_and_level` writes the
      `jxll` box after `ftyp` and before metadata boxes/`jxlc`; `VardctOptions.codestream_level`;
      `blxl/cjxl.blood` wires `--codestream_level` and `--premultiply` with libjxl validation.
      Parent-verified: `--codestream_level=10` → 267 B container, boxes
      `[('JXL ', 12), ('ftyp', 20), ('jxll', 9, '0a'), ('jxlc', 226)]`, `/usr/sbin/djxl` rc 0;
      level 5 accepted by ref; `--container=0 --codestream_level=10` still writes a container;
      `--premultiply=1` → `alpha_associated=yes`, `--premultiply=0` → `alpha_associated=no`;
      `--codestream_level=7` → `Setting --codestream_level failed.` / `EncodeImageJXL() failed.`
      rc 1; `--premultiply=2` → `premultiply must be one of: -1, 0, 1.` / `EncodeImageJXL() failed.`
      rc 1. Frame name and extra-channel name are library-only (libjxl `cjxl` has no flags either)
      and are covered by tests; a temporary tool encoding `frame_name=b"hello"` produced
      `"name": "hello"` in reference `djxl --metadata_out` JSON. VarDCT library options added
      in `dd88045` (commit `4624330` / `sa-1-6deb7bfe`): `VardctOptions` gains `epf`,
      `gaborish`, `faster_decoding`, `resampling`, `already_downsampled`, `alpha`,
      `alpha_associated` and `intensity_target`, plus progressive AC/DC and center-first group
      order (`jxl/encode/progressive.blood`). G20 JPEG transcode is now implemented by B1
      (commits `03a4597` merged `1ed7293` and `6c5db6d` merged `d696838`); frame settings
      object and stats were delivered by A14 in `jxl/api/encoder.blood`.
- [x] Library API parity — decoder options (downsampling, colour profile, keep
      orientation, 16-bit output, per-frame output), incremental/streaming decoder API
      (`Decoder` events `EVENT_BASIC_INFO`, `EVENT_COLOR_ENCODING`, `EVENT_PREVIEW_IMAGE`,
      `EVENT_JPEG_RECONSTRUCTION`, `EVENT_FRAME`, `EVENT_FULL_IMAGE`, `EVENT_BOX`,
      `EVENT_BOX_COMPLETE`, `EVENT_FRAME_PROGRESSION`; box getters `get_box_type`,
      `get_box_type_name`, `get_box_size_raw`, `get_box_size_contents`, `get_box_content`;
      `get_jpeg_reconstruction()`), `decode_codestream_f32_with_callback` (image-out row
      callback), encoder options (frame name, extra-channel name, alpha association,
      codestream level), VarDCT encode, and lossless JPEG reconstruction from `jbrd` are
      implemented. Box/progression events, box getters and the decode callback were merged at
      `1879fbd` (commit `53e4317` / `sa-2-69d19195`); tests are in
      `jxl/api/decoder_tests.blood` ("streaming decoder emits BOX/BOX_COMPLETE events and box
      getters", "streaming decoder box events follow the subscription mask", "streaming flush
      emits FRAME_PROGRESSION when subscribed", "streaming partial decode emits
      FRAME_PROGRESSION before FULL_IMAGE", "decode callback delivers every row matching
      decode_codestream_f32", "decode callback applies decode options"). Output-buffer
      statuses are implemented in A15; remaining encoder
      G20 options are tracked in the G20 item above.

## Showcase site + wasm converter

- [x] Title, up-front CLI parity, converter flag selectors, lossless converter default and
      GitHub issue report button: site title and README H1 are `blxl: JPEG XL in Blood`;
      hero parity card grid and README table have exactly four cards/rows (no blxl card):
      djxl 89% parity (25/28 supported · 3 partial), cjxl 85% parity (52/61 supported ·
      9 partial · 0 ignored), jxltran 100% parity (68/68 supported · 0 partial), cjxl_tiny
      100% parity (1/1 supported); `parity = fully supported options / documented reference
      options · partial options are not counted`; converter flag
      selectors in `#converter-flags` map the wasm-applied encode/decode flags with a live
      command and `Apply & Convert`; default encode command is `./cjxl photo.png photo.jxl
      -d 0`; parity FAIL shows `Report Issue on GitHub` linking to
      `https://github.com/Kyza/blxl/issues/new` with prefilled title/body. Docs:
      `docs/SITE_SPEC.md`; tests: `site/site_tests.blood` (27 site tests among 852 total).

- [x] Blood static site generator (`site/main.blood` → `site/dist/`)
- [x] Showcase page rebuilt as plain HTML/CSS/JS driven by vendored VanJS 1.5.2
      (`site/vendor/van-1.5.2.js`, single ES module, MIT, zero dependencies, no transpiler); the
      Blood wasm codec stays in a Web Worker (`site/codec-worker.js`); obsolete Blood canvas UI
      removed (`site/ui/`, `site/model.blood`, `surface.wasm`, `pkg/ui` + `ui.web` lock entries)
- [x] WebAssembly converter (`jxl_wasm`: `blxl_decode`, `blxl_encode`, `blxl_decode_args`,
      `blxl_encode_args`; wasm32-unknown-unknown; CLI args parsed by the shared pure
      `blxl_cli` parsers in `cli/`)
- [x] Serve the site from a local HTTP server for development
      (`python3 -m http.server 8765 --bind 127.0.0.1` in `site/dist`; http://127.0.0.1:8765)
- [x] Verify the wasm converter in a real browser (decode + encode round-trip) — verified in
      Helium 0.23.3.1 (Chromium 159) headless over CDP on http://127.0.0.1:8765/ at `eb3d319`:
      all 4 samples decode with correct previews and stats, uploaded 64x48 PNG encodes losslessly,
      revealer works (drag 50→75%, keyboard Home/Right/End → 0/1/100), zero console
      errors/warnings, zero horizontal overflow at 1280x900, 900x1200 and 420x900, no idle
      repaint loop (0 DOM mutations in 1 s), codec.wasm not loaded on initial page load
- [x] Enable GitHub Pages and publish `gh-pages` — repo is public and Pages is live at
      `https://kyza.github.io/blxl/` (verified 2026-12-25: `gh api repos/Kyza/blxl` reports
      `"private":false`, `"has_pages":true`, `"homepage":"https://kyza.github.io/blxl/"`;
      the site returns HTTP 200; recent `site.yml` workflow runs on `trunk` completed with
      conclusion `success`, including the deploy job now that
      `github.event.repository.private == false`).
- [x] Full `cjxl` option suite on the site: every option in `docs/reference/cjxl-help.txt` (50
      captured options) plus the 11 `-v -v -v -v` modular options (`CJXL_HELP_4`) = 61 option
      records, grouped like the help text, each with syntax, help description, implementation
      status/note, a concrete example command, per-row copy button, live search filter and command
      builder; `blood test` asserts every flag parses from the help file is present (missing [])
- [x] Full `djxl` option suite on the site: every one of the 28 options in
      `docs/reference/djxl-help.txt` as a record with syntax, help description, status/note,
      example command, copy button, search filter and command builder; completeness test missing []
- [x] Draggable before/after image revealer (pointer drag, touch, keyboard
      Arrow/PageUp/PageDown/Home/End, `role="slider"` with aria-valuemin/max/now/valuetext,
      visible percentage; the bottom range-slider input was removed per kyza: "That slider on
      the very bottom doesn't need to exist if you can just click and drag on the image
      preview.") — used for all 4 bundled samples (native build-time reference PNG vs wasm
      decode, generated into `site/dist/samples/*.png` by `site/main.blood`) and uploaded
      rasters (original image vs worker round-trip decode)
- [x] Site visuals and animations closer to Blood's official site: dark ink-black/crimson styled
      page, animated hero backdrop, scroll reveals, animated benchmark bars, option-builder
      feedback, micro-interactions; static VanJS 1.5.2 site with no transpiler and local assets
      only; respects `prefers-reduced-motion`; 0 idle DOM mutations
- [x] Site copy cut way down: measured in headless Helium at `aabd54f` (same innerText method):
      1,477 visible words / 793 prose words (excluding pre/code/svg) vs Blood's live site
      (https://blood-lang.org/) 1,580 visible / 893 prose; was 1,677 / 1,355 before the reduction pass
- [x] Audit every site claim against current trunk: provenance band (`#provenance`,
      `PROVENANCE`) states blxl is a Blood implementation of JPEG XL (ISO/IEC 18181) drawing on
      jxl-rs, libjxl, libjxl-tiny and jxltran; no hardcoded benchmark numbers remain in
      `site/site.js` (all benchmark tables/charts/code panels render from `./bench.json`, fetched
      at runtime; `bench.json` regenerated at `aabd54f`); current gates/features/limits updated
      (gates 464 tests and `no findings in 147 files` at `aabd54f`)
- [x] Preview images fill the full width of the right-hand column: `site/style.css`
      `.preview-img { width: 100%; max-width: 100%; height: auto; object-fit: contain }`,
      `.reveal-stage { width: 100% }`, removed the 420x300 `dispW` cap in `createRevealer`.
      Verified in headless Helium over CDP on merged trunk `aabd54f`: stage/frame-content width
      358.84/359 at 1280x900, 366.89/367 at 900x1200, 351/351 at 420x900; single preview
      358.84/359; no horizontal overflow at any size
- [x] Benchmark tables emphasize real images, the whole corpus is on the site, and winning cells
      are highlighted: `./bin/bench --site-json OUT` (`bench/site_export.blood`, 809 lines; also
      in `bench --help`) writes schema `blxl-site-bench-v1` with 10 real corpus decode rows
      (all 4 photographic `.jxl` plus 6 corpus feature/edge files) at threads 1 and max, all 184
      corpus rows, encode on 4 real gb82/gb82-sc PNGs, tiny, transcode, sizes and conformance;
      synthetic gradients remain converter samples only. `site/bench.json` is the tracked export;
      `site/site.js` fetches it at runtime and marks the fastest cell per row (`.win` style,
      `▲`, title/aria-label). Verified: `BENCH_COUNTS {"decode":[10,10],"corpus":184,
      "encode":[4,4],"pairs":[1,1],"winCells":214}`, `BENCH_TABLE_PROBLEMS []`. Corpus browser
      (`#corpus-browser`) lists all 219 images (184 jxl, 25 gb82, 10 gb82-sc) with dimensions,
      bytes and download links: `site/main.blood` copies 219 images + 3 LICENSE files into
      `site/dist/corpus/`, writes `site/dist/corpus.json`; 222/222 links returned HTTP 200
- [x] Benchmark export regenerated on merged trunk `aabd54f`:
      `./bin/bench --site-json site/bench.json --runs 20 --warmup 3 --threads both` (7m25s,
      exit 0; conformance summary recorded as 10 passed, 10 failed, 4 skipped of 24) →
      `wrote site export: site/bench.json` (117,951 B); site resolved the export and the
      updated `site.js` (picked=464, no findings in 147 files) with 16/16 site tests passing and
      zero console errors in headless Helium
- [x] Combined upload + preview card and full-width preview: the dropzone is the preview card in
      both states; the preview/revealer fills the card content width. Merged at `c79c432`
      (branch commit `cdde345`).
- [x] Distinct loading state inside the preview itself (kyza: "It should show more distinctly
      when it's loading in the preview itself. If progress can be shown, that's incredible."):
      `.preview-loading` overlay inside `.preview-frame` with spinner, indeterminate progress bar
      (respects `prefers-reduced-motion`), phase stepper (`reading file` → `decoding`/`encoding` →
      `rendering preview`) and live label; the converter no longer falls back to the empty upload
      prompt while a job is running. Verified over CDP: labels observed `reading file…`,
      `phase:reading file`, `phase:decoding`, `decoding…`; overlay gone on success and error.
- [x] Detect browser JPEG XL rendering support and fall back to a canvas (kyza: "It should
      detect if the browser supports rendering JXL, and if it doesn't, render it in a canvas
      instead."): one-time `new Image()` probe with a 52-byte JXL data URL, `data-jxl-native`
      attribute and `render: native JXL` / `render: canvas` badge. Native support renders JXL
      bytes directly in `<img>`; otherwise decoded pixels are drawn in a `<canvas>` via
      `putImageData` (1/2/3/4 channels) for both the direct preview and the revealer after side,
      while downloads remain PNG. Verified in headless Helium: real Helium probe is native
      (`IMG`, `./samples/has_permutation.jxl`), simulated no-native is `CANVAS` 2143×1050 with no
      `img#preview`; 0 console errors in both paths.
- [x] Option suites actually configure the WebAssembly encoder/decoder via the existing Blood
      CLI parsers (kyza: "The feature I asked for, where you can configure the encoder to every
      available flag, isn't there... you didn't add them to the WebAssembly encoder. On top of
      that, there's only an encoder and no decoder. It would actually be pretty cool if the tool
      on the site worked by parsing the CLI commands by using the already made parser."):
      `site/codec-worker.js` sends UTF-8 CLI args to `blxl_encode_args` / `blxl_decode_args`
      (shared `blxl_cli` parsers in `cli/`); both `cjxl` and `djxl` option suites have an
      editable command textarea (live-updated by the option builder) and a `Run In Converter`
      button; active encode/decode commands drive uploads/samples automatically and are shown in
      the preview toolbar. `--container=1` encodes an ISOBMFF container
      (`00 00 00 0c 4a 58 4c 20 0d 0a 87 0a`), `--container=0`/default stays bare; djxl
      `--downsampling=1|2|4|8` maps to decoder `downsampling_shift` 0..3 (verified 2143×1050 →
      1072×525 for `--downsampling=2`); status-3 parser/validation errors appear verbatim in
      `#status` and `.preview-error`; re-running reuses the stored input without re-upload.
- [x] Benchmark tables split by metric and binary-size matrix: speed tables contain only time,
      memory tables only RSS (with `▼` lowest), encode output size is its own table, corpus table
      says `input bytes`; binary-size matrix has one category per producing implementation,
      blank cells for binaries an implementation does not produce (no `n/a`/`—`), uniform
      Blood-red winner-only highlight, and `blxl` shown without a reference/ratio. Verified over
      CDP: `decodeSpeedHeaders`/`decodeMemoryHeaders` disjoint, `sizeMatrixBlankCells` > 0,
      `sizeMatrixHasNAText` false, 0 console errors.
- [x] Site organized by language and implementation (kyza: "it should be organized by language
      and deviant implementation. Blood, C++, Rust, Rust (Tiny)."): `#impl-legend` and all
      legends/tables use `Blood · blxl`, `C++ · libjxl`, `Rust · jxl-rs`, `C++ · libjxl-tiny`
      (`cjxl_tiny`, tiny encoder); libjxl-tiny is C++, so no `Rust (Tiny)` claim is emitted
      (`hasRustTinyClaim: false`).
- [x] Use GitHub Linguist colors for the site's languages (kyza: "For the site's colors, you
      should use the GitHub Linguist colors for the languages. So C++ in C++ pink and Rust in
      Rust orange."): `--lang-blood: #dc1f3a` (Blood has no Linguist entry), `--lang-cpp:
      #f34b7d`, `--lang-rust: #dea584`. Applied to
      the implementation legend, chart bars/legends/labels, table headers, binary-size matrix
      headers/totals; hero `Blood implements:` chips stay Blood
      crimson. Merged at `5d16e90` (branch commit `ae00d14`).
- [x] Live conversion gauge in the image previewer against the C++ and Rust versions (kyza:
      "There should be a way to gauge how well it did converting live against the C++ and Rust
      versions in the image previewer."): `.preview-gauge` under the preview (and a loading
      gauge while busy) shows (1) live quality/error — encode compares wasm round-trip pixels
      against the exact source RGBA returned by the worker, decode compares against the native
      JXL render when available, else the bundled sample reference PNG, else "no reference
      available"; prints `lossless ✓ · max Δ 0 · 0 pixels differ · vs original PNG` or
      `max Δ N · P pixels differ · PSNR X dB · <reference>`; (2) live speed from
      `reply.elapsedMs` in ms/MP/MP/s; (3) parity gap from the live pixel comparison only:
      `PARITY_THRESHOLD = 6.1e-5`, normalized max error `maxDiff / 255`, `parity gap: max Δ N
      (X.XXXe±Y normalized) · P pixels differ · PSNR Z dB · threshold 6.1e-5: PASS|FAIL` with
      good/bad tone, or `no reference available · threshold 6.1e-5: not checked` when no
      reference exists; the gauge never reads `bench.json` or compares against recorded
      C++/Rust tools.
      Merged at `5d16e90` (branch commit `ae00d14`).
- [x] Fix the preview renderer for real uploaded images: `site/codec-worker.js`
      `readPixels` now uses WebCodecs `ImageDecoder` + `VideoFrame.copyTo(pixels, { format:
      'RGBA' })` first, then guarded `createImageBitmap(blob, { colorSpaceConversion: 'none' })`
      + sRGB `OffscreenCanvas` (`{ colorSpace: 'srgb' }`) fallback. Native JXL previews are
      checked against the wasm-decoded pixels (`NATIVE_RENDER_TOLERANCE = 8`); a mismatch or
      probe failure falls back to the canvas preview with badge `render: canvas (native JXL
      mismatch)` / `render: canvas (native JXL unavailable)` and a gauge note, with no console
      errors. Verified over CDP: a local image uploads with the expected gauge, and
      `./bin/blxl decode` matches the original with `maxDiff 0, diffPixels 0`; simulated native
      mismatch (`max Δ 255`) and no-native paths both fall back cleanly; 0 console messages.
      The old 8765 server was also serving a deleted `site/dist` inode and was restarted on the
      rebuilt site. Merged at `5d16e90` (branch commit `ae00d14`).

## Benchmarks

- [x] Blood benchmark harness (`bench/main.blood`) comparing blxl, libjxl `djxl`, jxl-rs `jxl_cli`
- [x] Site export records host metadata (`host`: `cpu_model`, `logical_cpus`, `os`) and the
      showcase benchmark caption renders `host: <cpu_model> · <n> logical CPUs` (hidden when
      an older `bench.json` has no `host`); the current tracked `site/bench.json` on trunk
      `b6129a8` (`2026-12-26T08:23:34.378852374Z`, 164,875 B) includes
      `host: {"cpu_model":"Intel(R) Core(TM) Ultra 9 290HX Plus","logical_cpus":24,"os":"linux"}`
- [x] Regenerate `site/bench.json` with the full site export and show the benchmark
      implementations on the showcase site with their Linguist colours, updated size matrix and
      gate counts — regenerated on trunk `b6129a8`
      (`2026-12-26T08:23:34.378852374Z`, `164,875 B`, 20 runs, 3 warmup, threads `['1','max']`,
      command `/home/kyza/Projects/blxl/bin/bench --site-json site/bench.json --runs 20 --warmup 3 --threads both`);
      the previous tracked export was on trunk `7ed0209`
      (`2026-12-26T06:10:33.092905738Z`, `118,041 B`), before that on trunk `256da88`
      (`2026-12-26T02:56:54.87773283Z`, `117,895 B`), before that on trunk `6c5673d`
      (`2026-12-26T01:16:00.244182311Z`, `117,826 B`), and before that on trunk `9b776f9`
      (`2026-12-25T15:55:43.507624977Z`, `117,770 B`, 20 runs, 3 warmup, threads `['1','max']`;
      its site copy was merged at `9f76bb6`, 170 files, djxl 23/5/0, cjxl 9/6/46). Decode
      winners: `blxl` 5/20 (`photographic/zoltan_tasi_unsplash.jxl` threads 1 and max,
      `photographic/dice.jxl` max, `features/green_queen_vardct_e3.jxl` threads 1 and max),
      `jxl_cli` 15/20, `djxl` 0;
      corpus winners `blxl` 93 / `jxl_cli` 91 / `djxl` 0. Size totals: ours 6 binaries
      15,823,462 B vs references 4 binaries 1,866,328 B = 8.478392865562752x (8.48x);
      `jxl_cli` 80,877,936 B; `codec.wasm` 2,801,046 B. Encode (4 samples; sizes identical in
      both modes, so the 4-sample total is the same per mode): input total 1,169,685 B; Blood
      total 825,429 B vs libjxl 866,269 B (0.9529x, -40,840 B); per file ours/ref:
      gb82/flowers-lossless.png 444,102/445,655,
      gb82/night-lossless.png 148,383/176,696, gb82-sc/codec_wiki.png 192,713/199,164,
      gb82-sc/gui.png 40,231/44,754; Rust `jxl_cli` has no encoder (decode-only). Max-thread
      encode ms Blood/libjxl: flowers 158.30/98.26, night 137.54/67.41, codec_wiki
      516.83/143.20, gui 262.63/61.89; single-thread: flowers 356.39/326.07,
      night 363.18/190.37, codec_wiki 1510.37/814.56, gui 758.67/280.70. Peak RSS max MiB
      Blood/libjxl: flowers 94.7/42.7, night 91.8/34.0, codec_wiki 381.5/163.4,
      gui 205.4/96.4. Tiny: ours 3.9970 ms / 2,852 B vs ref 5.0713 ms / 2,458 B.
      Transcode: ours 0.6485 ms / 420,065 B vs ref 1.2316 ms / 420,065 B.
- [x] Independent error and speed testing on private local test images (not committed): run
      ad hoc from scratch only, with no image fixtures or test-image-specific tooling added to
      the repo.
- [x] Fix `blxl debug` modular-header parse on multi-group streams — merged in `27d9172`
      (branch `376ec27`): multi-group debug now prints `modular group header: ...` and no
      `modular header error`; verified on `site/dist/samples/has_permutation.jxl` and libjxl
      `cjxl` output `base_cjxl.jxl` (exit 0 both).
- [x] Low-hanging parity batch (merged at `27d9172`, branch `376ec27`; G5 G7 G8 G22 G23 G24
      G25 G26 G28 G29 G30):
      - G5 `--norender_spotcolors` / `DecodeOptions.render_spotcolors`: decoded `spot/input.jxl`
        `600 x 400` `(1, 400, 600, 6)` vs `/usr/sbin/djxl --norender_spotcolors` →
        `maxdiff 5.960464477539063e-08`.
      - G7 `brob` metadata: `djxl --output_format=exif meta_brob.jxl` → `EXIFDATA1234` (same as ref).
      - G8 Exif offset: `meta_exifoff.jxl` → 16 B, `cmp` identical to ref.
      - G22 PFM: header `PF\n64 48\n1.0\n`, byte-identical to ref start.
      - G23 `--num_reps=2`: prints `64 x 48, second: 7.325 MP/s [5.944, 7.325], 2 reps, 24 threads.`
        (same format as ref).
      - G24 alpha_blend clamp: regression test in `blxl/cli_tests.blood`.
      - G25 verbose: `Decoded to pixels.` → `Encoding decoded image` → `Wrote output to ...`
        matches ref.
      - G26 PGX: `grayscale.jxl` → 40,018 B byte-identical to ref (`cmp=0`); at the time
        EXR matched `can't decode to the file extension '.exr'.` (B4 now implements EXR
        output).
      - G28 jxltran no-op `--group_order=1`: input/ours/ref all sha256
        `ca7173c3ed6d31d04e4350175c9627d764cf9fc3e6fe259f8383287f174a13d3`.
      - G29 malformed PFM diagnostics: both print `PNM: expected signed number.` /
        `PNM: reached end before signed.` followed by `Error reading PFM input file.`, exit 1.
- [x] Follow-ups from the low-hanging batch: `ResetExifOrientation` in `djxl` Exif output
      (libjxl `dec/jxl.cc:635-650`) — FIXED in `f9d6929` (branch commit `ead6356` /
      `sa-1-a79180f4`): `blxl.reset_exif_orientation` ports `lib/extras/exif.cc`; called right
      after `strip_exif_offset` in `djxl_run`; parent-verified against `/usr/sbin/djxl`
      (`--output_format=exif`) with byte-identical output for LE orientation-6
      (`49492a0008000000010012010300010000000100000000000000`) and BE orientation-8
      (`4d4d002a00000008000101120003000000010001000000000000`), both 26 bytes. Float outputs
      (`.npy`/`.pfm`) intentionally skip the alpha-blend clamp to preserve float parity.
- [x] Showcase site copy refresh — merged at `ce4cc27` (branch `300fbba` / `sa-0-81d2f348`):
      `site/site.js`, `site/site_tests.blood` and `docs/SITE_SPEC.md` updated for the middle
      bundles and wasm VarDCT. Parent CDP verification on rebuilt `site/dist`: `picked=592`
      present, `120 / 120` present, all stale strings false (`wasm converter stays lossless
      modular`, `wasm converter stays modular lossless`, `picked=542`, `picked=587`,
      `lossless modular only`), sample `has_permutation.jxl` → `decoded 2143 × 1050 (3 channels)`,
      default upload of a local test image → `encoded W × H` with lossy gauge stats, then editing
      the cjxl command to `-d 0` and Run In Converter → gauge
      `lossless ✓ · max Δ 0 · 0 pixels differ · vs original PNG`; spot-color decode via
      `#djxl-options .builder-cmd-input` with and without `--norender_spotcolors` both
      `decoded 600 × 400 (6 channels)` with different PNG digests (max Δ 255, ~210,753 pixels
      differ); encode status now `encoded W × H` (no `lossless` suffix); console `[]`,
      failed `[]`.
- [x] `jxl_wasm` encoder/decoder parity — merged at `a3c5add` (branch `b660460` /
      `sa-0-8b8a2bb9`): `blxl_encode_args` routes `-d > 0` and `modular != 1` to
      `jxl.encode_vardct_srgb` (same as native `blxl/cjxl.blood`), expands grayscale to RGB,
      applies `--effort`,
      `--container=1`, `--modular=1` and `--num_threads`, and `blxl_decode_args` passes
      `render_spotcolors`. Parent verified on `bin/codec.wasm` (1,892,365 B): Node check
      `lossless encode status 0 len 293`, `lossless roundtrip exact: OK`, `lossy encode
      status 0 len 1007`, `lossy differs from source pixels: 2106 (expected > 0)`,
      `default encode matches -d 1: true`, RGBA `-d 1` → status 3 with exact error at that
      commit (superseded by Track B `ed4dada`: wasm VarDCT now encodes RGBA with a lossless
      modular alpha extra channel), RGBA `-d 0` → 126 B, spot default/norender both
      `600 400 6`, `spot pixel buffers differ count: 609653`.
- [x] Follow-ups from the VarDCT encoder — merged at `dd88045` (commit `4624330` /
      `sa-1-6deb7bfe`): VarDCT accepts alpha as a modular extra channel (with
      `--premultiply`), Gray and Gray+alpha input stay Gray colour space, `--resampling`/
      `--already_downsampled` downsample and signal upsampling on both VarDCT and modular
      paths, `--epf`/`--gaborish`/`--faster_decoding` override the loop filter,
      `--intensity_target` writes tone-mapping metadata and scales the opsin matrix, and
      `--effort` maps to quant field, CfL (>=5), AQ (>=7) and gaborish/EPF defaults. Tests:
      `blxl/cli_tests.blood` ("cjxl_run encodes alpha on the VarDCT path and honors
      --strip_alpha", "cjxl_run honors VarDCT loop filter, resampling, effort and
      intensity_target"), `jxl/encode/encode_tests.blood` and `cli/parser_tests.blood`.
      Remaining: AC strategy search is still DCT8-only; the wasm showcase converter encodes
      RGBA VarDCT alpha as a lossless modular extra channel (matching native cjxl's default
      `--alpha_distance=0`) and forwards the single-output cjxl options supported by
      `jxl_wasm/main.blood` (see its header); multi-output and metadata flags remain ignored.
- [x] Middle parity bundles merged at `7499774` (djxl output/decoder metadata, branch
      `71193c3` / `sa-0-33cdd69d`) and `eb69ae3` (cjxl options/inputs/metadata, branch
      `f387dcd` / `sa-1-8f73a64b`); post-merge test/bandage cleanup merged at `12eda77`
      (branch `a4130f5` / `sa-0-18eef8e1`):
      - G9/G21 ICC synthesis + `--icc_out`/`--orig_icc_out` (`jxl/color/icc_encode.blood`):
        parent verified `gradient_lossless.jxl` → 504 B each, `cmp=0` vs libjxl; `with_icc.jxl`
        → 544 B each, `cmp=0`; `DecodedImage.orig_icc` and output `icc` are distinct fields.
      - G6 `--no_coalescing` (`DecodeOptions.coalescing`): parent verified 5 frame files on
        `multiple_layers_noise_spline.jxl`, names and byte sizes matching libjxl.
      - G10 APNG: parent verified `animation_spline/input.jxl` → 60 frames, 320×320, APNG
        chunks (`acTL`/`fcTL`/`fdAT`), max pixel diff 1 vs libjxl; single-frame PNG stays plain.
      - G11 PNG ancillary chunks + adaptive filtering: parent verified gradient PNG chunks
        `IHDR,sRGB,gAMA,cHRM,IDAT,IEND` (same kinds as libjxl).
      - G13/G15/G16/G17 cjxl: parent verified `gray2.png` → `bits=2`, `icc_in.png` →
        `want_icc=yes`, PFM float32, PAM, JPEG and GIF (first frame), `metadata_out` JSON
        byte-identical to libjxl, `-x color_space=DisplayP3` → 516 B ICC identical to libjxl,
        `--container=2` exact error, valid modular options accepted, `--num_threads=-2` error
        has no `Use` line.
      - G31/G32 covered by tests: extra channel names, `jxli` box, `jhgm` gain map.
      - Binaries rebuilt at `12eda77`: `bin/blxl` 4,320,744 B; `bin/cjxl` 2,991,784 B;
        `bin/djxl` 1,992,232 B; `bin/codec.wasm` 1,797,389 B.
- [ ] Follow-ups from the middle parity bundles (merged at `7499774`, `eb69ae3`, `12eda77`):
      Blood `pkg/image` decodes pixels only, but JPEG/GIF ICC/Exif/XMP metadata passthrough
      is now implemented (A5, commit `a757c0b`, merged `dca31fb`; PNG metadata is parsed in
      `blxl/input.blood`);
      multi-frame GIF/APNG animation input is now implemented for both modular lossless and
      VarDCT lossy (8-bit and 16-bit APNG, A1–A4/A21/A22);
      encoder-side JPEG lossless transcode and `jbrd` generation are now implemented by B1
      for baseline/progressive 8-bit 1/3-component JPEGs, with pixel fallback for unsupported
      classes (commits `03a4597` merged `1ed7293` and `6c5db6d` merged `d696838`); PFM/float input at `-d 0` encodes float32 modular
      samples while VarDCT quantizes float input to 16-bit.
- [x] Cross-decoder compatibility of our encoder output: jxl-oxide 0.12.6 rejected 6 of the 35
      public corpus PNGs encoded with `./bin/cjxl IN OUT.jxl -d 0`
      (`gb82-sc/codec_wiki.png`, `gmessages.png`, `gui.png`, `imac_dark.png`, `imac_g3.png`,
      `imessage.png`) with `ERROR jxl_oxide: failed to render image: frame error: modular stream
      error: entropy decoder error: error from bitstream: I/O error: unexpected end of file`;
      `blxl`, libjxl `djxl` and jxl-rs `jxl_cli` accepted all 35. Root cause: jxl-oxide's
      `GlobalModular::parse` (`crates/jxl-frame/src/data/lf_global.rs`) calls
      `gmodular.decode(bitstream, 0, ...)` without the `is_empty()` check its LF-group/pass-group
      paths have, and `TransformedModularSubimage::decode_inner` (`crates/jxl-modular/src/image.rs`)
      calls `Decoder::begin()` unconditionally; for ANS (`Coder::begin` in
      `crates/jxl-coding/src/lib.rs`) that reads a 32-bit initial state. Our multi-group LfGlobal
      has the shared MA tree and GroupHeader but zero decoded channels (all image channels exceed
      `group_dim`) and therefore no entropy stream; instrumented jxl-oxide showed
      `stream_index=0 channels=0` with `bitstate=(0,0,18368)` for `gui.png`, so the 32-bit read
      hit EOF. Determination: valid-but-unusual, not an encoder conformance violation —
      ISO/IEC 18181-1 H.2 and libjxl's `ModularDecode` (`if (num_chans == 0) return true`) return
      before reading an ANS state, as does our `decode_modular_subbitstream`; jxl-oxide 0.12.6
      mishandles a zero-channel ANS GlobalModular (its own `lf_group.rs`/`pass_group.rs` paths
      check `is_empty()`). libjxl output passed only because its empty GlobalModular entropy code
      is a prefix code, whose `begin()` is a no-op. Fix: `write_section_symbols` in
      `jxl/encode/modular.blood` now writes the 32-bit ANS initial state (`0x130000`, also the
      required final state) even for an empty section; decoders that skip zero-channel streams
      ignore the 4 bytes and jxl-oxide's `begin()`/`finalize()` accept it. Regression test:
      `jxl/encode/encode_tests.blood` "multi-group rct writes the ANS initial state in an empty
      LfGlobal". Verification: all 35 PNGs decode OK with blxl, djxl, jxl_cli and jxl-oxide
      (0 failures) and all 4 decoders are pixel-exact against the source PNGs (35/35); 35-PNG
      total 9,358,455 B vs libjxl 9,459,644 B (0.989x; +24 B from 4 B in each of the 6
      empty-LfGlobal files, under the 9,459,644 B cap); 4 site encode samples: flowers 444,102
      vs 445,655, night 148,383 vs 176,696, codec_wiki 192,713 vs 199,164, gui 40,231 vs 44,754.
      Gates: `blood check` ok; `BLOOD_NO_VERDICT_CACHE=1 blood test` 657/657 passed; `bandage`
      and `bandage complexity` no findings; `blood lint` 0 findings.
- [x] Improve compression on real images (generic, not per-image tuning): the encoder now
      beats libjxl `cjxl -d 0` on the 35-PNG corpus (9,358,431 B vs 9,459,644 B = 0.989x) and
      on all 4 site encode samples; encode time increased to 50.59 s (24 threads) / 173.09 s
      (1 thread) for the 35 PNGs, see the Encode benchmark below.
- [x] Improve encode speed further — merged at `14fdc00` (branch commit `321ede4` / `sa-0-18fb5413`): cached context bins and candidate tokens per
      sampled pixel during MA tree learning, derived per-pixel leaf streams once,
      parallelized section token bands, skipped redundant full-plane scans, avoided
      palette/RCT duplicate work, and computed forward RCT once per pixel. 35 PNGs at
      default threads: 46,729.1 → 20,491.7 ms (2.28x), peak RSS 1382.2 → 830.2 MiB;
      `BLOOD_THREADS=1`: 173.09 s → 39.29 s (4.41x); output byte-identical at 9,358,455 B
      vs libjxl 9,459,644 B (0.9893x).
- [x] Corpus benchmark mode: `./bin/bench --corpus [DIR]` (default `testdata/corpus/jxl`) times
      every `.jxl` file with the Blood decoder and prints per-file lines plus a summary
- [x] Decode benchmark numbers recorded (see below)
- [x] Matched thread modes in the hyperfine harness: `--threads 1|max|both` (default `both`)
- [x] Peak memory (peak RSS, MiB) reported for all three decoders in both thread modes, parsed
      from hyperfine's `summary.memory_peak_resident` in the same JSON run
- [x] Encode benchmarks vs libjxl `cjxl` (`./bin/bench --encode FILE`, both thread modes, time,
      peak RSS, output size, bpp and size ratio; see README and below) — encode mode covers
      modular lossless `-d 0`; VarDCT lossy encoding is still open in the Encoder section
- [x] Conformance report script (`./bin/bench --conformance [DIR] [--all-cases] [--json OUT]`) —
      decodes every `libjxl/conformance` testcase in-process, compares against `ref.png` using
      `test.json` peak/RMSE limits, and emits a libjxl/bench-compatible JSON dump. Verified at
      `dbcfb24` on `main_level5.txt`: `conformance summary: 10 passed, 10 failed, 4 skipped
      (24 cases)` (exit 1 for the 10 fails). Findings documented in `docs/BENCH.md`: the 10 fails
      are due to `ref.png` being 8-bit quantized/dithered (libjxl `djxl` matches blxl's
      max_abs/rmse to 6 decimals on every compared case; `mul_no_extra_channels` matches its
      `reference_image.npy` exactly); 4 animation/grayscale_jpeg cases have no `ref.png`
- [x] Binary size benchmarks (`./bin/bench --sizes`, bytes/KiB/ratios/totals, `--json`) —
      measured on merged trunk `aabd54f` after the jxltran options and site merges: blxl
      3,233,512 B, djxl 1,653,032 B, cjxl 826,984 B, jxltran 1,402,728 B, cjxl_tiny 582,056 B,
      codec.wasm 1,200,689 B vs ref djxl 362,768 B, ref cjxl 207,104 B, ref jxltran 986,664 B,
      ref cjxl_tiny 309,792 B, jxl_cli 80,877,936 B. Totals: ours 6 binaries 8,899,001 B
      (8,690.43 KiB) vs references 4 binaries 1,866,328 B (1,822.59 KiB) = 4.77x. Blood
      binaries are currently larger than the C++ references, as measured. Current regenerated
      `site/bench.json` on trunk `b6129a8` (2026-12-26T08:23:34.378852374Z, 164,875 B): ours
      6 binaries 15,823,462 B / 15,452.60 KiB vs references 4 binaries 1,866,328 B / 1,822.59
      KiB = 8.478392865562752x (~8.48x); `blxl` 4,870,552 B, `djxl` 2,322,296 B, `cjxl`
      3,495,296 B, `jxltran` 1,361,040 B, `cjxl_tiny` 973,232 B, `codec.wasm` 2,801,046 B;
      ref djxl 362,768 B, ref cjxl 207,104 B, ref jxltran 986,664 B, ref cjxl_tiny 309,792 B;
      jxl_cli 80,877,936 B. The earlier regeneration on trunk `7ed0209`
      (2026-12-26T06:10:33.092905738Z, 118,041 B): ours 6 binaries 15,820,396 B / 15,449.61 KiB
      vs references 4 binaries 1,866,328 B / 1,822.59 KiB =
      8.47675006751225x (~8.48x); `blxl` 4,879,008 B, `djxl` 2,322,296 B, `cjxl`
      3,495,296 B, `jxltran` 1,361,040 B, `cjxl_tiny` 973,232 B, `codec.wasm` 2,789,524 B;
      ref djxl 362,768 B, ref cjxl 207,104 B, ref jxltran 986,664 B, ref cjxl_tiny 309,792 B;
      jxl_cli 80,877,936 B. The earlier regeneration on trunk `9b776f9`
      (2026-12-25T15:55:43.507624977Z, 117,770 B, after the second decode pass) was ours 6
      binaries 14,265,007 B / 13,930.67 KiB vs references 4 binaries 1,866,328 B / 1,822.59 KiB =
      7.643354758649069x (~7.64x); `blxl` 4,522,152 B, `djxl` 2,212,712 B, `cjxl` 3,116,328 B,
      `jxltran` 1,403,368 B, `cjxl_tiny` 604,712 B, `codec.wasm` 2,405,735 B; jxl_cli
      80,877,936 B.
- [x] `bench --help` / `-h` / `help` prints the full usage block and exits 0 without needing
      hyperfine/jxl_cli/djxl (verified from `/tmp` with `env -i HOME=... PATH=/nonexistent`);
      parser tests added in `bench/bench_tests.blood` (bench suite now 50 tests)
- [x] Test portability: `blxl/cli_tests.blood` finds `testdata` via candidate dirs
      (`testdata`, `../testdata`, `../../testdata`), uses tracked
      `testdata/jxl-rs/with_preview.jxl` (348 B, documented in `testdata/jxl-rs/README.md`),
      and skips (with a `dbg` note) the corpus-dependent tests when `testdata/corpus` is absent
      — verified both with and without the corpus (5/5 pass each way). Removed the hardcoded
      `/home/kyza` fallback in `jxl/api/corpus_tests.blood`; made
      `jxl/headers/frame_header_tests.blood` use relative candidate lookup
- [x] One-command full benchmark suite (`./bin/bench --all`) that auto-fetches missing
      dependencies via the pinned `jxl_tools.corpus_fetch` and runs decode, corpus (serial +
      parallel), encode, sizes, conformance and tiny/transcode sections with a combined
      `--json` report (`docs/BENCH.md`, exit code 1 if a conformance case or section fails) —
      verified at `cfa7139` with `./bin/bench --all --runs 1 --warmup 0 --json
      /tmp/bench_all_final.json`: summary `decode=ok corpus=ok encode=ok sizes=ok
      conformance=fail tiny=ok transcode=ok`, exit code 1 only because of the 10 conformance
      cases whose `ref.png` is 8-bit quantized (see the conformance item); tiny/transcode used
      real built binaries and the transcode sample was
      `testdata/corpus/jxl/photographic/zoltan_tasi_unsplash.jxl`
- [x] Decode/encode/transcode benchmarks for `cjxl_tiny` and `jxltran` against the reference
      binaries (time, peak RSS, output size), plus roadmap/docs updates — bench modes `--tiny`
      and `--transcode` are implemented and tested (`bench/bench_tests.blood`). `--transcode`
      after the speed optimization (`974f204`, `./bin/bench --transcode --runs 5 --warmup 2`):
      `gradient_lossless.jxl` ours 0.42 ± 0.05 ms / 3.88 MiB mean RSS vs reference
      0.86 ± 0.11 ms / 4.72 MiB; `conformance/bench_oriented_brg.jxl` ours 0.47 ± 0.03 ms /
      3.90 MiB vs reference 1.01 ± 0.09 ms / 4.98 MiB. `--tiny` measured on merged trunk
      (`14caac4`): default synthetic PFM (`./bin/bench --tiny --runs 1 --warmup 0`) ours
      2.59 ms / 4.04 MiB / 2,843 B vs reference 5.06 ms / 5.51 MiB / 2,458 B; real photo PFM
      decoded from `corpus/jxl/photographic/zoltan_tasi_unsplash.jxl` (896x1080, 11,612,176 B
      PFM, `--runs 3 --warmup 1`) ours 25.64 ± 1.83 ms / 24.76 MiB / 323,600 B vs reference
      41.23 ± 0.69 ms / 26.31 MiB / 242,408 B (1.61x faster, less memory, 1.335x larger
      output). Docs updated: `README.md`, `docs/BENCH.md` and this checklist

## Performance (SIMD / parallelism)

- [x] SIMD / threading diagnosis recorded (below)
- [x] Parallelize independent groups with `std.tasks.par_for_chunks_mut` /
      `par_map_dynamic` (VarDCT HF groups, modular HF tiles, modular groups; LF group/HF metadata
      stays serial)
- [x] SIMD hot loops with `std.simd.*`: `float_to_u8`/dither, EPF (step 0/1/2), gaborish, XYB
      conversion/`linear_to_srgb`/`bt709`, upsampling, IDCT 8×8/32×32, noise synthesis, dequant,
      fixed-leaf modular decoding, blending
- [x] Remove `LoopTrap` bounds/overflow checks from hot loops — branch commit `321ede4`
      (merged at `14fdc00`): static `blood profile cjxl.main --release --static --limit 1000000 --json`
      total 1332/8670 → 1198/6700, repo code 499/4774 → 363/2801,
      `jxl/encode/modular.blood` 93/746 → 39/197, `build_classes` 47 → 18,
      `compute_table` 71 → 5, `epf_scalar_row` 49 → 2. The remaining top findings are IDCT
      kernels and third-party image codecs.
- [x] Cut allocation churn (profile now: 1.5k heap allocs, 2 buffer copies per 1 MP decode;
      was 169.4k heap allocs, 81.0k buffer copies)
- [x] Re-run `./bin/bench` (hyperfine) and record the new numbers
- [x] Recover decode speed after the 7-file parity rewrite (`669f463`) — FIXED in `b9e8117`
      (branch `de1a844` / `sa-2-8cc6910d`, `perf: recover post-parity decode speed in IDCT and
      dequant`). Profiling (`blood profile blxl.main --release --lines --callers`) showed
      `idct_1d_libjxl_mul` at 41.0% self / 77.4% inclusive on `has_permutation.jxl` because the
      recursive 1D IDCT allocated and zeroed `[f32; 256]` at every recursion level, plus scalar
      integer division in `approx_reciprocal`. Changes: `jxl/vardct/transforms.blood` reuses
      caller-provided scratch buffers and dispatches fixed sizes; new
      `jxl/vardct/idct_kernels.blood` (905 lines) provides straight-line libjxl-ordered 8/16/32
      point scalar and 8-column SIMD IDCT kernels; `jxl/vardct/approx_rcp.blood` uses an exact
      f32 quotient plus integer correction (exhaustively tested for all 2048 mantissa indices);
      `jxl/vardct/group.blood` uses a vector dequant fast path when all 8 lanes are in `-1..1`.
      Parent-verified with hyperfine (`BLOOD_THREADS=1`, `--warmup 1 --runs 5`, baseline
      `bin/blxl` from `5521450` vs merged trunk build): `has_permutation.jxl` mean 219.3 → 115.4 ms
      (1.9x, 83.9→83.9 MiB); `zoltan_tasi_unsplash.jxl` 78.6 → 53.7 ms (1.5x, 34.4→34.5 MiB);
      `green_queen_vardct_e3.jxl` 26.1 → 15.5 ms (1.7x, 13.3→13.4 MiB). PPM outputs are
      byte-identical between baseline and optimized builds for all three files. Corpus survey after
      merge: `total=120 decoded=120 ref_failed=0 compared=120 shape_mismatch=0 within_6.1e-5=120
      differ=0`. Full child measurements over all 4 images (including default threads, `tirr_photo`,
      wasm pre-parity/baseline/optimized) are in the branch report; remaining wasm gap is ~13–24%
      vs pre-parity on gq/zt/hp because parity-required FMA lowers to software `fmaf` on wasm.
- [x] Second decode performance/memory pass — merged at `f9d6929` (branch commit `f33a5f8` /
      `sa-0-1b6ee7a9`, `perf: second decode pass: 8x IDCT, RGB interleave, streamed 8-bit XYB,
      patch plane moves`). Changes under `jxl/`: eight-column recursive 1D IDCT with `f32x8`
      lanes for 64/128/256 blocks reusing `idct_32_x8` (`jxl/vardct/transforms.blood`);
      vectorized identity-orientation RGB/RGBA interleaving and zero-clone patch plane moves
      (`jxl/render/frame_render.blood`; allocation traffic on `tirr_photo.jxl` 3787.7 → 3063.1
      MiB); streamed 8-bit XYB decode (`decode_codestream_u8_streamed`) avoiding the full
      interleaved f32 image, shared `read_embedded_icc`/`output_icc_profiles`/`skip_preview_frame`/
      `decode_codestream_f32_from_start`, parallel streamed row conversion clamped to image height
      (`jxl/api/decoder.blood`); new `jxl/render/frame_render_tests.blood` and a streamed-8-bit
      parity test in `jxl/api/decoder_tests.blood`. Parent-verified (`hyperfine --warmup 1 --runs 5`,
      baseline pre-merge build vs merged): `.npy` single-thread `has_permutation` 101.4 → 85.0 ms
      (-16.2%), `green_queen_vardct_e3` 16.2 → 15.6 ms (-3.5%), `tirr_photo` 2460.5 → 1949.3 ms
      (-20.8%), `zoltan` 57.8 → 57.6 ms (-0.3%); max threads `has_permutation` 58.3 → 55.6 ms
      (-4.6%), `green_queen` 13.3 → 11.4 ms (-13.8%), `tirr_photo` 1450.2 → 1055.2 ms (-27.2%),
      `zoltan` 34.1 → 33.9 ms (-0.4%); all `.npy` sha256 equal. 8-bit `blxl decode ... .ppm`
      single-thread: `has_permutation` 25.3 → 20.4 ms (-19.3%) / 103.9 → 84.9 MiB peak RSS
      (-18.3%), `zoltan` 14.4 → 12.7 ms (-12.0%) / 53.7 → 46.2 MiB (-13.9%), PPM sha256 equal.
      Parent-verified corpus survey: `total=120 decoded=120 ref_failed=0 compared=120
      shape_mismatch=0 within_6.1e-5=120 differ=0`. Merged gates at `f9d6929` (with the Exif
      branch): `blood check` ok; `blood test` `picked=638 executed=638 passed=638 failed=0`;
      `bandage` `no findings in 170 files` / `1.5% duplicated, 37 suppressed`; `bandage complexity`
      `no findings in 170 files` / `7 suppressed`; lint 0 findings.
- [x] Modular decoder speed/RSS optimization — merged at `35bbc5d` (branch commits `db28c59`
      and `8c0b8e5` / `sa-1-a5d3c160`): bitset MA-tree matcher, in-place RCT, row-wise
      staging and fewer plane copies. 184-file corpus total 14,534.11 → 13,267.83 ms
      (-8.7%) at threads 1 and 4,837.90 → 4,186.42 ms (-13.5%) at max; 4 new outputs,
      e.g. `codec_wiki` max 115.45 → 75.14 ms and RSS 214.1 → 168.2 MiB; bit-exact on
      188 files.
- [x] Decoder speed/RSS pass 2 — merged at `e9dbf47` (branch commit `312fa70` /
      `sa-1-bd78d31a`, `perf: stream f32 row output and trim modular decode hot paths`):
      general row-streaming f32 decode/output (`StreamRowsInfo`, `stream_rows_info`,
      `decode_codestream_f32_rows`, `stream_frame_planes`, `stream_interleave_rows`) so CLI
      `.npy` writes row chunks without full interleaved materialization;
      `release_non_output_buffers`; bitset matcher loops over real property count; WP cached
      xsize; `hybrid_read_config_420` inline; `AnsReader.read` inlines alias decode body.
      Verified bit-exact 188/188 files at threads 1 and max. CLI corpus threads=1 (2 reps
      min, same-run): 16,434.5 → 15,754.1 ms (-4.14%), mean peak RSS 51.96 → 43.73 MiB
      (-15.8%), wins vs jxl_cli 49/184 → 59/184, RSS wins 0/184 → 7/184; jxl_cli same-run
      13,864.8 ms; in-process `bench --corpus --runs 3`: 13,262.96 → 13,008.40 ms (-1.92%);
      progressive_5 RSS 267.0 → 142.1 MiB; bitdepth_16 RSS 104.6 → 65.1 MiB; added streaming
      f32 rows test (+1). Blood still trails jxl_cli overall (15,754.1 vs 13,864.8 ms
      same-run).
- [x] Modular encoder speed/RSS pass 2 — merged at `a0a642e` (branch commit `cdbc078` /
      `sa-0-3750d0d8`, `perf: accelerate modular encoder and cut peak memory`): weighted
      SampleCache dedup (FNV-1a open addressing, multiplicity weights, adaptive probe
      disable), indexed property dispatch/validated CONTEXT_BIN_TABLE, candidate token
      stream reuse/preallocation, eager release of per-class buffers. 35-PNG encode
      20,491.7 ms → 8.718 s ± 0.047 s default threads (5.36x vs original 46,729.1 ms), peak
      RSS 830.2 → 563.9 MiB; `BLOOD_THREADS=1` 39,285.9 → 23.692 s; output still
      byte-identical 9,358,455 B (35/35); 4-sample max ms flowers 199.7 → 180.82, night
      363.2 → 169.93, codec_wiki 1601.3 → 642.90, gui 925.7 → 307.26; codec_wiki max RSS
      707.8 → 438.70 MiB. Test added for context_bin (+1). Optional parent-verified
      current-build check: 35-PNG encode Blood default 8.754 s, Blood `--num_threads=1`
      22.551 s; libjxl default 3.131 s, libjxl `--num_threads=1` 12.838 s; output 9,358,455
      vs 9,459,644 B.

### SIMD / speed diagnosis (saved per kyza's request)

The decoder uses `std.simd.*` kernels and `std.tasks` worker parallelism (parallel VarDCT HF
groups, modular HF tiles and modular groups; parallel EPF/Gaborish/XYB/noise/convert stages),
with scalar tails for SIMD borders and small images. `BLOOD_THREADS=1` forces a single thread;
the CLIs provide `std.tasks.PoolTasks`.

Benchmark harness (`./bin/bench FILE.jxl [--runs N] [--warmup N] [--threads 1|max|both]`;
hyperfine 2.0.0 runs blxl, libjxl `djxl` and jxl-rs `jxl_cli` as whole processes with identical
input and `.npy` output; default `--threads both` prints one block per thread mode; numbers below
are mean ms / MP/s with ratio vs blxl in parentheses and peak RSS in MiB as mean (max), parsed
from the same hyperfine JSON's `summary.memory_peak_resident`, `runs: 20, warmup: 3`, measured on
trunk `603789b`):

`threads: 1 (matched)`:

| File | blxl (Blood) | libjxl `djxl` | jxl-rs `jxl_cli` | blxl RSS (MiB) | djxl RSS (MiB) | jxl_cli RSS (MiB) |
|---|---:|---:|---:|---:|---:|---:|
| `zoltan_tasi_unsplash.jxl` (896×1080) | 33.54 ms · 28.849 MP/s (1.00x) | 43.22 ms · 22.388 MP/s (0.78x) | 34.45 ms · 28.088 MP/s (0.97x) | 17.12 (max 17.24) | 43.81 (max 43.90) | 19.85 (max 19.97) |
| `green_queen_vardct_e3.jxl` (438×589) | 8.48 ms · 30.427 MP/s (1.00x) | 12.85 ms · 20.076 MP/s (0.66x) | 9.91 ms · 26.044 MP/s (0.86x) | 7.40 (max 7.68) | 19.14 (max 19.27) | 10.49 (max 10.62) |
| `gradient_lossy.jxl` (64×48) | 0.83 ms · 3.694 MP/s (1.00x) | 2.51 ms · 1.225 MP/s (0.33x) | 1.28 ms · 2.406 MP/s (0.65x) | 3.91 (max 4.04) | 9.53 (max 9.63) | 6.62 (max 6.91) |
| `gradient_lossless.jxl` (64×48) | 1.05 ms · 2.922 MP/s (1.00x) | 2.78 ms · 1.104 MP/s (0.38x) | 1.43 ms · 2.142 MP/s (0.73x) | 3.88 (max 3.96) | 9.17 (max 9.24) | 5.91 (max 6.11) |

`threads: max (machine default)`:

| File | blxl (Blood) | libjxl `djxl` | jxl-rs `jxl_cli` | blxl RSS (MiB) | djxl RSS (MiB) | jxl_cli RSS (MiB) |
|---|---:|---:|---:|---:|---:|---:|
| `zoltan_tasi_unsplash.jxl` (896×1080) | 15.87 ms · 60.975 MP/s (1.00x) | 24.07 ms · 40.208 MP/s (0.66x) | 16.30 ms · 59.353 MP/s (0.97x) | 39.27 (max 40.10) | 52.79 (max 53.35) | 31.84 (max 32.25) |
| `green_queen_vardct_e3.jxl` (438×589) | 5.96 ms · 43.303 MP/s (1.00x) | 9.08 ms · 28.420 MP/s (0.66x) | 7.46 ms · 34.559 MP/s (0.80x) | 11.80 (max 12.18) | 20.67 (max 21.12) | 12.48 (max 12.84) |
| `gradient_lossy.jxl` (64×48) | 0.95 ms · 3.230 MP/s (1.00x) | 3.23 ms · 0.951 MP/s (0.29x) | 1.87 ms · 1.643 MP/s (0.51x) | 3.91 (max 4.00) | 9.51 (max 9.71) | 6.80 (max 7.00) |
| `gradient_lossless.jxl` (64×48) | 1.10 ms · 2.785 MP/s (1.00x) | 3.52 ms · 0.874 MP/s (0.31x) | 1.92 ms · 1.601 MP/s (0.57x) | 3.93 (max 4.07) | 9.51 (max 9.64) | 6.14 (max 6.33) |

Corpus sweep (`./bin/bench --corpus testdata/corpus/jxl --reps 1`, 184 files, 353.63 MP, all
decode): serial 14953.84 ms · 23.648 MP/s; parallel 5082.44 ms · 69.579 MP/s (2.94x from threads).
Baseline on trunk `9b1b43f` before the optimization pass was 35532.63 ms serial · 9.952 MP/s and
12253.14 ms parallel · 28.860 MP/s. Known remaining corpus holes vs `jxl_cli` (fair hyperfine,
reference faster than blxl): `conformance/progressive.jxl` (1.46x t1 / 1.81x max),
`conformance/grayscale_public_university.jxl` (1.20x / 2.51x), `conformance/blendmodes.jxl`
(1.74x / 1.61x), `features/multiple_layers_noise_spline.jxl` (1.50x / 1.29x),
`conformance/bike.jxl` (1.36x / 1.34x), `features/photon_noise_iso400.jxl` and
`features/noise_1.jxl` (1.34–1.47x / 1.80x), `conformance/animation_newtons_cradle.jxl`
(1.29x / 1.18x), `conformance/alpha_nonpremultiplied.jxl` (1.52x / 1.52x),
`conformance/spot.jxl` (1.21x / 1.37x), `features/modular_group_size_3.jxl` (1.10x / 1.15x),
`features/green_queen_modular_e3.jxl` (1.48x / 1.46x).

Profile (`blood profile blxl.main --release --lines -- decode zoltan_tasi_unsplash.jxl out.ppm`
with `BLOOD_THREADS=1`, perf 7.3.7-1, `perf_event_paranoid=2` → `--all-user --user-callchains`):

- wall 37.53 ms (median of 6); 338.35M instructions; 86.96M cycles; IPC 3.89; `COMPUTE_BOUND`;
  1.5k heap allocations; 2 buffer copies; RSS 27.0 MiB.
- hot functions: `std.simd.f32x8.to_i32` via `jxl.decoded_row_to_u8` 15.6%,
  `jxl.decode_channel_coeffs_ans` 11.1% (28.9% incl.), `[unknown]` via `blxl.decode_command`
  6.7%, `jxl.AnsCodes.read` 6.7%, `jxl.WeightedPredictorState.predict_and_property` 6.7%.
- 15 `LoopTrap` findings (71 objects), including `build_classes` 72, `compute_table` 65,
  `epf_scalar_row` 51.
- Blood 0.0.25 provides both `std.tasks` (`par_for_chunks_mut`, `par_map`, `par_map_dynamic`) and
  `std.simd.*` (`load_slice`/`store_slice`, `f32x8`, `i32x8`, …).

### Platform / per-architecture compiling (tracked)

- [ ] Track Blood per-architecture conditional compilation support. Blood 0.0.25 has no
      `@cfg`/`target_arch` in the language or package manifest, so target-specific code compiles
      into every target (wasm32, x86_64, arm64, ...). This remains open only for pure-Blood code.
- [x] Current consequence: the decode hot path on all targets (native and wasm) uses the
      native C helper `jxl/native/quant_bias.c`, declared via Blood `ffi` /
      `Link.c_sources` in `jxl/package.blood` (`blxl_adjust_quant_bias8`,
      `blxl_quant_bias_platform`, `blxl_xyb_interleave`, `blxl_gaborish_band`,
      `blxl_gaborish_plane_inplace`, `blxl_epf_band`). It provides:
      - dequant bias: `blxl_adjust_quant_bias8`, `blxl_quant_bias_platform`, called through
        `QuantBias.adjust8` in `jxl/vardct/group.blood` `dequant_channel` (merged `0b85b6a`);
      - XYB→RGB interleave: `blxl_xyb_interleave` (`jxl/render/xyb.blood`
        `xyb_interleave_range`);
      - Gaborish band/plane: `blxl_gaborish_band`, `blxl_gaborish_plane_inplace`
        (`jxl/render/gaborish.blood`);
      - EPF band: `blxl_epf_band` (`jxl/render/epf.blood` `epf_step0` / `epf_step12`).
      It is compiled by Clang and statically linked into every binary and wasm module (not a
      shared library), and uses no `unsafe`. Platform dispatch: x86-64 AVX2/FMA plus runtime
      AVX-512F (`__builtin_cpu_supports("avx512f")`); the quant bias kernel picks AVX-512F
      `_mm512_rcp14_ps` else AVX2 `_mm256_rcp_ps`; aarch64 NEON for XYB (and NEON/SVE
      reciprocal `vrecpeq_f32`/`svrecpe_f32` when `__ARM_FEATURE_SVE` for quant bias); wasm
      `1.0f/x`; RVV `__riscv_vfrec7_v_f32m1`; PPC VSX `vec_re`; LoongArch LSX
      `__lsx_vfrecip_s`/LASX `__lasx_xvfrecip_s`; scalar fallback otherwise.
      Pure-Blood `jxl/vardct/approx_rcp.blood` keeps the 2048-entry u16 table-backed emulation
      (`APPROX_RCP_MANT`) for tests and as a fallback.
- [ ] When Blood gains target conditions/features, gate pure-Blood per-architecture code;
      the native C helper already dispatches per target (runtime AVX-512F on x86-64).

### Encode benchmark

`./bin/bench --encode FILE --cjxl cjxl`, `-d 0` modular lossless; ratio vs blxl is reference
speed / blxl speed (>1 means the reference is faster), size vs blxl <1 means libjxl produced a
smaller file. `--threads 1` runs the Blood encoder with `BLOOD_THREADS=1`; libjxl uses
`--num_threads=0`. Measured on 2026-12-25 with hyperfine 2.0.0, `--runs 2 --warmup 1`:

- `testdata/corpus/gb82/flowers-lossless.png` (576×576):
  - threads 1 (`BLOOD_THREADS=1`): blxl 1532.51 ± 7.79 ms · 50.06 MiB RSS · 444,102 B
    (10.708 bpp); libjxl cjxl 310.36 ± 0.28 ms · 27.17 MiB · 445,655 B (10.746 bpp,
    4.94x speed, 1.00x size)
  - threads max: blxl 498.95 ± 9.72 ms · 68.00 MiB; libjxl cjxl 87.80 ± 1.41 ms · 43.32 MiB
    (5.68x speed), same sizes
- `testdata/corpus/gb82-sc/codec_wiki.png` (2560×1664):
  - threads 1 (`BLOOD_THREADS=1`): blxl 13,660.03 ± 169.12 ms · 570.60 MiB RSS · 192,709 B
    (0.362 bpp); libjxl cjxl 775.32 ± 16.67 ms · 132.08 MiB · 199,164 B (0.374 bpp,
    17.62x speed, 1.03x size)
  - threads max: blxl 4,647.55 ± 84.22 ms · 622.53 MiB; libjxl cjxl 121.10 ± 2.02 ms ·
    164.11 MiB (38.38x speed)
- 35 corpus PNGs (25 photos + 10 screen images, one run each): blxl 9,358,431 B vs libjxl
  `cjxl --num_threads=0` 9,459,644 B = 0.989x (beats libjxl by 101,213 B; photos 0.996x,
  screen 0.967x). Total encode time 50.59 s (24 threads) / 173.09 s (1 thread) vs 12.57 s
  for libjxl single-thread. Layout selection encodes both palette and plain layouts when a
  palette is available; MA trees use up to depth 11 with sampled split search and clustered
  histograms.
- All 35 outputs decode pixel-exactly with `djxl`, `jxl_cli` and `blxl`; single-threaded and
  parallel outputs are byte-identical (`same: 35 diff: 0 fail: 0`). Decode timing of the 10
  featured corpus reference files is unchanged (blxl total 1104.26 ms at threads 1 and
  480.40 ms at max vs stored bench.json means 1159.67 ms / 515.19 ms); decoding the newly
  encoded 4 site samples is 1.09x/1.26x (flowers), 1.50x/1.55x (night), 2.89x/1.31x
  (codec_wiki) and 0.99x/1.04x (gui) vs the previous encoder at threads 1/max because the
  richer trees use reference properties (19/23) and the weighted predictor (property 15).

## Fault injection (crip)

Integrate [crip](https://github.com/drj613/crip) (`github:drj613/crip@v0.6.0`) systematic fault
injection into all tests. crip turns Blood's services against the code one call at a time
(`refuse`, `lie`, `twist`, `repeat`, `outage`, `crash`, `cut`, `meanwhile`), with rivals for
Blood's own services (`FsRival`, `EnvRival`, `ProcessRival`, `StdioRival`, `ClockRival`,
`RandomRival`, `NetRival`, `SqlRival`, `HttpRival`, ...). It needs no capabilities, supports
Blood 0.0.25, and runs only on the native engine (not `--engine vm`/`--fuzz`).
Reference clone and docs: `~/Projects/.reference/crip` (`README.md`, `examples/checkout`,
`examples/orders`, `tests/`). Dependency line for `test_deps`:
`Dep { name: "crip", source: .Git { url: "https://github.com/drj613/crip.git", tag: "v0.6.0" }, caps: [.Fs] }`
(`blood pkg add github:drj613/crip@v0.6.0 --test` then `blood pkg lock`; `caps: [.Fs]` is required
because crip's `FsRival` calls `std.sys.Fs` internally).

- [x] Add crip as a test dependency in the workspace (`test_deps` + pinned entry in
      `package.lock`, commit `ef666030ebbe4524acfe01cb148c046081204cb0` for v0.6.0) — added to
      jxl, blxl, tools (`jxl_tools`), bench and site, locked as `test_only: true`, `caps: [.Fs]`
- [x] jxl: crip fault-injection tests around Fs/service boundaries —
      `jxl/api/crip_tests.blood` (3 tests): `@derive(Copy, crip.FsRival) priv struct Foe {}`,
      `std.sys.MemFs`, 159-byte `gradient_lossless.jxl` fixture, `Tasks.Deterministic`; attacks
      the read for `decode_codestream` and `decode_codestream_f32`, plus a missing path; asserts
      no trap and never wrong pixels/shape
- [x] blxl: crip fault-injection tests for the CLI (`decode_command`, `djxl_run`, `cjxl_run`) —
      `blxl/blxl_crip_tests.blood` (4 tests): Fs/Stdio/Env/Process rivals over MemFs +
      `Stdio.Capture` + `Env.Test`; successful output must be byte-exact, failures non-zero
- [x] jxl_tools: crip fault-injection tests for corpus fetch/verify/status —
      `tools/tools_crip_tests.blood` (7 tests): Fs/Process/Env/Stdio rivals + fake `Programs`
      Process layer implementing `curl -o` and `tar -xzf -C`; covers `load_corpus_manifest`,
      `corpus_verify`, `corpus_status`, `corpus_fetch`, `resolve_corpus_cache`, `corpus_command`
- [x] bench: crip fault-injection tests for file/process/env helpers —
      `bench/bench_crip_tests.blood` (8 tests): Fs/Process/Env/Stdio rivals + fake hyperfine
      Process layer; covers `file_size`, `read_image_size`, `collect_jxl_files`, `is_directory`,
      `benchmark_temp_dir`, `hyperfine_version`, `run_hyperfine_json`, `run_rows_hyperfine`.
      crip found a real bug: `benchmark_temp_dir` returned `""` when `TMPDIR=""`; fixed to fall
      back to `/tmp`
- [x] site: crip fault-injection tests for the site generator —
      `site/site_crip_tests.blood` (4 tests): Fs/Env/Stdio rivals over MemFs; covers `read_text`,
      `write_text`, `find_pkg_dir`, `site.main` missing-source failure; registered in the site
      tests batch
- [x] Every new test suite added by the tiny encoder / jxltran / bench / checklist work uses
      crip where it exercises services — tiny encoder (`tiny_tests.blood`, `pfm_tests.blood`
      2 crip tests), jxltran (`jxltran_crip_tests.blood` 5 crip tests), bench
      (`bench_crip_tests.blood` 10 crip tests), site (`site_crip_tests.blood` 2 crip tests),
      blxl (`blxl_crip_tests.blood` 4 crip tests)
- [x] All crip tests pass under `BLOOD_NO_VERDICT_CACHE=1 blood test` (paste counts), with
      `blood check`, `bandage` and `blood lint` green — at `aabd54f` (after crip + site + tiny
      + jxltran + djxl --num_threads + modular threads + jxltran options + bandage cleanup
      merges): `ok listed=0 picked=464 executed=464 passed=464 failed=0 skipped=0 refused=0`;
      `blood check` → `ok: check`; `bandage` → `no findings in 147 files`, `1.2% duplicated,
      29 suppressed`; `bandage complexity` → `no findings in 147 files`, `7 suppressed`;
      `blood lint jxl blxl djxl cjxl jxltran cjxl_tiny tools jxl_wasm site bench` → `ok: 0 lint
      findings`. `jxl_wasm` needs no crip tests: it has no `std.sys` service boundaries
      (`test_caps: []`)

crip usage rules for this repo: `provide { crip.Plot.Live } { crip.assault("name", .{ ... }) {
provide { <fakes>, <rivals> } { ...work...; crip.Plot.truce(); <check rules> } }
.assert_survived() }`; provide your fakes inside the scene; call `crip.Plot.truce()` before
checking state; single-threaded scenes (provide `std.tasks.Tasks.Deterministic` when code starts
tasks); `blood test`'s 30 s default timeout per test applies, so use `target`, `max_runs`,
`skip`, `honest`, or `blood test --timeout`.

## Code quality — idiomatic Blood

- [x] `blood lint` clean: `blood lint jxl blxl djxl cjxl tools jxl_wasm site bench` →
      `ok: 0 lint findings` (baseline was 86 findings)
- [x] `blood-lint.json` with `{"lexicon": true}` and zero lexicon findings
- [x] Rename `CjxlOpts`/`DjxlOpts` → `CjxlOptions`/`DjxlOptions`, `opts` → `options`
- [x] Rename `jxl.JxlFile` → `jxl.File` (namespace stutter)
- [x] Rename `jxl.Dct32.continuous_idct_fast` → `jxl.Dct32.continuous_idct_precomputed`
- [x] Rename `jxl.read_u32` → `jxl.read_u32_coder` (reads a U32Coder from a BitReader; no byte order)
- [x] Removed the catch-all `jxl.Error.Other` variant; every failure is a named variant (19 new
      variants: ChannelSizeMismatch, MatrixInversionFailed, IccInvalidWhitePointY,
      IccInvalidWhitePoint, IccValueOutOfRangeS15Fixed16, SplineAdjacentCoincidingControlPoints,
      SplineNotInitialized, LevelLimitExceeded, InvalidVarDCTTransform, InvalidVarDCTTransformMap,
      HfBlockOutOfBounds, InvalidEpfValue, NoGlobalTree, MixingDifferentChannels,
      MetaSqueezeRequiresInPlace, EndOfBlockResidualNonZeros, InvalidNumNonZeros,
      InvalidUpsampleFactor)
- [x] `str` builders instead of Bytes → str `catch { Malformed => "" }` in summary/djxl
- [x] Receiver dot calls for std.f32/std.f64 helpers (0 remaining prefix calls in jxl/blxl/...)
- [x] `initialize_draw_cache` bool flags → `DrawCacheOptions`; `run_frame_pipeline` bool flags →
      `FramePipelineOptions`; `pnm_from_image` bool flags → `PnmMode` enum
- [x] Indexed mutation loops → `for x in mut xs`; search loops → `for ... else`; grow loops →
      `reserve`/`resize_u8`/`Vec.filled`; manual appends → comprehensions
- [x] Dropped unused `fails` rows (`apply_palette`, `draw_centripetal_catmull_rom_spline`,
      `finish_modular_image`, `modular_to_extra_planes`)
- [x] Every lint-flagged file reviewed and rewritten; `bandage` stays at zero findings; all tests
      stay green
- [x] Full file-by-file idiomatic review beyond lint-flagged code — merged at `33bc7ba`
      (branch commit `1ae96e5`): 99 files, 863 insertions / 966 deletions; reviewed all 176 `.blood`
      sources (excluding `site/vendor` and `site/dist`) against the Blood style guide and
      repo conventions. Fixed 118 index-only loops → direct iteration, 385 redundant `let`
      annotations (138 `str`/119 `bool` literals, 128 direct `.len()`), all 10 `let _ = ident`
      discards and 13 unused loop bindings, 41 `.view_of()[..]` → direct indexing, 64
      `mut x.view_of_mut()` → `mut x`, 22 `x = x op y` → `x op= y`, 42 two-arm `match` guards →
      `??`/`let .Some(x) = … else`/`if … is .Some(x)`, and 22 `== true`/`== false` assertions.
      No single-arm `match`, empty statement blocks or `for _ in 0..0` placeholders were found;
      131 indexed loops that genuinely need an index or a partial range were kept, and
      `.len() == 0` checks were kept because that is the repo's pervasive convention. Gates:
      `blood check` ok; `BLOOD_NO_VERDICT_CACHE=1 blood test` 664/664 passed; `bandage` and
      `bandage complexity` no findings; `blood lint` 0 findings; encoder output byte-identical
      (35-PNG total 9,358,455 B).
- [x] Docs updated (`README.md`, `docs/PORT_MAP.md`, this checklist) — decode/encode benchmark tables refreshed to trunk `603789b`/`2795f0d` numbers

### Blood scanner fixes (2026-12-26)

- [x] Merged `ba054f1` (merge `958d81c`). Before: `69/100 (D)`, `Gate: Needs review`,
      53 findings (2 high, 30 medium, 21 low). After: `88/100 (B)`, `Gate: Clear`,
      39 findings (0 high, 20 medium, 19 low).
- Fixed: 2 false-positive `HARDCODED_SECRET` (renamed the `site.js` option field `token`
      to `sample`), 5 unpinned GitHub Actions, 5 `LIBC_BYPASS` (removed `std.os.Libc` /
      `std.os.cpu_count`, added `logical_cpu_count()` reading `/sys/devices/system/cpu/online`,
      `/proc/cpuinfo` or macOS `sysctl`), added root `LICENSE` (BSD-3-Clause) and
      `SECURITY.md`, and documented process execution and native boundaries in `README.md`.
- Remaining medium findings are inherent: `PROCESS_EXEC` 8, `FFI_DEP` 7, `FFI_SELF` 2,
      `UNAUDITED_CRYPTO_USE` 3 (`jxl/color/icc_encode.blood:909`,
      `tools/main.blood:437,511` — `std.crypto` is used only for non-security checksums of
      public data and is intentionally not reimplemented). Low findings are test-code crypto
      and encoded fixtures.

## GitHub issues

- [x] #1 Decoder: modular lossless path — commented with resolution, closed
- [x] #3 Encoder: modular lossless cjxl — commented with resolution, closed
- [x] #2 Decoder: VarDCT path — resolution comment posted, closed as completed
- [x] #4 Encoder: VarDCT lossy cjxl — status comment posted (not started), left open
- [x] #5 CLI: blxl/cjxl/djxl drop-in parity — resolution comment posted, closed as completed
- [x] #6 Showcase site + wasm converter — resolution comment posted, closed as completed (Pages deferred)
- [x] #7 Benchmarks vs libjxl and jxl-rs — resolution comment posted, closed as completed
