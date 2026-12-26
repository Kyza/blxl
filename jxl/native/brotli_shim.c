// Native Brotli compressor bridge for container metadata boxes (`cjxl --compress_boxes` /
// `--brotli_effort`, `jxltran --brob=compress`).
//
// shortcut: links the system libbrotlienc because Blood pkg/brotli v0.0.23 only exposes
// decoders (tracked in docs/CHECKLIST.md item B2); remove this shim once Blood pkg/brotli
// gains an encoder. Wasm builds keep the stub below so they never link a native library.

#include <stddef.h>
#include <stdint.h>

#ifdef __wasm__

uint64_t blxl_brotli_max_compressed_size(uint64_t input_size) {
    (void)input_size;
    return 0;
}

int32_t blxl_brotli_compress(const uint8_t *data, size_t data_len, uint32_t quality,
                              int32_t oneshot, uint8_t *out, size_t out_cap,
                              uint64_t *out_len) {
    (void)data;
    (void)data_len;
    (void)quality;
    (void)oneshot;
    (void)out;
    (void)out_cap;
    (void)out_len;
    return 0;
}

#else

#include <brotli/encode.h>
#include <stdlib.h>
#include <string.h>

uint64_t blxl_brotli_max_compressed_size(uint64_t input_size) {
    if (input_size > (uint64_t)(size_t)-1) return 0;
    return (uint64_t)BrotliEncoderMaxCompressedSize((size_t)input_size);
}

// libjxl `BrotliCompress` (lib/jxl/encode.cc): streaming encoder with
// BROTLI_PARAM_QUALITY = quality and BROTLI_PARAM_SIZE_HINT = input length,
// 128 KiB output chunks. `oneshot` reproduces the reference jxltran
// `BrotliCompress` one-shot call (`BrotliEncoderCompress` with
// BROTLI_DEFAULT_WINDOW / BROTLI_MODE_GENERIC), whose only observable
// difference is the 1-byte encoding of an empty input.
int32_t blxl_brotli_compress(const uint8_t *data, size_t data_len, uint32_t quality,
                              int32_t oneshot, uint8_t *out, size_t out_cap,
                              uint64_t *out_len) {
    if (out_len == NULL) return 0;
    *out_len = 0;
    if (oneshot != 0) {
        size_t encoded = out_cap;
        if (!BrotliEncoderCompress((int)quality, BROTLI_DEFAULT_WINDOW, BROTLI_MODE_GENERIC,
                                    data_len, data, &encoded, out)) {
            return 0;
        }
        *out_len = (uint64_t)encoded;
        return 1;
    }
    BrotliEncoderState *state = BrotliEncoderCreateInstance(NULL, NULL, NULL);
    if (state == NULL) return 0;
    BrotliEncoderSetParameter(state, BROTLI_PARAM_QUALITY, quality);
    BrotliEncoderSetParameter(state, BROTLI_PARAM_SIZE_HINT, (uint32_t)data_len);
    const size_t kBufferSize = 128 * 1024;
    uint8_t *temp = (uint8_t *)malloc(kBufferSize);
    if (temp == NULL) {
        BrotliEncoderDestroyInstance(state);
        return 0;
    }
    size_t avail_in = data_len;
    const uint8_t *next_in = data;
    size_t total_out = 0;
    int32_t ok = 0;
    for (;;) {
        size_t avail_out = kBufferSize;
        uint8_t *next_out = temp;
        if (!BrotliEncoderCompressStream(state, BROTLI_OPERATION_FINISH, &avail_in, &next_in,
                                          &avail_out, &next_out, &total_out)) {
            break;
        }
        size_t chunk = (size_t)(next_out - temp);
        if (total_out > out_cap) break;
        memcpy(out + (total_out - chunk), temp, chunk);
        if (BrotliEncoderIsFinished(state)) {
            ok = 1;
            break;
        }
    }
    BrotliEncoderDestroyInstance(state);
    free(temp);
    if (!ok) return 0;
    *out_len = (uint64_t)total_out;
    return 1;
}

#endif
