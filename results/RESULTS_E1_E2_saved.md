# Saved results: setup run and E1/E2 (pasted from Colab, 1 seed)

Source: output pasted from the Colab T4 session of `JEPA_Experiments_E1_E7.ipynb` (Stage A, Stage B, E1+E2 with `SEEDS = (0,)`).
Status: PRELIMINARY. One seed (0 for E1/E2, 42 for the main run), 5 test drives (1 structured, 4 unstructured). Nothing here has been re-checked by me against the raw files; these are the numbers you pasted.

Where the raw results live (Google Drive, folder `JEPA_Traffic_Research/`):
- `logs/exp/run_E12_full_s0.pkl`, `run_E12_future_only_s0.pkl` (per-clip results of both runs)
- `logs/exp/summary_E12_full_lmse.csv`, `summary_E12_full_cos.csv`, `summary_E12_future_only_lmse.csv`, `summary_E12_future_only_cos.csv`
- `cache/extra/bc06377656/` (extra encoder passes), `cache/latents/bc06377656/` (main latent cache), `checkpoints/best_predictor.pt`
To continue another day: open the notebook, run Stage A and Stage B (fast, everything is on Drive), skip E1+E2 (or rerun it: finished runs load instantly), then start at E3.

## 1. Main run (Stage A, seed 42, trained from scratch in the new Drive folder)

Data: 222 sequences, 5,148 frames, 621 clips, 27 groups, cache signature `bc06377656` (same as the context document).

| Split x domain | Clips structured / unstructured |
|---|---|
| train | 308 / 129 |
| val | 66 / 35 |
| test | 44 / 39 |

Labelled clips (this run vs context document): train 232/111 (doc 229/109), val 58/26 (doc 57/25), test 35/30 (same). Motion classes (left/straight/right): structured 96/73/156 (doc 95/70/156), unstructured 35/89/43 (doc 33/88/43). The newer detector library changed a few labels.

Training: stopped at epoch 94, best epoch 74 (val loss 0.1301). Latency (T4, batch 1): predictor 4.3 ms, encoder 74.7 ms, end to end 77.8 ms.

Test L-MSE / cosine, mean over horizons (clip-weighted):

| Domain | Latent predictor | Copy-last (cross-pass) | Train-mean |
|---|---|---|---|
| all (83) | 0.3249 / 0.8230 | 0.4953 / 0.7524 | 0.4407 / 0.7486 |
| structured (44) | 0.3603 / 0.8026 | 0.5141 / 0.7430 | 0.4453 / 0.7457 |
| unstructured (39) | 0.2850 / 0.8459 | 0.4741 / 0.7630 | 0.4355 / 0.7518 |

Probe accuracy on test (structured n=35, unstructured n=30): box_only 0.343 / 0.300; ctx_last 0.800 / 0.533; ctx_motion 0.714 / 0.567; predicted 0.200 / 0.600; ctx_last+predicted 0.886 / 0.500; ctx_last+oracle 0.857 / 0.567.
The same probes gave different numbers in the earlier run (for example ctx_last structured 0.857, predicted structured 0.286), so a single probe accuracy is not reliable. Use multi-seed results.

## 2. E1/E2: fair baselines (seed 0, test split, L-MSE, bootstrap over the 5 test drives, each drive weighs the same)

Targets = full 16-frame pass (original):

| Method | All (5 drives) mean [95% CI] | Structured (1 drive) | Unstructured (4 drives) |
|---|---|---|---|
| Latent predictor | 0.3031 [0.2700, 0.3411] | 0.3721 | 0.2858 |
| Ridge (last context slot) | 0.3002 [0.2794, 0.3211] | 0.3304 | 0.2927 |
| Train-mean latent | 0.4364 [0.3907, 0.5056] | 0.4453 | 0.4342 |
| Copy-last (cross-pass, original) | 0.4839 [0.4594, 0.5076] | 0.5141 | 0.4763 |
| Copy-last (same pass) | 0.5449 [0.5181, 0.5709] | 0.5715 | 0.5383 |
| Frozen-future clip | 0.6574 [0.5601, 0.7299] | 0.4721 | 0.7037 |
| Diag: same frames, 8f vs 16f pass | 0.3928 [0.3710, 0.4130] | 0.3986 | 0.3914 |

Predictor error reduction vs each baseline (all drives, 95% CI over drives): vs train-mean 30.6% [22.0, 38.4]; vs copy-last (original) 37.4% [32.1, 41.7]; vs copy-last (same pass) 44.4% [39.3, 48.2]; vs frozen-future clip 53.9% [39.0, 62.7]; **vs ridge -0.95% [-7.1, +3.7] (interval includes zero)**. Unstructured only vs ridge: +2.3% [0.0004, 4.3]. Structured (1 drive, no interval): ridge is 12.6% better.

Targets = future-only (frames 8-15 encoded alone):

| Method | All (5 drives) mean [95% CI] |
|---|---|
| Latent predictor | 0.2890 [0.2574, 0.3236] |
| Ridge | 0.2871 [0.2680, 0.3078] |
| Train-mean | 0.4178 [0.3746, 0.4862] |
| Copy-last (same pass) | 0.4959 [0.4760, 0.5137] |
| Frozen-future clip | 0.7423 [0.6615, 0.8193] |

Predictor reduction vs train-mean 30.8% [20.7, 38.8]; vs ridge -0.65% [-7.0, +3.6].

Clip-weighted means (seed 0): predictor 0.3312 (full) and 0.3143 (future-only); ridge 0.3122 and 0.2969; train-mean 0.4407 and 0.4153.

## 3. What this means (preliminary)

1. The predictor is about 30% below a constant (train-mean) baseline.
2. A simple linear map from the last context slot (ridge) matches the predictor; the difference is not significant.
3. All "nothing moves" baselines (copy-last, same-pass copy-last, frozen-future clip) are worse than a constant in this latent space, so they are poor baselines here.
4. The 8-frame vs 16-frame pass offset alone costs 0.393, more than the predictor's total error.
5. Future-only targets give the same picture, so the full-pass target did not visibly inflate the predictor's margin.
6. Caveats: one seed; only 5 test drives (1 structured, so no interval for structured); structured and unstructured differ in camera, country and crop.

## 4. Still to run (next session)

E3 (cross-validation by drive, start with `SEEDS = (0,)`), then E4 (transfer), then E5 (tracker baseline and threshold sweep, needs E3 and E4 first). Optional: E6 (needs `kitti_ego.csv`), E7 (separate session), then seeds 1 and 2 for E1 to E4.
