# blxl

A [Blood](https://github.com/anomalyco/blood) implementation of JPEG XL (ISO/IEC 18181):
the core codec library, drop-in `cjxl` and `djxl` command line tools on top of the combined
`blxl` binary, a WebAssembly converter and a showcase site.

```sh
blood check && blood test
blood build blxl.main -o ./blxl        # combined CLI
blood build djxl.main -o ./djxl        # drop-in djxl
blood build cjxl.main -o ./cjxl        # drop-in cjxl
blood run site.main                    # writes the showcase site to site/dist
```

## What it does

- **Decodes JPEG XL** (`.jxl` bare codestreams and containers): Modular and VarDCT frames,
  multi-frame images with reference frames, animation coalescing and blending, preview frames,
  prefix/Huffman and ANS entropy, LZ77, RCT, palette, squeeze, MA trees, IDCT 2–256 (DCT,
  AFV, Hornuss), dequantization matrices, block context maps, adaptive LF smoothing,
  gaborish, EPF, noise synthesis, splines, patches, upsampling, chroma upsampling (4:2:0,
  4:2:2, 4:4:0), YCbCr, XYB colour conversion, multi-group modular, multi-pass frames,
  float bit depths, extra channels (alpha, spot colour), orientation.
- **Encodes JPEG XL** (lossless modular): integer bit depths 1–16, 1/3/4 channels,
  multi-group tiling, YCoCg RCT and optional ISOBMFF container wrapping; round-trips through
  the Blood decoder, `jxl_cli` and `djxl`.
- **Drop-in CLIs**: `blxl`, `djxl`, `cjxl` reproduce libjxl v0.13.0's help text, option
  parsing, output formats and messages for the supported feature set.
- **Self-contained WebAssembly converter**: `jxl_wasm` exports `blxl_decode` / `blxl_encode`;
  the showcase site runs the codec in a Web Worker (`worker.js` + `codec.wasm`) and draws its
  page with the Blood native UI (`pkg/ui` + `ui.web.Surface`).

## Repository layout

| Path | What it is |
|---|---|
| `jxl/` | Core codec library (namespace `jxl`): decoder and encoder |
| `jxl/base/` | Bit reader, errors, image buffers, small numeric helpers |
| `jxl/headers/` | Codestream headers (image, colour encoding, frame, TOC, permutation, modular) |
| `jxl/entropy/` | Prefix codes, ANS, hybrid integers, context maps, symbol reader, LZ77 |
| `jxl/modular/` | Modular mode: MA tree, predictors, inverse transforms, channel decoding |
| `jxl/vardct/` | VarDCT mode: transforms/IDCT, dequantization matrices, block maps, LF metadata, group decode, adaptive LF smoothing |
| `jxl/render/` | Frame rendering: gaborish, EPF, upsampling, chroma upsampling, XYB, YCbCr, dither |
| `jxl/features/` | Patches, splines, blending, noise |
| `jxl/color/` | Transfer functions and colour encoding math |
| `jxl/icc/` | Compressed ICC profile decoding |
| `jxl/encode/` | Bit writer and modular lossless encoder |
| `jxl/api/` | Box parser and one-shot decoder |
| `blxl/` | Command line tools (`blxl`, `djxl`, `cjxl`), input/output, help texts |
| `djxl/`, `cjxl/` | Thin standalone wrapper packages for the drop-in binaries |
| `tools/` | Blood dev tools: `dump`, `compare` (diff against `djxl`), `encode` |
| `jxl_wasm/` | WebAssembly converter exports (`blxl_decode`, `blxl_encode`) |
| `site/` | Showcase site generator, pure UI model and tests (package `site`) |
| `site/ui/` | Showcase page as a Blood native UI app (`pkg/ui`, `ui.web.Surface`, package `site.ui`) |
| `bench/` | Benchmark harness (blxl vs libjxl vs jxl-rs) |
| `licenses/` | BSD-3-Clause LICENSE and PATENTS from libjxl and jxl-rs |
| `testdata/` | Small JPEG XL fixtures used by the tests |
| `docs/PORT_MAP.md` | File-by-file map of what is ported from where and its status |

## Requirements

- Blood **0.0.22** (`workspace.blood` pins `toolchain: "0.0.22"`).
- Clang 16 or newer (and `wasm-ld` for the WebAssembly build).

## Usage

```sh
# decode a JPEG XL file to PPM / PGM / PNG / PAM / PFM / npy
./blxl decode image.jxl out.png

# inspect a file
./blxl info image.jxl
./blxl debug image.jxl

# drop-in djxl / cjxl
./djxl image.jxl out.ppm
./djxl image.jxl out.npy --metadata_out=meta.json
./cjxl photo.png photo.jxl -d 0

# combined binary
./blxl djxl image.jxl out.png
./blxl cjxl photo.png photo.jxl -d 0
```

Dev tools:

```sh
blood build jxl_tools.main -o ./jxl_tools
./jxl_tools dump image.jxl
./jxl_tools compare image.jxl
./jxl_tools encode image.ppm image.jxl
./jxl_tools corpus fetch      # download, sha256-verify and extract testdata/corpus (gitignored)
./jxl_tools corpus verify
./jxl_tools corpus status
```

The corpus is the imazen/codec-corpus v1.1.0 release; see [docs/CORPUS.md](docs/CORPUS.md)
for suites, licenses, checksums and CI caching.

## Benchmarks

Single-threaded Blood decoder vs the multithreaded libjxl v0.13.0 `djxl` and jxl-rs `jxl_cli`
(`./bench FILE.jxl --reps 3`, wall time including process startup for the reference binaries):

| File | blxl (Blood) | libjxl (djxl) | jxl-rs (jxl_cli) |
|---|---:|---:|---:|
| `zoltan_tasi_unsplash.jxl` (896×1080, 20 groups) | 84.2 ms · 11.50 MP/s | 29.7 ms · 32.57 MP/s | 13.4 ms · 72.51 MP/s |
| `green_queen_vardct_e3.jxl` (438×589, 6 groups) | 61.7 ms · 4.18 MP/s | 14.9 ms · 17.31 MP/s | 7.4 ms · 34.83 MP/s |
| `gradient_lossy.jxl` (64×48) | 10.2 ms · 0.30 MP/s | 7.9 ms · 0.39 MP/s | 2.9 ms · 1.04 MP/s |
| `gradient_lossless.jxl` (64×48) | 0.40 ms · 7.69 MP/s | 4.6 ms · 0.67 MP/s | 2.3 ms · 1.35 MP/s |

The Blood decoder is single-threaded and does not use SIMD; the reference timings include
process startup.
`bench/` re-runs these. For the whole test corpus, `./bin/bench --corpus [DIR]` (default
`testdata/corpus/jxl`) benchmarks every `.jxl` file with the Blood decoder and prints a
per-file line plus a summary.

## Output parity

- Decoding aims for pixel parity with the C++ reference implementation (`libjxl`); the
  conformance tolerances of ISO/IEC 18181-3 are the acceptance bar. Against the 120-file
  jxl-rs test corpus: 120/120 decode with matching shapes, 113/120 match `djxl` within
  6.1e-5 max abs error (the other 7 decode correctly but differ numerically by up to
  0.00128; the Rust reference `jxl_cli` also differs from `djxl` on those files).
  Modular lossless output is byte-identical to `djxl` on the fixtures.
- Encoding emits valid JPEG XL bitstreams that `djxl` decodes losslessly; encoder output is
  not byte-identical to `cjxl` (the standard does not specify an encoding process).

## Specification

- ISO/IEC 18181-1:2024 — Part 1: Core coding system
- ISO/IEC 18181-2:2026 — Part 2: File format
- ISO/IEC 18181-3:2025 — Part 3: Conformance testing
- ISO/IEC 18181-4:2022 — Part 4: Reference software

The free 2019 Committee Draft of Part 1 is on arXiv (1908.03565) but predates the final
bitstream; the implementation follows the final standard.

## Showcase site

The showcase site is a Blood native UI app (`pkg/ui` + `ui.web.Surface`) built to wasm32,
with the JPEG XL codec running in a Web Worker. The normative specification is
[docs/SITE_SPEC.md](docs/SITE_SPEC.md).

```sh
export BLOOD_WASM_LD="$(rustc --print sysroot)/lib/rustlib/x86_64-unknown-linux-gnu/bin/gcc-ld/wasm-ld"
blood build jxl_wasm.root --target wasm32-unknown-unknown --emit cdylib -o ./bin/codec.wasm
blood build site.ui --target wasm32-unknown-unknown --emit cdylib -o ./bin/surface.wasm
blood run site.main -- --wasm ./bin/surface.wasm --codec ./bin/codec.wasm --out site/dist
cd site/dist && python3 -m http.server 8765 --bind 127.0.0.1
```

`site/ui` (package `site.ui`) draws the whole page with Blood UI widgets using `ui.Theme.dark()`,
`ui.tokens` and `ui.kit`; `site/` (package `site`) holds the pure `Model`/text helpers, its tests
and the generator. The generated `site/dist` contains the minimal `index.html`, `site.js`,
`codec-worker.js`, the copied `ui.web` host JS, `ui.wgsl`, `surface.wasm`, `codec.wasm`,
`samples/` and `.nojekyll`.

`.github/workflows/site.yml` rebuilds the site on pushes to `trunk` (paths under `site/`,
`jxl/`, `jxl_wasm/`, `testdata/`, `workspace.blood`, `package.lock`, the workflow file) and on
`workflow_dispatch`: the build job uploads the `site-dist` artifact and the Pages artifact, and
the deploy job publishes `site/dist` to GitHub Pages with `actions/configure-pages` +
`actions/deploy-pages` only on `trunk` pushes when the repository is public
(`github.event.repository.private == false`). The repository is intentionally private, so
there is no deploy until it becomes public; once public, enable Pages in repository
Settings → Pages → Build and deployment → Source: GitHub Actions. If Pages is not enabled,
the build job and `site-dist` artifact still succeed and only the deploy job fails. See
[docs/DEPLOY.md](docs/DEPLOY.md) for details.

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
