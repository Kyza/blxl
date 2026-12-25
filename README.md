# blxl

A [Blood](https://github.com/anomalyco/blood) implementation of JPEG XL (ISO/IEC 18181):
the core codec library, drop-in `cjxl` and `djxl` command line tools on top of the combined
`blxl` binary, a WebAssembly converter and a showcase site.

```sh
blood check && blood test
blood build blxl.main -o ./blxl        # combined CLI
blood build djxl.main -o ./djxl        # drop-in djxl
blood build cjxl.main -o ./cjxl        # drop-in cjxl
blood build jxltran.main -o ./jxltran  # drop-in jxltran
blood build cjxl_tiny.main -o ./cjxl_tiny  # drop-in cjxl_tiny (tiny VarDCT encoder)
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
- **Encodes JPEG XL** (lossless modular): integer bit depths 1–16, 1/2/3/4 channels,
  multi-group tiling, ANS entropy coding with the `(4, 2, 0)` hybrid uint prefix code,
  per-leaf histograms and MA-tree context modelling over local-gradient properties,
  per-class predictor selection from 14 predictors, per-image RCT operation selection,
  palette transform, opt-in squeeze transform and optional ISOBMFF container wrapping;
  deterministic output that round-trips pixel-exactly through the Blood decoder, `jxl_cli`
  and `djxl`.
- **Drop-in CLIs**: `blxl`, `djxl`, `cjxl`, `jxltran`, `cjxl_tiny` reproduce libjxl v0.13.0's
  help text, option parsing, output formats and messages for the supported feature set.
- **Self-contained WebAssembly converter**: `jxl_wasm` exports `blxl_decode` / `blxl_encode`;
  the showcase site is a plain HTML/CSS/JS page driven by vendored VanJS 1.5.2 (single file,
  no transpiler) and runs the codec in a Web Worker (`codec-worker.js` + `codec.wasm`).

## Roadmap

In progress / next (see `docs/CHECKLIST.md` for the full deliverable list):

- **libjxl-tiny-style VarDCT encoder**: implemented in `jxl/encode/tiny.blood` with PFM input
  in `jxl/encode/pfm.blood` (PFM linear-sRGB input, no alpha; DCT8, fixed 89-node DC context
  tree, default block contexts, ANS, multi-group), exposed as the `cjxl_tiny` drop-in binary
  and `blxl cjxl_tiny`.
- **jxltran**: Blood port in `jxl/jxltran/` exposed as `blxl jxltran` and a drop-in `jxltran`
  binary (container/box remux, `jxlp` sort/merge, metadata extract/set/strip, orientation/crop,
  frame selection/TOC order, frame blends/durations/names/regions, Gaborish/EPF, splines,
  photon noise, opsin adjustments, LF-global adjustments, frame types, `--check_reversible`
  and the full bit-level `-v` trace). Faster than the reference with lower peak RSS on the
  full 184-file corpus sweep (142.677 ms vs 240.255 ms total, 0 files slower, all outputs
  sha256-identical). Only `--brob=compress` is unsupported (Blood's brotli package has no
  encoder; the reference-compatible error is printed and it exits non-zero).
- **Binary size benchmarks**: measure the size of every blxl CLI binary and the wasm builds
  against the reference tools (`cjxl`, `djxl`, `cjxl_tiny`, `jxltran`, `jxl_cli`).
- **One-command benchmark suite**: `./bin/bench --all` auto-fetches the pinned corpus when
  missing and runs decode, corpus, encode, binary-size, conformance and tiny/transcode
  benchmarks without any manual dependency downloads.
- **Conformance report** over the official libjxl/conformance testcases, in the spirit of
  [libjxl/bench](https://github.com/libjxl/bench).
- Full VarDCT lossy `cjxl` encoder and `cjxl` option semantics, container metadata boxes,
  remaining `djxl` flags, remaining corpus decode differences and decoder performance gaps.
  Blood 0.0.22 has no per-architecture conditional compilation (`@cfg`/`target_arch`), so the
  x86-AVX2 libjxl reciprocal parity shim is compiled into every target, including wasm32,
  until Blood supports target conditions.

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
| `site/` | Showcase site generator and tests (package `site`): `index.html`, `style.css`, `site.js`, `codec-worker.js` |
| `site/vendor/` | Vendored VanJS 1.5.2 (`van-1.5.2.js`, MIT) — one ES module, no transpiler |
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
./blxl jxltran image.jxl out.jxl --set-orientation=6
./blxl cjxl_tiny photo.pfm photo.jxl -d 1.0

# jxltran drop-in
./jxltran image.jxl --info
./jxltran image.jxl out.jxl --container=no

# cjxl_tiny drop-in (PFM linear-sRGB input)
./cjxl_tiny photo.pfm photo.jxl -d 1.0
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

`bench/` compares the Blood decoder (`blxl`) with libjxl v0.13.0 (`djxl`), jxl-rs
(`jxl_cli`), jxl-oxide 0.12.6 (`jxl_oxide`), jxlatte 0.1.0 (`jxlatte`) and j40 (`j40`)
through [hyperfine](https://github.com/sharkdp/hyperfine) (`sudo pacman -S hyperfine`).
Every decoder runs as a whole process (`hyperfine --shell=default`, warmup + repeated runs),
reading the same input file and writing its own output (float32 `.npy` for blxl/djxl/jxl_cli/jxl-oxide,
`.pfm` for jxlatte, `.png` for j40), so process startup and file I/O are included for every tool.

The default comparison runs the same decoders twice — once matched at one thread
(`--threads 1`) and once with each tool's machine default (`--threads max`) — and prints one
headed block per thread mode.

```sh
blood build bench.main -o ./bin/bench
blood build blxl.main -o ./bin/blxl
./bin/bench FILE.jxl [--runs N] [--warmup N] [--threads 1|max|both]
                       [--blxl PATH] [--djxl PATH] [--jxl-cli PATH] [--jxl-oxide PATH]
                       [--jxlatte PATH] [--j40 PATH] [--java PATH] [--hyperfine PATH]
```

- `--runs N` defaults to `10`; `--warmup N` defaults to `3`; `--reps N` is an alias for `--runs`.
- `--threads both` (default) benchmarks both modes; `--threads 1` or `--threads max` runs one.
- `--threads 1` matches decoders at one thread: `BLOOD_THREADS=1 blxl decode IN OUT.npy`,
  `djxl --num_threads=1 IN OUT.npy`, `jxl_cli --num-threads 1 IN OUT.npy`,
  `jxl-oxide -j 1 -f npy -o OUT.npy IN`, `java -jar jxlatte.jar --threads=1 --format=pfm IN OUT.pfm`,
  and `dj40 IN OUT.png` (j40 has no thread flag).
- `--threads max` omits the thread overrides: `blxl decode IN OUT.npy`, `djxl IN OUT.npy`,
  `jxl_cli IN OUT.npy`, `jxl-oxide -f npy -o OUT.npy IN`,
  `java -jar jxlatte.jar --threads=0 --format=pfm IN OUT.pfm` and `dj40 IN OUT.png`.
- Defaults: `--blxl ./bin/blxl`, `--djxl djxl`, `--jxl-cli` resolves
  `~/Projects/.reference/jxl-rs/target/release/jxl_cli` then PATH,
  `--jxl-oxide ~/Projects/.reference/jxl-oxide/bin/jxl-oxide`,
  `--jxlatte ~/Projects/.reference/jxlatte/jxlatte.jar`,
  `--j40 ~/Projects/.reference/j40/dj40`,
  `--java /home/kyza/.local/opt/jdk-21.0.13.1+2/bin/java` (or `java` on PATH),
  `--hyperfine hyperfine`.
- Missing optional references print `note: <tool> not found: <path> (skipped)` and are omitted;
  only a missing `blxl` makes decode fail. A tool that exits non-zero on a file (for example j40
  on `with_preview.jxl`) is dropped by hyperfine's `--ignore-failure` exit-code filtering while
  the other decoders keep their rows.
- Other modes: `bench --encode FILE`, `bench --corpus [DIR]`, `bench --sizes`, `bench
  --conformance [DIR] [--json OUT]`, `bench --tiny [PFM]`, `bench --transcode FILE`, `bench
  --all [--json OUT]` (the one-command suite, auto-fetching the pinned corpus), and `bench
  --site-json OUT` (the showcase site's `bench.json` export). See [docs/BENCH.md](docs/BENCH.md).
- Error handling: a missing decoder prints `error: ... not found: <path>` and is excluded from
  the table; if no decoder remains the command exits 1. Missing hyperfine prints the install
  hint and exits 1; a nonzero hyperfine exit prints hyperfine's error and exits 1; an invalid
  `--threads` value prints `error: invalid value for --threads: <value> (expected 1, max or
  both)` and exits 1.
- The table reports hyperfine's `summary.time_wall_clock` mean/stddev/min/max/median in ms,
  speed in MP/s (`width*height/1e6 / mean_seconds`), and ratio vs blxl (`tool speed / blxl
  speed` in the same thread block; greater than 1 means faster than blxl).
- Measured on `testdata/gradient_lossless.jxl` (hyperfine 2.0.0, `--runs 2 --warmup 1
  --threads both`): blxl 1.19 ms, djxl 2.98 ms, jxl_cli 1.45 ms, jxl-oxide 2.10 ms,
  jxlatte 106.49 ms (JVM startup), j40 0.94 ms at `threads: 1`; blxl 1.13 ms, djxl 4.08 ms,
  jxl_cli 2.03 ms, jxl-oxide 3.18 ms, jxlatte 106.67 ms, j40 1.06 ms at `threads: max`.
  On `with_preview.jxl`, jxl-oxide/jxlatte/j40 fail and are reported as skipped while blxl,
  djxl and jxl_cli keep their rows. Full outputs: [docs/BENCH.md](docs/BENCH.md).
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
jxl-oxide (Rust)          ...
jxlatte (Java)            ...
j40 (C)                    ...

threads: max (machine default)
decoder              mean (ms)      stddev         min         max      median    speed (MP/s)   ratio vs blxl  rss mean (MiB)   rss max (MiB)
blxl (Blood)              ...
libjxl (djxl)             ...
jxl-rs (jxl_cli)          ...
jxl-oxide (Rust)          ...
jxlatte (Java)            ...
j40 (C)                    ...
```

Measured with hyperfine 2.0.0 on 2026-12-24 on this 24-thread machine (`runs: 20, warmup: 3`,
default `--threads both`), `jxl_cli` supplied as
`~/Projects/.reference/jxl-rs/target/release/jxl_cli`, using the parallel `./bin/blxl` built from
this tree. Numbers are mean ms · MP/s with the speed ratio vs blxl in parentheses; the RSS columns
are peak resident memory in MiB as mean (max), from the same hyperfine JSON.

`threads: 1 (matched)`:

| File | blxl (Blood) | libjxl (djxl) | jxl-rs (jxl_cli) | blxl RSS (MiB) | djxl RSS (MiB) | jxl_cli RSS (MiB) |
|---|---:|---:|---:|---:|---:|---:|
| `zoltan_tasi_unsplash.jxl` (896×1080) | 33.54 ms · 28.849 MP/s (1.00x) | 43.22 ms · 22.388 MP/s (0.78x) | 34.45 ms · 28.088 MP/s (0.97x) | 17.12 (max 17.24) | 43.81 (max 43.90) | 19.85 (max 19.97) |
| `green_queen_vardct_e3.jxl` (438×589) | 8.48 ms · 30.427 MP/s (1.00x) | 12.85 ms · 20.076 MP/s (0.66x) | 9.91 ms · 26.044 MP/s (0.86x) | 7.40 (max 7.68) | 19.14 (max 19.27) | 10.49 (max 10.62) |
| `gradient_lossy.jxl` (64×48) | 0.83 ms · 3.694 MP/s (1.00x) | 2.51 ms · 1.225 MP/s (0.33x) | 1.28 ms · 2.406 MP/s (0.65x) | 3.91 (max 4.04) | 9.53 (max 9.63) | 6.62 (max 6.91) |
| `gradient_lossless.jxl` (64×48) | 1.05 ms · 2.922 MP/s (1.00x) | 2.78 ms · 1.104 MP/s (0.38x) | 1.43 ms · 2.142 MP/s (0.73x) | 3.88 (max 3.96) | 9.17 (max 9.24) | 5.91 (max 6.11) |

`threads: max (machine default)`:

| File | blxl (Blood) | libjxl (djxl) | jxl-rs (jxl_cli) | blxl RSS (MiB) | djxl RSS (MiB) | jxl_cli RSS (MiB) |
|---|---:|---:|---:|---:|---:|---:|
| `zoltan_tasi_unsplash.jxl` (896×1080) | 15.87 ms · 60.975 MP/s (1.00x) | 24.07 ms · 40.208 MP/s (0.66x) | 16.30 ms · 59.353 MP/s (0.97x) | 39.27 (max 40.10) | 52.79 (max 53.35) | 31.84 (max 32.25) |
| `green_queen_vardct_e3.jxl` (438×589) | 5.96 ms · 43.303 MP/s (1.00x) | 9.08 ms · 28.420 MP/s (0.66x) | 7.46 ms · 34.559 MP/s (0.80x) | 11.80 (max 12.18) | 20.67 (max 21.12) | 12.48 (max 12.84) |
| `gradient_lossy.jxl` (64×48) | 0.95 ms · 3.230 MP/s (1.00x) | 3.23 ms · 0.951 MP/s (0.29x) | 1.87 ms · 1.643 MP/s (0.51x) | 3.91 (max 4.00) | 9.51 (max 9.71) | 6.80 (max 7.00) |
| `gradient_lossless.jxl` (64×48) | 1.10 ms · 2.785 MP/s (1.00x) | 3.52 ms · 0.874 MP/s (0.31x) | 1.92 ms · 1.601 MP/s (0.57x) | 3.93 (max 4.07) | 9.51 (max 9.64) | 6.14 (max 6.33) |

blxl is faster than both references at both thread settings on all four files. Threads help blxl on
the larger images: `zoltan_tasi_unsplash.jxl` drops from 33.54 ms to 15.87 ms and
`green_queen_vardct_e3.jxl` from 8.48 ms to 5.96 ms; blxl's peak RSS rises with it
(17.12 → 39.27 MiB mean on zoltan, 7.40 → 11.80 MiB on green queen). For the whole test corpus,
`./bin/bench --corpus [DIR]` (default `testdata/corpus/jxl`) times every `.jxl` file with the
Blood decoder only, in-process, and prints a per-file line plus a summary; on 184 files it took
5082.44 ms with threads (69.579 MP/s) vs 14953.84 ms serial (23.648 MP/s); see
[docs/CORPUS.md](docs/CORPUS.md#benchmarks).

### Encode benchmarks

`./bin/bench --encode FILE` compares the Blood encoder (`./bin/cjxl`) against libjxl's `cjxl`
v0.13.0 and libjxl's `fast_lossless` on the same PNG/PNM input; all three run as whole
processes writing lossless output (`-d 0` for blxl/cjxl, effort 2 / 1 repetition for
`fast_lossless`):

```sh
blood build cjxl.main -o ./bin/cjxl
blood build bench.main -o ./bin/bench
./bin/bench --encode FILE [--runs N] [--warmup N] [--threads 1|max|both]
                           [--blxl PATH] [--cjxl PATH] [--fast-lossless PATH] [--hyperfine PATH]
```

- `--runs N` defaults to `10`; `--warmup N` defaults to `3`; `--reps N` is an alias for `--runs`.
- `--threads both` (default) benchmarks both modes; `--threads 1` or `--threads max` runs one.
- `--threads 1` (matched single thread): blxl `BLOOD_THREADS=1 ./bin/cjxl IN OUT.jxl -d 0`
  (the modular encoder is multi-threaded since `9082081`; `BLOOD_THREADS=1` forces one
  worker) vs libjxl `cjxl --num_threads=0 IN OUT.jxl -d 0` vs
  `fast_lossless IN OUT.jxl 2 1 1`.
- `--threads max` (machine default): blxl `./bin/cjxl IN OUT.jxl -d 0` vs libjxl
  `cjxl IN OUT.jxl -d 0` (no thread override) vs `fast_lossless IN OUT.jxl 2 1 0`.
- Defaults: `--blxl ./bin/cjxl`, `--cjxl cjxl`,
  `--fast-lossless ~/Projects/.reference/fast_lossless/fast_lossless` (or `fast_lossless` on
  PATH), `--hyperfine hyperfine`. Each tool and thread mode writes its own output file
  (`blxl_bench_<pid>_<1|max>_enc_<ours|cjxl|fast_lossless>.jxl`) and hyperfine JSON
  (`blxl_bench_<pid>_<1|max>_enc.json`) in the temporary benchmark directory.
- Missing `fast_lossless` prints `note: fast_lossless not found: <path> (skipped)` and is
  skipped; a missing blxl/cjxl keeps the existing `error:` behavior.
- Error handling and the timing statistics match the decode mode: missing encoders are
  reported and excluded; if neither blxl nor cjxl remains the command exits 1.
- The table reports hyperfine's `summary.time_wall_clock` mean/stddev/min/max/median in ms,
  speed in MP/s (`width*height/1e6 / mean_seconds`), speed ratio vs blxl (greater than 1
  means faster than blxl), peak RSS in MiB from `summary.memory_peak_resident` (mean and
  max), the encoded output size in bytes, bpp (`size_bytes * 8 / (width * height)`), and the
  size ratio vs blxl (less than 1 means libjxl's output is smaller; blxl is the baseline).

Output shape:

```
file: <path>
mode: encode (modular lossless, -d 0), runs: 10, warmup: 3, tool: hyperfine 2.0.0
threads: 1 (matched)
encoder              mean (ms)      stddev         min         max      median    speed (MP/s)   ratio vs blxl  rss mean (MiB)   rss max (MiB)  size (bytes)       bpp    size vs blxl
blxl (Blood)              ...
libjxl (cjxl)             ...
```

Measured with hyperfine 2.0.0 on 2026-12-24 on this 24-thread machine (`runs: 10,
warmup: 3`, default `--threads both`, `--cjxl cjxl` at libjxl v0.13.0):

Extra `fast_lossless` verification on 2026-12-25 with
`./bin/bench --encode testdata/corpus/gb82/flowers-lossless.png --runs 2 --warmup 1 --threads both`
(three encoder rows): threads 1 — blxl 72.85 ms / 470,913 B, cjxl 320.70 ms / 445,655 B,
fast_lossless 11.28 ms / 542,763 B; threads max — blxl 72.55 ms / 470,913 B, cjxl
94.71 ms / 445,655 B, fast_lossless 9.05 ms / 542,763 B. `fast_lossless` is lossless-only
(attempt 2, 1 repetition, thread arg 1 or 0).

Note: the modular encoder became multi-threaded in `9082081`; the `threads: max` blxl
rows below were measured before that change. Outputs are byte-identical between
`BLOOD_THREADS=1` and the parallel encoder (verified on all 35 gb82/gb82-sc PNGs), and
`imac_dark.png` (2940×1912) encodes in 0.744 s ± 0.010 s parallel vs 3.577 s ± 0.110 s
single (`hyperfine -w 1 -r 5`), with peak RSS 478.2 MiB vs 276.8 MiB.

```
$ ./bin/bench --encode testdata/corpus/gb82/flowers-lossless.png --cjxl cjxl
file: testdata/corpus/gb82/flowers-lossless.png
mode: encode (modular lossless, -d 0), runs: 10, warmup: 3, tool: hyperfine 2.0.0
threads: 1 (matched)
encoder              mean (ms)      stddev         min         max      median    speed (MP/s)   ratio vs blxl  rss mean (MiB)   rss max (MiB)  size (bytes)       bpp    size vs blxl
blxl (Blood)            203.88        3.85      199.25      209.89      203.72           1.627           1.00x           19.80           19.85        470913    11.355           1.00x
libjxl (cjxl)           318.30        6.68      306.46      325.89      319.68           1.042           0.64x           26.95           27.04        445655    10.746           0.95x

threads: max (machine default)
encoder              mean (ms)      stddev         min         max      median    speed (MP/s)   ratio vs blxl  rss mean (MiB)   rss max (MiB)  size (bytes)       bpp    size vs blxl
blxl (Blood)            203.01        2.69      199.44      207.24      202.97           1.634           1.00x           19.79           19.85        470913    11.355           1.00x
libjxl (cjxl)            91.82        1.92       88.42       93.58       92.39           3.613           2.21x           41.60           43.22        445655    10.746           0.95x

$ ./bin/bench --encode testdata/corpus/gb82-sc/codec_wiki.png --cjxl cjxl
file: testdata/corpus/gb82-sc/codec_wiki.png
mode: encode (modular lossless, -d 0), runs: 10, warmup: 3, tool: hyperfine 2.0.0
threads: 1 (matched)
encoder              mean (ms)      stddev         min         max      median    speed (MP/s)   ratio vs blxl  rss mean (MiB)   rss max (MiB)  size (bytes)       bpp    size vs blxl
blxl (Blood)           1004.42       12.82      985.08     1023.19     1002.73           4.241           1.00x          165.48          165.54        236933     0.445           1.00x
libjxl (cjxl)           796.04       29.63      751.98      851.97      794.53           5.351           1.26x          132.10          132.20        199164     0.374           0.84x

threads: max (machine default)
encoder              mean (ms)      stddev         min         max      median    speed (MP/s)   ratio vs blxl  rss mean (MiB)   rss max (MiB)  size (bytes)       bpp    size vs blxl
blxl (Blood)           1029.26       14.37     1014.35     1061.58     1026.33           4.139           1.00x          165.48          165.54        236933     0.445           1.00x
libjxl (cjxl)           130.20        6.49      121.60      141.20      128.86          32.718           7.91x          163.37          165.08        199164     0.374           0.84x
```

The 35-file gb82 (25 photos) + gb82-sc (10 screen images) corpus at `-d 0`, one run per
file (blxl `BLOOD_THREADS=1` encoder, libjxl `cjxl --num_threads=0`):

| Set | blxl (Blood) | libjxl (cjxl `--num_threads=0`) | Size ratio | Previous encoder |
|---|---:|---:|---:|---:|
| Photos (25) | 7,642,471 B | 7,174,315 B | 1.065x | 16,270,587 B |
| Screen content (10) | 3,088,673 B | 2,285,329 B | 1.352x | 64,828,607 B (9 files) |
| Total (35) | 10,731,144 B in 15.97 s | 9,459,644 B in 12.26 s | 1.134x | 81,099,194 B in 4.45 s (34/35 files) |

Per-file ratios now range from 0.866x (`graph.png`) and 0.923x (`night-lossless.png`) to
1.542x (`imessage.png`); the largest screen-content file, `imac_dark.png`, went from
12,102,577 B to 879,775 B (libjxl 613,570 B, 1.434x) and `windows95.png` (4-bit palette
PNG, previously rejected) encodes to 16,267 B (libjxl 11,173 B, 1.456x). On
`testdata/gradient.ppm` (64×48) blxl writes 218 B vs libjxl 159 B (was 6,218 B); on a
576×576 16-bit grayscale PNG, 306,957 B vs libjxl 204,060 B. Every output decodes
pixel-exactly with `djxl`, `jxl_cli` and `blxl`.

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

The showcase site is a plain HTML/CSS/JS page driven by vendored **VanJS 1.5.2**
(`site/vendor/van-1.5.2.js`, one ES module, MIT, zero dependencies, no transpiler) with the
JPEG XL codec running in a Web Worker. The normative specification is
[docs/SITE_SPEC.md](docs/SITE_SPEC.md).

```sh
export BLOOD_WASM_LD="$(rustc --print sysroot)/lib/rustlib/x86_64-unknown-linux-gnu/bin/gcc-ld/wasm-ld"
blood build jxl_wasm.root --target wasm32-unknown-unknown --emit cdylib -o ./bin/codec.wasm
blood run site.main -- --codec ./bin/codec.wasm --out site/dist
cd site/dist && python3 -m http.server 8765 --bind 127.0.0.1
```

`site/main.blood` (package `site`, depending on `jxl` and `blxl`) copies `index.html`,
`style.css`, `site.js`, `codec-worker.js`, the vendored VanJS module and `codec.wasm` into a
cleanly recreated `site/dist`, copies `site/bench.json` when present, writes the four sample
`.jxl` files plus their native-decoded reference `samples/*.png` images and `.nojekyll`.
The page keeps every spec section (hero, converter, results, benchmarks, decoder, encoder,
interfaces, provenance, limits, footer), converting in the Web Worker and never blocking the
UI thread. It includes searchable option suites for every `cjxl` and `djxl` option, and a
draggable before/after revealer comparing the original image with the decoded/round-tripped
output for the samples and uploads; the preview image fills the full width of the combined
converter card.

Benchmark data is generated separately from the site: `site.main` never runs benchmarks.
The tracked export is produced with `./bin/bench --site-json site/bench.json --runs 20
--warmup 3 --threads both`: real corpus images (all six decoders: Blood blxl, C++ libjxl
djxl, Rust jxl-rs jxl_cli, Rust jxl-oxide, Java jxlatte, C j40), the full 184-file corpus
table (the whole corpus is listed and downloadable), encode with `fast_lossless`, and per-row
fastest-cell highlighting. Null cells (a tool that fails on a file) are rendered as `—` with
an explanatory title. To iterate faster, update the served data directly with `./bin/bench
--site-json site/dist/bench.json --runs 20 --warmup 3 --threads both` (no site rebuild; note
`site.main` recreates `site/dist`, so run this after `site.main` when using the direct path),
or run `site.main` with `--bench FILE` to pick another export (default `site/bench.json`). If
the bench file is missing, `site.main` prints `note: bench data not found at <file>; site will
show benchmark data unavailable` and still exits 0 without writing `<out>/bench.json`; the
page shows the graceful `benchmark data unavailable` state and live-speed-only gauge.

All implementations use GitHub Linguist colours consistently: Blood crimson `#dc1f3a`
(`Blood · blxl`, `djxl`, `cjxl`, `jxltran`, `cjxl_tiny`), C++ pink `#f34b7d`
(`C++ · libjxl`, `C++ · libjxl-tiny`, `C++ · fast_lossless`), Rust orange `#dea584`
(`Rust · jxl-rs`, `Rust · jxl-oxide`), Java brown `#b07219` (`Java · jxlatte`) and C grey
`#555555` (`C · j40`); winners keep one uniform Blood-red highlight.
`site/main.blood` also copies all 219 corpus images (jxl, gb82, gb82-sc) and
their LICENSE files into `site/dist/corpus/` and writes `site/dist/corpus.json` for the corpus
browser.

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
