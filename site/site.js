// blxl showcase: plain HTML/DOM UI driven by the vendored VanJS 1.5.2 library.
// The JPEG XL codec runs in the codec Web Worker (`codec-worker.js`); this file only
// handles UI state, file input, previews, downloads and worker messages. See docs/SITE_SPEC.md.
import van from './vendor/van-1.5.2.js'

const { div, span, p, h1, a, button, img, pre, code, table, thead, tbody, tr, th, td, section, header, footer, aside, ul, ol, li } = van.tags
const svg = van.tags('http://www.w3.org/2000/svg')
const { state, derive } = van

const URL_BLXL = 'https://github.com/Kyza/blxl'
const URL_BLOOD = 'https://github.com/anomalyco/blood'
const URL_LIBJXL = 'https://github.com/libjxl/libjxl'
const URL_JXLRS = 'https://github.com/libjxl/jxl-rs'
const URL_ISO = 'https://www.iso.org/standard/85066.html'

const ABI_DECODE = 'blxl_' + 'decode'
const ABI_ENCODE = 'blxl_' + 'encode'

const COMMANDS = [
  'blood build jxl_wasm.root --target wasm32-unknown-unknown --emit cdylib -o ./bin/codec.wasm',
  'blood run site.main -- --codec ./bin/codec.wasm --out site/dist',
  'cd site/dist && python3 -m http.server 8765 --bind 127.0.0.1',
].join('\n')

const STATUS_IDLE = 'waiting for a file'
const STATUS_WORKING = 'converting…'
const STATUS_UNKNOWN = 'conversion failed'
const STATUS_CODEC_LOAD_FAILED = 'the codec failed to load'

const KIND_DECODED = 1
const KIND_ENCODED = 2

const EMPTY_PIXEL = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'

const SAMPLES = [
  { name: 'gradient_lossless.jxl', size: '159 B', note: 'modular' },
  { name: 'gradient_lossy.jxl', size: '458 B', note: 'VarDCT' },
  { name: 'orientation2_flip_horizontal.jxl', size: '52 B', note: 'orientation' },
  { name: 'has_permutation.jxl', size: '2295 B', note: '2143 × 1050' },
]

const CORPUS_DIFFS = [
  { file: 'candle.jxl', error: '0.00128174', samples: '602' },
  { file: 'tirr_photo.jxl', error: '0.00042462', samples: '18314' },
  { file: 'multiple_layers_noise_spline.jxl', error: '0.000348091', samples: '4458' },
  { file: 'conformance_test_images/bike.jxl', error: '0.000248387', samples: '3' },
  { file: 'conformance_test_images/bike_5.jxl', error: '0.000248387', samples: '3' },
  { file: 'conformance_test_images/animation_spline.jxl', error: '7.7337e-05', samples: '29' },
  { file: 'conformance_test_images/animation_spline_5.jxl', error: '7.7337e-05', samples: '29' },
]

const BENCHMARKS = [
  {
    file: 'zoltan_tasi_unsplash.jxl', meta: '896×1080, 20 groups',
    blxl: { ms: 84.2, text: '84.2 ms · 11.50 MP/s' },
    djxl: { ms: 29.7, text: '29.7 ms · 32.57 MP/s' },
    jxlrs: { ms: 13.4, text: '13.4 ms · 72.51 MP/s' },
  },
  {
    file: 'green_queen_vardct_e3.jxl', meta: '438×589, 6 groups',
    blxl: { ms: 61.7, text: '61.7 ms · 4.18 MP/s' },
    djxl: { ms: 14.9, text: '14.9 ms · 17.31 MP/s' },
    jxlrs: { ms: 7.4, text: '7.4 ms · 34.83 MP/s' },
  },
  {
    file: 'gradient_lossy.jxl', meta: '64×48',
    blxl: { ms: 10.2, text: '10.2 ms · 0.30 MP/s' },
    djxl: { ms: 7.9, text: '7.9 ms · 0.39 MP/s' },
    jxlrs: { ms: 2.9, text: '2.9 ms · 1.04 MP/s' },
  },
  {
    file: 'gradient_lossless.jxl', meta: '64×48',
    blxl: { ms: 0.40, text: '0.40 ms · 7.69 MP/s' },
    djxl: { ms: 4.6, text: '4.6 ms · 0.67 MP/s' },
    jxlrs: { ms: 2.3, text: '2.3 ms · 1.35 MP/s' },
  },
]

const DECODER_FEATURES = [
  ['entropy', 'hybrid uint, huffman, ANS, context maps, LZ77'],
  ['modular', 'MA tree, predictors, RCT, palette, squeeze, multi-group tiles'],
  ['VarDCT', 'IDCT 2–256, rDCT, AFV, Hornuss, dequant matrices, block context map, colour correlation, coefficient order, LF/HF metadata, LF groups, groups, adaptive LF smoothing'],
  ['render', 'gaborish, EPF, upsampling, chroma upsampling 4:2:0/4:2:2/4:4:0, YCbCr, XYB→RGB, dither, orientation'],
  ['features', 'patches, splines, blending, noise synthesis'],
  ['frames', 'multi-frame/animation coalescing, 4 reference slots, LF frames, preview frames, multi-pass progressive VarDCT'],
  ['channels', 'extra channels (alpha, spot colour), compressed ICC profile parsing, 16-bit/32-bit float bit depths, want_icc linear-sRGB output rule'],
  ['api', 'decode_codestream, decode_codestream_f32, parse_jxl_file'],
]

const ENCODER_FACTS = [
  'bit writer; gradient predictor; fixed canonical Huffman prefix codes; (4, 2, 0) hybrid uint',
  'group size 256 × 256 (group_size_shift=1), tested at 1500 × 1200',
  'YCoCg RCT (rct_type 6) for 3+ channels',
  'optional ISOBMFF container wrapping; cjxl --container=0/1',
  'not yet: VarDCT lossy encoding; palette/squeeze transforms; ANS entropy; better predictor/tree selection; container metadata boxes (ICC/Exif/XMP); 16-bit PNG input (16-bit PNM works)',
]

const LIMITATIONS = [
  ['encoder', 'VarDCT lossy encoding is not implemented; cjxl -d > 0 warns and writes lossless modular; cjxl option semantics (-e, --progressive_*, --resampling, --lossless_jpeg, --modular, --effort, …) are parsed and ignored; no palette/squeeze transforms, no ANS entropy, no container metadata boxes (ICC/Exif/XMP), no 16-bit PNG input.'],
  ['decoder', '7 of 120 corpus files differ from djxl by more than 6.1e-5 (max 0.00128); conformance images 34/38 within 6.1e-5; not yet: frame name/duration metadata, premultiplied alpha, general CMS/ICC transforms, JPEG reconstruction, output downsampling, incremental decoder API, official conformance suite.'],
  ['cli', 'flags parsed but ignored: --preview_out, --orig_icc_out, --downsampling, --num_threads, --alpha_blend, --background, --output_extra_channels, --output_frames, --allow_partial_files, --print_read_bytes.'],
  ['performance', 'scalar single-threaded decoder, no SIMD; benchmark numbers in this page are pre-optimization.'],
  ['site', 'no size limits are imposed by the page: the converter accepts any image the browser can decode and the wasm memory can hold (this is a test — to see how far the codec can be pushed); preview size is bounded by browser memory; the site is rebuilt automatically by the .github/workflows/site.yml GitHub Action on every push to trunk (GitHub Pages deploy runs only once the repository is public).'],
]

const ROADMAP = [
  'optimize the decoder: parallelise independent groups/LF groups, SIMD hot loops, remove LoopTrap checks from hot loops (25 findings), cut allocation churn (169.4k heap allocs, 81.0k buffer copies per 1 MP decode); re-run ./bin/bench and record new numbers.',
  'VarDCT lossy encoder.',
  'encoder features: palette/squeeze, ANS entropy, metadata boxes, 16-bit PNG input.',
  'remaining decoder items: frame metadata, premultiplied alpha, CMS/ICC transforms, JPEG reconstruction, downsampling, incremental API, official conformance suite, 7 differing files.',
]

const GATES_OUTCOMES = [
  'blood check → ok: check',
  'blood test → picked=346 executed=346 passed=346 failed=0 (fresh run with BLOOD_NO_VERDICT_CACHE=1)',
  'bandage → no findings in 102 files (1.8% duplicated, 24 suppressed)',
  'blood lint jxl blxl djxl cjxl tools jxl_wasm site bench → ok: 0 lint findings',
]

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

const ui = {
  status: state(STATUS_IDLE),
  statusError: state(false),
  file: state('—'),
  input: state('—'),
  output: state('—'),
  time: state('—'),
  hasResult: state(false),
  previewUrl: state(EMPTY_PIXEL),
  previewDims: state(''),
  previewSmall: state(false),
  downloadUrl: state(''),
  downloadName: state(''),
  tab: state(0),
  dragging: state(false),
  copied: state(false),
}

const statusClass = derive(() => {
  if (ui.statusError.val) return 'status-line error'
  if (ui.status.val === STATUS_WORKING) return 'status-line working'
  return 'status-line'
})

const previewClass = derive(() => {
  let cls = 'preview-img'
  if (ui.previewUrl.val !== EMPTY_PIXEL) cls += ' has-image'
  if (ui.previewSmall.val) cls += ' small'
  return cls
})
const dropClass = derive(() => ui.dragging.val ? 'dropzone dragging' : 'dropzone')

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

class KnownError extends Error {}

function formatBytes(n) {
  if (n < 1024) return `${n} B`
  if (n < 1048576) {
    const tenths = Math.floor((n * 10 + 512) / 1024)
    return `${Math.floor(tenths / 10)}.${tenths % 10} KB`
  }
  const hundredths = Math.floor((n * 100 + 524288) / 1048576)
  const frac = hundredths % 100
  return `${Math.floor(hundredths / 100)}.${String(frac).padStart(2, '0')} MB`
}

function formatMs(tenths) {
  return `${Math.floor(tenths / 10)}.${tenths % 10} ms`
}

function outputName(fileName, decoded) {
  const ext = decoded ? '.png' : '.jxl'
  const dot = fileName.lastIndexOf('.')
  return (dot < 0 ? fileName : fileName.slice(0, dot)) + ext
}

function statusDecoded(width, height, channels) {
  return `decoded ${width} × ${height} (${channels} channels)`
}

function statusEncoded(width, height) {
  return `encoded ${width} × ${height} lossless`
}

function uploadIcon() {
  return div({ class: 'dropzone-icon' },
    svg.svg({
      width: '22', height: '22', viewBox: '0 0 24 24', fill: 'none',
      stroke: 'currentColor', 'stroke-width': '1.6',
      'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true',
    },
      svg.path({ d: 'M12 16V4' }),
      svg.path({ d: 'M7 9l5-5 5 5' }),
      svg.path({ d: 'M4 20h16' }),
    ))
}

function codePanel(title, lines) {
  return div({ class: 'code-panel' },
    title ? span({ class: 'code-title' }, title) : '',
    pre({ class: 'code' }, code(lines.join('\n'))),
  )
}

function linkButton(label, href, cls = 'btn ghost sm') {
  return a({ class: cls, href, target: '_blank', rel: 'noopener' }, label)
}

function rail(label, explanation, instruction = '') {
  return aside({ class: 'rail' },
    div({ class: 'rail-label' }, label),
    p({ class: 'rail-exp' }, explanation),
    instruction ? p({ class: 'rail-instr' }, instruction) : '',
  )
}

function band(id, label, explanation, instruction, ...body) {
  return section({ class: 'band', id },
    div({ class: 'wrap band-grid' },
      rail(label, explanation, instruction),
      div({ class: 'body' }, ...body),
    ))
}

function statTile(key, value, extra = '') {
  return div({ class: 'stat' },
    span({ class: 'stat-key' }, key),
    span({ class: `stat-value ${extra}` }, value),
  )
}

// ---------------------------------------------------------------------------
// Hero
// ---------------------------------------------------------------------------

async function copyCommands() {
  try {
    if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error('clipboard unavailable')
    await navigator.clipboard.writeText(COMMANDS)
    ui.copied.val = true
    setTimeout(() => { ui.copied.val = false }, 1500)
  } catch {
    ui.copied.val = false
  }
}

function hero() {
  return header({ class: 'hero' },
    div({ class: 'wrap' },
      div({ class: 'hero-inner' },
        div({ class: 'hero-copy' },
          div({ class: 'eyebrow' }, span({ class: 'dot' }), 'ISO/IEC 18181 · JPEG XL'),
          h1({ class: 'wordmark' }, 'blxl'),
          p({ class: 'pitch' }, 'a JPEG XL codec written in Blood.'),
          p({ class: 'sub' }, 'decode and encode JPEG XL locally in your browser. the codec runs in WebAssembly on your machine; nothing is uploaded.'),
          div({ class: 'badges' },
            span({ class: 'badge accent' }, 'pre-alpha'),
            span({ class: 'badge' }, 'decoder: full feature set'),
            span({ class: 'badge warn' }, 'encoder: lossless modular only'),
            span({ class: 'badge blood' }, 'Blood 0.0.22'),
          ),
        ),
        div({ class: 'hero-card' },
          div({ class: 'hero-card-head' }, span('JPEG XL'), span('codec pipeline')),
          div({ class: 'pipeline' },
            div({ class: 'pipe-node' }, '.jxl', span('input')),
            div({ class: 'pipe-arrow' }, '→'),
            div({ class: 'pipe-node accent' }, 'codec.wasm', span('worker')),
            div({ class: 'pipe-arrow' }, '→'),
            div({ class: 'pipe-node' }, '.png · .jxl', span('output')),
          ),
          div({ class: 'hero-card-foot' }, 'no upload · no server · no size limit'),
        ),
      ),
      div({ class: 'hero-stats' },
        statTile('decoded', '120 / 120'),
        statTile('within 6.1e-5', '113 / 120'),
        statTile('conformance decoded', '38 / 38'),
        statTile('conformance match', '34 / 38'),
      ),
      p({ class: 'caveat' }, 'the decoder follows ISO/IEC 18181 and is checked against libjxl v0.13.0 djxl. the encoder writes lossless modular codestreams only; VarDCT lossy encoding is not implemented yet.'),
      div({ class: 'build-panel' },
        div({ class: 'build-title' },
          span({ class: 'code-title' }, 'build and run'),
          button({ type: 'button', class: 'btn sm', onclick: copyCommands }, () => ui.copied.val ? 'Copied' : 'Copy Commands'),
        ),
        pre({ class: 'code' }, code(COMMANDS)),
        div({ class: 'actions' },
          linkButton('github.com/Kyza/blxl', URL_BLXL),
          linkButton('specification', URL_ISO),
        ),
      ),
    ),
  )
}

// ---------------------------------------------------------------------------
// Converter
// ---------------------------------------------------------------------------

function sampleButton(sample) {
  return button({
    type: 'button',
    class: 'sample-btn',
    title: `try ${sample.name} (${sample.note})`,
    onclick: () => runSample(sample.name),
  }, sample.name, span({ class: 'size' }, sample.size))
}

function converterBand() {
  const previewMeta = () => ui.previewDims.val
    ? div({ class: 'preview-meta' },
        span('Image preview'),
        span(ui.previewDims.val),
      )
    : ''

  return band(
    'converter',
    'CONVERTER',
    'decode .jxl → png preview, or encode png / jpeg / webp → lossless .jxl. runs in a web worker; the page stays responsive.',
    'choose a file, drop one anywhere, or try a sample.',
    div({ class: 'converter-top' },
      div({ class: 'converter-left' },
        div({
          id: 'dropzone',
          class: dropClass,
          ondragover: (e) => { e.preventDefault() },
        },
          uploadIcon(),
          div({ class: 'dropzone-title' }, 'drop a .jxl, png, jpeg or webp here'),
          div({ class: 'dropzone-sub' }, 'the codec runs in a web worker. nothing leaves your machine.'),
          button({
            type: 'button',
            class: 'btn primary lg',
            onclick: () => document.getElementById('file').click(),
          }, 'Choose File'),
        ),
      ),
      div({ class: 'preview-panel' },
        div({ class: 'preview-frame' },
          img({
            id: 'preview',
            class: previewClass,
            src: ui.previewUrl,
            alt: 'Image preview',
          }),
          () => ui.previewUrl.val === EMPTY_PIXEL
            ? div({ class: 'preview-empty' },
                div({ class: 'preview-empty-title' }, 'Image preview'),
                div({ class: 'preview-empty-sub' }, 'choose a file to preview it here.'),
              )
            : '',
        ),
        previewMeta(),
      ),
    ),
    div({ class: 'samples' },
      span({ class: 'mini-label' }, 'try a sample:'),
      div({ class: 'sample-row' }, ...SAMPLES.map(sampleButton)),
    ),
    div({ id: 'status', class: statusClass, role: 'status', 'aria-live': 'polite' },
      span({ class: 'dot' }),
      span(ui.status),
    ),
    div({ id: 'converter-stats', class: 'stat-grid' },
      statTile('File', ui.file),
      statTile('Input', ui.input),
      statTile('Output', ui.output),
      statTile('Time', ui.time),
    ),
    p({ class: 'caption' }, 'time is measured inside the worker around the codec call only; it excludes file read, transfer, image decode, canvas and png encoding.'),
    () => ui.hasResult.val
      ? div({ class: 'download-row' },
          a({
            id: 'download',
            class: 'btn primary lg',
            href: ui.downloadUrl.val,
            download: ui.downloadName.val,
          }, `Download ${ui.downloadName.val}`),
        )
      : '',
    codePanel('worker boundary', [
      '// site/site.js (main thread)',
      'worker.postMessage({ id, fileName, bytes }, [bytes])',
      '// site/codec-worker.js (worker)',
      'const t0 = performance.now()',
      `const rc = codec.${ABI_DECODE}(inPtr, inLen, outPtr, outLen) >>> 0`,
      'const t1 = performance.now()',
    ]),
    p({ class: 'abi-note' }, `wasm exports: ${ABI_DECODE} / ${ABI_ENCODE}`),
  )
}

// ---------------------------------------------------------------------------
// Results
// ---------------------------------------------------------------------------

function resultsBand() {
  return band(
    'results',
    'RESULTS',
    'the decoder was measured against libjxl v0.13.0 djxl on the 120-file jxl-rs decoder corpus.',
    '',
    div({ class: 'stat-grid' },
      statTile('corpus decode', '120 / 120'),
      statTile('within 6.1e-5', '113 / 120'),
      statTile('shape mismatches', '0'),
      statTile('conformance decode', '38 / 38'),
      statTile('conformance match', '34 / 38'),
    ),
    div({ class: 'table-scroll' },
      table({ class: 'data-table' },
        thead(tr(
          th('file'),
          th({ class: 'num' }, 'max abs error vs djxl'),
          th({ class: 'num' }, 'samples over 6.1e-5'),
        )),
        tbody(...CORPUS_DIFFS.map((row) => tr(
          td({ 'data-label': 'file' }, row.file),
          td({ class: 'num', 'data-label': 'max abs error vs djxl' }, row.error),
          td({ class: 'num', 'data-label': 'samples over 6.1e-5' }, row.samples),
        ))),
      ),
    ),
    p({ class: 'muted small' }, "jxl_cli also differs from djxl on these files (candle.jxl 0.00128, tirr_photo.jxl 0.2718, bike.jxl 0.000248, multiple_layers_noise_spline.jxl 0.000366, animation_spline.jxl 0.000154); blxl's tirr_photo.jxl output is closer to djxl than jxl_cli's."),
    p({ class: 'muted small' }, 'decode with blxl and libjxl v0.13.0 djxl; compare image shape and normalized max absolute channel difference; tolerance 6.1e-5. measured 2026-12-24; numbers recorded in docs/CHECKLIST.md. the conformance report script is an open checklist item; per-file pixel diff is available with ./jxl_tools compare FILE.jxl.'),
    codePanel('gates', [
      'blood check && blood test',
      'bandage',
      'blood lint jxl blxl djxl cjxl tools jxl_wasm site bench',
    ]),
    div({ class: 'code-panel' },
      span({ class: 'code-title' }, 'recorded outcomes'),
      pre({ class: 'code' }, code(GATES_OUTCOMES.join('\n'))),
    ),
    codePanel(`jxl_wasm/main.blood (${ABI_DECODE})`, [
      'let jf: jxl.File = try { jxl.parse_jxl_file(data)? } catch { e => {',
      '    provide { std.Log.Null } { std.Log.error(jxl.Error.message(e)) }',
      '    write_u32(mut out, 0, 1)',
      '    return 0',
      '} }',
      'let img: jxl.DecodedImage = try { jxl.decode_codestream(jf.codestream.view_of())? } catch { e => {',
      '    provide { std.Log.Null } { std.Log.error(jxl.Error.message(e)) }',
      '    write_u32(mut out, 0, 1)',
      '    return 0',
      '} }',
    ]),
    p({ class: 'caption' }, 'source: docs/CHECKLIST.md, README.md (Output parity), jxl_wasm/main.blood'),
  )
}

// ---------------------------------------------------------------------------
// Benchmarks
// ---------------------------------------------------------------------------

function benchmarkChart() {
  const maxMs = Math.max(...BENCHMARKS.flatMap((b) => [b.blxl.ms, b.djxl.ms, b.jxlrs.ms]))
  const bar = (name, cls, data) => div({ class: 'bench-line' },
    span({ class: 'name' }, name),
    div({ class: 'bench-track' },
      div({ class: `bench-bar ${cls}`, style: `width: ${Math.max((data.ms / maxMs) * 100, 1.5).toFixed(2)}%` }),
    ),
    span({ class: 'bench-val' }, data.text),
  )

  return div({ class: 'bench-list' },
    ...BENCHMARKS.map((b) => div({ class: 'bench-item' },
      div({ class: 'bench-file' }, b.file, span(`  ${b.meta}`)),
      bar('blxl', 'bar-blxl', b.blxl),
      bar('djxl', 'bar-djxl', b.djxl),
      bar('jxl_cli', 'bar-jxlrs', b.jxlrs),
    )),
  )
}

function benchmarksBand() {
  return band(
    'benchmarks',
    'BENCHMARKS',
    'single-threaded Blood decoder vs multithreaded libjxl v0.13.0 djxl and jxl-rs jxl_cli. reference timings include process startup. the Blood decoder is scalar and single-threaded; these are pre-optimization numbers and optimization work is in progress.',
    '',
    div({ class: 'bench-legend' },
      span({ class: 'legend-item' }, span({ class: 'legend-swatch bar-blxl' }), 'blxl (Blood)'),
      span({ class: 'legend-item' }, span({ class: 'legend-swatch bar-djxl' }), 'libjxl (djxl)'),
      span({ class: 'legend-item' }, span({ class: 'legend-swatch bar-jxlrs' }), 'jxl-rs (jxl_cli)'),
    ),
    benchmarkChart(),
    codePanel('reproduce', [
      'blood build bench.main -o ./bin/bench',
      './bin/bench zoltan_tasi_unsplash.jxl --reps 3',
      './bin/bench green_queen_vardct_e3.jxl --reps 3',
      './bin/bench gradient_lossy.jxl --reps 3',
      './bin/bench gradient_lossless.jxl --reps 3',
    ]),
    p({ class: 'caption' }, 'source: README.md (Benchmarks), docs/CHECKLIST.md (Benchmarks, 2026-12-24)'),
  )
}

// ---------------------------------------------------------------------------
// Decoder
// ---------------------------------------------------------------------------

const ABI_LINES = [
  'u32 status   0 = ok, 1 = decode/encode error, 2 = output buffer too small',
  'u32 width    (decode) image width;  (encode) codestream byte length',
  'u32 height   (decode) image height; (encode) 0',
  'u32 channels (decode) 1..4;         (encode) 0',
  'bytes         (decode) interleaved u8 samples; (encode) JPEG XL codestream',
]

function decoderBand() {
  return band(
    'decoder',
    'DECODER',
    'the decoder implements the JPEG XL feature set tracked in docs/CHECKLIST.md: modular and VarDCT frames, entropy coding, transforms, rendering stages and multi-frame features.',
    '',
    div({ class: 'feature-grid' },
      ...DECODER_FEATURES.map(([name, text]) => div({ class: 'feature-card' },
        div({ class: 'feature-name' }, name),
        div({ class: 'feature-text' }, text),
      )),
    ),
    div({ class: 'callout warn' },
      span({ class: 'callout-title' }, 'not yet'),
      'frame name/duration metadata, premultiplied alpha, general CMS/ICC transforms, JPEG reconstruction, output downsampling, incremental decoder API, official conformance suite, 7 files outside 6.1e-5.',
    ),
    p({ class: 'muted' }, 'decode a sample above; gradient_lossy.jxl exercises the VarDCT path and gradient_lossless.jxl the modular path.'),
    codePanel('commands', [
      './blxl info FILE.jxl',
      './blxl debug FILE.jxl',
      'blood test',
    ]),
    codePanel('ABI output layout', ABI_LINES),
    p({ class: 'caption' }, 'source: README.md (What it does), docs/CHECKLIST.md, docs/PORT_MAP.md, jxl_wasm/main.blood'),
  )
}

// ---------------------------------------------------------------------------
// Encoder
// ---------------------------------------------------------------------------

function encoderBand() {
  return band(
    'encoder',
    'ENCODER',
    'the encoder writes lossless modular JPEG XL: 1, 3 or 4 channels, 8- or 16-bit integer samples, multi-group tiles and optional ISOBMFF container wrapping. output round-trips through blxl, jxl_cli and djxl.',
    '',
    list(ENCODER_FACTS),
    div({ class: 'callout danger' },
      span({ class: 'callout-title' }, 'lossless modular only'),
      'cjxl -d > 0 currently warns and writes a lossless modular codestream. cjxl options such as -e, --progressive_*, --resampling, --lossless_jpeg, --modular and --effort are parsed and ignored.',
    ),
    p({ class: 'muted' }, 'use the converter above: choose a png, jpeg or webp and download the lossless .jxl.'),
    codePanel('commands', [
      './cjxl photo.png photo.jxl -d 0',
      './blxl decode photo.jxl out.png',
      './djxl photo.jxl out.png',
    ]),
    codePanel('jxl/encode/modular.blood', [
      'pub fn encode_modular_lossless(width: u64, height: u64, channels: u64, samples: [u8]) -> Vec<u8> fails { Error }',
      'pub fn encode_modular_lossless_samples(width: u64, height: u64, channels: u64, samples: [u32], bits_per_sample: u32) -> Vec<u8> fails { Error }',
      'pub fn encode_modular_lossless_container(width: u64, height: u64, channels: u64, samples: [u32], bits_per_sample: u32, use_container: bool) -> Vec<u8> fails { Error }',
    ]),
    p({ class: 'caption' }, 'source: README.md (What it does), docs/CHECKLIST.md, docs/PORT_MAP.md, jxl/encode/modular.blood'),
  )
}

function list(items) {
  return ul({ class: 'list' }, ...items.map((item) => li(item)))
}

// ---------------------------------------------------------------------------
// Interfaces
// ---------------------------------------------------------------------------

const TAB_CODE = {
  library: [
    'jxl.parse_jxl_file(data)',
    'jxl.decode_codestream(codestream)',
    'jxl.decode_codestream_f32(codestream)',
    'jxl.encode_modular_lossless(width, height, channels, samples)',
    'jxl.encode_modular_lossless_samples(width, height, channels, samples, bits_per_sample)',
    'jxl.wrap_jxl_container(codestream)',
  ],
  cli: [
    'blood build blxl.main -o ./blxl',
    'blood build djxl.main -o ./djxl',
    'blood build cjxl.main -o ./cjxl',
    './blxl info image.jxl',
    './blxl decode image.jxl out.png',
    './djxl image.jxl out.ppm',
    './cjxl photo.png photo.jxl -d 0',
  ],
  wasm: [
    'blood build jxl_wasm.root --target wasm32-unknown-unknown --emit cdylib -o ./bin/codec.wasm',
    `// exports: ${ABI_DECODE}, ${ABI_ENCODE} (see jxl_wasm/main.blood)`,
  ],
}

const TAB_NAMES = ['library', 'cli', 'wasm']
const TAB_LABELS = ['Library', 'CLI', 'WASM']

function interfacesBand() {
  return band(
    'interfaces',
    'INTERFACES',
    'one codec, four surfaces: a Blood library, a combined blxl cli, drop-in djxl and cjxl binaries, and a wasm converter that powers this page.',
    '',
    div({ class: 'tabs', role: 'tablist', 'aria-label': 'codec interfaces' },
      ...TAB_NAMES.map((name, i) => button({
        type: 'button',
        class: 'tab',
        role: 'tab',
        'aria-selected': () => ui.tab.val === i ? 'true' : 'false',
        onclick: () => { ui.tab.val = i },
      }, TAB_LABELS[i])),
    ),
    () => {
      const name = TAB_NAMES[ui.tab.val]
      if (name === 'wasm') {
        return div({ class: 'stack' },
          codePanel('wasm', TAB_CODE.wasm),
          codePanel('ABI header', ABI_LINES),
        )
      }
      return codePanel(name, TAB_CODE[name])
    },
    div({ class: 'feature-grid' },
      ...([
        ['jxl library', 'namespace jxl'],
        ['blxl CLI', 'info, decode, debug, djxl, cjxl, version, help'],
        ['djxl drop-in', 'PNG/PPM/PGM/PAM/PFM/npy output, --metadata_out, --icc_out'],
        ['cjxl drop-in', 'lossless modular, --container=0/1'],
        ['jxl_wasm', `wasm32 cdylib exports ${ABI_DECODE}, ${ABI_ENCODE}`],
        ['site', 'HTML + VanJS 1.5.2 + codec wasm worker'],
      ]).map(([name, text]) => div({ class: 'feature-card' },
        div({ class: 'feature-name' }, name),
        div({ class: 'feature-text' }, text),
      )),
    ),
    p({ class: 'caption' }, 'source: README.md (Usage, Showcase site), blxl/main.blood, jxl_wasm/main.blood, docs/DEPLOY.md'),
  )
}

// ---------------------------------------------------------------------------
// Cleanroom
// ---------------------------------------------------------------------------

function cleanroomBand() {
  return band(
    'cleanroom',
    'CLEANROOM',
    'an independent Blood implementation of JPEG XL. it follows ISO/IEC 18181 and the Rust decoder jxl-rs (BSD-3-Clause). source viewing is allowed; libjxl v0.13.0 is the black-box output oracle.',
    '',
    list([
      'ISO/IEC 18181-1:2024 — core coding system',
      'ISO/IEC 18181-2:2026 — file format',
      'ISO/IEC 18181-3:2025 — conformance testing',
      'ISO/IEC 18181-4:2022 — reference software',
      'the 2019 committee draft on arXiv (1908.03565) predates the final bitstream; the implementation follows the final standard.',
      'Blood 0.0.22, pinned by workspace.blood (toolchain: "0.0.22")',
      'jxl-rs is BSD-3-Clause, copyright the JPEG XL Project Authors; license and patent files are in licenses/ and NOTICE.md',
      'the codec is pure Blood: no unsafe code, no FFI. the showcase UI is plain HTML/CSS/JS with the vendored VanJS 1.5.2 library (MIT) and a codec wasm worker.',
      'every ported Blood file names its source file and the BSD-3-Clause license of the JPEG XL Project.',
    ]),
    div({ class: 'link-row' },
      linkButton('github.com/Kyza/blxl', URL_BLXL),
      linkButton('github.com/libjxl/libjxl', URL_LIBJXL),
      linkButton('github.com/libjxl/jxl-rs', URL_JXLRS),
      linkButton('github.com/anomalyco/blood', URL_BLOOD),
      linkButton('ISO/IEC 18181-1:2024', URL_ISO),
    ),
    p({ class: 'caption' }, 'source: README.md (Specification, License and provenance), NOTICE.md, licenses/*, AGENTS.md, docs/PORT_MAP.md'),
  )
}

// ---------------------------------------------------------------------------
// Limits
// ---------------------------------------------------------------------------

function limitsBand() {
  return band(
    'limits',
    'LIMITS',
    'what blxl does not do yet, and what comes next.',
    '',
    div({ class: 'feature-grid' },
      ...LIMITATIONS.map(([name, text]) => div({ class: 'feature-card' },
        div({ class: 'feature-name' }, name),
        div({ class: 'feature-text' }, text),
      )),
    ),
    div({ class: 'code-panel' },
      span({ class: 'code-title' }, 'roadmap'),
      ol({ class: 'roadmap-list' }, ...ROADMAP.map((item) => li(item))),
    ),
    p({ class: 'caption' }, 'source: docs/CHECKLIST.md ([ ] items), docs/PORT_MAP.md (Known gaps), docs/DEPLOY.md'),
  )
}

// ---------------------------------------------------------------------------
// Footer
// ---------------------------------------------------------------------------

function footerBand() {
  return footer({ class: 'footer' },
    div({ class: 'wrap footer-inner' },
      div({ class: 'footer-copy' }, 'blxl 0.1.0 · Blood 0.0.22 · BSD-3-Clause (JPEG XL Project Authors)'),
      div({ class: 'link-row' },
        linkButton('github.com/Kyza/blxl', URL_BLXL),
        linkButton('libjxl', URL_LIBJXL),
        linkButton('jxl-rs', URL_JXLRS),
        linkButton('Blood', URL_BLOOD),
        linkButton('ISO/IEC 18181-1:2024', URL_ISO),
        button({
          type: 'button',
          class: 'btn secondary sm',
          onclick: () => window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }),
        }, 'Back To Top'),
      ),
    ),
  )
}

// ---------------------------------------------------------------------------
// Worker glue
// ---------------------------------------------------------------------------

let worker = null
let pending = null
const jobState = { busy: false, nextId: 0 }

function getWorker() {
  if (!worker) {
    worker = new Worker('./codec-worker.js', { type: 'module' })
    worker.onmessage = (event) => {
      const job = pending
      pending = null
      if (job) job.resolve(event.data)
    }
    worker.onerror = () => {
      const job = pending
      pending = null
      if (job) job.reject(new KnownError(STATUS_CODEC_LOAD_FAILED))
    }
  }
  return worker
}

function runCodec(job, transfer) {
  return new Promise((resolve, reject) => {
    pending = { resolve, reject }
    try {
      getWorker().postMessage(job, transfer)
    } catch (err) {
      pending = null
      reject(err)
    }
  })
}

function revokeUrls() {
  const preview = ui.previewUrl.val
  const download = ui.downloadUrl.val
  if (preview && preview.startsWith('blob:')) URL.revokeObjectURL(preview)
  if (download && download !== preview && download.startsWith('blob:')) URL.revokeObjectURL(download)
  ui.previewUrl.val = EMPTY_PIXEL
  ui.downloadUrl.val = ''
  ui.downloadName.val = ''
  ui.previewDims.val = ''
  ui.previewSmall.val = false
}

function resetStats() {
  ui.file.val = '—'
  ui.input.val = '—'
  ui.output.val = '—'
  ui.time.val = '—'
  ui.hasResult.val = false
}

function clearOutput() {
  revokeUrls()
  resetStats()
}

function setStatus(text, isError) {
  ui.status.val = text
  ui.statusError.val = isError
}

function reportError(err) {
  clearOutput()
  const message = err instanceof KnownError ? err.message : STATUS_UNKNOWN
  setStatus(message, true)
}

function canvasPngBlob(width, height, fill) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  const out = ctx.createImageData(width, height)
  fill(out.data)
  ctx.putImageData(out, 0, 0)
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
}

async function samplesToPng(reply) {
  return canvasPngBlob(reply.width, reply.height, (d) => {
    const s = new Uint8Array(reply.samples)
    const n = reply.width * reply.height
    for (let i = 0; i < n; i++) {
      if (reply.channels === 4) {
        d[i * 4] = s[i * 4]; d[i * 4 + 1] = s[i * 4 + 1]; d[i * 4 + 2] = s[i * 4 + 2]; d[i * 4 + 3] = s[i * 4 + 3]
      } else if (reply.channels === 3) {
        d[i * 4] = s[i * 3]; d[i * 4 + 1] = s[i * 3 + 1]; d[i * 4 + 2] = s[i * 3 + 2]; d[i * 4 + 3] = 255
      } else if (reply.channels === 2) {
        d[i * 4] = s[i * 2]; d[i * 4 + 1] = s[i * 2]; d[i * 4 + 2] = s[i * 2]; d[i * 4 + 3] = s[i * 2 + 1]
      } else {
        d[i * 4] = s[i]; d[i * 4 + 1] = s[i]; d[i * 4 + 2] = s[i]; d[i * 4 + 3] = 255
      }
    }
  })
}

async function acceptReply(reply, fileName, inputLen) {
  if (reply.kind === KIND_DECODED) {
    const pngBlob = await samplesToPng(reply)
    if (!pngBlob) throw new KnownError(STATUS_UNKNOWN)
    const outName = outputName(fileName, true)
    revokeUrls()
    ui.previewUrl.val = URL.createObjectURL(pngBlob)
    ui.downloadUrl.val = ui.previewUrl.val
    ui.downloadName.val = outName
    ui.previewDims.val = `${reply.width} × ${reply.height}`
    ui.previewSmall.val = Math.max(reply.width, reply.height) < 200
    ui.file.val = fileName
    ui.input.val = formatBytes(inputLen)
    ui.output.val = formatBytes(pngBlob.size)
    ui.time.val = formatMs(Math.round(reply.elapsedMs * 10))
    ui.hasResult.val = true
    setStatus(statusDecoded(reply.width, reply.height, reply.channels), false)
  } else if (reply.kind === KIND_ENCODED) {
    const previewBlob = await canvasPngBlob(reply.width, reply.height, (d) => {
      d.set(new Uint8Array(reply.pixels))
    })
    if (!previewBlob) throw new KnownError(STATUS_UNKNOWN)
    const out = new Uint8Array(reply.output)
    const outBlob = new Blob([out], { type: 'image/jxl' })
    const outName = outputName(fileName, false)
    revokeUrls()
    ui.previewUrl.val = URL.createObjectURL(previewBlob)
    ui.downloadUrl.val = URL.createObjectURL(outBlob)
    ui.downloadName.val = outName
    ui.previewDims.val = `${reply.width} × ${reply.height}`
    ui.previewSmall.val = Math.max(reply.width, reply.height) < 200
    ui.file.val = fileName
    ui.input.val = formatBytes(inputLen)
    ui.output.val = formatBytes(outBlob.size)
    ui.time.val = formatMs(Math.round(reply.elapsedMs * 10))
    ui.hasResult.val = true
    setStatus(statusEncoded(reply.width, reply.height), false)
  } else {
    throw new KnownError(STATUS_UNKNOWN)
  }
}

async function beginJob() {
  clearOutput()
  setStatus(STATUS_WORKING, false)
  await new Promise((resolve) => setTimeout(resolve, 0))
}

async function handleFile(file) {
  if (jobState.busy || !file) return
  jobState.busy = true
  try {
    await beginJob()
    const bytes = await file.arrayBuffer()
    const inputLen = bytes.byteLength
    const id = ++jobState.nextId
    const reply = await runCodec({ id, fileName: file.name, bytes }, [bytes])
    if (!reply || reply.id !== id) return
    if (!reply.ok) throw new KnownError(reply.error || STATUS_UNKNOWN)
    await acceptReply(reply, file.name, inputLen)
  } catch (err) {
    reportError(err)
  } finally {
    jobState.busy = false
  }
}

async function runSample(fileName) {
  if (jobState.busy) return
  jobState.busy = true
  try {
    await beginJob()
    const res = await fetch('./samples/' + fileName)
    if (!res.ok) throw new KnownError(STATUS_UNKNOWN)
    const bytes = await res.arrayBuffer()
    const inputLen = bytes.byteLength
    const id = ++jobState.nextId
    const reply = await runCodec({ id, fileName, bytes }, [bytes])
    if (!reply || reply.id !== id) return
    if (!reply.ok) throw new KnownError(reply.error || STATUS_UNKNOWN)
    await acceptReply(reply, fileName, inputLen)
  } catch (err) {
    reportError(err)
  } finally {
    jobState.busy = false
  }
}

// ---------------------------------------------------------------------------
// Mount
// ---------------------------------------------------------------------------

function mount() {
  van.add(document.getElementById('app'),
    hero(),
    converterBand(),
    resultsBand(),
    benchmarksBand(),
    decoderBand(),
    encoderBand(),
    interfacesBand(),
    cleanroomBand(),
    limitsBand(),
    footerBand(),
  )

  const input = document.getElementById('file')
  input.addEventListener('change', () => {
    if (input.files && input.files.length > 0) {
      const file = input.files[0]
      input.value = ''
      handleFile(file)
    }
  })

  let dragDepth = 0
  window.addEventListener('dragenter', (e) => {
    e.preventDefault()
    dragDepth += 1
    ui.dragging.val = true
  })
  window.addEventListener('dragover', (e) => { e.preventDefault() })
  window.addEventListener('dragleave', (e) => {
    e.preventDefault()
    dragDepth = Math.max(0, dragDepth - 1)
    if (dragDepth === 0) ui.dragging.val = false
  })
  window.addEventListener('drop', (e) => {
    e.preventDefault()
    dragDepth = 0
    ui.dragging.val = false
    const files = e.dataTransfer && e.dataTransfer.files
    if (files && files.length > 0) handleFile(files[0])
  })
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mount)
} else {
  mount()
}
