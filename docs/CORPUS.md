# Test image corpus

`blxl` uses the [imazen/codec-corpus](https://github.com/imazen/codec-corpus) `v1.1.0`
release as its standard encoder/decoder test-image suite. The images are fetched on demand
instead of being committed, so a fresh clone stays small.

- Manifest: [`testdata/corpus.json`](../testdata/corpus.json)
- Default cache: `testdata/corpus/` (gitignored by `.gitignore`)
- Fetcher: `./jxl_tools corpus fetch|verify|status`
- Release base URL: `https://github.com/imazen/codec-corpus/releases/download/v1.1.0/`

## Suites

| Suite | Archive | Archives bytes | sha256 | Extracted bytes | Files | Images | License |
|---|---|---:|---|---:|---:|---:|---|
| `jxl` | `jxl.tar.gz` | 90,906,094 | `ad7051b4cb14601732d8f5c5d83dc7577bf7697bdb77f59f261b904f1f0b63cb` | 91,249,985 | 188 | 184 | BSD-3-Clause |
| `gb82` | `gb82.tar.gz` | 9,969,880 | `9ec46656aaf19ac8e7b13ebbac578f120cc72f8dfa4c2c858f986de6e55ccd8a` | 9,971,010 | 26 | 25 | CC0-1.0 |
| `gb82-sc` | `gb82-sc.tar.gz` | 2,915,906 | `3724f854d243f52671470cb6022f75353d61823c9712fbbc4006d3925c17f4a7` | 3,013,277 | 11 | 10 | CC0-1.0 |

Total: 103,791,880 archive bytes, 225 files, 104,234,272 extracted bytes.

- `jxl` (BSD-3-Clause, JPEG XL Project Authors; sources libjxl, libjxl/conformance and
  jxl-rs): 184 `.jxl` files (39 conformance, 128 features, 13 edge-cases, 4 photographic)
  plus `LICENSE`, `README.md`, `generate_references.sh` and `.gitignore`.
- `gb82` (CC0-1.0): 25 576x576 PNG photographs plus `LICENSE`.
- `gb82-sc` (CC0-1.0): 10 PNG screen-content images plus `LICENSE`.

License texts ship inside each extracted suite (`<cache>/<suite>/LICENSE`); the manifest
`license_url` points at the same file in the upstream release.

## Cache layout

```
testdata/corpus/
  archives/
    jxl.tar.gz            kept after extraction so `verify` can re-check its sha256
    gb82.tar.gz
    gb82-sc.tar.gz
  jxl/
    .complete             marker: suite, archive, sha256, extracted_bytes, files
    conformance/ ...
  gb82/
    .complete
    *.png
  gb82-sc/
    .complete
    *.png
```

The download lands in `<cache>/archives/<archive>.part`. Its sha256 is checked with
`std.crypto.sha256` before extraction; on mismatch the bad `.part` file is deleted and the
command exits 1. After a successful hash check the file is renamed to
`<cache>/archives/<archive>` and kept (so `corpus verify` can re-hash it). Extraction runs
`tar -xzf <archive> -C <cache>`; the marker `<cache>/<suite>/.complete` is written only after
the extracted file count and byte total match the manifest.

## Usage

Cache precedence: `--cache DIR` > `BLXL_CORPUS_DIR` > the manifest's `cache_dir`
(`testdata/corpus`). Run from the repository root so `testdata/corpus.json` is found.

```sh
# Download, sha256-verify and extract all three suites (idempotent).
./jxl_tools corpus fetch

# One suite into an explicit cache directory.
./jxl_tools corpus fetch --cache /tmp/blxl-corpus --suite jxl

# Check markers, archive sha256s and extracted file counts/bytes.
./jxl_tools corpus verify

# Show which suites are cached.
./jxl_tools corpus status
```

`fetch` prints `fetched <archive> <bytes> bytes sha256 ok` for each newly fetched suite and a
final `corpus ready: 3 suites, 225 files, 104234272 bytes`. A second run prints
`cached jxl (184 jxl files)`, `cached gb82 (25 png files)` and
`cached gb82-sc (10 png files)` and downloads nothing. Missing `curl`/`tar`, a failed
download, a sha256 mismatch, a missing manifest or a malformed manifest exits 1 with an
`error:` line.

## Tests

`jxl/api/corpus_tests.blood` looks for the corpus at `testdata/corpus`, `../../testdata/corpus`,
`../../../testdata/corpus` and the absolute checkout path `/home/kyza/Projects/blxl/testdata/corpus`.
When none exists the tests pass and emit one `dbg` line:

```
corpus not fetched: run ./jxl_tools corpus fetch
```

`blood test` hides output of passing tests by default; add `--show-output` to see that line:

```sh
blood test --show-output jxl/api/corpus_tests.blood
```

When the corpus is present:

- `decode every corpus jxl file` decodes all 184 `.jxl` files with
  `jxl.parse_jxl_file` + `jxl.decode_codestream_f32`, asserting width/height > 0 and
  `data.len() == width * height * channels * num_frames`, and asserts all 184 decode.
- `corpus decode is deterministic` is a `verify.property` test over `std.Tape` that picks 8
  random corpus files and checks that two decodes have the same dimensions and sample count.

Both tests carry `@timeout(ms: 600000)` because decoding the whole corpus is slow.

## Benchmarks

`bench/main.blood` has three modes. The fair cross-decoder comparison for one file
(`./bin/bench FILE.jxl`, hyperfine-based, all three decoders run as whole processes with the
same input and `.npy` output) runs one block per thread mode by default (`--threads 1|max|both`,
default `both`). Each row reports wall-clock time in ms, speed in MP/s, ratio vs blxl, and peak
RSS in MiB (mean and max) parsed from hyperfine's `summary.memory_peak_resident` in the same
JSON. The flags (`--threads`, `--blxl`, `--djxl`, `--jxl-cli`, `--hyperfine`,
`--runs`, `--warmup`, `--reps`) and measured numbers are documented in the
[README](../README.md#benchmarks).

The encode comparison (`./bin/bench --encode FILE`, hyperfine-based) runs the Blood encoder
(`./bin/cjxl` by default) against libjxl's `cjxl` v0.13.0 as whole processes producing `-d 0`
(modular lossless) output. `--threads 1` compares `BLOOD_THREADS=1 ./bin/cjxl IN OUT.jxl -d 0`
(capped to one thread) with `cjxl --num_threads=0 IN OUT.jxl -d 0`; `--threads max` compares
`./bin/cjxl IN OUT.jxl -d 0` with `cjxl IN OUT.jxl -d 0`. `--threads both` (default) runs both blocks.
`--blxl PATH` (default `./bin/cjxl`), `--cjxl PATH` (default `cjxl`) and `--hyperfine PATH`
override the binaries, and each tool/mode writes its own output and JSON files in the temporary
benchmark directory. Each row reports the same time columns plus speed in MP/s, speed ratio vs
blxl, peak RSS (mean/max MiB), output size in bytes, bpp (`size * 8 / (width * height)`) and
size ratio vs blxl (less than 1 means libjxl's output is smaller):

```sh
blood build cjxl.main -o ./bin/cjxl
blood build bench.main -o ./bin/bench
./bin/bench --encode testdata/corpus/gb82/flowers-lossless.png --cjxl cjxl
./bin/bench --encode testdata/corpus/gb82-sc/codec_wiki.png --cjxl cjxl --threads 1
```

Measured on 2026-12-25 (libjxl `cjxl` v0.13.0; encode times are one run per file, blxl with
the machine default 24 threads, libjxl with `--num_threads=0`) over the gb82/gb82-sc PNG corpus
at `-d 0`:

| File | blxl (Blood) | libjxl cjxl (`--num_threads=0`) | Size ratio | Peak RSS blxl / libjxl (MiB) |
|---|---:|---:|---:|---:|
| `flowers-lossless.png` (576×576) | 528.0 ms · 0.628 MP/s | 338.0 ms · 0.982 MP/s | 444,102 / 445,655 B = 0.997x | — |
| `codec_wiki.png` (2560×1664) | 4391.0 ms · 0.971 MP/s | 772.0 ms · 5.521 MP/s | 192,709 / 199,164 B = 0.968x | — |
| `windows95.png` (640×480, 4-bit palette) | 519.0 ms · 0.592 MP/s | 86.0 ms · 3.572 MP/s | 12,793 / 11,173 B = 1.145x | — |
| `imac_dark.png` (2940×1912) | 4679.0 ms · 1.201 MP/s | 1238.0 ms · 4.541 MP/s | 595,982 / 613,570 B = 0.971x | — |
| `imessage.png` (1206×2622) | 4258.0 ms · 0.743 MP/s | 678.0 ms · 4.664 MP/s | 298,514 / 275,676 B = 1.083x | — |
| `gui.png` (1356×1132, RGBA) | 1992.0 ms · 0.771 MP/s | 267.0 ms · 5.749 MP/s | 40,227 / 44,754 B = 0.899x | — |

Corpus totals (35 PNGs: 25 photos + 10 screen images):

| Set | blxl before | blxl now | libjxl cjxl | Ratio vs libjxl |
|---|---:|---:|---:|---:|
| Photos (25) | 16,270,587 B | 7,148,252 B | 7,174,315 B | 0.996x |
| Screen content (10) | 64,828,607 B (9 files; `windows95.png` failed) | 2,210,179 B | 2,285,329 B | 0.967x |
| Total (35) | 81,099,194 B in 4.45 s (34 files) | 9,358,431 B in 50.59 s | 9,459,644 B in 12.57 s | 0.989x |

Additional single-file measurement at `-d 0`: `testdata/gradient.ppm` (64×48): blxl 226 B,
libjxl 159 B (1.421x). Every output decodes pixel-exactly with `djxl`, `jxl_cli` and `blxl`
(verified by decoding back and comparing samples, and with `./bin/jxl_tools compare OUT.jxl`).

Corpus mode times every file in a directory with the Blood decoder only (in-process, no
`djxl`/`jxl_cli`, no hyperfine):

```sh
blood build bench.main -o ./bin/bench
./bin/bench --corpus                      # default testdata/corpus/jxl
./bin/bench --corpus /tmp/blxl-corpus/jxl --runs 1
./bin/bench testdata/corpus/jxl --runs 1  # a directory also works without --corpus
```

`--runs N` (default 10) is the number of repetitions per file; `--reps N` is kept as an alias.
`bench` declares the `.Scheduler` capability and `main` wraps the run in
`provide { std.tasks.PoolTasks } { ... }`, so corpus mode's in-process decode inherits the
Blood task pool (`BLOOD_THREADS` controls its width; `bench_blood_file` needs
`std.tasks.Tasks`). Directory mode prints the blxl-only mode line, one line per file, plus a
summary:

```
mode: blxl in-process (Blood decoder only), reps: N
<file>  <ms> ms  <MP/s> MP/s  <MP> MP
files: N  total: <ms> ms  mean: <ms> ms  median: <ms> ms  total MP: <MP>  mean speed: <MP/s> MP/s
```

If the directory is missing it prints
`error: corpus not fetched: run ./jxl_tools corpus fetch` and exits 1. Files that fail to
decode print `error: <file>: <message>` and are excluded from the summary (the command still
exits 0 when at least one file was benchmarked).

## One-command benchmark suite, sizes and conformance

`bench/main.blood` also has these modes (flags and full examples: [docs/BENCH.md](BENCH.md)):

- `./bin/bench --sizes` prints both the Blood and reference binaries in bytes and KiB
  (`bytes / 1024`) with `ours / reference` ratios and a totals line. Missing binaries are
  listed with `-` and a `note: <name> not found: <path> (skipped)` line.
- `./bin/bench --all [--runs N] [--warmup N] [--corpus DIR] [--json OUT]` is the
  one-command full suite. It loads `testdata/corpus.json` and calls the same pinned
  `jxl_tools.corpus_fetch` (so a missing corpus is downloaded, sha256-verified and
  extracted automatically), then runs: decode benchmarks on the sample files, the corpus
  sweep serial + parallel, encode benchmarks on gb82 samples, the binary-size table, the
  conformance report, and `cjxl_tiny`/`jxltran` benchmarks when those binaries exist.
  Defaults are `--runs 5 --warmup 2`; missing optional tools are reported as skipped, not
  failures.
- `./bin/bench --conformance [DIR] [--all-cases] [--json OUT]` decodes the
  libjxl/conformance testcases (default `~/Projects/.reference/conformance/testcases`,
  `main_level5.txt` unless `--all-cases`) with the Blood decoder, compares each frame
  against `ref.png` with the `test.json` peak/RMSE limits, prints PASS/FAIL/SKIP rows and
  a summary, and writes a libjxl/bench-compatible JSON dump (`docs/index.html` schema).
- `./bin/bench --tiny [PFM]` and `./bin/bench --transcode FILE` benchmark
  `./bin/cjxl_tiny` and `./bin/jxltran` against their references with hyperfine; they
  print a clear `skipped: ... not found` line until those binaries are built.

`bench/package.blood` shares the corpus fetch code through a dependency on the `jxl_tools`
package, and adds `crip` v0.6.0 as a `test_deps` entry for fault-injection tests in
`bench/bench_crip_tests.blood`.

## CI caching

Cache the gitignored corpus directory with `actions/cache`; `corpus fetch` then becomes a
no-op on a cache hit:

```yaml
- uses: actions/cache@v4
  with:
    path: testdata/corpus
    key: blxl-corpus-v1.1.0-${{ runner.os }}
- run: ./jxl_tools corpus fetch
```

The cache key includes the release (`v1.1.0`); bump it together with
`testdata/corpus.json` when changing the corpus release. `corpus verify` after the cache
restore catches truncated or tampered caches before tests run.
