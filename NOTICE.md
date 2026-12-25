# blxl — JPEG XL in Blood

`blxl` is a Blood implementation of JPEG XL (ISO/IEC 18181): the core codec library,
the `blxl`/`cjxl`/`djxl` command line tools, a WebAssembly converter and a showcase site.

## Provenance and license

This project is a Blood port of two BSD-3-Clause reference implementations of JPEG XL:

- **libjxl** — https://github.com/libjxl/libjxl (C++ reference encoder and decoder)
- **jxl-rs** — https://github.com/libjxl/jxl-rs (Rust decoder)

Both are licensed as follows:

    Copyright (c) the JPEG XL Project Authors. All rights reserved.

    Redistribution and use in source and binary forms, with or without
    modification, are permitted provided that the following conditions are met:
    ...

The full license text is in `licenses/libjxl-LICENSE.txt` and `licenses/jxl-rs-LICENSE.txt`;
the patent grant (`PATENTS`) is in `licenses/libjxl-PATENTS.txt` and
`licenses/jxl-rs-PATENTS.txt`.

Every ported file names its source file and the BSD-3-Clause license of the JPEG XL Project.

The Blood tool itself (https://github.com/anomalyco/blood) and its `pkg/image` package are MIT
licensed, Copyright (c) 2026 Anomaly.

## Build and test

Run from the workspace root:

```sh
blood check                     # type check every member
blood test                      # run all tests
blood build blxl.main -o ./blxl
```

The workspace pins `toolchain: "0.0.23"` in `workspace.blood`.
