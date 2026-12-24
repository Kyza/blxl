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
- Peak memory is reported from the same hyperfine run: hyperfine 2.0.0's
  `summary.memory_peak_resident` (unit byte) is parsed from the same JSON into `rss mean (MiB)`
  and `rss max (MiB)` columns, converted with `bytes / 1048576` and printed with two decimals.
  No second timing or memory tool is run. A missing or null `memory_peak_resident` (or a missing
  `mean`) prints `-` in that row's memory columns and a note line
  `note: peak RSS unavailable for <tool>: hyperfine output has no memory_peak_resident summary`;
  a missing or null memory `stddev` is treated as `0.0`.

Output shape:

```
file: <path>
image: 896x1080 (0.97 MP), runs: 10, warmup: 3, tool: hyperfine 2.0.0

threads: 1 (matched)
decoder              mean (ms)      stddev         min         max      median    speed (MP/s)   ratio vs blxl  rss mean (MiB)   rss max (MiB)
blxl (Blood)              ...
libjxl (djxl)             ...
jxl-rs (jxl_cli)          ...

threads: max (machine default)
decoder              mean (ms)      stddev         min         max      median    speed (MP/s)   ratio vs blxl  rss mean (MiB)   rss max (MiB)
blxl (Blood)              ...
libjxl (djxl)             ...
jxl-rs (jxl_cli)          ...
```

Measured with hyperfine 2.0.0 on 2026-12-24 on this 24-thread machine (`runs: 10, warmup: 3`,
default `--threads both`), `jxl_cli` supplied as
`~/Projects/.reference/jxl-rs/target/release/jxl_cli`, using the parallel `./bin/blxl` built from
this tree. Numbers are mean ms · MP/s with the speed ratio vs blxl in parentheses; the RSS columns
are peak resident memory in MiB as mean (max), from the same hyperfine JSON.

`threads: 1 (matched)`:

| File | blxl (Blood) | libjxl (djxl) | jxl-rs (jxl_cli) | blxl RSS (MiB) | djxl RSS (MiB) | jxl_cli RSS (MiB) |
|---|---:|---:|---:|---:|---:|---:|
| `zoltan_tasi_unsplash.jxl` (896×1080) | 49.74 ms · 19.455 MP/s (1.00x) | 43.73 ms · 22.128 MP/s (1.14x) | 35.10 ms · 27.572 MP/s (1.42x) | 39.23 (max 39.36) | 43.86 (max 43.92) | 19.86 (max 19.99) |
| `green_queen_vardct_e3.jxl` (438×589) | 16.36 ms · 15.773 MP/s (1.00x) | 13.31 ms · 19.382 MP/s (1.23x) | 9.89 ms · 26.080 MP/s (1.65x) | 10.95 (max 11.05) | 19.14 (max 19.30) | 10.50 (max 10.58) |
| `gradient_lossy.jxl` (64×48) | 4.87 ms · 0.631 MP/s (1.00x) | 2.55 ms · 1.206 MP/s (1.91x) | 1.31 ms · 2.338 MP/s (3.71x) | 4.97 (max 5.05) | 9.56 (max 9.69) | 6.60 (max 6.79) |
| `gradient_lossless.jxl` (64×48) | 1.90 ms · 1.620 MP/s (1.00x) | 2.76 ms · 1.114 MP/s (0.69x) | 1.44 ms · 2.138 MP/s (1.32x) | 3.94 (max 4.02) | 9.20 (max 9.27) | 5.89 (max 6.06) |

`threads: max (machine default)`:

| File | blxl (Blood) | libjxl (djxl) | jxl-rs (jxl_cli) | blxl RSS (MiB) | djxl RSS (MiB) | jxl_cli RSS (MiB) |
|---|---:|---:|---:|---:|---:|---:|
| `zoltan_tasi_unsplash.jxl` (896×1080) | 25.88 ms · 37.395 MP/s (1.00x) | 24.36 ms · 39.726 MP/s (1.06x) | 16.69 ms · 57.997 MP/s (1.55x) | 55.78 (max 56.80) | 52.59 (max 53.26) | 31.66 (max 32.37) |
| `green_queen_vardct_e3.jxl` (438×589) | 12.73 ms · 20.258 MP/s (1.00x) | 8.89 ms · 29.007 MP/s (1.43x) | 7.24 ms · 35.649 MP/s (1.76x) | 15.53 (max 16.12) | 20.64 (max 20.85) | 12.44 (max 12.69) |
| `gradient_lossy.jxl` (64×48) | 5.30 ms · 0.579 MP/s (1.00x) | 3.85 ms · 0.798 MP/s (1.38x) | 1.86 ms · 1.649 MP/s (2.85x) | 4.93 (max 5.07) | 9.53 (max 9.73) | 6.84 (max 6.97) |
| `gradient_lossless.jxl` (64×48) | 1.86 ms · 1.651 MP/s (1.00x) | 3.59 ms · 0.856 MP/s (0.52x) | 1.84 ms · 1.673 MP/s (1.01x) | 3.91 (max 4.08) | 9.51 (max 9.65) | 6.12 (max 6.22) |

Threads help blxl on the larger images: with the parallel decoder, `zoltan_tasi_unsplash.jxl`
drops from 49.74 ms to 25.88 ms and `green_queen_vardct_e3.jxl` from 16.36 ms to 12.73 ms;
blxl's peak RSS rises with it (39.23 → 55.78 MiB mean on zoltan, 10.95 → 15.53 MiB on green
queen). For the whole test corpus, `./bin/bench --corpus [DIR]` (default `testdata/corpus/jxl`) times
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
