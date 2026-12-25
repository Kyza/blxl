# Building and deploying the showcase site

The showcase site is a plain HTML/CSS/JS page driven by the vendored single-file **VanJS
1.5.2** library (`site/vendor/van-1.5.2.js`, MIT, no transpiler, no npm install). The
JPEG XL converter runs in a Web Worker (`site/codec-worker.js`) over a separate
`codec.wasm` built from `jxl_wasm/`; no codec work runs on the UI thread. There is no UI
wasm and no canvas-based UI. `site/main.blood` is the Blood generator that copies the
static assets, the vendored library, the worker, the codec wasm and the bundled samples
into `site/dist/`. The normative site specification is [SITE_SPEC.md](SITE_SPEC.md).

## Package layout

| Path | Role |
|---|---|
| `site/` (package `site`) | Generator (`main.blood`, entry `site.main`), static page (`index.html`, `style.css`, `site.js`), worker (`codec-worker.js`), vendored VanJS (`vendor/van-1.5.2.js`, `vendor/LICENSE`), Blood tests (`site_tests.blood`, `site_crip_tests.blood`) |
| `site/dist/` | Generated site (not committed) |

The package has no `ui` or `ui.web` dependency, so `blood test` and `blood run site.main`
need no external `pkg/ui` build workaround. `site/package.blood` adds crip v0.6.0 as a
`test_deps` dependency for fault-injection tests.

## Build locally

From the workspace root:

```sh
export BLOOD_WASM_LD="$(rustc --print sysroot)/lib/rustlib/x86_64-unknown-linux-gnu/bin/gcc-ld/wasm-ld"
blood build jxl_wasm.root --target wasm32-unknown-unknown --emit cdylib -o ./bin/codec.wasm
blood run site.main -- --codec ./bin/codec.wasm --out site/dist
```

`blood run site.main` with no arguments uses the same defaults (`bin/codec.wasm`,
`site/dist`). It writes `site/dist/` with:

- `index.html` — HTML shell with `<div id="app">`, the stylesheet link, the module script
  and the hidden `<input id="file" type="file"
  accept=".jxl,.png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp">`
- `style.css` — Blood-style dark theme (`#111113` bg, `#18181b` surface, `#27272a`
  border, `#f4f4f5` text, `#a1a1aa` muted, `#71717a` subtle, `#dc2626` accent),
  responsive layout and all component styles
- `site.js` — the VanJS app and main-thread glue: builds the DOM, handles the file picker,
  drag-and-drop, sample buttons, copy button and tabs, posts file bytes to the worker,
  turns returned samples/RGBA pixels into a PNG preview `<img>`/download blob, and updates
  the status and stats
- `codec-worker.js` — module Web Worker that lazily loads `codec.wasm`, decodes `.jxl`
  files with `blxl_decode`, browser-decodes PNG/JPEG/WebP with `createImageBitmap` +
  `OffscreenCanvas` and encodes with `blxl_encode`, and reports the codec-only `elapsedMs`
- `vendor/van-1.5.2.js` — vendored VanJS 1.5.2 (4,864 B, single ES module, zero
  dependencies)
- `vendor/LICENSE` — VanJS MIT license
- `codec.wasm` — the JPEG XL codec from `jxl_wasm` (exports `blxl_decode` / `blxl_encode`)
- `samples/` — `gradient_lossless.jxl` (159 B), `gradient_lossy.jxl` (458 B),
  `orientation2_flip_horizontal.jxl` (52 B), `has_permutation.jxl` (2295 B), copied from
  `testdata/`
- `.nojekyll`

Measured sizes (current build; `codec.wasm` is built from the current `jxl_wasm`):

| File | Bytes | Notes |
|---|---:|---|
| `index.html` | 561 | initial load |
| `style.css` | 17,886 | initial load |
| `site.js` | 38,674 | initial load |
| `vendor/van-1.5.2.js` | 4,864 | initial load |
| `codec-worker.js` | 7,942 | loaded only when a conversion starts |
| `codec.wasm` | 1,131,005 | loaded lazily by the worker on first conversion |

Initial page load (`index.html` + `style.css` + `site.js` + `vendor/van-1.5.2.js`) is
**61,985 B (60.5 KiB)**, well under the 150 KiB initial-load budget in SITE_SPEC.md §8.
`codec.wasm` is 1,131,005 B (~1.08 MiB), above the earlier 604,079 B / 800 KiB budget from
the old build; it is loaded lazily inside the worker and is not part of the initial page.
No `surface.wasm` is built or shipped.

Generator options: `blood run site.main -- --out DIR --codec FILE` (defaults: `site/dist`,
`bin/codec.wasm`). The generator clears the output directory and fails loudly (exit 1 with
an `error: ...` stderr line) if a source asset, sample, wasm or write fails.

## Verify locally

Serve `site/dist` with any static file server, e.g.:

```sh
cd site/dist && python3 -m http.server 8765 --bind 127.0.0.1
# open http://127.0.0.1:8765
```

The converter works as follows:

- `.jxl` input → file bytes are transferred to the codec worker → `blxl_decode` → decoded
  samples become a PNG preview `<img>` and a downloadable PNG.
- PNG/JPEG/WebP input → the worker browser-decodes the image and transfers RGBA pixels to
  `blxl_encode` → lossless `.jxl` download and an RGBA preview.
- There is no size limit in the converter: it accepts any image the browser can decode and
  the wasm memory can hold (this is a test to see how far the codec can be pushed). The only
  bound is available browser/wasm memory.
- `converting…` is shown while the worker runs; the reported `Time` measures only the final
  wasm `blxl_decode` / `blxl_encode` call inside the worker (excluding file read, transfer,
  image decode, memory copies, canvas, PNG encoding, Blob/URL and UI work).

The wasm ABI is documented at the top of `jxl_wasm/main.blood`.

## Tests

`site/site_tests.blood` checks the static assets: the HTML shell, Blood palette, VanJS usage,
worker-only codec calls, timing placement, absence of size-limit strings, the vendored
library and the generator's file contract. `site/site_crip_tests.blood` uses crip v0.6.0 to
fault-inject the generator over `std.sys.MemFs` (`Foe.Fs` and `Foe.Stdio`), asserting no
trap, correct outputs on success and a clean error code on failure. crip runs on the native
engine (default, not `--engine vm` / `--fuzz`).

Run the full suite with:

```sh
BLOOD_NO_VERDICT_CACHE=1 blood test
# ok listed=0 picked=346 executed=346 passed=346 failed=0 skipped=0 refused=0
```

## GitHub Actions: automatic rebuild and Pages deploy

`.github/workflows/site.yml` rebuilds the site automatically:

- **Triggers:** pushes to `trunk` touching `site/**`, `jxl/**`, `jxl_wasm/**`,
  `testdata/**`, `workspace.blood`, `package.lock` or `.github/workflows/site.yml`, plus
  `workflow_dispatch`.
- **build job:** installs Blood 0.0.22 with `tools/install/install.sh --version 0.0.22`,
  installs `clang` + `lld`, sets `BLOOD_WASM_LD=/usr/bin/wasm-ld`, builds
  `./bin/codec.wasm` (`blood build jxl_wasm.root ...`), runs
  `blood run site.main -- --codec ./bin/codec.wasm --out site/dist`, then uploads:
  - the `site-dist` artifact (`actions/upload-artifact@v4`) containing the rebuilt
    `site/dist/` — available even when Pages is not enabled;
  - the GitHub Pages artifact (`actions/upload-pages-artifact@v3`) for `site/dist`.
- **deploy job:** only on pushes to `trunk` when the repository is public
  (`if: github.event_name == 'push' && github.ref == 'refs/heads/trunk' &&
  github.event.repository.private == false`), runs `actions/configure-pages@v5` and
  `actions/deploy-pages@v4` in the `github-pages` environment.

**The repository is intentionally private and there is no deploy until it becomes public.**
While private, the deploy job is skipped; the build job still runs on every `trunk` push and
uploads the `site-dist` artifact. Once the repository is public, Pages must be enabled in the
repository Settings → Pages → Build and deployment → Source as **GitHub Actions**. The
workflow does not pass `enablement: true` to `actions/configure-pages`, because `GITHUB_TOKEN`
cannot create/enable a Pages site (that input needs a PAT/App token and fails with `Create
Pages site failed`). If Pages is not enabled, the **build job and the `site-dist` artifact
still succeed** and only the **deploy job fails**.

The old manual `gh-pages` flow is no longer needed: GitHub Pages now deploys the
`upload-pages-artifact` output via `actions/deploy-pages`.
