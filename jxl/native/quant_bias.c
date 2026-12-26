// 8-lane dequant bias helper for jxl/vardct/group.blood `dequant_channel`, plus
// the EPF band kernel for jxl/render/epf.blood `epf_step0` / `epf_step12`.
// Dequant bias ported from libjxl/Highway `ApproximateReciprocal` (BSD-3-Clause,
// Copyright (c) the JPEG XL Project Authors): x86 AVX2 uses `_mm256_rcp_ps`,
// AVX-512F uses `_mm512_rcp14_ps`, and the other targets use their Highway
// backend intrinsic.
// EPF ported from jxl-rs `jxl/src/render/stages/epf/{mod,common,epf0,epf1,epf2}.rs`
// (BSD-3-Clause, Copyright (c) the JPEG XL Project Authors). x86-64 dispatches to
// AVX-512F or AVX2+FMA at runtime; other targets use the portable scalar fallback.

#include <stddef.h>
#include <stdint.h>

#if defined(__x86_64__) || defined(_M_X64)
#include <immintrin.h>
#elif defined(__aarch64__)
#include <arm_neon.h>
#if defined(__ARM_FEATURE_SVE)
#include <arm_sve.h>
#endif
#elif defined(__riscv_vector)
#include <riscv_vector.h>
#elif defined(__VSX__) || defined(__PPC_VECTOR__)
#include <altivec.h>
#elif defined(__loongarch_asx)
#include <lasxintrin.h>
#elif defined(__loongarch_sx)
#include <lsxintrin.h>
#endif

// ── EPF band kernel: shared portable scalar path ───────────────────────────
// Bit-exact with the Blood scalar EPF path in jxl/render/epf.blood: same SAD
// term order, FMA contraction points, sequential w_total sum, and true division.

#define BLXL_EPF_MIN_SIGMA (-3.90524291751269967465540850526868f)

static const int blxl_epf_dr[12] = {-2, -1, -1, -1, 0, 0, 0, 0, 1, 1, 1, 2};
static const int blxl_epf_dc[12] = {0, -1, 0, 1, -2, -1, 1, 2, -1, 0, 1, 0};

static inline size_t blxl_epf_mirror(int64_t v, uint64_t s) {
    int64_t ss = (int64_t)s;
    while (v < 0 || v >= ss) {
        v = v < 0 ? -v - 1 : ss * 2 - v - 1;
    }
    return (size_t)v;
}

static inline float blxl_epf_sigma_at(const float *sigma, size_t sigma_len, float sigma_constant,
                                       int is_variable, uint64_t sw, uint64_t sh,
                                       uint64_t x, uint64_t y) {
    if (!is_variable) { return sigma_constant; }
    if ((y >> 3) >= sh || (x >> 3) >= sw) { return 0.0f; }
    const uint64_t idx = (y >> 3) * sw + (x >> 3);
    return idx < sigma_len ? sigma[idx] : 0.0f;
}

static inline float blxl_epf_plus_sad_rows(const float *d, const uint64_t rows[7],
                                             const uint64_t cols[7], int dr, int dc) {
    const uint64_t r0 = rows[dr + 3];
    const uint64_t c0 = cols[dc + 3];
    const float a0 = d[r0 + c0];
    const float au = d[rows[dr + 2] + c0];
    const float al = d[r0 + cols[dc + 2]];
    const float ad = d[rows[dr + 4] + c0];
    const float ar = d[r0 + cols[dc + 4]];
    const float center = d[rows[3] + cols[3]];
    const float cn = d[rows[2] + cols[3]];
    const float cw = d[rows[3] + cols[2]];
    const float cs = d[rows[4] + cols[3]];
    const float ce = d[rows[3] + cols[4]];
    return (((__builtin_fabsf(a0 - center) + __builtin_fabsf(au - cn)) + __builtin_fabsf(al - cw)) + __builtin_fabsf(ad - cs)) + __builtin_fabsf(ar - ce);
}

static inline float blxl_epf_weight_scalar(float s0, float s1, float s2,
                                            float cs0, float cs1, float cs2,
                                            float inv_sigma) {
    const float a = s0 * cs0;
    const float b = __builtin_fmaf(s1, cs1, a);
    const float c = __builtin_fmaf(s2, cs2, b);
    const float v = __builtin_fmaf(c, inv_sigma, 1.0f);
    return v > 0.0f ? v : 0.0f;
}

static inline void blxl_epf_step1_sads_rows(const float *d, const uint64_t rows[7],
                                             const uint64_t cols[7], float out[4]) {
    const float center = d[rows[3] + cols[3]];
    const float left = d[rows[3] + cols[2]];
    const float right = d[rows[3] + cols[4]];
    const float up = d[rows[2] + cols[3]];
    const float down = d[rows[4] + cols[3]];
    const float up_l = d[rows[2] + cols[2]];
    const float up_r = d[rows[2] + cols[4]];
    const float dn_l = d[rows[4] + cols[2]];
    const float dn_r = d[rows[4] + cols[4]];
    const float l2 = d[rows[3] + cols[1]];
    const float r2 = d[rows[3] + cols[5]];
    const float u2 = d[rows[1] + cols[3]];
    const float d2 = d[rows[5] + cols[3]];
    out[0] = (((__builtin_fabsf(u2 - up) + __builtin_fabsf(up_l - left)) + __builtin_fabsf(center - up)) + __builtin_fabsf(up_r - right)) + __builtin_fabsf(center - down);
    out[1] = (((__builtin_fabsf(up_l - up) + __builtin_fabsf(l2 - left)) + __builtin_fabsf(left - center)) + __builtin_fabsf(center - right)) + __builtin_fabsf(dn_l - down);
    out[2] = (((__builtin_fabsf(up_r - up) + __builtin_fabsf(left - center)) + __builtin_fabsf(center - right)) + __builtin_fabsf(r2 - right)) + __builtin_fabsf(dn_r - down);
    out[3] = (((__builtin_fabsf(center - up) + __builtin_fabsf(dn_l - left)) + __builtin_fabsf(center - down)) + __builtin_fabsf(dn_r - right)) + __builtin_fabsf(d2 - down);
}

static inline void blxl_epf_step2_sads_rows(const float *d, const uint64_t rows[7],
                                             const uint64_t cols[7], float out[4]) {
    const float center = d[rows[3] + cols[3]];
    out[0] = __builtin_fabsf(d[rows[2] + cols[3]] - center);
    out[1] = __builtin_fabsf(d[rows[3] + cols[2]] - center);
    out[2] = __builtin_fabsf(d[rows[3] + cols[4]] - center);
    out[3] = __builtin_fabsf(d[rows[4] + cols[3]] - center);
}

// Mirrored row offsets (7 rows, y-3..y+3) and column indices (x-3..x+3) are
// computed once per row / pixel so the border and tail loops do no mirroring
// inside their offset loops.
static inline void blxl_epf_cols(uint64_t x, uint64_t w, uint64_t cols[7]) {
    for (int c = 0; c < 7; ++c) {
        cols[c] = blxl_epf_mirror((int64_t)x + (int64_t)(c - 3), w);
    }
}

static void blxl_epf_step0_scalar_row(
    const float *const src[3], float *const out[3], int nch,
    const float *sigma, size_t sigma_len, float sigma_constant, int is_variable,
    uint64_t sw, uint64_t sh, uint64_t xs0, uint64_t xs1,
    uint64_t y, uint64_t w, uint64_t h, uint64_t y0,
    float cs0, float cs1, float cs2, float sm, float bsm) {
    const uint64_t dst_row_base = (y - y0) * w;
    uint64_t rows[7];
    for (int r = 0; r < 7; ++r) {
        rows[r] = blxl_epf_mirror((int64_t)y + (int64_t)(r - 3), h) * w;
    }
    const int y_border = ((y & 7) == 0) || ((y & 7) == 7);
    const int single = nch == 1;
    for (uint64_t x = xs0; x < xs1; ++x) {
        const float s_val = blxl_epf_sigma_at(sigma, sigma_len, sigma_constant, is_variable, sw, sh, x, y);
        if (s_val < BLXL_EPF_MIN_SIGMA) {
            for (int c = 0; c < nch; ++c) { out[c][dst_row_base + x] = src[c][rows[3] + x]; }
            continue;
        }
        const float sad_mul = (y_border || (x & 7) == 0 || (x & 7) == 7) ? bsm : sm;
        const float inv_sigma = s_val * sad_mul;
        uint64_t cols[7];
        blxl_epf_cols(x, w, cols);
        float weights[12];
        for (int i = 0; i < 12; ++i) {
            const float s0 = blxl_epf_plus_sad_rows(src[0], rows, cols, blxl_epf_dr[i], blxl_epf_dc[i]);
            const float s1 = single ? s0 : blxl_epf_plus_sad_rows(src[1], rows, cols, blxl_epf_dr[i], blxl_epf_dc[i]);
            const float s2 = single ? s0 : blxl_epf_plus_sad_rows(src[2], rows, cols, blxl_epf_dr[i], blxl_epf_dc[i]);
            weights[i] = blxl_epf_weight_scalar(s0, s1, s2, cs0, cs1, cs2, inv_sigma);
        }
        float w_total = 1.0f;
        for (int i = 0; i < 12; ++i) { w_total += weights[i]; }
        const float inv_w = 1.0f / w_total;
        for (int c = 0; c < nch; ++c) {
            const float *d = src[c];
            float acc = d[rows[3] + cols[3]];
            for (int i = 0; i < 12; ++i) {
                acc = __builtin_fmaf(d[rows[blxl_epf_dr[i] + 3] + cols[blxl_epf_dc[i] + 3]], weights[i], acc);
            }
            out[c][dst_row_base + x] = acc * inv_w;
        }
    }
}

static void blxl_epf_step12_scalar_row(
    const float *const src[3], float *const out[3], int nch,
    const float *sigma, size_t sigma_len, float sigma_constant, int is_variable,
    uint64_t sw, uint64_t sh, uint64_t xs0, uint64_t xs1,
    uint64_t y, uint64_t w, uint64_t h, uint64_t y0, int is_step2,
    float cs0, float cs1, float cs2, float sm, float bsm) {
    const uint64_t dst_row_base = (y - y0) * w;
    uint64_t rows[7];
    for (int r = 0; r < 7; ++r) {
        rows[r] = blxl_epf_mirror((int64_t)y + (int64_t)(r - 3), h) * w;
    }
    const int y_border = ((y & 7) == 0) || ((y & 7) == 7);
    const int single = nch == 1;
    for (uint64_t x = xs0; x < xs1; ++x) {
        const float s_val = blxl_epf_sigma_at(sigma, sigma_len, sigma_constant, is_variable, sw, sh, x, y);
        if (s_val < BLXL_EPF_MIN_SIGMA) {
            for (int c = 0; c < nch; ++c) { out[c][dst_row_base + x] = src[c][rows[3] + x]; }
            continue;
        }
        const float sad_mul = (y_border || (x & 7) == 0 || (x & 7) == 7) ? bsm : sm;
        const float inv_sigma = s_val * sad_mul;
        uint64_t cols[7];
        blxl_epf_cols(x, w, cols);
        float sads[3][4];
        for (int c = 0; c < nch; ++c) {
            if (is_step2) {
                blxl_epf_step2_sads_rows(src[c], rows, cols, sads[c]);
            } else {
                blxl_epf_step1_sads_rows(src[c], rows, cols, sads[c]);
            }
        }
        if (single) {
            for (int i = 0; i < 4; ++i) { sads[1][i] = sads[0][i]; sads[2][i] = sads[0][i]; }
        }
        float weights[4];
        for (int i = 0; i < 4; ++i) {
            weights[i] = blxl_epf_weight_scalar(sads[0][i], sads[1][i], sads[2][i], cs0, cs1, cs2, inv_sigma);
        }
        float w_total = 1.0f;
        for (int i = 0; i < 4; ++i) { w_total += weights[i]; }
        const float inv_w = 1.0f / w_total;
        for (int c = 0; c < nch; ++c) {
            const float *d = src[c];
            const float acc0 = d[rows[3] + cols[3]];
            const float acc1 = __builtin_fmaf(d[rows[2] + cols[3]], weights[0], acc0);
            const float acc2 = __builtin_fmaf(d[rows[3] + cols[2]], weights[1], acc1);
            const float acc3 = __builtin_fmaf(d[rows[3] + cols[4]], weights[2], acc2);
            const float acc4 = __builtin_fmaf(d[rows[4] + cols[3]], weights[3], acc3);
            out[c][dst_row_base + x] = acc4 * inv_w;
        }
    }
}

static void blxl_epf_band_scalar(
    const float *const src[3], float *const out[3], int nch,
    const float *sigma, size_t sigma_len, float sigma_constant, int is_variable,
    uint64_t sw, uint64_t sh, uint64_t y0, uint64_t y1, uint64_t w, uint64_t h,
    int step, float cs0, float cs1, float cs2, float sm, float bsm) {
    for (uint64_t y = y0; y < y1; ++y) {
        if (step == 0) {
            blxl_epf_step0_scalar_row(src, out, nch, sigma, sigma_len, sigma_constant, is_variable,
                                       sw, sh, 0, w, y, w, h, y0, cs0, cs1, cs2, sm, bsm);
        } else {
            blxl_epf_step12_scalar_row(src, out, nch, sigma, sigma_len, sigma_constant, is_variable,
                                        sw, sh, 0, w, y, w, h, y0, step == 2, cs0, cs1, cs2, sm, bsm);
        }
    }
}

#if defined(__x86_64__) || defined(_M_X64)

// Highway x86_256-inl.h / x86_512-inl.h: fast reciprocal estimate per vector width.
__attribute__((target("avx2,fma")))
static void blxl_adjust_quant_bias8_avx2(const int32_t *q, float bias_c, float bias_num, float *out) {
    const __m256i qi = _mm256_loadu_si256((const __m256i *)(const void *)q);
    const __m256 qf = _mm256_cvtepi32_ps(qi);
    const __m256i gt = _mm256_cmpgt_epi32(qi, _mm256_set1_epi32(-2));
    const __m256i lt = _mm256_cmpgt_epi32(_mm256_set1_epi32(2), qi);
    const __m256i small = _mm256_and_si256(gt, lt);
    const __m256 rcp = _mm256_rcp_ps(qf);
    const __m256 large = _mm256_fmadd_ps(_mm256_set1_ps(-bias_num), rcp, qf);
    const __m256 smallv = _mm256_mul_ps(qf, _mm256_set1_ps(bias_c));
    const __m256 res = _mm256_blendv_ps(large, smallv, _mm256_castsi256_ps(small));
    _mm256_storeu_ps(out, res);
}

__attribute__((target("avx512f")))
static void blxl_adjust_quant_bias8_avx512(const int32_t *q, float bias_c, float bias_num, float *out) {
    const __mmask16 active = (__mmask16)0xff;
    const __m512i qi = _mm512_maskz_loadu_epi32(active, q);
    const __m512 qf = _mm512_cvtepi32_ps(qi);
    const __mmask16 gt = _mm512_mask_cmpgt_epi32_mask(active, qi, _mm512_set1_epi32(-2));
    const __mmask16 lt = _mm512_mask_cmplt_epi32_mask(active, qi, _mm512_set1_epi32(2));
    const __mmask16 small = gt & lt;
    const __m512 rcp = _mm512_rcp14_ps(qf);
    const __m512 large = _mm512_fmadd_ps(_mm512_set1_ps(-bias_num), rcp, qf);
    const __m512 smallv = _mm512_mul_ps(qf, _mm512_set1_ps(bias_c));
    const __m512 res = _mm512_mask_mov_ps(large, small, smallv);
    _mm512_mask_storeu_ps(out, active, res);
}

// ── EPF band kernel: x86 AVX2+FMA and AVX-512F ────────────────────────────

__attribute__((target("avx2,fma")))
static inline __m256 blxl_epf_abs_avx2(__m256 v) {
    return _mm256_and_ps(v, _mm256_castsi256_ps(_mm256_set1_epi32(0x7fffffff)));
}

__attribute__((target("avx2,fma")))
static inline __m256 blxl_epf_weight_avx2(__m256 s0, __m256 s1, __m256 s2,
                                           __m256 cs0, __m256 cs1, __m256 cs2,
                                           __m256 inv_sigma, __m256 one, __m256 zero) {
    const __m256 a = _mm256_mul_ps(s0, cs0);
    const __m256 b = _mm256_fmadd_ps(s1, cs1, a);
    const __m256 c = _mm256_fmadd_ps(s2, cs2, b);
    const __m256 v = _mm256_fmadd_ps(c, inv_sigma, one);
    return _mm256_max_ps(v, zero);
}

__attribute__((target("avx2,fma")))
static inline void blxl_epf_step1_sads_avx2(const float *d,
                                             uint64_t row_m2, uint64_t row_m1, uint64_t row_0,
                                             uint64_t row_p1, uint64_t row_p2, uint64_t x,
                                             __m256 out[4]) {
    const __m256 center = _mm256_loadu_ps(d + row_0 + x);
    const __m256 left = _mm256_loadu_ps(d + row_0 + x - 1);
    const __m256 right = _mm256_loadu_ps(d + row_0 + x + 1);
    const __m256 up = _mm256_loadu_ps(d + row_m1 + x);
    const __m256 down = _mm256_loadu_ps(d + row_p1 + x);
    const __m256 up_l = _mm256_loadu_ps(d + row_m1 + x - 1);
    const __m256 up_r = _mm256_loadu_ps(d + row_m1 + x + 1);
    const __m256 dn_l = _mm256_loadu_ps(d + row_p1 + x - 1);
    const __m256 dn_r = _mm256_loadu_ps(d + row_p1 + x + 1);
    const __m256 l2 = _mm256_loadu_ps(d + row_0 + x - 2);
    const __m256 r2 = _mm256_loadu_ps(d + row_0 + x + 2);
    const __m256 u2 = _mm256_loadu_ps(d + row_m2 + x);
    const __m256 d2 = _mm256_loadu_ps(d + row_p2 + x);
    __m256 t = blxl_epf_abs_avx2(_mm256_sub_ps(u2, up));
    t = _mm256_add_ps(t, blxl_epf_abs_avx2(_mm256_sub_ps(up_l, left)));
    t = _mm256_add_ps(t, blxl_epf_abs_avx2(_mm256_sub_ps(center, up)));
    t = _mm256_add_ps(t, blxl_epf_abs_avx2(_mm256_sub_ps(up_r, right)));
    out[0] = _mm256_add_ps(t, blxl_epf_abs_avx2(_mm256_sub_ps(center, down)));
    t = blxl_epf_abs_avx2(_mm256_sub_ps(up_l, up));
    t = _mm256_add_ps(t, blxl_epf_abs_avx2(_mm256_sub_ps(l2, left)));
    t = _mm256_add_ps(t, blxl_epf_abs_avx2(_mm256_sub_ps(left, center)));
    t = _mm256_add_ps(t, blxl_epf_abs_avx2(_mm256_sub_ps(center, right)));
    out[1] = _mm256_add_ps(t, blxl_epf_abs_avx2(_mm256_sub_ps(dn_l, down)));
    t = blxl_epf_abs_avx2(_mm256_sub_ps(up_r, up));
    t = _mm256_add_ps(t, blxl_epf_abs_avx2(_mm256_sub_ps(left, center)));
    t = _mm256_add_ps(t, blxl_epf_abs_avx2(_mm256_sub_ps(center, right)));
    t = _mm256_add_ps(t, blxl_epf_abs_avx2(_mm256_sub_ps(r2, right)));
    out[2] = _mm256_add_ps(t, blxl_epf_abs_avx2(_mm256_sub_ps(dn_r, down)));
    t = blxl_epf_abs_avx2(_mm256_sub_ps(center, up));
    t = _mm256_add_ps(t, blxl_epf_abs_avx2(_mm256_sub_ps(dn_l, left)));
    t = _mm256_add_ps(t, blxl_epf_abs_avx2(_mm256_sub_ps(center, down)));
    t = _mm256_add_ps(t, blxl_epf_abs_avx2(_mm256_sub_ps(dn_r, right)));
    out[3] = _mm256_add_ps(t, blxl_epf_abs_avx2(_mm256_sub_ps(d2, down)));
}

__attribute__((target("avx2,fma")))
static inline void blxl_epf_step2_sads_avx2(const float *d,
                                             uint64_t row_m1, uint64_t row_0, uint64_t row_p1,
                                             uint64_t x, __m256 out[4]) {
    const __m256 center = _mm256_loadu_ps(d + row_0 + x);
    out[0] = blxl_epf_abs_avx2(_mm256_sub_ps(_mm256_loadu_ps(d + row_m1 + x), center));
    out[1] = blxl_epf_abs_avx2(_mm256_sub_ps(_mm256_loadu_ps(d + row_0 + x - 1), center));
    out[2] = blxl_epf_abs_avx2(_mm256_sub_ps(_mm256_loadu_ps(d + row_0 + x + 1), center));
    out[3] = blxl_epf_abs_avx2(_mm256_sub_ps(_mm256_loadu_ps(d + row_p1 + x), center));
}

__attribute__((target("avx2,fma")))
static void blxl_epf_step0_band_avx2(
    const float *const src[3], float *const out[3], int nch,
    const float *sigma, size_t sigma_len, float sigma_constant, int is_variable,
    uint64_t sw, uint64_t sh, uint64_t y0, uint64_t y1, uint64_t w, uint64_t h,
    float cs0, float cs1, float cs2, float sm, float bsm) {
    const __m256 vcs0 = _mm256_set1_ps(cs0);
    const __m256 vcs1 = _mm256_set1_ps(cs1);
    const __m256 vcs2 = _mm256_set1_ps(cs2);
    const __m256 vone = _mm256_set1_ps(1.0f);
    const __m256 vzero = _mm256_setzero_ps();
    for (uint64_t y = y0; y < y1; ++y) {
        uint64_t rows[7];
        for (int r = 0; r < 7; ++r) {
            rows[r] = blxl_epf_mirror((int64_t)y + (int64_t)(r - 3), h) * w;
        }
        const uint64_t out_row = (y - y0) * w;
        const int y_border = ((y & 7) == 0) || ((y & 7) == 7);
        uint64_t x = 0;
        if (w >= 19) {
            blxl_epf_step0_scalar_row(src, out, nch, sigma, sigma_len, sigma_constant, is_variable,
                                       sw, sh, 0, 8, y, w, h, y0, cs0, cs1, cs2, sm, bsm);
            x = 8;
            while (x + 11 <= w) {
                const float s_val = blxl_epf_sigma_at(sigma, sigma_len, sigma_constant, is_variable, sw, sh, x, y);
                if (s_val >= BLXL_EPF_MIN_SIGMA) {
                    const __m256 inv_sigma = y_border
                        ? _mm256_set1_ps(s_val * bsm)
                        : _mm256_set_ps(s_val * bsm, s_val * sm, s_val * sm, s_val * sm,
                                         s_val * sm, s_val * sm, s_val * sm, s_val * bsm);
                    __m256 sad[3][12];
                    const int chans = nch > 1 ? 3 : 1;
                    for (int ch = 0; ch < chans; ++ch) {
                        const float *d = src[ch];
                        const __m256 c0 = _mm256_loadu_ps(d + rows[3] + x);
                        const __m256 cn = _mm256_loadu_ps(d + rows[2] + x);
                        const __m256 cw = _mm256_loadu_ps(d + rows[3] + x - 1);
                        const __m256 cs = _mm256_loadu_ps(d + rows[4] + x);
                        const __m256 ce = _mm256_loadu_ps(d + rows[3] + x + 1);
#pragma clang loop unroll(full)
                        for (int i = 0; i < 12; ++i) {
                            const int r0 = blxl_epf_dr[i] + 3;
                            const uint64_t col = (uint64_t)((int64_t)x + blxl_epf_dc[i]);
                            const float *a0 = d + rows[r0] + col;
                            const float *au = d + rows[r0 - 1] + col;
                            const float *ad = d + rows[r0 + 1] + col;
                            __m256 t = blxl_epf_abs_avx2(_mm256_sub_ps(_mm256_loadu_ps(a0), c0));
                            t = _mm256_add_ps(t, blxl_epf_abs_avx2(_mm256_sub_ps(_mm256_loadu_ps(au), cn)));
                            t = _mm256_add_ps(t, blxl_epf_abs_avx2(_mm256_sub_ps(_mm256_loadu_ps(a0 - 1), cw)));
                            t = _mm256_add_ps(t, blxl_epf_abs_avx2(_mm256_sub_ps(_mm256_loadu_ps(ad), cs)));
                            t = _mm256_add_ps(t, blxl_epf_abs_avx2(_mm256_sub_ps(_mm256_loadu_ps(a0 + 1), ce)));
                            sad[ch][i] = t;
                        }
                    }
                    if (nch == 1) {
                        for (int i = 0; i < 12; ++i) {
                            sad[1][i] = sad[0][i];
                            sad[2][i] = sad[0][i];
                        }
                    }
                    __m256 acc0 = _mm256_loadu_ps(src[0] + rows[3] + x);
                    __m256 acc1 = nch > 1 ? _mm256_loadu_ps(src[1] + rows[3] + x) : vzero;
                    __m256 acc2 = nch > 1 ? _mm256_loadu_ps(src[2] + rows[3] + x) : vzero;
                    __m256 w_total = vone;
#pragma clang loop unroll(full)
                    for (int i = 0; i < 12; ++i) {
                        const __m256 wt = blxl_epf_weight_avx2(sad[0][i], sad[1][i], sad[2][i], vcs0, vcs1, vcs2, inv_sigma, vone, vzero);
                        w_total = _mm256_add_ps(w_total, wt);
                        const int r0 = blxl_epf_dr[i] + 3;
                        const uint64_t col = (uint64_t)((int64_t)x + blxl_epf_dc[i]);
                        acc0 = _mm256_fmadd_ps(_mm256_loadu_ps(src[0] + rows[r0] + col), wt, acc0);
                        if (nch > 1) {
                            acc1 = _mm256_fmadd_ps(_mm256_loadu_ps(src[1] + rows[r0] + col), wt, acc1);
                            acc2 = _mm256_fmadd_ps(_mm256_loadu_ps(src[2] + rows[r0] + col), wt, acc2);
                        }
                    }
                    const __m256 inv_w = _mm256_div_ps(vone, w_total);
                    _mm256_storeu_ps(out[0] + out_row + x, _mm256_mul_ps(acc0, inv_w));
                    if (nch > 1) {
                        _mm256_storeu_ps(out[1] + out_row + x, _mm256_mul_ps(acc1, inv_w));
                        _mm256_storeu_ps(out[2] + out_row + x, _mm256_mul_ps(acc2, inv_w));
                    }
                } else {
                    _mm256_storeu_ps(out[0] + out_row + x, _mm256_loadu_ps(src[0] + rows[3] + x));
                    if (nch > 1) {
                        _mm256_storeu_ps(out[1] + out_row + x, _mm256_loadu_ps(src[1] + rows[3] + x));
                        _mm256_storeu_ps(out[2] + out_row + x, _mm256_loadu_ps(src[2] + rows[3] + x));
                    }
                }
                x += 8;
            }
        }
        blxl_epf_step0_scalar_row(src, out, nch, sigma, sigma_len, sigma_constant, is_variable,
                                   sw, sh, x, w, y, w, h, y0, cs0, cs1, cs2, sm, bsm);
    }
}

__attribute__((target("avx2,fma")))
static void blxl_epf_step12_band_avx2(
    const float *const src[3], float *const out[3], int nch,
    const float *sigma, size_t sigma_len, float sigma_constant, int is_variable,
    uint64_t sw, uint64_t sh, uint64_t y0, uint64_t y1, uint64_t w, uint64_t h,
    int is_step2, float cs0, float cs1, float cs2, float sm, float bsm) {
    const __m256 vcs0 = _mm256_set1_ps(cs0);
    const __m256 vcs1 = _mm256_set1_ps(cs1);
    const __m256 vcs2 = _mm256_set1_ps(cs2);
    const __m256 vone = _mm256_set1_ps(1.0f);
    const __m256 vzero = _mm256_setzero_ps();
    for (uint64_t y = y0; y < y1; ++y) {
        const uint64_t row_0 = y * w;
        const uint64_t row_m1 = blxl_epf_mirror((int64_t)y - 1, h) * w;
        const uint64_t row_p1 = blxl_epf_mirror((int64_t)y + 1, h) * w;
        const uint64_t row_m2 = blxl_epf_mirror((int64_t)y - 2, h) * w;
        const uint64_t row_p2 = blxl_epf_mirror((int64_t)y + 2, h) * w;
        const uint64_t out_row = (y - y0) * w;
        const int y_border = ((y & 7) == 0) || ((y & 7) == 7);
        const int rows_ok = is_step2 ? (y >= 1 && y + 2 <= h) : (y >= 2 && y + 3 <= h);
        uint64_t x = 0;
        if (rows_ok && w >= 18) {
            blxl_epf_step12_scalar_row(src, out, nch, sigma, sigma_len, sigma_constant, is_variable,
                                        sw, sh, 0, 8, y, w, h, y0, is_step2, cs0, cs1, cs2, sm, bsm);
            x = 8;
            while (x + 10 <= w) {
                const float s_val = blxl_epf_sigma_at(sigma, sigma_len, sigma_constant, is_variable, sw, sh, x, y);
                if (s_val >= BLXL_EPF_MIN_SIGMA) {
                    const __m256 inv_sigma = y_border
                        ? _mm256_set1_ps(s_val * bsm)
                        : _mm256_set_ps(s_val * bsm, s_val * sm, s_val * sm, s_val * sm,
                                         s_val * sm, s_val * sm, s_val * sm, s_val * bsm);
                    __m256 sads[3][4];
                    for (int c = 0; c < nch; ++c) {
                        if (is_step2) {
                            blxl_epf_step2_sads_avx2(src[c], row_m1, row_0, row_p1, x, sads[c]);
                        } else {
                            blxl_epf_step1_sads_avx2(src[c], row_m2, row_m1, row_0, row_p1, row_p2, x, sads[c]);
                        }
                    }
                    if (nch == 1) {
                        for (int i = 0; i < 4; ++i) {
                            sads[1][i] = sads[0][i];
                            sads[2][i] = sads[0][i];
                        }
                    }
                    __m256 acc0 = _mm256_loadu_ps(src[0] + row_0 + x);
                    __m256 acc1 = nch > 1 ? _mm256_loadu_ps(src[1] + row_0 + x) : vzero;
                    __m256 acc2 = nch > 1 ? _mm256_loadu_ps(src[2] + row_0 + x) : vzero;
                    __m256 w_total = vone;
                    for (int i = 0; i < 4; ++i) {
                        const __m256 wt = blxl_epf_weight_avx2(
                            sads[0][i], sads[1][i], sads[2][i], vcs0, vcs1, vcs2, inv_sigma, vone, vzero);
                        w_total = _mm256_add_ps(w_total, wt);
                        const uint64_t nbr_row = i == 0 ? row_m1 : (i == 3 ? row_p1 : row_0);
                        const uint64_t nbr_col = i == 1 ? x - 1 : (i == 2 ? x + 1 : x);
                        acc0 = _mm256_fmadd_ps(_mm256_loadu_ps(src[0] + nbr_row + nbr_col), wt, acc0);
                        if (nch > 1) {
                            acc1 = _mm256_fmadd_ps(_mm256_loadu_ps(src[1] + nbr_row + nbr_col), wt, acc1);
                            acc2 = _mm256_fmadd_ps(_mm256_loadu_ps(src[2] + nbr_row + nbr_col), wt, acc2);
                        }
                    }
                    const __m256 inv_w = _mm256_div_ps(vone, w_total);
                    _mm256_storeu_ps(out[0] + out_row + x, _mm256_mul_ps(acc0, inv_w));
                    if (nch > 1) {
                        _mm256_storeu_ps(out[1] + out_row + x, _mm256_mul_ps(acc1, inv_w));
                        _mm256_storeu_ps(out[2] + out_row + x, _mm256_mul_ps(acc2, inv_w));
                    }
                } else {
                    _mm256_storeu_ps(out[0] + out_row + x, _mm256_loadu_ps(src[0] + row_0 + x));
                    if (nch > 1) {
                        _mm256_storeu_ps(out[1] + out_row + x, _mm256_loadu_ps(src[1] + row_0 + x));
                        _mm256_storeu_ps(out[2] + out_row + x, _mm256_loadu_ps(src[2] + row_0 + x));
                    }
                }
                x += 8;
            }
        }
        blxl_epf_step12_scalar_row(src, out, nch, sigma, sigma_len, sigma_constant, is_variable,
                                    sw, sh, x, w, y, w, h, y0, is_step2, cs0, cs1, cs2, sm, bsm);
    }
}

// ── EPF band kernel: x86 AVX-512F ─────────────────────────────────────────

__attribute__((target("avx512f")))
static inline __m512 blxl_epf_abs_avx512(__m512 v) {
    return _mm512_castsi512_ps(_mm512_and_si512(_mm512_castps_si512(v), _mm512_set1_epi32(0x7fffffff)));
}

__attribute__((target("avx512f")))
static inline __m512 blxl_epf_load_avx512(const float *p) {
    return _mm512_maskz_loadu_ps((__mmask16)0xff, p);
}

__attribute__((target("avx512f")))
static inline void blxl_epf_store_avx512(float *p, __m512 v) {
    _mm512_mask_storeu_ps(p, (__mmask16)0xff, v);
}

__attribute__((target("avx512f")))
static inline __m512 blxl_epf_weight_avx512(__m512 s0, __m512 s1, __m512 s2,
                                             __m512 cs0, __m512 cs1, __m512 cs2,
                                             __m512 inv_sigma, __m512 one, __m512 zero) {
    const __m512 a = _mm512_mul_ps(s0, cs0);
    const __m512 b = _mm512_fmadd_ps(s1, cs1, a);
    const __m512 c = _mm512_fmadd_ps(s2, cs2, b);
    const __m512 v = _mm512_fmadd_ps(c, inv_sigma, one);
    return _mm512_max_ps(v, zero);
}

__attribute__((target("avx512f")))
static inline void blxl_epf_step1_sads_avx512(const float *d,
                                               uint64_t row_m2, uint64_t row_m1, uint64_t row_0,
                                               uint64_t row_p1, uint64_t row_p2, uint64_t x,
                                               __m512 out[4]) {
    const __m512 center = blxl_epf_load_avx512(d + row_0 + x);
    const __m512 left = blxl_epf_load_avx512(d + row_0 + x - 1);
    const __m512 right = blxl_epf_load_avx512(d + row_0 + x + 1);
    const __m512 up = blxl_epf_load_avx512(d + row_m1 + x);
    const __m512 down = blxl_epf_load_avx512(d + row_p1 + x);
    const __m512 up_l = blxl_epf_load_avx512(d + row_m1 + x - 1);
    const __m512 up_r = blxl_epf_load_avx512(d + row_m1 + x + 1);
    const __m512 dn_l = blxl_epf_load_avx512(d + row_p1 + x - 1);
    const __m512 dn_r = blxl_epf_load_avx512(d + row_p1 + x + 1);
    const __m512 l2 = blxl_epf_load_avx512(d + row_0 + x - 2);
    const __m512 r2 = blxl_epf_load_avx512(d + row_0 + x + 2);
    const __m512 u2 = blxl_epf_load_avx512(d + row_m2 + x);
    const __m512 d2 = blxl_epf_load_avx512(d + row_p2 + x);
    __m512 t = blxl_epf_abs_avx512(_mm512_sub_ps(u2, up));
    t = _mm512_add_ps(t, blxl_epf_abs_avx512(_mm512_sub_ps(up_l, left)));
    t = _mm512_add_ps(t, blxl_epf_abs_avx512(_mm512_sub_ps(center, up)));
    t = _mm512_add_ps(t, blxl_epf_abs_avx512(_mm512_sub_ps(up_r, right)));
    out[0] = _mm512_add_ps(t, blxl_epf_abs_avx512(_mm512_sub_ps(center, down)));
    t = blxl_epf_abs_avx512(_mm512_sub_ps(up_l, up));
    t = _mm512_add_ps(t, blxl_epf_abs_avx512(_mm512_sub_ps(l2, left)));
    t = _mm512_add_ps(t, blxl_epf_abs_avx512(_mm512_sub_ps(left, center)));
    t = _mm512_add_ps(t, blxl_epf_abs_avx512(_mm512_sub_ps(center, right)));
    out[1] = _mm512_add_ps(t, blxl_epf_abs_avx512(_mm512_sub_ps(dn_l, down)));
    t = blxl_epf_abs_avx512(_mm512_sub_ps(up_r, up));
    t = _mm512_add_ps(t, blxl_epf_abs_avx512(_mm512_sub_ps(left, center)));
    t = _mm512_add_ps(t, blxl_epf_abs_avx512(_mm512_sub_ps(center, right)));
    t = _mm512_add_ps(t, blxl_epf_abs_avx512(_mm512_sub_ps(r2, right)));
    out[2] = _mm512_add_ps(t, blxl_epf_abs_avx512(_mm512_sub_ps(dn_r, down)));
    t = blxl_epf_abs_avx512(_mm512_sub_ps(center, up));
    t = _mm512_add_ps(t, blxl_epf_abs_avx512(_mm512_sub_ps(dn_l, left)));
    t = _mm512_add_ps(t, blxl_epf_abs_avx512(_mm512_sub_ps(center, down)));
    t = _mm512_add_ps(t, blxl_epf_abs_avx512(_mm512_sub_ps(dn_r, right)));
    out[3] = _mm512_add_ps(t, blxl_epf_abs_avx512(_mm512_sub_ps(d2, down)));
}

__attribute__((target("avx512f")))
static inline void blxl_epf_step2_sads_avx512(const float *d,
                                               uint64_t row_m1, uint64_t row_0, uint64_t row_p1,
                                               uint64_t x, __m512 out[4]) {
    const __m512 center = blxl_epf_load_avx512(d + row_0 + x);
    out[0] = blxl_epf_abs_avx512(_mm512_sub_ps(blxl_epf_load_avx512(d + row_m1 + x), center));
    out[1] = blxl_epf_abs_avx512(_mm512_sub_ps(blxl_epf_load_avx512(d + row_0 + x - 1), center));
    out[2] = blxl_epf_abs_avx512(_mm512_sub_ps(blxl_epf_load_avx512(d + row_0 + x + 1), center));
    out[3] = blxl_epf_abs_avx512(_mm512_sub_ps(blxl_epf_load_avx512(d + row_p1 + x), center));
}

__attribute__((target("avx512f")))
static void blxl_epf_step0_band_avx512(
    const float *const src[3], float *const out[3], int nch,
    const float *sigma, size_t sigma_len, float sigma_constant, int is_variable,
    uint64_t sw, uint64_t sh, uint64_t y0, uint64_t y1, uint64_t w, uint64_t h,
    float cs0, float cs1, float cs2, float sm, float bsm) {
    const __m512 vcs0 = _mm512_set1_ps(cs0);
    const __m512 vcs1 = _mm512_set1_ps(cs1);
    const __m512 vcs2 = _mm512_set1_ps(cs2);
    const __m512 vone = _mm512_set1_ps(1.0f);
    const __m512 vzero = _mm512_setzero_ps();
    for (uint64_t y = y0; y < y1; ++y) {
        uint64_t rows[7];
        for (int r = 0; r < 7; ++r) {
            rows[r] = blxl_epf_mirror((int64_t)y + (int64_t)(r - 3), h) * w;
        }
        const uint64_t out_row = (y - y0) * w;
        const int y_border = ((y & 7) == 0) || ((y & 7) == 7);
        uint64_t x = 0;
        if (w >= 19) {
            blxl_epf_step0_scalar_row(src, out, nch, sigma, sigma_len, sigma_constant, is_variable,
                                       sw, sh, 0, 8, y, w, h, y0, cs0, cs1, cs2, sm, bsm);
            x = 8;
            while (x + 11 <= w) {
                const float s_val = blxl_epf_sigma_at(sigma, sigma_len, sigma_constant, is_variable, sw, sh, x, y);
                if (s_val >= BLXL_EPF_MIN_SIGMA) {
                    const __m512 inv_sigma = y_border
                        ? _mm512_set1_ps(s_val * bsm)
                        : _mm512_set_ps(0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f,
                                         s_val * bsm, s_val * sm, s_val * sm, s_val * sm,
                                         s_val * sm, s_val * sm, s_val * sm, s_val * bsm);
                    __m512 sad[3][12];
                    const int chans = nch > 1 ? 3 : 1;
                    for (int ch = 0; ch < chans; ++ch) {
                        const float *d = src[ch];
                        const __m512 c0 = blxl_epf_load_avx512(d + rows[3] + x);
                        const __m512 cn = blxl_epf_load_avx512(d + rows[2] + x);
                        const __m512 cw = blxl_epf_load_avx512(d + rows[3] + x - 1);
                        const __m512 cs = blxl_epf_load_avx512(d + rows[4] + x);
                        const __m512 ce = blxl_epf_load_avx512(d + rows[3] + x + 1);
#pragma clang loop unroll(full)
                        for (int i = 0; i < 12; ++i) {
                            const int r0 = blxl_epf_dr[i] + 3;
                            const uint64_t col = (uint64_t)((int64_t)x + blxl_epf_dc[i]);
                            const float *a0 = d + rows[r0] + col;
                            const float *au = d + rows[r0 - 1] + col;
                            const float *ad = d + rows[r0 + 1] + col;
                            __m512 t = blxl_epf_abs_avx512(_mm512_sub_ps(blxl_epf_load_avx512(a0), c0));
                            t = _mm512_add_ps(t, blxl_epf_abs_avx512(_mm512_sub_ps(blxl_epf_load_avx512(au), cn)));
                            t = _mm512_add_ps(t, blxl_epf_abs_avx512(_mm512_sub_ps(blxl_epf_load_avx512(a0 - 1), cw)));
                            t = _mm512_add_ps(t, blxl_epf_abs_avx512(_mm512_sub_ps(blxl_epf_load_avx512(ad), cs)));
                            t = _mm512_add_ps(t, blxl_epf_abs_avx512(_mm512_sub_ps(blxl_epf_load_avx512(a0 + 1), ce)));
                            sad[ch][i] = t;
                        }
                    }
                    if (nch == 1) {
                        for (int i = 0; i < 12; ++i) {
                            sad[1][i] = sad[0][i];
                            sad[2][i] = sad[0][i];
                        }
                    }
                    __m512 acc0 = blxl_epf_load_avx512(src[0] + rows[3] + x);
                    __m512 acc1 = nch > 1 ? blxl_epf_load_avx512(src[1] + rows[3] + x) : vzero;
                    __m512 acc2 = nch > 1 ? blxl_epf_load_avx512(src[2] + rows[3] + x) : vzero;
                    __m512 w_total = vone;
#pragma clang loop unroll(full)
                    for (int i = 0; i < 12; ++i) {
                        const __m512 wt = blxl_epf_weight_avx512(sad[0][i], sad[1][i], sad[2][i], vcs0, vcs1, vcs2, inv_sigma, vone, vzero);
                        w_total = _mm512_add_ps(w_total, wt);
                        const int r0 = blxl_epf_dr[i] + 3;
                        const uint64_t col = (uint64_t)((int64_t)x + blxl_epf_dc[i]);
                        acc0 = _mm512_fmadd_ps(blxl_epf_load_avx512(src[0] + rows[r0] + col), wt, acc0);
                        if (nch > 1) {
                            acc1 = _mm512_fmadd_ps(blxl_epf_load_avx512(src[1] + rows[r0] + col), wt, acc1);
                            acc2 = _mm512_fmadd_ps(blxl_epf_load_avx512(src[2] + rows[r0] + col), wt, acc2);
                        }
                    }
                    const __m512 inv_w = _mm512_div_ps(vone, w_total);
                    blxl_epf_store_avx512(out[0] + out_row + x, _mm512_mul_ps(acc0, inv_w));
                    if (nch > 1) {
                        blxl_epf_store_avx512(out[1] + out_row + x, _mm512_mul_ps(acc1, inv_w));
                        blxl_epf_store_avx512(out[2] + out_row + x, _mm512_mul_ps(acc2, inv_w));
                    }
                } else {
                    blxl_epf_store_avx512(out[0] + out_row + x, blxl_epf_load_avx512(src[0] + rows[3] + x));
                    if (nch > 1) {
                        blxl_epf_store_avx512(out[1] + out_row + x, blxl_epf_load_avx512(src[1] + rows[3] + x));
                        blxl_epf_store_avx512(out[2] + out_row + x, blxl_epf_load_avx512(src[2] + rows[3] + x));
                    }
                }
                x += 8;
            }
        }
        blxl_epf_step0_scalar_row(src, out, nch, sigma, sigma_len, sigma_constant, is_variable,
                                   sw, sh, x, w, y, w, h, y0, cs0, cs1, cs2, sm, bsm);
    }
}

__attribute__((target("avx512f")))
static void blxl_epf_step12_band_avx512(
    const float *const src[3], float *const out[3], int nch,
    const float *sigma, size_t sigma_len, float sigma_constant, int is_variable,
    uint64_t sw, uint64_t sh, uint64_t y0, uint64_t y1, uint64_t w, uint64_t h,
    int is_step2, float cs0, float cs1, float cs2, float sm, float bsm) {
    const __m512 vcs0 = _mm512_set1_ps(cs0);
    const __m512 vcs1 = _mm512_set1_ps(cs1);
    const __m512 vcs2 = _mm512_set1_ps(cs2);
    const __m512 vone = _mm512_set1_ps(1.0f);
    const __m512 vzero = _mm512_setzero_ps();
    for (uint64_t y = y0; y < y1; ++y) {
        const uint64_t row_0 = y * w;
        const uint64_t row_m1 = blxl_epf_mirror((int64_t)y - 1, h) * w;
        const uint64_t row_p1 = blxl_epf_mirror((int64_t)y + 1, h) * w;
        const uint64_t row_m2 = blxl_epf_mirror((int64_t)y - 2, h) * w;
        const uint64_t row_p2 = blxl_epf_mirror((int64_t)y + 2, h) * w;
        const uint64_t out_row = (y - y0) * w;
        const int y_border = ((y & 7) == 0) || ((y & 7) == 7);
        const int rows_ok = is_step2 ? (y >= 1 && y + 2 <= h) : (y >= 2 && y + 3 <= h);
        uint64_t x = 0;
        if (rows_ok && w >= 18) {
            blxl_epf_step12_scalar_row(src, out, nch, sigma, sigma_len, sigma_constant, is_variable,
                                        sw, sh, 0, 8, y, w, h, y0, is_step2, cs0, cs1, cs2, sm, bsm);
            x = 8;
            while (x + 10 <= w) {
                const float s_val = blxl_epf_sigma_at(sigma, sigma_len, sigma_constant, is_variable, sw, sh, x, y);
                if (s_val >= BLXL_EPF_MIN_SIGMA) {
                    const __m512 inv_sigma = y_border
                        ? _mm512_set1_ps(s_val * bsm)
                        : _mm512_set_ps(0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f,
                                         s_val * bsm, s_val * sm, s_val * sm, s_val * sm,
                                         s_val * sm, s_val * sm, s_val * sm, s_val * bsm);
                    __m512 sads[3][4];
                    for (int c = 0; c < nch; ++c) {
                        if (is_step2) {
                            blxl_epf_step2_sads_avx512(src[c], row_m1, row_0, row_p1, x, sads[c]);
                        } else {
                            blxl_epf_step1_sads_avx512(src[c], row_m2, row_m1, row_0, row_p1, row_p2, x, sads[c]);
                        }
                    }
                    if (nch == 1) {
                        for (int i = 0; i < 4; ++i) {
                            sads[1][i] = sads[0][i];
                            sads[2][i] = sads[0][i];
                        }
                    }
                    __m512 acc0 = blxl_epf_load_avx512(src[0] + row_0 + x);
                    __m512 acc1 = nch > 1 ? blxl_epf_load_avx512(src[1] + row_0 + x) : vzero;
                    __m512 acc2 = nch > 1 ? blxl_epf_load_avx512(src[2] + row_0 + x) : vzero;
                    __m512 w_total = vone;
                    for (int i = 0; i < 4; ++i) {
                        const __m512 wt = blxl_epf_weight_avx512(
                            sads[0][i], sads[1][i], sads[2][i], vcs0, vcs1, vcs2, inv_sigma, vone, vzero);
                        w_total = _mm512_add_ps(w_total, wt);
                        const uint64_t nbr_row = i == 0 ? row_m1 : (i == 3 ? row_p1 : row_0);
                        const uint64_t nbr_col = i == 1 ? x - 1 : (i == 2 ? x + 1 : x);
                        acc0 = _mm512_fmadd_ps(blxl_epf_load_avx512(src[0] + nbr_row + nbr_col), wt, acc0);
                        if (nch > 1) {
                            acc1 = _mm512_fmadd_ps(blxl_epf_load_avx512(src[1] + nbr_row + nbr_col), wt, acc1);
                            acc2 = _mm512_fmadd_ps(blxl_epf_load_avx512(src[2] + nbr_row + nbr_col), wt, acc2);
                        }
                    }
                    const __m512 inv_w = _mm512_div_ps(vone, w_total);
                    blxl_epf_store_avx512(out[0] + out_row + x, _mm512_mul_ps(acc0, inv_w));
                    if (nch > 1) {
                        blxl_epf_store_avx512(out[1] + out_row + x, _mm512_mul_ps(acc1, inv_w));
                        blxl_epf_store_avx512(out[2] + out_row + x, _mm512_mul_ps(acc2, inv_w));
                    }
                } else {
                    blxl_epf_store_avx512(out[0] + out_row + x, blxl_epf_load_avx512(src[0] + row_0 + x));
                    if (nch > 1) {
                        blxl_epf_store_avx512(out[1] + out_row + x, blxl_epf_load_avx512(src[1] + row_0 + x));
                        blxl_epf_store_avx512(out[2] + out_row + x, blxl_epf_load_avx512(src[2] + row_0 + x));
                    }
                }
                x += 8;
            }
        }
        blxl_epf_step12_scalar_row(src, out, nch, sigma, sigma_len, sigma_constant, is_variable,
                                    sw, sh, x, w, y, w, h, y0, is_step2, cs0, cs1, cs2, sm, bsm);
    }
}

void blxl_adjust_quant_bias8(const int32_t *q, size_t q_len, float bias_c, float bias_num, float *out, size_t out_len) {
    (void)q_len;
    (void)out_len;
    if (__builtin_cpu_supports("avx512f")) {
        blxl_adjust_quant_bias8_avx512(q, bias_c, bias_num, out);
    } else {
        blxl_adjust_quant_bias8_avx2(q, bias_c, bias_num, out);
    }
}

int blxl_quant_bias_platform(void) {
    return __builtin_cpu_supports("avx512f") ? 2 : 1;
}

#else

static void blxl_rcp8(const float in[8], float out[8]) {
#if defined(__aarch64__)
#if defined(__ARM_FEATURE_SVE)
    const uint64_t lanes = svcntw();
    for (uint64_t off = 0; off < 8; off += lanes) {
        const svbool_t pg = svwhilelt_b32_u64(off, 8);
        const svfloat32_t x = svld1_f32(pg, in + off);
        svst1_f32(pg, out + off, svrecpe_f32(x));
    }
#else
    vst1q_f32(out, vrecpeq_f32(vld1q_f32(in)));
    vst1q_f32(out + 4, vrecpeq_f32(vld1q_f32(in + 4)));
#endif
#elif defined(__wasm__)
    for (int i = 0; i < 8; ++i) { out[i] = 1.0f / in[i]; }
#elif defined(__riscv_vector)
    uint64_t off = 0;
    while (off < 8) {
        const size_t vl = __riscv_vsetvl_e32m1((size_t)(8 - off));
        const vfloat32m1_t x = __riscv_vle32_v_f32m1(in + off, vl);
        const vfloat32m1_t r = __riscv_vfrec7_v_f32m1(x, vl);
        __riscv_vse32_v_f32m1(out + off, r, vl);
        off += (uint64_t)vl;
    }
#elif defined(__VSX__) || defined(__PPC_VECTOR__)
    const vector float x0 = vec_xl(0, in);
    const vector float x1 = vec_xl(0, in + 4);
    vec_xst(vec_re(x0), 0, out);
    vec_xst(vec_re(x1), 0, out + 4);
#elif defined(__loongarch_asx)
    const __m256 x = (__m256)__lasx_xvld(in, 0);
    __lasx_xvst(__lasx_xvfrecip_s(x), out, 0);
#elif defined(__loongarch_sx)
    const __m128 x0 = (__m128)__lsx_vld(in, 0);
    const __m128 x1 = (__m128)__lsx_vld(in, 16);
    __lsx_vst(__lsx_vfrecip_s(x0), out, 0);
    __lsx_vst(__lsx_vfrecip_s(x1), out, 16);
#else
    for (int i = 0; i < 8; ++i) { out[i] = 1.0f / in[i]; }
#endif
}

void blxl_adjust_quant_bias8(const int32_t *q, size_t q_len, float bias_c, float bias_num, float *out, size_t out_len) {
    (void)q_len;
    (void)out_len;
    float qf[8];
    float rcp[8];
    for (int i = 0; i < 8; ++i) { qf[i] = (float)q[i]; }
    blxl_rcp8(qf, rcp);
    for (int i = 0; i < 8; ++i) {
        if (q[i] > -2 && q[i] < 2) {
            out[i] = qf[i] * bias_c;
        } else {
            out[i] = __builtin_fmaf(-bias_num, rcp[i], qf[i]);
        }
    }
}

int blxl_quant_bias_platform(void) {
#if defined(__aarch64__)
#if defined(__ARM_FEATURE_SVE)
    return 4;
#else
    return 3;
#endif
#elif defined(__wasm__)
    return 5;
#elif defined(__riscv_vector)
    return 6;
#elif defined(__VSX__) || defined(__PPC_VECTOR__)
    return 7;
#elif defined(__loongarch_asx)
    return 9;
#elif defined(__loongarch_sx)
    return 8;
#else
    return 0;
#endif
}

#endif

void blxl_epf_band(
    const float *src0, size_t src0_len,
    const float *src1, size_t src1_len,
    const float *src2, size_t src2_len,
    float *out0, size_t out0_len,
    float *out1, size_t out1_len,
    float *out2, size_t out2_len,
    const float *sigma, size_t sigma_len,
    float sigma_constant, int32_t is_variable, uint64_t sw, uint64_t sh,
    uint64_t y0, uint64_t y1, uint64_t w, uint64_t h, int32_t step, int32_t nch,
    float cs0, float cs1, float cs2, float sm, float bsm) {
    (void)src0_len;
    (void)src1_len;
    (void)src2_len;
    (void)out0_len;
    (void)out1_len;
    (void)out2_len;
    if (nch != 1 && nch != 3) { return; }
    if (w == 0 || h == 0 || y0 >= y1) { return; }
    if (src0 == NULL || out0 == NULL) { return; }
    if (nch == 3 && (src1 == NULL || src2 == NULL || out1 == NULL || out2 == NULL)) { return; }
    const float *src[3] = {src0, nch > 1 ? src1 : src0, nch > 1 ? src2 : src0};
    float *out[3] = {out0, nch > 1 ? out1 : out0, nch > 1 ? out2 : out0};
#if defined(__x86_64__) || defined(_M_X64)
    if (__builtin_cpu_supports("avx512f")) {
        if (step == 0) {
            blxl_epf_step0_band_avx512(src, out, nch, sigma, sigma_len, sigma_constant, is_variable,
                                        sw, sh, y0, y1, w, h, cs0, cs1, cs2, sm, bsm);
        } else {
            blxl_epf_step12_band_avx512(src, out, nch, sigma, sigma_len, sigma_constant, is_variable,
                                         sw, sh, y0, y1, w, h, step == 2, cs0, cs1, cs2, sm, bsm);
        }
    } else if (__builtin_cpu_supports("avx2") && __builtin_cpu_supports("fma")) {
        if (step == 0) {
            blxl_epf_step0_band_avx2(src, out, nch, sigma, sigma_len, sigma_constant, is_variable,
                                      sw, sh, y0, y1, w, h, cs0, cs1, cs2, sm, bsm);
        } else {
            blxl_epf_step12_band_avx2(src, out, nch, sigma, sigma_len, sigma_constant, is_variable,
                                       sw, sh, y0, y1, w, h, step == 2, cs0, cs1, cs2, sm, bsm);
        }
    } else {
        blxl_epf_band_scalar(src, out, nch, sigma, sigma_len, sigma_constant, is_variable,
                              sw, sh, y0, y1, w, h, step, cs0, cs1, cs2, sm, bsm);
    }
#else
    blxl_epf_band_scalar(src, out, nch, sigma, sigma_len, sigma_constant, is_variable,
                          sw, sh, y0, y1, w, h, step, cs0, cs1, cs2, sm, bsm);
#endif
}
