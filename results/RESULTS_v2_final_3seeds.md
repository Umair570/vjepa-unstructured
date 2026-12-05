# Final results on subset_v2 (3 seeds) - use these numbers in the paper

Source: `JEPA_Experiments_v2 run 2.ipynb` (Colab T4, 5 Dec 2026). Stage A/B loaded from Drive (no recomputation). E1+E2, E3, E4 with seeds 0, 1, 2; E5, E6, complexity slices and E8 on top.
Raw files: `JEPA_Traffic_Research/runs/v2/logs/exp/summary_*.csv`. Numbers copied from the notebook output.
Data: 205 sequences, 4,876 frames, 604 clips, 25 drives (7 KITTI, 18 IDD).

Seed stability: predictor test L-MSE on the official split 0.3312 / 0.3329 / 0.3284 (seeds 0/1/2). The baselines do not depend on the seed.

## Table 1 - prediction error, cross-validation by drive (E3: 9 folds x 3 seeds, all 25 drives)

L-MSE (lower is better), mean over drives [95% CI over drives].

| Method | All (25) | KITTI (7) | IDD (18) |
|---|---|---|---|
| Latent predictor | 0.2988 [0.2892, 0.3088] | 0.3080 | 0.2952 |
| Ridge (last context slot) | 0.3007 | 0.3066 | 0.2984 |
| Train-mean | 0.4313 | 0.3975 | 0.4444 |
| Copy-last (cross-pass) | 0.4911 | 0.5046 | 0.4858 |
| Copy-last (same pass) | 0.5576 | 0.5648 | 0.5548 |
| Frozen-future clip | 0.6772 | 0.6778 | 0.6770 |
| Diag: 8- vs 16-frame pass, same frames | 0.4044 | 0.4038 | 0.4046 |

Predictor error reduction:
- vs train-mean: all 30.7% [28.2, 33.0]; KITTI 22.5% [21.0, 24.0]; IDD 33.6% [31.5, 35.4].
- vs ridge: all +0.6% [-0.4, +1.5] (no difference); KITTI -0.5% [-3.1, +2.0] (no difference); **IDD +1.1% [+0.4, +1.8]** (significant but very small).

## Table 2 - official split (E1+E2, 5 test drives, 3 seeds)

Predictor 0.3086, ridge 0.3057, train-mean 0.4744. Predictor vs ridge -0.9% [-4.9, +2.1]; vs train-mean 35.0% [26.7, 40.2].
Future-only targets: predictor 0.2939, ridge 0.2906, train-mean 0.4543; vs ridge -1.1% [-5.7, +2.0]. Same picture, so the target choice does not inflate the result.

## Table 3 - transfer between road types (E4, 3 seeds)

| Train -> test | Predictor | Ridge | Train-mean | Same test drives, trained on both (E3) | Error increase |
|---|---|---|---|---|---|
| KITTI -> IDD (18 drives) | 0.4504 | 0.3973 | 0.4959 | 0.2952 | +53% |
| IDD -> KITTI (7 drives) | 0.3504 | 0.3375 | 0.5023 | 0.3080 | +14% |

- KITTI -> IDD: predictor only 9.2% [8.0, 10.3] better than train-mean, 13.4% worse than ridge [12.1, 14.6].
- IDD -> KITTI: predictor 30.2% [29.2, 31.2] better than train-mean, 3.8% worse than ridge [2.3, 5.5].
- A model trained on unstructured roads transfers to structured roads far better than the reverse. Ridge transfers better than the predictor in both directions.
- Caveat: the "trained on both" column is not "trained on the target domain only", and training-set sizes differ.

## Table 4 - motion-direction probes (E3, 504 labelled clips, 24 drives, 3 seeds)

| Probe | All | KITTI | IDD |
|---|---|---|---|
| Constant-velocity tracker (no learning) | 0.798 [0.764, 0.840] | 0.788 | 0.816 |
| ctx_last@d0 (original probe) | 0.741 | 0.753 | 0.721 |
| ctx_last+predicted@d0 | 0.738 | 0.745 | 0.726 |
| ctx_last+dynpred | 0.664 | 0.675 | 0.644 |
| ctx_last+oracle (true future) | 0.659 | 0.659 | 0.659 |
| ctx_last (dilated probe) | 0.650 | 0.674 | 0.607 |
| ctx_last+predicted | 0.648 | 0.668 | 0.613 |
| box_only | 0.554 | 0.594 | 0.482 |
| majority class | 0.397 | 0.477 | 0.514 |

Paired differences to ctx_last (same clips):
- tracker +0.147 [0.063, 0.240].
- predicted -0.002 [-0.053, +0.044].
- oracle +0.009 [-0.026, +0.051].
- On IDD only: oracle **+0.052 [0.020, 0.085]**, dynpred +0.037 [-0.000, 0.074], predicted +0.006 [-0.040, 0.049].
- Reading: on IDD the true future latent carries some extra information about the motion direction, but the predictor's output does not recover it.

## E8a - hard cases (clips where the tracker is wrong)

Tracker wrong on 102 of 504 clips (KITTI 69 of 325, IDD 33 of 179).

| Probe on tracker-wrong clips | All (102 clips, 20 drives) | IDD (33 clips, 13 drives) |
|---|---|---|
| majority class | 0.382 | 0.364 |
| ctx_last | 0.477 | 0.485 |
| ctx_last+predicted | 0.526 (+0.049 [-0.031, 0.128]) | 0.556 (+0.071 [-0.048, 0.253]) |
| ctx_last+oracle | 0.513 (+0.036) | 0.535 (+0.051) |
| ctx_last@d0 | 0.578 | 0.556 |
| ctx_last+predicted@d0 | 0.569 | 0.596 |

- Where the tracker fails, the latent probes still beat chance (about 0.48-0.58 vs 0.38 majority).
- Adding the predicted future gives about +5 points (+7 on IDD), but the intervals include zero. There are too few hard clips (33 on IDD) to be sure. Report it as a hint, not a result.

## E8b - first version NOT valid (fixed version must be re-run)

The first E8b gave the tracker's raw shift as a single probe feature. With the standard probe settings (learning rate 0.001, at most 600 steps), a linear probe cannot learn the sharp left/straight/right cut-offs from one number. It scored 0.537 (IDD 0.395), while the tracker rule scores 0.798. So its comparisons say nothing about the tracker; do not use them.
A synthetic test confirmed this: probe on the raw shift 0.32 vs rule 0.69; probe on the tracker's decision as 3 one-hot features 0.71.
Fixed cell: `E8b_fixed_cell.py` (also in the v2 notebook). It prints a check that the tracker-only probe matches the rule.

## E8b (fixed) - does any latent information add to the tracker? (run 3, 9 folds x 3 seeds)

Check passed: tracker-only probe 0.788 / 0.816 (KITTI / IDD), identical to the tracker rule.

| Probe | All (504 clips, 24 drives) | KITTI (325, 7) | IDD (179, 17) |
|---|---|---|---|
| trk (tracker decision only) | 0.798 [0.764, 0.840] | 0.788 | 0.816 |
| trk & ctx_last+oracle@d0 (true future, best case) | 0.805 (+0.007 [-0.020, +0.036]) | 0.803 (+0.015) | 0.808 (-0.007 [-0.053, +0.042]) |
| trk & ctx_last@d0 | 0.796 (-0.002) | 0.810 (+0.023) | 0.769 (-0.047) |
| trk & ctx_last+oracle | 0.759 (-0.039) | 0.760 | 0.756 (-0.060 [-0.119, -0.004]) |
| trk & ctx_last | 0.737 (-0.061) | 0.750 | 0.713 (-0.102 [-0.178, -0.031]) |
| ctx_last@d0 (no tracker) | 0.741 | 0.753 | 0.721 |

- Even the TRUE future latent adds nothing to the tracker: best case +0.007, interval includes zero. So no predictor, however good, could improve this label beyond a constant-velocity tracker.
- Adding latent features can even hurt (IDD trk&ctx_last -0.10): with about 400 training clips, 64 extra features add noise (overfitting).
- Meaning: the left/straight/right label is almost fully explained by the past box motion. It is a weak test of future prediction. A task that needs anticipation (for example a sudden turn or stop) is needed to show the value of a world model. This is a lesson for the field, and it goes in the paper.

## E6, complexity slices (3 seeds)

- E6 (unchanged, no training): ego-motion alone 0.406 vs ctx_last 0.551 (KITTI, 7 drives); ego-motion does not explain the labels.
- Slices: predictor ties ridge in every tercile. IDD gain vs train-mean 30.5% / 33.6% / 36.3% (low / mid / high complexity), because train-mean gets worse in busy scenes; the predictor error stays about 0.30. KITTI 26.6% / 20.7% / 20.1%. One slice (IDD mid) has the predictor 1.1% [0.1, 2.1] better than ridge.

## E9 - does more training data help? (subset_v3, `JEPA_Experiments_v3 run 1.ipynb`)

Data check: 339 sequences, 7,020 frames (19 KITTI + 320 IDD), 738 clips, 27 drives. Correct.
Design: 3-fold CV by drive (all 27 drives tested once) x 25 / 50 / 100 % of training clips (nested) x 2 seeds = 18 runs. Figure: `figures/E9_scaling_from_colab.png`.

| Training clips | Predictor | Ridge | Train-mean | Predictor vs ridge, all | Predictor vs ridge, IDD | Predictor vs ridge, KITTI |
|---|---|---|---|---|---|---|
| 100 (25%) | 0.3368 | 0.3141 | 0.4174 | -7.2% [-8.4, -6.2] | -7.4% [-8.7, -6.2] | -6.7% [-9.4, -4.3] |
| 200 (50%) | 0.3123 | 0.3058 | 0.4158 | -2.1% [-3.0, -1.3] | -2.0% [-2.7, -1.3] | -2.4% [-4.9, -0.1] |
| 401 (100%) | 0.2967 | 0.2998 | 0.4154 | +1.0% [-0.1, +1.9] | **+1.7% [+1.1, +2.3]** | -0.8% [-3.8, +1.8] |

(positive = predictor better; L-MSE, mean over 27 drives)

- With little data the linear model is clearly better (7% at 100 clips). As data grows, the predictor improves much faster: its error falls 12% (0.337 to 0.297), ridge's only 5% (0.314 to 0.300).
- At about 400 clips the predictor catches up overall and is significantly better on IDD (+1.7%).
- Meaning: the predictor is data-limited. The "tie with ridge" in the main results is a small-data effect, not a ceiling. The trend suggests more unstructured data would favour the predictor.
- Caveats: only 3 data sizes and 2 seeds; the largest set is still small (about 400 clips); we cannot say how far the trend continues. Train-mean does not change with data, as expected.

## Main findings (final, all experiments)

1. The predictor is about 31% better than a constant guess (KITTI 23%, IDD 34%), stable over 3 seeds and 25 drives.
2. A linear map from the last context frame (ridge) is as good. On IDD the predictor is better by only 1.1%.
3. For motion direction, a simple box tracker beats every latent probe. The predicted future adds nothing on average. The true future latent adds a little on IDD (+5 points), which the predictor does not capture.
4. Transfer is asymmetric: training on IDD and testing on KITTI raises the error 14%; training on KITTI and testing on IDD raises it 53%.
5. Ego-motion does not explain the labels.
6. Even a perfect future latent adds nothing to the tracker for the motion-direction label (E8b: +0.7 points, not significant). The label is predictable from past motion, so it cannot show the value of future prediction.
7. The predictor is data-limited (E9): 7% worse than ridge with 100 training clips, 2% worse with 200, and 1.7% better on IDD with about 400. It gains on the linear model as data grows.
