# Port map: jxl-rs / libjxl → Blood

Goal: the **default** `cjxl` and `djxl` behaviour first (drop-in CLIs on top of the combined
`blxl` binary), then the remaining features.

Reference copies (read-only, outside this repo):
- `~/Projects/.reference/jxl-rs` (Rust decoder, `jxl/` crate) — primary port source.
- `~/Projects/.reference/libjxl` (C++ reference encoder + decoder).
- `/usr/sbin/cjxl`, `/usr/sbin/djxl` (libjxl v0.13.0 binaries, CLI/behaviour reference).
- `~/Projects/.reference/jxl-rs/target/release/jxl_cli` (jxl-rs CLI, benchmark/oracle reference).

## Layout

`jxl/` is grouped like jxl-rs: one folder per subsystem, one file per ported Rust file.

```
jxl/
  base/      bit_reader, error, image, rect, util
  headers/   fields, size, bit_depth, color_encoding, extra_channels, image_metadata,
              transform_data, file_header, frame_header, modular, permutation, toc, summary
  entropy/   hybrid_uint, huffman, ans, context_map, decode, entropy_tests
  modular/   predict, tree, decode, transforms, modular, predict_tests
  vardct/    transforms, quantizer, quant_weights, block_context_map, color_correlation,
              coeff_order, lf, group, adaptive_lf
  color/     tf, color, tf_tests, color_tests
  icc/       icc, icc_tests
  render/    gaborish, epf, upsample, chroma_upsample, ycbcr, xyb, dither, frame_render, tests
  features/  patches, splines, blending, noise (+ tests)
  encode/    bit_writer, ans_writer, modular, encode_tests
  api/       box, decoder, decoder_tests
blxl/        main (combined CLI), djxl (drop-in djxl), cjxl (drop-in cjxl), output, input,
              djxl_help, cjxl_help
djxl/        thin standalone `djxl` wrapper package (entry djxl.main)
cjxl/        thin standalone `cjxl` wrapper package (entry cjxl.main)
tools/       Blood dev tools: dump (header info), compare (diff against djxl), encode (PPM→JXL)
jxl_wasm/   wasm32 converter exports (blxl_decode, blxl_encode)
site/        Blood showcase site generator (writes site/dist)
bench/       benchmark harness (blxl vs libjxl vs jxl-rs)
```

## Status

### Core decoder — done

| Blood file | Ports (jxl-rs / libjxl) | Status |
|---|---|---|
| `jxl/base/bit_reader.blood` | `jxl/src/bit_reader.rs` | done |
| `jxl/base/error.blood` | `jxl/src/error.rs` (subset) | done |
| `jxl/base/image.blood` | `image/` (`ImageF32`, `ImageI32`) | done (minimal) |
| `jxl/base/rect.blood` | `image/rect.rs` | done |
| `jxl/base/util.blood` | `util/{bits,log2,mirror}.rs` | done |
| `jxl/headers/fields.blood` | `headers/encodings.rs` (U32, Varint, F16, Bool, String, Extensions, enum coder), `decode.rs::unpack_signed` | done |
| `jxl/headers/size.blood` | `headers/size.rs` | done |
| `jxl/headers/bit_depth.blood` | `headers/bit_depth.rs` | done |
| `jxl/headers/color_encoding.blood` | `headers/color_encoding.rs` | done |
| `jxl/headers/extra_channels.blood` | `headers/extra_channels.rs` | done |
| `jxl/headers/image_metadata.blood` | `headers/image_metadata.rs` | done |
| `jxl/headers/transform_data.blood` | `headers/transform_data.rs` | done |
| `jxl/headers/file_header.blood` | `headers/mod.rs` FileHeader | done |
| `jxl/headers/summary.blood` | human-readable header summary | done |
| `jxl/headers/frame_header.blood` | `headers/frame_header.rs` | done |
| `jxl/headers/modular.blood` | `headers/modular.rs` | done |
| `jxl/headers/permutation.blood` | `headers/permutation.rs` | done |
| `jxl/headers/toc.blood` | `headers/toc.rs` | done |
| `jxl/entropy/hybrid_uint.blood` | `entropy_coding/hybrid_uint.rs` | done |
| `jxl/entropy/huffman.blood` | `entropy_coding/huffman.rs` | done |
| `jxl/entropy/ans.blood` | `entropy_coding/ans.rs` | done |
| `jxl/entropy/context_map.blood` | `entropy_coding/context_map.rs` | done |
| `jxl/entropy/decode.blood` | `entropy_coding/decode.rs` (Histograms, SymbolReader, LZ77) | done |
| `jxl/modular/predict.blood` | `frame/modular/predict.rs` | done (libjxl golden test passes) |
| `jxl/modular/tree.blood` | `frame/modular/tree.rs` | done |
| `jxl/modular/decode.blood` | `frame/modular/decode/{channel,common,bitstream}.rs` | done |
| `jxl/modular/transforms.blood` | `frame/modular/transforms/{rct,palette,squeeze}.rs` | done |
| `jxl/modular/modular.blood` | `frame/modular/mod.rs`, `transforms/meta_apply.rs` | done (full-frame, multi-group tiles, section 0 + groups) |
| `jxl/vardct/transforms.blood` | `jxl_transforms` crate (IDCT 2..256, rDCT, AFV, Hornuss) | done (golden hashes match jxl-rs scalar) |
| `jxl/vardct/quantizer.blood` | `frame/quantizer.rs` | done |
| `jxl/vardct/quant_weights.blood` | `frame/quant_weights.rs` | done (libjxl golden table passes) |
| `jxl/vardct/block_context_map.blood` | `frame/block_context_map.rs` | done |
| `jxl/vardct/color_correlation.blood` | `frame/color_correlation_map.rs` | done |
| `jxl/vardct/coeff_order.blood` | `frame/coeff_order.rs` | done (golden hashes match jxl-rs) |
| `jxl/vardct/lf.blood` | `frame/modular/mod.rs` (`dequant_lf`, `decode_vardct_lf`, `decode_hf_metadata`) | done |
| `jxl/vardct/group.blood` | `frame/group.rs` (`decode_vardct_group`) | done |
| `jxl/vardct/adaptive_lf.blood` | `frame/adaptive_lf_smoothing.rs` (444 path) | done |
| `jxl/color/tf.blood` | `color/tf.rs`, `util/{rational_poly,fast_math}.rs` | done |
| `jxl/color/color.blood` | `api/color.rs` (matrix/primaries/white point math), `util/linalg.rs` | done |
| `jxl/icc/icc.blood` | `icc/{mod,header,stream,tag}.rs` | done |
| `jxl/render/gaborish.blood` | `render/stages/gaborish.rs` | done |
| `jxl/render/epf.blood` | `features/epf.rs`, `render/stages/epf/*` | done |
| `jxl/render/upsample.blood` | `render/stages/upsample.rs` | done |
| `jxl/render/chroma_upsample.blood` | `render/stages/chroma_upsample.rs` | done |
| `jxl/render/ycbcr.blood` | `render/stages/ycbcr.rs` | done |
| `jxl/render/xyb.blood` | `render/stages/xyb.rs` | done |
| `jxl/render/dither.blood` | libjxl `render_pipeline/stage_write.cc` kDither | done |
| `jxl/render/frame_render.blood` | pipeline stage order from `frame/render.rs` | done (filters, splines, noise, colour, orientation, spot colours) |
| `jxl/features/noise.blood` + `jxl/render/noise.blood` | `features/noise.rs`, `render/stages/noise.rs`, `util/xorshift128plus.rs` | done (golden test) |
| `jxl/features/blending.blood` | `features/blending.rs`, `render/stages/blending.rs` | done (wired into frame coalescing) |
| `jxl/features/splines.blood` | `features/spline.rs`, `render/stages/splines.rs` | done (wired into pipeline) |
| `jxl/features/patches.blood` | `features/patches.rs`, `render/stages/patches.rs` | done (wired into the pipeline) |
| `jxl/api/box.blood` | `api/box_parser.rs` (simplified full-buffer) | done (jxlc/jxlp/jbrd/Exif/xml/jumb/jxll, out-of-order jxlp) |
| `jxl/api/decoder.blood` | `api/{decoder,codestream_parser,image_info}.rs` | done (one-shot): modular + VarDCT, multi-frame/animation, reference frames, preview, patches, blending, chroma subsampling, YCbCr, multi-group modular, multi-pass, float bit depths, extra channels. No streaming/incremental API yet |

### Encoder

| Blood file | Ports | Status |
|---|---|---|
| `jxl/encode/bit_writer.blood` | new | done |
| `jxl/encode/ans_writer.blood` | new (12-bit normalized ANS histograms, `(4,2,0)` hybrid uint, context map) | done |
| `jxl/encode/modular.blood` | new (modular lossless, 1..16-bit, multi-group, per-image RCT op selection, palette ≤70,000 colours, ANS + MA tree on stream/channel/local-gradient properties, per-class predictors from 14, opt-in forward squeeze, optional container) | done |
| VarDCT encoder | `libjxl/lib/jxl/enc_*.cc` | not implemented yet |

### CLIs and tools

| Blood file | Status |
|---|---|
| `blxl/main.blood` (`blxl info/decode/debug/djxl/cjxl`) | done |
| `blxl/djxl.blood` + `blxl/djxl_help.blood` (drop-in `djxl`) | done (help/version/options/output/messages; multi-frame npy output; no CMS ICC transform, no JPEG reconstruction, several flags parsed but ignored) |
| `blxl/cjxl.blood` + `blxl/cjxl_help.blood` (drop-in `cjxl`) | done for lossless modular (help/version/options/messages; 16-bit PNM input; `--container=0/1`); VarDCT falls back to lossless with a warning |
| `blxl/input.blood` | PNM (8/16-bit) and PNG (8-bit, color types 0/2/3/4/6) input |
| `blxl/output.blood` | PPM/PGM/PNG (8/16-bit)/PAM/PFM/npy (multi-frame) output |
| `tools/main.blood` | `dump`, `compare`, `encode` |
| `jxl_wasm/main.blood` | wasm32 exports `blxl_decode`, `blxl_encode` |
| `site/main.blood` | showcase site generator (site/dist) |
| `bench/main.blood` | benchmark harness |

## Known gaps

- No VarDCT encoder yet; `cjxl` prints a warning and writes a lossless modular codestream
  for `-d > 0`.
- Encoder uses fixed equal-length Huffman codes, one Gradient-predictor leaf and no
  palette/squeeze transforms; no ANS yet. Container metadata boxes (ICC/Exif/XMP) not written.
- No general CMS / ICC transform engine (the corpus' `want_icc` files match `djxl` through the
  linear-sRGB output rule); no JPEG reconstruction.
- Frame names/durations are not exposed; premultiplied alpha is not handled.
- `djxl --preview_out`, `--orig_icc_out`, `--downsampling`, `--num_threads`, `--alpha_blend` /
  `--background`, `--output_extra_channels`, `--output_frames`, `--allow_partial_files`,
  `--print_read_bytes` are parsed but not implemented.
- No incremental/streaming decoder API, no output downsampling, no SIMD or multithreading yet
  (scalar single-threaded decode; see `docs/CHECKLIST.md` for the benchmark/profile numbers).
- 7 of 120 corpus files decode with the right shape but differ from `djxl` by more than 6.1e-5
  (max 0.00128); see `docs/CHECKLIST.md`.

## Verified results

- jxl-rs decoder corpus (120 `.jxl` files): 120/120 decode, 0 shape mismatches, 120/120 within
  6.1e-5 max abs error of `djxl`. Conformance images: 38/38 decode, 38/38 within 6.1e-5
  (max error 4.29954e-05, `upsampling.jxl`/`upsampling_5.jxl`).
- Modular lossless decode matches `djxl` byte-for-byte on the test fixtures
  (`3x3_srgb_lossless`, `3x3a_srgb_lossless`, `extra_channels`, `lz77_copy_at_start`,
  `gradient_lossless`, `gray_alpha_lossless`).
- Multi-frame: `animation_seek_empty.jxl` `(2, 32, 32, 3)` max diff 0.0,
  `animation_seek_sprite_sheets.jxl` `(12, 64, 64, 3)` max diff 3.1e-6.
- `blxl`/`cjxl` lossless modular encode round-trips pixel-exactly through our decoder and `djxl`
  (8-bit single group, 8-bit multi-group 1500x1200, 16-bit multi-group 1500x1200, 16-bit
  container). `cjxl` output is not byte-identical to libjxl's (encoding is unspecified).
- Help text matches libjxl 0.13.0 for `djxl -h`, `djxl -h -v` and `cjxl -h` after line 1
  (which is the blxl version string).
