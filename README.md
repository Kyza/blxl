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

`bench/` compares the Blood decoder (`blxl`) with libjxl v0.13.0 (`djxl`) and jxl-rs
(`jxl_cli`) through [hyperfine](https://github.com/sharkdp/hyperfine) (`sudo pacman -S hyperfine`).
All three decoders run as whole processes (`hyperfine --shell=default`, warmup + repeated runs),
reading the same input file and writing float32 `.npy` output, so process startup and file I/O
are included for every tool.

The default comparison runs the same three decoders twice — once matched at one thread
(`--threads 1`) and once with each tool's machine default (`--threads max`) — and prints one
headed block per thread mode.

```sh
blood build bench.main -o ./bin/bench
blood build blxl.main -o ./bin/blxl
./bin/bench FILE.jxl [--runs N] [--warmup N] [--threads 1|max|both]
                       [--blxl PATH] [--djxl PATH] [--jxl-cli PATH] [--hyperfine PATH]
```

- `--runs N` defaults to `10`; `--warmup N` defaults to `3`; `--reps N` is an alias for `--runs`.
- `--threads both` (default) benchmarks both modes; `--threads 1` or `--threads max` runs one.
- `--threads 1` matches all three decoders at one thread: `BLOOD_THREADS=1 blxl decode IN OUT.npy`,
  `djxl --num_threads=1 IN OUT.npy`, and `jxl_cli --num-threads 1 IN OUT.npy`.
- `--threads max` omits the thread overrides so each tool uses its machine default:
  `blxl decode IN OUT.npy`, `djxl IN OUT.npy`, and `jxl_cli IN OUT.npy`.
- Defaults for the binaries are `--blxl ./bin/blxl`, `--djxl djxl`, `--jxl-cli jxl_cli`,
  `--hyperfine hyperfine`.
- Error handling: a missing decoder prints `error: ... not found: <path>` and is excluded from
  the table; if no decoder remains the command exits 1. Missing hyperfine prints the install
  hint and exits 1; a nonzero hyperfine exit prints hyperfine's error and exits 1; an invalid
  `--threads` value prints `error: invalid value for --threads: <value> (expected 1, max or
  both)` and exits 1.
- The table reports hyperfine's `summary.time_wall_clock` mean/stddev/min/max/median in ms,
  speed in MP/s (`width*height/1e6 / mean_seconds`), and ratio vs blxl (`tool speed / blxl
  speed` in the same thread block; greater than 1 means faster than blxl).

Output shape:

```
file: <path>
image: 896x1080 (0.97 MP), runs: 10, warmup: 3, tool: hyperfine 2.0.0

threads: 1 (matched)
decoder              mean (ms)      stddev         min         max      median    speed (MP/s)   ratio vs blxl
blxl (Blood)              ...
libjxl (djxl)             ...
jxl-rs (jxl_cli)          ...

threads: max (machine default)
decoder              mean (ms)      stddev         min         max      median    speed (MP/s)   ratio vs blxl
blxl (Blood)              ...
libjxl (djxl)             ...
jxl-rs (jxl_cli)          ...
```

Measured with hyperfine 2.0.0 on 2026-12-24 on this 24-thread machine (`runs: 10, warmup: 3`,
default `--threads both`), `jxl_cli` supplied as
`~/Projects/.reference/jxl-rs/target/release/jxl_cli`, using the parallel `./bin/blxl` built from
this tree. Numbers are mean ms · MP/s with the speed ratio vs blxl in parentheses.

`threads: 1 (matched)`:

| File | blxl (Blood) | libjxl (djxl) | jxl-rs (jxl_cli) |
|---|---:|---:|---:|
| `zoltan_tasi_unsplash.jxl` (896×1080) | 49.85 ms · 19.410 MP/s | 44.42 ms · 21.785 MP/s (1.12x) | 35.39 ms · 27.345 MP/s (1.41x) |
| `green_queen_vardct_e3.jxl` (438×589) | 16.26 ms · 15.862 MP/s | 13.18 ms · 19.580 MP/s (1.23x) | 10.11 ms · 25.516 MP/s (1.61x) |
| `gradient_lossy.jxl` (64×48) | 5.46 ms · 0.563 MP/s | 2.63 ms · 1.170 MP/s (2.08x) | 1.25 ms · 2.449 MP/s (4.35x) |
| `gradient_lossless.jxl` (64×48) | 2.37 ms · 1.295 MP/s | 2.80 ms · 1.099 MP/s (0.85x) | 1.44 ms · 2.140 MP/s (1.65x) |

`threads: max (machine default)`:

| File | blxl (Blood) | libjxl (djxl) | jxl-rs (jxl_cli) |
|---|---:|---:|---:|
| `zoltan_tasi_unsplash.jxl` (896×1080) | 25.89 ms · 37.372 MP/s | 24.41 ms · 39.641 MP/s (1.06x) | 16.52 ms · 58.580 MP/s (1.57x) |
| `green_queen_vardct_e3.jxl` (438×589) | 12.86 ms · 20.057 MP/s | 8.60 ms · 30.001 MP/s (1.50x) | 7.39 ms · 34.895 MP/s (1.74x) |
| `gradient_lossy.jxl` (64×48) | 5.43 ms · 0.566 MP/s | 3.18 ms · 0.966 MP/s (1.71x) | 1.69 ms · 1.819 MP/s (3.22x) |
| `gradient_lossless.jxl` (64×48) | 2.25 ms · 1.363 MP/s | 3.69 ms · 0.833 MP/s (0.61x) | 1.81 ms · 1.699 MP/s (1.25x) |

Threads help blxl on the larger images: with the parallel decoder, `zoltan_tasi_unsplash.jxl`
drops from 49.85 ms to 25.89 ms and `green_queen_vardct_e3.jxl` from 16.26 ms to 12.86 ms.
For the whole test corpus, `./bin/bench --corpus [DIR]` (default `testdata/corpus/jxl`) times
every `.jxl` file with the Blood decoder only, in-process, and prints a per-file line plus a
summary; see [docs/CORPUS.md](docs/CORPUS.md#benchmarks).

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
