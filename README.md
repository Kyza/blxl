# blxl: JPEG XL in Blood

A Blood implementation of JPEG XL (ISO/IEC 18181): the codec library, drop-in command line tools, a WebAssembly converter and a showcase site.

[![showcase](https://img.shields.io/badge/showcase-kyza.github.io%2Fblxl-dc1f3a?style=for-the-badge&labelColor=1e1e2e)](https://kyza.github.io/blxl/)
[![Blood](https://img.shields.io/badge/Blood-0.0.25-dc1f3a?style=for-the-badge&labelColor=1e1e2e)](https://github.com/anomalyco/blood)
[![JPEG XL](https://img.shields.io/badge/JPEG_XL-ISO%2FIEC_18181-89b4fa?style=for-the-badge&labelColor=1e1e2e)](https://www.iso.org/standard/85066.html)
[![decoder](https://img.shields.io/badge/decoder-modular_%2B_VarDCT-94e2d5?style=for-the-badge&labelColor=1e1e2e)](#what-it-does)
[![encoder](https://img.shields.io/badge/encoder-lossless_%2B_VarDCT-cba6f7?style=for-the-badge&labelColor=1e1e2e)](#what-it-does) [![wasm](https://img.shields.io/badge/wasm-converter-f9e2af?style=for-the-badge&labelColor=1e1e2e)](#tools) [![license](https://img.shields.io/badge/license-BSD--3--Clause-a6e3a1?style=for-the-badge&labelColor=1e1e2e)](#license-and-provenance) [![status](https://img.shields.io/badge/status-pre--alpha-fab387?style=for-the-badge&labelColor=1e1e2e)](#known-gaps-and-roadmap)

## CLI feature parity

`parity = fully supported options / documented reference options · partial options are not counted · partial = option works with reduced semantics, restricted values or as an accepted hint · ignored = parsed and validated but has no effect`

| Tool | Parity | Fully supported | Not counted | Details |
|---|---|---|---|---|
| `djxl` | 89% | 25/28 | 3 partial | 3 partial: `--use_sjpeg` blocked on Blood pkg/image (no sjpeg path); .npy-only `--preview_out`/`--metadata_out` not implemented yet |
| `cjxl` | 85% | 52/61 | 9 partial | 9 partial (reduced semantics). Full statuses in the option suites. |
| `jxltran` | 100% | 68/68 | none | All 68 documented options implemented, including --brob=compress via the native libbrotlienc shim. |
| `cjxl_tiny` | 100% | 1/1 | none | 100% = 1/1 because the reference `cjxl_tiny` documents only `-d DISTANCE` (0 = lossless, >0 VarDCT tiny encoder); implemented |

`blxl` is the combined CLI: its `djxl`, `cjxl`, `jxltran` and `cjxl_tiny` subcommands are the same implementations as the four rows above, so it has no separate row or parity figure.

## Blocked on Blood (0.0.25)

One feature is blocked by what Blood 0.0.25 exposes:

- **Target-architecture conditional compilation**: Blood 0.0.25 has no user-visible `@cfg(target_arch)` or `target_arch` query for pure-Blood code. `@target_feature` is restricted to the `std`/compiler realm and accepts only `avx512_v4`, `avx512_vnni`, `avx512_vbmi2` and `avx512_bitalg`; `std.cpu` exposes only those four runtime probes (no `has_avx2`, no `arch()`). The dequant bias, XYB→RGB interleave, Gaborish and EPF kernels now live in a native C helper (`jxl/native/quant_bias.c`) compiled per target and statically linked (x86-64 AVX2/FMA + runtime AVX-512F dispatch, aarch64 NEON for XYB, scalar fallback), so pure-Blood code still cannot select per-target code, and wasm FMA parity falls back to software `fmaf`. Open Blood issues: [anomalyco/blood#270](https://github.com/anomalyco/blood/issues/270) and [anomalyco/blood#3049](https://github.com/anomalyco/blood/issues/3049).

## Quick start

Build `./bin/blxl` and the drop-in binaries from this checkout (Blood 0.0.25):

```sh
blood check
blood test

blood build blxl.main -o ./bin/blxl            # combined CLI
blood build djxl.main -o ./bin/djxl            # drop-in djxl
blood build cjxl.main -o ./bin/cjxl            # drop-in cjxl
blood build jxltran.main -o ./bin/jxltran      # drop-in jxltran
blood build cjxl_tiny.main -o ./bin/cjxl_tiny  # drop-in cjxl_tiny
blood build jxl_tools.main -o ./bin/jxl_tools  # dev tools
blood build bench.main -o ./bin/bench          # benchmark harness
```

Build the WebAssembly codec for the showcase site (`BLOOD_WASM_LD` points at `wasm-ld`):

```sh
export BLOOD_WASM_LD="$(rustc --print sysroot)/lib/rustlib/x86_64-unknown-linux-gnu/bin/gcc-ld/wasm-ld"
blood build jxl_wasm.root --target wasm32-unknown-unknown --emit cdylib -o ./bin/codec.wasm
```

First run:

```sh
./bin/blxl --help
./bin/blxl decode testdata/gradient_lossless.jxl out.png
./bin/blxl info testdata/gradient_lossless.jxl
./bin/blxl debug testdata/gradient_lossless.jxl

./bin/blxl cjxl testdata/gradient.ppm photo.jxl -d 0   # lossless encode
./bin/blxl decode photo.jxl back.png                  # decode it again

./bin/blxl jxltran photo.jxl photo-bare.jxl --container=no
./bin/blxl cjxl_tiny photo.pfm photo.jxl -d 1.0
```

The drop-in binaries take the same arguments as their libjxl 0.13.0 counterparts:

```sh
./bin/djxl image.jxl out.png
./bin/djxl image.jxl out.npy --metadata_out=meta.json
./bin/cjxl photo.png photo.jxl -d 0
./bin/jxltran image.jxl out.jxl --container=no
./bin/jxltran image.jxl --info
./bin/cjxl_tiny photo.pfm photo.jxl -d 1.0
```

## Tools

`blxl` is one combined CLI, plus a drop-in replacement for each tool, a WebAssembly converter, dev tools and a demonstration site.

| Tool | What it does |
|---|---|
| `blxl` | Combined CLI: `info`, `decode`, `debug`, `version`, `help`, and the `djxl`, `cjxl`, `jxltran`, `cjxl_tiny` subcommands |
| `djxl` | Drop-in libjxl 0.13.0 decoder: PNG, PPM, PGM, PNM, PAM, PFM, PGX, EXR and npy output, metadata extraction, preview and ICC output |
| `cjxl` | Drop-in libjxl 0.13.0 encoder: lossless modular (`-d 0`) and VarDCT lossy (`-d > 0`, libjxl-tiny-derived encoder with `--effort` and container support) |
| `jxltran` | Drop-in transcoder and rewriter: container and box remux, `jxlp` sort and merge, metadata extract/set/strip, orientation and crop, frame selection and order, blends, durations, names and regions, Gaborish/EPF, splines, photon noise, opsin and LF-global adjustments, `--check_reversible`, full bit-level `-v` trace |
| `cjxl_tiny` | Drop-in libjxl-tiny VarDCT tiny encoder, linear sRGB PFM input |
| `jxl_tools` | Dev tools: `dump` headers, `compare` pixels against `djxl`, `encode` a PPM/PGM, `corpus fetch\|verify\|status` |
| `codec.wasm` | WebAssembly converter built from `jxl_wasm`: exports `blxl_decode`, `blxl_decode_args`, `blxl_encode`, `blxl_encode_args`, plus the one-shot probe exports `blxl_decode_args_cached`, `blxl_encode_args_cached` and `blxl_release_ticket` |
| `bench` | Benchmark harness and showcase data exporter |
| showcase site | Static site generated by `site.main`, driven by vendored VanJS 1.5.2, with the codec running in a Web Worker |

```mermaid
flowchart LR
    LIB["jxl library (Blood)"]

    subgraph cli["blxl combined CLI"]
        CMD["info / decode / debug"]
        D1["djxl subcommand"]
        E1["cjxl subcommand"]
        J1["jxltran subcommand"]
        T1["cjxl_tiny subcommand"]
    end

    subgraph bin["drop-in binaries"]
        DJ["djxl"]
        CJ["cjxl"]
        JXT["jxltran"]
        CJT["cjxl_tiny"]
    end

    TOOLS["jxl_tools"]
    BENCH["bench"]

    subgraph wasm["WebAssembly"]
        W["jxl_wasm"] --> WASM["codec.wasm"] --> WORKER["codec-worker.js"] --> SITE["showcase site"]
    end

    LIB --> cli
    LIB --> bin
    LIB --> TOOLS
    LIB --> BENCH
    LIB --> W
    BENCH -.->|bench.json| SITE
```

## What it does

- **Decode JPEG XL** (bare codestreams and ISOBMFF containers): modular and VarDCT frames, multi-frame images and animation blending, reference frames, previews, orientation, alpha and extra channels, spot colours, premultiplied alpha, plus decoding filters, upsampling and colour conversion.
- **OpenEXR output**: `djxl` writes OpenEXR 2.0 scanline files for `.exr` / `--output_format=exr`: HALF channels (`B,G,R` or `A,B,G,R`), `NO_COMPRESSION`, and header attributes including `dataWindow`/`displayWindow`, `chromaticities` and `whiteLuminance` (`--display_nits`). EXR output forces linear sRGB `RGB_D65_SRG_Rel_Lin`, prints `Warning: colorspace ignored for EXR output` when `--color_space` conflicts, and premultiplies RGB when alpha is unassociated.
- **Encode lossless modular**: grayscale, RGB and RGBA input at the supported integer bit depths, multi-group tiling, ANS entropy coding, context-modelled MA trees, predictor selection, RCT and palette transforms, optional squeeze, optional ISOBMFF container wrapping and metadata boxes (PNG chunks, JPEG APP1 Exif/XMP and multi-chunk APP2 ICC, and GIF application-extension XMP/ICC are read from raw input segments; no Extended XMP), and multi-frame animation from GIF/APNG input (8-bit and 16-bit APNG) with per-frame alpha, durations and loop count, encoded with either modular (lossless at `-d 0`, XYB lossy with `--modular=1 -d > 0`) or VarDCT lossy (A21). WebP input is read through Blood `pkg/image`; JPEG input uses Blood `pkg/image` and falls back to native libjpeg (`blxl/native/jpeg_decode.c`) for streams it rejects, and metadata scanning resyncs when an APP1 marker is missing its leading 0xFF. Lossless JPEG transcoding is pure Blood (`jxl/jpeg/jpeg_reader.blood`, `jxl/encode/jpeg_transcode.blood`): baseline and progressive 8-bit 1-component grayscale or 3-component YCbCr JPEG, 4:4:4 / 4:2:2 / 4:2:0, restart intervals, multi-group/multi-LF-group, Exif/XMP/ICC/orientation passthrough and typed APP markers, writing the JPEG-transcode codestream plus `jbrd` (reconstructible byte-identically). Unsupported JPEGs (arithmetic-coded, 4-component CMYK/YCCK, non-8-bit, missing DHT, invalid sampling factors, malformed scan layouts, progressive scans with Al > 10) fall back to pixel encoding without `jbrd`; oversized `tail_data` (>4,260,096 bytes) fails like libjxl. `--allow_jpeg_reconstruction=0` drops `jbrd` while keeping the transcode codestream, `--container=0` still emits a container in transcode mode when `jbrd` or metadata is stored, and `--lossless_jpeg=0` uses the pixel path. `--modular_lossy_palette` builds a lossy modular palette; `--pre-compact` and `--post-compact` write global and per-group channel palettes; `ExtraChannelOptions` encodes extra channels beyond alpha (Depth, SpotColor, SelectionMask, Black, CFA, Thermal, `dim_shift`, per-channel distance) through `EncodeOptions.extra_channels`, `VardctOptions.extra_channels` and `EncoderFrameSettings.extra_channels`. `--compress_boxes` (enabled by default) wraps Exif/XMP in `brob` boxes via the native `jxl/native/brotli_shim.c` (system libbrotlienc on native targets, wasm stub); `--compress_boxes=0` leaves raw boxes and `--brotli_effort` selects effort 0..11 (default 9; negative maps to 4). Output is deterministic and round-trips pixel-exactly through `blxl`, `jxl_cli` and `djxl`.
- **Encode lossy VarDCT**: `cjxl -d > 0` encodes sRGB input at a Butteraugli distance, with `--effort` levels and optional ISOBMFF container output, using the libjxl-tiny-derived VarDCT encoder in `jxl/encode/vardct.blood`. Effort >= 5 enables AC strategy search across the DCT8/16/32 family (DCT8, DCT16x8, DCT8x16, DCT16x16, DCT32x16, DCT16x32, DCT32x32); `VardctOptions.ac_strategy = 0` forces DCT8. `--dots`/`--patches` generate explicit dot and patch dictionaries (`-1` default keeps output byte-identical), `--disable_perceptual_optimizations` encodes the original profile without perceptual heuristics, and `--override_bitdepth` selects an explicit integer or float32 output bit depth. Multi-frame animated GIF/APNG input is also encoded on the VarDCT lossy path (A21), with per-frame alpha, durations and loop count.
- **Tiny VarDCT encoder** (`cjxl_tiny`, from libjxl-tiny): linear sRGB PFM input, XYB VarDCT at a Butteraugli distance, ANS entropy coding and multi-group tiling. The library adds `encode_tiny_alpha_f32`, `encode_tiny_rgba_f32` and `encode_tiny_animation_f32` (`TinyAnimationFrame`) for float32 alpha and animation.
- **jxltran transcoding**: container and box remuxing, `jxlp` sorting and merging, metadata extraction, setting and stripping, orientation and crop, frame selection and TOC ordering, frame blends, durations, names and regions, Gaborish/EPF, splines, photon noise, opsin adjustments, LF-global adjustments, frame types, `--brob=compress`/`--brob=decompress` (Brotli via the native `jxl/native/brotli_shim.c`), `--check_reversible` and the full bit-level `-v` trace.
- **WebAssembly converter**: `jxl_wasm` exports `blxl_decode`, `blxl_decode_args`, `blxl_encode` and `blxl_encode_args` with a fixed little-endian output header, plus `blxl_decode_args_cached` / `blxl_encode_args_cached` / `blxl_release_ticket` so a status-2 size probe keeps its computed result for the matching retry, so a browser can decode `.jxl` and encode PNG/JPEG/WebP input without a server or a duplicate codec pass.
- **Drop-in CLIs**: `blxl`, `djxl`, `cjxl`, `jxltran` and `cjxl_tiny` reproduce libjxl 0.13.0's help text, option parsing, output formats and messages for the supported feature set. `--num_threads` is honoured by `djxl` and `cjxl`.

```mermaid
flowchart LR
    subgraph dec["Decode"]
        IN[".jxl"] --> PARSE["parse container / codestream"]
        PARSE --> MOD["modular decode"]
        PARSE --> VDCT["VarDCT decode"]
        MOD --> RENDER["render frame"]
        VDCT --> RENDER
        RENDER --> OUT1["PNG"]
        RENDER --> OUT2["PPM / PGM"]
        RENDER --> OUT3["npy (float32)"]
    end

    subgraph enc["Encode"]
        SRC["PNG / PPM / PGM / PFM"] --> ENC["modular lossless encoder"]
        PFM["linear sRGB PFM"] --> TINY["tiny VarDCT encoder"]
        ENC --> OUTJ[".jxl"]
        TINY --> OUTJ
    end
```

`blxl decode` writes PNG, PPM, PGM or npy by output extension. The drop-in `djxl` adds PNM, PAM, PFM, PGX, EXR, EXIF/XMP/JUMBF extraction, preview and ICC output, and the rest of the parsed `djxl` flags.

## Benchmarks

Benchmarks and the live showcase: https://kyza.github.io/blxl/

Run the full benchmark suite yourself:

```sh
blood build bench.main -o ./bin/bench
./bin/bench --all
```

`--all` auto-fetches the pinned corpus when it is missing and runs the decode, corpus, encode, binary-size, conformance, tiny and transcode sections. Optional reference tools that are absent are skipped with a note. It needs [hyperfine](https://github.com/sharkdp/hyperfine) on `PATH`.

- `./bin/bench --site-json OUT` exports the data the showcase site reads.
- `./bin/bench --help` lists every mode and flag, and [docs/BENCH.md](docs/BENCH.md) documents them in detail.
- Corpus suites, licenses and checksums: [docs/CORPUS.md](docs/CORPUS.md).

## Showcase site

The showcase at https://kyza.github.io/blxl/ is a static page generated by `site.main`: plain HTML/CSS/JS driven by vendored VanJS 1.5.2 (one ES module, MIT, no transpiler), with the JPEG XL codec running in a Web Worker (`codec-worker.js` plus `codec.wasm`) so files never leave the browser. Drop a `.jxl` to get a preview and a PNG download, or drop a PNG/JPEG/WebP to get a lossless `.jxl`. It also has sample images, a before/after revealer, a live conversion gauge, converter flag selectors for the flags the wasm converter applies (defaulting to lossless `-d 0`), a GitHub issue report button when the parity gauge fails, searchable option suites for every `cjxl` and `djxl` option, benchmark tables with per-row winners, a corpus browser, and provenance and limits sections. The normative specification is [docs/SITE_SPEC.md](docs/SITE_SPEC.md).

```sh
export BLOOD_WASM_LD="$(rustc --print sysroot)/lib/rustlib/x86_64-unknown-linux-gnu/bin/gcc-ld/wasm-ld"
blood build jxl_wasm.root --target wasm32-unknown-unknown --emit cdylib -o ./bin/codec.wasm
blood run site.main -- --codec ./bin/codec.wasm --out site/dist
# dev server with hot reload (preserves scroll position)
blood run site.serve -- --root site/dist --port 8765
```

Benchmark data is generated separately: `site.main` never runs benchmarks.

```sh
# export benchmark data for the showcase
./bin/bench --site-json site/bench.json --runs 20 --warmup 3 --threads both

# build the site
blood run site.main -- --codec ./bin/codec.wasm --out site/dist

# pick another benchmark export (default: site/bench.json)
blood run site.main -- --codec ./bin/codec.wasm --out site/dist --bench site/bench.json

# iterate on the served copy without rebuilding
# (run after site.main, which recreates site/dist)
./bin/bench --site-json site/dist/bench.json --runs 20 --warmup 3 --threads both
```

- A missing bench file prints `note: bench data not found at <file>; site will show benchmark data unavailable`, still exits 0, and the page shows its `benchmark data unavailable` state.
- `site.main` writes `index.html`, `style.css`, `site.js`, `codec-worker.js`, the vendored VanJS module, `codec.wasm`, the sample files with their native reference decodes, `corpus.json` and the corpus images when `testdata/corpus` is present.
- Deployment details: [docs/DEPLOY.md](docs/DEPLOY.md).

## Library

The `jxl` package is the codec library. Decode a bare codestream or container, encode lossless modular or tiny VarDCT:

```blood
namespace example

pub fn decode_f32(raw: [u8]) -> Vec<f32> needs { std.tasks.Tasks } fails { jxl.Error } {
    let file: jxl.File = jxl.parse_jxl_file(raw)?
    let img: jxl.DecodedImageF32 = provide { std.tasks.Tasks = std.tasks.PoolTasks } {
        jxl.decode_codestream_f32(file.codestream.view_of())?
    }
    img.data
}

pub fn decode_u8(raw: [u8]) -> jxl.DecodedImage needs { std.tasks.Tasks } fails { jxl.Error } {
    provide { std.tasks.Tasks = std.tasks.PoolTasks } {
        jxl.decode_codestream(raw)?
    }
}

pub fn encode_lossless(width: u64, height: u64, rgb: [u8]) -> Vec<u8> needs { std.tasks.Tasks } fails { jxl.Error } {
    jxl.encode_modular_lossless(width, height, 3, rgb)?
}

pub fn encode_tiny(width: u64, height: u64, rgb: [f32], distance: f32) -> Vec<u8> needs { std.tasks.Tasks } fails { jxl.Error } {
    jxl.encode_tiny_f32(width, height, rgb, distance)?
}
```

- `jxl.parse_jxl_file(data)` splits a file into its `codestream` and metadata boxes.
- `jxl.decode_codestream(data)` returns `jxl.DecodedImage` (interleaved 8-bit samples); `jxl.decode_codestream_f32(data)` returns `jxl.DecodedImageF32` (float samples, frame-major for multi-frame images).
- `jxl.decode_codestream_f32_with_options(data, jxl.DecodeOptions { ... })` covers `unpremultiply_alpha`, `num_threads` and `downsampling_shift`.
- `jxl.encode_modular_lossless(width, height, channels, samples)` encodes interleaved 8-bit samples. `encode_modular_lossless_samples` takes `[u32]` samples plus `bits_per_sample` (1 to 16); `encode_modular_lossless_container`, `encode_modular_lossless_options` and `encode_modular_lossless_with_boxes` cover containers, squeeze and ICC/Exif/XMP metadata boxes.
- `jxl.encode_tiny_f32(width, height, rgb, distance)` encodes linear sRGB float samples as a VarDCT codestream; `encode_tiny_alpha_f32`, `encode_tiny_rgba_f32` and `encode_tiny_animation_f32` add f32 alpha and animation (`TinyAnimationFrame`).
- `jxl.Encoder` (`jxl/api/encoder.blood`) is the stateful library API: `Encoder.new()` with `EncoderBasicInfo` (`set_basic_info`/`basic_info`), per-frame `EncoderFrameSettings` (defaults `distance = 1.0`, `lossless = false`, `effort = 7`, `container = true`), metadata boxes (`add_box`/`add_metadata`), stats (`collect_stats`/`stats`), `add_frame_u8`/`add_frame_f32`, `close_input`, `process_output` and `process_output_with_callback` (row callback), and `reset`. It encodes single-frame RGB/RGBA through the modular lossless or VarDCT sRGB/f32 paths.
- `jxl.wrap_jxl_container(codestream)` wraps a bare codestream in an ISOBMFF container.

## Accuracy and status

- `blood check`, `blood test`, `bandage` and `blood lint` pass.
- All of the jxl-rs test corpus decodes with matching shapes and matches libjxl `djxl` within the reference tolerance.
- All of the official libjxl/conformance inputs and all of the `conformance_test_images` files decode.
- The official conformance report has passes, failures and skips. The failures come from its 8-bit `ref.png` references, and libjxl `djxl` gets the same failures.
- Modular lossless roundtrip is exact: our encoder output decodes pixel-for-pixel with `blxl`, `jxl_cli` and `djxl`.
- Encoder output is not byte-identical to `cjxl`; the standard does not specify an encoding process.
- The per-file parity map is in [docs/PORT_MAP.md](docs/PORT_MAP.md) and the full status list is in [docs/CHECKLIST.md](docs/CHECKLIST.md).

## Technical reference

### Requirements

- Blood 0.0.25 (`workspace.blood` pins `toolchain: "0.0.25"`).
- Clang 16 or newer.
- `wasm-ld` for the WebAssembly build (export `BLOOD_WASM_LD`).
- [hyperfine](https://github.com/sharkdp/hyperfine) for benchmarks. Optional reference tools (`djxl`, `cjxl`, `jxl_cli`, reference `jxltran` and `cjxl_tiny`) are resolved from default paths or `PATH` and skipped with a note when absent.

### Process execution and native code

`bench` starts `hyperfine` (version probe and benchmark runs), the reference binaries `djxl`, `jxl_cli`, `cjxl`, `cjxl_tiny` and `jxltran` (from fixed defaults, `PATH`, or local CLI flags), `env` to run its own corpus sweep child process, `sysctl` on macOS for host CPU info, and `bash <conformance-dir>/scripts/download_and_symlink_using_curl.sh` when the conformance corpus is missing. Arguments come only from local CLI options and constants, never from network content or untrusted text.

`tools` (`jxl_tools corpus fetch` and `corpus verify`) starts `curl` for the pinned URLs in tracked `testdata/corpus.json` and `tar -xzf` on the downloaded archive, verifying the archive's SHA-256 before extraction. `jxl_tools compare` also starts `djxl` (default `djxl`, or `--djxl PATH`) to decode the reference pixels.

Test code may start `/usr/sbin/djxl` when present for reference comparisons.

Native boundary: `jxl/native/quant_bias.c` (dequant bias, XYB→RGB interleave, Gaborish, EPF) and `jxl/native/brotli_shim.c` (Brotli compression for metadata boxes via system libbrotlienc on native targets, wasm stub) are compiled and statically linked for speed and precision; `blxl/native/jpeg_decode.c` (declared in `blxl/package.blood`, links system libjpeg on native targets with `#ifdef __wasm__` stubs, exposed as `JpegFallback`/`JpegFallbackLive` in `blxl/jpeg_native.blood`) is the JPEG input fallback. `jxl/package.blood` is the exact symbol allowlist and `jxl_wasm/package.blood` lists only the wasm `@export` ABI names; `allow_ffi: true` on workspace dependencies is required to reach `jxl`'s native kernels. `jxl/color/icc_encode.blood` and `tools/main.blood` use `std.crypto` only for non-security checksums of public data: the ICC profile ID (MD5) and SHA-256 verification of pinned public corpus archives. Per the scanner's own note, public-file checksums are lower risk, and we intentionally do not reimplement crypto.

### Specification

- ISO/IEC 18181-1:2024 - Part 1: Core coding system
- ISO/IEC 18181-2:2026 - Part 2: File format
- ISO/IEC 18181-3:2025 - Part 3: Conformance testing
- ISO/IEC 18181-4:2022 - Part 4: Reference software

The free 2019 Committee Draft of Part 1 (arXiv 1908.03565) predates the final bitstream; the implementation follows the final standard.

### Benchmark modes

`bench` compares `blxl` with the reference implementations (libjxl 0.13.0 `djxl`, `cjxl` and `jxltran`, libjxl-tiny `cjxl_tiny` and jxl-rs `jxl_cli`) through hyperfine, and measures binary sizes and conformance. Every decoder runs as a whole process reading the same input file and writing its own output, so process startup and file I/O are included for every tool.

| Mode | Purpose |
|---|---|
| `bench FILE.jxl` | Hyperfine decode comparison across the decoders, threads `1` and/or `max` |
| `bench --encode FILE` | Hyperfine encode comparison: `./bin/cjxl`, libjxl `cjxl` |
| `bench --corpus [DIR]` | In-process blxl-only decode timing of every `.jxl` file |
| `bench --sizes` | Binary size table and totals against the references |
| `bench --conformance [DIR]` | Official conformance report against `ref.png` |
| `bench --tiny [PFM]` | `./bin/cjxl_tiny` vs the reference `cjxl_tiny` |
| `bench --transcode FILE` | `./bin/jxltran` vs the reference `jxltran` |
| `bench --site-json OUT` | Write the showcase site's `bench.json` export |
| `bench --all` | One-command suite: auto-fetch corpus, then decode, corpus, encode, sizes, conformance, tiny and transcode |

Defaults, flags, output shapes and JSON schemas are in [docs/BENCH.md](docs/BENCH.md).

### Documentation

- [docs/BENCH.md](docs/BENCH.md) - benchmark harness modes, flags and output
- [docs/CHECKLIST.md](docs/CHECKLIST.md) - full deliverable list, status and known gaps
- [docs/SITE_SPEC.md](docs/SITE_SPEC.md) - normative showcase site specification
- [docs/PORT_MAP.md](docs/PORT_MAP.md) - file-by-file map of what is ported from where
- [docs/CORPUS.md](docs/CORPUS.md) - corpus suites, cache layout, licenses and checksums
- [docs/DEPLOY.md](docs/DEPLOY.md) - showcase site deploy workflow
- [NOTICE.md](NOTICE.md) and `licenses/` - provenance and full license texts

### Known gaps and roadmap

- VarDCT lossy encoding uses the libjxl-tiny-derived encoder: it does not match libjxl's full VarDCT quality decisions, but native `cjxl` supports VarDCT alpha (modular extra channel), Gray/Gray+alpha, resampling, loop filter options, intensity target, effort-driven CfL/AQ and AC strategy search across the DCT8/16/32 family (DCT8, DCT16x8, DCT8x16, DCT16x16, DCT32x16, DCT16x32, DCT32x32, enabled at effort >= 5; `VardctOptions.ac_strategy = 0` forces DCT8). The wasm showcase converter encodes RGBA VarDCT alpha as a lossless modular extra channel and forwards the single-output cjxl options supported by `jxl_wasm/main.blood` (see its header); multi-output and metadata flags remain ignored.
- General CMS/ICC colour transforms and `--display_nits` tone mapping are implemented (matrix/TRC ICC profiles, plus LUT-based ICC profiles `mft1`/`mft2`/`mft3`/`mAB`/`mBA` in `A2B0`/`B2A0` with `XYZ`/`Lab` PCS, and CMYK with `ExtraChannel.Black`, are converted). JPEG pixel output (`-j`/`--pixels_to_jpeg`, `-q`/`--jpeg_quality`, `.jpg`/`.jpeg`, `--output_format=jpg|jpeg`) and lossless JPEG reconstruction from `jbrd` (`-J`/`--reconstruct_jpeg` or the default `.jpg`/`.jpeg`/`--output_format=jpg|jpeg` attempt) are implemented; reconstruction is byte-identical to libjxl `djxl` on the corpus `jbrd` files, and files without `jbrd` keep the fallback warning. Encoder-side lossless JPEG transcode (baseline and progressive JPEG plus `jbrd` generation) is implemented in pure Blood for the supported JPEG classes; unsupported classes fall back to pixel encoding as described in the encoder section and [docs/CHECKLIST.md](docs/CHECKLIST.md). OpenEXR 2.0 scanline output (`.exr`, `--output_format=exr`, HALF `B,G,R`/`A,B,G,R`, `NO_COMPRESSION`, chromaticities/whiteLuminance header attributes, forced linear `RGB_D65_SRG_Rel_Lin` with `Warning: colorspace ignored for EXR output` on conflicting `--color_space`, RGB premultiplied for unassociated alpha) is implemented in pure Blood (`blxl/exr.blood`). The incremental/streaming decoder API is implemented with a documented event subset (including JPEG reconstruction, box events/getters, frame progression, and opt-in output-buffer statuses `NeedPreviewOutBuffer`, `NeedImageOutBuffer`, `BoxNeedMoreOutput`, `JpegNeedMoreOutput` via `Decoder.use_output_buffers(true)` with `set_*_buffer`/`get_*_buffer`), and the remaining parsed-only `djxl` flags are listed in [docs/CHECKLIST.md](docs/CHECKLIST.md).
- `bench --conformance` compares against 8-bit `ref.png` references, and libjxl `djxl` gets the same failures.
- Blood 0.0.25 has no per-architecture conditional compilation (`@cfg`/`target_arch`) for pure-Blood code. The dequant bias, XYB→RGB interleave, Gaborish and EPF kernels now live in a native C helper (`jxl/native/quant_bias.c`), compiled per target and statically linked (x86-64 AVX2/FMA + runtime AVX-512F dispatch, aarch64 NEON for XYB, scalar fallback); pure-Blood `jxl/vardct/approx_rcp.blood` remains for tests and fallback, and wasm FMA parity still uses software `fmaf`.
- The full list is in [docs/CHECKLIST.md](docs/CHECKLIST.md).

### License and provenance

- BSD-3-Clause. This is a Blood port of **libjxl** (<https://github.com/libjxl/libjxl>) and **jxl-rs** (<https://github.com/libjxl/jxl-rs>), both copyright the JPEG XL Project Authors, with the Additional IP Rights Grant (Patents) in their `PATENTS` files.
- Full texts: `licenses/libjxl-LICENSE.txt`, `licenses/libjxl-PATENTS.txt`, `licenses/jxl-rs-LICENSE.txt` and `licenses/jxl-rs-PATENTS.txt`. See [NOTICE.md](NOTICE.md).
- Every ported Blood file names its source file and the BSD-3-Clause license of the JPEG XL Project.
- Two native C helpers are declared via Blood `ffi`/`Link.c_sources` in `jxl/package.blood` and compiled by Clang and statically linked into every binary and wasm module: `jxl/native/quant_bias.c` (dequant bias (`blxl_adjust_quant_bias8`, `blxl_quant_bias_platform`), XYB→RGB interleave (`blxl_xyb_interleave`), Gaborish band/plane (`blxl_gaborish_band`, `blxl_gaborish_plane_inplace`) and EPF band (`blxl_epf_band`); AVX2/FMA + runtime AVX-512F dispatch on x86-64, aarch64 NEON for XYB, scalar fallback), ported from libjxl/Highway (dequant bias) and jxl-rs (XYB→RGB, Gaborish, EPF) (BSD-3-Clause, Copyright (c) the JPEG XL Project Authors); and `jxl/native/brotli_shim.c` (Brotli compression for `cjxl --compress_boxes` and `jxltran --brob=compress`, linking system libbrotlienc on native targets with a `#ifdef __wasm__` stub). The `blxl` package declares `blxl/native/jpeg_decode.c` (`blxl/package.blood`, system libjpeg on native targets with `#ifdef __wasm__` stubs): the native libjpeg JPEG input fallback used by `blxl/input.blood` when Blood `pkg/image` rejects a stream.
- The Blood tool itself (<https://github.com/anomalyco/blood>) and its `pkg/image` package are MIT licensed, Copyright (c) 2026 Anomaly.
