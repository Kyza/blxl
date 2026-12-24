# blxl agent notes

Blood 0.0.22 workspace implementing JPEG XL (ISO/IEC 18181).

## Layout

- `jxl/` — core codec library (namespace `jxl`): decoder and encoder.
- `blxl/` — command line tools: `blxl` (combined), `cjxl` (encoder), `djxl` (decoder).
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
- No FFI, no `unsafe` (Blood has none).
