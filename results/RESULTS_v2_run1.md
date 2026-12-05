# Results on subset_v2 (run 1, seed 0)

Source: outputs saved in `JEPA_Experiments_v2 with run 1.ipynb` (Colab T4, 5 Dec 2026). Stage A, Stage B, E1+E2, E3, E4 and E5 ran; E6 and the complexity slices were run afterwards and pasted in chat.
Raw results on Drive: `JEPA_Traffic_Research/runs/v2/logs/exp/` (cache signature `412f09ac77`).
Status: one seed. Numbers are copied from the notebook output, not re-computed.

## 1. Data check (Stage A): correct

- 205 sequences, 4,876 frames (19 KITTI, 186 IDD), 604 clips, 25 drives. This is subset_v2, not the old zip (old: 222 / 5,148 / 621 / 27).
- Clips structured / unstructured: train 308 / 110, val 66 / 35, test 44 / 41 (total 418 / 101 / 85, as expected).
- Labelled clips: train 232 / 107, val 58 / 33, test 35 / 39.
- Motion classes (left / straight / right): structured 97 / 73 / 155, unstructured 42 / 92 / 45.
- Note: the log line says "extracting subset.zip", but that is only fixed print text. The counts prove it read subset_v2.zip.

## 2. Main run (Stage A, official test split)

Training stopped at epoch 87, best epoch 67 (val loss 0.1298). Latency (T4, batch 1): predictor 3.4 ms, encoder 75.9 ms. Predictor 7.91 M parameters.

| Domain (test clips) | Latent predictor | Copy-last (cross-pass) | Train-mean |
|---|---|---|---|
| all (85) | 0.3310 / 0.8191 | 0.4999 / 0.7501 | 0.4630 / 0.7342 |
| structured (44) | 0.3605 / 0.8019 | 0.5141 / 0.7430 | 0.4485 / 0.7436 |
| unstructured (41) | 0.2995 / 0.8374 | 0.4847 / 0.7577 | 0.4786 / 0.7241 |

(L-MSE / cosine, mean over horizons.)

## 3. E1 + E2: fair baselines (test split, 5 test drives, L-MSE)

| Method | All, mean [95% CI] | Structured (1 drive) | Unstructured (4 drives) |
|---|---|---|---|
| Latent predictor | 0.3086 [0.2842, 0.3367] | 0.3625 | 0.2952 |
| Ridge (last context slot) | 0.3057 [0.2909, 0.3206] | 0.3335 | 0.2988 |
| Train-mean | 0.4744 [0.4462, 0.5081] | 0.4485 | 0.4808 |
| Copy-last (cross-pass) | 0.4863 | 0.5141 | 0.4794 |
| Copy-last (same pass) | 0.5556 | 0.5715 | 0.5516 |
| Frozen-future clip | 0.6124 | 0.4721 | 0.6475 |

Predictor reduction: vs train-mean 34.9% [26.6, 40.1]; **vs ridge -0.9% [-5.1, +2.3] (no difference)**.
Future-only targets: predictor 0.2953, ridge 0.2906, train-mean 0.4543; vs ridge -1.6% [-6.7, +1.8]. Same picture, so the full-pass target does not inflate the result.

Old subset (same experiment): predictor 0.3031, ridge 0.3002, train-mean 0.4364, vs ridge -0.95%. The new subset gives the same result.

## 4. E3: cross-validation by drive (9 folds, all 25 drives, 1 seed)

Fold test L-MSE ranged 0.273 to 0.341.

| Method | All (25 drives) | Structured (7) | Unstructured (18) |
|---|---|---|---|
| Latent predictor | 0.2993 [0.2896, 0.3099] | 0.3088 | 0.2957 |
| Ridge | 0.3000 | 0.3061 | 0.2977 |
| Train-mean | 0.4293 | 0.3983 | 0.4414 |
| Copy-last (cross-pass) | 0.4911 | 0.5046 | 0.4858 |
| Copy-last (same pass) | 0.5576 | 0.5648 | 0.5548 |
| Frozen-future clip | 0.6772 | 0.6778 | 0.6770 |

Predictor reduction vs train-mean: all 30.3% [27.7, 32.6]; structured 22.5% [20.8, 24.3]; unstructured 33.0% [30.8, 35.1].
Predictor vs ridge: all +0.2% [-1.1, +1.3]; structured -0.9% [-4.3, +2.2]; unstructured +0.7% [-0.2, +1.5]. **No significant difference anywhere.**

## 5. E4: transfer between road types

| Train on -> test on | Predictor | Ridge | Train-mean | Same test drives, trained on both (E3) |
|---|---|---|---|---|
| structured -> unstructured (18 drives) | 0.4488 | 0.3963 | 0.4943 | 0.2957 |
| unstructured -> structured (7 drives) | 0.3514 | 0.3382 | 0.5034 | 0.3088 |

- Training only on KITTI and testing on IDD raises the error by about 52%. The predictor is then only 9% better than train-mean and 13% worse than ridge.
- Training only on IDD and testing on KITTI raises the error by about 14%. The predictor is 30% better than train-mean and 4% worse than ridge.
- So IDD -> KITTI transfers much better than KITTI -> IDD, even though the IDD training set is smaller. Ridge transfers better than the predictor in both directions.
- Caveat: the right-hand column was trained on both domains, not on the target domain alone, and the training-set sizes differ.

## 6. E5: tracker baseline and probes

Constant-velocity tracker (no learning, only the past box positions): accuracy 0.788 on KITTI (325 clips), 0.816 on IDD (179 clips).

Probes in E3 (504 labelled clips, 24 drives, drive-level CI):

| Probe | All | Structured | Unstructured |
|---|---|---|---|
| tracker_cv | 0.798 | 0.788 | 0.816 |
| ctx_last+predicted@d0 | 0.742 | 0.754 | 0.721 |
| ctx_last@d0 (original probe) | 0.732 | 0.738 | 0.721 |
| ctx_last+oracle | 0.667 | 0.665 | 0.670 |
| ctx_last (new dilated probe) | 0.649 | 0.674 | 0.603 |
| ctx_last+predicted | 0.643 | 0.671 | 0.592 |
| box_only | 0.563 | 0.609 | 0.480 |
| majority class | 0.397 | 0.477 | 0.514 |

- The simple tracker beats every latent probe (+0.149 over ctx_last, CI [0.064, 0.242]).
- Adding the predicted future does not help: ctx_last+predicted vs ctx_last = -0.006 [-0.066, +0.043]; with the original probe +0.010.
- Even the real future (oracle) adds only +0.018 [-0.014, +0.059]. Only on IDD does it help a little (+0.067 [0.029, 0.112]; dynpred +0.056 [0.006, 0.101]).
- The new probe design (dilated box) is worse than the original (0.649 vs 0.732).
- On the official test split the probe numbers were much higher (ctx_last structured 0.857 on 35 clips). The small test set overestimates; use the E3 numbers.

Threshold sweep (official test split): latent probes swing a lot with the label thresholds (structured ctx_last 0.33 to 0.72), the tracker stays high (0.79 to 1.00). On IDD the median sideways movement |dx| is 0.037, below the 0.04 "straight" threshold, so about half of the IDD clips are labelled "straight".

## 7. What this means

1. The new rickshaw / bike / people subset gives the same result as the old one. The finding is stable.
2. The predictor is about 30% better than a constant guess (22% on KITTI, 33% on IDD).
3. A linear map from the last context slot (ridge) is just as good. The 7.9 M-parameter predictor adds nothing over a linear model in this setup.
4. The future latent is not useful for the left/straight/right task: a simple tracker on past boxes is better than every probe, and predicted features add nothing.
5. Transfer is asymmetric: a model trained on IDD works on KITTI far better than the reverse. This is the most interesting result for the "unstructured traffic" story.
6. Caveats: one seed; pseudo-labels from YOLOv8n (no rickshaw class); KITTI and IDD differ in camera, country, crop and frame rate, not only in traffic.

## 8. E6: does the car's own motion explain the labels? (KITTI only)

Leave-one-drive-out over the 7 KITTI drives, 325 labelled clips. Ego features = mean forward speed, yaw rate and forward acceleration from OXTS. Majority class = 0.477; the probe uses balanced class weights, so a useless feature lands near 0.33-0.45, not at the majority rate.

| Probe | Accuracy [95% CI] | vs ctx_last |
|---|---|---|
| ctx_last | 0.551 [0.408, 0.705] | - |
| ctx_last & ego | 0.520 | -0.031 [-0.122, +0.040] |
| box_only | 0.480 | -0.071 |
| box_only & ego | 0.425 | -0.126 |
| ego (context only) | 0.406 [0.262, 0.585] | -0.145 |
| ego_fut (context + future) | 0.406 | -0.145 |

- Ego-motion alone does not predict the left/straight/right label, even when it includes the future. Adding it to the other features does not help.
- So the labels are not just "the car turned". This removes one worry about the labels.
- Caveats: only 7 drives, so the intervals are wide and every probe is close to chance. ctx_last trained on KITTI alone gets 0.551, lower than 0.674 in E3 (trained on both domains).

## 9. Complexity slices (E3 clips, terciles of scene complexity inside each domain)

Predictor L-MSE and its reduction vs train-mean (ridge in brackets: predictor vs ridge):

| Domain | Low | Mid | High |
|---|---|---|---|
| Structured | 0.304, 26.5% [21.9, 31.0] (ridge -1.0%) | 0.318, 20.4% (ridge -1.0%) | 0.300, 20.6% (ridge -0.2%) |
| Unstructured | 0.302, 30.0% [26.0, 33.1] (ridge +0.3%) | 0.297, 33.0% (ridge +0.8%) | 0.305, 35.7% [32.8, 38.7] (ridge -0.2%) |

- In IDD the gain over train-mean grows with scene complexity (30% to 36%). But the predictor's own error stays flat (about 0.30). The gain grows because the constant baseline gets worse in busy scenes (0.432 to 0.474), not because the predictor gets better.
- In KITTI the trend goes the other way (26% to 21%).
- Ridge ties the predictor in every slice (all differences within about ±1%, intervals include zero).
- Terciles inside one domain reduce the KITTI-vs-IDD confound but do not remove it.

## 10. Still to run

- Seeds 1 and 2: set `SEEDS = (0, 1, 2)` in E1+E2, E3 and E4 and run again (seed 0 is skipped because it is saved). About 1.5 hours in total (estimate from the seed-0 run times).
- E7 (pooling) in a separate session (optional).
