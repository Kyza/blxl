# blxl deliverable checklist

Definition of done for the Blood JPEG XL implementation. The deliverable is complete only
when every box below is checked, backed by `blood check`, `blood test`, `bandage`, and the
measured decoder corpus results.

Last measured state (2026-12-24):

- `blood check` → `ok: check`
- `blood test` → `picked=263 executed=263 passed=263 failed=0` (fresh run with
  `BLOOD_NO_VERDICT_CACHE=1`)
- `bandage` → `no findings in 96 files`
- `blood lint jxl blxl djxl cjxl tools jxl_wasm site bench` → `ok: 0 lint findings`
- jxl-rs decoder corpus (`~/Projects/.reference/jxl-rs/jxl/resources/test`): **50 / 120** files decode;
  **46 / 50** match `djxl` within 6.1e-5; **11 / 38** conformance images decode (**9 / 11** match `djxl`).

The 4 remaining decoded files that differ from `djxl`:
- `conformance_test_images/grayscale.jxl`, `grayscale_5.jxl`: CMS / `want_icc` gray transfer function (max 0.287)
- `lossy_with_icc.jxl`: CMS / embedded ICC (max 0.231)
- `large_header.jxl`: only 3 of 259 channels are emitted (256 extra channels dropped)
- libjxl 0.13.0 `djxl` / `cjxl` are the output and CLI references; jxl-rs `jxl_cli` is the
  decoder source reference and the second benchmark target.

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
- [x] Box parsing for containers (`jxl/api/box.blood`)
- [x] Compressed ICC profile decoding (`jxl/icc/`)
- [x] Transfer functions and colour-encoding math (`jxl/color/`)
- [x] One-shot decode API (`decode_codestream`, `decode_codestream_f32`)
- [x] Tests: `verify` library property tests (`encode round-trips random images`, `upsample clips to the target size on odd frames`)

### Decoder features still missing

- [ ] Multi-frame codestreams and reference frames (animation, frame coalescing, frame names,
      frame durations, `is_last=false`, `ReferenceOnly` frames, LF frames)
- [ ] Preview frames (`have_preview`; `djxl --preview_out`)
- [ ] Patches wired into the decode pipeline (`read_frame_features` rejects `has_patches()`;
      `jxl/features/patches.blood` is ported and tested)
- [ ] Blending and frame cropping wired into the pipeline (`needs_blending()`; `jxl/features/blending.blood`
      is ported and tested)
- [ ] Chroma subsampling: 4:2:0, 4:2:2, 4:4:0 (`is444()` is required today)
- [ ] `do_ycbcr` frames and JPEG reconstruction (`jbrd` / lossless JPEG transcode)
- [ ] Multi-group modular frames (tile-based modular decoding with borders)
- [ ] Multi-group modular extra channels in VarDCT frames (`section0_only` is required today)
- [ ] Multi-pass (progressive) frames (`passes.num_passes != 1` rejected today)
- [ ] `xyb_encoded` modular frames
- [ ] Floating-point sample bit depth (16-bit float, 32-bit float)
- [ ] CMS / ICC colour transforms for `want_icc=1` files and non-sRGB primaries / white point /
      custom gamma (currently sRGB fallback)
- [ ] Extra channel types beyond alpha (spot colour, black, …) and premultiply alpha
- [ ] Output downsampling (`djxl --downsampling`, decoder `downsampling_shift`)
- [ ] Incremental / progressive decoder API
- [ ] Official conformance suite (`libjxl/conformance` testcases) run and recorded

### Decoder bugs found against `djxl` (all in the 49 passing files)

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
- [ ] `large_header.jxl`: 256 extra channels are dropped in output (only colour + alpha are
      interleaved)
- [ ] `grayscale.jxl`, `grayscale_5.jxl`, `lossy_with_icc.jxl`: CMS/ICC mismatch (see CMS item)

## Encoder

- [x] Bit writer (`jxl/encode/bit_writer.blood`)
- [x] Modular lossless encoder: 8-bit, 1/3/4 channels, ≤ 1024×1024, single group, Gradient
      predictor, fixed Huffman, bare codestream (`jxl/encode/modular.blood`)
- [x] Round-trips through `blxl`, `jxl_cli` and `djxl` (tests in `jxl/encode/encode_tests.blood`)
- [ ] Modular encoder: multi-group (> 1024×1024)
- [ ] Modular encoder: RCT / palette / squeeze transforms
- [ ] Modular encoder: ANS entropy and better predictor/tree selection
- [ ] Modular encoder: 16-bit input and output
- [ ] Modular encoder: container output (jxlc/jxlp), metadata, ICC
- [ ] VarDCT lossy encoder (forward transforms, XYB forward, quantizer and quant tables, AC
      strategy, adaptive quantization, LF/HF metadata, block context map, colour correlation,
      entropy coding, distance→quality mapping, effort levels) — `cjxl -d > 0` currently warns and
      writes lossless modular
- [ ] `cjxl` option semantics (`-e`, `--progressive_*`, `--resampling`, `--lossless_jpeg`,
      `--modular`, `--effort`, …) — currently parsed and ignored

## CLI / library API (libjxl drop-in)

- [x] `blxl` combined binary: `info`, `decode`, `debug`, `djxl`, `cjxl`, `version`
- [x] `djxl` / `cjxl` help text byte-identical to libjxl 0.13.0 at all verbosity levels
- [x] `--version` format and error messages (`SelectFormat failed`, `DecompressJxlToPackedPixelFile failed`, …)
- [x] Output formats: PNG (8/16-bit), PPM, PGM, PAM, PFM, npy
- [x] `--metadata_out` JSON and `--icc_out` (embedded ICC profile)
- [x] Library API: `decode_codestream`, `decode_codestream_f32`, `parse_jxl_file`, `encode_modular_lossless`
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
- [ ] Serve the site from a local HTTP server for development (GitHub Pages is deferred)
- [ ] Verify the wasm converter in a real browser (decode + encode round-trip)
- [ ] Enable GitHub Pages and publish `gh-pages` (deferred by kyza; needs repo admin)

## Benchmarks

- [x] Blood benchmark harness (`bench/main.blood`) comparing blxl, libjxl `djxl`, jxl-rs `jxl_cli`
- [x] Decode benchmark numbers recorded (see below)
- [ ] Single-thread comparison flags built into the harness
- [ ] Encode benchmarks (size / quality vs `cjxl`) once the VarDCT encoder exists
- [ ] Conformance report script (decode every conformance testcase, diff against reference images)

## Performance (SIMD / parallelism)

- [x] SIMD / threading diagnosis recorded (below)
- [ ] Parallelize independent groups/LF groups with `std.tasks.par_for_chunks_mut` /
      `par_map_dynamic`
- [ ] SIMD hot loops with `std.simd.*`: `float_to_u8`/dither, EPF, gaborish, XYB conversion,
      upsampling, IDCT
- [ ] Remove `LoopTrap` bounds/overflow checks from hot loops (25 findings, e.g.
      `compute_table` 84, `decode_vardct_lf_group` 42, `decode_vardct_group` 41, `apply_palette` 34,
      `idct_32` 33, `reinterpreting_dct_32` 33, `afv_transform_to_pixels` 32, `epf_stage` 32)
- [ ] Cut allocation churn (profile: 169.4k heap allocs, 81.0k buffer copies per 1 MP decode)
- [ ] Re-run `./bin/bench` and record the new numbers

### SIMD / speed diagnosis (saved per kyza's request)

The decoder is **scalar and single-threaded**: it does not use `std.simd.*` and does not use
`std.tasks` workers. That is the main reason benchmarks look slow.

Benchmark harness (`./bin/bench FILE.jxl --reps 3`; blxl timed in-process, refs include
process startup + npy write):

| File | blxl (Blood) | libjxl `djxl` | jxl-rs `jxl_cli` |
|---|---:|---:|---:|
| `zoltan_tasi_unsplash.jxl` (896×1080, 20 groups) | 84.2 ms · 11.50 MP/s | 29.7 ms · 32.57 MP/s (2.83x) | 13.4 ms · 72.51 MP/s (6.31x) |
| `green_queen_vardct_e3.jxl` (438×589, 6 groups) | 61.7 ms · 4.18 MP/s | 14.9 ms · 17.31 MP/s (4.14x) | 7.4 ms · 34.83 MP/s (8.33x) |
| `gradient_lossy.jxl` (64×48) | 10.2 ms · 0.30 MP/s | 7.9 ms · 0.39 MP/s (1.29x) | 2.9 ms · 1.04 MP/s (3.46x) |
| `gradient_lossless.jxl` (64×48) | 0.40 ms · 7.69 MP/s | 4.6 ms · 0.67 MP/s (0.09x) | 2.3 ms · 1.35 MP/s (0.18x) |

Fair single-thread comparison on `zoltan_tasi_unsplash.jxl` (process wall incl. npy write, median of 5):

| Command | Median |
|---|---:|
| `blxl decode` | 100.2 ms |
| `djxl --num_threads=1` | 44.1 ms (2.3x faster) |
| `djxl` default (24 threads) | 27.0 ms (3.7x faster) |
| `jxl_cli --num-threads 1` | 27.3 ms (3.7x faster) |
| `jxl_cli` default | 11.2 ms (9.0x faster) |

Profile (`blood profile blxl.main --release -- decode zoltan_tasi_unsplash.jxl out.ppm`, SIGPROF
fallback; `perf` is not installed):

- wall 119.2 ms (median of 6); 2.48B instructions; 588.9M cycles; IPC 4.21; `COMPUTE_BOUND`;
  169.4k heap allocations; 81.0k buffer copies.
- hot functions: `jxl.float_to_u8` 17.3%, `jxl.plus_sad` (EPF) 10.9%, `std.pow_pos64_norm` 8.2%,
  `jxl.read_token` 7.3%, `jxl.epf_stage` 6.4%.
- 25 `LoopTrap` findings (bounds/overflow checks inside hot loops), including `compute_table` 84,
  `decode_vardct_lf_group` 42, `decode_vadct_group` 41, `apply_palette` 34, `idct_32` 33,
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
