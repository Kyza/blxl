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
  `data.len() == width * height * channels * num_frames`.
- `corpus decode is deterministic` is a `verify.property` test over `std.Tape` that picks 8
  random corpus files and checks that two decodes have the same dimensions and sample count.

Both tests carry `@timeout(ms: 600000)` because decoding the whole corpus is slow.

### Known decoder failures in corpus v1.1.0

Four `jxl/features/` files are currently rejected by the decoder and are listed explicitly in
`corpus_known_failure` in `jxl/api/corpus_tests.blood`:

| File | Error |
|---|---|
| `features/distance_2_0.jxl` | `non-zero padding bits` |
| `features/ec_resampling_1x.jxl` | `read out of bounds; size hint: 1` |
| `features/epf_level_2.jxl` | `non-zero padding bits` |
| `features/resampling_1x.jxl` | `non-zero padding bits` |

The test counts all 184 files: 180 decode and these 4 are accounted for as known failures; an
unexpected failure fails the test. Remove an entry from the list once the decoder accepts it.

## Benchmarks

`bench/main.blood` has two modes. The fair cross-decoder comparison for one file
(`./bin/bench FILE.jxl`, hyperfine-based, all three decoders run as whole processes with the
same input and `.npy` output) runs one block per thread mode by default (`--threads 1|max|both`,
default `both`). The flags (`--threads`, `--blxl`, `--djxl`, `--jxl-cli`, `--hyperfine`,
`--runs`, `--warmup`, `--reps`) and measured numbers are documented in the
[README](../README.md#benchmarks). Corpus mode times every file in a directory with the
Blood decoder only (in-process, no `djxl`/`jxl_cli`, no hyperfine):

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
