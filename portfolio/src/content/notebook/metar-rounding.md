---
title: Rounding Noise in METAR Temperatures
description: Airport reports give temperature in whole degrees, so every comparison with a forecast carries rounding error. Derive its size, correct for it, and check the result by simulation.
summary: METAR reports whole degrees, so checking a forecast against them adds rounding noise. Derive its variance (1/12), correct for it, and see how it widens an error band.
intro: "Tabiri checks weather forecasts against airport METAR reports, and METAR gives the temperature in whole degrees Celsius. That rounding is not part of the forecast's error, but it is part of the number the error is measured against. This page works out how much it adds, when the sizes can be corrected for, and what it does to an error band."
tags: [Statistics, Measurement, Tabiri]
date: 2026-12-01
---

## The measurement

A METAR (a routine aerodrome weather report) states air temperature in whole degrees Celsius. If the air is at T = 21.4 °C, the report says 21; at 21.6 °C it says 22. Write the reported value as round(T) and the rounding error as

r = T − round(T), so −0.5 ≤ r ≤ 0.5.

A forecast F is compared with the report, not with T. The error the verifier records is therefore

e = F − round(T) = (F − T) + r = ε + r,

where ε = F − T is the forecast's true error. The recorded error is the true error plus the rounding error.

## The variance of the rounding error

Suppose the fractional part of T is spread evenly over the unit interval, so r is uniform on [−½, ½]. Its mean is 0 and its variance is

Var(r) = ∫ from −½ to ½ of x² dx = [x³/3] from −½ to ½ = 2 · (1/8) / 3 = 1/12.

The standard deviation is 1/√12 = 0.2887 °C. This is the "≈ 0.29 °C" figure: it is the size of the rounding error by itself, not the amount added to a typical error.

## How it combines with the forecast error

If ε is independent of T, then ε is independent of every function of T, including r, so the covariance is zero and variances add:

Var(e) = Var(ε) + 1/12.

Writing σ for the standard deviation of ε, the recorded RMS error (with a mean of zero) is √(σ² + 1/12). Because the rounding error adds in quadrature, its effect shrinks as σ grows:

| True error SD σ (°C) | Recorded RMS error (°C) | Excess (°C) | Excess as share of σ |
| --- | --- | --- | --- |
| 0.5 | 0.5774 | 0.0774 | 15.5% |
| 1.0 | 1.0408 | 0.0408 | 4.1% |
| 1.5 | 1.5275 | 0.0275 | 1.8% |
| 2.0 | 2.0207 | 0.0207 | 1.0% |
| 3.0 | 3.0139 | 0.0139 | 0.5% |

Inverting the relation gives an estimate of the forecast's own error from the recorded one: σ ≈ √(RMS² − 1/12). This has the same form as Sheppard's correction for grouped data, in which the variance of data recorded in bins of width c is too large by c²/12. Here c = 1 °C.

## Checking it by simulation

The derivation rests on assumptions, so it is worth running. This draws true temperatures uniformly between 12 and 30 °C, gives the forecast a Gaussian error of standard deviation σ, rounds the truth the way METAR does, and measures the RMS of F − round(T):

```python
import math
import random

random.seed(7)
N = 400_000
for sigma in (0.5, 1.0, 1.5, 2.0, 3.0):
    total = 0.0
    for _ in range(N):
        t = random.uniform(12.0, 30.0)           # true air temperature, °C
        forecast = t + random.gauss(0.0, sigma)  # forecast = truth + error
        reported = math.floor(t + 0.5)           # METAR: whole degrees
        total += (forecast - reported) ** 2
    rms = math.sqrt(total / N)
    print(f"sigma={sigma:3.1f}  rms={rms:.4f}  predicted={math.sqrt(sigma**2 + 1/12):.4f}")
```

The measured and predicted columns agree to within about 0.005 °C, which is the sampling error at this sample size.

## What it does to an error band

Tabiri builds its bands from the recorded errors e, so a band describes where the reported value is likely to fall, and the reported value is what a reader sees in a METAR. For Gaussian errors the 10th to 90th percentile interval has width 2 · 1.2816 · SD. If the true error SD were 1.5 °C, the interval for the true temperature would be 2 · 1.2816 · 1.5 = 3.845 °C wide, and for the reported value 2 · 1.2816 · 1.5275 = 3.915 °C wide, about 1.8% wider. For a forecast whose error SD is 0.5 °C the widening would be about 15%.

## Where the assumptions can fail

- **Even spread of the fractional part.** This needs the true temperature to range over several degrees. At a given hour in a tropical city that holds, but for a quantity confined to a one-degree range it would not.
- **Independence of ε and T.** The error can depend on the temperature level (larger at the afternoon peak, say) and the result still holds as long as the error is independent of the fractional part of T. A simulation with an error SD that grows with temperature, from 0.5 to 2.3 °C, gave 1.519 measured against 1.521 predicted.
- **Quantiles.** The correction above is for variances. Percentiles of the recorded errors are those of a convolution of the true error distribution with a uniform one, so they cannot be corrected by the same subtraction.
- **Ties.** The rule for temperatures exactly halfway between two whole degrees does not affect the variance, and I have not checked what it is.

## Where the idea comes from

The c²/12 term is named after William Fleetwood Sheppard, who derived corrections of this kind for statistics computed from data grouped into equal-width intervals, in a paper in volume 29 of the Proceedings of the London Mathematical Society (1897–98). The correction was designed for smooth distributions whose tails fall away quickly, and it is known to be biased for others, so it is a first-order tool and not an identity.

## Sources

- [Sheppard's correction](https://en.wikipedia.org/wiki/Sheppard%27s_correction), Wikipedia, for the c²/12 form and the citation of Sheppard's paper.
- [Meteorological Aerodrome Report (METAR)](https://skybrary.aero/articles/meteorological-aerodrome-report-metar), SKYbrary, for temperature being reported in whole degrees Celsius.
