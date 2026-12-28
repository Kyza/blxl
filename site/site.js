// blxl showcase: plain HTML/DOM UI driven by the vendored VanJS 1.5.2 library.
// The JPEG XL codec runs in the codec Web Worker (`codec-worker.js`); this file only
// handles UI state, file input, previews, downloads and worker messages. See docs/SITE_SPEC.md.
import van from './vendor/van-1.5.2.js'

const { div, span, p, h1, h2, a, button, img, pre, code, table, thead, tbody, tr, th, td, section, header, footer, aside, ul, ol, li, input, details, summary, label, textarea, option, select } = van.tags
const svg = van.tags('http://www.w3.org/2000/svg')
const { state, derive } = van

const URL_BLXL = 'https://github.com/Kyza/blxl'
const URL_BLOOD = 'https://github.com/anomalyco/blood'
const URL_BLOOD_270 = 'https://github.com/anomalyco/blood/issues/270'
const URL_BLOOD_3049 = 'https://github.com/anomalyco/blood/issues/3049'
const URL_ISSUE_NEW = 'https://github.com/Kyza/blxl/issues/new'
const URL_LIBJXL = 'https://github.com/libjxl/libjxl'
const URL_JXLRS = 'https://github.com/libjxl/jxl-rs'
const URL_ISO = 'https://www.iso.org/standard/85066.html'

const ABI_DECODE = 'blxl_' + 'decode'
const ABI_ENCODE = 'blxl_' + 'encode'
const ABI_DECODE_ARGS = ABI_DECODE + '_args'
const ABI_ENCODE_ARGS = ABI_ENCODE + '_args'
const ABI_DECODE_CACHED = ABI_DECODE_ARGS + '_cached'
const ABI_ENCODE_CACHED = ABI_ENCODE_ARGS + '_cached'

// Language + implementation names used consistently across the site.
const IMPL = {
  blood: 'Blood · blxl',
  bloodDjxl: 'Blood · djxl',
  bloodCjxl: 'Blood · cjxl',
  bloodJxltran: 'Blood · jxltran',
  bloodTiny: 'Blood · cjxl_tiny',
  libjxl: 'C++ · libjxl',
  libjxlDjxl: 'C++ · libjxl djxl',
  libjxlCjxl: 'C++ · libjxl cjxl',
  libjxlJxltran: 'C++ · libjxl jxltran',
  jxlrs: 'Rust · jxl-rs',
  jxlrsCli: 'Rust · jxl-rs jxl_cli',
  tiny: 'C++ · libjxl-tiny',
  tinyCjxl: 'C++ · libjxl-tiny cjxl_tiny',
}

// Decode tool columns in display order; classes map to GitHub Linguist language colours.
const DECODE_TOOLS = [
  { key: 'blxl', label: IMPL.blood, cls: 'tool-blxl', bar: 'bar-blxl' },
  { key: 'djxl', label: IMPL.libjxlDjxl, cls: 'tool-djxl', bar: 'bar-djxl' },
  { key: 'jxl_cli', label: IMPL.jxlrsCli, cls: 'tool-jxlrs', bar: 'bar-jxlrs' },
]

const ENCODE_TOOLS = [
  { key: 'blxl', label: IMPL.blood, cls: 'tool-blxl', bar: 'bar-blxl' },
  { key: 'cjxl', label: IMPL.libjxlCjxl, cls: 'tool-cjxl', bar: 'bar-cjxl' },
]

const NULL_CELL = '—'
const NULL_CELL_TITLE = 'not available: this tool failed or did not produce a result for this file'

const ENCODE_BASE_COMMAND = './cjxl photo.png photo.jxl'
const DECODE_BASE_COMMAND = './djxl in.jxl out.png'
const DEFAULT_ENCODE_COMMAND = './cjxl photo.png photo.jxl -d 0'
const DEFAULT_DECODE_COMMAND = './djxl in.jxl out.png'

// Converter UI controls, not the full wasm option set: the ABI forwards many more
// single-output cjxl/djxl flags (see the jxl_wasm/main.blood header).
// encode: --distance/-d, --quality/-q, --effort/-e, --modular, --container, --num_threads
// decode: --downsampling, --color_space, --display_nits, --norender_spotcolors, --num_threads
const WASM_ENCODE_FLAGS = ['--distance', '--quality', '--effort', '--modular', '--container', '--num_threads']
const WASM_DECODE_FLAGS = ['--downsampling', '--color_space', '--display_nits', '--norender_spotcolors', '--num_threads']

const COMMANDS = [
  'blood build blxl.main -o ./blxl',
  './blxl help',
  './blxl decode image.jxl out.png',
  './blxl cjxl photo.png photo.jxl -d 0',
  './blxl jxltran image.jxl out.jxl',
  './blxl cjxl_tiny photo.pfm photo.jxl',
].join('\n')

const STATUS_IDLE = 'waiting for a file'
const STATUS_WORKING = 'converting…'
const STATUS_UNKNOWN = 'conversion failed'
const STATUS_CODEC_LOAD_FAILED = 'the codec failed to load'

const KIND_DECODED = 1
const KIND_ENCODED = 2

// Small tolerance: wasm vs native decode rounding (up to ~2) plus canvas color rounding.
const NATIVE_RENDER_TOLERANCE = 8
// Normalized max-error threshold (matches the 6.1e-5 corpus tolerance shown on the site).
const PARITY_THRESHOLD = 6.1e-5
const PARITY_THRESHOLD_LABEL = '6.1e-5'

const EMPTY_PIXEL = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'
// tiny valid JXL (52 bytes) used only to probe native <img> JPEG XL support
const JXL_PROBE_DATA_URL = 'data:image/jxl;base64,/wr4B8YYICYIBAEAmABLKCXWgYKCAKixG4OxFwgBAJAAidMfmL+/P9Rf/9dZ9i6aWHpZLA=='

const SAMPLES = [
  { name: 'gradient_lossless.jxl', size: '159 B', note: 'modular' },
  { name: 'gradient_lossy.jxl', size: '458 B', note: 'VarDCT' },
  { name: 'orientation2_flip_horizontal.jxl', size: '52 B', note: 'orientation' },
  { name: 'has_permutation.jxl', size: '2295 B', note: '2143 × 1050' },
]

// The seven files that were over the 6.1e-5 tolerance before the final parity pass; all are
// now within it with 0 samples over.
const CORPUS_DIFFS = [
  { file: 'candle.jxl', error: '1.33514e-05', samples: '0' },
  { file: 'tirr_photo.jxl', error: '5.9773e-05', samples: '0' },
  { file: 'multiple_layers_noise_spline.jxl', error: '2.6226e-06', samples: '0' },
  { file: 'conformance_test_images/bike.jxl', error: '1.37091e-05', samples: '0' },
  { file: 'conformance_test_images/bike_5.jxl', error: '1.37091e-05', samples: '0' },
  { file: 'conformance_test_images/animation_spline.jxl', error: '1.19209e-06', samples: '0' },
  { file: 'conformance_test_images/animation_spline_5.jxl', error: '1.19209e-06', samples: '0' },
]

// Option reference data, captured from docs/reference/cjxl-help.txt and djxl-help.txt
// (libjxl v0.13.0), plus the -v -v -v -v modular group. Every flag in those files must
// appear here; site/site_tests.blood parses the help files and enforces it.
const CJXL_OPTIONS = [
  {
    group: "Basic options",
    syntax: "-d DISTANCE, --distance=DISTANCE",
    name: "--distance",
    short: "-d",
    status: "partial",
    note: "0 = lossless modular; >0 VarDCT lossy (XYB lossy modular with --modular=1)",
    sample: "--distance=1.0",
    example: "./cjxl photo.png photo.jxl --distance=1.0",
    desc: "Target visual distance in JND units, range: 0.0 .. 25.0. 0.0 = mathematically lossless, default for JPEG/GIF input. 1.0 = visually lossless, default for other input. Recommended range: 0.5 .. 3.0. Higher values allow more distortion. Mutually exclusive with --quality.",
  },
  {
    group: "Basic options",
    syntax: "-q QUALITY, --quality=QUALITY",
    name: "--quality",
    short: "-q",
    status: "partial",
    note: "mapped to distance; 100 = lossless",
    sample: "--quality=90",
    example: "./cjxl photo.png photo.jxl --quality=90",
    desc: "Internally mapped to --distance, range: 0 .. 100. 100 = mathematically lossless. 90 = visually lossless. Quality values roughly match libjpeg quality. Recommended range: 68 .. 96. Mutually exclusive with --distance.",
  },
  {
    group: "Basic options",
    syntax: "-e EFFORT, --effort=EFFORT",
    name: "--effort",
    short: "-e",
    status: "supported",
    note: "validated 1..10; honored by VarDCT (quant field, CfL at >=5, AQ at >=7, gaborish/EPF defaults); native and wasm",
    sample: "--effort=7",
    example: "./cjxl photo.png photo.jxl --effort=7",
    desc: "Encoder effort, range: 1 .. 10, default = 7. Higher values allow more computation, generally achieving smaller output at same quality. For lossy encoding, higher effort should achieve more accurate quality.",
  },
  {
    group: "Basic options",
    syntax: "-V, --version",
    name: "--version",
    short: "-V",
    status: "supported",
    note: "prints version, exits",
    sample: "--version",
    example: "./cjxl --version",
    desc: "Print encoder library version number and exit.",
  },
  {
    group: "Basic options",
    syntax: "--quiet",
    name: "--quiet",
    short: "",
    status: "supported",
    note: "silences stderr",
    sample: "--quiet",
    example: "./cjxl photo.png photo.jxl --quiet",
    desc: "Minimal printing.",
  },
  {
    group: "Basic options",
    syntax: "-v, --verbose",
    name: "--verbose",
    short: "-v",
    status: "supported",
    note: "repeatable; -vvvv = full help",
    sample: "--verbose",
    example: "./cjxl photo.png photo.jxl --verbose",
    desc: "Verbose printing; can be repeated and also applies to help (!).",
  },
  {
    group: "Advanced options",
    syntax: "-a DISTANCE, --alpha_distance=DISTANCE",
    name: "--alpha_distance",
    short: "-a",
    status: "supported",
    note: "native cjxl (VarDCT alpha): 0 = lossless alpha, -1 follows the frame distance, 0..25 explicit; negative or >25 fails with Setting alpha distance failed.; wasm converter applies",
    sample: "--alpha_distance=0.0",
    example: "./cjxl photo.png photo.jxl --alpha_distance=0.0",
    desc: "Target visual distance for the alpha channel, range: 0.0 .. 25.0, default = 0.0. 0.0 = mathematically lossless. 1.0 = visually lossless. Recommended range: 0.5 .. 3.0.",
  },
  {
    group: "Advanced options",
    syntax: "--strip_alpha=-1|0|1|2",
    name: "--strip_alpha",
    short: "",
    status: "supported",
    note: "native cjxl: -1 = encoder chooses (strip opaque on lossy, keep on lossless), 0 = keep, 1 = strip, 2 = strip if fully opaque; wasm converter forwards explicit 0/1/2, default preserves alpha",
    sample: "--strip_alpha=0",
    example: "./cjxl photo.png photo.jxl --strip_alpha=0",
    desc: "Alpha stripping mode: -1 = Encoder chooses (default: strip if empty for lossy, keep for lossless). 0 = Never strip (always keep alpha). 1 = Always strip alpha. 2 = Strip if empty (fully opaque).",
  },
  {
    group: "Advanced options",
    syntax: "-p, --progressive",
    name: "--progressive",
    short: "-p",
    status: "supported",
    note: "native cjxl: implies --progressive_ac, --progressive_dc=1 and --group_order=1 (when unset); wasm converter applies",
    sample: "--progressive",
    example: "./cjxl photo.png photo.jxl --progressive",
    desc: "More progressive/responsive decoding.",
  },
  {
    group: "Advanced options",
    syntax: "--group_order=0|1",
    name: "--group_order",
    short: "",
    status: "supported",
    note: "native cjxl: 1 = center-first TOC group permutation; 0 = scanline order; wasm converter applies",
    sample: "--group_order=1",
    example: "./cjxl photo.png photo.jxl --group_order=1",
    desc: "Order in which groups are stored in the codestream for progressive rendering, default = 0. 0 = scanline order. 1 = center-first order.",
  },
  {
    group: "Advanced options",
    syntax: "--container=0|1",
    name: "--container",
    short: "",
    status: "supported",
    note: "0/1 ISOBMFF container wrapping; JPEG transcode still emits the container when jbrd or metadata must be stored (libjxl behavior)",
    sample: "--container=1",
    example: "./cjxl photo.png photo.jxl --container=1",
    desc: "0 = do not use the container format unless it is needed. 1 = use the container format even if it is not needed.",
  },
  {
    group: "Advanced options",
    syntax: "--compress_boxes=0|1",
    name: "--compress_boxes",
    short: "",
    status: "supported",
    note: "native cjxl: Brotli-compresses metadata boxes into brob (default enabled); --compress_boxes=0 leaves raw boxes; wasm converter ignores",
    sample: "--compress_boxes=0",
    example: "./cjxl photo.png photo.jxl --compress_boxes=0",
    desc: "Disable/enable Brotli compression for metadata boxes, default = 1. 0 = disable. 1 = enable.",
  },
  {
    group: "Advanced options",
    syntax: "--brotli_effort=EFFORT",
    name: "--brotli_effort",
    short: "",
    status: "supported",
    note: "native cjxl: Brotli effort 0..11, default 9 (negative effort maps to 4 in the Brotli wrapper); wasm converter ignores",
    sample: "--brotli_effort=9",
    example: "./cjxl photo.png photo.jxl --brotli_effort=9",
    desc: "Brotli effort, range: 0 .. 11, default = 9. Higher values allow more computation targeting higher density.",
  },
  {
    group: "Advanced options",
    syntax: "-m 0|1, --modular=0|1",
    name: "--modular",
    short: "-m",
    status: "partial",
    note: "1 = force modular encoding (lossless at -d 0, XYB lossy at -d >0); 0 = encoder chooses; JPEG input with --lossless_jpeg=1 at -d 0 still transcodes (libjxl behavior)",
    sample: "--modular=1",
    example: "./cjxl photo.png photo.jxl --modular=1",
    desc: "0 = use VarDCT mode. 1 = use modular mode. Default = encoder chooses.",
  },
  {
    group: "Advanced options",
    syntax: "-j 0|1, --lossless_jpeg=0|1",
    name: "--lossless_jpeg",
    short: "-j",
    status: "supported",
    note: "native cjxl: lossless transcode for baseline and progressive 8-bit 1/3-component JPEG (4:4:4/4:2:2/4:2:0, restarts, multi-group, Exif/XMP/ICC passthrough) writes a JPEG-transcode codestream and jbrd; arithmetic-coded, 4-component CMYK/YCCK, non-8-bit, missing DHT, invalid sampling and malformed scan layouts fall back to pixel encode without jbrd; oversized tail data (>4,260,096 bytes) fails; wasm converter ignores",
    sample: "--lossless_jpeg=0",
    example: "./cjxl photo.png photo.jxl --lossless_jpeg=0",
    desc: "0 = decode JPEG input to pixels and reencode. 1 = losslessly transcode JPEG data. Default = 1.",
  },
  {
    group: "Advanced options",
    syntax: "--num_threads=THREADS",
    name: "--num_threads",
    short: "",
    status: "supported",
    note: "caps encode workers: -1 default, 0 = 1 worker, N = min(N, pool)",
    sample: "--num_threads=0",
    example: "./cjxl photo.png photo.jxl --num_threads=0",
    desc: "Number of worker threads, default = -1. -1 = use machine default. 0 = do not use multithreading.",
  },
  {
    group: "Advanced options",
    syntax: "--photon_noise_iso=ISO_FILM_SPEED",
    name: "--photon_noise_iso",
    short: "",
    status: "supported",
    note: "native cjxl + library API: libjxl SimulatePhotonNoise 8x10-bit LUT at start of LfGlobal + FLAG_ENABLE_NOISE on VarDCT/modular regular frames (LF/DC frames unflagged); wasm converter applies",
    sample: "--photon_noise_iso=100",
    example: "./cjxl photo.png photo.jxl --photon_noise_iso=100",
    desc: "Add noise to the image emulating photographic film or sensor noise, default = 0. Higher values add more noise, e.g. 100 gives a low amount of noise, 3200 gives a lot of noise.",
  },
  {
    group: "Advanced options",
    syntax: "--intensity_target=NITS",
    name: "--intensity_target",
    short: "",
    status: "supported",
    note: "native cjxl: >0 writes tone mapping metadata and scales opsin absorbance; 0 uses PQ 10000, HLG 1000, SDR default; wasm converter applies",
    sample: "--intensity_target=255",
    example: "./cjxl photo.png photo.jxl --intensity_target=255",
    desc: "Upper bound on the intensity level present in the image, in nits. 0 = choose a sensible value based on the color encoding. Default = 0.",
  },
  {
    group: "Advanced options",
    syntax: "-x key=value, --dec-hints=key=value",
    name: "--dec-hints",
    short: "-x",
    status: "partial",
    note: "-x key=value: color_space, icc_pathname, exif, xmp, jumbf, strip",
    sample: "--dec-hints=color_space=sRGB",
    example: "./cjxl photo.png photo.jxl -x color_space=sRGB",
    desc: "Use with 'raw' formats like PPM which do not store colorspace information and metadata, or to strip or modify metadata from formats that do. The key 'color_space' indicates an enumerated ColorEncoding, for example: -x color_space=RGB_D65_SRG_Per_SRG is sRGB with perceptual rendering intent -x color_space=RGB_D65_202_Rel_PeQ is Rec.2100 PQ with relative rendering intent Shorthands: sRGB, DisplayP3, Adobe98, ProPhoto, Rec2100PQ, Rec2100HLG The key 'icc_pathname' refers to a binary file containing an ICC profile. The keys 'exif', 'xmp', and 'jumbf' refer to a binary file containing metadata; existing metadata of the same type will be overwritten. Specific metadata can be stripped using e.g. -x strip=exif. Stripping metadata with lossless JPEG recompression won't allow reconstruction, hence `--allow_jpeg_reconstruction=0` must be passed in this case.",
  },
  {
    group: "Advanced options",
    syntax: "--buffering=-1..3",
    name: "--buffering",
    short: "",
    status: "partial",
    note: "native cjxl: -1..3 accepted as a buffering hint; output is always buffered; wasm converter ignores",
    sample: "--buffering=0",
    example: "./cjxl photo.png photo.jxl --buffering=0",
    desc: "Controls how much input buffering libjxl uses, affecting memory usage and compression quality. -1 = encoder chooses (default). 0 = buffer entire image (most memory, best compression). 1 = stream input for large images. 2 = stream input with a lower threshold. 3 = deprecated; use --output_mode to control output streaming.",
  },
  {
    group: "Advanced options",
    syntax: "--jpeg_reconstruction_lfs=-1|0|1",
    name: "--jpeg_reconstruction_lfs",
    short: "",
    status: "supported",
    note: "native cjxl JPEG transcode: -1 default (adaptive LF smoothing skipped for 4:4:4), 0 disable, 1 enable; wasm converter ignores",
    sample: "--jpeg_reconstruction_lfs=1",
    example: "./cjxl photo.png photo.jxl --jpeg_reconstruction_lfs=1",
    desc: "Disable/enable LF Smoothing for lossless JPEG reconstruction. -1 = default (let encoder decide), 0 = disable, 1 = enable.",
  },
  {
    group: "Advanced options",
    syntax: "-h, --help",
    name: "--help",
    short: "-h",
    status: "supported",
    note: "0-4 -v levels",
    sample: "--help",
    example: "./cjxl --help",
    desc: "Prints this help message. Add -v (up to a total of 4 times) to see more options.",
  },
  {
    group: "More advanced options",
    syntax: "--allow_jpeg_reconstruction=0|1",
    name: "--allow_jpeg_reconstruction",
    short: "",
    status: "supported",
    note: "native cjxl: default 1 stores the jbrd box for byte-identical reconstruction; 0 keeps the JPEG-transcode codestream but drops jbrd (not byte-reconstructible); wasm converter ignores",
    sample: "--allow_jpeg_reconstruction=0",
    example: "./cjxl photo.png photo.jxl --allow_jpeg_reconstruction=0",
    desc: "Disable/enable storing JPEG reconstruction metadata with lossless JPEG transcoding, default = 1. 0 = disable. 1 = enable.",
  },
  {
    group: "More advanced options",
    syntax: "--codestream_level=-1|5|10",
    name: "--codestream_level",
    short: "",
    status: "supported",
    note: "native cjxl: -1 default, 5 or 10 write a container with the jxll box; wasm converter applies",
    sample: "--codestream_level=5",
    example: "./cjxl photo.png photo.jxl --codestream_level=5",
    desc: "The codestream level.",
  },
  {
    group: "More advanced options",
    syntax: "--faster_decoding=0..4",
    name: "--faster_decoding",
    short: "",
    status: "supported",
    note: "native cjxl (VarDCT): 0..4; tier 2 drops EPF pass 0, tier 3+ drops EPF, tier 4 disables gaborish; wasm converter applies",
    sample: "--faster_decoding=2",
    example: "./cjxl photo.png photo.jxl --faster_decoding=2",
    desc: "Higher values improve decode speed at the expense of quality or density, default = 0.",
  },
  {
    group: "More advanced options",
    syntax: "--premultiply=-1|0|1",
    name: "--premultiply",
    short: "",
    status: "supported",
    note: "native cjxl: 1 = associated alpha, 0 or -1 = non-premultiplied; alpha input only; wasm converter applies",
    sample: "--premultiply=0",
    example: "./cjxl photo.png photo.jxl --premultiply=0",
    desc: "Force premultiplied (associated) alpha.",
  },
  {
    group: "More advanced options",
    syntax: "--keep_invisible=0|1",
    name: "--keep_invisible",
    short: "",
    status: "supported",
    note: "native cjxl: 0 zeroes RGB where alpha is 0, 1 preserves it; -1 default preserves for lossless and zeroes for lossy; wasm converter forwards explicit 0/1, default preserves alpha",
    sample: "--keep_invisible=1",
    example: "./cjxl photo.png photo.jxl --keep_invisible=1",
    desc: "0 = allow modifying invisible pixels for better density, default for lossy output. 1 = preserve colors of invisible pixels, default for lossless output.",
  },
  {
    group: "More advanced options",
    syntax: "--center_x=-1..XSIZE",
    name: "--center_x",
    short: "",
    status: "supported",
    note: "native cjxl: horizontal center for center-first group ordering; requires --group_order=1; -1 = image center; wasm converter applies",
    sample: "--center_x=0",
    example: "./cjxl photo.png photo.jxl --center_x=0",
    desc: "Set the horizontal position of center for center-first group ordering, range: [-1 .. xsize). -1 = middle of the image. Default = -1.",
  },
  {
    group: "More advanced options",
    syntax: "--center_y=-1..YSIZE",
    name: "--center_y",
    short: "",
    status: "supported",
    note: "native cjxl: vertical center for center-first group ordering; requires --group_order=1; -1 = image center; wasm converter applies",
    sample: "--center_y=0",
    example: "./cjxl photo.png photo.jxl --center_y=0",
    desc: "Set the vertical position of center for center-first group ordering, range: [-1 .. xsize). -1 = middle of the image. Default = -1.",
  },
  {
    group: "More advanced options",
    syntax: "--progressive_ac",
    name: "--progressive_ac",
    short: "",
    status: "supported",
    note: "native cjxl: 3 AC passes (2x2, 3x3, full; shift 0; downsampling 4, 2) for VarDCT and modular; wasm converter applies",
    sample: "--progressive_ac",
    example: "./cjxl photo.png photo.jxl --progressive_ac",
    desc: "Use the progressive mode for AC.",
  },
  {
    group: "More advanced options",
    syntax: "--qprogressive_ac",
    name: "--qprogressive_ac",
    short: "",
    status: "supported",
    note: "native cjxl: 2 AC passes (shift 1 then 0; downsampling 2) for VarDCT and modular; wasm converter applies",
    sample: "--qprogressive_ac",
    example: "./cjxl photo.png photo.jxl --qprogressive_ac",
    desc: "Use the progressive mode for AC with shift quantization.",
  },
  {
    group: "More advanced options",
    syntax: "--progressive_dc=-1..2",
    name: "--progressive_dc",
    short: "",
    status: "supported",
    note: "native cjxl (VarDCT): 1 = one modular LF frame at lf_level 1, 2 = two modular LF frames at lf_level 2 then 1; ignored for modular (per libjxl); >2 or with resampling rejected; wasm converter applies",
    sample: "--progressive_dc=1",
    example: "./cjxl photo.png photo.jxl --progressive_dc=1",
    desc: "Number of progressive-DC frames, default = -1. -1 = encoder chooses. 0 = disable. 1 = extra 64x64 low-resolution pass. 2 = extra 512x512 and 64x64 passes.",
  },
  {
    group: "More advanced options",
    syntax: "--resampling=-1|1|2|4|8",
    name: "--resampling",
    short: "",
    status: "supported",
    note: "native cjxl: 1/2/4/8 downsample + signal upsampling (VarDCT and modular); default -1 uses 2 for distance >= 10; wasm converter applies",
    sample: "--resampling=2",
    example: "./cjxl photo.png photo.jxl --resampling=2",
    desc: "Resampling for color channels, default = -1. -1 = apply resampling only for very low quality. 1 = 1x1 downsampling. 2 = 2x2 downsampling. 4 = 4x4 downsampling. 8 = 8x8 downsampling.",
  },
  {
    group: "More advanced options",
    syntax: "--ec_resampling=-1|1|2|4|8",
    name: "--ec_resampling",
    short: "",
    status: "supported",
    note: "native cjxl: -1/1/2/4/8 extra-channel resampling (VarDCT and modular alpha), defaults to the colour resampling and clamps up to it; writes ec_upsampling; wasm converter applies",
    sample: "--ec_resampling=2",
    example: "./cjxl photo.png photo.jxl --ec_resampling=2",
    desc: "Resampling for extra channels. Same as --resampling but for extra channels like alpha.",
  },
  {
    group: "More advanced options",
    syntax: "--already_downsampled",
    name: "--already_downsampled",
    short: "",
    status: "supported",
    note: "native cjxl: input is already downsampled; display size is width*resampling x height*resampling; requires --resampling >= 0; wasm converter applies",
    sample: "--already_downsampled",
    example: "./cjxl photo.png photo.jxl --already_downsampled",
    desc: "Do not downsample before encoding, but still signal that the decoder should upsample.",
  },
  {
    group: "More advanced options",
    syntax: "--upsampling_mode=-1|0|1",
    name: "--upsampling_mode",
    short: "",
    status: "supported",
    note: "native cjxl: -1 default kernels, 0 nearest neighbour, 1 pixel dots (2x/4x/8x custom weights); mode 2 is accepted only at factor 1 and rejected at 2/4/8 with JxlEncoderSetUpsamplingMode() failed.; wasm converter applies",
    sample: "--upsampling_mode=0",
    example: "./cjxl photo.png photo.jxl --upsampling_mode=0",
    desc: "Decoder upsampling mode, mostly useful in combination with --already_downsampled. -1 = non-separable upsampling. 0 = nearest neighbor (useful for pixel art). Default = -1.",
  },
  {
    group: "More advanced options",
    syntax: "--epf=-1..3",
    name: "--epf",
    short: "",
    status: "supported",
    note: "native cjxl (VarDCT): -1 derives from distance, 0..3 explicit EPF iterations; wasm converter applies",
    sample: "--epf=1",
    example: "./cjxl photo.png photo.jxl --epf=1",
    desc: "Edge preserving filter strength, default = -1. -1 = encoder chooses.",
  },
  {
    group: "More advanced options",
    syntax: "--gaborish=0|1",
    name: "--gaborish",
    short: "",
    status: "supported",
    note: "native cjxl (VarDCT): -1 libjxl default, 0 off, 1 on (inverse gaborish in XYB); wasm converter applies",
    sample: "--gaborish=1",
    example: "./cjxl photo.png photo.jxl --gaborish=1",
    desc: "0 = don't use the gaborish filter. 1 = use gaborish. Default = encoder chooses.",
  },
  {
    group: "More advanced options",
    syntax: "--override_bitdepth=BITDEPTH",
    name: "--override_bitdepth",
    short: "",
    status: "supported",
    note: "native cjxl (VarDCT): 0 = input bit depth, 32 = float32, 1..24 = explicit integer bit depth; other values fail with InvalidBitsPerSample; wasm converter ignores",
    sample: "--override_bitdepth=8",
    example: "./cjxl photo.png photo.jxl --override_bitdepth=8",
    desc: "Set the bit depth, default = 0. 0 = use the input image bit depth.",
  },
  {
    group: "Options for experimentation / benchmarking",
    syntax: "--noise=0|1",
    name: "--noise",
    short: "",
    status: "supported",
    note: "native cjxl + library API: 0 = disable, 1 = libjxl adaptive noise model on VarDCT (modular clears non-photon noise like libjxl); default -1 stays off; wasm converter applies",
    sample: "--noise=0",
    example: "./cjxl photo.png photo.jxl --noise=0",
    desc: "Disable/enable adaptive noise generation, default = encoder chooses. 0 = disable. 1 = enable. It is recommended to use --photon_noise_iso instead.",
  },
  {
    group: "Options for experimentation / benchmarking",
    syntax: "--jpeg_reconstruction_cfl=0|1",
    name: "--jpeg_reconstruction_cfl",
    short: "",
    status: "supported",
    note: "native cjxl JPEG transcode: 0 disables chroma-from-luma for 4:4:4 3-component JPEG, 1/default enables; wasm converter ignores",
    sample: "--jpeg_reconstruction_cfl=1",
    example: "./cjxl photo.png photo.jxl --jpeg_reconstruction_cfl=1",
    desc: "Disable/enable chroma-from-luma (CFL) for lossless JPEG reconstruction. 0 = disable. 1 = enable.",
  },
  {
    group: "Options for experimentation / benchmarking",
    syntax: "--num_reps=REPS",
    name: "--num_reps",
    short: "",
    status: "supported",
    note: "native cjxl: repeats encoding and reports libjxl-style min/second/geomean stats; 0 prints JPEGXL_TOOLS_CHECK: stats.Print(num_worker_threads) and exits 1 (quiet writes 0 bytes and exits 0); wasm converter ignores",
    sample: "--num_reps=2",
    example: "./cjxl photo.png photo.jxl --num_reps=2",
    desc: "How many times to compress, for benchmarking.",
  },
  {
    group: "Options for experimentation / benchmarking",
    syntax: "--streaming_input",
    name: "--streaming_input",
    short: "",
    status: "partial",
    note: "native cjxl: PPM/PGM accepted; other inputs print Warning PPM/PGM streaming decoding failed, trying non-streaming mode. and fall back; input is read in full; wasm converter ignores",
    sample: "--streaming_input",
    example: "./cjxl photo.png photo.jxl --streaming_input",
    desc: "Enable streaming processing of the input file, supported for PPM and PGM input.",
  },
  {
    group: "Options for experimentation / benchmarking",
    syntax: "--streaming_output",
    name: "--streaming_output",
    short: "",
    status: "partial",
    note: "native cjxl: accepted; output is buffered and byte-identical to the default; wasm converter ignores",
    sample: "--streaming_output",
    example: "./cjxl photo.png photo.jxl --streaming_output",
    desc: "Enable incremental writing of the output file.",
  },
  {
    group: "Options for experimentation / benchmarking",
    syntax: "--output_mode=-1..2",
    name: "--output_mode",
    short: "",
    status: "partial",
    note: "native cjxl: -1/0/1 write a buffered jxlc codestream; 2 writes a jxlp container (ftyp minor 1, codestream header in the first box); invalid values fail with Setting option id 40 failed.; wasm converter ignores",
    sample: "--output_mode=1",
    example: "./cjxl photo.png photo.jxl --output_mode=1",
    desc: "Output mode: -1 = default (let encoder decide),0 = buffer output internally./n    1 = streaming with seeking, 2 = OOO jxlp(ftyp v1, no seeking required).",
  },
  {
    group: "Options for experimentation / benchmarking",
    syntax: "--disable_output",
    name: "--disable_output",
    short: "",
    status: "supported",
    note: "encode, write nothing",
    sample: "--disable_output",
    example: "./cjxl photo.png photo.jxl --disable_output",
    desc: "Do not write an output file.",
  },
  {
    group: "Options for experimentation / benchmarking",
    syntax: "--dots=0|1",
    name: "--dots",
    short: "",
    status: "supported",
    note: "native cjxl (VarDCT): 0 = disabled, 1 = generate dot dictionary, -1 = default (off; default output stays byte-identical); wasm converter ignores",
    sample: "--dots=0",
    example: "./cjxl photo.png photo.jxl --dots=0",
    desc: "Disable/enable dots generation. 0 = disable. 1 = enable. Default = encoder chooses.",
  },
  {
    group: "Options for experimentation / benchmarking",
    syntax: "--patches=0|1",
    name: "--patches",
    short: "",
    status: "supported",
    note: "native cjxl (VarDCT): 0 = disabled, 1 = generate patch dictionary, -1 = default (off; default output stays byte-identical); wasm converter ignores",
    sample: "--patches=0",
    example: "./cjxl photo.png photo.jxl --patches=0",
    desc: "Disable/enable patches generation. 0 = disable. 1 = enable. Default = encoder chooses.",
  },
  {
    group: "Options for experimentation / benchmarking",
    syntax: "--frame_indexing=INDICES",
    name: "--frame_indexing",
    short: "",
    status: "supported",
    note: "native cjxl: appends the single-frame jxli box (OFCi = codestream header length, TNUM=1, TDEN=1000, Ti=0, Fi=1) when it starts with 1; wasm converter ignores",
    sample: "--frame_indexing=1",
    example: "./cjxl photo.png photo.jxl --frame_indexing=1",
    desc: "INDICES is of the form '^(0*|1[01]*)'. The i-th position indicates whether the i-th frame will be indexed in the frame index box.",
  },
  {
    group: "Options for experimentation / benchmarking",
    syntax: "--allow_expert_options",
    name: "--allow_expert_options",
    short: "",
    status: "partial",
    note: "allows --effort=11",
    sample: "--allow_expert_options",
    example: "./cjxl photo.png photo.jxl --allow_expert_options --effort=11",
    desc: "Allow setting effort to 11 for somewhat denser lossless compression at an extreme compute cost.",
  },
  {
    group: "Options for experimentation / benchmarking",
    syntax: "--disable_perceptual_optimizations",
    name: "--disable_perceptual_optimizations",
    short: "",
    status: "supported",
    note: "native cjxl (VarDCT): encodes with the original profile (not XYB) and disables perceptual heuristics (gaborish/EPF defaults, AQ, CfL, invisible-pixel simplification); explicit dots/patches fail with Error.Unsupported; wasm converter ignores",
    sample: "--disable_perceptual_optimizations",
    example: "./cjxl photo.png photo.jxl --disable_perceptual_optimizations",
    desc: "Disable perceptual optimizations.",
  },
  {
    group: "Modular mode options",
    syntax: "-I PERCENT, --iterations=PERCENT",
    name: "--iterations",
    short: "-I",
    status: "supported",
    note: "native cjxl (modular): -1 automatic, 0 disables the MA tree, 1..100 percent of pixels sampled for tree learning; wasm converter applies",
    sample: "--iterations=10",
    example: "./cjxl photo.png photo.jxl -I 10",
    desc: "Percentage of pixels used to learn MA trees, default = -1. -1 = encoder chooses. 0 = don't use MA trees. Higher values use more memory and may result in better compression.",
  },
  {
    group: "Modular mode options",
    syntax: "-C -1..41, --modular_colorspace=-1..41",
    name: "--modular_colorspace",
    short: "-C",
    status: "supported",
    note: "native cjxl (modular): -1 automatic, 0 = no RCT, 1..41 = forced RCT; wasm converter applies",
    sample: "--modular_colorspace=6",
    example: "./cjxl photo.png photo.jxl -C 6",
    desc: "Color transform, default = -1. -1 = try several per group, depending on effort. 0 = RGB (none). 1 .. 41 = fixed RCT. 6 = YCoCg.",
  },
  {
    group: "Modular mode options",
    syntax: "-g -1..3, --modular_group_size=-1..3",
    name: "--modular_group_size",
    short: "-g",
    status: "supported",
    note: "native cjxl (modular): -1 automatic, 0..3 group_size_shift (128 << shift); wasm converter applies",
    sample: "--modular_group_size=1",
    example: "./cjxl photo.png photo.jxl -g 1",
    desc: "Group size, default = -1. -1 = encoder chooses. 0 = 128x128. 1 = 256x256. 2 = 512x512. 3 = 1024x1024.",
  },
  {
    group: "Modular mode options",
    syntax: "-P 0..15, --modular_predictor=0..15",
    name: "--modular_predictor",
    short: "-P",
    status: "supported",
    note: "native cjxl (modular): -1 automatic, 0..13 fixed predictor, 14 best of 5/6, 15 variable per context leaf; wasm converter applies",
    sample: "--modular_predictor=5",
    example: "./cjxl photo.png photo.jxl -P 5",
    desc: "Predictor(s) to use. 0 = zero. 1 = left. 2 = top. 3 = avg0. 4 = select. 5 = gradient. 6 = weighted. 7 = topright. 8 = topleft. 9 = leftleft. 10 = avg1. 11 = avg2. 12 = avg3. 13 = toptop predictive average. 14 = mix 5 and 6. 15 = mix everything. Default = 14 at effort < 10 and 15 at effort 10.",
  },
  {
    group: "Modular mode options",
    syntax: "-E -1..11, --modular_nb_prev_channels=-1..11",
    name: "--modular_nb_prev_channels",
    short: "-E",
    status: "supported",
    note: "native cjxl (modular): -1 default, 0 = none, 1 = one, 2..11 = two previous-channel properties; wasm converter applies",
    sample: "--modular_nb_prev_channels=-1",
    example: "./cjxl photo.png photo.jxl -E -1",
    desc: "Maximum number of previous-channel MA tree properties to use, default -1. -1 = encoder chooses.",
  },
  {
    group: "Modular mode options",
    syntax: "--modular_palette_colors=COLORS",
    name: "--modular_palette_colors",
    short: "",
    status: "supported",
    note: "native cjxl (modular): -1 default, 0 disables the palette, N caps the palette at N colours; wasm converter applies",
    sample: "--modular_palette_colors=16",
    example: "./cjxl photo.png photo.jxl --modular_palette_colors=16",
    desc: "Use palette if number of colors is smaller than or equal to this.",
  },
  {
    group: "Modular mode options",
    syntax: "--modular_lossy_palette",
    name: "--modular_lossy_palette",
    short: "",
    status: "supported",
    note: "native cjxl (modular): builds a lossy palette with explicit colours, explicit delta palette entries (AverageAll predictor 13) and the implicit cube palette; wasm converter applies",
    sample: "--modular_lossy_palette",
    example: "./cjxl photo.png photo.jxl --modular_lossy_palette",
    desc: "Use delta palette in a lossy way; it is recommended to also set --modular_palette_colors=0 with this option to use the default palette only.",
  },
  {
    group: "Modular mode options",
    syntax: "-X PERCENT, --pre-compact=PERCENT",
    name: "--pre-compact",
    short: "-X",
    status: "supported",
    note: "native cjxl (modular): global channel palette when distinct sample values are below PERCENT of the nominal range; wasm converter applies",
    sample: "--pre-compact=10",
    example: "./cjxl photo.png photo.jxl -X 10",
    desc: "Use global channel palette if the number of sample values is smaller than this percentage of the nominal range.",
  },
  {
    group: "Modular mode options",
    syntax: "-Y PERCENT, --post-compact=PERCENT",
    name: "--post-compact",
    short: "-Y",
    status: "supported",
    note: "native cjxl (modular): local (per-group) channel palettes in the HF group sections when distinct sample values are below PERCENT of the nominal range; wasm converter applies",
    sample: "--post-compact=10",
    example: "./cjxl photo.png photo.jxl -Y 10",
    desc: "Use local (per-group) channel palette if the number of sample values is smaller than this percentage of the nominal range.",
  },
  {
    group: "Modular mode options",
    syntax: "-R 0|1, --responsive=0|1",
    name: "--responsive",
    short: "-R",
    status: "supported",
    note: "native cjxl (modular): 1 enables squeeze and default RCT 6, 0 disables, -1 default; wasm converter applies",
    sample: "--responsive=1",
    example: "./cjxl photo.png photo.jxl -R 1",
    desc: "0 = don't apply the Squeeze transform. Default for lossless output. 1 = apply the Squeeze transform. Default for lossy output.",
  },
]

const DJXL_OPTIONS = [
  {
    group: "Basic options",
    syntax: "--output_format=OUTPUT_FORMAT_DESC",
    name: "--output_format",
    short: "",
    status: "supported",
    note: "png/apng, jpg/jpeg (lossless jbrd reconstruction when present), pnm family, pgx, npy, exr, exif/xmp/jumbf",
    sample: "--output_format=png",
    example: "./djxl in.jxl out.png --output_format=png",
    desc: "Set the output format. This overrides the output format detected from a potential file extension in the OUTPUT filename. Must be one of png, apng, jpg, jpeg, npy, pgx, pam, pgm, ppm, pnm, pfm, exr, exif, xmp, xml, jumb, jumbf when converted to lower case.",
  },
  {
    group: "Basic options",
    syntax: "-V, --version",
    name: "--version",
    short: "-V",
    status: "supported",
    note: "prints version, exits",
    sample: "--version",
    example: "./djxl --version",
    desc: "Print version number and exit.",
  },
  {
    group: "Basic options",
    syntax: "--quiet",
    name: "--quiet",
    short: "",
    status: "supported",
    note: "silences stderr",
    sample: "--quiet",
    example: "./djxl in.jxl out.png --quiet",
    desc: "Silence output (except for errors).",
  },
  {
    group: "Basic options",
    syntax: "-v, --verbose",
    name: "--verbose",
    short: "-v",
    status: "supported",
    note: "repeatable; -vv = full help",
    sample: "--verbose",
    example: "./djxl in.jxl out.png --verbose",
    desc: "Verbose output; can be repeated and also applies to help (!).",
  },
  {
    group: "Advanced options",
    syntax: "--num_threads=N",
    name: "--num_threads",
    short: "",
    status: "supported",
    note: "caps decode/render workers: -1 default, 0 = 1 worker, N = min(N, pool)",
    sample: "--num_threads=0",
    example: "./djxl in.jxl out.png --num_threads=0",
    desc: "Number of worker threads (-1 == use machine default, 0 == do not use multithreading).",
  },
  {
    group: "Advanced options",
    syntax: "--bits_per_sample=N",
    name: "--bits_per_sample",
    short: "",
    status: "supported",
    note: "PNG 8/16-bit; PNM bit depth",
    sample: "--bits_per_sample=8",
    example: "./djxl in.jxl out.png --bits_per_sample=8",
    desc: "Sets the output bit depth. The value 0 (default for PNM) means the original (input) bit depth. The value -1 (default for other codecs) means it depends on the output format capabilities and the input bit depth (e.g. decoding a 12-bit image to PNG will produce a 16-bit PNG).",
  },
  {
    group: "Advanced options",
    syntax: "--display_nits=N",
    name: "--display_nits",
    short: "",
    status: "supported",
    note: "Rec.2408 tone map to peak nits; 0 = off; native and wasm",
    sample: "--display_nits=255",
    example: "./djxl in.jxl out.png --display_nits=255",
    desc: "If set to a non-zero value, tone maps the image the given peak display luminance.",
  },
  {
    group: "Advanced options",
    syntax: "--color_space=COLORSPACE_DESC",
    name: "--color_space",
    short: "",
    status: "supported",
    note: "matrix/TRC ICC transforms; invalid description fails with Failed to parse color space <x>.; native and wasm",
    sample: "--color_space=RGB_D65_SRG_Per_SRG",
    example: "./djxl in.jxl out.png --color_space=RGB_D65_SRG_Per_SRG",
    desc: "Sets the desired output color space of the image. For example: --color_space=RGB_D65_SRG_Per_SRG is sRGB with perceptual rendering intent --color_space=RGB_D65_202_Rel_PeQ is Rec.2100 PQ with relative rendering intent",
  },
  {
    group: "Advanced options",
    syntax: "-s 1|2|4|8, --downsampling=1|2|4|8",
    name: "--downsampling",
    short: "-s",
    status: "supported",
    note: "native djxl: libjxl progressive-pass hint (full output dimensions; ds8 DC pause); wasm converter maps 2/4/8 to downsampling_shift 1/2/3",
    sample: "--downsampling=2",
    example: "./djxl in.jxl out.png --downsampling=2",
    desc: "If the input JXL stream contains hints for target downsampling ratios, only decode what is needed to produce an image intended for this downsampling ratio. Native djxl follows libjxl's progressive-pass pause points (full output dimensions); the wasm converter applies real output downsampling (1/2/4/8).",
  },
  {
    group: "Advanced options",
    syntax: "--allow_partial_files",
    name: "--allow_partial_files",
    short: "",
    status: "supported",
    note: "native djxl: partial progressive decode; truncated non-progressive files still error; wasm converter applies",
    sample: "--allow_partial_files",
    example: "./djxl in.jxl out.png --allow_partial_files",
    desc: "Allow decoding of truncated files.",
  },
  {
    group: "Advanced options",
    syntax: "-j, --pixels_to_jpeg",
    name: "--pixels_to_jpeg",
    short: "-j",
    status: "supported",
    note: "native djxl: decodes to pixels and writes a lossy JPEG via pkg/image jpeg_encode (baseline 4:4:4, default quality 95); skips the lossless-reconstruction fallback warning; wasm converter ignores",
    sample: "--pixels_to_jpeg",
    example: "./djxl in.jxl out.jpg --pixels_to_jpeg",
    desc: "By default, if the input JXL is a recompressed JPEG file, djxl reconstructs that JPEG file. This flag causes the decoder to instead decode to pixels and encode a new (lossy) JPEG.",
  },
  {
    group: "Advanced options",
    syntax: "-J, --reconstruct_jpeg",
    name: "--reconstruct_jpeg",
    short: "-J",
    status: "supported",
    note: "native djxl: losslessly reconstructs the original JPEG from the jbrd box (byte-identical to /usr/sbin/djxl on corpus jbrd files); validates JPEG output and that --pixels_to_jpeg/--jpeg_quality are absent; fails with Error: could not decode losslessly to JPEG. (exit 1) without jbrd; wasm converter ignores",
    sample: "--reconstruct_jpeg",
    example: "./djxl in.jxl out.jpg --reconstruct_jpeg",
    desc: "Losslessly reconstruct a JPEG if possible, and fail otherwise.",
  },
  {
    group: "Advanced options",
    syntax: "-q N, --jpeg_quality=N",
    name: "--jpeg_quality",
    short: "-q",
    status: "supported",
    note: "native djxl: JPEG quality 1..100 (0 clamps to 1, default 95; >100 fails with Encode failed); implies --pixels_to_jpeg; wasm converter ignores",
    sample: "--jpeg_quality=95",
    example: "./djxl in.jxl out.jpg --jpeg_quality=95",
    desc: "Sets the JPEG output quality, default is 95. Setting this option implies --pixels_to_jpeg.",
  },
  {
    group: "Advanced options",
    syntax: "-h, --help",
    name: "--help",
    short: "-h",
    status: "supported",
    note: "-vv = all options",
    sample: "--help",
    example: "./djxl --help",
    desc: "Prints this help message. Add -v (up to a total of 2 times) to see more options.",
  },
  {
    group: "Options for experimentation / benchmarking",
    syntax: "--num_reps=N",
    name: "--num_reps",
    short: "",
    status: "supported",
    note: "decodes N times (default 1)",
    sample: "--num_reps=2",
    example: "./djxl in.jxl out.png --num_reps=2",
    desc: "Sets the number of times to decompress the image. Useful for benchmarking. Default is 1.",
  },
  {
    group: "Options for experimentation / benchmarking",
    syntax: "--disable_output",
    name: "--disable_output",
    short: "",
    status: "supported",
    note: "decode, write nothing",
    sample: "--disable_output",
    example: "./djxl in.jxl out.png --disable_output",
    desc: "No output file will be written (for benchmarking)",
  },
  {
    group: "Options for experimentation / benchmarking",
    syntax: "--output_extra_channels",
    name: "--output_extra_channels",
    short: "",
    status: "supported",
    note: "extra channels as -ecN files (alpha in APNG/PAM)",
    sample: "--output_extra_channels",
    example: "./djxl in.jxl out.png --output_extra_channels",
    desc: "If set, all extra channels will be written either as part of the main output file (e.g. alpha channel in png) or as separate output files with suffix -ecN in their names. If not set, the (first) alpha channel will only be written when the output format supports alpha channels and all other extra channels won't be decoded. Files are concatenated when outputting to stdout. Only has an effect when decoding to (A)PNG or PPM/PNM/PFM/PAM",
  },
  {
    group: "Options for experimentation / benchmarking",
    syntax: "--output_frames",
    name: "--output_frames",
    short: "",
    status: "supported",
    note: "frames as -N files or APNG",
    sample: "--output_frames",
    example: "./djxl in.jxl out.png --output_frames",
    desc: "If set, all frames will be written either as part of the main output file if that supports animation, or as separate output files with suffix -N in their names. Files are concatenated when outputting to stdout.",
  },
  {
    group: "Options for experimentation / benchmarking",
    syntax: "--use_sjpeg",
    name: "--use_sjpeg",
    short: "",
    status: "partial",
    note: "accepted; pkg/image has no sjpeg path, so the normal JPEG encoder is used; wasm converter ignores",
    sample: "--use_sjpeg",
    example: "./djxl in.jxl out.jpg --use_sjpeg",
    desc: "Use sjpeg instead of libjpeg for JPEG output.",
  },
  {
    group: "Options for experimentation / benchmarking",
    syntax: "--norender_spotcolors",
    name: "--norender_spotcolors",
    short: "",
    status: "supported",
    note: "disables spot-colour rendering; native and wasm",
    sample: "--norender_spotcolors",
    example: "./djxl in.jxl out.png --norender_spotcolors",
    desc: "Disables rendering of spot colors.",
  },
  {
    group: "Options for experimentation / benchmarking",
    syntax: "--no_coalescing",
    name: "--no_coalescing",
    short: "",
    status: "supported",
    note: "writes one output per layer with libjxl names; native and wasm",
    sample: "--no_coalescing",
    example: "./djxl in.jxl out.png --no_coalescing",
    desc: "Disables coalescing of layers.",
  },
  {
    group: "Options for experimentation / benchmarking",
    syntax: "--preview_out=FILENAME",
    name: "--preview_out",
    short: "",
    status: "partial",
    note: "writes preview only for .npy output",
    sample: "--preview_out=preview.npy",
    example: "./djxl in.jxl out.npy --preview_out=preview.npy",
    desc: "If specified, writes the preview image to this file.",
  },
  {
    group: "Options for experimentation / benchmarking",
    syntax: "--icc_out=FILENAME",
    name: "--icc_out",
    short: "",
    status: "supported",
    note: "writes output ICC profile (synthesized when needed)",
    sample: "--icc_out=image.icc",
    example: "./djxl in.jxl out.png --icc_out=image.icc",
    desc: "If specified, writes the ICC profile of the decoded image to this file.",
  },
  {
    group: "Options for experimentation / benchmarking",
    syntax: "--orig_icc_out=FILENAME",
    name: "--orig_icc_out",
    short: "",
    status: "supported",
    note: "writes original ICC profile",
    sample: "--orig_icc_out=image.icc",
    example: "./djxl in.jxl out.png --orig_icc_out=image.icc",
    desc: "If specified, writes the ICC profile of the original image to this file This can be different from the ICC profile of the decoded image if --color_space was specified.",
  },
  {
    group: "Options for experimentation / benchmarking",
    syntax: "--metadata_out=FILENAME",
    name: "--metadata_out",
    short: "",
    status: "partial",
    note: "JSON for .npy output",
    sample: "--metadata_out=meta.json",
    example: "./djxl in.jxl out.npy --metadata_out=meta.json",
    desc: "If specified, writes metadata info to a JSON file. Used by the conformance test script",
  },
  {
    group: "Options for experimentation / benchmarking",
    syntax: "--background=#NNNNNN",
    name: "--background",
    short: "",
    status: "supported",
    note: "black | white | #RRGGBB; needs --alpha_blend",
    sample: "--background=#ff0000",
    example: "./djxl --alpha_blend --background=#ff0000 in.jxl out.png",
    desc: "Specifies the background color for the --alpha_blend option. Recognized values are 'black', 'white' (default), or '#NNNNNN'",
  },
  {
    group: "Options for experimentation / benchmarking",
    syntax: "--alpha_blend",
    name: "--alpha_blend",
    short: "",
    status: "supported",
    note: "blends first alpha channel onto --background",
    sample: "--alpha_blend",
    example: "./djxl --alpha_blend --background=white in.jxl out.png",
    desc: "Blends alpha channel with the color image using background color specified by --background (default is white).",
  },
  {
    group: "Options for experimentation / benchmarking",
    syntax: "--print_read_bytes",
    name: "--print_read_bytes",
    short: "",
    status: "supported",
    note: "prints decoded bytes",
    sample: "--print_read_bytes",
    example: "./djxl in.jxl out.png --print_read_bytes",
    desc: "Print total number of decoded bytes.",
  },
]

// Documented reference option counts for the drop-in CLI tools whose option data is not
// embedded in this file (blxl is the combined CLI of these four tools, so it has no
// separate parity card):
// - jxltran: 68 documented options; all implemented, including --brob=compress via the native libbrotlienc shim
// - cjxl_tiny: 1 documented option (-d)
const CLI_PARITY_FIXED = {
  jxltran: { supported: 68, partial: 0, ignored: 0, total: 68, detail: 'All 68 documented options implemented, including --brob=compress via the native libbrotlienc shim' },
  cjxl_tiny: { supported: 1, partial: 0, ignored: 0, total: 1, detail: 'Reference documents only -d DISTANCE; implemented (1/1).' },
}

function parityCounts(options) {
  const supported = options.filter((o) => o.status === 'supported').length
  const partial = options.filter((o) => o.status === 'partial').length
  const ignored = options.filter((o) => o.status === 'ignored').length
  return { supported, partial, ignored, total: options.length }
}

function parityPercent(value, total) {
  return total > 0 ? Math.round((value / total) * 100) : 0
}

// Parity = fully supported / documented reference options. Partial and ignored options are
// shown as secondary detail but do not count as parity.
// cjxl and djxl come from CJXL_OPTIONS / DJXL_OPTIONS so they never drift from the option suites.
function parityNote(key, e) {
  if (key === 'djxl') {
    return `${e.partial} partial · .npy-only flags not implemented yet · --use_sjpeg blocked on Blood pkg/image`
  }
  if (key === 'cjxl') {
    return `${e.partial} partial`
  }
  if (key === 'jxltran') return 'all options implemented, including --brob=compress'
  return '100% = 1/1: only -d DISTANCE (0 = lossless, >0 VarDCT tiny)'
}

function cliParityEntries() {
  const raw = [
    {
      key: 'djxl',
      ...parityCounts(DJXL_OPTIONS),
      detail: '3 partial: --use_sjpeg blocked on Blood pkg/image (no sjpeg path); .npy-only --preview_out/--metadata_out not implemented yet',
    },
    {
      key: 'cjxl',
      ...parityCounts(CJXL_OPTIONS),
      detail: '9 partial (reduced semantics: --distance/--quality tiny-derived VarDCT, --modular, --dec-hints, --buffering, --streaming_input/--streaming_output, --output_mode, --allow_expert_options); lossless JPEG transcode: baseline and progressive 8-bit 1/3-component JPEG, 4:4:4/4:2:2/4:2:0, jbrd + reconstruction options',
    },
    { key: 'jxltran', ...CLI_PARITY_FIXED.jxltran },
    { key: 'cjxl_tiny', ...CLI_PARITY_FIXED.cjxl_tiny },
  ]
  return raw.map((e) => {
    const parity = e.supported
    return {
      ...e,
      parity,
      parityPct: parityPercent(parity, e.total),
      note: parityNote(e.key, e),
    }
  })
}

function parityDetailLabel(e) {
  const parts = [`${e.supported}/${e.total} supported`]
  if (e.partial > 0) parts.push(`${e.partial} partial`)
  if (e.ignored > 0) parts.push(`${e.ignored} ignored`)
  return parts.join(' · ')
}

const DECODER_FEATURES = [
  ['entropy', 'hybrid uint, huffman, ANS, context maps, LZ77'],
  ['modular', 'MA tree, predictors, RCT, palette, squeeze, multi-group tiles, local (per-stream) transforms in non-global GroupHeaders'],
  ['VarDCT', 'IDCT 2–256, rDCT, AFV, Hornuss, dequant, block context, LF/HF, groups, LF smoothing'],
  ['render', 'gaborish, EPF, upsampling, chroma 4:2:0/4:2:2/4:4:0, YCbCr, XYB→RGB, CMS colour transforms, Rec.2408 tone mapping, dither, orientation'],
  ['features', 'patches, splines, blending, noise synthesis'],
  ['frames', 'multi-frame/animation, 4 reference slots, LF frames, preview frames, progressive VarDCT, partial decode'],
  ['channels', 'alpha/spot channels, ICC parsing, float bit depths, frame name/duration, premultiplied alpha'],
  ['output', 'PNG/APNG, JPG/JPEG (lossless jbrd reconstruction when present), PNM family, PGX, NPY, EXR (OpenEXR 2.0 scanline, HALF B,G,R or A,B,G,R, NO_COMPRESSION; header attributes including dataWindow/displayWindow, chromaticities and whiteLuminance; forces linear RGB_D65_SRG_Rel_Lin, warns `Warning: colorspace ignored for EXR output` on conflicting --color_space; premultiplies RGB when alpha is unassociated), EXIF/XMP/JUMBF'],
  ['api', 'decode_codestream, decode_codestream_f32, decode_codestream16, decode_codestream_frames_f32, decode_codestream_f32_partial, decode_codestream_f32_with_callback, streaming Decoder (BOX/BOX_COMPLETE/FRAME_PROGRESSION/JPEG_RECONSTRUCTION events, box getters, opt-in output-buffer statuses via Decoder.use_output_buffers(true): NeedPreviewOutBuffer, NeedImageOutBuffer, BoxNeedMoreOutput, JpegNeedMoreOutput, with set_*_buffer/get_*_buffer), parse_jxl_file, metadata_out, preview_out, icc_out, orig_icc_out, no_coalescing, APNG, File.has_box'],
]

const ENCODER_FACTS = [
  'lossless modular · 1–16 bit · 1/2/3/4 channels · multi-group',
  'VarDCT lossy: cjxl -d > 0 · distance, --effort (quant field, CfL, AQ), --resampling/--already_downsampled, --epf, --gaborish, --faster_decoding, --intensity_target, --container; -d 0 stays lossless modular',
  'progressive: --progressive (-p) · --progressive_ac (3 passes, 4/2 downsampling) · --qprogressive_ac (2 passes, shift 1, downsampling 2) · --progressive_dc (VarDCT LF frames 1/2) · --group_order/--center_x/--center_y (center-first TOC)',
  'parity options: --ec_resampling · --upsampling_mode (0 nearest, 1 pixel dots) · --keep_invisible · --alpha_distance · --output_mode (2 = jxlp) · --num_reps · --frame_indexing',
  'VarDCT options: --dots/--patches (explicit 0/1 dot and patch dictionaries) · --disable_perceptual_optimizations (original profile, no perceptual heuristics) · --override_bitdepth (0 input, 32 float32, 1..24 integer)',
  'modular tuning: --modular_predictor · --modular_colorspace · --modular_group_size · --modular_nb_prev_channels · --modular_palette_colors · --modular_lossy_palette · --pre-compact · --post-compact · --iterations · --responsive',
  'lossy modular: --modular=1 -d >0 writes XYB modular (custom LF quant factors); -d 0 stays lossless modular',
  'extra channels: ExtraChannelOptions (Alpha/Depth/SpotColor/SelectionMask/Black/CFA/Thermal, name, dim_shift, spot colour, CFA channel, bit depth, per-channel distance) via EncodeOptions.extra_channels, VardctOptions.extra_channels and EncoderFrameSettings.extra_channels',
  'tiny encoder: encode_tiny_f32 · encode_tiny_alpha_f32 · encode_tiny_rgba_f32 · encode_tiny_animation_f32 (TinyAnimationFrame: rgb, alpha, duration, name)',
  'streaming hints: --streaming_input (PPM/PGM, fallback warning) · --streaming_output (buffered) · --buffering (-1..3 hint)',
  'encode speed: encoder pass 2 (cdbc078, merged a0a642e): 35 PNGs 20,491.7 ms → 8.718 s ± 0.047 s default threads (5.36x vs original 46,729.1 ms), peak RSS 830.2 → 563.9 MiB; BLOOD_THREADS=1 39,285.9 → 23.692 s; 4-sample max ms flowers 199.7 → 180.82, night 363.2 → 169.93, codec_wiki 1601.3 → 642.90, gui 925.7 → 307.26; codec_wiki max RSS 707.8 → 438.70 MiB; output byte-identical 9,358,455 B vs libjxl 9,459,644 B (0.9893x)',
  'VarDCT alpha: modular extra channel · Gray and Gray+alpha stay Gray; --strip_alpha on both paths (native and wasm cjxl; wasm uses the default --alpha_distance=0)',
  'ANS entropy · MA-tree contexts · 14 predictors · RCT · palette · squeeze · modular LZ77 encoding',
  'ISOBMFF container · --container=0|1',
  'JPEG transcode: baseline/progressive 8-bit 1/3-component JPEG (4:4:4/4:2:2/4:2:0) → VarDCT JPEG-transcode codestream + jbrd; --allow_jpeg_reconstruction=0 drops jbrd; unsupported JPEGs fall back to pixel encode',
  'input formats: PNG 1/2/4/8/16-bit, interlaced, tRNS, metadata · PNM · PAM · PFM · PGX · JPEG (Blood pkg/image with native libjpeg fallback) · GIF · APNG (multi-frame animation, 8-bit and 16-bit) · WebP · JXL',
  'input decoding: WebP through Blood pkg/image (content-sniffed RIFF....WEBP); JPEG from Blood pkg/image with a native libjpeg fallback (blxl/native/jpeg_decode.c, blxl/jpeg_native.blood) for streams it rejects, plus metadata resync when an APP1 marker is missing its leading 0xFF',
  'animation: multi-frame GIF/APNG input (8-bit and 16-bit APNG) with per-frame alpha, durations and loop count on both modular lossless (-d 0/--modular=1) and VarDCT lossy paths',
  'metadata boxes: ICC / Exif / XMP / JUMBF (CLI and library API)',
  'metadata box compression: --compress_boxes (default on) wraps Exif/XMP in brob; --compress_boxes=0 leaves raw boxes; --brotli_effort 0..11 default 9 (negative maps to 4) via jxl/native/brotli_shim.c (system libbrotlienc on native targets, wasm stub)',
  'metadata options: -x color_space / icc_pathname / exif / xmp / jumbf / strip',
  'EncodeOptions: frame_name, extra_channel_name, alpha_associated, codestream_level · cjxl --codestream_level=5|10, --premultiply=-1|0|1',
  'intrinsic size metadata: EncodeOptions.intrinsic_xsize/intrinsic_ysize and VardctOptions.intrinsic_xsize/intrinsic_ysize (default 0) write have_intrinsic_size; DecodedImage, DecodedImage16 and DecodedImageF32 expose intrinsic_width/intrinsic_height (0 when absent) plus intrinsic_size(metadata)',
  'stateful Encoder library API in jxl/api/encoder.blood: basic info, per-frame settings, metadata boxes, stats, process_output_with_callback row callback, modular lossless and VarDCT sRGB/f32 paths; single-frame RGB/RGBA; EncoderFrameSettings exposes extra_channels, modular_lossy_palette, pre_compact/post_compact and modular (XYB lossy at distance > 0)',
  'round-trips through Blood blxl · Rust jxl-rs jxl_cli · C++ libjxl djxl',
]

const LIMITATIONS = [
  ['blood', 'Blocked on Blood 0.0.25: target-architecture conditional compilation is unavailable for pure-Blood code (blxl is Blood plus small native C helpers in jxl/native/quant_bias.c, jxl/native/brotli_shim.c and blxl/native/jpeg_decode.c, no unsafe; brotli_shim.c links system libbrotlienc on native targets with a wasm stub, jpeg_decode.c links system libjpeg on native targets with wasm stubs, and the pure-Blood reciprocal fallback in jxl/vardct/approx_rcp.blood cannot be gated per target) and wasm FMA falls back to software fmaf.'],
  ['encoder', 'VarDCT lossy uses the libjxl-tiny-derived encoder; native cjxl supports VarDCT alpha (modular extra channel), Gray/Gray+alpha, resampling, EPF/gaborish/faster_decoding, intensity_target, CfL/AQ, progressive AC/DC (--progressive, --progressive_ac, --qprogressive_ac, --progressive_dc), center-first group order (--group_order/--center_x/--center_y), ec_resampling, upsampling_mode, keep_invisible, alpha_distance, modular tuning, --modular_lossy_palette, --pre-compact, --post-compact, --dots, --patches, --disable_perceptual_optimizations, --override_bitdepth, output_mode, streaming hints, num_reps, frame_indexing, --compress_boxes/--brotli_effort, --photon_noise_iso and --noise. Modular lossy: --modular=1 -d >0 writes XYB modular (custom LF quant factors), while -d 0 stays lossless modular. Extra channels: ExtraChannelOptions (Alpha/Depth/SpotColor/SelectionMask/Black/CFA/Thermal, name, dim_shift, spot colour, CFA channel, bit depth, per-channel distance) via EncodeOptions.extra_channels, VardctOptions.extra_channels and EncoderFrameSettings.extra_channels. Exif/XMP/ICC read from raw JPEG/GIF segments (no Extended XMP); WebP input is decoded through Blood pkg/image; JPEG input uses Blood pkg/image with a native libjpeg fallback (blxl/native/jpeg_decode.c) for streams it rejects, and metadata scanning resyncs when an APP1 marker is missing its leading 0xFF; multi-frame GIF/APNG animation input (8-bit and 16-bit APNG) with per-frame alpha, durations and loop count on both modular lossless (-d 0/--modular=1) and VarDCT lossy paths; lossless JPEG transcode is pure Blood (jxl/jpeg/jpeg_reader.blood, jxl/encode/jpeg_transcode.blood): baseline and progressive 8-bit 1-component grayscale or 3-component YCbCr JPEG, 4:4:4 / 4:2:2 / 4:2:0, restart intervals, multi-group/multi-LF-group, Exif/XMP/ICC/orientation passthrough and typed APP markers, writing the JPEG-transcode codestream plus jbrd (--allow_jpeg_reconstruction=0 drops jbrd). Unsupported JPEGs fall back to pixel encoding without jbrd: arithmetic-coded, 4-component CMYK/YCCK, non-8-bit precision, missing DHT, invalid sampling factors, malformed scan layouts and progressive scans with Al > 10; oversized tail_data (>4,260,096 bytes) fails transcode like libjxl. --lossless_jpeg=0 uses the pixel path, --container=0 still emits a container in transcode mode when jbrd or metadata is stored, and --modular=1 with --lossless_jpeg=1 at -d 0 still transcodes. The wasm converter encodes RGBA VarDCT alpha as a lossless modular extra channel and forwards the single-output cjxl options supported by jxl_wasm/main.blood (see its header).'],
  ['decoder', '120/120 corpus within 6.1e-5 (max 5.9773e-05). CMS converts matrix/TRC and LUT-based ICC profiles (mft1/mft2/mft3/mAB/mBA in A2B0/B2A0, PCS XYZ/Lab) and CMYK with ExtraChannel.Black; --display_nits applies the Rec.2408 tone map. JPEG output is implemented: lossless reconstruction from jbrd for .jpg/.jpeg/--output_format=jpg|jpeg and -J/--reconstruct_jpeg, plus pixel output (-j/--pixels_to_jpeg, -q/--jpeg_quality; grayscale input writes 3-component RGB). Resampled JPEGs reconstruct at the post-upsampling frame size, byte-identical to libjxl djxl (girl-lossless-resampling2.jxl: 3,823 B from site/fixtures/girl-lossless.jpg via /usr/sbin/cjxl --quiet --resampling=2 → 4,849 B 288x288 JPEG); XYB and Modular codestreams with valid jbrd return Error.Unsupported like libjxl, and non-1/3 component JPEGs stay rejected. The non-quiet djxl stats line reports reconstructed JPEG dimensions (288x288) where libjxl reports codestream dimensions (576x576) — cosmetic only, not a reconstruction failure. Streaming events: BOX, BOX_COMPLETE, FRAME_PROGRESSION and JPEG_RECONSTRUCTION; opt-in output-buffer statuses via Decoder.use_output_buffers(true): NeedPreviewOutBuffer, NeedImageOutBuffer, BoxNeedMoreOutput, JpegNeedMoreOutput, with set_*_buffer/get_*_buffer.'],
  ['cli', '--num_threads is honored by djxl and cjxl. --color_space, --display_nits, --allow_partial_files and --no_coalescing are wired in djxl (native and wasm); --reconstruct_jpeg/-J is supported in native djxl (wasm converter ignores). cjxl honors --codestream_level, --premultiply, --strip_alpha, --intensity_target, --resampling, --already_downsampled, --epf, --gaborish, --faster_decoding, --effort, --progressive/-p, --progressive_ac, --qprogressive_ac, --progressive_dc, --group_order, --center_x, --center_y, --ec_resampling, --upsampling_mode, --keep_invisible, --alpha_distance, --modular_predictor, --modular_colorspace, --modular_group_size, --modular_nb_prev_channels, --modular_palette_colors, --modular_lossy_palette, --pre-compact, --post-compact, --iterations, --responsive, --dots, --patches, --disable_perceptual_optimizations, --override_bitdepth, --output_mode, --streaming_input, --streaming_output, --buffering, --num_reps, --frame_indexing, --compress_boxes, --brotli_effort, --photon_noise_iso, --noise, --lossless_jpeg, --allow_jpeg_reconstruction, --jpeg_reconstruction_lfs and --jpeg_reconstruction_cfl (the wasm converter forwards the single-output cjxl options: --distance/--quality, --effort, --container, --modular, --num_threads, --progressive/--progressive_ac/--qprogressive_ac/--progressive_dc, --group_order/--center_x/--center_y, --resampling/--already_downsampled, --epf, --gaborish, --faster_decoding, --intensity_target, --alpha_distance, --ec_resampling, --upsampling_mode, --keep_invisible, --photon_noise_iso, --noise, --codestream_level, --premultiply/--alpha_associated, --strip_alpha, --modular_predictor, --modular_colorspace, --modular_group_size, --modular_nb_prev_channels, --modular_palette_colors, --modular_lossy_palette, --pre-compact, --post-compact, --iterations, --responsive and --allow_expert_options validation; it still ignores --compress_boxes, --brotli_effort, -x/--dec-hints, --num_reps, --streaming_input, --streaming_output, --buffering, --output_mode, --frame_indexing, --lossless_jpeg/reconstruction flags, --dots, --patches, --disable_perceptual_optimizations and --override_bitdepth; see jxl_wasm/main.blood). jxltran honors --brob=compress and --brob=decompress via the native libbrotlienc shim. --downsampling is wired in native djxl (libjxl progressive-pass hint, full output dimensions; ds8 DC pause) and mapped to downsampling_shift in the wasm converter. All documented cjxl flags are implemented.'],
  ['performance', 'Two decode passes closed the post-parity gap: scratch reuse, straight-line 8/16/32-point IDCT kernels, f32 approx reciprocal correction and vector dequant fast path, then eight-column f32x8 IDCT for 64/128/256 blocks, vectorized RGB/RGBA interleave, zero-clone patch planes and streamed 8-bit XYB decode. Measured native single-thread has_permutation -16.2%, tirr_photo -20.8%, max-thread tirr_photo -27.2%; 8-bit PPM has_permutation -19.3% time / -18.3% RSS, zoltan -12.0% / -13.9%. Third decode pass (merged at 35bbc5d, branch commits db28c59 and 8c0b8e5): bitset MA-tree matcher, in-place RCT, row-wise staging and fewer plane copies; 184-file corpus 14,534.11 → 13,267.83 ms (-8.7%) threads 1 and 4,837.90 → 4,186.42 ms (-13.5%) max, 4 new outputs (e.g. codec_wiki max 115.45 → 75.14 ms, RSS 214.1 → 168.2 MiB), bit-exact on 188 files. Decoder pass 2 (312fa70, merged e9dbf47): general row-streaming f32 decode/output (StreamRowsInfo, stream_rows_info, decode_codestream_f32_rows, stream_frame_planes, stream_interleave_rows) so CLI .npy writes row chunks without full interleaved materialization; release_non_output_buffers; bitset matcher loops over real property count; WP cached xsize; hybrid_read_config_420 inline; AnsReader.read inlines alias decode body. Verified bit-exact 188/188 files at threads 1 and max. CLI corpus threads=1 (2 reps min, same-run): 16,434.5 → 15,754.1 ms (-4.14%), mean peak RSS 51.96 → 43.73 MiB (-15.8%), wins vs jxl_cli 49/184 → 59/184, RSS wins 0/184 → 7/184; jxl_cli same-run 13,864.8 ms; in-process bench --corpus --runs 3: 13,262.96 → 13,008.40 ms (-1.92%); progressive_5 RSS 267.0 → 142.1 MiB; bitdepth_16 RSS 104.6 → 65.1 MiB; added streaming f32 rows test (+1). Blood still trails jxl_cli overall (15,754.1 vs 13,864.8 ms same-run). Encoder pass 2 (cdbc078, merged a0a642e): weighted SampleCache dedup (FNV-1a open addressing, multiplicity weights, adaptive probe disable), indexed property dispatch/validated CONTEXT_BIN_TABLE, candidate token stream reuse/preallocation, eager release of per-class buffers; 35-PNG encode 20,491.7 ms → 8.718 s ± 0.047 s default threads (5.36x vs original 46,729.1 ms), peak RSS 830.2 → 563.9 MiB; BLOOD_THREADS=1 39,285.9 → 23.692 s; output still byte-identical 9,358,455 B (35/35); 4-sample max ms flowers 199.7 → 180.82, night 363.2 → 169.93, codec_wiki 1601.3 → 642.90, gui 925.7 → 307.26; codec_wiki max RSS 707.8 → 438.70 MiB; context_bin test added (+1). Hot-loop LoopTrap checks removed (static profile total 1332/8670 → 1198/6700); full file-by-file idiomatic review complete (99 files, 863 insertions / 966 deletions). wasm is still somewhat slower than pre-parity because parity-required FMA lowers to software fmaf. Per-row decoder/encoder winners are highlighted in the benchmark tables and blxl is not fastest on every image. Pass 3 (encoder 861e370, decoder b848837, merged aac568d/db698f5) plus the native C 8-lane dequant bias helper (015c8d2, merged 0b85b6a) cut 35-PNG encode to 7.789 s / 499.7 MiB (output still 9,358,455 B) and 184-file CLI t1 decode 16,360.7 → 15,831.7 ms (-3.2%, 184/184 bit-exact; zoltan -6.0%, effort_3 -7.7%).'],
  ['site', 'no size cap; bounded by browser memory.'],
]

const ROADMAP = [
  'Target-architecture conditional compilation for pure-Blood code (blocked on Blood issues #270 and #3049); the kernels, Brotli and JPEG fallback use the small native C helpers jxl/native/quant_bias.c, jxl/native/brotli_shim.c and blxl/native/jpeg_decode.c.',
]

const GATES_OUTCOMES = [
  'blood check → ok: check',
  'blood test → picked=852 executed=852 passed=852 failed=0 (fresh run with BLOOD_NO_VERDICT_CACHE=1)',
  'bandage → no findings in 210 files · 2.1% duplicated, 69 suppressed',
  'bandage complexity → no findings in 210 files · 8 suppressed',
  'blood lint cli jxl blxl djxl cjxl jxltran cjxl_tiny tools jxl_wasm site bench → ok: 0 lint findings',
]

const STATUS_LABELS = {
  supported: 'supported',
  partial: 'partial',
  ignored: 'parsed, ignored',
  rejected: 'rejected',
}

const OPTION_GROUP_TITLES = {
  'Basic options': 'Basic Options',
  'Advanced options': 'Advanced Options',
  'More advanced options': 'More Advanced Options',
  'Options for experimentation / benchmarking': 'Options For Experimentation / Benchmarking',
  'Modular mode options': 'Modular Mode Options',
}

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
  previewNativeUrl: state(''),
  previewCanvas: state(null),
  previewDims: state(''),
  loading: state(false),
  loadingStage: state('reading'),
  loadingKind: state('decode'),
  jxlNative: state(false),
  activeEncodeCommand: state(DEFAULT_ENCODE_COMMAND),
  activeDecodeCommand: state(DEFAULT_DECODE_COMMAND),
  activeKind: state('decode'),
  errorMessage: state(''),
  hintMessage: state(''),
  gaugeQuality: state(''),
  gaugeTone: state('muted'),
  gaugeSpeed: state(''),
  gaugeParity: state(''),
  gaugeParityTone: state('muted'),
  gaugeNote: state(''),
  destructionText: state(''),
  destructionTone: state('muted'),
  destroyed: state(false),
  issueUrl: state(''),
  nativeMismatch: state(false),
  nativeMismatchReason: state(''),
  compareBefore: state(''),
  compareBeforeLabel: state('Original'),
  compareAfterLabel: state('Decoded'),
  imageWidth: state(1),
  imageHeight: state(1),
  downloadUrl: state(''),
  downloadName: state(''),
  tab: state(0),
  dragging: state(false),
  copied: state(false),
  sampleActive: state(''),
  benchData: state(null),
  benchError: state(false),
  corpusData: state(null),
  corpusError: state(false),
  benchTab: state(0),
  benchMode: state('max'),
  corpusSelected: state(null),
  corpusFilter: state('all'),
  corpusMetric: state('speed'),
  parityActive: state('djxl'),
  resultActive: state(0),
  blockedActive: state('target-arch'),
  codecDirection: state('decode'),
  codecMapStage: state('bitstream'),
  sizeInput: state(0),
  sizeOutput: state(0),
  sizeLabel: state(''),
}

const statusClass = derive(() => {
  if (ui.statusError.val) return 'status-line error'
  if (ui.status.val === STATUS_WORKING) return 'status-line working'
  return 'status-line'
})

const previewClass = derive(() => {
  let cls = 'preview-img'
  if (ui.previewUrl.val !== EMPTY_PIXEL) cls += ' has-image'
  return cls
})
const dropClass = derive(() => {
  let cls = 'dropzone'
  if (ui.previewUrl.val !== EMPTY_PIXEL || ui.loading.val) cls += ' has-preview'
  if (ui.dragging.val) cls += ' dragging'
  if (ui.destroyed.val) cls += ' destroyed'
  return cls
})

// Encode flows forward (pixels -> blocks -> bitstream); decode flows in reverse
// (bitstream -> ANS -> pixels). Each direction has its own phase wording and animation.
const LOADING_PHASES = {
  encode: [
    { key: 'reading', label: 'Reading Image', busy: 'reading image…' },
    { key: 'codec', label: 'Encoding', busy: 'encoding…' },
    { key: 'rendering', label: 'Rendering Preview', busy: 'rendering preview…' },
  ],
  decode: [
    { key: 'reading', label: 'Reading Codestream', busy: 'reading codestream…' },
    { key: 'codec', label: 'Decoding', busy: 'decoding…' },
    { key: 'rendering', label: 'Rendering Pixels', busy: 'rendering pixels…' },
  ],
}

function loadingDirection() {
  return ui.loadingKind.val === 'encode' ? 'encode' : 'decode'
}

function loadingLabel() {
  const phases = LOADING_PHASES[loadingDirection()]
  const phase = phases.find((p) => p.key === ui.loadingStage.val) || phases[0]
  return phase.busy
}

function phaseLabel(stage) {
  const phases = LOADING_PHASES[loadingDirection()]
  const phase = phases.find((p) => p.key === stage) || phases[0]
  return phase.label
}

function activeCommandLine() {
  return ui.activeKind.val === 'encode' ? ui.activeEncodeCommand.val : ui.activeDecodeCommand.val
}

function renderBadgeClass() {
  if (ui.nativeMismatch.val) return 'render-badge canvas'
  return ui.jxlNative.val ? 'render-badge native' : 'render-badge canvas'
}

function renderBadgeText() {
  if (ui.nativeMismatch.val) {
    return ui.nativeMismatchReason.val === 'unavailable'
      ? 'render: canvas (native JXL unavailable)'
      : 'render: canvas (native JXL mismatch)'
  }
  return ui.jxlNative.val ? 'render: native JXL' : 'render: canvas'
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

class KnownError extends Error {}

// ---------------------------------------------------------------------------
// Motion helpers (JS-opt-in, one-shot, <= 200 ms ease-out; reduced motion = final state)
// ---------------------------------------------------------------------------

const MOTION_MS = 180
const motionMedia = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null

function motionEnabled() {
  return !(motionMedia && motionMedia.matches)
}

const textAnimations = new WeakMap()

function formatCountToken(token, progress) {
  if (token.scientific) return token.raw
  const v = token.value * progress
  let s = token.decimals > 0 ? v.toFixed(token.decimals) : String(Math.round(v))
  if (token.commas) {
    const [intPart, frac] = s.split('.')
    s = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (frac ? `.${frac}` : '')
  }
  return s
}

// Tweens every number in `target` from 0 to its final value, then writes `target` verbatim.
function animateText(el, target) {
  if (!el) return
  const finalText = String(target)
  const previous = textAnimations.get(el)
  if (previous) cancelAnimationFrame(previous)
  if (!motionEnabled()) {
    textAnimations.delete(el)
    el.textContent = finalText
    el.dataset.animating = 'false'
    return
  }
  // Skip digits embedded in identifiers (D65, RGB_D65, flag names); tween only standalone numbers.
  const re = /(?<![A-Za-z0-9_])-?\d[\d,]*(?:\.\d+)?(?:[eE][-+]?\d+)?(?![A-Za-z0-9_])/g
  const parts = []
  const tokens = []
  let last = 0
  for (const match of finalText.matchAll(re)) {
    parts.push(finalText.slice(last, match.index))
    const raw = match[0]
    const clean = raw.replace(/,/g, '')
    tokens.push({
      raw,
      value: Number.parseFloat(clean),
      decimals: clean.includes('.') && !/[eE]/.test(clean) ? (clean.split('.')[1] || '').length : 0,
      commas: raw.includes(','),
      scientific: /[eE]/.test(clean),
    })
    last = match.index + raw.length
  }
  parts.push(finalText.slice(last))
  if (!tokens.length) {
    textAnimations.delete(el)
    el.textContent = finalText
    el.dataset.animating = 'false'
    return
  }
  const render = (progress) => {
    let out = parts[0]
    for (let i = 0; i < tokens.length; i++) {
      out += formatCountToken(tokens[i], progress) + parts[i + 1]
    }
    return out
  }
  const start = performance.now()
  const step = (now) => {
    const t = Math.min(1, (now - start) / MOTION_MS)
    const eased = 1 - Math.pow(1 - t, 3)
    if (t >= 1) {
      textAnimations.delete(el)
      el.textContent = finalText
      el.dataset.animating = 'false'
      return
    }
    el.textContent = render(eased)
    textAnimations.set(el, requestAnimationFrame(step))
  }
  el.dataset.animating = 'true'
  el.textContent = render(0)
  textAnimations.set(el, requestAnimationFrame(step))
}

// A span bound to a VanJS state getter whose numeric text counts up on every change.
function animatedText(getter, attrs = {}) {
  const el = span(attrs, '')
  const value = van.derive(() => String(getter()))
  van.derive(() => { animateText(el, value.val) })
  return el
}

function animateBars(root) {
  if (!root) return
  const bars = Array.from(root.querySelectorAll('.bench-bar, .bin-bar, .heat-lead'))
  if (!motionEnabled()) {
    for (const el of bars) el.style.width = ''
    return
  }
  for (const el of bars) {
    el.style.transitionDelay = '0ms'
    el.style.width = '0%'
  }
  requestAnimationFrame(() => {
    bars.forEach((el, i) => {
      el.style.transitionDelay = `${Math.min(i, 5) * 16}ms`
      el.style.width = ''
    })
  })
}

function animateNumbers(root) {
  if (!root) return
  root.querySelectorAll('[data-count]').forEach((el) => {
    animateText(el, el.getAttribute('data-count') || el.textContent)
  })
}

function animateRings(root) {
  if (!root || !motionEnabled()) return
  const rings = Array.from(root.querySelectorAll('.score-fg, .gauge-ring-fg, .bin-donut-ours, .bin-donut-ref'))
  if (!rings.length) return
  const targets = rings.map((el) => el.getAttribute('stroke-dasharray'))
  rings.forEach((el) => el.setAttribute('stroke-dasharray', '0 1000'))
  requestAnimationFrame(() => {
    rings.forEach((el, i) => {
      if (targets[i]) el.setAttribute('stroke-dasharray', targets[i])
    })
  })
}

function animateMotion(root) {
  if (!root) return
  animateBars(root)
  animateNumbers(root)
  animateRings(root)
}

// VanJS applies state changes on a timer; wait one turn so the new DOM exists first.
function animateAfterUpdate(target) {
  setTimeout(() => {
    const root = typeof target === 'string' ? document.getElementById(target) : target
    if (root) animateMotion(root)
  }, 0)
}

function winIndex(values) {
  let best = 0
  for (let i = 1; i < values.length; i++) {
    if (values[i] < values[best]) best = i
  }
  return values.length ? best : -1
}

function winFlags(values) {
  const best = winIndex(values)
  return values.map((v) => best >= 0 && v === values[best])
}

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

function fmtInt(n) {
  return String(Math.round(Number(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

function fmtKib(bytes) {
  const kib = Number(bytes) / 1024
  const whole = Math.floor(kib)
  const frac = String(Math.round((kib - whole) * 100)).padStart(2, '0')
  return `${fmtInt(whole)}.${frac}`
}

const TOOL_KEYS = DECODE_TOOLS.map((t) => t.key)
const TOOL_LABEL = {
  blxl: 'Blood blxl',
  djxl: 'C++ libjxl djxl',
  jxl_cli: 'Rust jxl-rs jxl_cli',
  cjxl: 'C++ libjxl cjxl',
}

function toolRssFlags(tools) {
  const values = tools.map((t) => t && t.rss_mean_mib !== null && t.rss_mean_mib !== undefined ? t.rss_mean_mib : Infinity)
  if (!values.some((v) => Number.isFinite(v))) return tools.map(() => false)
  return winFlags(values)
}

function countToolWins(rows, modes, keys, valueOf) {
  const counts = {}
  for (const k of keys) counts[k] = 0
  for (const r of rows) {
    for (const mode of modes) {
      const m = mode ? ((r.modes || {})[mode] || {}) : r
      const values = keys.map((k) => {
        const v = valueOf(m[k])
        return v === null || v === undefined || Number.isNaN(v) ? Infinity : v
      })
      const flags = winFlags(values)
      keys.forEach((k, i) => { if (flags[i]) counts[k] += 1 })
    }
  }
  return counts
}

function corpusWinnerCounts(metric = 'speed') {
  const counts = {}
  for (const t of CORPUS_TOOLS) counts[t.key] = 0
  if (metric === 'size') return counts
  for (const r of corpusRows()) {
    const result = corpusWinnerResult(r, metric)
    if (result && counts[result.winner] !== undefined) counts[result.winner] += 1
  }
  return counts
}

function toolCountSpans(counts, keys) {
  return keys.map((k) => span({ class: 'win-tool' }, `${TOOL_LABEL[k]} ${counts[k]}`))
}

function joinSpans(parts) {
  const out = []
  parts.forEach((part, i) => {
    if (i > 0) out.push(' · ')
    out.push(part)
  })
  return out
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
  return `encoded ${width} × ${height}`
}

async function copyText(text) {
  try {
    if (!navigator.clipboard || !navigator.clipboard.writeText) return false
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

function copyButton(text, cls = 'btn ghost sm', label = 'Copy') {
  return button({
    type: 'button',
    class: cls,
    'aria-label': label,
    onclick: async (e) => {
      const el = e.currentTarget
      const ok = await copyText(text)
      el.textContent = ok ? 'Copied' : 'Copy failed'
      setTimeout(() => { el.textContent = label }, 1200)
    },
  }, label)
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

// Status-token colouring: keeps the exact line text, wraps only matched tokens.
const TONE_TOKEN = /(picked=\d+|executed=\d+|passed=\d+|failed=\d+|skipped=\d+|refused=\d+|ok:\s[^()]+|no findings in \d+ files|\b[a-z_]+=(?:ok|fail|skipped)\b|\b\d+ (?:passed|failed|skipped)\b)/g

function tokenTone(tok) {
  if (tok.startsWith('failed=') || tok.startsWith('refused=')) {
    return Number(tok.split('=')[1]) > 0 ? 'tok-bad' : 'tok-good'
  }
  if (tok.startsWith('skipped=')) {
    return Number(tok.split('=')[1]) > 0 ? 'tok-warn' : 'tok-muted'
  }
  if (/=(fail)$/.test(tok)) return 'tok-bad'
  if (/=(skipped)$/.test(tok)) return 'tok-warn'
  if (/^\d+ failed$/.test(tok)) return 'tok-bad'
  if (/^\d+ skipped$/.test(tok)) return 'tok-warn'
  return 'tok-good'
}

function toneLine(text) {
  const out = []
  let last = 0
  for (const m of String(text).matchAll(TONE_TOKEN)) {
    if (m.index > last) out.push(String(text).slice(last, m.index))
    out.push(span({ class: `tok ${tokenTone(m[0])}` }, m[0]))
    last = m.index + m[0].length
  }
  if (last < String(text).length) out.push(String(text).slice(last))
  return out
}

function statusPanel(title, lines, commands = false) {
  const children = []
  lines.forEach((line, i) => {
    if (commands) children.push(span({ class: 'tok tok-cmd' }, line))
    else children.push(...toneLine(line))
    if (i < lines.length - 1) children.push('\n')
  })
  return div({ class: 'code-panel status-panel' },
    title ? span({ class: 'code-title' }, title) : '',
    pre({ class: 'code' }, ...children),
  )
}

function linkButton(label, href, cls = 'btn ghost sm') {
  return a({ class: cls, href, target: '_blank', rel: 'noopener' }, label)
}

function rail(label, explanation, instruction = '') {
  return aside({ class: 'rail' },
    div({ class: 'rail-label' }, label),
    explanation ? p({ class: 'rail-exp' }, explanation) : '',
    instruction ? p({ class: 'rail-instr' }, instruction) : '',
  )
}

function band(id, label, explanation, instruction, ...body) {
  return section({ class: 'band reveal', id },
    div({ class: 'wrap band-grid' },
      rail(label, explanation, instruction),
      div({ class: 'body' }, ...body),
    ))
}

function statTile(key, value, extra = '') {
  let valueNode
  if (typeof value === 'function') valueNode = animatedText(value)
  else if (value && typeof value === 'object' && 'val' in value) valueNode = animatedText(() => value.val)
  else valueNode = String(value)
  return div({ class: 'stat' },
    span({ class: 'stat-key' }, key),
    span({ class: `stat-value ${extra}` }, valueNode),
  )
}

// ---------------------------------------------------------------------------
// Before/after revealer (draggable divider + slider)
// ---------------------------------------------------------------------------

function createRevealer(opts) {
  const width = Math.max(1, opts.width || 1)
  const height = Math.max(1, opts.height || 1)
  let pos = 50

  const afterWrap = div({ class: 'reveal-after' }, opts.afterCanvas
    ? (() => {
        const canvas = opts.afterCanvas
        canvas.id = 'preview'
        canvas.className = 'reveal-img reveal-canvas'
        canvas.setAttribute('role', 'img')
        canvas.setAttribute('aria-label', opts.afterAlt || 'Image preview')
        return canvas
      })()
    : img({ id: 'preview', class: 'reveal-img', src: opts.after, alt: opts.afterAlt || 'Image preview', draggable: 'false' }))
  const divider = div({ class: 'reveal-divider' })
  const pct = span({ class: 'reveal-pct' }, '50%')
  const handle = div({
    class: 'reveal-handle',
    role: 'slider',
    tabindex: '0',
    'aria-label': 'Reveal position',
    'aria-valuemin': '0',
    'aria-valuemax': '100',
    'aria-valuenow': '50',
    'aria-valuetext': '50 percent revealed',
  }, span({ class: 'reveal-grip', 'aria-hidden': 'true' }, '⇔'), pct)

  const stage = div({
    class: 'reveal-stage',
    'data-reveal': '50',
    style: `aspect-ratio: ${width} / ${height}`,
  },
    img({ class: 'reveal-img reveal-before', src: opts.before, alt: opts.beforeAlt || opts.beforeLabel, draggable: 'false' }),
    afterWrap,
    divider,
    handle,
    span({ class: 'reveal-tag reveal-tag-before' }, opts.beforeLabel),
    span({ class: 'reveal-tag reveal-tag-after' }, opts.afterLabel),
  )

  function setPos(next) {
    const n = Number(next)
    pos = Math.max(0, Math.min(100, Math.round(Number.isFinite(n) ? n : 0)))
    afterWrap.style.clipPath = `inset(0 0 0 ${pos}%)`
    divider.style.left = `${pos}%`
    handle.style.left = `${pos}%`
    handle.setAttribute('aria-valuenow', String(pos))
    handle.setAttribute('aria-valuetext', `${pos} percent revealed`)
    pct.textContent = `${pos}%`
    stage.dataset.reveal = String(pos)
  }

  let dragging = false
  function updateFromX(clientX) {
    const box = stage.getBoundingClientRect()
    if (box.width > 0) setPos(((clientX - box.left) / box.width) * 100)
  }
  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== undefined && e.button !== 0) return
    dragging = true
    try { stage.setPointerCapture(e.pointerId) } catch { /* pointer capture unavailable */ }
    stage.classList.add('dragging')
    updateFromX(e.clientX)
  })
  stage.addEventListener('pointermove', (e) => {
    if (dragging) updateFromX(e.clientX)
  })
  const endDrag = (e) => {
    if (!dragging) return
    dragging = false
    stage.classList.remove('dragging')
    try { stage.releasePointerCapture(e.pointerId) } catch { /* pointer capture unavailable */ }
  }
  stage.addEventListener('pointerup', endDrag)
  stage.addEventListener('pointercancel', endDrag)
  handle.addEventListener('keydown', (e) => {
    let next = null
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = pos - 1
    else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = pos + 1
    else if (e.key === 'PageDown') next = pos - 10
    else if (e.key === 'PageUp') next = pos + 10
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = 100
    if (next !== null) {
      e.preventDefault()
      e.stopPropagation()
      setPos(next)
    }
  })
  setPos(50)

  return div({ class: 'revealer' }, stage)
}

// ---------------------------------------------------------------------------
// Option suites (cjxl / djxl)
// ---------------------------------------------------------------------------

function setActiveCommand(kind, value) {
  if (kind === 'encode') ui.activeEncodeCommand.val = value
  else ui.activeDecodeCommand.val = value
}

// ---------------------------------------------------------------------------
// Converter flag selectors
// ---------------------------------------------------------------------------

function flagValue(id) {
  const el = document.getElementById(id)
  return el ? String(el.value).trim() : ''
}

function flagChecked(id) {
  const el = document.getElementById(id)
  return !!(el && el.checked)
}

function quoteArg(value) {
  return /\s/.test(value) ? `"${value.replace(/"/g, '\\"')}"` : value
}

function encodeCommandFromFlags() {
  const parts = [ENCODE_BASE_COMMAND]
  const distance = flagValue('flag-distance')
  const quality = flagValue('flag-quality')
  const effort = flagValue('flag-effort')
  const threads = flagValue('flag-encode-threads')
  if (distance !== '') parts.push(`-d ${distance}`)
  else if (quality !== '') parts.push(`-q ${quality}`)
  if (effort !== '' && effort !== '7') parts.push(`-e ${effort}`)
  if (flagChecked('flag-modular')) parts.push('--modular=1')
  if (flagChecked('flag-container')) parts.push('--container=1')
  if (threads !== '' && threads !== '-1') parts.push(`--num_threads=${threads}`)
  return parts.join(' ')
}

function decodeCommandFromFlags() {
  const parts = [DECODE_BASE_COMMAND]
  const downsampling = flagValue('flag-downsampling')
  const colorSpace = flagValue('flag-color-space')
  const nits = flagValue('flag-display-nits')
  const threads = flagValue('flag-decode-threads')
  if (downsampling !== '' && downsampling !== '1') parts.push(`--downsampling=${downsampling}`)
  if (colorSpace !== '') parts.push(`--color_space=${quoteArg(colorSpace)}`)
  if (nits !== '' && nits !== '0') parts.push(`--display_nits=${nits}`)
  if (flagChecked('flag-norender-spotcolors')) parts.push('--norender_spotcolors')
  if (threads !== '' && threads !== '-1') parts.push(`--num_threads=${threads}`)
  return parts.join(' ')
}

function updateConvertCommands() {
  ui.activeEncodeCommand.val = encodeCommandFromFlags()
  ui.activeDecodeCommand.val = decodeCommandFromFlags()
}

let flagRunTimer = null
// False until the user edits the distance or quality field; the JPEG default only applies
// while the user has not pinned their own distance.
let distanceOverridden = false

function isJpegInput(file, bytes) {
  if (!file) return false
  if ((file.type || '').toLowerCase() === 'image/jpeg') return true
  if (/\.(jpe?g)$/i.test(file.name || '')) return true
  if (!bytes) return false
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
  return view.length >= 3 && view[0] === 0xFF && view[1] === 0xD8 && view[2] === 0xFF
}

// JPEG photos are already lossy: default them to VarDCT distance 1 instead of lossless -d 0
// (4x smaller and far faster). Non-JPEG inputs keep the lossless -d 0 default.
function setDefaultDistanceForInput(isJpeg) {
  const distance = document.getElementById('flag-distance')
  if (distance) {
    const quality = document.getElementById('flag-quality')
    if (!distanceOverridden && (!quality || quality.value.trim() === '')) {
      distance.value = isJpeg ? '1' : '0'
      distance.disabled = false
      if (quality) quality.disabled = true
    }
  }
  updateConvertCommands()
}

function scheduleFlagRun(kind) {
  updateConvertCommands()
  if (flagRunTimer) clearTimeout(flagRunTimer)
  const src = jobState.lastSource
  if (!src || jobState.busy || src.kind !== kind) return
  // Debounced: large images must not re-encode on every keystroke.
  flagRunTimer = setTimeout(() => {
    flagRunTimer = null
    if (jobState.busy) return
    if (jobState.lastSource === src) runActiveCommand(kind)
  }, 450)
}

function applyFlags() {
  if (flagRunTimer) {
    clearTimeout(flagRunTimer)
    flagRunTimer = null
  }
  updateConvertCommands()
  const src = jobState.lastSource
  if (!src) return
  runActiveCommand(src.kind)
}

function bindFlagControls() {
  const controls = [
    ['flag-distance', 'encode'], ['flag-quality', 'encode'], ['flag-effort', 'encode'],
    ['flag-modular', 'encode'], ['flag-container', 'encode'], ['flag-encode-threads', 'encode'],
    ['flag-downsampling', 'decode'], ['flag-color-space', 'decode'], ['flag-display-nits', 'decode'],
    ['flag-norender-spotcolors', 'decode'], ['flag-decode-threads', 'decode'],
  ]
  for (const [id, kind] of controls) {
    const el = document.getElementById(id)
    if (!el) continue
    if (id === 'flag-distance' || id === 'flag-quality') {
      el.addEventListener('input', () => { distanceOverridden = true })
    }
    el.addEventListener('input', () => updateConvertCommands())
    el.addEventListener('change', () => scheduleFlagRun(kind))
  }
  const distance = document.getElementById('flag-distance')
  const quality = document.getElementById('flag-quality')
  if (distance && quality) {
    distance.addEventListener('input', () => {
      if (distance.value.trim() !== '') quality.value = ''
      quality.disabled = distance.value.trim() !== ''
      updateConvertCommands()
    })
    quality.addEventListener('input', () => {
      if (quality.value.trim() !== '') distance.value = ''
      distance.disabled = quality.value.trim() !== ''
      updateConvertCommands()
    })
    quality.disabled = distance.value.trim() !== ''
  }
  updateConvertCommands()
}

function optionSuite(tool, options, baseCommand, source) {
  const query = state('')
  const command = state(baseCommand)
  const selected = new Map()
  const groups = []
  const cmdPre = textarea({
    class: 'code builder-cmd builder-cmd-input',
    rows: 2,
    spellcheck: 'false',
    'aria-label': `${tool} command line`,
    oninput: () => {
      command.val = cmdPre.value
      setActiveCommand(tool === 'cjxl' ? 'encode' : 'decode', cmdPre.value)
      cmdPre.classList.remove('flash')
      void cmdPre.offsetWidth
      cmdPre.classList.add('flash')
    },
  }, baseCommand)
  const count = span({ class: 'builder-count' }, '0 selected')
  const copyCmd = button({
    type: 'button',
    class: 'btn sm',
    onclick: async () => {
      const ok = await copyText(command.val)
      copyCmd.textContent = ok ? 'Copied' : 'Copy failed'
      setTimeout(() => { copyCmd.textContent = 'Copy Command' }, 1200)
    },
  }, 'Copy Command')
  const runCmd = button({
    type: 'button',
    class: 'btn primary sm run-in-converter',
    onclick: () => {
      const kind = tool === 'cjxl' ? 'encode' : 'decode'
      command.val = cmdPre.value
      setActiveCommand(kind, command.val)
      runActiveCommand(kind)
    },
  }, 'Run In Converter')

  function refresh() {
    const values = Array.from(selected.values())
    command.val = values.length ? `${baseCommand} ${values.join(' ')}` : baseCommand
    cmdPre.value = command.val
    setActiveCommand(tool === 'cjxl' ? 'encode' : 'decode', command.val)
    count.textContent = `${values.length} selected`
    cmdPre.classList.remove('flash')
    void cmdPre.offsetWidth
    cmdPre.classList.add('flash')
  }

  const groupMap = new Map()
  for (const opt of options) {
    if (!groupMap.has(opt.group)) groupMap.set(opt.group, [])
    groupMap.get(opt.group).push(opt)
  }

  for (const [groupName, opts] of groupMap.entries()) {
    const rows = []
    const listEl = div({ class: 'opt-rows' })
    for (const opt of opts) {
      const hasArg = opt.sample.includes('=')
      const check = input({
        type: 'checkbox',
        class: 'opt-check',
        'aria-label': `Add ${opt.name} to command`,
      })
      const tokenInput = hasArg
        ? input({
            type: 'text',
            class: 'opt-input',
            value: opt.sample,
            'aria-label': `${opt.name} value`,
          })
        : ''
      if (tokenInput) tokenInput.disabled = true
      check.addEventListener('change', () => {
        if (check.checked) selected.set(opt.name, hasArg ? tokenInput.value : opt.sample)
        else selected.delete(opt.name)
        if (tokenInput) tokenInput.disabled = !check.checked
        refresh()
      })
      if (tokenInput) {
        tokenInput.addEventListener('input', () => {
          if (check.checked) {
            selected.set(opt.name, tokenInput.value)
            refresh()
          }
        })
      }
      const searchText = `${opt.name} ${opt.short} ${opt.syntax} ${opt.desc} ${opt.status} ${opt.note} ${opt.example}`.toLowerCase()
      const rowEl = div({
        class: `opt-row status-${opt.status}`,
        'data-option': opt.name,
        'data-search': searchText,
      },
        div({ class: 'opt-top' },
          check,
          code({ class: 'opt-syntax' }, opt.syntax),
          tokenInput,
          span({ class: `opt-status status-${opt.status}` }, STATUS_LABELS[opt.status] || opt.status),
        ),
        div({ class: 'opt-desc' }, opt.desc),
        div({ class: 'opt-meta' }, span({ class: 'opt-note' }, opt.note)),
        div({ class: 'opt-example' },
          code(opt.example),
          copyButton(opt.example, 'btn ghost sm copy-btn', `Copy ${opt.name} Example`),
        ),
      )
      listEl.append(rowEl)
      rows.push({ el: rowEl, search: searchText })
    }
    const countEl = span({ class: 'opt-count' }, String(opts.length))
    const groupEl = details({ class: 'opt-group' },
      summary({ class: 'opt-group-summary' }, span(OPTION_GROUP_TITLES[groupName] || groupName), countEl),
      listEl,
    )
    groups.push({ el: groupEl, rows, countEl })
  }

  const search = input({
    type: 'search',
    class: 'opt-search',
    placeholder: `filter ${tool} options`,
    'aria-label': `Filter ${tool} options`,
    oninput: () => applyFilter(search.value),
  })

  function applyFilter(value) {
    query.val = value
    const needle = value.trim().toLowerCase()
    for (const g of groups) {
      let visible = 0
      for (const row of g.rows) {
        const show = !needle || row.search.includes(needle)
        row.el.hidden = !show
        if (show) visible += 1
      }
      g.el.hidden = visible === 0
      g.countEl.textContent = String(visible)
      if (needle && visible > 0) g.el.open = true
    }
  }

  const supported = options.filter((o) => o.status === 'supported').length
  const partial = options.filter((o) => o.status === 'partial').length
  const ignored = options.filter((o) => o.status === 'ignored').length
  const rejected = options.filter((o) => o.status === 'rejected').length

  return details({
    class: 'opt-suite',
    id: `${tool}-options`,
    open: false,
  },
    summary({ class: 'opt-summary' },
      span({ class: 'opt-summary-title' }, `${tool} Options`),
      span({ class: 'opt-summary-count' }, `${options.length}`),
    ),
    div({ class: 'opt-toolbar' },
      search,
      span({ class: 'opt-statuses' },
        span({ class: 'opt-status status-supported' }, `supported ${supported}`),
        span({ class: 'opt-status status-partial' }, `partial ${partial}`),
        span({ class: 'opt-status status-ignored' }, `ignored ${ignored}`),
        rejected > 0 ? span({ class: 'opt-status status-rejected' }, `rejected ${rejected}`) : '',
      ),
    ),
    div({ class: 'builder' },
      div({ class: 'builder-head' },
        span({ class: 'code-title' }, `${tool} command`),
        count,
        copyCmd,
        runCmd,
        button({
          type: 'button',
          class: 'btn ghost sm',
          onclick: () => {
            selected.clear()
            for (const cb of document.querySelectorAll(`#${tool}-options .opt-check`)) cb.checked = false
            refresh()
          },
        }, 'Reset'),
      ),
      cmdPre,
    ),
    ...groups.map((g) => g.el),
    p({ class: 'caption' }, `source: ${source}`),
  )
}

// ---------------------------------------------------------------------------
// Hero
// ---------------------------------------------------------------------------

async function copyCommands() {
  const ok = await copyText(COMMANDS)
  if (ok) {
    ui.copied.val = true
    setTimeout(() => { ui.copied.val = false }, 1500)
  } else {
    ui.copied.val = false
  }
}

// ---------------------------------------------------------------------------
// Hero codec animation (canvas 2D, interactive)
// ---------------------------------------------------------------------------

const CODEC_STAGES = [
  { key: 'source', label: 'Source Pixels', note: 'source pixels · RGBA input, decoded locally' },
  { key: 'blocks', label: 'Transform Blocks', note: 'transform blocks · VarDCT DCT 2–256 · modular MA tree' },
  { key: 'bitstream', label: 'Entropy Bitstream', note: 'entropy bitstream · hybrid uint · ANS · Huffman' },
  { key: 'pixels', label: 'Rendered Pixels', note: 'rendered pixels · XYB → RGB · CMS · Rec.2408' },
]

const codecView = {
  stage: 0, playing: false, frame: 0, stageFrame: 0, reduced: false, width: 0, height: 0,
  weights: [1, 0, 0, 0], lastTime: 0, scanner: { pos: 0.5, vel: 0 },
}
let codecCanvasEl = null
let codecRaf = 0
let codecSettleRaf = 0

function codecPhase() {
  return codecView.frame / 60
}

function mixRgba(a, b, t) {
  const u = Math.min(1, Math.max(0, t))
  const c = (i) => Math.round(a[i] + (b[i] - a[i]) * u)
  const alpha = a[3] + (b[3] - a[3]) * u
  return `rgba(${c(0)},${c(1)},${c(2)},${alpha.toFixed(3)})`
}

// Continuous ping-pong scanner: position 0..1, signed velocity drives trail direction.
function scannerState(phase, speed = 1.2, offset = 0) {
  const u = phase * speed + offset
  return { pos: 0.5 + 0.5 * Math.sin(u), vel: 0.5 * Math.cos(u) * speed }
}

function drawScanTrail(ctx, px, py, pw, ph, pos, vel) {
  const x = px + pos * pw
  const speed = Math.min(1, Math.abs(vel) / 0.8)
  const len = 14 + 30 * speed
  const alpha = 0.28 + 0.3 * speed
  const dir = vel >= 0 ? 1 : -1
  ctx.save()
  if (dir > 0) {
    const g = ctx.createLinearGradient(x - len, 0, x, 0)
    g.addColorStop(0, 'rgba(255,110,120,0)')
    g.addColorStop(1, `rgba(255,150,140,${alpha.toFixed(3)})`)
    ctx.fillStyle = g
    ctx.fillRect(Math.max(px, x - len), py, Math.min(len, x - px), ph)
  } else {
    const g = ctx.createLinearGradient(x + len, 0, x, 0)
    g.addColorStop(0, 'rgba(255,110,120,0)')
    g.addColorStop(1, `rgba(255,150,140,${alpha.toFixed(3)})`)
    ctx.fillStyle = g
    ctx.fillRect(x, py, Math.min(len, px + pw - x), ph)
  }
  const head = ctx.createLinearGradient(x - 3, 0, x + 3, 0)
  head.addColorStop(0, 'rgba(255,228,214,0)')
  head.addColorStop(0.5, 'rgba(255,244,236,.85)')
  head.addColorStop(1, 'rgba(255,228,214,0)')
  ctx.fillStyle = head
  ctx.fillRect(x - 3, py, 6, ph)
  ctx.fillStyle = 'rgba(255,226,210,.6)'
  ctx.beginPath()
  ctx.arc(x, py + ph * (0.35 + 0.3 * Math.abs(Math.sin(pos * 9))), 1.4 + speed, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function updateCodecWeights(now, snap = false) {
  if (snap || codecView.reduced) {
    codecView.weights = codecView.weights.map((_, i) => (i === codecView.stage ? 1 : 0))
    codecView.lastTime = now
    return
  }
  const dt = codecView.lastTime ? Math.min(50, Math.max(0, now - codecView.lastTime)) : 16
  codecView.lastTime = now
  const k = 1 - Math.exp(-dt / 45)
  for (let i = 0; i < codecView.weights.length; i++) {
    const target = i === codecView.stage ? 1 : 0
    codecView.weights[i] += (target - codecView.weights[i]) * k
    if (Math.abs(target - codecView.weights[i]) < 0.002) codecView.weights[i] = target
  }
}

function codecWeightsSettled() {
  return codecView.weights.every((w, i) => Math.abs(w - (i === codecView.stage ? 1 : 0)) < 0.002)
}

function bloodHash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

function bloodPalette(v) {
  const t = Math.min(1, Math.max(0, v))
  return [
    Math.round(88 + 160 * t),
    Math.round(10 + 74 * t * t),
    Math.round(20 + 64 * t * t * t),
  ]
}

function bloodGloss(ctx, x, y, w, h, alpha) {
  ctx.save()
  ctx.fillStyle = `rgba(255, 232, 220, ${alpha})`
  ctx.beginPath()
  ctx.ellipse(x + w * 0.3, y + h * 0.24, Math.max(0.6, w * 0.26), Math.max(0.5, h * 0.12), -0.35, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function bloodBlob(ctx, cx, cy, rx, ry, phase, seed) {
  const lobes = 7
  ctx.beginPath()
  for (let k = 0; k < lobes; k++) {
    const a = (k / lobes) * Math.PI * 2
    const wobble = 1 + 0.14 * Math.sin(a * 3 + phase * 1.7 + seed * 2.3) + 0.08 * Math.cos(a * 5 - phase * 1.1 + seed)
    const x = cx + Math.cos(a) * rx * wobble
    const y = cy + Math.sin(a) * ry * wobble
    if (k === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
  ctx.fill()
}

function codecPixelColor(i, j, t, smooth) {
  const v = 0.5 + 0.5 * Math.sin(i * 0.72 + j * 0.53 + t * 2.1)
  const w = 0.5 + 0.5 * Math.cos(i * 0.31 - j * 0.67 + t * 1.3)
  const [r, g, b] = bloodPalette(smooth ? 0.35 + v * 0.55 : 0.25 + v * 0.65)
  return `rgb(${r},${Math.round(g + w * 26)},${Math.round(b + w * 20)})`
}

function drawCodecCanvas(phase = 0.35) {
  const canvas = codecCanvasEl
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const rect = canvas.getBoundingClientRect()
  const w = Math.max(320, Math.round(rect.width))
  const h = Math.max(220, Math.round(rect.height))
  if (codecView.width !== w || codecView.height !== h) {
    codecView.width = w
    codecView.height = h
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, w, h)
  updateCodecWeights((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now())
  const backdrop = ctx.createLinearGradient(0, 0, w, h)
  backdrop.addColorStop(0, '#18050b')
  backdrop.addColorStop(0.55, '#090204')
  backdrop.addColorStop(1, '#120408')
  ctx.fillStyle = backdrop
  ctx.fillRect(0, 0, w, h)
  for (let k = 0; k < 80; k++) {
    const gx = bloodHash(k) * w
    const gy = bloodHash(k + 100) * h
    const gr = 0.6 + bloodHash(k + 200) * 1.8
    ctx.fillStyle = `rgba(220,31,58,${0.035 + bloodHash(k + 300) * 0.045})`
    ctx.beginPath()
    ctx.arc(gx, gy, gr, 0, Math.PI * 2)
    ctx.fill()
  }
  const pad = 14
  const gap = 14
  const panelW = (w - pad * 2 - gap * (CODEC_STAGES.length - 1)) / CODEC_STAGES.length
  const panelH = h - 30
  const top = 12
  for (let s = 0; s < CODEC_STAGES.length; s++) {
    const x = pad + s * (panelW + gap)
    const y = top
    const weight = codecView.weights[s] || 0
    ctx.save()
    const panelGrad = ctx.createLinearGradient(x, y, x + panelW, y + panelH)
    panelGrad.addColorStop(0, mixRgba([38, 8, 14, .92], [116, 10, 28, .72], weight))
    panelGrad.addColorStop(0.48, mixRgba([22, 5, 9, .94], [52, 6, 16, .82], weight))
    panelGrad.addColorStop(1, mixRgba([12, 3, 5, .96], [18, 3, 7, .94], weight))
    ctx.beginPath()
    ctx.roundRect ? ctx.roundRect(x, y, panelW, panelH, 9) : ctx.rect(x, y, panelW, panelH)
    ctx.fillStyle = panelGrad
    ctx.fill()
    ctx.clip()
    const px = x + 12
    const py = y + 12
    const pw = panelW - 24
    const ph = panelH - 46
    if (s === 0) {
      const cols = 10, rows = 6
      const cw = pw / cols, ch = ph / rows
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const v = 0.5 + 0.5 * Math.sin(i * 0.83 + j * 0.61 + phase * 1.9)
        const swell = 0.78 + 0.2 * Math.sin(i * 1.7 - j * 1.3 + phase * 2.3)
        const [r, g, b] = bloodPalette(0.22 + v * 0.68)
        const cwid = Math.max(1, cw * swell - 2)
        const chgt = Math.max(1, ch * swell - 2)
        const cx = px + i * cw + (cw - cwid) / 2
        const cy = py + j * ch + (ch - chgt) / 2
        ctx.fillStyle = `rgba(${r},${g},${b},0.94)`
        ctx.beginPath()
        if (ctx.roundRect) ctx.roundRect(cx, cy, cwid, chgt, 3)
        else ctx.rect(cx, cy, cwid, chgt)
        ctx.fill()
        if ((i * 5 + j * 3) % 7 === 0) bloodGloss(ctx, cx, cy, cwid, chgt, 0.24)
      }
    } else if (s === 1) {
      const n = 6
      const cw = pw / n, ch = ph / n
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const amp = 0.5 + 0.5 * Math.sin(i * 1.1 + j * 0.8 + phase * 2.7)
        const cx = px + (i + 0.5) * cw + Math.sin(phase * 1.3 + j) * 0.8
        const cy = py + (j + 0.5) * ch + Math.cos(phase * 1.1 + i) * 0.8
        const rx = cw * 0.36 * (0.65 + 0.5 * amp)
        const ry = ch * 0.36 * (0.7 + 0.4 * amp)
        const [r, g, b] = bloodPalette(0.28 + amp * 0.58)
        ctx.fillStyle = `rgba(${r},${g},${b},0.9)`
        bloodBlob(ctx, cx, cy, rx, ry, phase, i + j * 7)
        bloodGloss(ctx, cx - rx, cy - ry, rx * 2, ry * 2, 0.2)
        if ((i + j) % 4 === 0) {
          ctx.strokeStyle = 'rgba(255,214,194,.32)'
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.moveTo(px + i * cw, cy)
          ctx.quadraticCurveTo(cx, cy + Math.sin(phase * 2 + i) * 3, px + (i + 1) * cw, py + (j + 0.5) * ch)
          ctx.stroke()
        }
      }
    } else if (s === 2) {
      const cols = 8, rows = 8
      const cw = pw / cols, ch = ph / rows
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        // Stable symbol occupancy (seeded once); only the gel swell moves, slowly.
        const base = bloodHash(i * 17 + j * 31 + 5)
        const swell = 0.5 + 0.5 * Math.sin((i * 0.42 + j * 0.31) + phase * 0.55)
        const on = base > 0.34
        if (on) {
          const hgt = Math.max(2, ch * (0.3 + 0.45 * swell) - 2)
          const bx = px + i * cw + 2
          const by = py + j * ch + (ch - hgt) / 2
          const [r, g, b] = bloodPalette(0.4 + base * 0.5)
          ctx.fillStyle = `rgba(${r},${g},${b},0.92)`
          ctx.beginPath()
          if (ctx.roundRect) ctx.roundRect(bx, by, Math.max(1, cw - 4), hgt, 2)
          else ctx.rect(bx, by, Math.max(1, cw - 4), hgt)
          ctx.fill()
          if ((i + j) % 5 === 0) bloodGloss(ctx, bx, by, cw - 4, hgt, 0.22)
        } else {
          ctx.fillStyle = 'rgba(190,70,84,.28)'
          ctx.beginPath()
          ctx.arc(px + i * cw + cw / 2, py + j * ch + ch / 2, 1.2 + swell * 0.8, 0, Math.PI * 2)
          ctx.fill()
        }
      }
      const scan = scannerState(phase, 1.1)
      codecView.scanner = scan
      drawScanTrail(ctx, px, py, pw, ph, scan.pos, scan.vel)
    } else {
      const cols = 10, rows = 6
      const cw = pw / cols, ch = ph / rows
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const v = 0.5 + 0.5 * Math.sin(i * 0.68 + j * 0.57 + phase * 2.0)
        const swell = 0.82 + 0.16 * Math.cos(i * 1.4 + j * 1.1 + phase * 1.8)
        const cwid = Math.max(1, cw * swell - 2)
        const chgt = Math.max(1, ch * swell - 2)
        const bx = px + i * cw + (cw - cwid) / 2
        const by = py + j * ch + (ch - chgt) / 2
        ctx.fillStyle = codecPixelColor(i, j, phase, true)
        ctx.beginPath()
        if (ctx.roundRect) ctx.roundRect(bx, by, cwid, chgt, 3)
        else ctx.rect(bx, by, cwid, chgt)
        ctx.fill()
        if ((i * 3 + j * 5) % 4 === 0) bloodGloss(ctx, bx, by, cwid, chgt, 0.3)
      }
      const scan = scannerState(phase, 1.4, 1.1)
      drawScanTrail(ctx, px, py, pw, ph, scan.pos, scan.vel)
    }
    ctx.restore()
    ctx.save()
    ctx.beginPath()
    ctx.roundRect ? ctx.roundRect(x + 0.5, y + 0.5, panelW - 1, panelH - 1, 9) : ctx.rect(x + 0.5, y + 0.5, panelW - 1, panelH - 1)
    ctx.shadowColor = `rgba(220,31,58,${(0.6 * weight).toFixed(3)})`
    ctx.shadowBlur = 10 * weight
    ctx.strokeStyle = mixRgba([122, 36, 48, .65], [255, 112, 124, .9], weight)
    ctx.lineWidth = 1 + weight
    ctx.stroke()
    ctx.restore()
    ctx.fillStyle = `rgba(255,224,212,${(0.07 + 0.05 * weight).toFixed(3)})`
    ctx.fillRect(x + 2, y + 1.5, panelW - 4, 2)
    ctx.fillStyle = mixRgba([201, 160, 154, 1], [255, 138, 147, 1], weight)
    ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace'
    ctx.textBaseline = 'bottom'
    ctx.fillText(['SRC', 'DCT', 'ANS', 'RGB'][s], x + 12, y + panelH - 8)
    if (s < CODEC_STAGES.length - 1) {
      const gx0 = x + panelW
      const gx1 = x + panelW + gap
      const cy = y + panelH / 2
      ctx.save()
      ctx.strokeStyle = 'rgba(110,12,28,.65)'
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.moveTo(gx0, cy)
      ctx.quadraticCurveTo((gx0 + gx1) / 2, cy + Math.sin(phase * 2.4 + s) * 4, gx1, cy)
      ctx.stroke()
      for (let k = 0; k < 4; k++) {
        const t = ((k / 4) + phase * 0.35 + s * 0.21) % 1
        const gx = gx0 + (gx1 - gx0) * t
        const gy = cy + Math.sin(phase * 2.0 + k * 1.3 + s) * 3.5
        const rad = 1.8 + 2.2 * Math.abs(Math.sin(phase * 2.1 + k * 1.3 + s))
        const [r, g, b] = bloodPalette(0.4 + t * 0.55)
        ctx.fillStyle = `rgba(${r},${g},${b},0.92)`
        ctx.beginPath()
        ctx.arc(gx, gy, rad, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = 'rgba(255,228,214,.55)'
        ctx.beginPath()
        ctx.arc(gx - rad * 0.3, gy - rad * 0.35, Math.max(0.5, rad * 0.25), 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
    }
  }
  canvas.dataset.frame = String(codecView.frame)
  canvas.dataset.phase = codecPhase().toFixed(4)
  canvas.dataset.playing = codecView.playing ? 'true' : 'false'
  canvas.dataset.stage = CODEC_STAGES[codecView.stage].key
  canvas.dataset.activation = codecView.weights.map((w) => w.toFixed(3)).join(',')
  canvas.dataset.scannerPos = codecView.scanner.pos.toFixed(4)
  canvas.dataset.scannerVelocity = codecView.scanner.vel.toFixed(4)
  canvas.dataset.scannerDirection = codecView.scanner.vel >= 0 ? 'right' : 'left'
}

function syncCodecUi() {
  const stage = CODEC_STAGES[codecView.stage]
  const label = document.getElementById('codec-label')
  if (label) label.textContent = stage.note
  const toggle = document.getElementById('codec-toggle')
  if (toggle) toggle.textContent = codecView.playing ? 'Pause' : 'Play'
  const canvas = codecCanvasEl
  if (canvas) {
    canvas.dataset.stage = stage.key
    canvas.dataset.reduced = codecView.reduced ? 'true' : 'false'
    canvas.dataset.playing = codecView.playing ? 'true' : 'false'
  }
  document.querySelectorAll('.codec-stage').forEach((el) => {
    const on = el.dataset.stage === stage.key
    el.classList.toggle('active', on)
    el.setAttribute('aria-selected', on ? 'true' : 'false')
  })
}

function codecLoop() {
  if (!codecView.playing) return
  codecView.frame += 1
  codecView.stageFrame += 1
  if (codecView.stageFrame >= 90) {
    codecView.stageFrame = 0
    codecView.stage = (codecView.stage + 1) % CODEC_STAGES.length
    syncCodecUi()
  }
  drawCodecCanvas(codecPhase())
  codecRaf = requestAnimationFrame(codecLoop)
}

function startCodecAnimation() {
  if (codecView.playing) return
  codecView.playing = true
  syncCodecUi()
  cancelAnimationFrame(codecSettleRaf)
  cancelAnimationFrame(codecRaf)
  codecRaf = requestAnimationFrame(codecLoop)
}

function stopCodecAnimation() {
  codecView.playing = false
  cancelAnimationFrame(codecRaf)
  syncCodecUi()
}

function toggleCodecAnimation() {
  if (codecView.playing) stopCodecAnimation()
  else startCodecAnimation()
}

function selectCodecStage(i) {
  codecView.stage = ((i % CODEC_STAGES.length) + CODEC_STAGES.length) % CODEC_STAGES.length
  codecView.stageFrame = 0
  syncCodecUi()
  if (!codecView.playing && !codecView.reduced) settleCodecVisual()
  else drawCodecCanvas(codecView.reduced ? 0.35 : codecPhase())
}

function settleCodecVisual() {
  cancelAnimationFrame(codecSettleRaf)
  const tick = () => {
    drawCodecCanvas(codecView.reduced ? 0.35 : codecPhase())
    if (!codecView.playing && !codecView.reduced && !codecWeightsSettled()) {
      codecSettleRaf = requestAnimationFrame(tick)
    }
  }
  codecSettleRaf = requestAnimationFrame(tick)
}

function stepCodecAnimation() {
  stopCodecAnimation()
  codecView.frame += 30
  selectCodecStage(codecView.stage + 1)
}

function resetCodecAnimation() {
  stopCodecAnimation()
  cancelAnimationFrame(codecSettleRaf)
  codecView.frame = 0
  codecView.stageFrame = 0
  codecView.stage = 0
  codecView.weights = CODEC_STAGES.map((_, i) => (i === 0 ? 1 : 0))
  codecView.lastTime = 0
  syncCodecUi()
  drawCodecCanvas(codecView.reduced ? 0.35 : codecPhase())
}

function initCodecVisual() {
  codecCanvasEl = document.getElementById('codec-canvas')
  if (!codecCanvasEl) return
  codecView.reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  codecView.playing = false
  codecView.frame = 0
  codecView.stageFrame = 0
  codecView.stage = 0
  codecView.weights = CODEC_STAGES.map((_, i) => (i === 0 ? 1 : 0))
  codecView.lastTime = 0
  codecCanvasEl.dataset.reduced = codecView.reduced ? 'true' : 'false'
  drawCodecCanvas(codecView.reduced ? 0.35 : codecPhase())
  syncCodecUi()
  if (!codecView.reduced) startCodecAnimation()
  window.addEventListener('resize', () => drawCodecCanvas(codecPhase()))
}

function heroCodec() {
  return div({ class: 'hero-codec', id: 'hero-codec' },
    div({ class: 'codec-head' },
      span({ class: 'codec-title' }, 'JPEG XL codec pipeline'),
      span({ class: 'codec-label', id: 'codec-label', 'aria-live': 'polite' }, CODEC_STAGES[0].note),
    ),
    div({ class: 'codec-frame' },
      canvasEl(),
    ),
    div({ class: 'codec-controls' },
      div({ class: 'codec-stages', role: 'tablist', 'aria-label': 'codec pipeline stages' },
        ...CODEC_STAGES.map((st, i) => button({
          type: 'button',
          class: 'codec-stage',
          role: 'tab',
          'data-stage': st.key,
          'aria-selected': i === 0 ? 'true' : 'false',
          onclick: () => selectCodecStage(i),
        }, st.label)),
      ),
      div({ class: 'codec-buttons' },
        button({ type: 'button', id: 'codec-toggle', class: 'btn sm', onclick: toggleCodecAnimation }, 'Play'),
        button({ type: 'button', id: 'codec-step', class: 'btn ghost sm', onclick: stepCodecAnimation }, 'Step'),
        button({ type: 'button', id: 'codec-reset', class: 'btn ghost sm', onclick: resetCodecAnimation }, 'Reset'),
      ),
    ),
  )
}

function canvasEl() {
  return createCanvas()
}

function createCanvas() {
  const canvas = document.createElement('canvas')
  canvas.id = 'codec-canvas'
  canvas.className = 'codec-canvas'
  canvas.setAttribute('role', 'img')
  canvas.setAttribute('aria-label', 'animated JPEG XL codec pipeline: source pixels to transform blocks to entropy bitstream to rendered pixels')
  return canvas
}

const HERO_WIN_TOOLS = [
  { key: 'blxl', label: 'Blood' },
  { key: 'jxl_cli', label: 'Rust' },
  { key: 'djxl', label: 'C++' },
]

// Compiled test count recorded by the last full `blood test` run of this branch.
const VERIFIED_TEST_COUNT = 852

function heroStats() {
  return div({ class: 'hero-stats', id: 'hero-stats', 'aria-label': 'blxl results at a glance' },
    ...RESULT_METRICS.map((m) => statTile(m.label.replace(/^Corpus /, ''), () => `${m.value}/${m.total}`)),
  )
}

function heroWinCountsText(metric) {
  const counts = corpusWinnerCounts(metric)
  return HERO_WIN_TOOLS.map((t) => `${t.label} ${counts[t.key] ?? 0}`).join(' / ')
}

function heroSizeRatioText() {
  const b = ui.benchData.val
  const ratio = b && b.sizes && b.sizes.totals ? b.sizes.totals.ratio : null
  return ratio === null || ratio === undefined ? '…' : `${fmt(ratio)}×`
}

function heroSizeNoteText() {
  const b = ui.benchData.val
  const t = b && b.sizes && b.sizes.totals
  if (!t) return 'loading binary sizes…'
  return `${fmtInt(t.ours_bytes ?? 0)} B vs ${fmtInt(t.reference_bytes ?? 0)} B = ${t.ours_count ?? 0} vs ${t.reference_count ?? 0} binaries / ${fmtInt(t.jxl_cli_bytes ?? 0)} B Rust jxl_cli`
}

function heroWinStat(key, valueText, noteText) {
  return div({ class: 'stat hero-win win-stat' },
    span({ class: 'stat-key' }, key),
    span({ class: 'stat-value' }, animatedText(valueText)),
    noteText ? span({ class: 'stat-note' }, typeof noteText === 'function' ? animatedText(noteText) : noteText) : '',
  )
}

function heroWins() {
  return div({ class: 'hero-wins', id: 'hero-wins', 'aria-label': 'blxl wins vs references' },
    heroWinStat('Speed Wins', () => ui.benchData.val ? heroWinCountsText('speed') : 'loading…', ''),
    heroWinStat('Memory Wins', () => ui.benchData.val ? heroWinCountsText('memory') : 'loading…', ''),
    heroWinStat('Binary Size', heroSizeRatioText, heroSizeNoteText),
    heroWinStat('Tests', () => `${VERIFIED_TEST_COUNT}/${VERIFIED_TEST_COUNT}`, 'all suites · 0 failed'),
  )
}

// Aggregate-only summary of the local private benchmark corpus (bench/local_summary.blood
// writes `local_corpus` into bench.json). Every number below is read from those fields and
// every percentage/ratio verdict is derived here; no benchmark value is hardcoded.
function localCorpus() {
  if (!ui.benchData.val || !ui.benchData.val.local_corpus) return null
  const lc = ui.benchData.val.local_corpus
  return lc.schema === 'blxl-local-corpus-v1' ? lc : null
}

function localNum(n) {
  const v = Number(n)
  if (!Number.isFinite(v)) return '…'
  return v.toFixed(5).replace(/0+$/, '').replace(/\.$/, '')
}

function localRatio(ratio) {
  const v = Number(ratio)
  return Number.isFinite(v) ? `${localNum(v)}×` : '…'
}

function localPct(pct) {
  return `${Number(pct).toFixed(1)}%`
}

function localSizeNote(ratio) {
  const v = Number(ratio)
  if (!Number.isFinite(v)) return 'size vs libjxl'
  return v <= 1
    ? `size vs libjxl · BlXL ${localPct((1 - v) * 100)} smaller`
    : `size vs libjxl · BlXL ${localPct((v - 1) * 100)} larger`
}

function localTimeNote(ratio, label) {
  const v = Number(ratio)
  if (!Number.isFinite(v) || v <= 0) return label
  return v >= 1
    ? `${label} · BlXL ${localPct((v - 1) * 100)} faster`
    : `${label} · BlXL ${localPct((1 / v - 1) * 100)} slower`
}

// Decode ratios are blxl/ref (unlike encode's ref_over_blxl_time): <1 means BlXL is faster.
function localDecodeTimeNote(ratio, label) {
  const v = Number(ratio)
  if (!Number.isFinite(v) || v <= 0) return label
  return v <= 1
    ? `${label} · BlXL ${localPct((1 - v) * 100)} faster`
    : `${label} · BlXL ${localPct((v - 1) * 100)} slower`
}

function localMb(kb) {
  const v = Number(kb)
  return Number.isFinite(v) ? `${fmtInt(Math.round(v / 1000))} MB` : '…'
}

function localGb(bytes) {
  const v = Number(bytes)
  return Number.isFinite(v) ? `${(v / 1e9).toFixed(2)} GB` : '…'
}

function localWinsText(cmp) {
  return `faster ${fmtInt(cmp.blxl_faster)} / ${fmtInt(cmp.libjxl_faster)} · smaller ${fmtInt(cmp.blxl_smaller)} / ${fmtInt(cmp.libjxl_smaller)}`
}

function localMetric(big, note) {
  return div({ class: 'local-metric' },
    span({ class: 'local-big' }, big),
    span({ class: 'local-note' }, note),
  )
}

function localCard(title, subtitle, ...children) {
  return div({ class: 'local-card' },
    div({ class: 'local-card-head' },
      span({ class: 'local-card-title' }, title),
      subtitle ? span({ class: 'local-card-sub' }, subtitle) : '',
    ),
    ...children,
  )
}

function localEncodeCard(title, subtitle, cmp) {
  if (!cmp) return localCard(title, subtitle, div({ class: 'local-note' }, 'encode data unavailable'))
  return localCard(title, subtitle,
    localMetric(localRatio(cmp.blxl_over_ref_bytes), localSizeNote(cmp.blxl_over_ref_bytes)),
    localMetric(localRatio(cmp.ref_over_blxl_time), localTimeNote(cmp.ref_over_blxl_time, 'speed ref/blxl')),
    div({ class: 'local-wins' }, localWinsText(cmp)),
  )
}

function localDecodeCard(d) {
  const lossy = d ? d.lossy_blxl : null
  const lossless = d ? d.lossless_blxl : null
  if (!lossy || !lossless) return localCard('Decode', 'BlXL lossy outputs', div({ class: 'local-note' }, 'decode data unavailable'))
  return localCard('Decode', 'BlXL lossy outputs',
    localMetric(localRatio(lossy.blxl_over_djxl_time), localDecodeTimeNote(lossy.blxl_over_djxl_time, 'djxl time')),
    localMetric(localRatio(lossy.blxl_over_jxl_cli_time), localDecodeTimeNote(lossy.blxl_over_jxl_cli_time, 'jxl_cli time')),
    localMetric(localMb(lossy.blxl_rss_kb_median), `median RSS · djxl ${localMb(lossy.djxl_rss_kb_median)} · jxl_cli ${localMb(lossy.jxl_cli_rss_kb_median)}`),
    div({ class: 'local-wins' }, `fastest ${fmtInt(lossy.blxl_fastest)} / ${fmtInt(lossy.djxl_fastest)} / ${fmtInt(lossy.jxl_cli_fastest)}`),
    div({ class: 'local-lossless' }, `lossless outputs: ${localRatio(lossless.blxl_over_djxl_time)} djxl · ${localRatio(lossless.blxl_over_jxl_cli_time)} jxl_cli · fastest ${fmtInt(lossless.blxl_fastest)} / ${fmtInt(lossless.djxl_fastest)} / ${fmtInt(lossless.jxl_cli_fastest)}`),
  )
}

function heroLocalMetaText() {
  const lc = localCorpus()
  if (!lc) return ''
  const c = lc.corpus || {}
  return `${fmtInt(c.images)} images · ${localGb(c.bytes)} · ${fmtInt(c.phone_images)} phone images · ${fmtInt(c.immich_images)} Immich images`
}

function heroLocalReliability(lc) {
  const c = lc.checks || {}
  const f = lc.failures || {}
  const images = lc.corpus && lc.corpus.images ? lc.corpus.images : 0
  return div({ class: 'hero-local-reliability' },
    div({ class: 'local-rel-row' },
      span({ class: 'local-rel-item local-rel-strong' }, `${fmtInt(c.decode_ok)} / ${fmtInt(c.decode_ops)} decode ops`),
      span({ class: 'local-rel-item' }, `${fmtInt(c.decode_fail)} decode failures`),
      span({ class: 'local-rel-item' }, `${fmtInt(c.shape_mismatches_between_decoders)} shape mismatches`),
      span({ class: 'local-rel-item local-rel-strong' }, `${fmtInt(f.encode_lossless_blxl_ok)} / ${fmtInt(images)} lossless ok`),
      span({ class: 'local-rel-item local-rel-strong' }, `${fmtInt(f.encode_lossy_blxl_ok)} / ${fmtInt(images)} lossy ok`),
      span({ class: 'local-rel-item' }, `libjxl ${fmtInt(f.encode_lossless_libjxl_ok)} / ${fmtInt(images)} lossless ok · ${fmtInt(f.encode_lossy_libjxl_ok)} / ${fmtInt(images)} lossy ok`),
    ),
    div({ class: 'local-rel-causes' },
      `encode failures: ${fmtInt(f.unique_images_any_encode_failure)} images with any failure · BlXL JPEG ${fmtInt(f.blxl_jpeg_fails)} · libjxl JPEG lossless ${fmtInt(f.libjxl_jpeg_lossless_fails)} · libjxl PNG sBIT ${fmtInt(f.libjxl_png_fails_sbit)} / ${fmtInt(f.libjxl_png_fails)} · WebP BlXL ${fmtInt(f.webp_blxl_ok)} / ${fmtInt(f.webp_total)} · libjxl ${fmtInt(f.webp_libjxl_ok)} · unreadable BlXL ${fmtInt(f.unreadable_blxl_ok)} · libjxl lossy ${fmtInt(f.unreadable_libjxl_lossy_ok)} / ${fmtInt(f.unreadable_total)}`,
    ),
  )
}

function heroLocalBody() {
  if (!ui.benchData.val) {
    return div({ class: 'hero-local-unavailable' }, ui.benchError.val ? 'local corpus benchmark unavailable' : 'loading local corpus benchmark…')
  }
  const lc = localCorpus()
  if (!lc) return div({ class: 'hero-local-unavailable' }, 'local corpus benchmark unavailable')
  const encode = lc.encode || {}
  return div({ class: 'hero-local-body' },
    div({ class: 'hero-local-grid', id: 'hero-local-grid' },
      localEncodeCard('Lossless Encode', '-d 0', encode.lossless),
      localEncodeCard('Lossless Pixels', '-d 0 -j 0', encode.lossless_pixel),
      localEncodeCard('Lossy Encode', '-d 1 -j 0', encode.lossy),
      localDecodeCard(lc.decode),
    ),
    heroLocalReliability(lc),
  )
}

function heroLocalBench() {
  return div({ class: 'hero-local', id: 'hero-local', 'aria-label': 'local corpus benchmark aggregate results' },
    div({ class: 'hero-local-head' },
      span({ class: 'hero-local-title' }, 'Local Corpus Benchmark'),
      animatedText(() => heroLocalMetaText(), { class: 'hero-local-meta' }),
    ),
    div({ class: 'hero-local-privacy' }, 'aggregate only · no private images, names, paths or per-file rows'),
    () => heroLocalBody(),
  )
}

function buildCommandRow(line) {
  const space = line.indexOf(' ')
  const bin = space < 0 ? line : line.slice(0, space)
  const rest = space < 0 ? '' : line.slice(space)
  return div({ class: 'build-cmd' },
    span({ class: 'build-prompt', 'aria-hidden': 'true' }, '$'),
    code({ class: 'build-cmd-text' },
      span({ class: 'build-cmd-bin' }, bin),
      rest,
    ),
  )
}

function hero() {
  return header({ class: 'hero' },
    div({ class: 'hero-bg', 'aria-hidden': 'true' },
      div({ class: 'hero-glow' }),
      div({ class: 'hero-grid' }),
      div({ class: 'hero-ring' }),
    ),
    div({ class: 'wrap' },
      div({ class: 'hero-inner' },
        div({ class: 'hero-copy' },
          div({ class: 'eyebrow' }, span({ class: 'dot' }), 'ISO/IEC 18181 · JPEG XL'),
          h1({ class: 'wordmark' }, 'blxl'),
          p({ class: 'pitch' }, 'a ', span({ class: 'stamp' }, 'JPEG XL'), ' codec written in ', span({ class: 'stamp' }, 'Blood'), '.'),
          div({ class: 'badges' },
            span({ class: 'badge accent' }, 'pre-alpha'),
            span({ class: 'badge' }, 'decoder: modular + VarDCT'),
            span({ class: 'badge' }, 'encoder: modular + VarDCT'),
            span({ class: 'badge blood' }, 'Blood 0.0.25'),
          ),
          heroStats(),
          heroWins(),
          heroLocalBench(),
          heroCodec(),
        ),
      ),
      details({ class: 'hero-build', open: true },
        summary({ class: 'opt-group-summary hero-build-summary' },
          span('Build And Run'),
          span({ class: 'opt-count' }, '6 commands'),
        ),
        div({ class: 'build-panel' },
          div({ class: 'build-title' },
            span({ class: 'code-title' }, 'Local Commands'),
            button({ type: 'button', id: 'copy-commands', class: 'btn sm', onclick: copyCommands }, () => ui.copied.val ? 'Copied' : 'Copy Commands'),
          ),
          div({ class: 'build-commands' }, ...COMMANDS.split('\n').map(buildCommandRow)),
          div({ class: 'actions' },
            linkButton('github.com/Kyza/blxl', URL_BLXL),
            linkButton('Specification', URL_ISO),
          ),
        ),
      ),
    ),
  )
}

// ---------------------------------------------------------------------------
// Blocked on Blood (compact strip; full text in closed details)
// ---------------------------------------------------------------------------

const BLOCKED_ITEMS = [
  { key: 'target-arch', label: 'target_arch' },
]

function selectBlocked(key, detailsEl) {
  ui.blockedActive.val = key
  if (detailsEl) detailsEl.open = true
  document.querySelectorAll('.blocked-chip').forEach((el) => {
    const on = el.dataset.blocked === key
    el.classList.toggle('active', on)
    el.setAttribute('aria-pressed', on ? 'true' : 'false')
  })
  document.querySelectorAll('.blocked-item').forEach((el) => {
    el.classList.toggle('active', el.dataset.blocked === key)
  })
}

function blockedBand() {
  const detailsEl = details({ class: 'blocked-details', id: 'blocked-details' },
    summary({ class: 'opt-group-summary' }, span('Blocked On Blood (0.0.25)'), span({ class: 'opt-count' }, '1 item')),
    div({ class: 'callout danger' },
      ul({ class: 'list' },
        li({ class: 'blocked-item active', 'data-blocked': 'target-arch' },
          'Target-architecture conditional compilation: Blood 0.0.25 has no user-visible @cfg(target_arch) or target_arch query for pure-Blood code. @target_feature is restricted to the std/compiler realm and accepts only avx512_v4, avx512_vnni, avx512_vbmi2 and avx512_bitalg; std.cpu exposes only those four runtime probes (no has_avx2, no arch()). blxl is Blood plus small native C helpers (jxl/native/quant_bias.c, jxl/native/brotli_shim.c and blxl/native/jpeg_decode.c) compiled per target and statically linked, with no unsafe; the pure-Blood reciprocal fallback in jxl/vardct/approx_rcp.blood remains ungated, and wasm FMA parity falls back to software fmaf. Open Blood issues: ',
          a({ href: URL_BLOOD_270 }, URL_BLOOD_270), ', ', a({ href: URL_BLOOD_3049 }, URL_BLOOD_3049), '.'),
      ),
    ),
    p({ class: 'caption' }, 'source: README.md · docs/CHECKLIST.md · docs/SITE_SPEC.md'),
  )
  return band(
    'blocked',
    'BLOCKED ON BLOOD',
    'Blood 0.0.25 gaps.',
    '',
    div({ class: 'blocked-strip', role: 'group', 'aria-label': 'Blocked on Blood items' },
      div({ class: 'blocked-strip-title' }, 'Blocked on Blood'),
      ...BLOCKED_ITEMS.map((item, i) => button({
        type: 'button',
        class: i === 0 ? 'blocked-chip active' : 'blocked-chip',
        'data-blocked': item.key,
        'aria-pressed': i === 0 ? 'true' : 'false',
        onclick: () => selectBlocked(item.key, detailsEl),
      }, item.label)),
    ),
    detailsEl,
  )
}

// ---------------------------------------------------------------------------
// CLI parity gauges
// ---------------------------------------------------------------------------

function parityGauge(e) {
  const r = 30
  const circ = 2 * Math.PI * r
  const dash = circ * (e.parityPct / 100)
  return div({ class: `parity-card parity-${e.key}` },
    button({
      type: 'button',
      class: () => `parity-gauge ${ui.parityActive.val === e.key ? 'active' : ''}`,
      'data-tool': e.key,
      'data-parity': `${e.parity}/${e.total}`,
      'data-fully-supported': `${e.supported}/${e.total}`,
      'data-parity-pct': String(e.parityPct),
      'aria-label': `${e.key} ${e.parityPct}% parity, ${e.supported} of ${e.total} options fully supported`,
      'aria-pressed': () => ui.parityActive.val === e.key ? 'true' : 'false',
      onclick: () => { ui.parityActive.val = e.key },
    },
      svg.svg({ class: 'gauge-ring', viewBox: '0 0 80 80', 'aria-hidden': 'true' },
        svg.circle({ class: 'gauge-ring-bg', cx: 40, cy: 40, r, fill: 'none' }),
        svg.circle({ class: 'gauge-ring-tex', cx: 40, cy: 40, r: 20, fill: 'none' }),
        svg.circle({
          class: 'gauge-ring-fg', cx: 40, cy: 40, r, fill: 'none',
          'stroke-dasharray': `${dash.toFixed(1)} ${(circ - dash).toFixed(1)}`,
          transform: 'rotate(-90 40 40)',
        }),
      ),
      span({ class: 'gauge-pct', 'data-count': `${e.parityPct}%` }, `${e.parityPct}%`),
      span({ class: 'gauge-tool' }, e.key),
      span({ class: 'gauge-count', 'data-count': parityDetailLabel(e) }, parityDetailLabel(e)),
    ),
    span({ class: 'gauge-note' }, e.note),
  )
}

function parityBand() {
  const entries = cliParityEntries()
  return band(
    'parity',
    'CLI PARITY',
    'fully supported / documented options.',
    '',
    div({ class: 'parity-grid', id: 'parity-gauges', role: 'list', 'aria-label': 'JPEG XL CLI feature parity' },
      ...entries.map((e) => div({ class: 'parity-cell', role: 'listitem' }, parityGauge(e))),
    ),
    div({ class: 'parity-live sr-only', id: 'parity-live', 'aria-live': 'polite' }, () => {
      const e = entries.find((x) => x.key === ui.parityActive.val) || entries[0]
      return `${e.key}: ${e.supported}/${e.total} supported · ${e.note}`
    }),
    p({ class: 'caption' }, 'blxl is the combined CLI of djxl, cjxl, jxltran and cjxl_tiny: no separate row. Full statuses in the option suites below.'),
  )
}

// ---------------------------------------------------------------------------
// Converter
// ---------------------------------------------------------------------------

function sampleButton(sample) {
  return button({
    type: 'button',
    class: () => ui.sampleActive.val === sample.name ? 'sample-btn active' : 'sample-btn',
    title: `try ${sample.name} (${sample.note})`,
    onclick: () => runSample(sample.name),
  }, sample.name, span({ class: 'size' }, sample.size))
}

function previewArea() {
  return () => {
    const native = ui.jxlNative.val && !ui.nativeMismatch.val && ui.previewNativeUrl.val
    if (ui.compareBefore.val) {
      return createRevealer({
        before: ui.compareBefore.val,
        after: native ? ui.previewNativeUrl.val : ui.previewUrl.val,
        afterCanvas: native ? null : ui.previewCanvas.val,
        beforeLabel: ui.compareBeforeLabel.val,
        afterLabel: ui.compareAfterLabel.val,
        width: ui.imageWidth.val,
        height: ui.imageHeight.val,
      })
    }
    if (native) {
      return img({
        id: 'preview',
        class: previewClass,
        src: ui.previewNativeUrl.val,
        alt: 'Image preview',
      })
    }
    if (ui.previewCanvas.val) {
      const canvas = ui.previewCanvas.val
      canvas.id = 'preview'
      canvas.className = 'preview-img has-image preview-canvas'
      canvas.setAttribute('role', 'img')
      canvas.setAttribute('aria-label', 'Image preview')
      return canvas
    }
    return img({
      id: 'preview',
      class: previewClass,
      src: ui.previewUrl,
      alt: 'Image preview',
    })
  }
}

function sourceControls() {
  return div({ class: 'source-controls' },
    button({
      type: 'button',
      id: 'paste-clipboard',
      class: 'btn ghost sm',
      onclick: pasteFromClipboard,
    }, 'Paste From Clipboard'),
    div({ class: 'link-row' },
      input({
        type: 'text',
        id: 'link-url',
        class: 'link-input',
        placeholder: 'https://…/image.png or .jxl',
        'aria-label': 'Image URL',
        spellcheck: 'false',
        autocomplete: 'off',
        onkeydown: (e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            loadFromLinkInput()
          }
        },
      }),
      button({
        type: 'button',
        id: 'load-link',
        class: 'btn sm',
        onclick: loadFromLinkInput,
      }, 'Load Link'),
    ),
  )
}

// The card is the dropzone in both states; empty shows the upload prompt, loaded shows the
// integrated toolbar + edge-to-edge preview.
function emptyPreview() {
  return div({ class: 'preview-frame preview-frame-empty' },
    () => ui.errorMessage.val
      ? div({ class: 'preview-error', role: 'alert' },
          ui.errorMessage.val,
          div({ class: 'preview-command' }, `command: ${activeCommandLine()}`),
        )
      : '',
    () => ui.hintMessage.val
      ? div({ class: 'preview-hint', role: 'status' }, ui.hintMessage.val)
      : '',
    div({ class: 'preview-empty' },
      uploadIcon(),
      div({ class: 'dropzone-title' }, 'drop .jxl / png / jpeg / webp or paste'),
      div({ class: 'dropzone-sub' }, 'local wasm · no upload'),
      button({
        type: 'button',
        class: 'btn primary lg',
        onclick: () => document.getElementById('file').click(),
      }, 'Choose File'),
      sourceControls(),
      div({ class: 'preview-empty-meta' },
        span({ class: 'preview-empty-title' }, 'Image preview'),
        span({ class: 'preview-empty-sub' }, 'choose a file to preview it here.'),
        () => span({ class: renderBadgeClass() }, renderBadgeText()),
      ),
    ),
  )
}

function loadingPhase(key) {
  return () => span({
    class: ui.loadingStage.val === key ? 'preview-phase active' : 'preview-phase',
    'data-phase': key,
  }, phaseLabel(key))
}

function gaugePlaceholder() {
  return ui.loading.val ? 'measuring…' : 'awaiting input'
}

function previewGauge() {
  return div({
    class: () => ui.loading.val ? 'preview-gauge preview-gauge-loading' : 'preview-gauge',
    id: 'preview-gauge',
    'aria-live': 'polite',
  },
    div({ class: 'gauge-row' },
      span({ class: 'gauge-label' }, 'Conversion Quality'),
      span({ id: 'gauge-quality', class: () => `gauge-value ${ui.gaugeTone.val}` },
        animatedText(() => ui.gaugeQuality.val || gaugePlaceholder())),
    ),
    div({ class: 'gauge-row' },
      span({ class: 'gauge-label' }, 'Live Speed'),
      span({ id: 'gauge-speed', class: 'gauge-value' },
        animatedText(() => ui.gaugeSpeed.val || gaugePlaceholder())),
    ),
    div({ class: 'gauge-row' },
      span({ class: 'gauge-label' }, 'Parity'),
      span({ id: 'gauge-parity', class: () => `gauge-value ${ui.gaugeParityTone.val}` },
        animatedText(() => ui.gaugeParity.val || gaugePlaceholder())),
    ),
    div({ class: 'gauge-row' },
      span({ class: 'gauge-label' }, 'Destruction Check'),
      span({ id: 'gauge-destruction', class: () => `gauge-value ${ui.destructionTone.val}` },
        animatedText(() => ui.destructionText.val || gaugePlaceholder())),
    ),
    () => ui.destroyed.val
      ? div({ class: 'destruction-alert', id: 'destruction-alert', role: 'alert' },
          ui.destructionText.val)
      : '',
    () => ui.loading.val
      ? div({ class: 'gauge-note' }, 'live gauge · Blood wasm runs in the browser.')
      : (ui.gaugeNote.val ? div({ class: 'gauge-note', id: 'gauge-note' }, ui.gaugeNote.val) : ''),
    () => ui.issueUrl.val
      ? a({
          id: 'report-issue',
          class: 'btn primary sm report-issue',
          href: ui.issueUrl.val,
          target: '_blank',
          rel: 'noopener',
        }, 'Report Issue on GitHub')
      : '',
  )
}

function loadingFlowNodes() {
  const encode = loadingDirection() === 'encode'
  // Decode lists the target (Pixels) on the left and points arrows left, so the flow reads
  // right-to-left: Bitstream -> ANS -> Pixels.
  const nodes = encode
    ? [['pixels', 'Pixels'], ['blocks', 'Blocks'], ['bitstream', 'Bitstream']]
    : [['pixels', 'Pixels'], ['ans', 'ANS'], ['bitstream', 'Bitstream']]
  return nodes.map(([key, label], i) => span({ class: `flow-step flow-step-${key}` },
    i > 0 ? span({ class: 'flow-arrow', 'aria-hidden': 'true' }, encode ? '→' : '←') : '',
    span({ class: `flow-node node-${key}` },
      span({ class: 'flow-shape', 'aria-hidden': 'true' }),
      span({ class: 'flow-label' }, label),
    ),
  ))
}

function loadingCard() {
  return div({ class: 'preview-panel' },
    div({ class: 'preview-toolbar' },
      span({ class: 'preview-toolbar-title' }, 'Image preview'),
      () => span({ class: renderBadgeClass() }, renderBadgeText()),
      () => span({ class: 'preview-command' }, `command: ${activeCommandLine()}`),
      button({
        type: 'button',
        class: 'btn ghost sm',
        onclick: () => document.getElementById('file').click(),
      }, 'Choose File'),
    ),
    div({
      class: () => `preview-frame preview-frame-loading ${loadingDirection() === 'encode' ? 'loading-encode' : 'loading-decode'}`,
    },
      div({
        class: () => `preview-loading loading-${loadingDirection()}`,
        role: 'status',
        'aria-live': 'polite',
        'data-loading-kind': () => loadingDirection(),
        'data-loading-direction': () => loadingDirection() === 'encode' ? 'forward' : 'reverse',
        'data-loading-stage': () => ui.loadingStage.val,
      },
        div({ class: () => `preview-spinner spinner-${loadingDirection()}`, 'aria-hidden': 'true' }),
        div({ class: 'preview-flow', 'aria-hidden': 'true' }, ...loadingFlowNodes()),
        () => div({ class: 'preview-loading-label' }, loadingLabel()),
        div({
          class: () => `preview-progress progress-${loadingDirection()}`,
          role: 'progressbar',
          'aria-label': () => loadingDirection() === 'encode' ? 'encoding' : 'decoding',
        },
          div({ class: 'preview-progress-bar' }),
        ),
        div({ class: 'preview-phases' },
          loadingPhase('reading'),
          loadingPhase('codec'),
          loadingPhase('rendering'),
        ),
      ),
    ),
  )
}

function previewCard() {
  return div({ class: 'preview-panel' },
    () => ui.errorMessage.val
      ? div({ class: 'preview-error', role: 'alert' }, ui.errorMessage.val)
      : '',
    () => ui.hintMessage.val
      ? div({ class: 'preview-hint', role: 'status' }, ui.hintMessage.val)
      : '',
    div({ class: 'preview-toolbar' },
      span({ class: 'preview-toolbar-title' }, 'Image preview'),
      span({ class: 'preview-dims' }, ui.previewDims.val),
      () => span({ class: renderBadgeClass() }, renderBadgeText()),
      () => span({ class: 'preview-command' }, `command: ${activeCommandLine()}`),
      button({
        type: 'button',
        class: 'btn ghost sm',
        onclick: () => document.getElementById('file').click(),
      }, 'Choose File'),
    ),
    sourceControls(),
    div({ class: 'preview-frame' }, previewArea()),
  )
}

function statCell(key, value, valueId = '') {
  return div({ class: 'stat converter-stat' },
    span({ class: 'stat-key' }, key),
    span({ class: 'stat-value', id: valueId || undefined }, animatedText(value)),
  )
}

function sizeRatioText() {
  const input = ui.sizeInput.val
  const output = ui.sizeOutput.val
  if (!input || !output) return '—'
  return `${(output / input).toFixed(2)}x`
}

// One stats panel for the converted image: file/input/output/time/ratio, quality gauge
// and size meter share a header, dividers and grid.
function converterStats() {
  return div({
    class: () => ui.loading.val ? 'converter-stats preview-stats preview-stats-loading' : 'converter-stats preview-stats',
    id: 'converter-stats',
    'aria-live': 'polite',
  },
    div({ class: 'stats-head' },
      span({ class: 'code-title' }, 'Conversion Stats'),
      span({ class: 'stats-sub' }, () => ui.loading.val ? 'measuring wasm codec…' : 'converted image · wasm'),
    ),
    div({ class: 'stats-grid' },
      statCell('File', () => ui.file.val, 'stat-file'),
      statCell('Input', () => ui.input.val, 'stat-input'),
      statCell('Output', () => ui.output.val, 'stat-output'),
      statCell('Time', () => ui.time.val, 'stat-time'),
      statCell('Size Ratio', sizeRatioText, 'stat-ratio'),
    ),
    previewGauge(),
    div({ class: 'size-meter', id: 'size-meter', 'aria-live': 'polite' },
      animatedText(() => ui.loading.val ? 'measuring size…' : (ui.sizeLabel.val || 'size meter · drop a file or try a sample'), { class: 'size-meter-label' }),
      div({ class: 'size-meter-track' },
        div({ class: 'size-meter-fill', style: () => `width: ${sizeMeterWidth()}%` }),
      ),
    ),
  )
}

const CLIPBOARD_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']
const LINK_IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp', '.gif']
const CLIPBOARD_BLOCKED_HINT = 'clipboard access was blocked · press Ctrl+V to paste an image or image link'

function clipboardFileName(type) {
  const subtype = String(type || 'image/png').split('/')[1] || 'png'
  return `clipboard.${subtype === 'jpeg' ? 'jpg' : subtype}`
}

// Plain text is treated as a link only when it is an http(s) or data:image URL.
function linkText(text) {
  const lines = String(text || '').split(/[\r\n]+/).map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
  const first = lines[0] || ''
  return /^(https?:\/\/|data:image\/)/i.test(first) ? first : ''
}

function linkContentType(res) {
  return String(res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase()
}

function linkExtension(contentType) {
  if (contentType === 'image/jxl') return '.jxl'
  if (contentType === 'image/png') return '.png'
  if (contentType === 'image/jpeg') return '.jpg'
  if (contentType === 'image/webp') return '.webp'
  if (contentType === 'image/gif') return '.gif'
  return ''
}

// Derives a filename from the URL path (query stripped); falls back to link.<ext>.
function linkFileName(url, contentType) {
  let base = ''
  if (!url.startsWith('data:')) {
    try {
      const path = new URL(url).pathname
      base = decodeURIComponent(path.split('/').filter(Boolean).pop() || '')
    } catch {
      base = ''
    }
  }
  const ext = linkExtension(contentType)
  if (!base) return `link${ext || '.png'}`
  if (ext === '.jxl' && !base.toLowerCase().endsWith('.jxl')) {
    return base.replace(/\.[^.]+$/, '') + '.jxl'
  }
  if (!/\.[a-z0-9]+$/i.test(base)) return base + ext
  return base
}

function classifyLink(url, contentType) {
  const name = linkFileName(url, contentType)
  const lower = name.toLowerCase()
  const knownType = contentType === 'image/jxl' || CLIPBOARD_IMAGE_TYPES.includes(contentType)
  if (!knownType && contentType && contentType !== 'application/octet-stream') {
    return { kind: '', name, reason: `unsupported link content: ${contentType}` }
  }
  if (lower.endsWith('.jxl') || contentType === 'image/jxl') {
    return { kind: 'decode', name: lower.endsWith('.jxl') ? name : `${name}.jxl` }
  }
  const imageExt = LINK_IMAGE_EXTENSIONS.some((ext) => lower.endsWith(ext))
  if (CLIPBOARD_IMAGE_TYPES.includes(contentType) || imageExt) {
    return { kind: 'encode', name }
  }
  const reason = contentType
    ? `unsupported link content: ${contentType}`
    : 'unsupported link: expected .jxl / png / jpeg / webp'
  return { kind: '', name, reason }
}

function showConvertHint(message) {
  ui.errorMessage.val = ''
  ui.hintMessage.val = message
  setStatus(message, false)
}

function showLinkError(message) {
  ui.hintMessage.val = ''
  ui.errorMessage.val = message
  setStatus(message, true)
}

async function loadFromUrl(raw) {
  const url = linkText(raw)
  if (!url) {
    showLinkError('unsupported link: use an http(s) URL to an image or a data:image/ URL')
    return
  }
  if (jobState.busy) return
  ui.errorMessage.val = ''
  ui.hintMessage.val = ''
  setStatus('loading link…', false)
  let res
  try {
    res = await fetch(url)
  } catch {
    showLinkError(`could not load ${url}: network or CORS blocked · download the file and drop it here`)
    return
  }
  if (!res.ok) {
    showLinkError(`could not load ${url}: HTTP ${res.status} · download the file and drop it here`)
    return
  }
  const contentType = linkContentType(res)
  const link = classifyLink(url, contentType)
  if (!link.kind) {
    showLinkError(`${link.reason} · ${url}`)
    return
  }
  let blob
  try {
    blob = await res.blob()
  } catch {
    showLinkError(`could not read ${url} · download the file and drop it here`)
    return
  }
  if (!blob || blob.size === 0) {
    showLinkError(`could not load ${url}: empty response · download the file and drop it here`)
    return
  }
  const file = new File([blob], link.name, { type: contentType || blob.type || 'application/octet-stream' })
  await handleFile(file)
}

function loadFromLinkInput() {
  const el = document.getElementById('link-url')
  const url = el ? el.value.trim() : ''
  if (!url) {
    showConvertHint('enter an image URL or data:image/ URL, or press Ctrl+V to paste one')
    return
  }
  loadFromUrl(url)
}

async function pasteFromClipboard() {
  if (jobState.busy) return
  if (!navigator.clipboard || typeof navigator.clipboard.read !== 'function') {
    showConvertHint(CLIPBOARD_BLOCKED_HINT)
    return
  }
  try {
    const items = await navigator.clipboard.read()
    for (const item of items) {
      const type = CLIPBOARD_IMAGE_TYPES.find((t) => item.types.includes(t))
      if (type) {
        const blob = await item.getType(type)
        await handleFile(new File([blob], clipboardFileName(type), { type }))
        return
      }
    }
    for (const item of items) {
      if (item.types.includes('text/plain')) {
        const text = await (await item.getType('text/plain')).text()
        const url = linkText(text)
        if (url) {
          loadFromUrl(url)
          return
        }
      }
    }
    showConvertHint('clipboard has no image or image link · press Ctrl+V to paste')
  } catch {
    showConvertHint(CLIPBOARD_BLOCKED_HINT)
  }
}

function pasteTargetIsEditable(target) {
  if (!target || !(target instanceof Element)) return false
  const tag = target.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable
}

function handlePasteEvent(event) {
  if (pasteTargetIsEditable(event.target)) return
  const data = event.clipboardData
  if (!data) return
  const files = []
  if (data.files) {
    for (const file of data.files) files.push(file)
  }
  if (data.items) {
    for (const item of data.items) {
      if (item.kind !== 'file') continue
      const file = item.getAsFile()
      if (file && !files.includes(file)) files.push(file)
    }
  }
  const image = files.find((file) => CLIPBOARD_IMAGE_TYPES.includes(file.type)
    || /\.(png|jpe?g|webp|gif)$/i.test(file.name || '')) || files[0]
  if (image) {
    event.preventDefault()
    if (jobState.busy) return
    const type = image.type || 'image/png'
    const generic = !image.name || image.name.toLowerCase() === 'image.png'
    const name = generic ? clipboardFileName(type) : image.name
    handleFile(new File([image], name, { type }))
    return
  }
  const url = linkText(data.getData('text/plain') || data.getData('text/uri-list'))
  if (url) {
    event.preventDefault()
    loadFromUrl(url)
  }
}

function converterFlags() {
  const field = (labelFor, labelText, control, hint, hintId = '') => div({
    class: 'flag-field',
  },
    label({ class: 'flag-label', for: labelFor }, labelText),
    control,
    hint ? span({ class: 'flag-hint', id: hintId || undefined }, hint) : '',
  )
  return div({ class: 'converter-flags', id: 'converter-flags' },
    div({ class: 'converter-flags-head' },
      span({ class: 'code-title' }, 'Converter Flags'),
      span({ class: 'converter-flags-caption' }, 'only flags applied by the wasm converter are shown · full option suites are below'),
      button({ type: 'button', id: 'apply-flags', class: 'btn primary sm converter-flags-apply', onclick: applyFlags }, 'Apply & Convert'),
    ),
    div({ class: 'converter-hint', id: 'jpeg-default-hint' },
      'JPEG photos default to lossy -d 1; set -d 0 for lossless.',
    ),
    div({ class: 'converter-flags-groups' },
      div({ class: 'flag-group', role: 'group', 'aria-labelledby': 'flag-encode-label' },
        div({ class: 'flag-group-title', id: 'flag-encode-label' }, 'Encode · cjxl-style'),
        div({ class: 'flag-grid' },
          field('flag-distance', 'Distance (-d)',
            input({ type: 'number', id: 'flag-distance', class: 'flag-input', min: '0', max: '25', step: '0.1', value: '0', 'aria-describedby': 'flag-distance-hint' }),
            '0 = lossless · 0..25', 'flag-distance-hint'),
          field('flag-quality', 'Quality (-q)',
            input({ type: 'number', id: 'flag-quality', class: 'flag-input', min: '0', max: '100', step: '1', placeholder: 'optional', disabled: true, 'aria-describedby': 'flag-quality-hint' }),
            '0..100 · mutually exclusive with distance · clear distance to use', 'flag-quality-hint'),
          field('flag-effort', 'Effort (-e)',
            input({ type: 'number', id: 'flag-effort', class: 'flag-input', min: '1', max: '10', step: '1', value: '7', 'aria-describedby': 'flag-effort-hint' }),
            '1..10 · default 7', 'flag-effort-hint'),
          field('flag-encode-threads', 'Num Threads (--num_threads)',
            input({ type: 'number', id: 'flag-encode-threads', class: 'flag-input', min: '-1', max: '64', step: '1', value: '-1', 'aria-describedby': 'flag-encode-threads-hint' }),
            '-1 = all cores', 'flag-encode-threads-hint'),
          div({ class: 'flag-field flag-check-field' },
            label({ class: 'flag-check-label', for: 'flag-modular' },
              input({ type: 'checkbox', id: 'flag-modular', class: 'opt-check' }),
              span({ class: 'flag-label' }, 'Modular (--modular=1)'),
            ),
            span({ class: 'flag-hint' }, 'force modular (lossless at -d 0)'),
          ),
          div({ class: 'flag-field flag-check-field' },
            label({ class: 'flag-check-label', for: 'flag-container' },
              input({ type: 'checkbox', id: 'flag-container', class: 'opt-check' }),
              span({ class: 'flag-label' }, 'Container (--container=1)'),
            ),
            span({ class: 'flag-hint' }, 'ISOBMFF container wrapper'),
          ),
        ),
      ),
      div({ class: 'flag-group', role: 'group', 'aria-labelledby': 'flag-decode-label' },
        div({ class: 'flag-group-title', id: 'flag-decode-label' }, 'Decode · djxl-style'),
        div({ class: 'flag-grid' },
          field('flag-downsampling', 'Downsampling (--downsampling)',
            select({ id: 'flag-downsampling', class: 'flag-input' },
              option({ value: '1' }, '1'),
              option({ value: '2' }, '2'),
              option({ value: '4' }, '4'),
              option({ value: '8' }, '8'),
            ),
            '1/2/4/8 · output scale'),
          field('flag-color-space', 'Color Space (--color_space)',
            input({ type: 'text', id: 'flag-color-space', class: 'flag-input', placeholder: 'RGB_D65_SRG_Per_SRG', spellcheck: 'false' }),
            'optional · e.g. RGB_D65_SRG_Per_SRG'),
          field('flag-display-nits', 'Display Nits (--display_nits)',
            input({ type: 'number', id: 'flag-display-nits', class: 'flag-input', min: '0', step: '1', value: '0' }),
            '0 = off'),
          field('flag-decode-threads', 'Num Threads (--num_threads)',
            input({ type: 'number', id: 'flag-decode-threads', class: 'flag-input', min: '-1', max: '64', step: '1', value: '-1' }),
            '-1 = all cores'),
          div({ class: 'flag-field flag-check-field' },
            label({ class: 'flag-check-label', for: 'flag-norender-spotcolors' },
              input({ type: 'checkbox', id: 'flag-norender-spotcolors', class: 'opt-check' }),
              span({ class: 'flag-label' }, 'Norender Spotcolors'),
            ),
            span({ class: 'flag-hint' }, 'skip spot-colour rendering'),
          ),
        ),
      ),
    ),
    div({ class: 'converter-flags-command' },
      div({ class: 'flag-cmd-row' },
        span({ class: 'flag-cmd-label' }, 'Encode'),
        code({ class: 'flag-cmd-value', id: 'flag-encode-command' }, () => ui.activeEncodeCommand.val),
      ),
      div({ class: 'flag-cmd-row' },
        span({ class: 'flag-cmd-label' }, 'Decode'),
        code({ class: 'flag-cmd-value', id: 'flag-decode-command' }, () => ui.activeDecodeCommand.val),
      ),
    ),
  )
}

function sizeMeterWidth() {
  const input = ui.sizeInput.val
  const output = ui.sizeOutput.val
  if (!input || !output) return 0
  return Math.max(4, Math.min(100, Math.round((output / input) * 100)))
}

function updateSizeMeter(inputBytes, outputBytes) {
  ui.sizeInput.val = inputBytes
  ui.sizeOutput.val = outputBytes
  const ratio = inputBytes > 0 ? (outputBytes / inputBytes) : 0
  ui.sizeLabel.val = inputBytes > 0
    ? `${formatBytes(inputBytes)} → ${formatBytes(outputBytes)} · ${ratio.toFixed(2)}x`
    : ''
}

function converterBand() {
  return band(
    'converter',
    'CONVERTER',
    'local wasm · nothing uploaded.',
    '',
    div({
      id: 'dropzone',
      class: dropClass,
      'data-jxl-native': () => ui.jxlNative.val ? 'true' : 'false',
      ondragover: (e) => { e.preventDefault() },
    },
      () => {
        if (ui.loading.val) return loadingCard()
        return ui.previewUrl.val === EMPTY_PIXEL ? emptyPreview() : previewCard()
      },
      converterStats(),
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
      converterFlags(),
    ),
    div({ class: 'samples' },
      span({ class: 'mini-label' }, 'samples:'),
      div({ class: 'sample-row' }, ...SAMPLES.map(sampleButton)),
    ),
    div({ id: 'status', class: statusClass, role: 'status', 'aria-live': 'polite' },
      span({ class: 'dot' }),
      span(ui.status),
    ),
    details({ class: 'reference-details', id: 'wasm-abi' },
      summary({ class: 'opt-group-summary' }, span('Worker Boundary (jxl_wasm ABI)'), span({ class: 'opt-count' }, 'code')),
      codePanel('worker boundary (jxl_wasm ABI)', [
        '// site/site.js (main thread)',
        'worker.postMessage({ id, op, fileName, bytes, args }, [bytes])',
        '// site/codec-worker.js (worker)',
        'const t0 = performance.now()',
        `const rc = codec.${ABI_DECODE_CACHED}(inPtr, inLen, argPtr, argLen, ticketPtr, 8, outPtr, outLen) >>> 0`,
        'const t1 = performance.now()',
        `// wasm exports: ${ABI_DECODE_CACHED} / ${ABI_ENCODE_CACHED} (plain ${ABI_DECODE_ARGS} / ${ABI_ENCODE_ARGS}, legacy ${ABI_DECODE} / ${ABI_ENCODE} unchanged)`,
        '// time spans the first wasm call through the call that produced the result',
      ]),
    ),
  )
}

// ---------------------------------------------------------------------------
// Results
// ---------------------------------------------------------------------------

const RESULT_METRICS = [
  { key: 'decoded', label: 'Corpus Decoded', value: 120, total: 120, note: '120/120 corpus files decoded.' },
  { key: 'within', label: 'Within 6.1e-5', value: 120, total: 120, note: '120/120 corpus files within 6.1e-5 (max 5.9773e-05).' },
  { key: 'conformance', label: 'Conformance Decoded', value: 38, total: 38, note: '38/38 conformance cases decoded.' },
  { key: 'match', label: 'Conformance Match', value: 38, total: 38, note: '38/38 conformance cases match the reference (max error 4.29954e-05 on upsampling.jxl/upsampling_5.jxl).' },
]

function resultRing(metric, i) {
  const r = 34
  const circ = 2 * Math.PI * r
  const pct = metric.total > 0 ? metric.value / metric.total : 0
  const dash = circ * pct
  return button({
    type: 'button',
    class: () => `score-ring ${ui.resultActive.val === i ? 'active' : ''}`,
    'data-metric': metric.key,
    'data-value': `${metric.value}/${metric.total}`,
    'aria-pressed': () => ui.resultActive.val === i ? 'true' : 'false',
    'aria-label': `${metric.label} ${metric.value} of ${metric.total}`,
    onclick: () => { ui.resultActive.val = i },
  },
    div({ class: 'score-orbit' },
      svg.svg({ class: 'score-svg', viewBox: '0 0 84 84', 'aria-hidden': 'true' },
        svg.circle({ class: 'score-bg', cx: 42, cy: 42, r, fill: 'none' }),
        svg.circle({ class: 'score-tex', cx: 42, cy: 42, r: 24, fill: 'none' }),
        svg.circle({
          class: 'score-fg', cx: 42, cy: 42, r, fill: 'none',
          'stroke-dasharray': `${dash.toFixed(1)} ${(circ - dash).toFixed(1)}`,
          transform: 'rotate(-90 42 42)',
        }),
      ),
      span({ class: 'score-value', 'data-count': `${metric.value}/${metric.total}` }, `${metric.value}/${metric.total}`),
    ),
    span({ class: 'score-label' }, metric.label),
  )
}

function resultsBand() {
  return band(
    'results',
    'RESULTS',
    '120-file corpus vs libjxl v0.13.0 djxl.',
    '',
    div({ class: 'score-grid', id: 'result-rings', role: 'list', 'aria-label': 'corpus results' },
      ...RESULT_METRICS.map((m, i) => div({ class: 'score-cell', role: 'listitem' }, resultRing(m, i))),
    ),
    div({ class: 'result-live', id: 'result-live', 'aria-live': 'polite' }, () => {
      const m = RESULT_METRICS[ui.resultActive.val] || RESULT_METRICS[0]
      return m.note
    }),
    div({ class: 'stat-grid' },
      statTile('Shape Mismatches', '0'),
      statTile('Tolerance', PARITY_THRESHOLD_LABEL),
    ),
    details({ class: 'reference-details', id: 'result-details' },
      summary({ class: 'opt-group-summary' }, span('Per-File Max Error · Gates · ABI'), span({ class: 'opt-count' }, '7 files')),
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
      p({ class: 'muted small' }, 'Rust jxl-rs jxl_cli also differs (candle 0.00128, tirr_photo 0.2718, bike 0.000248, multiple_layers_noise_spline 0.000366, animation_spline 0.000154).'),
      p({ class: 'muted small' }, 'tolerance 6.1e-5 · 2026-12-25 · ./jxl_tools compare FILE.jxl'),
      statusPanel('gates', [
        'blood check && blood test',
        'bandage',
        'blood lint cli jxl blxl djxl cjxl jxltran cjxl_tiny tools jxl_wasm site bench',
      ], true),
      statusPanel('recorded outcomes', GATES_OUTCOMES),
      codePanel(`jxl_wasm/main.blood (${ABI_DECODE_ARGS})`, [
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
      p({ class: 'caption' }, 'source: docs/CHECKLIST.md · README.md · jxl_wasm/main.blood'),
    ),
  )
}

// ---------------------------------------------------------------------------
// Benchmarks
// ---------------------------------------------------------------------------

function benchUnavailable() {
  return div({ class: 'bench-unavailable' }, 'benchmark data unavailable')
}

function benchData() {
  return ui.benchData.val
}

function fmt(n, digits = 2) {
  return Number(n).toFixed(digits)
}

function toolCellText(tool) {
  if (!tool) return NULL_CELL
  if (tool.mean_ms === null || tool.mean_ms === undefined) return NULL_CELL
  return `${fmt(tool.mean_ms)} ms · ${fmt(tool.mps, 3)} MP/s (${fmt(tool.ratio)}x)`
}

function rssText(tool) {
  if (!tool || tool.rss_mean_mib === null || tool.rss_mean_mib === undefined) return NULL_CELL
  return `${fmt(tool.rss_mean_mib)} (max ${fmt(tool.rss_max_mib)})`
}

function toolStat(tool, meanKey, minKey, maxKey) {
  if (!tool || tool[meanKey] === null || tool[meanKey] === undefined) return null
  const mean = Number(tool[meanKey])
  const minRaw = tool[minKey]
  const maxRaw = tool[maxKey]
  const min = minRaw === null || minRaw === undefined ? mean : Number(minRaw)
  const max = maxRaw === null || maxRaw === undefined ? mean : Number(maxRaw)
  return { mean, min, max }
}

function benchPct(value, blxlMean, maxMean) {
  const pct = blxlMean > 0 ? (Number(value) / blxlMean) * 50 : (maxMean > 0 ? (Number(value) / maxMean) * 100 : 0)
  return Math.min(Math.max(pct, 0), 100)
}

function benchRangeStyle(s, blxlMean, maxMean) {
  const a = benchPct(s.min, blxlMean, maxMean)
  const b = benchPct(s.max, blxlMean, maxMean)
  const left = Math.min(a, b)
  const width = Math.max(Math.abs(b - a), 0.5)
  return `left: ${left.toFixed(2)}%; width: ${width.toFixed(2)}%;`
}

function sizeText(tool) {
  if (!tool || tool.output_bytes === null || tool.output_bytes === undefined) return NULL_CELL
  return `${tool.output_bytes} B · ${fmt(tool.bpp, 3)} bpp · ${fmt(tool.size_ratio)}x`
}

function corpusCellText(tool) {
  if (!tool || tool.mean_ms === null || tool.mean_ms === undefined) return NULL_CELL
  return `${fmt(tool.mean_ms)} ms · ${fmt(tool.mps, 3)} MP/s`
}

function toolWinFlags(tools) {
  const values = tools.map((t) => t ? t.mean_ms : Infinity)
  if (!values.some((v) => Number.isFinite(v))) return tools.map(() => false)
  return winFlags(values)
}

function winCell(text, isWin, label, missing = false) {
  return td({
    class: isWin ? 'num win' : 'num',
    'data-label': label,
    title: isWin ? 'fastest (lowest mean ms)' : (missing ? NULL_CELL_TITLE : ''),
  }, text, isWin ? span({ class: 'win-mark', 'aria-hidden': 'true' }, '▲') : '')
}

function rssCell(tool, isLow, label) {
  const missing = !tool || tool.rss_mean_mib === null || tool.rss_mean_mib === undefined
  return td({
    class: isLow ? 'num rss-cell rss-win' : 'num rss-cell',
    'data-label': label,
    title: isLow ? 'lowest memory (lowest mean RSS)' : (missing ? NULL_CELL_TITLE : ''),
  }, rssText(tool), isLow ? span({ class: 'rss-mark', 'aria-hidden': 'true' }, '▼') : '')
}

function featuredRows() {
  const b = benchData()
  return b && b.decode && b.decode.rows ? b.decode.rows : []
}

function corpusRows() {
  const b = benchData()
  return b && b.corpus && b.corpus.rows ? b.corpus.rows : []
}

function encodeRows() {
  const b = benchData()
  return b && b.encode && b.encode.rows ? b.encode.rows : []
}

function winnerCounts(rows, mode) {
  const counts = {}
  for (const t of DECODE_TOOLS) counts[t.key] = 0
  for (const r of rows) {
    const m = mode ? ((r.modes || {})[mode] || {}) : r
    const tools = DECODE_TOOLS.map((t) => m[t.key])
    const flags = toolWinFlags(tools)
    DECODE_TOOLS.forEach((t, i) => { if (flags[i]) counts[t.key] += 1 })
  }
  return counts
}

function corpusMeanMs(key) {
  let total = 0
  let count = 0
  for (const row of corpusRows()) {
    const tool = row ? row[key] : null
    if (tool && tool.mean_ms !== null && tool.mean_ms !== undefined) {
      total += Number(tool.mean_ms)
      count += 1
    }
  }
  return count ? total / count : null
}

function benchHeadline() {
  const rows = featuredRows()
  if (!rows.length) return ''
  const one = winnerCounts(rows, '1')
  const max = winnerCounts(rows, 'max')
  let line = `blxl wins ${one.blxl}/${rows.length} featured decodes at threads 1 and ${max.blxl}/${rows.length} at max.`
  const blood = corpusMeanMs('blxl')
  const rust = corpusMeanMs('jxl_cli')
  const cpp = corpusMeanMs('djxl')
  if (blood !== null && rust !== null && cpp !== null) {
    // Sign convention: positive = Blood faster than the reference mean.
    const vsRust = ((rust - blood) / rust) * 100
    const vsCpp = ((cpp - blood) / cpp) * 100
    line += ` Corpus mean (threads 1, ${corpusRows().length} files): Blood blxl ${fmt(blood)} ms · Rust jxl_cli ${fmt(rust)} ms · C++ djxl ${fmt(cpp)} ms — Blood is ${fmt(Math.abs(vsRust))}% ${vsRust >= 0 ? 'faster' : 'slower'} than Rust and ${fmt(Math.abs(vsCpp))}% ${vsCpp >= 0 ? 'faster' : 'slower'} than C++.`
  }
  return line
}

function benchCaption() {
  const b = benchData()
  if (!b) return 'source: ./bin/bench --site-json site/bench.json'
  const t = b.tools || {}
  return `source: ${b.command} · generated ${b.generated_utc} · ${b.hyperfine} · runs ${b.runs} · warmup ${b.warmup} · corpus runs ${b.corpus_runs} · Blood blxl ${t.blxl} · C++ libjxl djxl ${t.djxl} · Rust jxl-rs jxl_cli ${t.jxl_cli}`
}

function benchHost() {
  const b = benchData()
  const h = b && b.host
  if (!h) return ''
  const parts = []
  if (h.cpu_model) parts.push(h.cpu_model)
  if (h.logical_cpus) parts.push(`${h.logical_cpus} logical CPUs`)
  if (!parts.length) return ''
  return `host: ${parts.join(' · ')}`
}

function benchCommands() {
  const b = benchData()
  const runs = b ? b.runs : '?'
  const warmup = b ? b.warmup : '?'
  return [
    'blood build bench.main -o ./bin/bench',
    `./bin/bench --site-json site/bench.json --runs ${runs} --warmup ${warmup} --threads both`,
    './bin/bench --sizes',
    './bin/bench --all',
    './bin/bench --conformance',
    './bin/bench --tiny',
    './bin/bench --transcode FILE.jxl',
  ]
}

function benchChart(mode) {
  const b = benchData()
  if (!b || !b.decode) return benchUnavailable()
  const rows = b.decode.rows || []
  if (!rows.length) return benchUnavailable()
  const maxMs = Math.max(...rows.flatMap((r) => {
    const m = r.modes[mode] || {}
    return DECODE_TOOLS.map((t) => m[t.key]).filter(Boolean).map((t) => t.mean_ms || 0)
  }), 0.000001)
  const bar = (name, nameCls, cls, tool, text, blxlMean) => {
    const s = toolStat(tool, 'mean_ms', 'min_ms', 'max_ms')
    const mean = s ? s.mean : 0
    const width = Math.min(Math.max(benchPct(mean, blxlMean, maxMs), s ? 1.5 : 0), 100)
    const title = s ? `${text} · range ${fmt(s.min)}–${fmt(s.max)} ms` : text
    return div({ class: 'bench-line' },
      span({ class: `name ${nameCls}` }, name),
      div({ class: 'bench-track', role: 'img', 'aria-label': `${name}: ${title}`, title },
        s ? div({ class: `bench-range ${cls}`, style: benchRangeStyle(s, blxlMean, maxMs) }) : '',
        div({
          class: `bench-bar ${cls}`,
          style: `--w: ${width.toFixed(2)}%`,
          title,
        }),
      ),
      span({ class: 'bench-val' },
        span({ class: 'bench-mean', 'data-count': s ? `${fmt(s.mean)} ms` : NULL_CELL }, s ? `${fmt(s.mean)} ms` : NULL_CELL),
        s ? span({ class: 'bench-range-text', 'data-count': ` · ${fmt(s.min)}–${fmt(s.max)}` }, ` · ${fmt(s.min)}–${fmt(s.max)}`) : '',
      ),
    )
  }
  return div({ class: 'bench-list speed-list', 'data-threads': mode },
    ...rows.map((r) => {
      const m = r.modes[mode] || {}
      const blxlMean = m.blxl && m.blxl.mean_ms > 0 ? Number(m.blxl.mean_ms) : 0
      return div({ class: 'bench-item' },
        div({ class: 'bench-file' }, r.name.replace(/^.*\//, ''), span(`  ${r.width}×${r.height}`)),
        ...DECODE_TOOLS.filter((t) => m[t.key]).map((t) => bar(t.key, t.cls, t.bar, m[t.key], toolCellText(m[t.key]), blxlMean)),
      )
    }),
  )
}

function benchMemoryChart(mode) {
  const b = benchData()
  if (!b || !b.decode) return benchUnavailable()
  const rows = b.decode.rows || []
  if (!rows.length) return benchUnavailable()
  const maxRss = Math.max(...rows.flatMap((r) => {
    const m = r.modes[mode] || {}
    return DECODE_TOOLS.map((t) => m[t.key]).filter(Boolean).map((t) => t.rss_mean_mib || 0)
  }), 0.000001)
  const bar = (name, nameCls, cls, tool, text, blxlMean) => {
    const s = toolStat(tool, 'rss_mean_mib', 'rss_min_mib', 'rss_max_mib')
    const mean = s ? s.mean : 0
    const width = Math.min(Math.max(benchPct(mean, blxlMean, maxRss), s ? 1.5 : 0), 100)
    const title = s ? `${text} · range ${fmt(s.min)}–${fmt(s.max)} MiB` : text
    return div({ class: 'bench-line' },
      span({ class: `name ${nameCls}` }, name),
      div({ class: 'bench-track', role: 'img', 'aria-label': `${name}: ${title}`, title },
        s ? div({ class: `bench-range ${cls}`, style: benchRangeStyle(s, blxlMean, maxRss) }) : '',
        div({
          class: `bench-bar ${cls}`,
          style: `--w: ${width.toFixed(2)}%`,
          title,
        }),
      ),
      span({ class: 'bench-val' },
        span({ class: 'bench-mean', 'data-count': s ? `${fmt(s.mean)} MiB` : NULL_CELL }, s ? `${fmt(s.mean)} MiB` : NULL_CELL),
        s ? span({ class: 'bench-range-text', 'data-count': ` · ${fmt(s.min)}–${fmt(s.max)}` }, ` · ${fmt(s.min)}–${fmt(s.max)}`) : '',
      ),
    )
  }
  return div({ class: 'bench-list mem-list', 'data-threads': mode },
    ...rows.map((r) => {
      const m = r.modes[mode] || {}
      const blxlMean = m.blxl && m.blxl.rss_mean_mib > 0 ? Number(m.blxl.rss_mean_mib) : 0
      return div({ class: 'bench-item mem-item' },
        div({ class: 'bench-file' }, r.name.replace(/^.*\//, ''), span(`  ${r.width}×${r.height}`)),
        ...DECODE_TOOLS.filter((t) => m[t.key] && (m[t.key].rss_mean_mib !== null && m[t.key].rss_mean_mib !== undefined))
          .map((t) => bar(t.key, t.cls, t.bar, m[t.key], rssText(m[t.key]), blxlMean)),
      )
    }),
  )
}

function encodeSizeChart(mode) {
  const rows = encodeRows()
  if (!rows.length) return benchUnavailable()
  const maxBytes = Math.max(...rows.flatMap((r) => {
    const m = (r.modes || {})[mode] || {}
    return ENCODE_TOOLS.map((t) => m[t.key] && m[t.key].output_bytes ? m[t.key].output_bytes : 0)
  }), 1)
  return div({ class: 'bench-list encode-size-list', 'data-threads': mode },
    ...rows.map((r) => {
      const m = (r.modes || {})[mode] || {}
      return div({ class: 'bench-item' },
        div({ class: 'bench-file' }, r.name.replace(/^.*\//, ''), span(`  ${r.width}×${r.height}`)),
        ...ENCODE_TOOLS.filter((t) => m[t.key]).map((t) => {
          const bytes = m[t.key].output_bytes || 0
          return div({ class: 'bench-line' },
            span({ class: `name ${t.cls}` }, t.key),
            div({ class: 'bench-track' },
              div({
                class: `bench-bar ${t.bar}`,
                style: `--w: ${Math.max((bytes / maxBytes) * 100, 1.5).toFixed(2)}%`,
                title: `${t.label}: ${bytes} B`,
                'data-bytes': String(bytes),
              }),
            ),
            span({ class: 'bench-val', 'data-count': `${fmtInt(bytes)} B` }, `${fmtInt(bytes)} B`),
          )
        }),
      )
    }),
  )
}

function binarySizeChart() {
  const b = benchData()
  if (!b || !b.sizes) return benchUnavailable()
  const t = b.sizes.totals || {}
  const ours = t.ours_bytes ?? 0
  const ref = t.reference_bytes ?? 0
  const ratio = t.ratio
  const r = 42
  const circ = 2 * Math.PI * r
  const share = ours + ref > 0 ? ours / (ours + ref) : 0
  const dash = circ * share
  const refWidth = ours > 0 ? Math.max(2, Math.min(100, (ref / ours) * 100)) : 0
  return div({ class: 'bin-chart', id: 'binary-size-chart' },
    div({ class: 'bin-donut' },
      svg.svg({ viewBox: '0 0 120 120', 'aria-hidden': 'true' },
        svg.circle({ class: 'bin-donut-bg', cx: 60, cy: 60, r, fill: 'none' }),
        svg.circle({
          class: 'bin-donut-ref', cx: 60, cy: 60, r, fill: 'none',
          'stroke-dasharray': `${(circ - dash).toFixed(1)} ${dash.toFixed(1)}`,
          transform: 'rotate(-90 60 60)',
        }),
        svg.circle({
          class: 'bin-donut-ours', cx: 60, cy: 60, r, fill: 'none',
          'stroke-dasharray': `${dash.toFixed(1)} ${(circ - dash).toFixed(1)}`,
          transform: 'rotate(-90 60 60)',
        }),
      ),
      span({ class: 'bin-donut-ratio', 'data-count': ratio === null || ratio === undefined ? 'n/a' : `${fmt(ratio)}x` }, ratio === null || ratio === undefined ? 'n/a' : `${fmt(ratio)}x`),
    ),
    div({ class: 'bin-bars' },
      div({ class: 'bin-row' },
        span({ class: 'bin-row-label' }, `Blood · ${t.ours_count ?? 0} binaries`),
        span({ class: 'bin-row-val', 'data-count': `${fmtInt(ours)} B` }, `${fmtInt(ours)} B`),
        div({ class: 'bin-track' }, div({ class: 'bin-bar bin-bar-ours', style: '--w: 100%' })),
      ),
      div({ class: 'bin-row' },
        span({ class: 'bin-row-label' }, `References · ${t.reference_count ?? 0} binaries`),
        span({ class: 'bin-row-val', 'data-count': `${fmtInt(ref)} B` }, `${fmtInt(ref)} B`),
        div({ class: 'bin-track' }, div({ class: 'bin-bar bin-bar-ref', style: `--w: ${refWidth.toFixed(1)}%` })),
      ),
      p({ class: 'caption' }, 'Blood includes combined blxl + codec.wasm.'),
    ),
  )
}

const CORPUS_TOOLS = [
  { key: 'blxl', language: 'Blood', label: 'Blood (blxl)', cls: 'tool-blxl' },
  { key: 'jxl_cli', language: 'Rust', label: 'Rust (jxl_cli)', cls: 'tool-jxlrs' },
  { key: 'djxl', language: 'C++', label: 'C++ (djxl)', cls: 'tool-djxl' },
]

const CORPUS_FILTERS = [
  { key: 'all', label: 'All' },
  ...CORPUS_TOOLS.map((t) => ({ key: t.key, label: t.language })),
]

const CORPUS_METRICS = [
  { key: 'speed', label: 'Speed' },
  { key: 'memory', label: 'Memory' },
  { key: 'size', label: 'Compression Size' },
]

function corpusToolLabel(key) {
  for (const t of CORPUS_TOOLS) {
    if (t.key === key) return t.label
  }
  return key
}

function corpusToolLanguage(key) {
  for (const t of CORPUS_TOOLS) {
    if (t.key === key) return t.language
  }
  return key
}

function corpusToolMean(row, toolKey, metric) {
  const tool = row ? row[toolKey] : null
  if (!tool) return null
  const raw = metric === 'memory' ? tool.rss_mean_mib : tool.mean_ms
  if (raw === null || raw === undefined) return null
  const value = Number(raw)
  return Number.isFinite(value) ? value : null
}

function corpusToolRange(row, toolKey, metric) {
  const tool = row ? row[toolKey] : null
  const mean = corpusToolMean(row, toolKey, metric)
  if (!tool || mean === null) return null
  const minKey = metric === 'memory' ? 'rss_min_mib' : 'min_ms'
  const maxKey = metric === 'memory' ? 'rss_max_mib' : 'max_ms'
  const min = tool[minKey] === null || tool[minKey] === undefined ? mean : Number(tool[minKey])
  const max = tool[maxKey] === null || tool[maxKey] === undefined ? mean : Number(tool[maxKey])
  return { mean, min, max }
}

function corpusWinnerResult(row, metric) {
  if (metric === 'size') return null
  let winner = ''
  let best = Infinity
  for (const t of CORPUS_TOOLS) {
    const value = corpusToolMean(row, t.key, metric)
    if (value !== null && value < best) {
      best = value
      winner = t.key
    }
  }
  if (winner === '') return null
  let runnerUp = ''
  let second = Infinity
  for (const t of CORPUS_TOOLS) {
    if (t.key === winner) continue
    const value = corpusToolMean(row, t.key, metric)
    if (value !== null && value < second) {
      second = value
      runnerUp = t.key
    }
  }
  const ratio = runnerUp !== '' && best > 0 ? second / best : 1
  const winnerRange = corpusToolRange(row, winner, metric)
  const runnerRange = runnerUp ? corpusToolRange(row, runnerUp, metric) : null
  return {
    winner,
    winnerLabel: corpusToolLabel(winner),
    winnerLanguage: corpusToolLanguage(winner),
    winnerValue: best,
    winnerMin: winnerRange ? winnerRange.min : best,
    winnerMax: winnerRange ? winnerRange.max : best,
    runnerUp,
    runnerUpLabel: runnerUp ? corpusToolLabel(runnerUp) : 'no runner-up',
    runnerUpLanguage: runnerUp ? corpusToolLanguage(runnerUp) : '',
    runnerUpValue: runnerUp ? second : null,
    runnerUpMin: runnerRange ? runnerRange.min : second,
    runnerUpMax: runnerRange ? runnerRange.max : second,
    ratio,
    dominance: ratio,
  }
}

function compressionComparison() {
  const entries = []
  for (const row of encodeRows()) {
    const modes = row.modes || {}
    const m = modes.max || modes['1'] || {}
    const blxl = m.blxl && m.blxl.output_bytes !== null && m.blxl.output_bytes !== undefined ? Number(m.blxl.output_bytes) : null
    const cjxl = m.cjxl && m.cjxl.output_bytes !== null && m.cjxl.output_bytes !== undefined ? Number(m.cjxl.output_bytes) : null
    const input = Number(row.bytes) || 0
    if (input <= 0 || blxl === null || cjxl === null) continue
    entries.push({
      row,
      name: row.name,
      width: row.width,
      height: row.height,
      input,
      blxl,
      cjxl,
      blxlRatio: input / blxl,
      cjxlRatio: input / cjxl,
      winner: blxl <= cjxl ? 'blxl' : 'cjxl',
    })
  }
  const totalInput = entries.reduce((s, e) => s + e.input, 0)
  const totalBlxl = entries.reduce((s, e) => s + e.blxl, 0)
  const totalCjxl = entries.reduce((s, e) => s + e.cjxl, 0)
  return {
    entries,
    totalInput,
    totalBlxl,
    totalCjxl,
    bloodWins: entries.filter((e) => e.blxl < e.cjxl).length,
    cppWins: entries.filter((e) => e.cjxl < e.blxl).length,
    rust: 'no encoder',
  }
}

function compressionGrid() {
  const cmp = compressionComparison()
  if (!cmp.entries.length) return benchUnavailable()
  const maxRatio = Math.max(1, ...cmp.entries.flatMap((e) => [e.blxlRatio, e.cjxlRatio]))
  const barWidth = (ratio) => Math.max(2, Math.min(100, (ratio / maxRatio) * 100)).toFixed(2)
  const rows = cmp.entries.map((e) => div({
    class: 'compression-cell',
    role: 'gridcell',
    'data-file': e.name,
    'data-input': String(e.input),
    'data-blxl': String(e.blxl),
    'data-cjxl': String(e.cjxl),
  },
    div({ class: 'compression-file' },
      span({ class: 'compression-name' }, e.name.replace(/^.*\//, '')),
      span({ class: 'compression-dims' }, `${e.width}×${e.height} · ${fmtInt(e.input)} B input`),
    ),
    div({ class: 'bench-line compression-line' },
      span({ class: 'name tool-blxl' }, 'Blood blxl'),
      div({ class: 'bench-track' }, div({
        class: 'bench-bar bar-blxl',
        style: `--w: ${barWidth(e.blxlRatio)}%`,
        title: `Blood blxl: ${fmtInt(e.blxl)} B · ${fmt(e.blxlRatio)}× vs input`,
      })),
      span({ class: 'bench-val', 'data-count': `${fmtInt(e.blxl)} B · ${fmt(e.blxlRatio)}× vs input` }, `${fmtInt(e.blxl)} B · ${fmt(e.blxlRatio)}× vs input`),
    ),
    div({ class: 'bench-line compression-line' },
      span({ class: 'name tool-cjxl' }, 'C++ cjxl'),
      div({ class: 'bench-track' }, div({
        class: 'bench-bar bar-cjxl',
        style: `--w: ${barWidth(e.cjxlRatio)}%`,
        title: `C++ cjxl: ${fmtInt(e.cjxl)} B · ${fmt(e.cjxlRatio)}× vs input`,
      })),
      span({ class: 'bench-val', 'data-count': `${fmtInt(e.cjxl)} B · ${fmt(e.cjxlRatio)}× vs input` }, `${fmtInt(e.cjxl)} B · ${fmt(e.cjxlRatio)}× vs input`),
    ),
    div({ class: 'compression-rust' }, 'Rust (jxl_cli): no encoder'),
  ))
  return div({
    class: 'heatmap compression-grid',
    id: 'corpus-heatmap',
    role: 'grid',
    'aria-label': `${cmp.entries.length}-file PNG lossless compression size comparison`,
  },
    div({ class: 'heatmap-head' },
      span({ class: 'mini-label' }, 'Lossless PNG · same settings (-d 0) · binary output bytes'),
      span({ class: 'mini-label' }, 'longer bar = smaller output'),
    ),
    div({ class: 'compression-cells' }, ...rows),
  )
}

function corpusWinnerLine(result, metric) {
  if (!result) return ''
  const unit = metric === 'memory' ? 'MiB' : 'ms'
  const verb = metric === 'memory' ? 'less memory' : 'faster'
  const range = (min, max) => metric === 'memory' && min !== null && max !== null
    ? ` (min ${fmt(min)}–max ${fmt(max)})`
    : ''
  const vs = result.runnerUp
    ? `vs ${result.runnerUpLanguage} ${fmt(result.runnerUpValue)} ${unit}${range(result.runnerUpMin, result.runnerUpMax)}`
    : 'vs no runner-up'
  return `${result.winnerLanguage} ${fmt(result.winnerValue)} ${unit}${range(result.winnerMin, result.winnerMax)} ${vs} · ${fmt(result.ratio)}× ${verb}`
}

function fmtGrouped(value, decimals = 2) {
  const n = Number(value)
  if (!Number.isFinite(n)) return '0'
  const fixed = decimals > 0 ? n.toFixed(decimals) : String(Math.round(n))
  const [intPart, frac] = fixed.split('.')
  return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (frac ? `.${frac}` : '')
}

// Overall per-language totals above the Corpus Winners grid.
function corpusTotals() {
  return () => {
  const rows = corpusRows()
  const sum = (metricKey, field) => rows.reduce((total, row) => {
    const tool = row ? row[metricKey] : null
    const raw = tool ? tool[field] : null
    return raw === null || raw === undefined ? total : total + Number(raw)
  }, 0)
  const speed = CORPUS_TOOLS.map((t) => ({
    key: t.key,
    label: t.label,
    language: t.language,
    cls: t.cls,
    bar: t.key === 'blxl' ? 'bar-blxl' : (t.key === 'jxl_cli' ? 'bar-jxlrs' : 'bar-djxl'),
    value: sum(t.key, 'mean_ms'),
    detail: rows.length ? `mean ${fmt(sum(t.key, 'mean_ms') / rows.length)} ms` : '',
  }))
  const memory = CORPUS_TOOLS.map((t) => ({
    key: t.key,
    label: t.label,
    language: t.language,
    cls: t.cls,
    bar: t.key === 'blxl' ? 'bar-blxl' : (t.key === 'jxl_cli' ? 'bar-jxlrs' : 'bar-djxl'),
    value: sum(t.key, 'rss_mean_mib'),
    detail: rows.length ? `mean ${fmt(sum(t.key, 'rss_mean_mib') / rows.length)} MiB` : '',
  }))
  const cmp = compressionComparison()
  const size = [
    {
      key: 'blxl',
      label: 'Blood (blxl)',
      language: 'Blood',
      cls: 'tool-blxl',
      bar: 'bar-blxl',
      value: cmp.totalBlxl,
      detail: cmp.totalBlxl > 0 ? `${fmt(cmp.totalInput / cmp.totalBlxl)}× vs input` : '',
    },
    {
      key: 'jxl_cli',
      label: 'Rust (jxl_cli)',
      language: 'Rust',
      cls: 'tool-jxlrs',
      bar: 'bar-jxlrs',
      value: null,
      detail: 'decode-only',
    },
    {
      key: 'djxl',
      label: 'C++ (cjxl)',
      language: 'C++',
      cls: 'tool-cjxl',
      bar: 'bar-cjxl',
      value: cmp.totalCjxl,
      detail: cmp.totalCjxl > 0 ? `${fmt(cmp.totalInput / cmp.totalCjxl)}× vs input` : '',
    },
  ]
  return div({ class: 'corpus-totals', id: 'corpus-totals', 'aria-label': 'overall corpus totals by language' },
    corpusTotalCard('speed', 'Speed Total', 'ms', speed),
    corpusTotalCard('memory', 'Memory Total', 'MiB', memory),
    corpusTotalCard('size', 'Compression Size Total', 'B', size),
  )
  }
}

function corpusTotalCard(key, title, unit, items) {
  const eligible = items.filter((it) => it.value !== null && it.value !== undefined && Number.isFinite(Number(it.value)))
  const values = eligible.map((it) => Number(it.value))
  const min = values.length ? Math.min(...values) : null
  const max = values.length ? Math.max(...values) : 1
  const second = values.length > 1 ? Math.min(...values.filter((v) => v > min)) : null
  const winnerItems = eligible.filter((it) => Number(it.value) === min)
  const winner = winnerItems[0] || null
  let marginText = 'no data'
  if (winner && second !== null && second > 0 && min > 0) {
    const ratio = second / min
    marginText = `Winner: ${winner.language} · ${fmtGrouped(second - min, unit === 'B' ? 0 : 2)} ${unit} lower than 2nd · ${fmt(ratio)}×`
  } else if (winner) {
    marginText = `Winner: ${winner.language}`
  }
  return div({
    class: `total-card total-${key}`,
    'data-metric': key,
    'aria-label': `${title}: ${winner ? `${winner.language} wins` : 'no winner'}`,
  },
    div({ class: 'total-head' },
      span({ class: 'total-title' }, title),
      span({ class: 'total-winner-line', 'data-count': marginText }, marginText),
    ),
    div({ class: 'total-rows' },
      ...items.map((it) => {
        const isWinner = it.value !== null && it.value !== undefined && min !== null && Number(it.value) === min
        const valueText = it.value === null || it.value === undefined
          ? 'No encoder'
          : unit === 'B'
            ? `${fmtGrouped(it.value, 0)} B`
            : `${fmtGrouped(it.value, 2)} ${unit}`
        const width = it.value === null || it.value === undefined || max <= 0
          ? 0
          : Math.max(2, Math.min(100, (Number(it.value) / max) * 100))
        return div({
          class: `total-row ${it.cls}${isWinner ? ' winner' : ''}`,
          'data-tool': it.key,
          'data-value': it.value === null || it.value === undefined ? '' : String(it.value),
          'data-winner': isWinner ? 'true' : 'false',
        },
          span({ class: 'total-lang' }, it.label),
          div({ class: 'total-track bench-track' },
            it.value === null || it.value === undefined
              ? ''
              : div({ class: `bench-bar ${it.bar}`, style: `--w: ${width.toFixed(2)}%` }),
          ),
          span({ class: 'total-value', 'data-count': valueText }, valueText),
          isWinner
            ? span({ class: 'total-winner', title: 'lowest total' }, 'Winner')
            : '',
          it.detail ? span({ class: 'total-detail' }, it.detail) : '',
        )
      }),
    ),
  )
}

function corpusHeatmap() {
  return () => {
    if (!benchData()) {
      return div({ class: 'bench-unavailable' }, ui.benchError.val ? 'benchmark data unavailable' : 'loading benchmarks…')
    }
    const rows = corpusRows()
    if (!rows.length) return benchUnavailable()
    const metric = ui.corpusMetric.val
    if (metric === 'size') return compressionGrid()
    const filter = ui.corpusFilter.val
    const selected = ui.corpusSelected.val
    return div({ class: 'heatmap', id: 'corpus-heatmap', role: 'grid', 'aria-label': `${rows.length}-file corpus ${metric} winner heatmap` },
      ...rows.map((r, i) => {
        const sel = selected && selected.name === r.name && selected.suite === r.suite
        const selectCell = () => {
          ui.corpusSelected.val = r
          animateAfterUpdate('corpus-detail')
        }
        const result = corpusWinnerResult(r, metric)
        const dim = filter !== 'all' && (!result || result.winner !== filter)
        const leadPct = result ? Math.min(Math.max(result.dominance - 1, 0), 1) * 100 : 0
        const title = result
          ? `${r.name} · ${corpusWinnerLine(result, metric)}`
          : `${r.name} · ${metric} data unavailable`
        return button({
          type: 'button',
          class: `heat-cell heat-${result ? result.winner : 'none'}${dim ? ' dimmed' : ''}${sel ? ' selected' : ''}`,
          role: 'gridcell',
          'data-index': String(i),
          'data-file': r.name,
          'data-winner': result ? result.winner : '',
          'data-dominance': result ? result.dominance.toFixed(3) : '',
          'data-runner-up': result ? result.runnerUp : '',
          style: `--lead: ${leadPct.toFixed(1)}%`,
          title,
          'aria-label': title,
          onclick: selectCell,
        }, result ? span({ class: 'heat-lead', 'aria-hidden': 'true' }) : '')
      }),
    )
  }
}

function corpusDetail() {
  return () => {
    const r = ui.corpusSelected.val
    if (!r) {
      return div({ class: 'corpus-detail', id: 'corpus-detail' },
        span({ class: 'corpus-detail-hint' }, 'hover or click a cell for the winner and times'))
    }
    const metric = ui.corpusMetric.val
    if (metric === 'size') {
      const cmp = compressionComparison()
      if (!cmp.entries.length) {
        return div({ class: 'corpus-detail', id: 'corpus-detail', 'data-winner': '' },
          span({ class: 'corpus-detail-hint' }, 'compression size data unavailable'),
        )
      }
      const blxlPct = cmp.totalInput > 0 ? ((cmp.totalBlxl / cmp.totalInput) * 100).toFixed(1) : '0.0'
      const cjxlPct = cmp.totalInput > 0 ? ((cmp.totalCjxl / cmp.totalInput) * 100).toFixed(1) : '0.0'
      return div({ class: 'corpus-detail', id: 'corpus-detail', 'data-winner': cmp.bloodWins >= cmp.cppWins ? 'blxl' : 'cjxl' },
        span({ class: 'corpus-detail-name' }, `Lossless PNG · ${cmp.entries.length} files · -d 0`),
        span({ class: 'corpus-detail-lead', 'data-count': `Totals: input ${fmtInt(cmp.totalInput)} B · Blood ${fmtInt(cmp.totalBlxl)} B (${fmt(cmp.totalInput / cmp.totalBlxl)}× vs input) · C++ ${fmtInt(cmp.totalCjxl)} B (${fmt(cmp.totalInput / cmp.totalCjxl)}× vs input)` },
          `Totals: input ${fmtInt(cmp.totalInput)} B · Blood ${fmtInt(cmp.totalBlxl)} B (${fmt(cmp.totalInput / cmp.totalBlxl)}× vs input) · C++ ${fmtInt(cmp.totalCjxl)} B (${fmt(cmp.totalInput / cmp.totalCjxl)}× vs input)`),
        span({ class: 'corpus-detail-hint' }, `Blood smaller on ${cmp.bloodWins}/${cmp.entries.length} · C++ smaller on ${cmp.cppWins}/${cmp.entries.length} · Rust (jxl_cli): no encoder · output/input ${blxlPct}% vs ${cjxlPct}%`),
      )
    }
    const result = corpusWinnerResult(r, metric)
    const unit = metric === 'memory' ? 'MiB' : 'ms'
    return div({ class: 'corpus-detail', id: 'corpus-detail', 'data-winner': result ? result.winner : '' },
      span({ class: 'corpus-detail-name' }, r.name),
      span({ class: 'corpus-detail-winner' }, result ? `winner ${result.winnerLabel}` : `${metric} data unavailable`),
      result ? span({ class: 'corpus-detail-lead', 'data-count': corpusWinnerLine(result, metric) }, corpusWinnerLine(result, metric)) : '',
      ...CORPUS_TOOLS.map((t) => {
        const range = corpusToolRange(r, t.key, metric)
        const text = range !== null
          ? `${t.label} ${fmt(range.mean)} ${unit}${metric === 'memory' ? ` (min ${fmt(range.min)}–max ${fmt(range.max)})` : ''}`
          : `${t.label} ${NULL_CELL}`
        return span({ class: `corpus-detail-time ${t.cls}`, 'data-count': text }, text)
      }),
    )
  }
}

function benchCockpit() {
  const tabs = [
    { key: 'speed', label: 'Speed' },
    { key: 'memory', label: 'Memory' },
    { key: 'encode', label: 'Encode Size' },
    { key: 'binary', label: 'Binary Size' },
  ]
  return div({ class: 'bench-cockpit', id: 'bench-cockpit' },
    div({ class: 'bench-toolbar' },
      div({ class: 'bench-tabs', role: 'tablist', 'aria-label': 'benchmark views' },
        ...tabs.map((tab, i) => button({
          type: 'button',
          role: 'tab',
          class: () => `bench-tab${ui.benchTab.val === i ? ' active' : ''}`,
          'aria-selected': () => ui.benchTab.val === i ? 'true' : 'false',
          'data-tab': tab.key,
          onclick: () => { ui.benchTab.val = i; animateAfterUpdate('bench-panel') },
        }, tab.label)),
      ),
      div({ class: 'bench-mode', role: 'group', 'aria-label': 'thread count' },
        button({
          type: 'button',
          class: () => `mode-btn${ui.benchMode.val === '1' ? ' active' : ''}`,
          'data-mode': '1',
          'aria-pressed': () => ui.benchMode.val === '1' ? 'true' : 'false',
          onclick: () => { ui.benchMode.val = '1'; animateAfterUpdate('bench-panel') },
        }, '1 Thread'),
        button({
          type: 'button',
          class: () => `mode-btn${ui.benchMode.val === 'max' ? ' active' : ''}`,
          'data-mode': 'max',
          'aria-pressed': () => ui.benchMode.val === 'max' ? 'true' : 'false',
          onclick: () => { ui.benchMode.val = 'max'; animateAfterUpdate('bench-panel') },
        }, 'Max Threads'),
      ),
    ),
    div({ class: 'bench-panel', id: 'bench-panel', role: 'tabpanel' }, () => {
      if (!benchData()) {
        return div({ class: 'bench-unavailable' }, ui.benchError.val ? 'benchmark data unavailable' : 'loading benchmarks…')
      }
      const tab = ui.benchTab.val
      const mode = ui.benchMode.val
      if (tab === 0) return div({ class: 'bench-bars', 'data-panel': 'speed' }, benchChart(mode))
      if (tab === 1) return div({ class: 'bench-bars', 'data-panel': 'memory' }, benchMemoryChart(mode))
      if (tab === 2) return div({ class: 'bench-bars', 'data-panel': 'encode' }, encodeSizeChart(mode))
      return div({ class: 'bench-bars', 'data-panel': 'binary' }, binarySizeChart())
    }),
  )
}

function benchmarksBand() {
  return band(
    'benchmarks',
    'BENCHMARKS',
    'hyperfine · real corpus images.',
    '',
    () => {
      if (!benchData()) return ''
      return p({ class: 'muted small bench-headline' }, benchHeadline())
    },
    benchCockpit(),
    div({ class: 'heatmap-block', id: 'corpus-heatmap-block' },
      div({ class: 'heatmap-head' },
        span({ class: 'mini-label' }, () => ui.corpusMetric.val === 'size' ? 'corpus compressed size' : 'corpus winners'),
        div({ class: 'heat-toolbar' },
          div({ class: 'heat-metrics', role: 'group', 'aria-label': 'corpus metric' },
            ...CORPUS_METRICS.map((m) => button({
              type: 'button',
              class: () => `heat-metric${ui.corpusMetric.val === m.key ? ' active' : ''}`,
              'data-metric': m.key,
              'aria-pressed': () => ui.corpusMetric.val === m.key ? 'true' : 'false',
              onclick: () => { ui.corpusMetric.val = m.key; animateAfterUpdate('corpus-heatmap-block') },
            }, m.label)),
          ),
          div({
            class: () => `heat-filters${ui.corpusMetric.val === 'size' ? ' hidden' : ''}`,
            role: 'group',
            'aria-label': 'filter heatmap by winner',
          },
            ...CORPUS_FILTERS.map((f) => button({
              type: 'button',
              class: () => `heat-filter${ui.corpusFilter.val === f.key ? ' active' : ''}`,
              'data-filter': f.key,
              'aria-pressed': () => ui.corpusFilter.val === f.key ? 'true' : 'false',
              onclick: () => { ui.corpusFilter.val = f.key },
            }, f.label)),
          ),
        ),
      ),
      corpusTotals(),
      corpusHeatmap(),
      corpusDetail(),
      div({ class: 'heat-legend' },
        () => {
          if (ui.corpusMetric.val !== 'size') return ''
          const cmp = compressionComparison()
          return div({ class: 'size-compare-legend' },
            span({ class: 'legend-item' },
              span({ class: 'legend-swatch bar-blxl' }),
              `Blood (blxl) ${cmp.bloodWins}/${cmp.entries.length} smaller`),
            span({ class: 'legend-item' },
              span({ class: 'legend-swatch bar-cjxl' }),
              `C++ (cjxl) ${cmp.cppWins}/${cmp.entries.length} smaller`),
            span({ class: 'legend-item' }, 'Rust (jxl_cli): no encoder'),
          )
        },
        ...CORPUS_TOOLS.map((t) => () => ui.corpusMetric.val === 'size'
          ? ''
          : span({ class: 'legend-item' },
            span({ class: `legend-swatch heat-swatch heat-${t.key}` }),
            `${t.label} ${corpusWinnerCounts(ui.corpusMetric.val)[t.key]}`)),
      ),
      () => ui.corpusMetric.val === 'size' ? '' : div({ class: 'heat-dominance-legend', 'aria-label': 'dominance reference' },
        span({ class: 'legend-item' }, 'lead'),
        span({ class: 'legend-item' }, span({ class: 'heat-dominance-swatch', style: '--lead: 0%' }), '1.0× tie'),
        span({ class: 'legend-item' }, span({ class: 'heat-dominance-swatch', style: '--lead: 25%' }), '1.25×'),
        span({ class: 'legend-item' }, span({ class: 'heat-dominance-swatch', style: '--lead: 50%' }), '1.5×'),
        span({ class: 'legend-item' }, span({ class: 'heat-dominance-swatch', style: '--lead: 100%' }), '2.0×+'),
      ),
    ),
    details({ class: 'bench-details', id: 'bench-data-source' },
      summary({ class: 'opt-group-summary' }, span('Data Source · Implementations · Legend'), span({ class: 'opt-count' }, 'bench.json')),
      () => benchData() ? p({ class: 'caption' }, benchCaption()) : benchUnavailable(),
      () => {
        const host = benchHost()
        return host ? p({ class: 'caption' }, host) : ''
      },
      implLegend(),
      div({ class: 'bench-legend' },
        span({ class: 'legend-item' }, span({ class: 'legend-swatch bar-blxl' }), IMPL.blood),
        span({ class: 'legend-item' }, span({ class: 'legend-swatch bar-djxl' }), IMPL.libjxlDjxl),
        span({ class: 'legend-item' }, span({ class: 'legend-swatch bar-jxlrs' }), IMPL.jxlrsCli),
        span({ class: 'legend-item' }, span({ class: 'legend-swatch bar-cjxl' }), IMPL.libjxlCjxl),
        span({ class: 'legend-item' }, span({ class: 'legend-swatch bar-ref' }), IMPL.tinyCjxl),
        span({ class: 'legend-item' }, 'shorter = faster · ▲ = fastest · ▼ = lowest RSS'),
      ),
    ),
    () => {
      if (!benchData()) return ''
      return details({ class: 'bench-details', id: 'featured-benchmarks' },
        summary({ class: 'opt-group-summary' }, span(`Featured Decode · Speed + Memory · ${featuredRows().length} Real Corpus Images`), span({ class: 'opt-count' }, 'threads 1 + max')),
        div({ class: 'bench-table-block' },
          p({ class: 'mini-label' }, 'speed chart · threads: 1 (matched) · shorter = faster'),
          benchChart('1'),
          p({ class: 'mini-label' }, 'speed chart · threads: max (machine default) · shorter = faster'),
          benchChart('max'),
          p({ class: 'mini-label' }, 'speed table · threads: 1 (matched)'),
          benchTable('1'),
          p({ class: 'mini-label' }, 'speed table · threads: max (machine default)'),
          benchTable('max'),
          p({ class: 'mini-label' }, 'peak memory (RSS, MiB) · threads: 1 (matched) · shorter = less memory'),
          benchMemoryChart('1'),
          p({ class: 'mini-label' }, 'peak memory (RSS, MiB) · threads: max (machine default) · shorter = less memory'),
          benchMemoryChart('max'),
          p({ class: 'mini-label' }, 'memory table (RSS, MiB) · threads: 1 (matched)'),
          benchMemoryTable('1'),
          p({ class: 'mini-label' }, 'memory table (RSS, MiB) · threads: max (machine default)'),
          benchMemoryTable('max'),
        ),
      )
    },
    () => {
      if (!benchData()) return ''
      const rows = corpusRows()
      const means = DECODE_TOOLS.map((t) => {
        let total = 0, count = 0
        for (const r of rows) {
          if (r[t.key] && r[t.key].mean_ms !== null && r[t.key].mean_ms !== undefined) {
            total += r[t.key].mean_ms
            count += 1
          }
        }
        return `${t.label} ${count ? fmt(total / count) : NULL_CELL}`
      })
      return details({ class: 'bench-details', id: 'corpus-benchmarks' },
        summary({ class: 'opt-group-summary' },
          span(`Full Corpus Decode · ${rows.length} .jxl Files`),
          span({ class: 'opt-count' }, `mean ms ${means.join(' · ')}`),
        ),
        div({ class: 'bench-table-block' },
          p({ class: 'mini-label' }, 'corpus decode speed (mean ms / MP/s) · threads 1'),
          corpusTable(),
        ),
      )
    },
    () => {
      if (!benchData()) return ''
      return details({ class: 'bench-details', id: 'encode-benchmarks' },
        summary({ class: 'opt-group-summary' }, span(`Encode · ${encodeRows().length} Real PNG Images`), span({ class: 'opt-count' }, 'Blood blxl vs C++ libjxl cjxl')),
        div({ class: 'bench-table-block' },
          p({ class: 'mini-label' }, 'encode speed table · threads: 1 (matched)'),
          encodeTable('1'),
          p({ class: 'mini-label' }, 'encode speed table · threads: max (machine default)'),
          encodeTable('max'),
          p({ class: 'mini-label' }, 'encode memory table (RSS, MiB) · threads: 1 (matched)'),
          encodeMemoryTable('1'),
          p({ class: 'mini-label' }, 'encode memory table (RSS, MiB) · threads: max (machine default)'),
          encodeMemoryTable('max'),
          p({ class: 'mini-label' }, 'encode output size · threads: 1 (matched)'),
          encodeSizeTable('1'),
          p({ class: 'mini-label' }, 'encode output size · threads: max (machine default)'),
          encodeSizeTable('max'),
        ),
      )
    },
    () => {
      const b = benchData()
      if (!b) return ''
      const confCount = b.conformance && b.conformance.cases ? b.conformance.cases.length : 0
      return details({ class: 'bench-details', id: 'tiny-transcode-conformance' },
        summary({ class: 'opt-group-summary' }, span('Blood cjxl_tiny vs C++ libjxl-tiny · Blood jxltran vs C++ libjxl jxltran · Conformance'), span({ class: 'opt-count' }, String(confCount))),
        div({ class: 'bench-table-block' },
          p({ class: 'mini-label' }, 'cjxl_tiny · speed'),
          pairSpeedTable('tiny', b.tiny),
          p({ class: 'mini-label' }, 'cjxl_tiny · memory (RSS, MiB)'),
          pairMemoryTable('tiny', b.tiny),
          p({ class: 'mini-label' }, 'cjxl_tiny · output size'),
          pairSizeTable('tiny', b.tiny),
          p({ class: 'mini-label' }, 'jxltran · speed'),
          pairSpeedTable('transcode', b.transcode),
          p({ class: 'mini-label' }, 'jxltran · memory (RSS, MiB)'),
          pairMemoryTable('transcode', b.transcode),
          p({ class: 'mini-label' }, 'jxltran · output size'),
          pairSizeTable('transcode', b.transcode),
          p({ class: 'mini-label' }, 'conformance'),
          conformanceTable(),
        ),
      )
    },
    () => {
      if (!benchData()) return ''
      return details({ class: 'bench-details', id: 'binary-sizes-details' },
        summary({ class: 'opt-group-summary' }, span('Binary Size Matrix'), span({ class: 'opt-count' }, 'all binaries')),
        benchSizesBlock(),
      )
    },
    details({ class: 'bench-details', id: 'bench-raw' },
      summary({ class: 'opt-group-summary' }, span('Raw Bench Commands & Output'), span({ class: 'opt-count' }, 'commands · modes · binaries')),
      () => codePanel('bench suite', benchCommands()),
      () => statusPanel('bench modes', modesLines()),
      () => codePanel('binary sizes', sizesLines()),
    ),
    corpusBrowser(),
  )
}

function benchTable(mode) {
  const rows = featuredRows()
  if (!rows.length) return benchUnavailable()
  return div({ class: 'table-scroll' },
    table({ class: 'data-table bench-table bench-speed-table bench-decode-table' },
      thead(tr(
        th('file'),
        ...DECODE_TOOLS.map((t) => th({ class: `num ${t.cls}` }, t.label)),
      )),
      tbody(...rows.map((r) => {
        const m = (r.modes || {})[mode] || {}
        const tools = DECODE_TOOLS.map((t) => m[t.key])
        const flags = toolWinFlags(tools)
        return tr(
          td({ 'data-label': 'file' }, `${r.name} (${r.width}×${r.height})`),
          ...DECODE_TOOLS.map((t, i) => winCell(toolCellText(m[t.key]), flags[i], t.label, toolCellText(m[t.key]) === NULL_CELL)),
        )
      })),
    ),
  )
}

function benchMemoryTable(mode) {
  const rows = featuredRows()
  if (!rows.length) return benchUnavailable()
  return div({ class: 'table-scroll' },
    table({ class: 'data-table bench-table bench-memory-table' },
      thead(tr(
        th('file'),
        ...DECODE_TOOLS.map((t) => th({ class: `num ${t.cls}` }, `${t.label} RSS (MiB)`)),
      )),
      tbody(...rows.map((r) => {
        const m = (r.modes || {})[mode] || {}
        const tools = DECODE_TOOLS.map((t) => m[t.key])
        const rssFlags = toolRssFlags(tools)
        return tr(
          td({ 'data-label': 'file' }, `${r.name} (${r.width}×${r.height})`),
          ...DECODE_TOOLS.map((t, i) => rssCell(m[t.key], rssFlags[i], `${t.label} RSS (MiB)`)),
        )
      })),
    ),
  )
}

function corpusTable() {
  const rows = corpusRows()
  if (!rows.length) return benchUnavailable()
  return div({ class: 'table-scroll' },
    table({ class: 'data-table bench-table corpus-bench-table' },
      thead(tr(
        th('suite'),
        th('file'),
        th({ class: 'num' }, 'input bytes'),
        ...DECODE_TOOLS.map((t) => th({ class: `num ${t.cls}` }, t.label)),
      )),
      tbody(...rows.map((r) => {
        const tools = DECODE_TOOLS.map((t) => r[t.key])
        const flags = toolWinFlags(tools)
        return tr(
          td({ 'data-label': 'suite' }, r.suite),
          td({ 'data-label': 'file' }, `${r.name} (${r.width}×${r.height})`),
          td({ class: 'num', 'data-label': 'input bytes' }, `${r.bytes} B`),
          ...DECODE_TOOLS.map((t, i) => winCell(corpusCellText(r[t.key]), flags[i], t.label, corpusCellText(r[t.key]) === NULL_CELL)),
        )
      })),
    ),
  )
}

function encodeTable(mode) {
  const rows = encodeRows()
  if (!rows.length) return benchUnavailable()
  return div({ class: 'table-scroll' },
    table({ class: 'data-table bench-table encode-table encode-speed-table' },
      thead(tr(
        th('file'),
        ...ENCODE_TOOLS.map((t) => th({ class: `num ${t.cls}` }, t.label)),
      )),
      tbody(...rows.map((r) => {
        const m = (r.modes || {})[mode] || {}
        const tools = ENCODE_TOOLS.map((t) => m[t.key])
        const flags = toolWinFlags(tools)
        return tr(
          td({ 'data-label': 'file' }, `${r.name} (${r.width}×${r.height})`),
          ...ENCODE_TOOLS.map((t, i) => winCell(toolCellText(m[t.key]), flags[i], t.label, toolCellText(m[t.key]) === NULL_CELL)),
        )
      })),
    ),
  )
}

function encodeMemoryTable(mode) {
  const rows = encodeRows()
  if (!rows.length) return benchUnavailable()
  const lBlxl = `${IMPL.blood} RSS (MiB)`
  const lCjxl = `${IMPL.libjxlCjxl} RSS (MiB)`
  return div({ class: 'table-scroll' },
    table({ class: 'data-table bench-table encode-memory-table' },
      thead(tr(
        th('file'),
        th({ class: 'num tool-blxl' }, lBlxl),
        th({ class: 'num tool-cjxl' }, lCjxl),
      )),
      tbody(...rows.map((r) => {
        const m = (r.modes || {})[mode] || {}
        const rssFlags = toolRssFlags([m.blxl, m.cjxl])
        return tr(
          td({ 'data-label': 'file' }, `${r.name} (${r.width}×${r.height})`),
          rssCell(m.blxl, rssFlags[0], lBlxl),
          rssCell(m.cjxl, rssFlags[1], lCjxl),
        )
      })),
    ),
  )
}

function encodeSizeTable(mode) {
  const rows = encodeRows()
  if (!rows.length) return benchUnavailable()
  return div({ class: 'table-scroll' },
    table({ class: 'data-table bench-table encode-size-table' },
      thead(tr(
        th('file'),
        ...ENCODE_TOOLS.map((t) => th({ class: `num ${t.cls}` }, `${t.label} size`)),
      )),
      tbody(...rows.map((r) => {
        const m = (r.modes || {})[mode] || {}
        return tr(
          td({ 'data-label': 'file' }, `${r.name} (${r.width}×${r.height})`),
          ...ENCODE_TOOLS.map((t) => {
            const missing = sizeText(m[t.key]) === NULL_CELL
            return td({
              class: 'num',
              'data-label': `${t.label} size`,
              title: missing ? NULL_CELL_TITLE : '',
            }, sizeText(m[t.key]))
          }),
        )
      })),
    ),
  )
}

function pairLabel(kind, entry) {
  if (kind === 'tiny') return `PFM ${entry.width}×${entry.height} (-d ${entry.depth})`
  const parts = String(entry.file || '').split('/')
  return parts[parts.length - 1]
}

function pairLabels(kind) {
  return kind === 'tiny'
    ? { ours: IMPL.bloodTiny, ref: IMPL.tinyCjxl, oursCls: 'tool-blxl', refCls: 'tool-tiny' }
    : { ours: IMPL.bloodJxltran, ref: IMPL.libjxlJxltran, oursCls: 'tool-blxl', refCls: 'tool-cjxl' }
}

function pairSpeedTable(kind, entry) {
  if (!entry || entry.status !== 'ok' || !entry.rows || !entry.rows.ours || !entry.rows.ref) {
    return benchUnavailable()
  }
  const labels = pairLabels(kind)
  const tools = [entry.rows.ours, entry.rows.ref]
  const flags = toolWinFlags(tools)
  return div({ class: 'table-scroll' },
    table({ class: 'data-table bench-table pair-table pair-speed-table' },
      thead(tr(
        th('input'),
        th({ class: `num ${labels.oursCls}` }, labels.ours),
        th({ class: `num ${labels.refCls}` }, labels.ref),
      )),
      tbody(tr(
        td({ 'data-label': 'input' }, pairLabel(kind, entry)),
        winCell(toolCellText(entry.rows.ours), flags[0], labels.ours),
        winCell(toolCellText(entry.rows.ref), flags[1], labels.ref),
      )),
    ),
  )
}

function pairMemoryTable(kind, entry) {
  if (!entry || entry.status !== 'ok' || !entry.rows || !entry.rows.ours || !entry.rows.ref) {
    return benchUnavailable()
  }
  const labels = pairLabels(kind)
  const lOurs = `${labels.ours} RSS (MiB)`
  const lRef = `${labels.ref} RSS (MiB)`
  const rssFlags = toolRssFlags([entry.rows.ours, entry.rows.ref])
  return div({ class: 'table-scroll' },
    table({ class: 'data-table bench-table pair-memory-table' },
      thead(tr(
        th('input'),
        th({ class: `num ${labels.oursCls}` }, lOurs),
        th({ class: `num ${labels.refCls}` }, lRef),
      )),
      tbody(tr(
        td({ 'data-label': 'input' }, pairLabel(kind, entry)),
        rssCell(entry.rows.ours, rssFlags[0], lOurs),
        rssCell(entry.rows.ref, rssFlags[1], lRef),
      )),
    ),
  )
}

function pairSizeTable(kind, entry) {
  if (!entry || entry.status !== 'ok' || !entry.rows || !entry.rows.ours || !entry.rows.ref) {
    return benchUnavailable()
  }
  const labels = pairLabels(kind)
  return div({ class: 'table-scroll' },
    table({ class: 'data-table bench-table pair-size-table' },
      thead(tr(
        th('input'),
        th({ class: `num ${labels.oursCls}` }, `${labels.ours} size`),
        th({ class: `num ${labels.refCls}` }, `${labels.ref} size`),
      )),
      tbody(tr(
        td({ 'data-label': 'input' }, pairLabel(kind, entry)),
        td({ class: 'num', 'data-label': `${labels.ours} size` }, sizeText(entry.rows.ours)),
        td({ class: 'num', 'data-label': `${labels.ref} size` }, sizeText(entry.rows.ref)),
      )),
    ),
  )
}

function conformanceStatus(c) {
  if (c.success) return 'pass'
  return c.skipped ? 'skip' : 'fail'
}

function conformanceTable() {
  const b = benchData()
  if (!b || !b.conformance) return benchUnavailable()
  const cases = b.conformance.cases || []
  if (!cases.length) return benchUnavailable()
  return div({ class: 'table-scroll' },
    table({ class: 'data-table bench-table conformance-table' },
      thead(tr(
        th('test'),
        th('status'),
        th({ class: 'num' }, 'peak error'),
        th({ class: 'num' }, 'rmse'),
        th('message'),
      )),
      tbody(...cases.map((c) => {
        const cmp = c.frame0_compare_npy || null
        const st = conformanceStatus(c)
        const label = st === 'pass' ? 'PASS' : (st === 'skip' ? 'SKIP' : 'FAIL')
        const pill = st === 'pass' ? 'pill-pass' : (st === 'skip' ? 'pill-skip' : 'pill-fail')
        const peakLimit = cmp ? (cmp.peak_error ?? cmp.rmse_limit ?? null) : null
        const rmseLimit = cmp ? (cmp.rmse_limit ?? null) : null
        const peakOver = cmp && peakLimit !== null && cmp.actual_peak_error > peakLimit
        const rmseOver = cmp && rmseLimit !== null && cmp.actual_rmse > rmseLimit
        const peakCls = cmp ? (peakOver ? 'conf-over' : 'conf-ok') : ''
        const rmseCls = cmp ? (rmseOver ? 'conf-over' : 'conf-ok') : ''
        return tr({ class: `conf-row conf-${st}` },
          td({ 'data-label': 'test' }, c.test_id),
          td({ 'data-label': 'status' }, span({ class: `status-pill ${pill}` }, label)),
          td({ class: `num conf-peak ${peakCls}`, 'data-label': 'peak error' }, cmp ? fmt(cmp.actual_peak_error, 6) : 'n/a'),
          td({ class: `num conf-rmse ${rmseCls}`, 'data-label': 'rmse' }, cmp ? fmt(cmp.actual_rmse, 6) : 'n/a'),
          td({ 'data-label': 'message' }, c.message || ''),
        )
      })),
    ),
  )
}

function binaryBytes(sizesData, name) {
  if (!sizesData || !sizesData.binaries) return 'n/a'
  for (const e of sizesData.binaries) {
    if (e.name === name) {
      return e.bytes === null || e.bytes === undefined ? 'n/a' : String(e.bytes)
    }
  }
  return 'n/a'
}

function sizesLines() {
  const b = benchData()
  if (!b || !b.sizes) return ['benchmark data unavailable']
  const binaries = b.sizes.binaries || []
  const lines = []
  for (const e of binaries) {
    // A paired reference is rendered on its Blood binary's row, not as its own row.
    if (e.kind === 'reference' && binaries.some((o) => o.reference === e.name)) continue
    const hasBytes = e.bytes !== null && e.bytes !== undefined
    const bytes = hasBytes ? String(e.bytes) : '-'
    const kib = hasBytes ? fmtKib(e.bytes) : '-'
    if (e.reference) {
      const ref = binaries.find((o) => o.name === e.reference)
      const hasRefBytes = !!ref && ref.bytes !== null && ref.bytes !== undefined
      const refBytes = hasRefBytes ? String(ref.bytes) : '-'
      const refKib = hasRefBytes ? fmtKib(ref.bytes) : '-'
      const ratio = e.ratio === null || e.ratio === undefined ? '-' : `${fmt(e.ratio)}x`
      lines.push(`${sizeBinLabel(e.name).padEnd(30)} ${bytes.padStart(10)} B ${kib.padStart(10)} KiB  ref ${refBytes.padStart(10)} B ${refKib.padStart(10)} KiB  ratio ${ratio.padStart(6)}  reference=${sizeBinLabel(e.reference)}  path=${e.path}`)
    } else {
      lines.push(`${sizeBinLabel(e.name).padEnd(30)} ${bytes.padStart(10)} B ${kib.padStart(10)} KiB  path=${e.path}`)
    }
  }
  const t = b.sizes.totals || {}
  lines.push(`totals: Blood (including combined blxl + codec.wasm) ${t.ours_count ?? 0} binaries ${t.ours_bytes ?? 0} B | references ${t.reference_count ?? 0} binaries ${t.reference_bytes ?? 0} B | ratio ${t.ratio == null ? '-' : fmt(t.ratio) + 'x'} | Rust jxl-rs jxl_cli ${t.jxl_cli_bytes ?? 0} B`)
  return lines
}

function modesLines() {
  const b = benchData()
  if (!b) return ['benchmark data unavailable']
  const sz = b.sizes || {}
  const conf = b.conformance || {}
  const summary = conf.summary || {}
  const lines = [
    `--sizes        blxl ${binaryBytes(sz, 'blxl')} B · djxl ${binaryBytes(sz, 'djxl')} B · cjxl ${binaryBytes(sz, 'cjxl')} B · codec.wasm ${binaryBytes(sz, 'codec.wasm')} B`,
    `--all          decode=${featuredRows().length ? 'ok' : 'fail'} corpus=${corpusRows().length ? 'ok' : 'fail'} encode=${encodeRows().length ? 'ok' : 'fail'} sizes=${sz.binaries && sz.binaries.length ? 'ok' : 'fail'} conformance=${conf.status || 'skipped'} tiny=${b.tiny && b.tiny.status || 'skipped'} transcode=${b.transcode && b.transcode.status || 'skipped'}`,
    `--conformance  ${summary.passed ?? 0} passed, ${summary.failed ?? 0} failed, ${summary.skipped ?? 0} skipped (${summary.total ?? 0} cases)`,
  ]
  if (b.tiny && b.tiny.status === 'ok' && b.tiny.rows) {
    lines.push(`--tiny         Blood cjxl_tiny ${toolCellText(b.tiny.rows.ours)} vs C++ libjxl-tiny ${toolCellText(b.tiny.rows.ref)}`)
  } else {
    lines.push('--tiny         skipped')
  }
  if (b.transcode && b.transcode.status === 'ok' && b.transcode.rows) {
    lines.push(`--transcode    Blood jxltran ${toolCellText(b.transcode.rows.ours)} vs C++ libjxl jxltran ${toolCellText(b.transcode.rows.ref)}`)
  } else {
    lines.push('--transcode    skipped')
  }
  for (const r of encodeRows()) {
    for (const mode of ['1', 'max']) {
      const m = (r.modes || {})[mode]
      if (!m || !m.blxl || !m.cjxl) continue
      lines.push(`--encode ${mode === '1' ? 't1  ' : 'tmax'}  ${r.name}: Blood blxl ${fmt(m.blxl.mean_ms)} ms vs C++ libjxl cjxl ${fmt(m.cjxl.mean_ms)} ms (size ${m.blxl.output_bytes} vs ${m.cjxl.output_bytes} B)`)
    }
  }
  return lines
}

function corpusBrowser() {
  return () => {
    const d = ui.corpusData.val
    if (!d) {
      return div({ class: 'bench-unavailable' }, ui.corpusError.val ? 'corpus unavailable' : 'loading corpus…')
    }
    if (!d.available || !d.images || !d.images.length) {
      return div({ class: 'bench-unavailable' }, 'corpus unavailable')
    }
    const suiteCounts = (d.suites || []).map((s) => `${s.name} ${s.images}`).join(' · ')
    return details({ class: 'bench-details', id: 'corpus-browser' },
      summary({ class: 'opt-group-summary' },
        span(`Corpus · ${d.images.length} Images · ${d.source} ${d.release}`),
        span({ class: 'opt-count' }, suiteCounts),
      ),
      div({ class: 'bench-table-block' },
        div({ class: 'table-scroll' },
          table({ class: 'data-table bench-table corpus-table' },
            thead(tr(
              th('suite'),
              th('file'),
              th({ class: 'num' }, 'dimensions'),
              th({ class: 'num' }, 'bytes'),
              th('download'),
            )),
            tbody(...d.images.map((e) => tr(
              td({ 'data-label': 'suite' }, e.suite),
              td({ 'data-label': 'file' }, e.name),
              td({ class: 'num', 'data-label': 'dimensions' }, `${e.width}×${e.height}`),
              td({ class: 'num', 'data-label': 'bytes' }, `${e.bytes} B`),
              td({ 'data-label': 'download' }, a({ class: 'corpus-link', href: e.path, download: e.name.split('/').pop() }, e.path)),
            ))),
          ),
        ),
        ...(d.suites || []).filter((s) => s.license).map((s) =>
          p({ class: 'corpus-credit' }, `${s.name} license: `, a({ class: 'corpus-link', href: s.license }, s.license)),
        ),
      ),
    )
  }
}

// Binary size matrix: one column per language/implementation group, one row per binary.
// Anything a group does not produce is a literally empty <td> (no n/a, no dash).
const SIZE_PRODUCERS = [
  ['blood', IMPL.blood, 'tool-blxl'],
  ['libjxl', IMPL.libjxl, 'tool-djxl'],
  ['libjxlTiny', IMPL.tiny, 'tool-tiny'],
  ['jxlrs', IMPL.jxlrs, 'tool-jxlrs'],
]

const SIZE_MATRIX = [
  { key: 'blxl', label: 'blxl', bins: { blood: 'blxl' } },
  { key: 'djxl', label: 'djxl', bins: { blood: 'djxl', libjxl: 'ref djxl' } },
  { key: 'cjxl', label: 'cjxl', bins: { blood: 'cjxl', libjxl: 'ref cjxl' } },
  { key: 'jxltran', label: 'jxltran', bins: { blood: 'jxltran', libjxl: 'ref jxltran' } },
  { key: 'cjxl_tiny', label: 'cjxl_tiny', bins: { blood: 'cjxl_tiny', libjxlTiny: 'ref cjxl_tiny' } },
  { key: 'codec.wasm', label: 'codec.wasm', bins: { blood: 'codec.wasm' } },
  { key: 'jxl_cli', label: 'jxl_cli', bins: { jxlrs: 'jxl_cli' } },
]

const SIZE_BIN_LABEL = {
  'blxl': 'Blood · blxl',
  'djxl': 'Blood · djxl',
  'cjxl': 'Blood · cjxl',
  'jxltran': 'Blood · jxltran',
  'cjxl_tiny': 'Blood · cjxl_tiny',
  'codec.wasm': 'Blood · codec.wasm',
  'ref djxl': 'C++ · libjxl djxl',
  'ref cjxl': 'C++ · libjxl cjxl',
  'ref jxltran': 'C++ · libjxl jxltran',
  'ref cjxl_tiny': 'C++ · libjxl-tiny cjxl_tiny',
  'jxl_cli': 'Rust · jxl-rs jxl_cli',
}

function sizeBinLabel(name) {
  return SIZE_BIN_LABEL[name] || name
}

function sizeEntry(binaries, name) {
  for (const e of binaries) {
    if (e.name === name) return e
  }
  return null
}

function sizeMatrixCell(binaries, rowKey, binName, label, toolCls = '') {
  const e = binName ? sizeEntry(binaries, binName) : null
  if (!e) return td({ class: 'num size-blank', 'data-label': label })
  const isOurs = e.kind === 'ours'
  const cls = ['num', 'size-cell', isOurs ? 'size-ours-cell' : 'size-ref-cell']
  if (toolCls) cls.push(toolCls)
  const children = [
    span({ class: isOurs ? 'size-ours' : 'size-ref' }, `${fmtInt(e.bytes)} B`),
    span({ class: 'size-kib' }, `${fmtKib(e.bytes)} KiB`),
  ]
  if (e.name !== rowKey) children.push(span({ class: 'size-bin-name' }, sizeBinLabel(e.name)))
  if (isOurs && rowKey !== 'blxl' && rowKey !== 'codec.wasm'
    && e.ratio !== null && e.ratio !== undefined && e.reference) {
    children.push(span({
      class: `size-ratio ${e.ratio > 1 ? 'size-ratio-bad' : 'size-ratio-good'}`,
      title: `vs ${sizeBinLabel(e.reference)}`,
    }, `${fmt(e.ratio)}x`))
  }
  return td({
    class: cls.join(' '),
    'data-label': label,
    title: e.path || '',
  }, ...children)
}

function benchSizesBlock() {
  const b = benchData()
  if (!b || !b.sizes || !b.sizes.binaries || !b.sizes.binaries.length) return benchUnavailable()
  const binaries = b.sizes.binaries
  const totals = b.sizes.totals || {}
  const oursBytes = totals.ours_bytes ?? 0
  const refBytes = totals.reference_bytes ?? 0
  const ratio = totals.ratio
  const totalRatioClass = ratio === null || ratio === undefined ? 'size-ratio-na' : (ratio > 1 ? 'size-total-bad' : 'size-total-good')
  return div({ class: 'bench-sizes', id: 'bench-sizes' },
    p({ class: 'mini-label' }, 'binary sizes · one column per implementation · blank = not produced'),
    div({ class: 'table-scroll' },
      table({ class: 'data-table sizes-table size-matrix' },
        thead(tr(
          th('binary'),
          ...SIZE_PRODUCERS.map(([, label, cls]) => th({ class: `num ${cls}` }, label)),
        )),
        tbody(...SIZE_MATRIX.map((row) => tr({ class: 'size-row' },
          td({ 'data-label': 'binary' }, span({ class: 'size-kind' }, row.label)),
          ...SIZE_PRODUCERS.map(([key, label, cls]) => sizeMatrixCell(binaries, row.key, row.bins[key] || '', label, cls)),
        ))),
      ),
    ),
    p({ class: 'caption' }, 'blank = this implementation does not produce that binary.'),
    p({ class: 'caption' }, 'blxl is the combined CLI; no reference implements everything it does.'),
    p({ class: 'caption' }, 'C++ · libjxl includes the reference djxl, cjxl and jxltran binaries.'),
    p({ class: 'caption' }, 'C++ · libjxl-tiny produces cjxl_tiny.'),
    p({ class: 'caption' }, 'Rust · jxl-rs (jxl_cli) is a separate reference implementation.'),
    p({ class: 'size-totals' },
      span({ class: 'size-ours' }, 'Blood (including combined blxl + codec.wasm)'),
      ` ${totals.ours_count ?? 0} binaries ${fmtInt(oursBytes)} B / ${fmtKib(oursBytes)} KiB vs `,
      span({ class: 'size-ref' }, 'references'),
      ` ${totals.reference_count ?? 0} binaries ${fmtInt(refBytes)} B / ${fmtKib(refBytes)} KiB = `,
      span({ class: totalRatioClass }, ratio === null || ratio === undefined ? 'n/a' : `${fmt(ratio)}x`),
      ` · Rust · jxl-rs jxl_cli ${fmtInt(totals.jxl_cli_bytes ?? 0)} B / ${fmtKib(totals.jxl_cli_bytes ?? 0)} KiB`,
      ` · Blood binaries are currently ${ratio !== null && ratio !== undefined && ratio > 1 ? 'larger' : 'smaller'} than the references.`,
    ),
  )
}

function implLegend() {
  const items = [
    [IMPL.blood, 'combined CLI blxl, plus Blood binaries djxl, cjxl, jxltran, cjxl_tiny, codec.wasm', 'encoder + decoder + transcoder', 'lang-blood'],
    [IMPL.libjxl, 'reference binaries djxl, cjxl, jxltran', 'encoder + decoder + transcoder', 'lang-cpp'],
    [IMPL.tiny, 'cjxl_tiny', 'tiny encoder only', 'lang-cpp'],
    [IMPL.jxlrs, 'jxl_cli', 'decoder only · no JPEG XL encoder', 'lang-rust'],
  ]
  return div({ class: 'impl-legend', id: 'impl-legend' },
    p({ class: 'mini-label' }, 'Implementations'),
    div({ class: 'impl-legend-grid' },
      ...items.map(([name, binaries, provides, lang]) => div({ class: `impl-legend-item ${lang}` },
        span({ class: 'impl-name' }, name),
        span({ class: 'impl-bins' }, binaries),
        span({ class: 'impl-provides' }, provides),
      )),
    ),
  )
}

// ---------------------------------------------------------------------------
// Decoder
// ---------------------------------------------------------------------------

const ABI_LINES = [
  'u32 status   0 = ok, 1 = codec error, 2 = output buffer too small, 3 = CLI/option error',
  'u32 width    (decode) image width; (encode) codestream byte length; (status 3) message byte length',
  'u32 height   (decode) image height; (encode/status 3) 0',
  'u32 channels (decode) 1..4;         (encode/status 3) 0',
  'bytes         (decode) interleaved u8 samples; (encode) JPEG XL codestream; (status 3) UTF-8 parser error',
  `wasm exports: ${ABI_DECODE_CACHED}, ${ABI_ENCODE_CACHED} (plain ${ABI_DECODE_ARGS}, ${ABI_ENCODE_ARGS}; legacy ${ABI_DECODE}, ${ABI_ENCODE} unchanged)`,
]

const CODEC_MAP_STAGES = {
  decode: [
    { key: 'bitstream', label: 'Bitstream', note: 'parse JXL container + codestream' },
    { key: 'entropy', label: 'Entropy', note: 'hybrid uint · ANS · Huffman · context maps' },
    { key: 'transforms', label: 'Transforms', note: 'VarDCT DCT 2–256 · modular MA tree · RCT' },
    { key: 'render', label: 'Render', note: 'gaborish · EPF · upsampling · XYB → RGB' },
    { key: 'pixels', label: 'Pixels', note: 'RGBA / gray / alpha · PNG or PPM' },
  ],
  encode: [
    { key: 'pixels', label: 'Pixels', note: 'PNG · PNM · PAM · PFM · PGX · JPEG · GIF · JXL' },
    { key: 'transforms', label: 'Transforms', note: 'modular lossless or VarDCT lossy (-d > 0)' },
    { key: 'entropy', label: 'Entropy', note: 'ANS · MA-tree contexts · 14 predictors · squeeze' },
    { key: 'bitstream', label: 'Bitstream', note: 'ISOBMFF container · codestream box' },
  ],
}

function codecMap() {
  const stages = () => CODEC_MAP_STAGES[ui.codecDirection.val] || CODEC_MAP_STAGES.decode
  const active = () => {
    const list = stages()
    return list.find((s) => s.key === ui.codecMapStage.val) || list[0]
  }
  const stageList = (direction) => CODEC_MAP_STAGES[direction].map((st, i) => span({ class: 'codec-map-item' },
    i > 0 ? span({ class: 'codec-map-arrow', 'aria-hidden': 'true' }, '→') : '',
    button({
      type: 'button',
      class: () => `codec-map-stage${ui.codecDirection.val === direction && ui.codecMapStage.val === st.key ? ' active' : ''}`,
      'data-stage': st.key,
      'data-direction': direction,
      'aria-selected': () => ui.codecDirection.val === direction && ui.codecMapStage.val === st.key ? 'true' : 'false',
      onclick: () => { ui.codecMapStage.val = st.key },
    }, st.label),
  ))
  return div({ class: 'codec-map', id: 'codec-map' },
    div({ class: 'codec-map-bar' },
      div({ class: 'codec-direction', role: 'tablist', 'aria-label': 'codec direction' },
        button({
          type: 'button', role: 'tab', class: () => `mode-btn${ui.codecDirection.val === 'decode' ? ' active' : ''}`,
          'aria-selected': () => ui.codecDirection.val === 'decode' ? 'true' : 'false',
          onclick: () => { ui.codecDirection.val = 'decode'; ui.codecMapStage.val = 'bitstream' },
        }, 'Decode'),
        button({
          type: 'button', role: 'tab', class: () => `mode-btn${ui.codecDirection.val === 'encode' ? ' active' : ''}`,
          'aria-selected': () => ui.codecDirection.val === 'encode' ? 'true' : 'false',
          onclick: () => { ui.codecDirection.val = 'encode'; ui.codecMapStage.val = 'pixels' },
        }, 'Encode'),
      ),
      span({ class: 'codec-map-label', id: 'codec-map-label', 'aria-live': 'polite' }, () => `${active().key}: ${active().note}`),
    ),
    div({
      class: () => `codec-map-track${ui.codecDirection.val === 'decode' ? ' active' : ''}`,
      role: 'tablist', 'aria-label': 'decode stages',
    }, ...stageList('decode')),
    div({
      class: () => `codec-map-track${ui.codecDirection.val === 'encode' ? ' active' : ''}`,
      role: 'tablist', 'aria-label': 'encode stages',
    }, ...stageList('encode')),
  )
}

function decoderDetails() {
  return details({ class: 'reference-details', id: 'decoder-reference' },
    summary({ class: 'opt-group-summary' }, span('Decoder reference'), span({ class: 'opt-count' }, 'features · ABI · djxl options')),
    div({ class: 'feature-grid' },
      ...DECODER_FEATURES.map(([name, text]) => div({ class: 'feature-card' },
        div({ class: 'feature-name' }, name),
        div({ class: 'feature-text' }, text),
      )),
    ),
    div({ class: 'callout warn' },
      span({ class: 'callout-title' }, 'not yet'),
      'wasm converter ignores JPEG reconstruction and JPEG output flags.',
    ),
    codePanel('Blood · blxl commands', [
      './blxl info FILE.jxl',
      './blxl debug FILE.jxl',
      'blood test',
    ]),
    codePanel('ABI output layout (Blood · jxl_wasm)', ABI_LINES),
    optionSuite('djxl', DJXL_OPTIONS, './djxl in.jxl out.png', 'docs/reference/djxl-help.txt · -vv'),
    p({ class: 'caption' }, 'source: README.md · docs/CHECKLIST.md · docs/PORT_MAP.md · jxl_wasm/main.blood'),
  )
}

function encoderDetails() {
  return details({ class: 'reference-details', id: 'encoder-reference' },
    summary({ class: 'opt-group-summary' }, span('Encoder reference'), span({ class: 'opt-count' }, 'facts · cjxl options')),
    ul({ class: 'list' }, ...ENCODER_FACTS.map((f) => li(f))),
    div({ class: 'callout danger' },
      span({ class: 'callout-title' }, 'modular + VarDCT'),
      'cjxl -d > 0 writes VarDCT (libjxl-tiny-derived); --modular=1 forces modular encoding (XYB lossy at -d > 0, lossless at -d 0), and -d 0 alone stays lossless modular. Native cjxl supports VarDCT alpha and Gray/Gray+alpha; the wasm converter writes RGBA VarDCT alpha as a modular extra channel and expands grayscale to RGB.',
    ),
    p({ class: 'caption' }, 'VarDCT lossy: libjxl-tiny-derived; alpha uses a modular extra channel (lossless by default in native cjxl and the wasm converter).'),
    codePanel('Blood · blxl commands', [
      './cjxl photo.png photo.jxl -d 1',
      './cjxl photo.png photo.jxl -d 0',
      './blxl decode photo.jxl out.png',
      './djxl photo.jxl out.png',
    ]),
    codePanel('jxl/encode/modular.blood', [
      'pub fn encode_modular_lossless(width: u64, height: u64, channels: u64, samples: [u8]) -> Vec<u8> fails { Error }',
      'pub fn encode_modular_lossless_samples(width: u64, height: u64, channels: u64, samples: [u32], bits_per_sample: u32) -> Vec<u8> fails { Error }',
      'pub fn encode_modular_lossless_container(width: u64, height: u64, channels: u64, samples: [u32], bits_per_sample: u32, use_container: bool) -> Vec<u8> fails { Error }',
      'pub fn encode_modular_lossless_with_boxes(width: u64, height: u64, channels: u64, samples: [u32], bits_per_sample: u32, boxes: Vec<MetadataBox>) -> Vec<u8> fails { Error }',
    ]),
    optionSuite('cjxl', CJXL_OPTIONS, './cjxl photo.png photo.jxl', 'docs/reference/cjxl-help.txt · -vvvv'),
    p({ class: 'caption' }, 'source: README.md · docs/CHECKLIST.md · docs/PORT_MAP.md · jxl/encode/modular.blood'),
  )
}

function codecBand() {
  return band(
    'codec',
    'CODEC MAP',
    'bitstream → pixels · and back.',
    '',
    codecMap(),
    div({ class: 'codec-chips' },
      statTile('standard', 'ISO/IEC 18181'),
      statTile('decoder', 'modular + VarDCT'),
      statTile('encoder', 'modular + VarDCT'),
      statTile('in browser', 'codec.wasm'),
    ),
    decoderDetails(),
    encoderDetails(),
  )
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
    'jxl.wrap_jxl_container_with_boxes(codestream, boxes)',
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
    `// exports: ${ABI_DECODE_CACHED}, ${ABI_ENCODE_CACHED} (plain ${ABI_DECODE_ARGS}, ${ABI_ENCODE_ARGS}; legacy ${ABI_DECODE}, ${ABI_ENCODE} unchanged; see jxl_wasm/main.blood)`,
  ],
}

const TAB_NAMES = ['library', 'cli', 'wasm']
const TAB_LABELS = ['Library', 'CLI', 'WASM']

function interfacesDetails() {
  return details({ class: 'reference-details', id: 'interfaces-reference' },
    summary({ class: 'opt-group-summary' }, span('Interfaces'), span({ class: 'opt-count' }, 'library · CLI · wasm')),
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
        ['djxl drop-in', 'png/pnm/pgx/npy/jpg/exif/xmp/jumbf + option suite'],
        ['cjxl drop-in', 'modular lossless + VarDCT lossy, --container=0/1, resampling/loop filter/alpha/progressive/group-order/modular tuning options, lossless JPEG transcode (jbrd)'],
        ['jxl_wasm', `wasm32 cdylib exports ${ABI_DECODE_CACHED}, ${ABI_ENCODE_CACHED} (plain ${ABI_DECODE_ARGS}, ${ABI_ENCODE_ARGS}; legacy ${ABI_DECODE}, ${ABI_ENCODE})`],
        ['site', 'HTML + VanJS 1.5.2 + codec wasm worker'],
      ]).map(([name, text]) => div({ class: 'feature-card' },
        div({ class: 'feature-name' }, name),
        div({ class: 'feature-text' }, text),
      )),
    ),
    codePanel('djxl flags', [
      '--color_space --display_nits --preview_out --icc_out --orig_icc_out --alpha_blend --background --output_extra_channels',
      '--output_frames --allow_partial_files --print_read_bytes --num_reps --norender_spotcolors --no_coalescing',
      '--reconstruct_jpeg/-J --pixels_to_jpeg/-j --jpeg_quality/-q',
    ]),
    codePanel('encoder metadata boxes (library API)', [
      'jxl.MetadataBox · jxl.wrap_jxl_container_with_boxes · jxl.encode_modular_lossless_with_boxes',
      'boxes: ICC · Exif · XMP · JUMBF (CLI and library API)',
    ]),
    p({ class: 'caption' }, 'source: README.md · blxl/main.blood · jxl_wasm/main.blood · docs/DEPLOY.md'),
  )
}

function provenanceDetails() {
  return details({ class: 'reference-details', id: 'provenance-reference' },
    summary({ class: 'opt-group-summary' }, span('Provenance'), span({ class: 'opt-count' }, 'ISO/IEC 18181')),
    p({ class: 'rail-exp' }, 'a Blood implementation of JPEG XL (ISO/IEC 18181), drawing on jxl-rs, libjxl, libjxl-tiny and jxltran.'),
    ul({ class: 'list' },
      li('ISO/IEC 18181-1:2024 · -2:2026 · -3:2025 · -4:2022'),
      li('Blood 0.0.25 · workspace.blood'),
      li('jxl-rs · libjxl · libjxl-tiny · jxltran · BSD-3-Clause · JPEG XL Project Authors · licenses/ · NOTICE.md'),
      li('Blood + small native C helpers (jxl/native/quant_bias.c, jxl/native/brotli_shim.c, blxl/native/jpeg_decode.c; statically linked) · no unsafe · UI: HTML/CSS/JS + VanJS 1.5.2 MIT + codec wasm worker'),
    ),
    div({ class: 'link-row' },
      linkButton('github.com/Kyza/blxl', URL_BLXL),
      linkButton('github.com/libjxl/libjxl', URL_LIBJXL),
      linkButton('github.com/libjxl/jxl-rs', URL_JXLRS),
      linkButton('github.com/anomalyco/blood', URL_BLOOD),
      linkButton('ISO/IEC 18181-1:2024', URL_ISO),
    ),
    p({ class: 'caption' }, 'source: README.md · NOTICE.md · licenses/* · docs/PORT_MAP.md'),
  )
}

function limitsDetails() {
  return details({ class: 'reference-details', id: 'limits-reference' },
    summary({ class: 'opt-group-summary' }, span('Limits & Roadmap'), span({ class: 'opt-count' }, 'what blxl does not do yet')),
    div({ class: 'feature-grid limits-grid' },
      ...LIMITATIONS.map(([name, text]) => div({ class: 'feature-card' },
        div({ class: 'feature-name' }, name),
        div({ class: 'feature-text' }, text),
      )),
    ),
    div({ class: 'code-panel' },
      span({ class: 'code-title' }, 'roadmap'),
      ol({ class: 'roadmap-list' }, ...ROADMAP.map((item) => li(item))),
    ),
    p({ class: 'caption' }, 'source: docs/CHECKLIST.md · docs/PORT_MAP.md · docs/DEPLOY.md'),
  )
}

function referenceBand() {
  return band(
    'reference',
    'REFERENCE',
    'interfaces · provenance · limits.',
    '',
    interfacesDetails(),
    provenanceDetails(),
    limitsDetails(),
  )
}

// ---------------------------------------------------------------------------
// Footer
// ---------------------------------------------------------------------------

function footerBand() {
  return footer({ class: 'footer' },
    div({ class: 'wrap footer-inner' },
      div({ class: 'footer-copy' }, 'blxl 0.1.0 · Blood 0.0.25 · BSD-3-Clause (JPEG XL Project Authors)'),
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
// Motion
// ---------------------------------------------------------------------------

function initMotion() {
  const items = Array.from(document.querySelectorAll('.reveal'))
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  document.documentElement.dataset.motion = reduced ? 'reduced' : 'on'
  if (reduced || !('IntersectionObserver' in window)) {
    for (const el of items) el.classList.add('in')
  } else {
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in')
          animateMotion(entry.target)
          io.unobserve(entry.target)
        }
      }
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.04 })
    for (const el of items) io.observe(el)
  }
  const heroEl = document.querySelector('.hero')
  if (heroEl && 'IntersectionObserver' in window) {
    const hio = new IntersectionObserver((entries) => {
      for (const entry of entries) entry.target.classList.toggle('hero-paused', !entry.isIntersecting)
    }, { threshold: 0.01 })
    hio.observe(heroEl)
  }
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
  const native = ui.previewNativeUrl.val
  const download = ui.downloadUrl.val
  const before = ui.compareBefore.val
  const seen = new Set()
  for (const url of [preview, native, download, before]) {
    if (url && url.startsWith('blob:') && !seen.has(url)) {
      seen.add(url)
      URL.revokeObjectURL(url)
    }
  }
  ui.previewUrl.val = EMPTY_PIXEL
  ui.previewNativeUrl.val = ''
  ui.previewCanvas.val = null
  ui.downloadUrl.val = ''
  ui.downloadName.val = ''
  ui.previewDims.val = ''
  ui.compareBefore.val = ''
  ui.compareBeforeLabel.val = 'Original'
  ui.compareAfterLabel.val = 'Decoded'
  ui.gaugeQuality.val = ''
  ui.gaugeTone.val = 'muted'
  ui.gaugeSpeed.val = ''
  ui.gaugeParity.val = ''
  ui.gaugeParityTone.val = 'muted'
  ui.gaugeNote.val = ''
  ui.destructionText.val = ''
  ui.destructionTone.val = 'muted'
  ui.destroyed.val = false
  ui.issueUrl.val = ''
  ui.nativeMismatch.val = false
  ui.nativeMismatchReason.val = ''
}

function resetStats() {
  ui.file.val = '—'
  ui.input.val = '—'
  ui.output.val = '—'
  ui.time.val = '—'
  ui.sizeInput.val = 0
  ui.sizeOutput.val = 0
  ui.sizeLabel.val = ''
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
  ui.loading.val = false
  const message = err instanceof KnownError ? err.message : STATUS_UNKNOWN
  ui.errorMessage.val = message
  ui.hintMessage.val = ''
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

function fillSamples(d, width, height, channels, samplesBuf) {
  const s = new Uint8Array(samplesBuf)
  const n = width * height
  for (let i = 0; i < n; i++) {
    if (channels === 4) {
      d[i * 4] = s[i * 4]; d[i * 4 + 1] = s[i * 4 + 1]; d[i * 4 + 2] = s[i * 4 + 2]; d[i * 4 + 3] = s[i * 4 + 3]
    } else if (channels === 3) {
      d[i * 4] = s[i * 3]; d[i * 4 + 1] = s[i * 3 + 1]; d[i * 4 + 2] = s[i * 3 + 2]; d[i * 4 + 3] = 255
    } else if (channels === 2) {
      d[i * 4] = s[i * 2]; d[i * 4 + 1] = s[i * 2]; d[i * 4 + 2] = s[i * 2]; d[i * 4 + 3] = s[i * 2 + 1]
    } else {
      d[i * 4] = s[i]; d[i * 4 + 1] = s[i]; d[i * 4 + 2] = s[i]; d[i * 4 + 3] = 255
    }
  }
}

async function samplesToPng(width, height, channels, samplesBuf) {
  return canvasPngBlob(width, height, (d) => fillSamples(d, width, height, channels, samplesBuf))
}

function samplesToCanvas(width, height, channels, samplesBuf) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  const out = ctx.createImageData(width, height)
  fillSamples(out.data, width, height, channels, samplesBuf)
  ctx.putImageData(out, 0, 0)
  return canvas
}

// ---------------------------------------------------------------------------
// Live conversion gauge: pixel quality + live speed + parity threshold
// ---------------------------------------------------------------------------

function samplesToRgba(width, height, channels, samplesBuf) {
  const out = new Uint8ClampedArray(width * height * 4)
  fillSamples(out, width, height, channels, samplesBuf)
  return out
}

function maxChannelDiff(rgbaA, rgbaB) {
  if (rgbaA.length !== rgbaB.length) {
    return { maxDiff: 255, diffPixels: Math.max(rgbaA.length, rgbaB.length) / 4, psnr: 0, mse: 255 * 255, rmse: 255, normalizedMax: 1, normalizedRmse: 1 }
  }
  let maxDiff = 0
  let diffPixels = 0
  let sumSq = 0
  let count = 0
  for (let i = 0; i < rgbaA.length; i += 4) {
    let pixelDiff = 0
    for (let k = 0; k < 4; k++) {
      const d = Math.abs(rgbaA[i + k] - rgbaB[i + k])
      if (d > pixelDiff) pixelDiff = d
      if (d > maxDiff) maxDiff = d
      sumSq += d * d
      count += 1
    }
    if (pixelDiff > 0) diffPixels += 1
  }
  const mse = count > 0 ? sumSq / count : 0
  const rmse = Math.sqrt(mse)
  const psnr = mse > 0 ? 10 * Math.log10((255 * 255) / mse) : Infinity
  return { maxDiff, diffPixels, psnr, mse, rmse, normalizedMax: maxDiff / 255, normalizedRmse: rmse / 255 }
}

function commandTokens(command) {
  return String(command || '').trim().split(/\s+/).filter(Boolean)
}

function flagNumeric(tokens, shortName, longName) {
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i]
    if (tok === shortName || tok === longName) {
      const n = Number(tokens[i + 1])
      if (i + 1 < tokens.length && Number.isFinite(n)) return n
    }
    for (const prefix of [`${shortName}=`, `${longName}=`]) {
      if (tok.startsWith(prefix)) {
        const n = Number(tok.slice(prefix.length))
        if (Number.isFinite(n)) return n
      }
    }
  }
  return null
}

// jxl_wasm/main.blood: -d 0, -q 100 and --modular=1 encode modular lossless;
// no distance/quality falls back to cjxl's default distance 1.0 (lossy VarDCT).
function encodeMode(command) {
  const tokens = commandTokens(command)
  const distance = flagNumeric(tokens, '-d', '--distance')
  const quality = flagNumeric(tokens, '-q', '--quality')
  const modular = tokens.some((tok) => tok === '--modular' || tok === '--modular=1' || tok === '-m')
  if (modular) return { lossless: true, label: 'lossless encode (--modular=1)' }
  if (distance !== null) {
    if (distance <= 0) return { lossless: true, label: 'lossless encode (distance 0)' }
    return { lossless: false, label: `lossy encode (distance ${distance})` }
  }
  if (quality !== null) {
    if (quality >= 100) return { lossless: true, label: 'lossless encode (quality 100)' }
    return { lossless: false, label: `lossy encode (quality ${quality})` }
  }
  return { lossless: false, label: 'lossy encode (default distance 1)' }
}

// Decode flags that intentionally change pixels and therefore cannot be judged
// against the lossless 6.1e-5 parity threshold.
function decodeAdjustment(command) {
  const tokens = commandTokens(command)
  let downsampling = null
  let nits = null
  let colorSpace = ''
  let norender = false
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i]
    if (tok === '--norender_spotcolors') norender = true
    else if (tok === '--downsampling' && i + 1 < tokens.length) downsampling = tokens[++i]
    else if (tok.startsWith('--downsampling=')) downsampling = tok.slice('--downsampling='.length)
    else if (tok === '--display_nits' && i + 1 < tokens.length) nits = tokens[++i]
    else if (tok.startsWith('--display_nits=')) nits = tok.slice('--display_nits='.length)
    else if (tok === '--color_space' && i + 1 < tokens.length) colorSpace = tokens[++i]
    else if (tok.startsWith('--color_space=')) colorSpace = tok.slice('--color_space='.length)
  }
  const parts = []
  if (downsampling !== null && Number(downsampling) !== 1) parts.push(`--downsampling=${downsampling}`)
  if (colorSpace !== '') parts.push(`--color_space=${colorSpace}`)
  if (nits !== null && Number(nits) !== 0) parts.push(`--display_nits=${nits}`)
  if (norender) parts.push('--norender_spotcolors')
  return parts.join(', ')
}

function formatExpectedDifference(label, cmp, reference, reason = 'expected loss') {
  const psnr = Number.isFinite(cmp.psnr) ? `${cmp.psnr.toFixed(2)} dB` : '∞ dB'
  return {
    text: `${label} · max Δ ${cmp.maxDiff} · ${cmp.diffPixels} pixels differ · PSNR ${psnr} ${reference} · ${reason} (${PARITY_THRESHOLD_LABEL} parity threshold not applied)`,
    tone: 'info',
    passed: null,
  }
}

function formatParityGap(cmp, hasReference) {
  if (!hasReference) {
    return { text: `no reference available · threshold ${PARITY_THRESHOLD_LABEL}: not checked`, tone: 'muted', passed: null }
  }
  const passed = cmp.maxDiff / 255 <= PARITY_THRESHOLD
  const psnr = Number.isFinite(cmp.psnr) ? `${cmp.psnr.toFixed(2)} dB` : '∞ dB'
  return {
    text: `parity gap: max Δ ${cmp.maxDiff} (${(cmp.maxDiff / 255).toExponential(3)} normalized) · ${cmp.diffPixels} pixels differ · PSNR ${psnr} · threshold ${PARITY_THRESHOLD_LABEL}: ${passed ? 'PASS' : 'FAIL'}`,
    tone: passed ? 'good' : 'bad',
    passed,
  }
}

function buildIssueUrl(info) {
  const title = `Converter parity FAIL: ${info.fileName} (${info.kind})`
  const body = [
    'Converter parity FAIL',
    '',
    `converter: ${info.kind}`,
    `command: ${info.command}`,
    `file: ${info.fileName}`,
    `dimensions: ${info.width} × ${info.height}`,
    `input size: ${info.input}`,
    `output size: ${info.output}`,
    `conversion quality: ${info.quality}`,
    `parity: ${info.parity}`,
    `speed: ${info.speed}`,
    `user agent: ${info.userAgent}`,
    '',
    'Attach the input file only if it can be shared publicly.',
  ].join('\n')
  return `${URL_ISSUE_NEW}?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`
}

function updateIssueReport(kind, fileName, width, height, parity) {
  if (ui.destroyed.val) return
  if (!parity || parity.passed !== false) {
    ui.issueUrl.val = ''
    return
  }
  ui.issueUrl.val = buildIssueUrl({
    kind,
    fileName,
    width,
    height,
    command: kind === 'encode' ? ui.activeEncodeCommand.val : ui.activeDecodeCommand.val,
    input: ui.input.val,
    output: ui.output.val,
    quality: ui.gaugeQuality.val,
    parity: parity.text,
    speed: ui.gaugeSpeed.val,
    userAgent: navigator.userAgent,
  })
}

// Output integrity check, independent of the roundtrip-vs-reply.source gauge: the browser
// decodes the original image in display orientation and compares it with the decoded output.
const DESTRUCTION_TOLERANCE = 0
const DESTRUCTION_NATIVE_TOLERANCE = 2
const DESTRUCTION_LOSSY_MIN_PSNR = 20

function buildDestructionIssueUrl(info) {
  const title = `Converter output DESTROYED: ${info.fileName} (${info.kind})`
  const body = [
    'Converter output DESTROYED',
    '',
    `converter: ${info.kind}`,
    `command: ${info.command}`,
    `file: ${info.fileName}`,
    `dimensions: ${info.width} × ${info.height}`,
    `input size: ${info.input}`,
    `output size: ${info.output}`,
    `conversion quality: ${info.quality}`,
    `parity: ${info.parity}`,
    `destruction: ${info.destruction}`,
    `speed: ${info.speed}`,
    `user agent: ${info.userAgent}`,
    '',
    'Attach the input file only if it can be shared publicly.',
  ].join('\n')
  return `${URL_ISSUE_NEW}?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`
}

function destructionIssueUrl(kind, fileName, width, height, detail) {
  return buildDestructionIssueUrl({
    kind,
    fileName,
    width,
    height,
    command: kind === 'encode' ? ui.activeEncodeCommand.val : ui.activeDecodeCommand.val,
    input: ui.input.val,
    output: ui.output.val,
    quality: ui.gaugeQuality.val,
    parity: ui.gaugeParity.val,
    destruction: detail,
    speed: ui.gaugeSpeed.val,
    userAgent: navigator.userAgent,
  })
}

function setDestructionPass(text, tone = 'good') {
  ui.destroyed.val = false
  ui.destructionTone.val = tone
  ui.destructionText.val = text
}

function setDestructionUnchecked(text) {
  ui.destroyed.val = false
  ui.destructionTone.val = 'muted'
  ui.destructionText.val = text
}

function markDestroyed(kind, fileName, width, height, detail) {
  ui.destroyed.val = true
  ui.destructionTone.val = 'bad'
  ui.destructionText.val = `DESTROYED · ${detail}`
  ui.issueUrl.val = destructionIssueUrl(kind, fileName, width, height, detail)
  ui.gaugeNote.val = `output integrity check failed: ${detail}`
}

function alphaRange(pixels) {
  let min = 255
  let max = 0
  for (let i = 3; i < pixels.length; i += 4) {
    const a = pixels[i]
    if (a < min) min = a
    if (a > max) max = a
  }
  return { min, max }
}

function alphaMismatch(originalPixels, outputPixels) {
  const original = alphaRange(originalPixels)
  const output = alphaRange(outputPixels)
  if (original.min < 255 && output.min === 255) return 'alpha channel lost · original has transparency, output is opaque'
  if (original.min === 255 && output.min < 255) return 'unexpected alpha channel · original is opaque, output has transparency'
  return ''
}

// Lossless output: every channel of the browser-decoded original must match the decoded JXL
// output within `tolerance` (0 for ImageDecoder references, 2 for native JXL render rounding).
function compareDestruction(kind, fileName, output, reference, tolerance = DESTRUCTION_TOLERANCE) {
  if (!reference) {
    setDestructionUnchecked('not checked · no browser original reference')
    return
  }
  if (reference.width !== output.width || reference.height !== output.height) {
    markDestroyed(kind, fileName, reference.width, reference.height,
      `shape mismatch · output ${output.width}×${output.height} vs original ${reference.width}×${reference.height}`)
    return
  }
  const cmp = maxChannelDiff(output.pixels, reference.pixels)
  if (cmp.maxDiff <= tolerance) {
    setDestructionPass(`pass · max Δ ${cmp.maxDiff} · ${cmp.diffPixels} pixels differ`)
  } else {
    markDestroyed(kind, fileName, reference.width, reference.height,
      `max Δ ${cmp.maxDiff} · ${cmp.diffPixels} pixels differ · tolerance ${tolerance}`)
  }
}

// Lossy output: normal expected loss passes; only a shape/alpha mismatch or an absurdly low PSNR
// is treated as destruction.
function compareLossyDestruction(kind, fileName, output, reference) {
  if (!reference) {
    setDestructionUnchecked('not checked · no browser original reference')
    return
  }
  if (reference.width !== output.width || reference.height !== output.height) {
    markDestroyed(kind, fileName, reference.width, reference.height,
      `shape mismatch · output ${output.width}×${output.height} vs original ${reference.width}×${reference.height}`)
    return
  }
  const alpha = alphaMismatch(reference.pixels, output.pixels)
  if (alpha) {
    markDestroyed(kind, fileName, reference.width, reference.height, alpha)
    return
  }
  const cmp = maxChannelDiff(output.pixels, reference.pixels)
  const psnr = Number.isFinite(cmp.psnr) ? `${cmp.psnr.toFixed(2)} dB` : '∞ dB'
  if (cmp.psnr < DESTRUCTION_LOSSY_MIN_PSNR) {
    markDestroyed(kind, fileName, reference.width, reference.height,
      `PSNR ${psnr} < ${DESTRUCTION_LOSSY_MIN_PSNR} dB · max Δ ${cmp.maxDiff} · ${cmp.diffPixels} pixels differ`)
    return
  }
  setDestructionPass(`pass · expected loss · PSNR ${psnr} ≥ ${DESTRUCTION_LOSSY_MIN_PSNR} dB · max Δ ${cmp.maxDiff}`)
}

function qualityText(cmp, reference) {
  if (cmp.maxDiff === 0 && cmp.diffPixels === 0) {
    return `lossless ✓ · max Δ 0 · 0 pixels differ · ${reference}`
  }
  return `max Δ ${cmp.maxDiff} · ${cmp.diffPixels} pixels differ · PSNR ${cmp.psnr.toFixed(2)} dB · ${reference}`
}

function imageFormatLabel(name) {
  const lower = String(name || '').toLowerCase()
  if (lower.endsWith('.png')) return 'PNG'
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'JPEG'
  if (lower.endsWith('.webp')) return 'WebP'
  return 'image'
}

function makeCanvasContext(width, height) {
  let canvas
  try {
    canvas = new OffscreenCanvas(width, height, { colorSpace: 'srgb' })
  } catch {
    canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
  }
  if (canvas.width !== width) canvas.width = width
  if (canvas.height !== height) canvas.height = height
  let ctx = null
  try {
    ctx = canvas.getContext('2d', { colorSpace: 'srgb', willReadFrequently: true })
  } catch {
    ctx = null
  }
  if (!ctx) ctx = canvas.getContext('2d')
  return { canvas, ctx }
}

function sniffImageType(bytes) {
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png'
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg'
  if (bytes.length >= 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return 'image/webp'
  if (bytes.length >= 6 && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) return 'image/gif'
  return ''
}

// WebCodecs ImageDecoder + VideoFrame.copyTo returns the coded (unrotated) source pixels.
// Orient them into the frame's display orientation: clockwise rotation, then horizontal flip.
function orientRgba(pixels, width, height, rotation, flip) {
  const rotate = ((rotation % 360) + 360) % 360
  if (rotate === 0 && !flip) return { width, height, pixels }
  const swap = rotate === 90 || rotate === 270
  const outWidth = swap ? height : width
  const outHeight = swap ? width : height
  const out = new Uint8Array(outWidth * outHeight * 4)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let nx = x
      let ny = y
      if (rotate === 90) { nx = height - 1 - y; ny = x }
      else if (rotate === 180) { nx = width - 1 - x; ny = height - 1 - y }
      else if (rotate === 270) { nx = y; ny = width - 1 - x }
      if (flip) nx = outWidth - 1 - nx
      const si = (y * width + x) * 4
      const di = (ny * outWidth + nx) * 4
      out[di] = pixels[si]
      out[di + 1] = pixels[si + 1]
      out[di + 2] = pixels[si + 2]
      out[di + 3] = pixels[si + 3]
    }
  }
  return { width: outWidth, height: outHeight, pixels: out }
}

async function decodeImageExact(blob) {
  if (typeof ImageDecoder !== 'function') return null
  try {
    const bytes = new Uint8Array(await blob.arrayBuffer())
    const type = sniffImageType(bytes)
    if (!type) return null
    const decoder = new ImageDecoder({ data: bytes, type })
    try {
      const { image } = await decoder.decode()
      try {
        const width = image.codedWidth
        const height = image.codedHeight
        const pixels = new Uint8Array(width * height * 4)
        await image.copyTo(pixels, { format: 'RGBA' })
        return orientRgba(pixels, width, height, image.rotation, image.flip)
      } finally {
        if (typeof image.close === 'function') image.close()
      }
    } finally {
      if (typeof decoder.close === 'function') decoder.close()
    }
  } catch {
    return null
  }
}

async function decodeImageToRgba(blob) {
  const exact = await decodeImageExact(blob)
  if (exact) return exact
  let bitmap = null
  try {
    try {
      bitmap = await createImageBitmap(blob, { colorSpaceConversion: 'none' })
    } catch {
      bitmap = await createImageBitmap(blob)
    }
  } catch {
    return null
  }
  try {
    const width = bitmap.width
    const height = bitmap.height
    const { ctx } = makeCanvasContext(width, height)
    ctx.drawImage(bitmap, 0, 0)
    const data = ctx.getImageData(0, 0, width, height).data
    return { width, height, pixels: data }
  } catch {
    return null
  } finally {
    if (bitmap && typeof bitmap.close === 'function') bitmap.close()
  }
}

function loadImageElement(url) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    let settled = false
    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      reject(new Error('native image timeout'))
    }, 4000)
    image.onload = () => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve(image)
    }
    image.onerror = () => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      reject(new Error('native image failed'))
    }
    image.src = url
  })
}

async function nativeRenderCompare(url, expectedRgba, width, height) {
  try {
    const image = await loadImageElement(url)
    const { ctx } = makeCanvasContext(width, height)
    ctx.drawImage(image, 0, 0)
    const rendered = ctx.getImageData(0, 0, width, height).data
    return maxChannelDiff(expectedRgba, rendered)
  } catch {
    return null
  }
}

// Native JXL render in its own (orientation-correct) dimensions, for the destruction check.
async function nativeRenderRgba(url) {
  try {
    const image = await loadImageElement(url)
    const width = image.naturalWidth || image.width
    const height = image.naturalHeight || image.height
    if (!width || !height) return null
    const { ctx } = makeCanvasContext(width, height)
    ctx.drawImage(image, 0, 0)
    return { width, height, pixels: ctx.getImageData(0, 0, width, height).data }
  } catch {
    return null
  }
}

function makeLiveGauge(op, fileName, width, height, elapsedMs) {
  const mp = (width * height) / 1000000
  const mps = elapsedMs > 0 ? mp / (elapsedMs / 1000) : 0
  return { op, fileName, width, height, elapsedMs, mp, mps }
}

function setGaugeLive(live) {
  ui.gaugeSpeed.val = `${live.elapsedMs.toFixed(2)} ms · ${live.mp.toFixed(3)} MP · ${live.mps.toFixed(2)} MP/s`
}

async function checkNativePreview(wasmRgba, width, height) {
  if (!ui.jxlNative.val || ui.nativeMismatch.val) return
  const url = ui.previewNativeUrl.val
  if (!url) return
  const cmp = await nativeRenderCompare(url, wasmRgba, width, height)
  if (cmp === null) {
    ui.nativeMismatchReason.val = 'unavailable'
    ui.nativeMismatch.val = true
    ui.gaugeNote.val = 'native JXL render unavailable; showing canvas preview'
  } else if (cmp.maxDiff > NATIVE_RENDER_TOLERANCE) {
    ui.nativeMismatchReason.val = 'mismatch'
    ui.nativeMismatch.val = true
    ui.gaugeNote.val = `native JXL render mismatch (max Δ ${cmp.maxDiff}); showing canvas preview`
  }
}

async function updateEncodeGauge(reply, fileName, original) {
  const live = makeLiveGauge('encode', fileName, reply.width, reply.height, reply.elapsedMs)
  setGaugeLive(live)
  ui.gaugeQuality.val = 'measuring original pixels…'
  ui.gaugeTone.val = 'muted'
  ui.gaugeNote.val = ''
  ui.destroyed.val = false
  ui.destructionTone.val = 'muted'
  ui.destructionText.val = 'checking…'
  const wasmRgba = samplesToRgba(reply.decodedWidth, reply.decodedHeight, reply.decodedChannels, reply.decoded)
  const mode = encodeMode(jobState.lastCommand || ui.activeEncodeCommand.val)
  let reference = null
  if (reply.source) {
    const sourceRgba = new Uint8ClampedArray(reply.source)
    reference = { width: reply.width, height: reply.height, pixels: sourceRgba }
  } else if (original && original.blob) {
    reference = await decodeImageToRgba(original.blob)
  }
  if (reference && reference.width === reply.decodedWidth && reference.height === reply.decodedHeight) {
    const cmp = maxChannelDiff(wasmRgba, reference.pixels)
    const referenceLabel = `vs original ${imageFormatLabel(fileName)}`
    ui.gaugeQuality.val = qualityText(cmp, referenceLabel)
    ui.gaugeTone.val = mode.lossless
      ? (cmp.maxDiff === 0 ? 'good' : (cmp.maxDiff <= 2 ? 'warn' : 'bad'))
      : 'info'
    const parity = mode.lossless
      ? formatParityGap(cmp, true)
      : formatExpectedDifference(mode.label, cmp, referenceLabel, 'expected loss')
    ui.gaugeParity.val = parity.text
    ui.gaugeParityTone.val = parity.tone
    updateIssueReport('encode', fileName, reply.width, reply.height, parity)
  } else {
    ui.gaugeQuality.val = 'no reference available'
    ui.gaugeTone.val = 'muted'
    const parity = formatParityGap(null, false)
    ui.gaugeParity.val = parity.text
    ui.gaugeParityTone.val = parity.tone
    updateIssueReport('encode', fileName, reply.width, reply.height, parity)
  }
  await checkNativePreview(wasmRgba, reply.decodedWidth, reply.decodedHeight)
  let browserOriginal = null
  if (original && original.blob) browserOriginal = await decodeImageToRgba(original.blob)
  const output = { width: reply.decodedWidth, height: reply.decodedHeight, pixels: wasmRgba }
  if (mode.lossless) compareDestruction('encode', fileName, output, browserOriginal, DESTRUCTION_TOLERANCE)
  else compareLossyDestruction('encode', fileName, output, browserOriginal)
}

function setDecodeComparison(fileName, reply, cmp, referenceLabel, adjustment = '') {
  ui.gaugeQuality.val = qualityText(cmp, referenceLabel)
  ui.gaugeTone.val = adjustment
    ? 'info'
    : (cmp.maxDiff === 0 ? 'good' : (cmp.maxDiff <= 2 ? 'warn' : 'bad'))
  const parity = adjustment
    ? formatExpectedDifference(`decode adjusted (${adjustment})`, cmp, referenceLabel, 'expected adjustment')
    : formatParityGap(cmp, true)
  ui.gaugeParity.val = parity.text
  ui.gaugeParityTone.val = parity.tone
  updateIssueReport('decode', fileName, reply.width, reply.height, parity)
}

async function updateDecodeGauge(reply, fileName, original) {
  const live = makeLiveGauge('decode', fileName, reply.width, reply.height, reply.elapsedMs)
  setGaugeLive(live)
  ui.gaugeQuality.val = 'measuring reference…'
  ui.gaugeTone.val = 'muted'
  ui.gaugeNote.val = ''
  ui.destroyed.val = false
  ui.destructionTone.val = 'muted'
  ui.destructionText.val = 'checking…'
  const wasmRgba = samplesToRgba(reply.width, reply.height, reply.channels, reply.samples)
  const adjustment = decodeAdjustment(jobState.lastCommand || ui.activeDecodeCommand.val)
  let nativeCmp = null
  if (ui.jxlNative.val && ui.previewNativeUrl.val) {
    nativeCmp = await nativeRenderCompare(ui.previewNativeUrl.val, wasmRgba, reply.width, reply.height)
    if (nativeCmp === null) {
      ui.nativeMismatchReason.val = 'unavailable'
      ui.nativeMismatch.val = true
      ui.gaugeNote.val = 'native JXL render unavailable; showing canvas preview'
    } else if (nativeCmp.maxDiff > NATIVE_RENDER_TOLERANCE) {
      ui.nativeMismatchReason.val = 'mismatch'
      ui.nativeMismatch.val = true
      ui.gaugeNote.val = `native JXL render mismatch (max Δ ${nativeCmp.maxDiff}); showing canvas preview`
    }
  }
  const output = { width: reply.width, height: reply.height, pixels: wasmRgba }
  if (original && original.url) {
    try {
      const reference = await decodeImageToRgba(await (await fetch(original.url)).blob())
      if (reference) {
        if (adjustment) setDestructionUnchecked('not checked · expected decode adjustment')
        else compareDestruction('decode', fileName, output, reference, DESTRUCTION_TOLERANCE)
        if (reference.width === reply.width && reference.height === reply.height) {
          setDecodeComparison(fileName, reply, maxChannelDiff(wasmRgba, reference.pixels), 'vs bundled libjxl reference PNG', adjustment)
          return
        }
      }
    } catch {
      // no bundled reference available
    }
  }
  if (nativeCmp) {
    setDecodeComparison(fileName, reply, nativeCmp, 'vs native JXL render', adjustment)
    if (!ui.destroyed.val) {
      if (adjustment) {
        setDestructionUnchecked('not checked · expected decode adjustment')
      } else {
        const nativeRef = await nativeRenderRgba(ui.previewNativeUrl.val)
        compareDestruction('decode', fileName, output, nativeRef, DESTRUCTION_NATIVE_TOLERANCE)
      }
    }
    return
  }
  if (adjustment) {
    ui.gaugeQuality.val = `output adjusted by ${adjustment}`
    ui.gaugeTone.val = 'info'
    ui.gaugeParity.val = `decode adjusted (${adjustment}) · reference comparison skipped · expected adjustment (${PARITY_THRESHOLD_LABEL} parity threshold not applied)`
    ui.gaugeParityTone.val = 'info'
    updateIssueReport('decode', fileName, reply.width, reply.height, null)
    if (!ui.destroyed.val) setDestructionUnchecked('not checked · expected decode adjustment')
    return
  }
  ui.gaugeQuality.val = 'no reference available'
  ui.gaugeTone.val = 'muted'
  const parity = formatParityGap(null, false)
  ui.gaugeParity.val = parity.text
  ui.gaugeParityTone.val = parity.tone
  updateIssueReport('decode', fileName, reply.width, reply.height, parity)
  if (!ui.destroyed.val) setDestructionUnchecked('not checked · no browser JXL reference')
}

async function acceptReply(reply, fileName, inputLen, original) {
  ui.loadingStage.val = 'rendering'
  if (reply.kind === KIND_DECODED) {
    const pngBlob = await samplesToPng(reply.width, reply.height, reply.channels, reply.samples)
    if (!pngBlob) throw new KnownError(STATUS_UNKNOWN)
    const previewCanvas = samplesToCanvas(reply.width, reply.height, reply.channels, reply.samples)
    let nativeUrl = ''
    if (original && original.jxlUrl) nativeUrl = original.jxlUrl
    else if (original && original.jxlBlob) nativeUrl = URL.createObjectURL(original.jxlBlob)
    const outName = outputName(fileName, true)
    revokeUrls()
    ui.imageWidth.val = reply.width
    ui.imageHeight.val = reply.height
    ui.previewUrl.val = URL.createObjectURL(pngBlob)
    ui.previewNativeUrl.val = nativeUrl
    ui.previewCanvas.val = previewCanvas
    ui.downloadUrl.val = ui.previewUrl.val
    ui.downloadName.val = outName
    ui.previewDims.val = `${reply.width} × ${reply.height}`
    if (original && original.url) {
      ui.compareBefore.val = original.url
      ui.compareBeforeLabel.val = original.beforeLabel || 'Native Reference'
      ui.compareAfterLabel.val = original.afterLabel || 'Wasm Decode'
    }
    ui.file.val = fileName
    ui.input.val = formatBytes(inputLen)
    ui.output.val = formatBytes(pngBlob.size)
    ui.time.val = formatMs(Math.round(reply.elapsedMs * 10))
    ui.hasResult.val = true
    updateSizeMeter(inputLen, pngBlob.size)
    setStatus(statusDecoded(reply.width, reply.height, reply.channels), false)
    await updateDecodeGauge(reply, fileName, original)
  } else if (reply.kind === KIND_ENCODED) {
    const previewBlob = await samplesToPng(
      reply.decodedWidth, reply.decodedHeight, reply.decodedChannels, reply.decoded,
    )
    if (!previewBlob) throw new KnownError(STATUS_UNKNOWN)
    const previewCanvas = samplesToCanvas(
      reply.decodedWidth, reply.decodedHeight, reply.decodedChannels, reply.decoded,
    )
    const out = new Uint8Array(reply.output)
    const outBlob = new Blob([out], { type: 'image/jxl' })
    const outName = outputName(fileName, false)
    let originalUrl = ''
    if (original && original.blob) originalUrl = URL.createObjectURL(original.blob)
    const outUrl = URL.createObjectURL(outBlob)
    revokeUrls()
    ui.imageWidth.val = reply.decodedWidth
    ui.imageHeight.val = reply.decodedHeight
    ui.previewUrl.val = URL.createObjectURL(previewBlob)
    ui.previewNativeUrl.val = outUrl
    ui.previewCanvas.val = previewCanvas
    ui.downloadUrl.val = outUrl
    ui.downloadName.val = outName
    ui.previewDims.val = `${reply.width} × ${reply.height}`
    if (originalUrl) {
      ui.compareBefore.val = originalUrl
      ui.compareBeforeLabel.val = original.beforeLabel || 'Original'
      ui.compareAfterLabel.val = original.afterLabel || 'Decoded .jxl'
    }
    ui.file.val = fileName
    ui.input.val = formatBytes(inputLen)
    ui.output.val = formatBytes(outBlob.size)
    ui.time.val = formatMs(Math.round(reply.elapsedMs * 10))
    ui.hasResult.val = true
    updateSizeMeter(inputLen, outBlob.size)
    setStatus(statusEncoded(reply.width, reply.height), false)
    await updateEncodeGauge(reply, fileName, original)
  } else {
    throw new KnownError(STATUS_UNKNOWN)
  }
}

async function beginJob(kind) {
  const k = kind === 'encode' ? 'encode' : 'decode'
  ui.loadingKind.val = k
  ui.activeKind.val = k
  ui.loadingStage.val = 'reading'
  ui.loading.val = true
  ui.errorMessage.val = ''
  ui.hintMessage.val = ''
  clearOutput()
  setStatus(STATUS_WORKING, false)
  await new Promise((resolve) => setTimeout(resolve, 0))
}

async function runJob(kind, bytes, fileName, inputLen, original) {
  const args = kind === 'encode' ? ui.activeEncodeCommand.val : ui.activeDecodeCommand.val
  jobState.lastCommand = args
  ui.loadingStage.val = 'codec'
  const id = ++jobState.nextId
  const reply = await runCodec({ id, op: kind, fileName, bytes, args }, [bytes])
  if (!reply || reply.id !== id) return
  if (!reply.ok) throw new KnownError(reply.error || STATUS_UNKNOWN)
  await acceptReply(reply, fileName, inputLen, original)
}

async function handleFile(file) {
  if (jobState.busy || !file) return
  jobState.busy = true
  ui.sampleActive.val = ''
  const isJxl = file.name.toLowerCase().endsWith('.jxl')
  const kind = isJxl ? 'decode' : 'encode'
  jobState.lastSource = { kind, file }
  try {
    if (kind === 'encode') setDefaultDistanceForInput(isJpegInput(file, null))
    await beginJob(kind)
    const bytes = await file.arrayBuffer()
    if (kind === 'encode') setDefaultDistanceForInput(isJpegInput(file, bytes))
    const inputLen = bytes.byteLength
    const original = isJxl
      ? { jxlBlob: file, beforeLabel: 'Original', afterLabel: 'Decoded' }
      : { blob: file, beforeLabel: 'Original', afterLabel: 'Decoded .jxl' }
    await runJob(kind, bytes, file.name, inputLen, original)
  } catch (err) {
    reportError(err)
  } finally {
    ui.loading.val = false
    jobState.busy = false
  }
}

async function runSample(fileName) {
  if (jobState.busy) return
  jobState.busy = true
  ui.sampleActive.val = fileName
  jobState.lastSource = { kind: 'decode', sample: fileName }
  try {
    await beginJob('decode')
    const res = await fetch('./samples/' + fileName)
    if (!res.ok) throw new KnownError(STATUS_UNKNOWN)
    const bytes = await res.arrayBuffer()
    const inputLen = bytes.byteLength
    const refName = fileName.replace(/\.jxl$/i, '.png')
    const original = {
      url: './samples/' + refName,
      jxlUrl: './samples/' + fileName,
      beforeLabel: 'Native Reference',
      afterLabel: 'Wasm Decode',
    }
    await runJob('decode', bytes, fileName, inputLen, original)
  } catch (err) {
    reportError(err)
  } finally {
    ui.loading.val = false
    jobState.busy = false
  }
}

// Runs the active cjxl/djxl command line against the current input (without re-uploading).
async function runActiveCommand(kind) {
  const k = kind === 'encode' ? 'encode' : 'decode'
  const cmd = k === 'encode' ? ui.activeEncodeCommand.val : ui.activeDecodeCommand.val
  if (jobState.busy) return
  const src = jobState.lastSource
  if (!src) {
    document.getElementById('converter')?.scrollIntoView({ block: 'center' })
    const inputEl = document.getElementById('file')
    if (inputEl) inputEl.click()
    setStatus(k === 'encode' ? 'choose an image file to run the cjxl command' : 'choose a .jxl file to run the djxl command', false)
    return
  }
  if (src.kind !== k) {
    const have = src.kind === 'encode' ? 'an image (png / jpeg / webp)' : 'a .jxl file'
    const need = k === 'encode' ? 'an image (png / jpeg / webp)' : 'a .jxl file'
    const hint = `this command needs ${need}; the current input is ${have}. drop or choose ${need} to run: ${cmd}`
    ui.errorMessage.val = ''
    ui.hintMessage.val = hint
    setStatus(hint, false)
    document.getElementById('converter')?.scrollIntoView({ block: 'center' })
    return
  }
  jobState.busy = true
  try {
    if (src.kind === 'encode' && src.file) setDefaultDistanceForInput(isJpegInput(src.file, null))
    await beginJob(k)
    let bytes, fileName, original
    if (src.sample) {
      const res = await fetch('./samples/' + src.sample)
      if (!res.ok) throw new KnownError(STATUS_UNKNOWN)
      bytes = await res.arrayBuffer()
      fileName = src.sample
      const refName = src.sample.replace(/\.jxl$/i, '.png')
      original = {
        url: './samples/' + refName,
        jxlUrl: './samples/' + src.sample,
        beforeLabel: 'Native Reference',
        afterLabel: 'Wasm Decode',
      }
    } else {
      fileName = src.file.name
      bytes = await src.file.arrayBuffer()
      if (src.kind === 'encode') setDefaultDistanceForInput(isJpegInput(src.file, bytes))
      original = src.kind === 'decode'
        ? { jxlBlob: src.file, beforeLabel: 'Original', afterLabel: 'Decoded' }
        : { blob: src.file, beforeLabel: 'Original', afterLabel: 'Decoded .jxl' }
    }
    const inputLen = bytes.byteLength
    await runJob(k, bytes, fileName, inputLen, original)
  } catch (err) {
    reportError(err)
  } finally {
    ui.loading.val = false
    jobState.busy = false
  }
}

// ---------------------------------------------------------------------------
// Mount
// ---------------------------------------------------------------------------

let jxlProbe = null

function probeJxlSupport() {
  document.documentElement.dataset.jxlNative = 'false'
  const probe = new Image()
  probe.onload = () => {
    ui.jxlNative.val = true
    document.documentElement.dataset.jxlNative = 'true'
  }
  probe.onerror = () => {
    ui.jxlNative.val = false
    document.documentElement.dataset.jxlNative = 'false'
  }
  probe.src = JXL_PROBE_DATA_URL
  jxlProbe = probe
}

function mount() {
  probeJxlSupport()
  van.add(document.getElementById('app'),
    hero(),
    blockedBand(),
    parityBand(),
    converterBand(),
    resultsBand(),
    benchmarksBand(),
    codecBand(),
    referenceBand(),
    footerBand(),
  )

  fetch('./bench.json')
    .then((res) => {
      if (!res.ok) throw new Error(String(res.status))
      return res.json()
    })
    .then((data) => {
      ui.benchData.val = data
      if (ui.corpusSelected.val === null) {
        const rows = corpusRows()
        if (rows.length) ui.corpusSelected.val = rows[0]
      }
      animateAfterUpdate('benchmarks')
    })
    .catch(() => { ui.benchError.val = true })
  fetch('./corpus.json')
    .then((res) => {
      if (!res.ok) throw new Error(String(res.status))
      return res.json()
    })
    .then((data) => { ui.corpusData.val = data })
    .catch(() => { ui.corpusError.val = true })

  bindFlagControls()

  const inputEl = document.getElementById('file')
  inputEl.addEventListener('change', () => {
    if (inputEl.files && inputEl.files.length > 0) {
      const file = inputEl.files[0]
      inputEl.value = ''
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
    const dt = e.dataTransfer
    const files = dt && dt.files
    if (files && files.length > 0) {
      handleFile(files[0])
      return
    }
    const url = linkText(dt && (dt.getData('text/uri-list') || dt.getData('text/plain')))
    if (url) loadFromUrl(url)
  })
  document.addEventListener('paste', handlePasteEvent)

  initMotion()
  initCodecVisual()
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mount)
} else {
  mount()
}
