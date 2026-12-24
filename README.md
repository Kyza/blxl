# blxl

A [Blood](https://github.com/anomalyco/blood) implementation of JPEG XL (ISO/IEC 18181):
the core codec library, drop-in `cjxl` and `djxl` command line tools on top of the combined
`blxl` binary, a WebAssembly converter and a showcase site.

## Repository layout

| Path | What it is |
|---|---|
| `jxl/` | Core codec library (namespace `jxl`): decoder and encoder |
| `jxl/base/` | Bit reader, errors, image buffers, small numeric helpers |
| `jxl/headers/` | Codestream headers (image, colour encoding, frame, TOC, permutation, modular) |
| `jxl/entropy/` | Prefix codes, ANS, hybrid integers, context maps, symbol reader, LZ77 |
| `jxl/modular/` | Modular mode: MA tree, predictors, inverse transforms, channel decoding |
| `jxl/vardct/` | VarDCT mode: dequantization matrices, IDCT, block maps, LF metadata |
| `jxl/render/` | Frame rendering: gaborish, EPF, upsampling, chroma upsampling, XYB, YCbCr, dither |
| `jxl/color/` | Transfer functions and colour encoding math |
| `jxl/icc/` | Compressed ICC profile decoding |
| `blxl/` | Command line tools (`blxl`, `cjxl`, `djxl`) and output writers |
| `tools/` | Development tools: `dump` (header info) and `compare` (diff against `djxl`) |
| `licenses/` | BSD-3-Clause LICENSE and PATENTS from libjxl and jxl-rs |
| `testdata/` | Small JPEG XL fixtures used by the tests |

## Status

- **Decoder (modular)**: works for single-group codestreams, including RCT, palette,
  squeeze, MA trees, ANS/prefix entropy, LZ77, gaborish and EPF restoration filtering.
  Output matches `djxl` (libjxl 0.13.0) byte-for-byte on the modular test fixtures.
- **Decoder (VarDCT)**: in progress (IDCT, dequantization matrices, LF/HF metadata,
  colour conversion are ported).
- **Encoder**: planned (modular lossless first, then VarDCT).
- **WASM converter and showcase site**: planned.
- **Benchmarks** against libjxl and jxl-rs: planned.

## Requirements

- Blood **0.0.22** (`workspace.blood` pins `toolchain: "0.0.22"`).
- Clang 16 or newer (and `wasm-ld` for the WebAssembly build).

## Build, test and run

From the workspace root:

```sh
blood check                      # type check every member
blood test                       # run all tests
blood build blxl.main -o ./blxl
```

Decode a JPEG XL file:

```sh
./blxl info image.jxl
./blxl decode image.jxl out.ppm
./blxl decode image.jxl out.png
```

Compare against libjxl's `djxl`:

```sh
blood build jxl_tools.main -o ./jxl_tools
./jxl_tools dump image.jxl
./jxl_tools compare image.jxl
```

## Output parity

- Decoding aims for pixel parity with the C++ reference implementation (`libjxl`); the
  conformance tolerances of ISO/IEC 18181-3 are the acceptance bar.
- Encoding emits valid JPEG XL bitstreams that `djxl` decodes; encoder output is not
  byte-identical to `cjxl` (the standard does not specify an encoding process).

## Specification

- ISO/IEC 18181-1:2024 — Part 1: Core coding system
- ISO/IEC 18181-2:2026 — Part 2: File format
- ISO/IEC 18181-3:2025 — Part 3: Conformance testing
- ISO/IEC 18181-4:2022 — Part 4: Reference software

The free 2019 Committee Draft of Part 1 is on arXiv (1908.03565) but predates the final
bitstream; the implementation follows the final standard.

## License and provenance

This project is a Blood port of the JPEG XL reference implementations:

- **libjxl** — <https://github.com/libjxl/libjxl> (C++ reference encoder and decoder)
- **jxl-rs** — <https://github.com/libjxl/jxl-rs> (Rust decoder)

Both are licensed under the BSD 3-Clause license, copyright the JPEG XL Project Authors,
with the Additional IP Rights Grant (Patents) in their `PATENTS` files.
See [NOTICE.md](NOTICE.md), `licenses/libjxl-LICENSE.txt`, `licenses/libjxl-PATENTS.txt`,
`licenses/jxl-rs-LICENSE.txt` and `licenses/jxl-rs-PATENTS.txt`.

Every ported Blood file names its source file and the BSD-3-Clause license of the
JPEG XL Project.
