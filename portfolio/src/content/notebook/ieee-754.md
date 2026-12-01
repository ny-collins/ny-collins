---
title: Floating Point Internals
description: An interactive IEEE 754 binary32 visualizer. Toggle the 32 bits or type a value to see its sign, exponent, fraction and exact stored value.
summary: Interactive exploration of floating-point memory representation in the IEEE-754 Standard. Toggle bits to see how computers store decimals.
intro: "How a computer stores a real number in 32 bits, using the IEEE 754 binary32 (single-precision) format. Toggle bits, or type a value, and watch the sign, exponent and fraction fields change. Try 0.1: the number stored is not exactly one tenth."
tags: [Svelte, Systems, Binary]
date: 2026-02-10
interactive: float-visualizer
image: /og-ieee-754.png
imageAlt: The 32 bits of the number 0.1 in IEEE 754 single precision, grouped into sign, exponent and fraction
---

## Under the hood

Memory: 32 bits (4 bytes), laid out left to right:

- <span class="t-sign">Bit 31:</span> sign (0 = positive, 1 = negative)
- <span class="t-exponent">Bits 30–23:</span> exponent field, 8 bits, stored with a bias of 127
- <span class="t-fraction">Bits 22–0:</span> fraction field, 23 bits (the standard calls it the trailing significand field)

| Exponent field (e) | Fraction (f) | Kind | Value |
| --- | --- | --- | --- |
| 0 | 0 | Zero | `(−1)ˢ × 0` |
| 0 | ≠ 0 | Subnormal | `(−1)ˢ × 0.f × 2⁻¹²⁶` |
| 1 – 254 | any | Normal | `(−1)ˢ × 1.f × 2⁽ᵉ⁻¹²⁷⁾` |
| 255 | 0 | Infinity | `(−1)ˢ × ∞` |
| 255 | ≠ 0 | NaN | not a number |

The formula `(−1)ˢ × 1.f × 2⁽ᵉ⁻¹²⁷⁾` describes only the *normal* numbers. The leading 1 is not stored; it is implied, which is how 23 stored bits give 24 bits of precision. When the exponent field is 0, the implied bit becomes 0 and the exponent is fixed at −126, so the numbers fade toward zero in even steps (gradual underflow) instead of jumping from the smallest normal number straight to 0. When the exponent field is 255, the value is an infinity or a NaN.

Most decimal fractions, 0.1 among them, have no finite binary expansion, so the nearest representable value is stored instead. For 0.1 that value is 0.100000001490116119384765625. The panel under the bit grid shows the exact stored value so you can see the gap.

A note on words: this field is often called the *mantissa*, and an earlier version of this page used that word. IEEE 754 uses *significand* for the whole 1.f quantity and *trailing significand field* for the stored 23 bits, because "mantissa" also names the fractional part of a logarithm, which is a different thing.
