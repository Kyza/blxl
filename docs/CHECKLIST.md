# blxl deliverable checklist

Definition of done for the Blood JPEG XL implementation. The deliverable is complete only
when every box below is checked, backed by `blood check`, `blood test`, `bandage`, and the
measured decoder corpus results.

Last measured state (2026-12-24):

- `blood check` → `ok: check`
- `blood test` → `picked=273 executed=273 passed=273 failed=0` (fresh run with
  `BLOOD_NO_VERDICT_CACHE=1`)
- `bandage` → `no findings in 96 files` (`2.2% duplicated, 22 suppressed`)
- `blood lint jxl blxl djxl cjxl tools jxl_wasm site bench` → `ok: 0 lint findings`
- jxl-rs decoder corpus (`~/Projects/.reference/jxl-rs/jxl/resources/test`): **120 / 120** files
  decode, **0** shape mismatches; **113 / 120** match `djxl` within 6.1e-5 max abs error.
- conformance images (`conformance_test_images/`, 38 files): **38 / 38** decode, **34 / 38**
  within 6.1e-5 of `djxl`.
- libjxl 0.13.0 `djxl` / `cjxl` are the output and CLI references; jxl-rs `jxl_cli` is the
  decoder source reference and the second benchmark target.

The 7 decoded files that still differ from `djxl` (all shapes match):

```
DIFF max=0.00128174 over=602 candle.jxl
DIFF max=0.00042462 over=18314 tirr_photo.jxl
DIFF max=0.000348091 over=4458 multiple_layers_noise_spline.jxl
DIFF max=0.000248387 over=3 conformance_test_images/bike.jxl
DIFF max=0.000248387 over=3 conformance_test_images/bike_5.jxl
DIFF max=7.7337e-05 over=29 conformance_test_images/animation_spline.jxl
DIFF max=7.7337e-05 over=29 conformance_test_images/animation_spline_5.jxl
```

`jxl_cli` differs from `djxl` too on these files (e.g. `candle.jxl` 0.00128, `tirr_photo.jxl`
0.2718, `bike.jxl` 0.000248, `multiple_layers_noise_spline.jxl` 0.000366,
`animation_spline.jxl` 0.000154), except that our `tirr_photo.jxl` output is closer to `djxl`
than `jxl_cli`'s.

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

- [ ] Frame name / duration metadata exposed in the API and `--metadata_out` (the decoder writes
      `"name": ""` and no per-frame durations)
- [ ] Premultiplied alpha handling (`alpha_associated`)
- [ ] General CMS / ICC colour transforms for non-sRGB primaries, white points and arbitrary ICC
      profiles (the corpus' `want_icc` files match `djxl` with the linear-sRGB rule, but no ICC
      transform engine exists yet)
- [ ] JPEG reconstruction / lossless JPEG transcode (`jbrd` / `--output_format=jpg`)
- [ ] Output downsampling (`djxl --downsampling`, decoder `downsampling_shift`)
- [ ] Incremental / progressive decoder API
- [ ] Official conformance suite (`libjxl/conformance` testcases) run and recorded
- [ ] Remaining 7 files outside 6.1e-5 (see table above; all decode with correct shape)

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
      gb82/gb82-sc corpus 10,731,144 B vs 9,459,644 B (1.134x), previously 81,099,194 B
- [ ] Modular encoder: container metadata boxes (ICC/Exif/XMP)
- [ ] Modular encoder: multi-threaded encoding (currently single-threaded)
- [ ] VarDCT lossy encoder (forward transforms, XYB forward, quantizer and quant tables, AC
      strategy, adaptive quantization, LF/HF metadata, block context map, colour correlation,
      entropy coding, distance→quality mapping, effort levels) — `cjxl -d > 0` currently warns and
      writes lossless modular
- [ ] `cjxl` option semantics (`-e`, `--progressive_*`, `--resampling`, `--lossless_jpeg`,
      `--modular`, `--effort`, …) — currently parsed and ignored

## CLI / library API (libjxl drop-in)

- [x] `blxl` combined binary: `info`, `decode`, `debug`, `djxl`, `cjxl`, `version`
- [x] `djxl` / `cjxl` help text matches libjxl 0.13.0 at all verbosity levels (line 1 is the
      blxl version string)
- [x] `--version` format and error messages (`SelectFormat failed`, `DecompressJxlToPackedPixelFile failed`, …)
- [x] Output formats: PNG (8/16-bit), PPM, PGM, PAM, PFM, npy (multi-frame npy supported)
- [x] `--metadata_out` JSON and `--icc_out` (embedded ICC profile)
- [x] Library API: `decode_codestream`, `decode_codestream_f32`, `parse_jxl_file`,
      `encode_modular_lossless`, `encode_modular_lossless_samples`, `wrap_jxl_container`
- [ ] `djxl --preview_out`
- [ ] `djxl --orig_icc_out`
- [ ] `djxl --downsampling` (parsed, ignored today)
- [ ] `djxl --num_threads` (parsed, ignored today; no parallel decode)
- [ ] `djxl --alpha_blend` / `--background`
- [ ] `djxl --output_extra_channels`, `--output_frames`, `--allow_partial_files`, `--print_read_bytes`
- [ ] Library API: decoder options (downsampling, colour profile), streaming/incremental decode,
      encoder options and VarDCT encode

## Showcase site + wasm converter

- [x] Blood static site generator (`site/main.blood` → `site/dist/`)
- [x] WebAssembly converter (`jxl_wasm`: `blxl_decode`, `blxl_encode`, wasm32-unknown-unknown)
- [x] Serve the site from a local HTTP server for development
      (`python3 -m http.server 8765 --bind 127.0.0.1` in `site/dist`; http://127.0.0.1:8765)
- [ ] Verify the wasm converter in a real browser (decode + encode round-trip) — verified with a
      Node DOM-mock harness only
- [ ] Enable GitHub Pages and publish `gh-pages` (deferred by kyza; needs repo admin)

## Benchmarks

- [x] Blood benchmark harness (`bench/main.blood`) comparing blxl, libjxl `djxl`, jxl-rs `jxl_cli`
- [x] Corpus benchmark mode: `./bin/bench --corpus [DIR]` (default `testdata/corpus/jxl`) times
      every `.jxl` file with the Blood decoder and prints per-file lines plus a summary
- [x] Decode benchmark numbers recorded (see below)
- [x] Matched thread modes in the hyperfine harness: `--threads 1|max|both` (default `both`)
- [x] Peak memory (peak RSS, MiB) reported for all three decoders in both thread modes, parsed
      from hyperfine's `summary.memory_peak_resident` in the same JSON run
- [ ] Encode benchmarks (size / quality vs `cjxl`) once the VarDCT encoder exists
- [ ] Conformance report script (decode every conformance testcase, diff against reference images)

## Performance (SIMD / parallelism)

- [x] SIMD / threading diagnosis recorded (below)
- [x] Parallelize independent groups with `std.tasks.par_for_chunks_mut` /
      `par_map_dynamic` (VarDCT HF groups, modular HF tiles, modular groups; LF group/HF metadata
      stays serial)
- [ ] SIMD hot loops with `std.simd.*`: `float_to_u8`/dither, EPF, gaborish, XYB conversion,
      upsampling, IDCT
- [ ] Remove `LoopTrap` bounds/overflow checks from hot loops (25 findings, e.g.
      `compute_table` 84, `decode_vardct_lf_group` 42, `decode_vardct_group` 41, `apply_palette` 34,
      `idct_32` 33, `reinterpreting_dct_32` 33, `afv_transform_to_pixels` 32, `epf_stage` 32)
- [ ] Cut allocation churn (profile: 169.4k heap allocs, 81.0k buffer copies per 1 MP decode)
- [x] Re-run `./bin/bench` (hyperfine) and record the new numbers

### SIMD / speed diagnosis (saved per kyza's request)

The decoder is **scalar and single-threaded**: it does not use `std.simd.*` and does not use
`std.tasks` workers. That is the main reason benchmarks look slow.

Benchmark harness (`./bin/bench FILE.jxl [--runs N] [--warmup N] [--threads 1|max|both]`;
hyperfine 2.0.0 runs blxl, libjxl `djxl` and jxl-rs `jxl_cli` as whole processes with identical
input and `.npy` output; default `--threads both` prints one block per thread mode; numbers below
are mean ms / MP/s with ratio vs blxl in parentheses and peak RSS in MiB as mean (max), parsed
from the same hyperfine JSON's `summary.memory_peak_resident`, `runs: 10, warmup: 3`):

`threads: 1 (matched)`:

| File | blxl (Blood) | libjxl `djxl` | jxl-rs `jxl_cli` | blxl RSS (MiB) | djxl RSS (MiB) | jxl_cli RSS (MiB) |
|---|---:|---:|---:|---:|---:|---:|
| `zoltan_tasi_unsplash.jxl` (896×1080) | 49.74 ms · 19.455 MP/s (1.00x) | 43.73 ms · 22.128 MP/s (1.14x) | 35.10 ms · 27.572 MP/s (1.42x) | 39.23 (max 39.36) | 43.86 (max 43.92) | 19.86 (max 19.99) |
| `green_queen_vardct_e3.jxl` (438×589) | 16.36 ms · 15.773 MP/s (1.00x) | 13.31 ms · 19.382 MP/s (1.23x) | 9.89 ms · 26.080 MP/s (1.65x) | 10.95 (max 11.05) | 19.14 (max 19.30) | 10.50 (max 10.58) |
| `gradient_lossy.jxl` (64×48) | 4.87 ms · 0.631 MP/s (1.00x) | 2.55 ms · 1.206 MP/s (1.91x) | 1.31 ms · 2.338 MP/s (3.71x) | 4.97 (max 5.05) | 9.56 (max 9.69) | 6.60 (max 6.79) |
| `gradient_lossless.jxl` (64×48) | 1.90 ms · 1.620 MP/s (1.00x) | 2.76 ms · 1.114 MP/s (0.69x) | 1.44 ms · 2.138 MP/s (1.32x) | 3.94 (max 4.02) | 9.20 (max 9.27) | 5.89 (max 6.06) |

`threads: max (machine default)`:

| File | blxl (Blood) | libjxl `djxl` | jxl-rs `jxl_cli` | blxl RSS (MiB) | djxl RSS (MiB) | jxl_cli RSS (MiB) |
|---|---:|---:|---:|---:|---:|---:|
| `zoltan_tasi_unsplash.jxl` (896×1080) | 25.88 ms · 37.395 MP/s (1.00x) | 24.36 ms · 39.726 MP/s (1.06x) | 16.69 ms · 57.997 MP/s (1.55x) | 55.78 (max 56.80) | 52.59 (max 53.26) | 31.66 (max 32.37) |
| `green_queen_vardct_e3.jxl` (438×589) | 12.73 ms · 20.258 MP/s (1.00x) | 8.89 ms · 29.007 MP/s (1.43x) | 7.24 ms · 35.649 MP/s (1.76x) | 15.53 (max 16.12) | 20.64 (max 20.85) | 12.44 (max 12.69) |
| `gradient_lossy.jxl` (64×48) | 5.30 ms · 0.579 MP/s (1.00x) | 3.85 ms · 0.798 MP/s (1.38x) | 1.86 ms · 1.649 MP/s (2.85x) | 4.93 (max 5.07) | 9.53 (max 9.73) | 6.84 (max 6.97) |
| `gradient_lossless.jxl` (64×48) | 1.86 ms · 1.651 MP/s (1.00x) | 3.59 ms · 0.856 MP/s (0.52x) | 1.84 ms · 1.673 MP/s (1.01x) | 3.91 (max 4.08) | 9.51 (max 9.65) | 6.12 (max 6.22) |

Optimized decoder (`runs: 20, warmup: 3`, after the decode optimization pass; mean ms · MP/s):

`threads: 1 (matched)`:

| File | blxl (Blood) | libjxl `djxl` | jxl-rs `jxl_cli` |
|---|---:|---:|---:|
| `zoltan_tasi_unsplash.jxl` (896×1080) | 33.51 ms · 28.875 MP/s | 44.25 ms · 21.866 MP/s (0.76x) | 34.33 ms · 28.184 MP/s (0.98x) |
| `green_queen_vardct_e3.jxl` (438×589) | 8.95 ms · 28.824 MP/s | 13.04 ms · 19.791 MP/s (0.69x) | 9.92 ms · 26.015 MP/s (0.90x) |
| `gradient_lossy.jxl` (64×48) | 0.79 ms · 3.879 MP/s | 2.62 ms · 1.174 MP/s (0.30x) | 1.55 ms · 1.988 MP/s (0.51x) |
| `gradient_lossless.jxl` (64×48) | 0.98 ms · 3.133 MP/s | 2.72 ms · 1.128 MP/s (0.36x) | 1.39 ms · 2.212 MP/s (0.71x) |

`threads: max (machine default)`:

| File | blxl (Blood) | libjxl `djxl` | jxl-rs `jxl_cli` |
|---|---:|---:|---:|
| `zoltan_tasi_unsplash.jxl` (896×1080) | 16.32 ms · 59.285 MP/s | 24.54 ms · 39.435 MP/s (0.67x) | 16.69 ms · 57.981 MP/s (0.98x) |
| `green_queen_vardct_e3.jxl` (438×589) | 5.89 ms · 43.818 MP/s | 9.03 ms · 28.582 MP/s (0.65x) | 7.35 ms · 35.110 MP/s (0.80x) |
| `gradient_lossy.jxl` (64×48) | 1.01 ms · 3.043 MP/s | 3.21 ms · 0.957 MP/s (0.31x) | 1.82 ms · 1.692 MP/s (0.56x) |
| `gradient_lossless.jxl` (64×48) | 1.11 ms · 2.779 MP/s | 3.44 ms · 0.894 MP/s (0.32x) | 1.91 ms · 1.605 MP/s (0.58x) |

Corpus sweep (`./bin/bench --corpus testdata/corpus/jxl --reps 1`, 184 files, 353.63 MP):
serial 17251.43 ms · 20.499 MP/s; parallel 5591.20 ms · 63.248 MP/s (3.09x from threads).

Profile (`blood profile blxl.main --release -- decode zoltan_tasi_unsplash.jxl out.ppm`, SIGPROF
fallback; `perf` is not installed):

- wall 119.2 ms (median of 6); 2.48B instructions; 588.9M cycles; IPC 4.21; `COMPUTE_BOUND`;
  169.4k heap allocations; 81.0k buffer copies.
- hot functions: `jxl.float_to_u8` 17.3%, `jxl.plus_sad` (EPF) 10.9%, `std.pow_pos64_norm` 8.2%,
  `jxl.read_token` 7.3%, `jxl.epf_stage` 6.4%.
- 25 `LoopTrap` findings (bounds/overflow checks inside hot loops), including `compute_table` 84,
  `decode_vardct_lf_group` 42, `decode_vardct_group` 41, `apply_palette` 34, `idct_32` 33,
  `reinterpreting_dct_32` 33, `afv_transform_to_pixels` 32, `epf_stage` 32, `apply_hsqueeze` 31,
  `decode_hf_metadata_group` 30.
- Blood 0.0.22 provides both `std.tasks` (`par_for_chunks_mut`, `par_map_dynamic`) and
  `std.simd.*` (`load_slice`/`store_slice`, `f32x8`, `i32x8`, …).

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
- [ ] Full file-by-file idiomatic review beyond lint-flagged code (e.g. remaining indexed loops
      that need an index, `match` with one arm, redundant annotations) — in progress
- [ ] Docs updated (`README.md`, `docs/PORT_MAP.md`, this checklist)

## GitHub issues

- [x] #1 Decoder: modular lossless path — commented with resolution, closed
- [x] #3 Encoder: modular lossless cjxl — commented with resolution, closed
- [x] #2 Decoder: VarDCT path — status comment posted (partial, measured results)
- [x] #4 Encoder: VarDCT lossy cjxl — status comment posted (not started)
- [x] #5 CLI: blxl/cjxl/djxl drop-in parity — status comment posted (partial)
- [x] #6 Showcase site + wasm converter — status comment posted (built, Pages deferred)
- [x] #7 Benchmarks vs libjxl and jxl-rs — status comment posted (decode done, encode pending)
