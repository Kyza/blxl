// Module Web Worker for the blxl showcase: runs the JPEG XL codec (`codec.wasm`, built from
// `jxl_wasm`) off the browser UI thread. The main thread (`site.js`) posts one job at a time
// and awaits the reply. See docs/SITE_SPEC.md sections 5.1-5.3 and 6.7.
//
// Request:   { id, op: 'decode'|'encode', fileName, bytes, args }  bytes transferred
// decode ok: { id, ok: true, kind: 1, width, height, channels, samples, elapsedMs }
// encode ok: { id, ok: true, kind: 2, width, height, channels, source, decodedWidth, decodedHeight, decodedChannels, output, decoded, elapsedMs }
// error:      { id, ok: false, kind: 0, error, cliError? }   cliError = status-3 CLI parser message
//
// Every encode/decode goes through `blxl_encode_args_cached` / `blxl_decode_args_cached` with the
// UTF-8 CLI argument string (`args`, empty string = CLI defaults) and an 8-byte zeroed wasm
// ticket. A status-2 size probe stores the computed result in wasm memory under that ticket, so
// the matching retry copies it out without running the codec a second time. The ticket is
// released and freed after every job.
//
// elapsedMs spans the first codec call through the call that produced the result, so a
// probe+retry reports the real conversion time (never just the cheap cached copy).

const STATUS_UNKNOWN = 'conversion failed'
const STATUS_DECODE_FAILED = 'the decoder could not read this jpeg xl file'
const STATUS_ENCODE_FAILED = 'the encoder could not encode this image'
const STATUS_IMAGE_DECODE_FAILED = 'the browser could not decode this image'
const STATUS_CODEC_LOAD_FAILED = 'the codec failed to load'

const textEncoder = new TextEncoder()
const textDecoder = new TextDecoder()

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

function cliErrorMessage(ex, outPtr, h) {
  const len = h.getUint32(4, true)
  return textDecoder.decode(view(ex, outPtr + 16, len))
}

function isJxl(bytes, name) {
  if (name.toLowerCase().endsWith('.jxl')) return true
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0x0a) return true
  if (bytes.length >= 12 && bytes[0] === 0 && bytes[1] === 0 && bytes[2] === 0 && bytes[3] === 12 &&
      bytes[4] === 0x4a && bytes[5] === 0x58 && bytes[6] === 0x4c && bytes[7] === 0x20 &&
      bytes[8] === 0x0d && bytes[9] === 0x0a && bytes[10] === 0x87 && bytes[11] === 0x0a) return true
  return false
}

function decode(ex, bytes, args = '') {
  const inLen = bytes.length
  const argBytes = textEncoder.encode(args)
  const argLen = argBytes.length
  let inPtr = 0
  let argPtr = 0
  let ticketPtr = 0
  let outPtr = 0
  let outSize = 16
  try {
    inPtr = alloc(ex, inLen)
    view(ex, inPtr, inLen).set(bytes)
    argPtr = alloc(ex, argLen)
    if (argLen > 0) view(ex, argPtr, argLen).set(argBytes)
    ticketPtr = alloc(ex, 8)
    view(ex, ticketPtr, 8).fill(0)
    outPtr = alloc(ex, 16)
  } catch {
    if (inPtr) free(ex, inPtr, inLen)
    if (argPtr) free(ex, argPtr, argLen)
    if (ticketPtr) free(ex, ticketPtr, 8)
    return { error: STATUS_UNKNOWN }
  }
  let t0 = performance.now()
  let rc = ex.blxl_decode_args_cached(inPtr, inLen, argPtr, argLen, ticketPtr, 8, outPtr, outSize) >>> 0
  let h = header(ex, outPtr)
  let status = h.getUint32(0, true)
  if (rc === 0 && status === 2) {
    const w = h.getUint32(4, true)
    const ht = h.getUint32(8, true)
    const ch = h.getUint32(12, true)
    // Codec size probe has width/height/channels; a status-3 CLI error probe has only
    // the message length in field 4 (height and channels are 0).
    const need = (w > 0 && ht > 0 && ch > 0) ? 16 + w * ht * ch : 16 + w
    free(ex, outPtr, outSize)
    outSize = need
    try {
      outPtr = alloc(ex, outSize)
    } catch {
      ex.blxl_release_ticket(ticketPtr, 8)
      free(ex, inPtr, inLen)
      free(ex, argPtr, argLen)
      free(ex, ticketPtr, 8)
      return { error: STATUS_UNKNOWN }
    }
    rc = ex.blxl_decode_args_cached(inPtr, inLen, argPtr, argLen, ticketPtr, 8, outPtr, outSize) >>> 0
    h = header(ex, outPtr)
    status = h.getUint32(0, true)
  }
  let t1 = performance.now()
  let elapsedMs = t1 - t0
  if (status === 3) {
    const message = cliErrorMessage(ex, outPtr, h)
    ex.blxl_release_ticket(ticketPtr, 8)
    free(ex, inPtr, inLen)
    free(ex, argPtr, argLen)
    free(ex, ticketPtr, 8)
    free(ex, outPtr, outSize)
    return { error: message, cliError: true }
  }
  const width = h.getUint32(4, true)
  const height = h.getUint32(8, true)
  const channels = h.getUint32(12, true)
  let samples = null
  if (rc !== 0) samples = view(ex, outPtr + 16, width * height * channels).slice()
  ex.blxl_release_ticket(ticketPtr, 8)
  free(ex, inPtr, inLen)
  free(ex, argPtr, argLen)
  free(ex, ticketPtr, 8)
  free(ex, outPtr, outSize)
  if (rc === 0) return { error: STATUS_DECODE_FAILED }
  return { width, height, channels, samples, elapsedMs }
}

function sniffImageType(bytes) {
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png'
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg'
  if (bytes.length >= 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return 'image/webp'
  if (bytes.length >= 6 && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) return 'image/gif'
  return ''
}

// WebCodecs ImageDecoder + VideoFrame.copyTo returns the coded (unrotated) source pixels
// without the canvas color-management rounding createImageBitmap/drawImage can introduce.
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

async function readPixelsExact(bytes) {
  if (typeof ImageDecoder !== 'function') return null
  const type = sniffImageType(bytes)
  if (!type) return null
  let decoder = null
  let frame = null
  try {
    decoder = new ImageDecoder({ data: bytes, type })
    const result = await decoder.decode()
    frame = result.image
    const width = frame.codedWidth
    const height = frame.codedHeight
    const pixels = new Uint8Array(width * height * 4)
    await frame.copyTo(pixels, { format: 'RGBA' })
    return orientRgba(pixels, width, height, frame.rotation, frame.flip)
  } catch {
    return null
  } finally {
    if (frame && typeof frame.close === 'function') frame.close()
    if (decoder && typeof decoder.close === 'function') decoder.close()
  }
}

async function readPixels(bytes) {
  const exact = await readPixelsExact(bytes)
  if (exact) return exact
  const blob = new Blob([bytes])
  let bitmap
  try {
    try {
      bitmap = await createImageBitmap(blob, { colorSpaceConversion: 'none' })
    } catch {
      bitmap = await createImageBitmap(blob)
    }
  } catch {
    return { error: STATUS_IMAGE_DECODE_FAILED }
  }
  try {
    const width = bitmap.width
    const height = bitmap.height
    let canvas
    try {
      canvas = new OffscreenCanvas(width, height, { colorSpace: 'srgb' })
    } catch {
      canvas = new OffscreenCanvas(width, height)
    }
    let ctx = null
    try {
      ctx = canvas.getContext('2d', { colorSpace: 'srgb', willReadFrequently: true })
    } catch {
      ctx = null
    }
    if (!ctx) ctx = canvas.getContext('2d')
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

async function encode(ex, bytes, args = '') {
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
  const argBytes = textEncoder.encode(args)
  const argLen = argBytes.length
  let inPtr = 0
  let argPtr = 0
  let ticketPtr = 0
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
    argPtr = alloc(ex, argLen)
    if (argLen > 0) view(ex, argPtr, argLen).set(argBytes)
    ticketPtr = alloc(ex, 8)
    view(ex, ticketPtr, 8).fill(0)
    outPtr = alloc(ex, outSize)
  } catch {
    if (inPtr) free(ex, inPtr, inSize)
    if (argPtr) free(ex, argPtr, argLen)
    if (ticketPtr) free(ex, ticketPtr, 8)
    return { error: STATUS_UNKNOWN }
  }
  let t0 = performance.now()
  let rc = ex.blxl_encode_args_cached(inPtr, inSize, argPtr, argLen, ticketPtr, 8, outPtr, outSize) >>> 0
  let h = header(ex, outPtr)
  let status = h.getUint32(0, true)
  if (rc === 0 && status === 2) {
    const need = 16 + h.getUint32(4, true)
    free(ex, outPtr, outSize)
    outSize = need
    try {
      outPtr = alloc(ex, outSize)
    } catch {
      ex.blxl_release_ticket(ticketPtr, 8)
      free(ex, inPtr, inSize)
      free(ex, argPtr, argLen)
      free(ex, ticketPtr, 8)
      return { error: STATUS_UNKNOWN }
    }
    rc = ex.blxl_encode_args_cached(inPtr, inSize, argPtr, argLen, ticketPtr, 8, outPtr, outSize) >>> 0
    h = header(ex, outPtr)
    status = h.getUint32(0, true)
  }
  let t1 = performance.now()
  let elapsedMs = t1 - t0
  if (status === 3) {
    const message = cliErrorMessage(ex, outPtr, h)
    ex.blxl_release_ticket(ticketPtr, 8)
    free(ex, inPtr, inSize)
    free(ex, argPtr, argLen)
    free(ex, ticketPtr, 8)
    free(ex, outPtr, outSize)
    return { error: message, cliError: true }
  }
  let output = null
  if (rc !== 0) {
    const len = h.getUint32(4, true)
    output = view(ex, outPtr + 16, len).slice()
  }
  ex.blxl_release_ticket(ticketPtr, 8)
  free(ex, inPtr, inSize)
  free(ex, argPtr, argLen)
  free(ex, ticketPtr, 8)
  free(ex, outPtr, outSize)
  if (rc === 0) return { error: STATUS_ENCODE_FAILED }
  // Decode the produced codestream back through the wasm decoder (default options) for the
  // before/after revealer. This happens after timing and never changes elapsedMs.
  const roundtrip = decode(ex, output, '')
  if (roundtrip.error) return { error: STATUS_ENCODE_FAILED }
  return {
    width, height, channels, output, elapsedMs,
    source: rgba,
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
  const args = typeof job.args === 'string' ? job.args : ''
  const wantsDecode = job.op === 'decode' || (job.op !== 'encode' && isJxl(bytes, fileName))
  try {
    if (wantsDecode) {
      const r = decode(ex, bytes, args)
      if (r.error) {
        self.postMessage({ id, ok: false, kind: 0, error: r.error, cliError: !!r.cliError })
        return
      }
      self.postMessage({
        id, ok: true, kind: 1,
        width: r.width, height: r.height, channels: r.channels,
        samples: r.samples.buffer, elapsedMs: r.elapsedMs,
      }, [r.samples.buffer])
    } else {
      const r = await encode(ex, bytes, args)
      if (r.error) {
        self.postMessage({ id, ok: false, kind: 0, error: r.error, cliError: !!r.cliError })
        return
      }
      self.postMessage({
        id, ok: true, kind: 2,
        width: r.width, height: r.height, channels: r.channels,
        decodedWidth: r.decodedWidth, decodedHeight: r.decodedHeight,
        decodedChannels: r.decodedChannels,
        output: r.output.buffer, decoded: r.decoded.buffer, source: r.source.buffer, elapsedMs: r.elapsedMs,
      }, [r.output.buffer, r.decoded.buffer, r.source.buffer])
    }
  } catch {
    self.postMessage({ id, ok: false, kind: 0, error: STATUS_UNKNOWN })
  }
}

self.onmessage = (event) => {
  const job = event.data || {}
  jobChain = jobChain.then(() => handleJob(job))
}
