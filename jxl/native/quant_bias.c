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
