// Module Web Worker for the blxl showcase: runs the JPEG XL codec (`codec.wasm`, built from
// `jxl_wasm`) off the browser UI thread. The main thread (`site.js`) posts one job at a time
// and awaits the reply. See docs/SITE_SPEC.md sections 5.1-5.3 and 6.7.
//
// Request:   { id, fileName, bytes }   bytes is the raw file ArrayBuffer (transferred)
// decode ok: { id, ok: true, kind: 1, width, height, channels, samples, elapsedMs }
// encode ok: { id, ok: true, kind: 2, width, height, channels, decodedWidth, decodedHeight, decodedChannels, output, decoded, elapsedMs }
// error:      { id, ok: false, kind: 0, error }
//
// elapsedMs is measured only around the wasm call that produced the result (the final call
// when the ABI's status 2 requires a size-probe call first).

const STATUS_UNKNOWN = 'conversion failed'
const STATUS_DECODE_FAILED = 'the decoder could not read this jpeg xl file'
const STATUS_ENCODE_FAILED = 'the encoder could not encode this image'
const STATUS_IMAGE_DECODE_FAILED = 'the browser could not decode this image'
const STATUS_CODEC_LOAD_FAILED = 'the codec failed to load'

let codecPromise = null
let jobChain = Promise.resolve()

function loadCodec() {
  if (!codecPromise) {
    codecPromise = (async () => {
      const res = await fetch(new URL('./codec.wasm', self.location.href))
      if (!res.ok) throw new Error('codec.wasm: HTTP ' + res.status)
      const { instance } = await WebAssembly.instantiate(await res.arrayBuffer(), {})
      const ex = instance.exports
      if (typeof ex.__wasm_call_ctors === 'function') ex.__wasm_call_ctors()
      return ex
    })()
  }
  return codecPromise
}

function alloc(ex, n) {
  const ptr = ex.blood_alloc(Math.max(n, 1), 16) >>> 0
  if (!ptr) throw new Error('WebAssembly memory allocation failed')
  return ptr
}

function free(ex, ptr, n) { ex.blood_free(ptr, Math.max(n, 1)) }
function view(ex, ptr, n) { return new Uint8Array(ex.memory.buffer, ptr, n) }
function header(ex, ptr) { return new DataView(ex.memory.buffer, ptr, 16) }

function isJxl(bytes, name) {
  if (name.toLowerCase().endsWith('.jxl')) return true
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0x0a) return true
  if (bytes.length >= 12 && bytes[0] === 0 && bytes[1] === 0 && bytes[2] === 0 && bytes[3] === 12 &&
      bytes[4] === 0x4a && bytes[5] === 0x58 && bytes[6] === 0x4c && bytes[7] === 0x20 &&
      bytes[8] === 0x0d && bytes[9] === 0x0a && bytes[10] === 0x87 && bytes[11] === 0x0a) return true
  return false
}

function decode(ex, bytes) {
  const inLen = bytes.length
  let inPtr = 0
  let outPtr = 0
  let outSize = 16
  try {
    inPtr = alloc(ex, inLen)
    view(ex, inPtr, inLen).set(bytes)
    outPtr = alloc(ex, 16)
  } catch {
    return { error: STATUS_UNKNOWN }
  }
  let t0 = performance.now()
  let rc = ex.blxl_decode(inPtr, inLen, outPtr, outSize) >>> 0
  let t1 = performance.now()
  let h = header(ex, outPtr)
  let status = h.getUint32(0, true)
  let elapsedMs = t1 - t0
  if (rc === 0 && status === 2) {
    const w = h.getUint32(4, true)
    const ht = h.getUint32(8, true)
    const c = h.getUint32(12, true)
    free(ex, outPtr, outSize)
    outSize = 16 + w * ht * c
    try {
      outPtr = alloc(ex, outSize)
    } catch {
      free(ex, inPtr, inLen)
      return { error: STATUS_UNKNOWN }
    }
    t0 = performance.now()
    rc = ex.blxl_decode(inPtr, inLen, outPtr, outSize) >>> 0
    t1 = performance.now()
    h = header(ex, outPtr)
    status = h.getUint32(0, true)
    elapsedMs = t1 - t0
  }
  const width = h.getUint32(4, true)
  const height = h.getUint32(8, true)
  const channels = h.getUint32(12, true)
  let samples = null
  if (rc !== 0) samples = view(ex, outPtr + 16, width * height * channels).slice()
  free(ex, inPtr, inLen)
  free(ex, outPtr, outSize)
  if (rc === 0) return { error: STATUS_DECODE_FAILED }
  return { width, height, channels, samples, elapsedMs }
}

async function readPixels(bytes) {
  let bitmap
  try {
    bitmap = await createImageBitmap(new Blob([bytes]))
  } catch {
    return { error: STATUS_IMAGE_DECODE_FAILED }
  }
  try {
    const width = bitmap.width
    const height = bitmap.height
    const canvas = new OffscreenCanvas(width, height)
    const ctx = canvas.getContext('2d')
    ctx.drawImage(bitmap, 0, 0)
    const imageData = ctx.getImageData(0, 0, width, height)
    const pixels = new Uint8Array(imageData.data.buffer, imageData.data.byteOffset, imageData.data.byteLength).slice()
    return { width, height, pixels }
  } catch {
    return { error: STATUS_IMAGE_DECODE_FAILED }
  } finally {
    if (bitmap && typeof bitmap.close === 'function') bitmap.close()
  }
}

async function encode(ex, bytes) {
  const image = await readPixels(bytes)
  if (image.error) return { error: image.error }
  const width = image.width
  const height = image.height
  const rgba = image.pixels
  let channels = 3
  for (let i = 3; i < rgba.length; i += 4) {
    if (rgba[i] !== 255) { channels = 4; break }
  }
  const count = width * height * channels
  const inSize = 12 + count
  let inPtr = 0
  let outPtr = 0
  let outSize = 4096
  try {
    inPtr = alloc(ex, inSize)
    const v = view(ex, inPtr, inSize)
    const dv = new DataView(v.buffer, v.byteOffset, 12)
    dv.setUint32(0, width, true)
    dv.setUint32(4, height, true)
    dv.setUint32(8, channels, true)
    if (channels === 4) {
      v.set(rgba, 12)
    } else {
      let o = 12
      for (let i = 0; i < rgba.length; i += 4) {
        v[o++] = rgba[i]; v[o++] = rgba[i + 1]; v[o++] = rgba[i + 2]
      }
    }
    outPtr = alloc(ex, outSize)
  } catch {
    if (inPtr) free(ex, inPtr, inSize)
    return { error: STATUS_UNKNOWN }
  }
  let t0 = performance.now()
  let rc = ex.blxl_encode(inPtr, inSize, outPtr, outSize) >>> 0
  let t1 = performance.now()
  let h = header(ex, outPtr)
  let status = h.getUint32(0, true)
  let elapsedMs = t1 - t0
  if (rc === 0 && status === 2) {
    const need = 16 + h.getUint32(4, true)
    free(ex, outPtr, outSize)
    outSize = need
    try {
      outPtr = alloc(ex, outSize)
    } catch {
      free(ex, inPtr, inSize)
      return { error: STATUS_UNKNOWN }
    }
    t0 = performance.now()
    rc = ex.blxl_encode(inPtr, inSize, outPtr, outSize) >>> 0
    t1 = performance.now()
    h = header(ex, outPtr)
    status = h.getUint32(0, true)
    elapsedMs = t1 - t0
  }
  let output = null
  if (rc !== 0) {
    const len = h.getUint32(4, true)
    output = view(ex, outPtr + 16, len).slice()
  }
  free(ex, inPtr, inSize)
  free(ex, outPtr, outSize)
  if (rc === 0) return { error: STATUS_ENCODE_FAILED }
  // Decode the produced codestream back through the wasm decoder for the before/after
  // revealer. This happens after timing and never changes elapsedMs.
  const roundtrip = decode(ex, output)
  if (roundtrip.error) return { error: STATUS_ENCODE_FAILED }
  return {
    width, height, channels, output, elapsedMs,
    decodedWidth: roundtrip.width, decodedHeight: roundtrip.height,
    decodedChannels: roundtrip.channels, decoded: roundtrip.samples,
  }
}

async function handleJob(job) {
  const id = job.id
  let ex
  try {
    ex = await loadCodec()
  } catch {
    self.postMessage({ id, ok: false, kind: 0, error: STATUS_CODEC_LOAD_FAILED })
    return
  }
  const bytes = new Uint8Array(job.bytes)
  const fileName = typeof job.fileName === 'string' ? job.fileName : ''
  try {
    if (isJxl(bytes, fileName)) {
      const r = decode(ex, bytes)
      if (r.error) {
        self.postMessage({ id, ok: false, kind: 0, error: r.error })
        return
      }
      self.postMessage({
        id, ok: true, kind: 1,
        width: r.width, height: r.height, channels: r.channels,
        samples: r.samples.buffer, elapsedMs: r.elapsedMs,
      }, [r.samples.buffer])
    } else {
      const r = await encode(ex, bytes)
      if (r.error) {
        self.postMessage({ id, ok: false, kind: 0, error: r.error })
        return
      }
      self.postMessage({
        id, ok: true, kind: 2,
        width: r.width, height: r.height, channels: r.channels,
        decodedWidth: r.decodedWidth, decodedHeight: r.decodedHeight,
        decodedChannels: r.decodedChannels,
        output: r.output.buffer, decoded: r.decoded.buffer, elapsedMs: r.elapsedMs,
      }, [r.output.buffer, r.decoded.buffer])
    }
  } catch {
    self.postMessage({ id, ok: false, kind: 0, error: STATUS_UNKNOWN })
  }
}

self.onmessage = (event) => {
  const job = event.data || {}
  jobChain = jobChain.then(() => handleJob(job))
}
