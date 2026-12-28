// Native libjpeg fallback for JPEG inputs that Blood `pkg/image` rejects
// (for example DRI/restart-marker streams or a missing 0xFF before an APP1 marker).
//
// shortcut: links the system libjpeg because Blood `pkg/image` v0.0.25 has no
// libjpeg-style error recovery and rejects those streams; tracked in
// docs/CHECKLIST.md `### External-library offsets`. Wasm builds keep the stubs
// below so they never link a native library.

#include <stddef.h>
#include <stdint.h>

#define BLXL_JPEG_OK 0
#define BLXL_JPEG_DECODE_ERROR 1
#define BLXL_JPEG_TOO_LARGE 2
#define BLXL_JPEG_BUFFER_ERROR 3

#ifdef __wasm__

int32_t blxl_jpeg_query(const uint8_t *data, size_t data_len, uint32_t *info,
                         size_t info_len, uint64_t max_pixels) {
    (void)data;
    (void)data_len;
    (void)info;
    (void)info_len;
    (void)max_pixels;
    return BLXL_JPEG_DECODE_ERROR;
}

int32_t blxl_jpeg_decode(const uint8_t *data, size_t data_len, uint8_t *out,
                          size_t out_len, uint32_t *info, size_t info_len,
                          uint64_t max_pixels) {
    (void)data;
    (void)data_len;
    (void)out;
    (void)out_len;
    (void)info;
    (void)info_len;
    (void)max_pixels;
    return BLXL_JPEG_DECODE_ERROR;
}

#else

#include <stdio.h>
#include <jpeglib.h>
#include <setjmp.h>
#include <stdlib.h>

struct blxl_jpeg_error {
    struct jpeg_error_mgr pub;
    jmp_buf jump;
};

static void blxl_jpeg_error_exit(j_common_ptr cinfo) {
    struct blxl_jpeg_error *err = (struct blxl_jpeg_error *)cinfo->err;
    longjmp(err->jump, 1);
}

static void blxl_jpeg_silent_message(j_common_ptr cinfo) {
    (void)cinfo;
}

// Suppress libjpeg's "Corrupt JPEG data: N extraneous bytes..." warnings: the
// recovered pixels are valid and warnings must not fail the decode.
static void blxl_jpeg_silent_emit(j_common_ptr cinfo, int msg_level) {
    (void)cinfo;
    (void)msg_level;
}

static void blxl_jpeg_init_error(struct jpeg_decompress_struct *cinfo,
                                  struct blxl_jpeg_error *jerr) {
    cinfo->err = jpeg_std_error(&jerr->pub);
    jerr->pub.error_exit = blxl_jpeg_error_exit;
    jerr->pub.output_message = blxl_jpeg_silent_message;
    jerr->pub.emit_message = blxl_jpeg_silent_emit;
}

static uint64_t blxl_jpeg_pixel_count(uint32_t width, uint32_t height) {
    return (uint64_t)width * (uint64_t)height;
}

// Two-phase dimension query. `info` is [width, height, num_components, jpeg_color_space].
int32_t blxl_jpeg_query(const uint8_t *data, size_t data_len, uint32_t *info,
                         size_t info_len, uint64_t max_pixels) {
    if (data == NULL || info == NULL || info_len < 4) return BLXL_JPEG_DECODE_ERROR;
    struct jpeg_decompress_struct cinfo;
    struct blxl_jpeg_error jerr;
    blxl_jpeg_init_error(&cinfo, &jerr);
    if (setjmp(jerr.jump) != 0) {
        jpeg_destroy_decompress(&cinfo);
        return BLXL_JPEG_DECODE_ERROR;
    }
    jpeg_create_decompress(&cinfo);
    jpeg_mem_src(&cinfo, data, (unsigned long)data_len);
    if (jpeg_read_header(&cinfo, TRUE) != JPEG_HEADER_OK) {
        jpeg_destroy_decompress(&cinfo);
        return BLXL_JPEG_DECODE_ERROR;
    }
    const uint32_t width = cinfo.image_width;
    const uint32_t height = cinfo.image_height;
    if (width == 0 || height == 0) {
        jpeg_destroy_decompress(&cinfo);
        return BLXL_JPEG_DECODE_ERROR;
    }
    if (max_pixels != 0 && blxl_jpeg_pixel_count(width, height) > max_pixels) {
        jpeg_destroy_decompress(&cinfo);
        return BLXL_JPEG_TOO_LARGE;
    }
    info[0] = width;
    info[1] = height;
    info[2] = (uint32_t)cinfo.num_components;
    info[3] = (uint32_t)cinfo.jpeg_color_space;
    jpeg_destroy_decompress(&cinfo);
    return BLXL_JPEG_OK;
}

// Decodes into a caller-provided RGBA8 buffer of at least width * height * 4 bytes.
// Grayscale and RGB inputs are converted by libjpeg to RGB; CMYK/YCCK are decoded as
// CMYK and converted with the Adobe inverted-CMYK convention.
int32_t blxl_jpeg_decode(const uint8_t *data, size_t data_len, uint8_t *out,
                          size_t out_len, uint32_t *info, size_t info_len,
                          uint64_t max_pixels) {
    if (data == NULL || out == NULL || info == NULL || info_len < 4) {
        return BLXL_JPEG_DECODE_ERROR;
    }
    struct jpeg_decompress_struct cinfo;
    struct blxl_jpeg_error jerr;
    uint8_t *row = NULL;
    blxl_jpeg_init_error(&cinfo, &jerr);
    if (setjmp(jerr.jump) != 0) {
        free(row);
        jpeg_destroy_decompress(&cinfo);
        return BLXL_JPEG_DECODE_ERROR;
    }
    jpeg_create_decompress(&cinfo);
    jpeg_mem_src(&cinfo, data, (unsigned long)data_len);
    if (jpeg_read_header(&cinfo, TRUE) != JPEG_HEADER_OK) {
        jpeg_destroy_decompress(&cinfo);
        return BLXL_JPEG_DECODE_ERROR;
    }
    const uint32_t width = cinfo.image_width;
    const uint32_t height = cinfo.image_height;
    if (width == 0 || height == 0) {
        jpeg_destroy_decompress(&cinfo);
        return BLXL_JPEG_DECODE_ERROR;
    }
    if (max_pixels != 0 && blxl_jpeg_pixel_count(width, height) > max_pixels) {
        jpeg_destroy_decompress(&cinfo);
        return BLXL_JPEG_TOO_LARGE;
    }
    const int is_cmyk = (cinfo.jpeg_color_space == JCS_CMYK || cinfo.jpeg_color_space == JCS_YCCK);
    cinfo.out_color_space = is_cmyk ? JCS_CMYK : JCS_RGB;
    jpeg_start_decompress(&cinfo);
    const uint32_t out_width = cinfo.output_width;
    const uint32_t out_height = cinfo.output_height;
    const int out_components = cinfo.output_components;
    const uint64_t need = (uint64_t)out_width * (uint64_t)out_height * 4u;
    if (out_width != width || out_height != height || (out_components != 3 && out_components != 4)) {
        jpeg_destroy_decompress(&cinfo);
        return BLXL_JPEG_DECODE_ERROR;
    }
    if (out_len < need) {
        jpeg_destroy_decompress(&cinfo);
        return BLXL_JPEG_BUFFER_ERROR;
    }
    row = (uint8_t *)malloc((size_t)out_width * (size_t)out_components);
    if (row == NULL) {
        jpeg_destroy_decompress(&cinfo);
        return BLXL_JPEG_BUFFER_ERROR;
    }
    while (cinfo.output_scanline < cinfo.output_height) {
        const uint32_t y = cinfo.output_scanline;
        JSAMPROW rows[1];
        rows[0] = row;
        if (jpeg_read_scanlines(&cinfo, rows, 1) != 1) {
            free(row);
            jpeg_destroy_decompress(&cinfo);
            return BLXL_JPEG_DECODE_ERROR;
        }
        uint8_t *dst = out + (size_t)y * (size_t)out_width * 4u;
        if (is_cmyk) {
            for (uint32_t x = 0; x < out_width; x++) {
                const uint32_t c = row[x * 4u];
                const uint32_t m = row[x * 4u + 1u];
                const uint32_t yy = row[x * 4u + 2u];
                const uint32_t k = row[x * 4u + 3u];
                dst[x * 4u] = (uint8_t)((c * k + 127u) / 255u);
                dst[x * 4u + 1u] = (uint8_t)((m * k + 127u) / 255u);
                dst[x * 4u + 2u] = (uint8_t)((yy * k + 127u) / 255u);
                dst[x * 4u + 3u] = 255;
            }
        } else {
            for (uint32_t x = 0; x < out_width; x++) {
                dst[x * 4u] = row[x * 3u];
                dst[x * 4u + 1u] = row[x * 3u + 1u];
                dst[x * 4u + 2u] = row[x * 3u + 2u];
                dst[x * 4u + 3u] = 255;
            }
        }
    }
    jpeg_finish_decompress(&cinfo);
    free(row);
    jpeg_destroy_decompress(&cinfo);
    info[0] = out_width;
    info[1] = out_height;
    info[2] = 4;
    info[3] = is_cmyk ? 1u : 0u;
    return BLXL_JPEG_OK;
}

#endif
