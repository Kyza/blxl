// Glue for the blxl showcase: hands files to the codec Web Worker (`codec-worker.js`),
// draws the preview on the HTML canvas over the Blood-drawn preview slot, creates the
// download blob, updates the Blood UI model, and fulfils UI actions (file picker,
// download, links, scroll, copy, bundled samples). The JPEG XL codec never runs on the
// UI thread. See docs/SITE_SPEC.md sections 5 and 6.
//
// Mechanism notes (why the host is patched by `site/main.blood`):
//   - `window.js`: the object returned by `openWindow` also carries `handle` and
//     `exports` so this script can call `site_set_result` / `site_take_action` via the
//     surface wasm exports and pass `host.ui.handle`.
//   - `host.js`: sets `globalThis.__bloodHost = { ui, send }`. In v0.0.22 a no-arg
//     `send()` does not rebuild a mutated model, so the patched wrapper treats no-arg
//     `send()` as an `EV_RESIZE` at the current size, which forces a repaint.
//     `host.js` also calls `globalThis.__bloodOnFrame?.(frame)` after each painted frame
//     so the HTML preview canvas can follow the Blood-drawn preview slot's rect.
//
// The Blood `Model` is the source of truth for status, stats and the download label; it
// is updated through `site_set_result` and actions are read through `site_take_action`.

const ACTION_PICK = 1
const ACTION_DOWNLOAD = 2
const ACTION_OPEN_BLXL = 3
const ACTION_OPEN_BLOOD = 4
const ACTION_OPEN_LIBJXL = 5
const ACTION_OPEN_JXLRS = 6
const ACTION_SCROLL_TOP = 7
const ACTION_SCROLL_BOTTOM = 8
const ACTION_COPY_COMMANDS = 9
const ACTION_SAMPLE_GRADIENT_LOSSLESS = 10
const ACTION_SAMPLE_GRADIENT_LOSSY = 11
const ACTION_SAMPLE_ORIENTATION = 12
const ACTION_OPEN_ISO = 13
const ACTION_SAMPLE_HAS_PERMUTATION = 14

const KIND_ERROR = 0
const KIND_DECODED = 1
const KIND_ENCODED = 2
const KIND_WORKING = 3

const URL_BLXL = 'https://github.com/Kyza/blxl'
const URL_BLOOD = 'https://github.com/anomalyco/blood'
const URL_LIBJXL = 'https://github.com/libjxl/libjxl'
const URL_JXLRS = 'https://github.com/libjxl/jxl-rs'
const URL_ISO = 'https://www.iso.org/standard/85066.html'

const COMMANDS = [
  'blood build jxl_wasm.root --target wasm32-unknown-unknown --emit cdylib -o ./bin/codec.wasm',
  'blood build site.ui --target wasm32-unknown-unknown --emit cdylib -o ./bin/surface.wasm',
  'blood run site.main',
  'cd site/dist && python3 -m http.server 8765 --bind 127.0.0.1',
].join('\n')

const PREVIEW_LABEL = 'Image preview'
const encoder = new TextEncoder()
const state = { busy: false, hasPreview: false, url: '', nextId: 0 }
let host = null
let latestFrame = null
let worker = null
let pending = null

function $(id) { return document.getElementById(id) }

class KnownError extends Error {}

function alloc(n) {
  const ptr = host.ui.exports.blood_alloc(Math.max(n, 1), 16) >>> 0
  if (!ptr) throw new Error('WebAssembly memory allocation failed')
  return ptr
}

function free(ptr, n) { host.ui.exports.blood_free(ptr, Math.max(n, 1)) }
function view(ptr, n) { return new Uint8Array(host.ui.exports.memory.buffer, ptr, n) }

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
      if (job) job.reject(new KnownError('the codec failed to load'))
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

function outputName(name, decoded) {
  const ext = decoded ? '.png' : '.jxl'
  const dot = name.lastIndexOf('.')
  return (dot < 0 ? name : name.slice(0, dot)) + ext
}

function drawDecoded(reply) {
  const canvas = $('preview')
  canvas.width = reply.width
  canvas.height = reply.height
  const ctx = canvas.getContext('2d')
  const out = ctx.createImageData(reply.width, reply.height)
  const d = out.data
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
  ctx.putImageData(out, 0, 0)
}

function drawRgba(reply) {
  const canvas = $('preview')
  canvas.width = reply.width
  canvas.height = reply.height
  const ctx = canvas.getContext('2d')
  const out = ctx.createImageData(reply.width, reply.height)
  out.data.set(new Uint8Array(reply.pixels))
  ctx.putImageData(out, 0, 0)
}

function statusText(kind, width, height, channels, errorText) {
  if (kind === KIND_WORKING) return 'converting…'
  if (kind === KIND_ERROR) return errorText || 'conversion failed'
  if (kind === KIND_DECODED) return `decoded ${width} × ${height} (${channels} channels)`
  if (kind === KIND_ENCODED) return `encoded ${width} × ${height} lossless`
  return 'waiting for a file'
}

function updateModel(kind, width, height, channels, fileName, inLen, outLen, elapsedMs, errorText) {
  const ex = host.ui.exports
  const nameBytes = encoder.encode(fileName || '')
  const errBytes = encoder.encode(errorText || '')
  const namePtr = alloc(nameBytes.length)
  view(namePtr, nameBytes.length).set(nameBytes)
  const errPtr = alloc(errBytes.length)
  view(errPtr, errBytes.length).set(errBytes)
  ex.site_set_result(
    host.ui.handle, kind, width, height, channels,
    namePtr, nameBytes.length,
    BigInt(inLen), BigInt(outLen), BigInt(Math.round(elapsedMs * 10)),
    errPtr, errBytes.length,
  )
  free(namePtr, nameBytes.length)
  free(errPtr, errBytes.length)
  // Patched host.js: no-arg send() triggers an EV_RESIZE repaint at the current size.
  host.send()
  if (typeof host.ui.announce === 'function') {
    host.ui.announce(statusText(kind, width, height, channels, errorText))
  }
}

function positionPreview() {
  const canvas = $('preview')
  if (!canvas) return
  if (!state.hasPreview || !latestFrame || !latestFrame.controls) { canvas.style.display = 'none'; return }
  const ctrl = latestFrame.controls.find(c => typeof c.name === 'string' && c.name.includes(PREVIEW_LABEL))
  if (!ctrl) { canvas.style.display = 'none'; return }
  const box = $('surface').getBoundingClientRect()
  const inset = 8
  const boxW = ctrl.rect[2] - inset * 2
  const boxH = ctrl.rect[3] - inset * 2
  if (boxW < 40 || boxH < 40 || canvas.width === 0 || canvas.height === 0) { canvas.style.display = 'none'; return }
  const scale = Math.min(boxW / canvas.width, boxH / canvas.height)
  const w = Math.max(1, Math.round(canvas.width * scale))
  const h = Math.max(1, Math.round(canvas.height * scale))
  canvas.style.display = 'block'
  canvas.style.left = (box.left + ctrl.rect[0] + inset + (boxW - w) / 2) + 'px'
  canvas.style.top = (box.top + ctrl.rect[1] + inset + (boxH - h) / 2) + 'px'
  canvas.style.width = w + 'px'
  canvas.style.height = h + 'px'
}

function setDownload(bytes, type, name) {
  const blob = new Blob([bytes], { type })
  if (state.url) URL.revokeObjectURL(state.url)
  state.url = URL.createObjectURL(blob)
  const dl = $('download')
  dl.href = state.url
  dl.download = name
  dl.textContent = 'download ' + name
}

function clearDownload() {
  const dl = $('download')
  if (dl) { dl.removeAttribute('href'); dl.removeAttribute('download'); dl.textContent = '' }
  if (state.url) { URL.revokeObjectURL(state.url); state.url = '' }
}

function reportError(err) {
  state.hasPreview = false
  positionPreview()
  clearDownload()
  const message = err instanceof KnownError ? err.message : 'conversion failed'
  updateModel(KIND_ERROR, 0, 0, 0, '', 0, 0, 0, message)
}

async function handleFile(file) {
  if (state.busy || !host || !host.ui || host.ui.dead) return
  state.busy = true
  try {
    state.hasPreview = false
    positionPreview()
    clearDownload()
    updateModel(KIND_WORKING, 0, 0, 0, '', 0, 0, 0, '')
    const bytes = await file.arrayBuffer()
    const inputLen = bytes.byteLength
    const id = ++state.nextId
    const reply = await runCodec({ id, fileName: file.name, bytes }, [bytes])
    if (reply && reply.id !== undefined && reply.id !== id) return
    if (!reply || !reply.ok) {
      throw new KnownError(reply && reply.error ? reply.error : 'conversion failed')
    }
    await acceptReply(reply, file.name, inputLen)
  } catch (err) {
    reportError(err)
  } finally {
    state.busy = false
  }
}

async function runSample(fileName) {
  if (state.busy || !host || !host.ui || host.ui.dead) return
  state.busy = true
  try {
    state.hasPreview = false
    positionPreview()
    clearDownload()
    updateModel(KIND_WORKING, 0, 0, 0, '', 0, 0, 0, '')
    const res = await fetch('./samples/' + fileName)
    if (!res.ok) throw new KnownError('conversion failed')
    const bytes = await res.arrayBuffer()
    const inputLen = bytes.byteLength
    const id = ++state.nextId
    const reply = await runCodec({ id, fileName, bytes }, [bytes])
    if (reply && reply.id !== undefined && reply.id !== id) return
    if (!reply || !reply.ok) {
      throw new KnownError(reply && reply.error ? reply.error : 'conversion failed')
    }
    await acceptReply(reply, fileName, inputLen)
  } catch (err) {
    reportError(err)
  } finally {
    state.busy = false
  }
}

async function acceptReply(reply, fileName, inputLen) {
  if (reply.kind === KIND_DECODED) {
    drawDecoded(reply)
    state.hasPreview = true
    positionPreview()
    const blob = await new Promise(resolve => $('preview').toBlob(resolve, 'image/png'))
    if (!blob) throw new KnownError('conversion failed')
    const png = new Uint8Array(await blob.arrayBuffer())
    const outName = outputName(fileName, true)
    setDownload(png, 'image/png', outName)
    updateModel(KIND_DECODED, reply.width, reply.height, reply.channels, fileName, inputLen, png.length, reply.elapsedMs, '')
  } else {
    drawRgba(reply)
    state.hasPreview = true
    positionPreview()
    const out = new Uint8Array(reply.output)
    const outName = outputName(fileName, false)
    setDownload(out, 'image/jxl', outName)
    updateModel(KIND_ENCODED, reply.width, reply.height, reply.channels, fileName, inputLen, out.length, reply.elapsedMs, '')
  }
  positionPreview()
}

function scrollBlood(deltaY) {
  const surface = $('surface')
  const box = surface.getBoundingClientRect()
  surface.dispatchEvent(new WheelEvent('wheel', {
    deltaY,
    clientX: box.left + Math.min(box.width / 2, 320),
    clientY: box.top + Math.min(box.height / 2, 200),
    bubbles: true,
    cancelable: true,
  }))
}

function pollActions() {
  if (!host || !host.ui || host.ui.dead) return
  let action = 0
  try { action = host.ui.exports.site_take_action(host.ui.handle) >>> 0 } catch { return }
  if (action === 0) return
  switch (action) {
    case ACTION_PICK: $('file').click(); break
    case ACTION_DOWNLOAD: if ($('download').href) $('download').click(); break
    case ACTION_OPEN_BLXL: window.open(URL_BLXL, '_blank', 'noopener'); break
    case ACTION_OPEN_BLOOD: window.open(URL_BLOOD, '_blank', 'noopener'); break
    case ACTION_OPEN_LIBJXL: window.open(URL_LIBJXL, '_blank', 'noopener'); break
    case ACTION_OPEN_JXLRS: window.open(URL_JXLRS, '_blank', 'noopener'); break
    case ACTION_OPEN_ISO: window.open(URL_ISO, '_blank', 'noopener'); break
    case ACTION_SCROLL_TOP: scrollBlood(-100000); break
    case ACTION_SCROLL_BOTTOM: scrollBlood(100000); break
    case ACTION_COPY_COMMANDS:
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(COMMANDS).catch(() => {})
      break
    case ACTION_SAMPLE_GRADIENT_LOSSLESS: runSample('gradient_lossless.jxl'); break
    case ACTION_SAMPLE_GRADIENT_LOSSY: runSample('gradient_lossy.jxl'); break
    case ACTION_SAMPLE_ORIENTATION: runSample('orientation2_flip_horizontal.jxl'); break
    case ACTION_SAMPLE_HAS_PERMUTATION: runSample('has_permutation.jxl'); break
    default: break
  }
}

function wire() {
  const input = $('file')
  input.addEventListener('change', () => {
    if (input.files && input.files.length > 0) {
      const file = input.files[0]
      input.value = ''
      handleFile(file)
    }
  })
  window.addEventListener('dragover', e => { e.preventDefault() })
  window.addEventListener('drop', e => {
    e.preventDefault()
    const files = e.dataTransfer && e.dataTransfer.files
    if (files && files.length > 0) handleFile(files[0])
  })
  window.addEventListener('pointerup', () => setTimeout(pollActions, 0), true)
  window.addEventListener('keydown', () => setTimeout(pollActions, 0), true)
  setInterval(pollActions, 40)
  const ready = () => {
    if (globalThis.__bloodHost) {
      host = globalThis.__bloodHost
      pollActions()
    } else {
      setTimeout(ready, 20)
    }
  }
  ready()
}

// Captures every painted frame so the HTML preview canvas can be laid over the Blood-drawn
// preview slot; the rect comes from the slot's accessibility control (`Image preview`).
globalThis.__bloodOnFrame = (frame) => {
  latestFrame = frame
  positionPreview()
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire)
else wire()
