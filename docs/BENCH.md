# Benchmark harness

`bench/` is the benchmark harness for the blxl workspace. It compares the Blood
implementations (`./bin/blxl`, `./bin/cjxl`, `./bin/djxl`, `./bin/jxltran`,
`./bin/cjxl_tiny`) with the reference implementations (libjxl C++ `djxl`/`cjxl`/
`jxltran`, libjxl-tiny `cjxl_tiny` and jxl-rs `jxl_cli`) and measures
binary size, speed, peak RSS and conformance.

## Build

```sh
blood build bench.main -o ./bin/bench
blood build jxl_tools.main -o ./bin/jxl_tools
# Optional, for the decode / encode / size sections:
blood build blxl.main -o ./bin/blxl
blood build cjxl.main -o ./bin/cjxl
blood build djxl.main -o ./bin/djxl
blood build jxl_wasm.root --target wasm32-unknown-unknown --emit cdylib -o ./bin/codec.wasm
blood run site.main -- --codec ./bin/codec.wasm --out site/dist
```

Run `bench` from the repository root so `testdata/corpus.json` and the relative
`./bin/...` paths resolve.

## Modes

| Mode | Purpose |
|---|---|
| `bench FILE.jxl` | Hyperfine decode comparison: blxl, djxl and jxl_cli (threads 1 and/or max), with mean/stddev/min/max/median ms, MP/s, speed ratio vs blxl, peak RSS |
| `bench --encode FILE` | Hyperfine encode comparison: `./bin/cjxl` and libjxl `cjxl` at lossless, with output size, bpp and size ratio |
| `bench DIR` / `bench --corpus [DIR] [--runs N]` | In-process blxl-only decode timing of every `.jxl` file under `DIR` |
| `bench --sizes` | Binary-size table (bytes, KiB, ratios vs references, totals) |
| `bench --site-json OUT` | Write the showcase site's `bench.json` export (schema `blxl-site-bench-v1`: real-image decode/encode rows, full corpus, tiny, transcode, sizes, conformance) |
| `bench --all` | One-command full suite: auto-fetch corpus, then decode, corpus, encode, sizes, conformance, tiny/transcode |
| `bench --conformance [DIR]` | libjxl/conformance report against `ref.png`, plus a libjxl/bench-compatible JSON dump |
| `bench --tiny [PFM]` | Hyperfine comparison of `./bin/cjxl_tiny` vs the reference `cjxl_tiny` |
| `bench --transcode FILE` | Hyperfine comparison of `./bin/jxltran` vs the reference `jxltran` |
| `bench --help` / `-h` / `help` | Print the usage block and exit 0 (needs no external tools) |

The decode, encode and corpus modes are described in [docs/CORPUS.md](CORPUS.md#benchmarks)
and the repository README.

### Common flags

| Flag | Default | Meaning |
|---|---|---|
| `--runs N` / `--reps N` | `10` (`5` for `--all`) | Hyperfine runs / corpus repetitions |
| `--warmup N` | `3` (`2` for `--all`) | Hyperfine warmup runs |
| `--threads 1\|max\|both` | `both` | Thread selection for decode/encode/`--all` |
| `--hyperfine PATH` | `hyperfine` | Hyperfine binary |
| `--blxl PATH` | `./bin/blxl` | Our combined binary (the ours encoder in `--encode`) |
| `--our-cjxl PATH` | `./bin/cjxl` | Our encoder |
| `--our-djxl PATH` | `./bin/djxl` | Our decoder |
| `--cjxl PATH` | `cjxl` (sizes: `/usr/sbin/cjxl`, then PATH) | libjxl encoder |
| `--djxl PATH` | `djxl` (sizes: `/usr/sbin/djxl`, then PATH) | libjxl decoder |
| `--jxl-cli PATH` | `jxl_cli` (resolved default: `~/Projects/.reference/jxl-rs/target/release/jxl_cli`, then PATH; sizes: same path, then PATH) | jxl-rs CLI |
| `--jxltran PATH` | `./bin/jxltran` | Our jxltran |
| `--ref-jxltran PATH` | `~/Projects/.reference/jxltran/build/jxltran` | Reference jxltran |
| `--cjxl-tiny PATH` | `./bin/cjxl_tiny` | Our cjxl_tiny |
| `--ref-cjxl-tiny PATH` | `~/Projects/.reference/libjxl-tiny/build/encoder/cjxl_tiny` | Reference cjxl_tiny |
| `--codec-wasm PATH` | `./bin/codec.wasm` | Codec wasm artifact |
| `--json OUT` | - | Write the JSON report (`-` prints to stdout for `--all`) |
| `--depth D` | `1.0` | cjxl_tiny `-d` value |
| `--corpus DIR` | manifest `cache_dir` (`testdata/corpus`) | Corpus cache root used by `--all` |
| `--all-cases` | off | `--conformance` iterates every testcase directory instead of `main_level5.txt` |

## Reference implementations

The decode matrix runs three decoders as whole processes: `blxl` (Blood), `djxl`
(libjxl C++) and `jxl_cli` (jxl-rs). The encode matrix compares `./bin/cjxl` (Blood)
with libjxl `cjxl`. For encode rows, `--threads 1` runs
`BLOOD_THREADS=1 ./bin/cjxl IN OUT.jxl -d 0` against
`cjxl --num_threads=0 IN OUT.jxl -d 0`; `--threads max` runs `./bin/cjxl IN OUT.jxl -d 0`
against `cjxl IN OUT.jxl -d 0`.

- Missing `blxl`, `djxl` or `jxl_cli` prints `error: <tool> not found: <path>` for that
  tool and the remaining decoders still run; the comparison fails only when no decoder
  binary is found.

### Measured verification runs (2026-12-25, 24-thread machine, hyperfine 2.0.0)

```text
$ ./bin/bench testdata/gradient_lossless.jxl --runs 2 --warmup 1 --threads both
file: testdata/gradient_lossless.jxl
image: 64x48 (0.00 MP), runs: 2, warmup: 1, tool: hyperfine 2.0.0
threads: 1 (matched)
decoder              mean (ms)      stddev         min         max      median    speed (MP/s)   ratio vs blxl  rss mean (MiB)   rss max (MiB)
blxl (Blood)              1.19        0.09        1.12        1.25        1.19           2.583           1.00x            5.06            5.06
libjxl (djxl)             2.98        0.16        2.87        3.09        2.98           1.030           0.40x            9.11            9.20
jxl-rs (jxl_cli)          1.45        0.04        1.41        1.48        1.45           2.125           0.82x            5.94            5.97

threads: max (machine default)
decoder              mean (ms)      stddev         min         max      median    speed (MP/s)   ratio vs blxl  rss mean (MiB)   rss max (MiB)
blxl (Blood)              1.13        0.01        1.12        1.13        1.13           2.725           1.00x            4.92            4.98
libjxl (djxl)             4.08        0.40        3.80        4.37        4.08           0.752           0.28x            9.62            9.71
jxl-rs (jxl_cli)          2.03        0.04        2.01        2.06        2.03           1.511           0.55x            6.07            6.10
```

```text
$ ./bin/bench testdata/jxl-rs/with_preview.jxl --runs 1 --warmup 0 --threads 1
file: testdata/jxl-rs/with_preview.jxl
image: 64x64 (0.00 MP), runs: 1, warmup: 0, tool: hyperfine 2.0.0
threads: 1 (matched)
decoder              mean (ms)      stddev         min         max      median    speed (MP/s)   ratio vs blxl  rss mean (MiB)   rss max (MiB)
blxl (Blood)              1.02        0.00        1.02        1.02        1.02           4.013           1.00x            5.06            5.06
libjxl (djxl)             3.07        0.00        3.07        3.07        3.07           1.333           0.33x            9.91            9.91
jxl-rs (jxl_cli)          1.41        0.00        1.41        1.41        1.41           2.898           0.72x            6.65            6.65
```

```text
$ ./bin/bench --encode testdata/corpus/gb82/flowers-lossless.png --runs 2 --warmup 1 --threads both
file: testdata/corpus/gb82/flowers-lossless.png
mode: encode (modular lossless, -d 0), runs: 2, warmup: 1, tool: hyperfine 2.0.0
threads: 1 (matched)
encoder              mean (ms)      stddev         min         max      median    speed (MP/s)   ratio vs blxl  rss mean (MiB)   rss max (MiB)  size (bytes)       bpp    size vs blxl
blxl (Blood)           1532.51        7.79     1527.00     1538.02     1532.51           0.216           1.00x           50.06           50.10        444102    10.708           1.00x
libjxl (cjxl)           310.36        0.28      310.16      310.56      310.36           1.069           4.94x           27.17           27.22        445655    10.746           1.00x

threads: max (machine default)
encoder              mean (ms)      stddev         min         max      median    speed (MP/s)   ratio vs blxl  rss mean (MiB)   rss max (MiB)  size (bytes)       bpp    size vs blxl
blxl (Blood)            498.95        9.72      492.08      505.83      498.95           0.665           1.00x           68.00           68.35        444102    10.708           1.00x
libjxl (cjxl)            87.80        1.41       86.80       88.80       87.80           3.779           5.68x           43.32           43.43        445655    10.746           1.00x
```

## Binary sizes: `--sizes`

Prints every relevant binary's file size in bytes and KiB (`bytes / 1024`) with the
ratio `ours / reference` and a totals line. A paired Blood binary and its reference share
one row: the row shows the Blood bytes/KiB, the reference bytes/KiB, the ratio and the
reference label; reference-only binary `jxl_cli` gets its own row, and `cjxl_tiny` shares a
row with its reference `ref cjxl_tiny`. Our binaries are only looked up at their
`./bin/...` path (or an explicit override); references fall back to `PATH` when the
known absolute path is missing. Missing binaries are listed with `-` and a
`note: <name> not found: <path> (skipped)` line.

```sh
./bin/bench --sizes
./bin/bench --sizes --blxl ./bin/blxl --our-cjxl ./bin/cjxl --our-djxl ./bin/djxl \
    --djxl /usr/sbin/djxl --cjxl /usr/sbin/cjxl \
    --jxltran ./bin/jxltran --cjxl-tiny ./bin/cjxl_tiny --json sizes.json
```

Measured on 2026-12-25 in the subagent worktree with `blxl` and `cjxl` built (the other
`./bin` artifacts were not built there, so they show `-`):

```text
$ ./bin/bench --sizes
binary sizes (bytes, KiB = bytes / 1024, ratio = ours / reference)
binary                 bytes           KiB     ref bytes       ref KiB       ratio  reference         path
blxl                 3375464       3296.35             -             -           -  -                 ./bin/blxl
djxl                       -             -        362768        354.27           -  ref djxl          ./bin/djxl
cjxl                  930344        908.54        207104        202.25       4.49x  ref cjxl          ./bin/cjxl
jxltran                    -             -        986664        963.54           -  ref jxltran       ./bin/jxltran
cjxl_tiny                  -             -        309792        302.53           -  ref cjxl_tiny     ./bin/cjxl_tiny
codec.wasm                 -             -             -             -           -  -                 ./bin/codec.wasm
jxl_cli             80877936      78982.36             -             -           -  -                 ./home/kyza/Projects/.reference/jxl-rs/target/release/jxl_cli
totals: ours 2 binaries 4305808 bytes (4204.89 KiB) | references 4 binaries 1866328 bytes (1822.59 KiB) | ratio 2.31x | jxl_cli 80877936 bytes (78982.36 KiB)
note: djxl not found: ./bin/djxl (skipped)
note: jxltran not found: ./bin/jxltran (skipped)
note: cjxl_tiny not found: ./bin/cjxl_tiny (skipped)
note: codec.wasm not found: ./bin/codec.wasm (skipped)
```

The totals line counts every present `ours` row (including `codec.wasm`), every
present reference row with a counterpart (everything except `jxl_cli`), and reports
`jxl_cli` separately. `--json OUT` writes
`{"binaries": [{"name","kind","path","bytes","kib","reference","ratio"}, ...], "totals": {...}}`
(paired references remain separate `kind: "reference"` entries in the JSON so the site's size
matrix can place them in the same row).

## Showcase site export: `--site-json OUT`

```sh
./bin/bench --site-json site/bench.json --runs 20 --warmup 3 --threads both
```

Writes the `blxl-site-bench-v1` JSON document that `site/site.js` fetches at runtime as
`./bench.json` (generated into `site/dist/bench.json` by `site/main.blood`). Top-level keys:
`schema`, `generated_utc`, `command`, `runs`, `warmup`, `threads`, `hyperfine`, `host`,
`corpus_root`, `corpus_runs`, `corpus_warmup`, `tools`, `decode`, `corpus`, `encode`, `tiny`,
`transcode`, `sizes`, `conformance`.

- `tools`: resolved paths for `blxl`, `djxl`, `jxl_cli`, `cjxl`,
  `cjxl_ref`, `cjxl_tiny`, `cjxl_tiny_ref`, `jxltran`, `jxltran_ref`,
  `codec_wasm` and `hyperfine`. Missing optional tools resolve to their default path and
  produce null cells, never a failed export.
- `host`: machine metadata for the run: `cpu_model` (Linux: first `model name` value in
  `/proc/cpuinfo`, trimmed; macOS: `sysctl -n machdep.cpu.brand_string`; otherwise
  `"unknown"`), `logical_cpus` (the process's available logical CPU count) and `os`
  (`linux`, `macos`, `windows` or `wasm`). The showcase site renders it beside the export
  caption as `host: <cpu_model> · <n> logical CPUs` and hides that line when `host` is
  absent from an older export.
- `decode`: 10 real corpus files (all 4 photographic `.jxl` plus 6 feature/edge corpus files) at
  threads `1` and `max`, with `blxl`, `djxl` and `jxl_cli` means,
  `commands` for all three and a per-row `winner`.
- `corpus`: all 184 `.jxl` files under `testdata/corpus/jxl` (dimensions, bytes, per-tool mean ms
  for all three decoders, `winner`).
- `encode`: 4 real gb82/gb82-sc PNGs at threads `1` and `max`, `blxl` vs `cjxl`,
  output bytes, `winner`.
- `tiny`: default PFM comparison of `./bin/cjxl_tiny` vs reference `cjxl_tiny`.
- `transcode`: `photographic/zoltan_tasi_unsplash.jxl` through `./bin/jxltran` vs reference
  `jxltran`.
- `sizes`: same rows/totals as `--sizes`;
  `conformance`: same summary/cases as `--conformance`.

Python shape verification of the current tracked `site/bench.json`:

```text
schema: blxl-site-bench-v1
decode rows: 10
decode keys: ['bytes', 'height', 'modes', 'name', 'path', 'suite', 'width']
decode mode keys: ['blxl', 'commands', 'djxl', 'jxl_cli', 'winner']
corpus rows: 184
corpus keys: ['blxl', 'bytes', 'djxl', 'height', 'jxl_cli', 'name', 'path', 'suite', 'width', 'winner']
corpus non-null counts: {'blxl': 184, 'djxl': 184, 'jxl_cli': 184}
encode rows: 4
encode keys: ['bytes', 'height', 'modes', 'name', 'path', 'suite', 'width']
encode mode keys: ['blxl', 'cjxl', 'commands', 'winner']
encode non-null: {'blxl': 8, 'cjxl': 8}
sizes binaries: ['blxl', 'djxl', 'cjxl', 'jxltran', 'cjxl_tiny', 'codec.wasm', 'ref djxl', 'ref cjxl', 'ref jxltran', 'ref cjxl_tiny', 'jxl_cli']
```

Current tracked export: 164,875 B, generated `2026-12-26T08:23:34.378852374Z` by
`/home/kyza/Projects/blxl/bin/bench --site-json site/bench.json --runs 20 --warmup 3 --threads both`
(runs 20, warmup 3, threads `1` and `max`; `host` is
`{"cpu_model":"Intel(R) Core(TM) Ultra 9 290HX Plus","logical_cpus":24,"os":"linux"}`).
Decode winners across the 20 featured rows: `blxl` 5, `jxl_cli` 15, `djxl` 0
(`blxl` wins `photographic/zoltan_tasi_unsplash.jxl` threads 1 and max,
`photographic/dice.jxl` max, `features/green_queen_vardct_e3.jxl` threads 1 and max).
Corpus winners across the 184 rows: `blxl` 93, `jxl_cli` 91, `djxl` 0; total mean ms
`blxl` 17,139.10, `djxl` 25,455.85, `jxl_cli` 15,012.67. Encode (4 real PNGs, lossless
`-d 0`): input total 1,169,685 B, Blood `blxl` 825,429 B, C++ `cjxl` 866,269 B (Blood output
is smaller on all 4 files); Rust `jxl_cli` has no encoder (decode-only). Size totals: ours 6
binaries 15,823,462 B vs references 4 binaries 1,866,328 B = 8.478392865562752x (8.48x);
`jxl_cli` 80,877,936 B.


## One-command suite: `--all`

```sh
./bin/bench --all                 # runs: 5, warmup: 2
./bin/bench --all --runs 1 --warmup 0
./bin/bench --all --json report.json
```

`--all`:

1. Loads `testdata/corpus.json` and calls the pinned corpus fetch (`jxl_tools.corpus_fetch`),
   which checks the `<cache>/<suite>/.complete` markers and downloads/extracts any missing
   suite from the `imazen/codec-corpus` v1.1.0 release and verifies every SHA-256. No manual
   `corpus fetch` step is needed. The cache root is `--corpus DIR`, else `BLXL_CORPUS_DIR`,
   else `testdata/corpus`.
2. Runs the decode benchmark on the sample files (skipped with a note when a file is
   absent): `jxl/photographic/zoltan_tasi_unsplash.jxl`,
   `jxl/features/green_queen_vardct_e3.jxl`, `testdata/gradient_lossy.jxl`,
   `testdata/gradient_lossless.jxl`.
3. Runs the corpus sweep twice: serial (`BLOOD_THREADS=1`) and parallel, each in a child
   process with `--runs 1`, printing both `files: ...` summary lines and the speedup.
4. Runs the encode benchmark on the gb82 samples `flowers-lossless.png` and
   `night-lossless.png` (`-d 0`).
5. Prints the binary-size table (`--sizes`).
6. Runs the conformance report (`--conformance`, default `main_level5.txt`).
7. Benchmarks `cjxl_tiny` and `jxltran` when `./bin/cjxl_tiny` / `./bin/jxltran` exist;
   otherwise prints `skipped: <tool> not found: <path>`.

It prints a `== summary ==` line and exits 0 unless a section fails. Missing optional
tools/samples are `skipped`, not failures. A conformance case that exceeds its
tolerance is a `fail` (the command exits 1), as are unreadable inputs, a failed corpus
fetch, or a missing hyperfine.

Example run in the worktree (`--runs 1 --warmup 0`, exit code 1 because 10 conformance
cases fail the strict test.json tolerance; see below):

```
$ ./bin/bench --all --runs 1 --warmup 0 --json /tmp/bench_all.json
bench --all (runs: 1, warmup: 0, threads: both)
corpus: testdata/corpus
cached jxl (184 jxl files)
cached gb82 (25 png files)
cached gb82-sc (10 png files)
corpus ready: 3 suites, 225 files, 104234272 bytes

== decode (sample files) ==
... (hyperfine tables for the four sample files, threads 1 and max) ...

== corpus (blxl in-process, 1 rep per file) ==
serial: BLOOD_THREADS=1 /home/kyza/Projects/blxl/.worktrees/subagent-sa-3-438eefa2/bin/bench --corpus testdata/corpus/jxl --runs 1
  files: 184  total: 18058.83 ms  mean: 98.15 ms  median: 61.34 ms  total MP: 353.63  mean speed: 19.582 MP/s
parallel: /home/kyza/Projects/blxl/.worktrees/subagent-sa-3-438eefa2/bin/bench --corpus testdata/corpus/jxl --runs 1
  files: 184  total: 7078.32 ms  mean: 38.47 ms  median: 27.21 ms  total MP: 353.63  mean speed: 49.960 MP/s
corpus speedup (serial / parallel): 2.55x

== encode (gb82 samples, -d 0) ==
... (hyperfine tables for flowers-lossless.png and night-lossless.png) ...

== binary sizes ==
... (same table as --sizes) ...

== conformance (libjxl/conformance) ==
... (same 24 rows as --conformance) ...
conformance summary: 10 passed, 10 failed, 4 skipped (24 cases)

== tiny encoder (cjxl_tiny, PFM input) ==
skipped: cjxl_tiny not found: ./bin/cjxl_tiny

== transcode (jxltran) ==
skipped: jxltran not found: ./bin/jxltran

== summary ==
decode=ok corpus=ok encode=ok sizes=ok conformance=fail tiny=skipped transcode=skipped
wrote report: /tmp/bench_all.json
```

`--json OUT` writes a combined report:

```json
{
  "runs": 1,
  "warmup": 0,
  "corpus_dir": "testdata/corpus",
  "sections": {
    "decode": "ok", "corpus": "ok", "encode": "ok", "sizes": "ok",
    "conformance": "fail", "tiny": "skipped", "transcode": "skipped"
  },
  "sizes": { "binaries": [ ... ], "totals": { ... } },
  "conformance": [ ...same array as `--conformance --json`... ]
}
```

## Conformance report: `--conformance`

```sh
./bin/bench --conformance [DIR] [--all-cases] [--json OUT]
```

- Default testcases dir: `~/Projects/.reference/conformance/testcases` (`~` expanded
  with `HOME`). `DIR` may also be a corpus descriptor text file such as
  `.../testcases/main_level10.txt`.
- If `DIR` is a directory and `main_level5.txt` exists, those 24 cases are run. With
  `--all-cases`, or when no `main_level5.txt` exists, every subdirectory with
  `input.jxl` is run (sorted).
- If the testcases dir is missing, the harness attempts
  `<parent>/scripts/download_and_symlink_using_curl.sh` (the conformance repo's curl
  fetcher; no gcloud needed). If that script is absent or fails, it prints the error and
  a `hint:` with the `git clone` + script commands, and exits 1.
- Each case decodes `input.jxl` in-process with the Blood decoder
  (`jxl.parse_jxl_file` + `jxl.decode_codestream_f32`, the same code as `./bin/blxl`)
  and reads `ref.png` with the `blxl` package's PNG reader (`blxl.read_png`).
- `ref.png` values are normalised by the PNG bit depth (`/255` or `/65535`). Our float
  samples are clamped to `0..1` before comparing (matching libjxl/bench's `--lax`),
  and clamped samples are counted in `clamped=`. Only the first `ref.png` channels are
  compared; extra decoded channels (for example the two spot-colour extra channels in
  `spot`, decoded as 6 channels against an RGBA `ref.png`) are ignored. A decoded
  channel count lower than `ref.png`'s is a FAIL.
- The limits are `frames[0].peak_error` and `frames[0].rms_error` from the case's
  `test.json` (missing `test.json` means limit 0). PASS requires both
  `max abs error <= peak_error` and `max per-channel RMSE <= rms_error`.
- Cases without `ref.png` (the animations and `grayscale_jpeg_5` in `main_level5.txt`)
  are `SKIP` with `no ref.png`. Missing `input.jxl` is also `SKIP`.
- Exit code is 1 when any compared case fails; skipped cases do not fail the command.
- `--json OUT` writes a libjxl/bench-compatible dump array: one object per testcase with
  `test_id`, `cmd`, `num_frames`, `frame0_compare_npy` (`success`,
  `actual_peak_error`, `actual_rmses`, `actual_rmse`, `rmse_limit`, `peak_error`,
  optional `message`) and `success`. Skipped cases carry `message` and `skipped: true`.
  The upstream `docs/index.html` reads `test.test_id`, `test.success`,
  `test.num_frames`, `test['frame0_compare_npy']` and `test['frame<N>_compare_npy']`;
  drop the dump as `docs/dumps/dump_blxl.json` and add `'blxl'` to its `files` array to
  view it.

### `main_level5` results (24 cases)

Command: `./bin/bench --conformance --json /tmp/conf.json` (exit code 1).

| # | test_id | result | max_abs | rmse | peak_limit | rmse_limit | mismatches | channels | ref_bits | note |
|---:|---|---|---:|---:|---:|---:|---:|---|---:|---|
| 1 | `alpha_nonpremultiplied` | PASS | 0.000008 | 0.000004 | 0.000061 | 0.000061 | 0/4194304 | 4/4 | 16 |  |
| 2 | `alpha_triangles` | FAIL | 0.001957 | 0.001131 | 0.001953 | 0.001953 | 8216/4194304 | 4/4 | 8 | Peak error too large: 0.001957 > 0.001953 |
| 3 | `animation_icos4d_5` | SKIP | - | - | - | - | - | - | - | no ref.png |
| 4 | `animation_newtons_cradle` | SKIP | - | - | - | - | - | - | - | no ref.png |
| 5 | `animation_spline_5` | SKIP | - | - | - | - | - | - | - | no ref.png |
| 6 | `bench_oriented_brg_5` | PASS | 0.001961 | 0.001132 | 0.060000 | 0.020000 | 0/909000 | 3/3 | 8 |  |
| 7 | `bicycles` | FAIL | 0.001961 | 0.001132 | 0.000977 | 0.000977 | 968896/1938432 | 3/3 | 8 | Peak error too large: 0.001961 > 0.000977 |
| 8 | `bike_5` | PASS | 0.001963 | 0.001127 | 0.060000 | 0.020000 | 0/15728640 | 3/3 | 8 |  |
| 9 | `blendmodes_5` | FAIL | 0.360202 | 0.080354 | 0.060000 | 0.020000 | 696159/4194304 | 4/4 | 8 | Peak error too large: 0.360202 > 0.060000 |
| 10 | `cafe_5` | PASS | 0.001963 | 0.001104 | 0.060000 | 0.020000 | 0/6144000 | 3/3 | 8 |  |
| 11 | `delta_palette` | PASS | 0.000000 | 0.000000 | 0.000977 | 0.000977 | 0/1250415 | 3/3 | 8 |  |
| 12 | `grayscale_5` | FAIL | 0.289076 | 0.226753 | 0.060000 | 0.020000 | 37489/40000 | 1/1 | 8 | Peak error too large: 0.289076 > 0.060000 |
| 13 | `grayscale_jpeg_5` | SKIP | - | - | - | - | - | - | - | no ref.png |
| 14 | `grayscale_public_university` | FAIL | 0.001961 | 0.001117 | 0.000977 | 0.000977 | 2260407/4665600 | 1/1 | 8 | Peak error too large: 0.001961 > 0.000977 |
| 15 | `lz77_flower` | PASS | 0.000000 | 0.000000 | 0.000977 | 0.000977 | 0/610488 | 3/3 | 8 |  |
| 16 | `mul_no_extra_channels` | FAIL | 0.002937 | 0.001698 | 0.004000 | 0.000100 | 0/192 | 3/3 | 8 | RMSE too large: 0.001698 > 0.000100 |
| 17 | `noise_5` | PASS | 0.001970 | 0.001124 | 0.060000 | 0.020000 | 0/909000 | 3/3 | 8 |  |
| 18 | `opsin_inverse_5` | PASS | 0.001962 | 0.001125 | 0.060000 | 0.020000 | 0/909000 | 3/3 | 8 |  |
| 19 | `patches_5` | FAIL | 0.295153 | 0.108050 | 0.060000 | 0.020000 | 4152990/5260800 | 4/3 | 8 | Peak error too large: 0.295153 > 0.060000 |
| 20 | `patches_lossless` | PASS | 0.000000 | 0.000000 | 0.000977 | 0.000977 | 0/7014400 | 4/4 | 8 |  |
| 21 | `progressive_5` | FAIL | 0.242853 | 0.167958 | 0.060000 | 0.020000 | 24713540/32967168 | 3/3 | 8 | Peak error too large: 0.242853 > 0.060000 |
| 22 | `spot` | FAIL | 0.000008 | 0.000004 | 0.000004 | 0.000004 | 233910/960000 | 6/4 | 16 | Peak error too large: 0.000008 > 0.000004 |
| 23 | `sunset_logo` | FAIL | 0.001961 | 0.001051 | 0.000244 | 0.000244 | 2646880/5122656 | 4/4 | 8 | Peak error too large: 0.001961 > 0.000244 |
| 24 | `upsampling_5` | PASS | 0.001996 | 0.001004 | 0.060000 | 0.020000 | 0/1920000 | 4/4 | 8 |  |

Summary: `conformance summary: 10 passed, 10 failed, 4 skipped (24 cases)`.

### Why 10 of the compared cases fail: ref.png is 8-bit quantized/dithered

The conformance repository's floating-point reference is `reference_image.npy`; `ref.png`
is an 8-bit (or 16-bit) preview. For `main_level5`, only `mul_no_extra_channels` ships a
`reference_image.npy`, and our decoded frame matches it exactly (`max abs error 0.0`).
Against its `ref.png`, both blxl and libjxl `djxl` differ by `0.002937` because that PNG
is dithered between 64 and 65 while the actual value is 0.25196466.

Comparing libjxl's `djxl` against the same `ref.png` files with the same normalisation and
clamping gives the same `max_abs` and `rmse` to six decimals on every compared case
(for example `alpha_triangles` 0.001957 / 0.001131, `bicycles` 0.001961 / 0.001132,
`blendmodes_5` 0.360202 / 0.080354, `progressive_5` 0.242853 / 0.167958). So the
PASS/FAIL split above is the PNG reference's precision (1/255 ≈ 0.00392, sometimes
dithering between two levels), not a blxl-only difference.

## Tiny encoder: `--tiny`

```sh
./bin/bench --tiny [PFM] [--runs N] [--warmup N] [--depth D]
               [--cjxl-tiny PATH] [--ref-cjxl-tiny PATH] [--hyperfine PATH]
```

- Commands: `<binary> <in.pfm> <out.jxl> -d <depth>` for both `./bin/cjxl_tiny`
  (label `cjxl_tiny (Blood)`) and the reference `cjxl_tiny` (label
  `libjxl (cjxl_tiny)`).
- Without a `PFM` argument it writes a deterministic 256x192 RGB gradient PFM to
  `$TMPDIR/blxl_bench_<pid>_tiny.pfm`; a passed path must exist.
- If `./bin/cjxl_tiny` or the reference is missing it prints
  `skipped: cjxl_tiny not found: <path>` (or `reference cjxl_tiny`) and exits 0.
- The table is the encode table: mean/stddev/min/max/median ms, MP/s, speed ratio vs
  ours, peak RSS mean/max MiB, output size in bytes, bpp and size ratio vs ours.
- Example with the reference used for both sides just to exercise the path:
  `./bin/bench --tiny --cjxl-tiny ~/Projects/.reference/libjxl-tiny/build/encoder/cjxl_tiny --runs 1 --warmup 0`.

### `--tiny` measured (`14caac4`)

Default synthetic PFM (`./bin/bench --tiny --runs 1 --warmup 0`):

```
encoder              mean (ms)      stddev         min         max      median    speed (MP/s)   ratio vs blxl  rss mean (MiB)   rss max (MiB)  size (bytes)       bpp    size vs blxl
cjxl_tiny (Blood)         2.59        0.00        2.59        2.59        2.59          18.999           1.00x            4.04            4.04          2843     0.463           1.00x
libjxl (cjxl_tiny)        5.06        0.00        5.06        5.06        5.06           9.706           0.51x            5.51            5.51          2458     0.400           0.86x
```

Real photo PFM (`/usr/sbin/djxl testdata/corpus/jxl/photographic/zoltan_tasi_unsplash.jxl
/tmp/zoltan.pfm`, 896x1080, 11,612,176 B PFM; `./bin/bench --tiny /tmp/zoltan.pfm --runs 3
--warmup 1`):

```
encoder              mean (ms)      stddev         min         max      median    speed (MP/s)   ratio vs blxl  rss mean (MiB)   rss max (MiB)  size (bytes)       bpp    size vs blxl
cjxl_tiny (Blood)        25.64        1.83       24.11       27.67       25.15          37.738           1.00x           24.76           25.16        323600     2.675           1.00x
libjxl (cjxl_tiny)       41.23        0.69       40.50       41.86       41.32          23.472           0.62x           26.31           26.36        242408     2.004           0.75x
```

## Transcode: `--transcode`

```sh
./bin/bench --transcode FILE [--runs N] [--warmup N]
               [--jxltran PATH] [--ref-jxltran PATH] [--hyperfine PATH]
```

Runs `./bin/jxltran IN OUT.jxl --container=no` against the reference
`~/Projects/.reference/jxltran/build/jxltran IN OUT.jxl --container=no` with
hyperfine, printing mean/stddev/min/max/median ms, MP/s, speed ratio vs ours, and peak
RSS (mean/max MiB). If either binary is missing it prints
`skipped: jxltran not found: <path>` (or `reference jxltran`) and exits 0.

### `--transcode` measured (`974f204`, after the speed optimization pass)

Before the optimization (`4077ea4`): `gradient_lossless.jxl` ours 1.84 ± 0.35 ms /
3.90 MiB vs ref 1.03 ± 0.17 ms / 4.67 MiB; `bench_oriented_brg.jxl` ours 2.40 ± 0.12 ms /
3.94 MiB vs ref 1.45 ± 0.35 ms / 5.00 MiB.

```
$ ./bin/bench --transcode testdata/gradient_lossless.jxl --runs 5 --warmup 2
mode: transcode (--container=no), runs: 5, warmup: 2, tool: hyperfine 2.0.0
tool                 mean (ms)      stddev         min         max      median    speed (MP/s)   ratio vs ours  rss mean (MiB)   rss max (MiB)
jxltran (Blood)           0.42        0.05        0.36        0.47        0.45           7.274           1.00x            3.88            3.95
reference jxltran         0.86        0.11        0.69        0.96        0.86           3.588           0.49x            4.72            4.79

$ ./bin/bench --transcode testdata/corpus/jxl/conformance/bench_oriented_brg.jxl --runs 5 --warmup 2
mode: transcode (--container=no), runs: 5, warmup: 2, tool: hyperfine 2.0.0
tool                 mean (ms)      stddev         min         max      median    speed (MP/s)   ratio vs ours  rss mean (MiB)   rss max (MiB)
jxltran (Blood)           0.47        0.03        0.45        0.53        0.47         638.239           1.00x            3.90            4.04
reference jxltran         1.01        0.09        0.93        1.13        0.99         299.525           0.47x            4.98            5.02
```

## Tests

```sh
blood test bench       # native engine; all 56 tests
```

- `bench/bench_tests.blood` covers the pure helpers: size formatting/ratios/totals,
  sizes JSON (including the reference entries and totals), the combined `--all` JSON
  report, all argument parsing and error messages,
  conformance case-list/limits/comparison (8-bit,
  16-bit, clamping, extra channels, channel mismatch, PASS/FAIL rows, dump JSON and summary),
  PFM header parsing and sample generation, tiny/transcode command lines, the three-decoder and
  two-encoder row builders (`build_rows`/`build_encode_rows`) and
  the multi-tool `winner_of` selection.
- Missing optional tools are skipped with a `note:` line (decode/encode) or a null cell
  (site export); a tool that exits non-zero on a file is dropped by hyperfine's
  `--ignore-failure` exit-code filtering, not by aborting the row.
- `bench/bench_crip_tests.blood` uses [crip](https://github.com/drj613/crip) v0.6.0
  (`test_deps` in `bench/package.blood`) to fault-inject Blood's sys services on the
  harness's own calls: `benchmark_temp_dir` and `expand_home` under `EnvRival`,
  `resolve_binary` under `EnvRival` + `FsRival`, `file_size` /
  `collect_jxl_files` / `read_image_size` / `write_pfm_sample` under `FsRival` over
  `std.sys.MemFs`, `hyperfine_version` and `run_hyperfine_json` under `ProcessRival`
  over a scripted `FakeHyperfine` process layer, and `write_stdout_text` under
  `StdioRival` over `std.sys.Stdio.Capture`. The scenes assert that failures never
  become invented successes (for example `write_pfm_sample` only returns true when the
  PFM parses with the requested size, and `path_exists`/`collect_jxl_files` never report
  files that are not there). crip runs on the native engine only (not `--engine vm` /
  `--fuzz`).
- `bench/package.blood` depends on `jxl`, `blxl` (PNG reader) and `jxl_tools` (shared
  pinned corpus fetch), plus `test_deps` `crip` v0.6.0.
