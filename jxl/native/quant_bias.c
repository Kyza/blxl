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

// XYB -> RGB chunk kernel for jxl/render/xyb.blood `xyb_interleave_range`.
// Ported from jxl-rs `render/stages/xyb.rs` and `color/tf.rs`
// (BSD-3-Clause, Copyright (c) the JPEG XL Project Authors). Exact operation order:
// Horner P[4]..P[0] and Q[4]..Q[0], true division, ordered comparisons (NaN false),
// IEEE sqrt and FMA. tf_kind: 0 = sRGB, 1 = BT.709, 2 = gamma 1.0 (identity).

static inline float blxl_tf_srgb_scalar(float x) {
    const float a = __builtin_fabsf(x);
    const float sq = __builtin_sqrtf(a);
    float yp = 7.352629620e-1f;
    yp = __builtin_fmaf(yp, sq, 1.474205315f);
    yp = __builtin_fmaf(yp, sq, 3.903842876e-1f);
    yp = __builtin_fmaf(yp, sq, 5.287254571e-3f);
    yp = __builtin_fmaf(yp, sq, -5.135152395e-4f);
    float yq = 2.424867759e-2f;
    yq = __builtin_fmaf(yq, sq, 9.258482155e-1f);
    yq = __builtin_fmaf(yq, sq, 1.340816930f);
    yq = __builtin_fmaf(yq, sq, 3.036675394e-1f);
    yq = __builtin_fmaf(yq, sq, 1.004519624e-2f);
    const float poly = yp / yq;
    const float low = a * 12.92f;
    const float y = (a < 0.0031308f) ? low : poly;
    return (x < 0.0f) ? -y : y;
}

static inline float blxl_tf_bt709_scalar(float x) {
    const float clamped = (x > 0.0f) ? x : 0.0f;
    const float sq = __builtin_sqrtf(clamped);
    float yp = 2.3947298049926758e1f;
    yp = __builtin_fmaf(yp, sq, 5.897886276245117e1f);
    yp = __builtin_fmaf(yp, sq, 1.935774803161621e1f);
    yp = __builtin_fmaf(yp, sq, -2.2635456919670105e-1f);
    yp = __builtin_fmaf(yp, sq, -9.625309705734253e-2f);
    float yq = 3.269049823284149e-1f;
    yq = __builtin_fmaf(yq, sq, 2.6565317153930664e1f);
    yq = __builtin_fmaf(yq, sq, 5.5292449951171875e1f);
    yq = __builtin_fmaf(yq, sq, 1.877663230895996e1f);
    yq = __builtin_fmaf(yq, sq, 1.0f);
    const float hi = yp / yq;
    const float low = x * 4.5f;
    return (0.018f > x) ? low : hi;
}

static inline void blxl_xyb_pixel_scalar(float *dst, float x, float y, float b, const float *mat, const float *opsin_bias, const float *bias_cbrt, uint32_t tf_kind) {
    const float l0 = (y + x) - bias_cbrt[0];
    const float m0 = (y - x) - bias_cbrt[1];
    const float s0 = b - bias_cbrt[2];
    const float l = __builtin_fmaf(l0 * l0, l0, opsin_bias[0]);
    const float m = __builtin_fmaf(m0 * m0, m0, opsin_bias[1]);
    const float s = __builtin_fmaf(s0 * s0, s0, opsin_bias[2]);
    float r = __builtin_fmaf(mat[2], s, __builtin_fmaf(mat[1], m, mat[0] * l));
    float g = __builtin_fmaf(mat[5], s, __builtin_fmaf(mat[4], m, mat[3] * l));
    float bl = __builtin_fmaf(mat[8], s, __builtin_fmaf(mat[7], m, mat[6] * l));
    if (tf_kind == 0) {
        r = blxl_tf_srgb_scalar(r);
        g = blxl_tf_srgb_scalar(g);
        bl = blxl_tf_srgb_scalar(bl);
    } else if (tf_kind == 1) {
        r = blxl_tf_bt709_scalar(r);
        g = blxl_tf_bt709_scalar(g);
        bl = blxl_tf_bt709_scalar(bl);
    }
    dst[0] = r;
    dst[1] = g;
    dst[2] = bl;
}

#if defined(__x86_64__) || defined(_M_X64)

__attribute__((target("avx2,fma")))
static __m256 blxl_tf_srgb_avx2(__m256 x) {
    const __m256 sign = _mm256_set1_ps(-0.0f);
    const __m256 a = _mm256_andnot_ps(sign, x);
    const __m256 sq = _mm256_sqrt_ps(a);
    __m256 yp = _mm256_set1_ps(7.352629620e-1f);
    yp = _mm256_fmadd_ps(yp, sq, _mm256_set1_ps(1.474205315f));
    yp = _mm256_fmadd_ps(yp, sq, _mm256_set1_ps(3.903842876e-1f));
    yp = _mm256_fmadd_ps(yp, sq, _mm256_set1_ps(5.287254571e-3f));
    yp = _mm256_fmadd_ps(yp, sq, _mm256_set1_ps(-5.135152395e-4f));
    __m256 yq = _mm256_set1_ps(2.424867759e-2f);
    yq = _mm256_fmadd_ps(yq, sq, _mm256_set1_ps(9.258482155e-1f));
    yq = _mm256_fmadd_ps(yq, sq, _mm256_set1_ps(1.340816930f));
    yq = _mm256_fmadd_ps(yq, sq, _mm256_set1_ps(3.036675394e-1f));
    yq = _mm256_fmadd_ps(yq, sq, _mm256_set1_ps(1.004519624e-2f));
    const __m256 poly = _mm256_div_ps(yp, yq);
    const __m256 low = _mm256_mul_ps(a, _mm256_set1_ps(12.92f));
    const __m256 is_low = _mm256_cmp_ps(a, _mm256_set1_ps(0.0031308f), _CMP_LT_OQ);
    const __m256 y = _mm256_blendv_ps(poly, low, is_low);
    const __m256 is_neg = _mm256_cmp_ps(x, _mm256_setzero_ps(), _CMP_LT_OQ);
    return _mm256_blendv_ps(y, _mm256_xor_ps(y, sign), is_neg);
}

__attribute__((target("avx2,fma")))
static __m256 blxl_tf_bt709_avx2(__m256 x) {
    const __m256 zero = _mm256_setzero_ps();
    const __m256 is_pos = _mm256_cmp_ps(x, zero, _CMP_GT_OQ);
    const __m256 clamped = _mm256_blendv_ps(zero, x, is_pos);
    const __m256 sq = _mm256_sqrt_ps(clamped);
    __m256 yp = _mm256_set1_ps(2.3947298049926758e1f);
    yp = _mm256_fmadd_ps(yp, sq, _mm256_set1_ps(5.897886276245117e1f));
    yp = _mm256_fmadd_ps(yp, sq, _mm256_set1_ps(1.935774803161621e1f));
    yp = _mm256_fmadd_ps(yp, sq, _mm256_set1_ps(-2.2635456919670105e-1f));
    yp = _mm256_fmadd_ps(yp, sq, _mm256_set1_ps(-9.625309705734253e-2f));
    __m256 yq = _mm256_set1_ps(3.269049823284149e-1f);
    yq = _mm256_fmadd_ps(yq, sq, _mm256_set1_ps(2.6565317153930664e1f));
    yq = _mm256_fmadd_ps(yq, sq, _mm256_set1_ps(5.5292449951171875e1f));
    yq = _mm256_fmadd_ps(yq, sq, _mm256_set1_ps(1.877663230895996e1f));
    yq = _mm256_fmadd_ps(yq, sq, _mm256_set1_ps(1.0f));
    const __m256 hi = _mm256_div_ps(yp, yq);
    const __m256 low = _mm256_mul_ps(x, _mm256_set1_ps(4.5f));
    const __m256 is_low = _mm256_cmp_ps(_mm256_set1_ps(0.018f), x, _CMP_GT_OQ);
    return _mm256_blendv_ps(hi, low, is_low);
}

__attribute__((target("avx2,fma")))
static void blxl_xyb_interleave_avx2(float *dst, const float *c0, const float *c1, const float *c2, uint64_t start, uint64_t n, const float *mat, const float *opsin_bias, const float *bias_cbrt, uint32_t tf_kind) {
    const __m256 cbrt0 = _mm256_set1_ps(bias_cbrt[0]);
    const __m256 cbrt1 = _mm256_set1_ps(bias_cbrt[1]);
    const __m256 cbrt2 = _mm256_set1_ps(bias_cbrt[2]);
    const __m256 bias0 = _mm256_set1_ps(opsin_bias[0]);
    const __m256 bias1 = _mm256_set1_ps(opsin_bias[1]);
    const __m256 bias2 = _mm256_set1_ps(opsin_bias[2]);
    const __m256 mat0 = _mm256_set1_ps(mat[0]);
    const __m256 mat1 = _mm256_set1_ps(mat[1]);
    const __m256 mat2 = _mm256_set1_ps(mat[2]);
    const __m256 mat3 = _mm256_set1_ps(mat[3]);
    const __m256 mat4 = _mm256_set1_ps(mat[4]);
    const __m256 mat5 = _mm256_set1_ps(mat[5]);
    const __m256 mat6 = _mm256_set1_ps(mat[6]);
    const __m256 mat7 = _mm256_set1_ps(mat[7]);
    const __m256 mat8 = _mm256_set1_ps(mat[8]);
    for (uint64_t i = 0; i < n; i += 8) {
        const uint64_t at = start + i;
        const __m256 xv = _mm256_loadu_ps(c0 + at);
        const __m256 yv = _mm256_loadu_ps(c1 + at);
        const __m256 bv = _mm256_loadu_ps(c2 + at);
        const __m256 l0 = _mm256_sub_ps(_mm256_add_ps(yv, xv), cbrt0);
        const __m256 m0 = _mm256_sub_ps(_mm256_sub_ps(yv, xv), cbrt1);
        const __m256 s0 = _mm256_sub_ps(bv, cbrt2);
        const __m256 l = _mm256_fmadd_ps(_mm256_mul_ps(l0, l0), l0, bias0);
        const __m256 m = _mm256_fmadd_ps(_mm256_mul_ps(m0, m0), m0, bias1);
        const __m256 s = _mm256_fmadd_ps(_mm256_mul_ps(s0, s0), s0, bias2);
        __m256 r = _mm256_fmadd_ps(mat2, s, _mm256_fmadd_ps(mat1, m, _mm256_mul_ps(mat0, l)));
        __m256 g = _mm256_fmadd_ps(mat5, s, _mm256_fmadd_ps(mat4, m, _mm256_mul_ps(mat3, l)));
        __m256 b = _mm256_fmadd_ps(mat8, s, _mm256_fmadd_ps(mat7, m, _mm256_mul_ps(mat6, l)));
        if (tf_kind == 0) {
            r = blxl_tf_srgb_avx2(r);
            g = blxl_tf_srgb_avx2(g);
            b = blxl_tf_srgb_avx2(b);
        } else if (tf_kind == 1) {
            r = blxl_tf_bt709_avx2(r);
            g = blxl_tf_bt709_avx2(g);
            b = blxl_tf_bt709_avx2(b);
        }
        float rv[8];
        float gv[8];
        float bv2[8];
        _mm256_storeu_ps(rv, r);
        _mm256_storeu_ps(gv, g);
        _mm256_storeu_ps(bv2, b);
        float *out = dst + i * 3;
        for (int j = 0; j < 8; ++j) {
            out[j * 3] = rv[j];
            out[j * 3 + 1] = gv[j];
            out[j * 3 + 2] = bv2[j];
        }
    }
}

__attribute__((target("avx512f")))
static __m512 blxl_tf_srgb_avx512(__m512 x) {
    const __m512 sign = _mm512_set1_ps(-0.0f);
    const __m512 a = _mm512_castsi512_ps(_mm512_andnot_si512(_mm512_castps_si512(sign), _mm512_castps_si512(x)));
    const __m512 sq = _mm512_sqrt_ps(a);
    __m512 yp = _mm512_set1_ps(7.352629620e-1f);
    yp = _mm512_fmadd_ps(yp, sq, _mm512_set1_ps(1.474205315f));
    yp = _mm512_fmadd_ps(yp, sq, _mm512_set1_ps(3.903842876e-1f));
    yp = _mm512_fmadd_ps(yp, sq, _mm512_set1_ps(5.287254571e-3f));
    yp = _mm512_fmadd_ps(yp, sq, _mm512_set1_ps(-5.135152395e-4f));
    __m512 yq = _mm512_set1_ps(2.424867759e-2f);
    yq = _mm512_fmadd_ps(yq, sq, _mm512_set1_ps(9.258482155e-1f));
    yq = _mm512_fmadd_ps(yq, sq, _mm512_set1_ps(1.340816930f));
    yq = _mm512_fmadd_ps(yq, sq, _mm512_set1_ps(3.036675394e-1f));
    yq = _mm512_fmadd_ps(yq, sq, _mm512_set1_ps(1.004519624e-2f));
    const __m512 poly = _mm512_div_ps(yp, yq);
    const __m512 low = _mm512_mul_ps(a, _mm512_set1_ps(12.92f));
    const __mmask16 is_low = _mm512_cmp_ps_mask(a, _mm512_set1_ps(0.0031308f), _CMP_LT_OQ);
    const __m512 y = _mm512_mask_blend_ps(is_low, poly, low);
    const __mmask16 is_neg = _mm512_cmp_ps_mask(x, _mm512_setzero_ps(), _CMP_LT_OQ);
    return _mm512_mask_blend_ps(is_neg, y, _mm512_castsi512_ps(_mm512_xor_si512(_mm512_castps_si512(y), _mm512_castps_si512(sign))));
}

__attribute__((target("avx512f")))
static __m512 blxl_tf_bt709_avx512(__m512 x) {
    const __m512 zero = _mm512_setzero_ps();
    const __mmask16 is_pos = _mm512_cmp_ps_mask(x, zero, _CMP_GT_OQ);
    const __m512 clamped = _mm512_mask_blend_ps(is_pos, zero, x);
    const __m512 sq = _mm512_sqrt_ps(clamped);
    __m512 yp = _mm512_set1_ps(2.3947298049926758e1f);
    yp = _mm512_fmadd_ps(yp, sq, _mm512_set1_ps(5.897886276245117e1f));
    yp = _mm512_fmadd_ps(yp, sq, _mm512_set1_ps(1.935774803161621e1f));
    yp = _mm512_fmadd_ps(yp, sq, _mm512_set1_ps(-2.2635456919670105e-1f));
    yp = _mm512_fmadd_ps(yp, sq, _mm512_set1_ps(-9.625309705734253e-2f));
    __m512 yq = _mm512_set1_ps(3.269049823284149e-1f);
    yq = _mm512_fmadd_ps(yq, sq, _mm512_set1_ps(2.6565317153930664e1f));
    yq = _mm512_fmadd_ps(yq, sq, _mm512_set1_ps(5.5292449951171875e1f));
    yq = _mm512_fmadd_ps(yq, sq, _mm512_set1_ps(1.877663230895996e1f));
    yq = _mm512_fmadd_ps(yq, sq, _mm512_set1_ps(1.0f));
    const __m512 hi = _mm512_div_ps(yp, yq);
    const __m512 low = _mm512_mul_ps(x, _mm512_set1_ps(4.5f));
    const __mmask16 is_low = _mm512_cmp_ps_mask(_mm512_set1_ps(0.018f), x, _CMP_GT_OQ);
    return _mm512_mask_blend_ps(is_low, hi, low);
}

__attribute__((target("avx512f")))
static void blxl_xyb_interleave_avx512(float *dst, const float *c0, const float *c1, const float *c2, uint64_t start, uint64_t n, const float *mat, const float *opsin_bias, const float *bias_cbrt, uint32_t tf_kind) {
    const __m512 cbrt0 = _mm512_set1_ps(bias_cbrt[0]);
    const __m512 cbrt1 = _mm512_set1_ps(bias_cbrt[1]);
    const __m512 cbrt2 = _mm512_set1_ps(bias_cbrt[2]);
    const __m512 bias0 = _mm512_set1_ps(opsin_bias[0]);
    const __m512 bias1 = _mm512_set1_ps(opsin_bias[1]);
    const __m512 bias2 = _mm512_set1_ps(opsin_bias[2]);
    const __m512 mat0 = _mm512_set1_ps(mat[0]);
    const __m512 mat1 = _mm512_set1_ps(mat[1]);
    const __m512 mat2 = _mm512_set1_ps(mat[2]);
    const __m512 mat3 = _mm512_set1_ps(mat[3]);
    const __m512 mat4 = _mm512_set1_ps(mat[4]);
    const __m512 mat5 = _mm512_set1_ps(mat[5]);
    const __m512 mat6 = _mm512_set1_ps(mat[6]);
    const __m512 mat7 = _mm512_set1_ps(mat[7]);
    const __m512 mat8 = _mm512_set1_ps(mat[8]);
    for (uint64_t i = 0; i < n; i += 16) {
        const uint64_t at = start + i;
        const __m512 xv = _mm512_loadu_ps(c0 + at);
        const __m512 yv = _mm512_loadu_ps(c1 + at);
        const __m512 bv = _mm512_loadu_ps(c2 + at);
        const __m512 l0 = _mm512_sub_ps(_mm512_add_ps(yv, xv), cbrt0);
        const __m512 m0 = _mm512_sub_ps(_mm512_sub_ps(yv, xv), cbrt1);
        const __m512 s0 = _mm512_sub_ps(bv, cbrt2);
        const __m512 l = _mm512_fmadd_ps(_mm512_mul_ps(l0, l0), l0, bias0);
        const __m512 m = _mm512_fmadd_ps(_mm512_mul_ps(m0, m0), m0, bias1);
        const __m512 s = _mm512_fmadd_ps(_mm512_mul_ps(s0, s0), s0, bias2);
        __m512 r = _mm512_fmadd_ps(mat2, s, _mm512_fmadd_ps(mat1, m, _mm512_mul_ps(mat0, l)));
        __m512 g = _mm512_fmadd_ps(mat5, s, _mm512_fmadd_ps(mat4, m, _mm512_mul_ps(mat3, l)));
        __m512 b = _mm512_fmadd_ps(mat8, s, _mm512_fmadd_ps(mat7, m, _mm512_mul_ps(mat6, l)));
        if (tf_kind == 0) {
            r = blxl_tf_srgb_avx512(r);
            g = blxl_tf_srgb_avx512(g);
            b = blxl_tf_srgb_avx512(b);
        } else if (tf_kind == 1) {
            r = blxl_tf_bt709_avx512(r);
            g = blxl_tf_bt709_avx512(g);
            b = blxl_tf_bt709_avx512(b);
        }
        float rv[16];
        float gv[16];
        float bv2[16];
        _mm512_storeu_ps(rv, r);
        _mm512_storeu_ps(gv, g);
        _mm512_storeu_ps(bv2, b);
        float *out = dst + i * 3;
        for (int j = 0; j < 16; ++j) {
            out[j * 3] = rv[j];
            out[j * 3 + 1] = gv[j];
            out[j * 3 + 2] = bv2[j];
        }
    }
}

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

void blxl_xyb_interleave(float *dst, size_t dst_len, const float *c0, size_t c0_len, const float *c1, size_t c1_len, const float *c2, size_t c2_len, uint64_t start, uint64_t len, const float *mat, size_t mat_len, const float *opsin_bias, size_t opsin_bias_len, const float *bias_cbrt, size_t bias_cbrt_len, uint32_t tf_kind) {
    (void)dst_len;
    (void)c0_len;
    (void)c1_len;
    (void)c2_len;
    (void)mat_len;
    (void)opsin_bias_len;
    (void)bias_cbrt_len;
    uint64_t done = 0;
    if (__builtin_cpu_supports("avx512f")) {
        const uint64_t vec16 = len & ~(uint64_t)15;
        if (vec16 > 0) {
            blxl_xyb_interleave_avx512(dst, c0, c1, c2, start, vec16, mat, opsin_bias, bias_cbrt, tf_kind);
            done = vec16;
        }
        if (len - done >= 8) {
            blxl_xyb_interleave_avx2(dst + done * 3, c0, c1, c2, start + done, 8, mat, opsin_bias, bias_cbrt, tf_kind);
            done += 8;
        }
    } else {
        const uint64_t vec8 = len & ~(uint64_t)7;
        if (vec8 > 0) {
            blxl_xyb_interleave_avx2(dst, c0, c1, c2, start, vec8, mat, opsin_bias, bias_cbrt, tf_kind);
            done = vec8;
        }
    }
    for (uint64_t i = done; i < len; ++i) {
        blxl_xyb_pixel_scalar(dst + i * 3, c0[start + i], c1[start + i], c2[start + i], mat, opsin_bias, bias_cbrt, tf_kind);
    }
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

#if defined(__aarch64__)
static inline float32x4_t blxl_tf_srgb_neon(float32x4_t x) {
    const float32x4_t a = vabsq_f32(x);
    const float32x4_t sq = vsqrtq_f32(a);
    float32x4_t yp = vdupq_n_f32(7.352629620e-1f);
    yp = vfmaq_f32(vdupq_n_f32(1.474205315f), yp, sq);
    yp = vfmaq_f32(vdupq_n_f32(3.903842876e-1f), yp, sq);
    yp = vfmaq_f32(vdupq_n_f32(5.287254571e-3f), yp, sq);
    yp = vfmaq_f32(vdupq_n_f32(-5.135152395e-4f), yp, sq);
    float32x4_t yq = vdupq_n_f32(2.424867759e-2f);
    yq = vfmaq_f32(vdupq_n_f32(9.258482155e-1f), yq, sq);
    yq = vfmaq_f32(vdupq_n_f32(1.340816930f), yq, sq);
    yq = vfmaq_f32(vdupq_n_f32(3.036675394e-1f), yq, sq);
    yq = vfmaq_f32(vdupq_n_f32(1.004519624e-2f), yq, sq);
    const float32x4_t poly = vdivq_f32(yp, yq);
    const float32x4_t low = vmulq_f32(a, vdupq_n_f32(12.92f));
    const float32x4_t y = vbslq_f32(vcltq_f32(a, vdupq_n_f32(0.0031308f)), low, poly);
    return vbslq_f32(vcltq_f32(x, vdupq_n_f32(0.0f)), vnegq_f32(y), y);
}

static inline float32x4_t blxl_tf_bt709_neon(float32x4_t x) {
    const float32x4_t clamped = vbslq_f32(vcgtq_f32(x, vdupq_n_f32(0.0f)), x, vdupq_n_f32(0.0f));
    const float32x4_t sq = vsqrtq_f32(clamped);
    float32x4_t yp = vdupq_n_f32(2.3947298049926758e1f);
    yp = vfmaq_f32(vdupq_n_f32(5.897886276245117e1f), yp, sq);
    yp = vfmaq_f32(vdupq_n_f32(1.935774803161621e1f), yp, sq);
    yp = vfmaq_f32(vdupq_n_f32(-2.2635456919670105e-1f), yp, sq);
    yp = vfmaq_f32(vdupq_n_f32(-9.625309705734253e-2f), yp, sq);
    float32x4_t yq = vdupq_n_f32(3.269049823284149e-1f);
    yq = vfmaq_f32(vdupq_n_f32(2.6565317153930664e1f), yq, sq);
    yq = vfmaq_f32(vdupq_n_f32(5.5292449951171875e1f), yq, sq);
    yq = vfmaq_f32(vdupq_n_f32(1.877663230895996e1f), yq, sq);
    yq = vfmaq_f32(vdupq_n_f32(1.0f), yq, sq);
    const float32x4_t hi = vdivq_f32(yp, yq);
    const float32x4_t low = vmulq_f32(x, vdupq_n_f32(4.5f));
    return vbslq_f32(vcgtq_f32(vdupq_n_f32(0.018f), x), low, hi);
}

static void blxl_xyb_interleave_neon(float *dst, const float *c0, const float *c1, const float *c2, uint64_t start, uint64_t n, const float *mat, const float *opsin_bias, const float *bias_cbrt, uint32_t tf_kind) {
    const float32x4_t cbrt0 = vdupq_n_f32(bias_cbrt[0]);
    const float32x4_t cbrt1 = vdupq_n_f32(bias_cbrt[1]);
    const float32x4_t cbrt2 = vdupq_n_f32(bias_cbrt[2]);
    const float32x4_t bias0 = vdupq_n_f32(opsin_bias[0]);
    const float32x4_t bias1 = vdupq_n_f32(opsin_bias[1]);
    const float32x4_t bias2 = vdupq_n_f32(opsin_bias[2]);
    const float32x4_t mat0 = vdupq_n_f32(mat[0]);
    const float32x4_t mat1 = vdupq_n_f32(mat[1]);
    const float32x4_t mat2 = vdupq_n_f32(mat[2]);
    const float32x4_t mat3 = vdupq_n_f32(mat[3]);
    const float32x4_t mat4 = vdupq_n_f32(mat[4]);
    const float32x4_t mat5 = vdupq_n_f32(mat[5]);
    const float32x4_t mat6 = vdupq_n_f32(mat[6]);
    const float32x4_t mat7 = vdupq_n_f32(mat[7]);
    const float32x4_t mat8 = vdupq_n_f32(mat[8]);
    for (uint64_t i = 0; i < n; i += 4) {
        const uint64_t at = start + i;
        const float32x4_t xv = vld1q_f32(c0 + at);
        const float32x4_t yv = vld1q_f32(c1 + at);
        const float32x4_t bv = vld1q_f32(c2 + at);
        const float32x4_t l0 = vsubq_f32(vaddq_f32(yv, xv), cbrt0);
        const float32x4_t m0 = vsubq_f32(vsubq_f32(yv, xv), cbrt1);
        const float32x4_t s0 = vsubq_f32(bv, cbrt2);
        const float32x4_t l = vfmaq_f32(bias0, vmulq_f32(l0, l0), l0);
        const float32x4_t m = vfmaq_f32(bias1, vmulq_f32(m0, m0), m0);
        const float32x4_t s = vfmaq_f32(bias2, vmulq_f32(s0, s0), s0);
        float32x4_t r = vfmaq_f32(vfmaq_f32(vmulq_f32(mat0, l), mat1, m), mat2, s);
        float32x4_t g = vfmaq_f32(vfmaq_f32(vmulq_f32(mat3, l), mat4, m), mat5, s);
        float32x4_t b = vfmaq_f32(vfmaq_f32(vmulq_f32(mat6, l), mat7, m), mat8, s);
        if (tf_kind == 0) {
            r = blxl_tf_srgb_neon(r);
            g = blxl_tf_srgb_neon(g);
            b = blxl_tf_srgb_neon(b);
        } else if (tf_kind == 1) {
            r = blxl_tf_bt709_neon(r);
            g = blxl_tf_bt709_neon(g);
            b = blxl_tf_bt709_neon(b);
        }
        float rv[4];
        float gv[4];
        float bv2[4];
        vst1q_f32(rv, r);
        vst1q_f32(gv, g);
        vst1q_f32(bv2, b);
        float *out = dst + i * 3;
        for (int j = 0; j < 4; ++j) {
            out[j * 3] = rv[j];
            out[j * 3 + 1] = gv[j];
            out[j * 3 + 2] = bv2[j];
        }
    }
}
#endif

void blxl_xyb_interleave(float *dst, size_t dst_len, const float *c0, size_t c0_len, const float *c1, size_t c1_len, const float *c2, size_t c2_len, uint64_t start, uint64_t len, const float *mat, size_t mat_len, const float *opsin_bias, size_t opsin_bias_len, const float *bias_cbrt, size_t bias_cbrt_len, uint32_t tf_kind) {
    (void)dst_len;
    (void)c0_len;
    (void)c1_len;
    (void)c2_len;
    (void)mat_len;
    (void)opsin_bias_len;
    (void)bias_cbrt_len;
    uint64_t done = 0;
#if defined(__aarch64__)
    const uint64_t vec4 = len & ~(uint64_t)3;
    if (vec4 > 0) {
        blxl_xyb_interleave_neon(dst, c0, c1, c2, start, vec4, mat, opsin_bias, bias_cbrt, tf_kind);
        done = vec4;
    }
#endif
    for (uint64_t i = done; i < len; ++i) {
        blxl_xyb_pixel_scalar(dst + i * 3, c0[start + i], c1[start + i], c2[start + i], mat, opsin_bias, bias_cbrt, tf_kind);
    }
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
