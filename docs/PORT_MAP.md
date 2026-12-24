# Port map: jxl-rs / libjxl → Blood (`jxl` package)

Goal: the **default** `cjxl` and `djxl` behaviour first (drop-in CLIs on top of the combined `blxl` binary),
then the remaining features.

Reference copies (read-only, outside this repo):
- `~/Projects/.reference/jxl-rs` (Rust decoder, `jxl/` crate) — primary port source.
- `~/Projects/.reference/libjxl` (C++ reference encoder + decoder).
- `/usr/sbin/cjxl`, `/usr/sbin/djxl` (libjxl v0.13.0 binaries).

## Blood files

| Blood file | Ports (jxl-rs / libjxl) | Status |
|---|---|---|
| `jxl/bit_reader.blood` | `jxl/src/bit_reader.rs` | done |
| `jxl/error.blood` | `jxl/src/error.rs` (subset) | done |
| `jxl/headers/fields.blood` | `headers/encodings.rs` (U32, Varint, F16, Bool, String, Extensions, enum coder), `decode.rs::unpack_signed` | done |
| `jxl/headers/size.blood` | `headers/size.rs` | done |
| `jxl/headers/bit_depth.blood` | `headers/bit_depth.rs` | done |
| `jxl/headers/color_encoding.blood` | `headers/color_encoding.rs` | done |
| `jxl/headers/extra_channels.blood` | `headers/extra_channels.rs` | done |
| `jxl/headers/image_metadata.rs` -> `jxl/headers/image_metadata.blood` | `headers/image_metadata.rs` | done |
| `jxl/headers/transform_data.blood` | `headers/transform_data.rs` | done |
| `jxl/headers/file_header.blood` | `headers/mod.rs` FileHeader | done |
| `jxl/headers/summary.blood` | human-readable header summary (blxl info) | done |
| `jxl/headers/frame_header.blood` | `headers/frame_header.rs` | done |
| `jxl/headers/fields.blood` | see above | done |
| `jxl/util.blood` | `util/{bits,log2}.rs` | done |
| `jxl/rect.blood` | `image/rect.rs` | done |
| `jxl/image.blood` | `image/` (simplified `ImageF32`, `ImageI32`) | done (minimal) |
| `jxl/headers/permutation.blood` | `headers/permutation.rs` | Lehmer code done; entropy decode pending |
| `jxl/hybrid_uint.blood` | `entropy_coding/hybrid_uint.rs` | delegated (entropy subagent) |
| `jxl/huffman.blood` | `entropy_coding/huffman.rs` | delegated (entropy subagent) |
| `jxl/ans.blood` | `entropy_coding/ans.rs` | delegated (entropy subagent) |
| `jxl/context_map.blood` | `entropy_coding/context_map.rs` | delegated (entropy subagent) |
| `jxl/entropy_decode.blood` | `entropy_coding/decode.rs` (Histograms, SymbolReader, LZ77) | delegated (entropy subagent) |
| `jxl/color/tf.blood` | `color/tf.rs` (scalar) | done |
| `jxl/vardct/transforms.blood` | `jxl_transforms` crate (`idct2d`, `reinterpreting_dct2d`, `transform.rs`, `transform_map.rs`) | delegated (transforms subagent) |
| `jxl/color/color.blood` | `api/color.rs` (matrix/primaries/white point math), `util/linalg.rs` | delegated (color subagent) |
| `blxl/output.blood` | output writers (PPM/PNG/PFM/npy) | done |
| `jxl/headers/modular.blood` | `headers/modular.rs` | done |
| `jxl/modular/predict.blood` | `frame/modular/predict.rs` | done (golden test passes) |
| `jxl/api/box.blood` | `api/box_parser.rs` (simplified full-buffer) | done (jxlc/jxlp/jbrd/Exif/xml/jumb/jxll) |
| `jxl/quant_weights.blood` | `frame/quant_weights.rs` | pending |
| `jxl/quantizer.blood` | `frame/quantizer.rs` | pending |
| `jxl/coeff_order.blood` | `frame/coeff_order.rs` | pending |
| `jxl/block_context_map.blood` | `frame/block_context_map.rs` | pending |
| `jxl/color_correlation.blood` | `frame/color_correlation_map.rs` | pending |
| `jxl/modular_tree.blood` | `frame/modular/tree.rs`, `flat_tree.rs` | pending |
| `jxl/modular_predict.blood` | `frame/modular/predict.rs` | pending |
| `jxl/modular_rct.blood` | `frame/modular/transforms/rct.rs` | pending |
| `jxl/modular_palette.blood` | `frame/modular/transforms/palette.rs` | pending |
| `jxl/modular_squeeze.blood` | `frame/modular/transforms/squeeze.rs`, `smooth_squeeze.rs` | pending |
| `jxl/modular_transforms.blood` | `frame/modular/transforms/{meta_apply,apply_local,step,mod}.rs` | pending |
| `jxl/modular_decode.blood` | `frame/modular/decode/{bitstream,channel,common,mod}.rs` | pending |
| `jxl/modular.blood` | `frame/modular/mod.rs`, `buffers.rs` | pending |
| `jxl/icc.blood` | `icc/{mod,header,stream,tag}.rs` | pending |
| `jxl/frame_decode.blood` | `frame/decode.rs` | pending |
| `jxl/group.blood` | `frame/group.rs` (DC/AC group decode, dequant+IDCT) | pending |
| `jxl/render.blood` | `frame/render.rs` + `render/stages/*` (full-frame simplified) | pending |
| `jxl/features_*.blood` | `features/{blending,epf,noise,patches,spline}.rs` | pending |
| `jxl/color.blood` | `api/color.rs` (color encoding ↔ XYZ, ICC creation), `api/xyb_constants.rs` | pending |
| `jxl/box.blood` | `api/box_parser.rs` | pending |
| `jxl/api.blood` | `api/{decoder,codestream_parser,input,options,signature}.rs` | pending |
| `jxl/encode.blood` | `libjxl/lib/jxl/enc_*.cc` (modular, then VarDCT) | pending |
| `blxl/main.blood` | CLI: `blxl`, `cjxl`, `djxl` drop-in | skeleton only |
| `blxl/output.blood` | PNG/PPM/PFM/PGX/PAM/npy/JSON writers | pending |
| `jxl_wasm/` | wasm32 converter | pending |
| `site/` | showcase site generator | pending |

## Current decoder milestone (PoC)

1. Default `djxl file.jxl out.ppm|png` for:
   - modular lossless (`cjxl -d 0`, e.g. `testdata/gradient_lossless.jxl`, `testdata/jxl-rs/3x3_srgb_lossless.jxl`)
   - VarDCT default (`cjxl -d 1`, e.g. `testdata/gradient_lossy.jxl`, `testdata/jxl-rs/basic.jxl`)
2. `blxl info FILE`
3. `cjxl in.ppm|png out.jxl` lossless (modular) then VarDCT.
