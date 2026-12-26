# blxl agent notes

Blood 0.0.23 workspace implementing JPEG XL (ISO/IEC 18181).

## Layout

- `jxl/` — core codec library (namespace `jxl`): decoder and encoder.
  - `base/` bit reader, errors, image buffers, rect, util
  - `headers/` codestream headers (image, colour encoding, frame, TOC, permutation, modular)
  - `entropy/` prefix codes, ANS, hybrid uint, context map, symbol reader, LZ77
  - `modular/` modular mode (MA tree, predictors, transforms, channel decode)
  - `vardct/` VarDCT mode (transforms/IDCT, quantizer, dequant matrices, block maps, LF metadata)
  - `color/` transfer functions and colour encoding math
  - `icc/` compressed ICC profile decoding
  - `render/` frame render stages (gaborish, EPF, upsample, chroma, XYB, YCbCr, dither)
  - `features/` patches, splines, noise, blending
  - `encode/` encoder
  - `api/` box parser and one-shot decoder
- `blxl/` — command line tools: `blxl` (combined), `cjxl` (encoder), `djxl` (decoder).
- `tools/` — Blood dev tools (`dump`, `compare` against `djxl`).
- `licenses/` — BSD-3-Clause LICENSE and PATENTS from libjxl and jxl-rs.
- `docs/reference/` — captured reference CLI help.
- `testdata/` — generated test images and `.jxl` files.
- `spec/` — gitignored local spec text (not committed).

## References (read-only, outside the repo)

- `~/Projects/.reference/jxl-rs` — Rust decoder (the primary port source; BSD-3-Clause).
- `~/Projects/.reference/libjxl` — C++ reference encoder and decoder (BSD-3-Clause).
- `/usr/sbin/cjxl`, `/usr/sbin/djxl` — libjxl v0.13.0 binaries (black-box oracle).

## Conventions

- Every file starts with `namespace jxl` (library) or `namespace blxl` (CLI).
- Ported code carries a comment naming the source file and `BSD-3-Clause, Copyright (c) the JPEG XL Project Authors`.
- `pub` on exported items, `priv` on local helpers.
- No `let mut`; locals are mutable by default (`let x: u64 = 0`).
- Free functions taking a `mut` parameter must be called with `mut x` (`read_u32(mut br, c)`); method calls are automatic (`br.read(8)`).
- Failures use `jxl.Error` (`fails { Error }`), propagate with `?`.
- Use `get_view`/`get_cloned`/bounds checks for untrusted indices; `v[i]` traps.
- No `unsafe` (Blood has none). One native C helper exists: `jxl/native/quant_bias.c` — dequant bias (`blxl_adjust_quant_bias8`, `blxl_quant_bias_platform`), XYB→RGB interleave (`blxl_xyb_interleave`), Gaborish band/plane (`blxl_gaborish_band`, `blxl_gaborish_plane_inplace`) and EPF band (`blxl_epf_band`); AVX2/FMA + runtime AVX-512F dispatch on x86-64, aarch64 NEON for XYB, scalar fallback. Declared via Blood `ffi` / `Link.c_sources` in `jxl/package.blood`.
