# Port map: jxl-rs / libjxl → Blood (`jxl` package)

Goal: the **default** `cjxl` and `djxl` behaviour first (drop-in CLIs on top of the combined
`blxl` binary), then the remaining features.

Reference copies (read-only, outside this repo):
- `~/Projects/.reference/jxl-rs` (Rust decoder, `jxl/` crate) — primary port source.
- `~/Projects/.reference/libjxl` (C++ reference encoder + decoder).
- `/usr/sbin/cjxl`, `/usr/sbin/djxl` (libjxl v0.13.0 binaries).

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
              coeff_order, lf, (group pending)
  color/     tf, color
  icc/       icc, icc_tests
  render/    gaborish, epf, upsample, chroma_upsample, ycbcr, xyb, dither, frame_render
  features/  (pending: blending, noise, patches, splines)
  encode/    (pending: modular encoder, VarDCT encoder)
  api/       box, decoder, decoder_tests
blxl/        main (CLI), output (PPM/PNG/PGM/PFM/npy writers)
tools/       main (dump, compare against djxl)
```

## Status

| Blood file | Ports (jxl-rs / libjxl) | Status |
|---|---|---|
| `jxl/base/bit_reader.blood` | `jxl/src/bit_reader.rs` | done |
| `jxl/base/error.blood` | `jxl/src/error.rs` (subset) | done |
| `jxl/base/image.blood` | `image/` (simplified `ImageF32`, `ImageI32`) | done (minimal) |
| `jxl/base/rect.blood` | `image/rect.rs` | done |
| `jxl/base/util.blood` | `util/{bits,log2,mirror}.rs` | done |
| `jxl/base/bit_reader_tests.blood` | `bit_reader.rs` tests | done |
| `jxl/headers/fields.blood` | `headers/encodings.rs` (U32, Varint, F16, Bool, String, Extensions, enum coder), `decode.rs::unpack_signed` | done |
| `jxl/headers/size.blood` | `headers/size.rs` | done |
| `jxl/headers/bit_depth.blood` | `headers/bit_depth.rs` | done |
| `jxl/headers/color_encoding.blood` | `headers/color_encoding.rs` | done |
| `jxl/headers/extra_channels.blood` | `headers/extra_channels.rs` | done |
| `jxl/headers/image_metadata.blood` | `headers/image_metadata.rs` | done |
| `jxl/headers/transform_data.blood` | `headers/transform_data.rs` | done |
| `jxl/headers/file_header.blood` | `headers/mod.rs` FileHeader | done |
| `jxl/headers/summary.blood` | human-readable header summary (`blxl info`, `tools dump`) | done |
| `jxl/headers/frame_header.blood` | `headers/frame_header.rs` | done |
| `jxl/headers/modular.blood` | `headers/modular.rs` | done |
| `jxl/headers/permutation.blood` | `headers/permutation.rs` | done |
| `jxl/headers/toc.blood` | `headers/toc.rs` | done |
| `jxl/entropy/hybrid_uint.blood` | `entropy_coding/hybrid_uint.rs` | done |
| `jxl/entropy/huffman.blood` | `entropy_coding/huffman.rs` | done |
| `jxl/entropy/ans.blood` | `entropy_coding/ans.rs` | done |
| `jxl/entropy/context_map.blood` | `entropy_coding/context_map.rs` | done |
| `jxl/entropy/decode.blood` | `entropy_coding/decode.rs` (Histograms, SymbolReader, LZ77) | done |
| `jxl/entropy/entropy_tests.blood` | entropy unit tests | done |
| `jxl/modular/predict.blood` | `frame/modular/predict.rs` | done (golden test passes) |
| `jxl/modular/tree.blood` | `frame/modular/tree.rs` | done |
| `jxl/modular/decode.blood` | `frame/modular/decode/{channel,common,bitstream}.rs` | done (i32 storage, no specialized trees) |
| `jxl/modular/transforms.blood` | `frame/modular/transforms/{rct,palette,squeeze}.rs` | done |
| `jxl/modular/modular.blood` | `frame/modular/mod.rs`, `transforms/meta_apply.rs` | done (full-frame, no grids yet) |
| `jxl/vardct/transforms.blood` | `jxl_transforms` crate (`idct2d`, `reinterpreting_dct2d`, `transform.rs`, `transform_map.rs`) | done |
| `jxl/vardct/quantizer.blood` | `frame/quantizer.rs` | done |
| `jxl/vardct/quant_weights.blood` | `frame/quant_weights.rs` | done (golden test passes) |
| `jxl/vardct/block_context_map.blood` | `frame/block_context_map.rs` | done |
| `jxl/vardct/color_correlation.blood` | `frame/color_correlation_map.rs` | done |
| `jxl/vardct/coeff_order.blood` | `frame/coeff_order.rs` | done |
| `jxl/vardct/lf.blood` | `frame/modular/mod.rs` (`dequant_lf`, `decode_vardct_lf`, `decode_hf_metadata`) | done |
| `jxl/vardct/group.blood` | `frame/group.rs` (`decode_vardct_group`) | pending (next) |
| `jxl/color/tf.blood` | `color/tf.rs`, `util/{rational_poly,fast_math}.rs` | done |
| `jxl/color/color.blood` | `api/color.rs` (matrix/primaries/white point math), `util/linalg.rs` | done |
| `jxl/icc/icc.blood` | `icc/{mod,header,stream,tag}.rs` | done (not wired into decoder yet) |
| `jxl/render/gaborish.blood` | `render/stages/gaborish.rs` | done |
| `jxl/render/epf.blood` | `features/epf.rs`, `render/stages/epf/*` | done |
| `jxl/render/upsample.blood` | `render/stages/upsample.rs` | done |
| `jxl/render/chroma_upsample.blood` | `render/stages/chroma_upsample.rs` | done |
| `jxl/render/ycbcr.blood` | `render/stages/ycbcr.rs` | done |
| `jxl/render/xyb.blood` | `render/stages/xyb.rs` | done |
| `jxl/render/dither.blood` | `util/dither.rs` + `dither_32x32.bin` | done |
| `jxl/render/frame_render.blood` | pipeline stage order from `frame/render.rs` | done (filters + colour; no features yet) |
| `jxl/features/*` | `features/{blending,noise,patches,spline}.rs`, `render/stages/{blending,noise,patches,splines}.rs` | pending |
| `jxl/api/box.blood` | `api/box_parser.rs` (simplified full-buffer) | done (jxlc/jxlp/jbrd/Exif/xml/jumb/jxll) |
| `jxl/api/decoder.blood` | `api/{decoder,codestream_parser,image_info}.rs` | partial: modular single-section decode |
| `jxl/api/decoder_tests.blood` | decoder golden tests | done |
| `jxl/encode/*` | `libjxl/lib/jxl/enc_*.cc` | pending |
| `blxl/main.blood` | CLI: `blxl`, `cjxl`, `djxl` drop-in | partial (`blxl info/decode/debug`) |
| `blxl/output.blood` | PPM/PGM/PNG/PFM/npy writers | done |
| `tools/main.blood` | dev tools (`dump`, `compare` vs `djxl`) | done |
| `jxl_wasm/` | wasm32 converter | pending |
| `site/` | showcase site generator | pending |

## Current decoder milestone (PoC)

1. Default `djxl file.jxl out.ppm|png` for:
   - modular lossless (`cjxl -d 0`, e.g. `testdata/gradient_lossless.jxl`, `testdata/jxl-rs/3x3_srgb_lossless.jxl`) — **works**
   - VarDCT default (`cjxl -d 1`, e.g. `testdata/gradient_lossy.jxl`, `testdata/jxl-rs/basic.jxl`) — in progress
2. `blxl info FILE` — **works**
3. `cjxl in.ppm|png out.jxl` lossless (modular) then VarDCT — pending.
