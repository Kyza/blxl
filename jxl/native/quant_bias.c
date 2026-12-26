// 8-lane dequant bias helper for jxl/vardct/group.blood `dequant_channel`.
// Ported from libjxl/Highway `ApproximateReciprocal` (BSD-3-Clause, Copyright (c)
// the JPEG XL Project Authors): x86 AVX2 uses `_mm256_rcp_ps`, AVX-512F uses
// `_mm512_rcp14_ps`, and the other targets use their Highway backend intrinsic.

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

// Gaborish 3x3 filter kernels for jxl/render/gaborish.blood.
// Ported from jxl-rs `jxl/src/render/stages/gaborish.rs` (BSD-3-Clause, Copyright (c)
// the JPEG XL Project Authors).

static size_t blxl_gaborish_mirror(int64_t v, size_t s) {
    const int64_t ss = (int64_t)s;
    while (v < 0 || v >= ss) {
        if (v < 0) { v = -v - 1; } else { v = ss * 2 - v - 1; }
    }
    return (size_t)v;
}

static float blxl_gaborish_pixel(const float *up, const float *mid, const float *dn,
                                  size_t x, size_t width, float w0, float w1, float w2) {
    const size_t x_l = blxl_gaborish_mirror((int64_t)x - 1, width);
    const size_t x_r = blxl_gaborish_mirror((int64_t)x + 1, width);
    const float p00 = up[x_l];
    const float p01 = up[x];
    const float p02 = up[x_r];
    const float p10 = mid[x_l];
    const float p11 = mid[x];
    const float p12 = mid[x_r];
    const float p20 = dn[x_l];
    const float p21 = dn[x];
    const float p22 = dn[x_r];
    const float s0 = p11 * w0;
    const float sum1 = ((p01 + p10) + p21) + p12;
    const float s1 = __builtin_fmaf(sum1, w1, s0);
    const float sum2 = ((p00 + p02) + p20) + p22;
    return __builtin_fmaf(sum2, w2, s1);
}

typedef void (*blxl_gaborish_row_fn)(float *dst, const float *up, const float *mid, const float *dn,
                                      size_t width, float w0, float w1, float w2);

static void blxl_gaborish_copy_row(float *dst, const float *src, size_t n) {
    for (size_t i = 0; i < n; ++i) { dst[i] = src[i]; }
}

static void blxl_gaborish_row_scalar(float *dst, const float *up, const float *mid, const float *dn,
                                      size_t width, float w0, float w1, float w2) {
    for (size_t x = 0; x < width; ++x) {
        dst[x] = blxl_gaborish_pixel(up, mid, dn, x, width, w0, w1, w2);
    }
}

#if defined(__x86_64__) || defined(_M_X64)

__attribute__((target("avx2,fma")))
static void blxl_gaborish_row_avx2(float *dst, const float *up, const float *mid, const float *dn,
                                    size_t width, float w0, float w1, float w2) {
    const __m256 w0v = _mm256_set1_ps(w0);
    const __m256 w1v = _mm256_set1_ps(w1);
    const __m256 w2v = _mm256_set1_ps(w2);
    if (width < 10) {
        blxl_gaborish_row_scalar(dst, up, mid, dn, width, w0, w1, w2);
        return;
    }
    dst[0] = blxl_gaborish_pixel(up, mid, dn, 0, width, w0, w1, w2);
    size_t x = 1;
    for (; x + 8 <= width - 1; x += 8) {
        const __m256 p01 = _mm256_loadu_ps(up + x);
        const __m256 p00 = _mm256_loadu_ps(up + x - 1);
        const __m256 p02 = _mm256_loadu_ps(up + x + 1);
        const __m256 p10 = _mm256_loadu_ps(mid + x - 1);
        const __m256 p11 = _mm256_loadu_ps(mid + x);
        const __m256 p12 = _mm256_loadu_ps(mid + x + 1);
        const __m256 p20 = _mm256_loadu_ps(dn + x - 1);
        const __m256 p21 = _mm256_loadu_ps(dn + x);
        const __m256 p22 = _mm256_loadu_ps(dn + x + 1);
        const __m256 s0 = _mm256_mul_ps(p11, w0v);
        const __m256 sum1 = _mm256_add_ps(_mm256_add_ps(_mm256_add_ps(p01, p10), p21), p12);
        const __m256 s1 = _mm256_fmadd_ps(sum1, w1v, s0);
        const __m256 sum2 = _mm256_add_ps(_mm256_add_ps(_mm256_add_ps(p00, p02), p20), p22);
        const __m256 s2 = _mm256_fmadd_ps(sum2, w2v, s1);
        _mm256_storeu_ps(dst + x, s2);
    }
    for (; x < width; ++x) {
        dst[x] = blxl_gaborish_pixel(up, mid, dn, x, width, w0, w1, w2);
    }
}

__attribute__((target("avx512f")))
static void blxl_gaborish_row_avx512(float *dst, const float *up, const float *mid, const float *dn,
                                      size_t width, float w0, float w1, float w2) {
    const __m512 w0v = _mm512_set1_ps(w0);
    const __m512 w1v = _mm512_set1_ps(w1);
    const __m512 w2v = _mm512_set1_ps(w2);
    if (width < 18) {
        blxl_gaborish_row_scalar(dst, up, mid, dn, width, w0, w1, w2);
        return;
    }
    dst[0] = blxl_gaborish_pixel(up, mid, dn, 0, width, w0, w1, w2);
    size_t x = 1;
    for (; x + 16 <= width - 1; x += 16) {
        const __m512 p01 = _mm512_loadu_ps(up + x);
        const __m512 p00 = _mm512_loadu_ps(up + x - 1);
        const __m512 p02 = _mm512_loadu_ps(up + x + 1);
        const __m512 p10 = _mm512_loadu_ps(mid + x - 1);
        const __m512 p11 = _mm512_loadu_ps(mid + x);
        const __m512 p12 = _mm512_loadu_ps(mid + x + 1);
        const __m512 p20 = _mm512_loadu_ps(dn + x - 1);
        const __m512 p21 = _mm512_loadu_ps(dn + x);
        const __m512 p22 = _mm512_loadu_ps(dn + x + 1);
        const __m512 s0 = _mm512_mul_ps(p11, w0v);
        const __m512 sum1 = _mm512_add_ps(_mm512_add_ps(_mm512_add_ps(p01, p10), p21), p12);
        const __m512 s1 = _mm512_fmadd_ps(sum1, w1v, s0);
        const __m512 sum2 = _mm512_add_ps(_mm512_add_ps(_mm512_add_ps(p00, p02), p20), p22);
        const __m512 s2 = _mm512_fmadd_ps(sum2, w2v, s1);
        _mm512_storeu_ps(dst + x, s2);
    }
    for (; x < width; ++x) {
        dst[x] = blxl_gaborish_pixel(up, mid, dn, x, width, w0, w1, w2);
    }
}

static blxl_gaborish_row_fn blxl_gaborish_select(void) {
    if (__builtin_cpu_supports("avx512f")) { return blxl_gaborish_row_avx512; }
    return blxl_gaborish_row_avx2;
}

#else

static blxl_gaborish_row_fn blxl_gaborish_select(void) {
    return blxl_gaborish_row_scalar;
}

#endif

void blxl_gaborish_band(const float *src, size_t src_len, float *dst, size_t dst_len,
                         uint64_t width, uint64_t height, uint64_t y0, uint64_t rows,
                         float w0, float w1, float w2) {
    if (width == 0 || height == 0 || rows == 0) { return; }
    if ((uint64_t)src_len < width * height || (uint64_t)dst_len < width * rows) { return; }
    const size_t w = (size_t)width;
    const blxl_gaborish_row_fn row_fn = blxl_gaborish_select();
    for (uint64_t ly = 0; ly < rows; ++ly) {
        const uint64_t y = y0 + ly;
        if (y >= height) { break; }
        const size_t y_up = blxl_gaborish_mirror((int64_t)y - 1, (size_t)height);
        const size_t y_dn = blxl_gaborish_mirror((int64_t)y + 1, (size_t)height);
        row_fn(dst + (size_t)ly * w, src + y_up * w, src + (size_t)y * w, src + y_dn * w,
               w, w0, w1, w2);
    }
}

// In-place plane filter: `scratch` holds two rows (prev and cur); the destination row
// overwrites `data` only after its original values have been copied into `scratch`.
void blxl_gaborish_plane_inplace(float *data, size_t data_len, float *scratch, size_t scratch_len,
                                  uint64_t width, uint64_t height, float w0, float w1, float w2) {
    if (width == 0 || height == 0) { return; }
    if ((uint64_t)data_len < width * height || (uint64_t)scratch_len < width * 2) { return; }
    const size_t w = (size_t)width;
    float *prev = scratch;
    float *cur = scratch + w;
    blxl_gaborish_copy_row(prev, data, w);
    blxl_gaborish_copy_row(cur, data, w);
    const blxl_gaborish_row_fn row_fn = blxl_gaborish_select();
    for (uint64_t y = 0; y < height; ++y) {
        const size_t y_up = blxl_gaborish_mirror((int64_t)y - 1, (size_t)height);
        const size_t y_dn = blxl_gaborish_mirror((int64_t)y + 1, (size_t)height);
        const float *up = (y_up == y) ? cur : ((y_up < y) ? prev : data + y_up * w);
        const float *dn = (y_dn == y) ? cur : ((y_dn > y) ? data + y_dn * w : prev);
        row_fn(data + (size_t)y * w, up, cur, dn, w, w0, w1, w2);
        float *tmp = prev;
        prev = cur;
        cur = tmp;
        if (y + 1 < height) {
            blxl_gaborish_copy_row(cur, data + (size_t)(y + 1) * w, w);
        }
    }
}
