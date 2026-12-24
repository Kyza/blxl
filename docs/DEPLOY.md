# Building and deploying the showcase site

The showcase site is a Blood native UI app: the page is drawn with `pkg/ui` widgets in
`site/ui/app.blood`, compiled to `wasm32-unknown-unknown` and hosted by the `pkg/ui/web`
browser JS host (`ui.web.Surface`). The JPEG XL converter runs in a Web Worker
(`codec-worker.js`) over a separate `codec.wasm` built from `jxl_wasm/`; no codec work runs
on the UI thread. `site/main.blood` is the Blood generator that copies the wasm files, the
browser host, the shaders, the worker, the glue and the bundled samples into `site/dist/`.
The normative site specification is [SITE_SPEC.md](SITE_SPEC.md).

## Package layout

| Path | Role |
|---|---|
| `site/` (package `site`) | Pure `Model` + text helpers (`model.blood`), tests (`site_tests.blood`), generator (`main.blood`, entry `site.main`) |
| `site/ui/` (package `site.ui`) | Blood native UI page (`app.blood`) and wasm exports (`frame.blood`) over `pkg/ui` + `ui.web` |

`site` does not depend on `pkg/ui`, so `blood test` and `blood run site.main` work on Linux
without the external-`pkg/ui` `BLOOD_CC` workaround; the wasm UI lives in `site/ui`
(the split allowed by SITE_SPEC.md section 6.3).

## Build locally

From the workspace root:

```sh
export BLOOD_WASM_LD="$(rustc --print sysroot)/lib/rustlib/x86_64-unknown-linux-gnu/bin/gcc-ld/wasm-ld"
blood build jxl_wasm.root --target wasm32-unknown-unknown --emit cdylib -o ./bin/codec.wasm
blood build site.ui --target wasm32-unknown-unknown --emit cdylib -o ./bin/surface.wasm
blood run site.main -- --wasm ./bin/surface.wasm --codec ./bin/codec.wasm --out site/dist
```

`blood run site.main` with no arguments uses the same defaults (`bin/surface.wasm`,
`bin/codec.wasm`, `site/dist`). It writes `site/dist/` with:

- `index.html` — minimal bootstrap (`#surface` with `#back`, `#labels`, `#access`, hidden
  `<input id="file" type="file" accept=".jxl,.png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp">`,
  preview canvas `#preview`, hidden download anchor `#download`)
- `surface.wasm` — the Blood UI app (`site.ui`)
- `codec.wasm` — the JPEG XL codec (`jxl_wasm`, exports `blxl_decode` / `blxl_encode`)
- `codec-worker.js` — module Web Worker that loads `codec.wasm`, decodes `.jxl` files with
  `blxl_decode`, browser-decodes PNG/JPEG/WebP with `createImageBitmap` + `OffscreenCanvas`
  and encodes with `blxl_encode`, and reports the codec-only `elapsedMs`
- `site.js` — glue: file picker / drag-and-drop, worker requests, preview canvas,
  download blob, bundled samples, copy commands, and the `site_set_result` /
  `site_take_action` bridge into the Blood UI model
- `host.js`, `window.js`, `render.js`, `editor.js`, `trap.js`, `abi.js` — copied from the
  fetched `ui.web` package under `.blood/pkgs/` (the generator finds it by reading each
  `package.blood` for `name: "ui.web"`); `host.js`/`window.js` get small documented patches
  so `site.js` can reach the wasm instance and request a repaint
- `ui.wgsl` — the `ui` shader include (`linux/shaders.wgsl.inc`)
- `samples/` — `gradient_lossless.jxl` (159 B), `gradient_lossy.jxl` (458 B),
  `orientation2_flip_horizontal.jxl` (52 B), `has_permutation.jxl` (2295 B), copied from
  `testdata/`
- `.nojekyll`

Measured sizes (current build, `surface.wasm` 904,517 B, `codec.wasm` 604,079 B):
initial `index.html` + `site.js` + copied UI JS + `ui.wgsl` is **171,907 B (167.9 KiB)**,
above the 150 KiB initial-load budget in SITE_SPEC.md §8. The overage comes from the copied
`pkg/ui/web` browser host (`abi.js`, `trap.js`, `host.js`, `window.js`, `render.js`,
`editor.js` = 122,845 B) plus `ui.wgsl` (34,210 B); these files cannot be trimmed without
patching the upstream host. `surface.wasm` is 904,517 B (≤ 1 MiB) and `codec.wasm` is
604,079 B (≤ 800 KiB).

Generator options: `blood run site.main -- --out DIR --wasm FILE --codec FILE`
(defaults: `site/dist`, `bin/surface.wasm`, `bin/codec.wasm`). The generator fails loudly if a
fetched host file, shader, sample, wasm or source file is missing.

## Verify locally

Serve `site/dist` with any static file server, e.g.:

```sh
cd site/dist && python3 -m http.server 8765 --bind 127.0.0.1
```

The page draws the whole showcase with Blood UI (`ui.Theme.dark()`, `ui.tokens`, `ui.kit`)
and runs the converter:

- `.jxl` input → file bytes are transferred to the codec worker → `blxl_decode` → decoded
  pixels are drawn to the preview canvas and downloadable as PNG.
- PNG/JPEG/WebP input → the worker browser-decodes the image and transfers RGBA pixels to
  `blxl_encode` → lossless `.jxl` download.
- There is no size limit in the converter: it accepts any image the browser can decode and
  the wasm memory can hold (this is a test to see how far the codec can be pushed). The
  only bound is available browser/wasm memory.
- `converting…` is shown while the worker runs; the reported `Time` measures only the final
  wasm `blxl_decode` / `blxl_encode` call inside the worker (excluding file read, transfer,
  image decode, memory copies, canvas, PNG encoding, Blob/URL and UI work).

The wasm ABI is documented at the top of `jxl_wasm/main.blood`.

## Tests

`site/site_tests.blood` covers the pure model and text helpers (`format_bytes`, `format_ms`,
`output_name`, status strings, `apply_result`). Run with `blood test` (or
`blood test site/site_tests.blood`).

## GitHub Actions: automatic rebuild and Pages deploy

`.github/workflows/site.yml` rebuilds the site automatically:

- **Triggers:** pushes to `trunk` touching `site/**`, `jxl/**`, `jxl_wasm/**`,
  `testdata/**`, `workspace.blood`, `package.lock` or `.github/workflows/site.yml`, plus
  `workflow_dispatch`.
- **build job:** installs Blood 0.0.22 with `tools/install/install.sh --version 0.0.22`,
  installs `clang` + `lld`, sets `BLOOD_WASM_LD=/usr/bin/wasm-ld`, builds
  `./bin/codec.wasm` (`blood build jxl_wasm.root ...`) and `./bin/surface.wasm`
  (`blood build site.ui ...`), runs
  `blood run site.main -- --wasm ./bin/surface.wasm --codec ./bin/codec.wasm --out site/dist`,
  then uploads:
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
