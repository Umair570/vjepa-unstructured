# Do Latent World Models Help in Unstructured Traffic?
### A careful evaluation of a V-JEPA 2 latent predictor on structured and unstructured roads

## Authors

| Name | Roll No. |
|---|---|
| Muhammad Umair Ashraf | 271047570 |
| Talha Khan | 271045552 |
| Muhammad Talha Zulfiqar | 271046276 |

Dept. of Computer Science, Forman Christian College (A Chartered University), Lahore, Pakistan. Course CSCS 456.

This repository holds all code, notebooks (with their outputs), selection lists, results, figures and the report for the project.

## What we did

A small transformer predictor (7.9 M parameters) is trained on top of the frozen V-JEPA 2 ViT-L video encoder (326 M parameters). It reads the features of 8 past frames and predicts the features of the next 8 frames. We test it on busy South Asian traffic (IDD Temporal clips chosen for people and two-wheelers) and on structured roads (KITTI). We compare it against simple baselines, testing by drive with three seeds and 95% confidence intervals over drives.

**Main contribution:** a careful, fair evaluation, not a new model: (1) a benchmark of busy traffic clips with a script that rebuilds it, (2) a fair test protocol with strong simple baselines, and (3) the findings below.

## Main results

| Finding | Number | Where |
|---|---|---|
| Predictor vs constant guess (lower error) | 30.7% overall, 33.6% IDD, 22.5% KITTI | E3 |
| Predictor vs ridge regression | +0.6% [−0.4, +1.5] overall (a tie); +1.1% [+0.4, +1.8] on IDD | E3 |
| More training data (predictor vs ridge) | −7.2% at 100 clips, −2.1% at 200, +1.0% at 401 (IDD +1.7% [+1.1, +2.3]) | E9 |
| Transfer (error increase) | KITTI → IDD +53%, IDD → KITTI +14% | E4 |
| Motion direction (left / straight / right) | tracker 0.798 vs best latent probe 0.741; true future adds +0.007 [−0.020, +0.036] | E5, E8 |

All numbers are in `results/RESULTS_v2_final_3seeds.md` and in the saved notebook outputs (`notebooks/runs_with_outputs/`).

## Folder contents

| Folder | Contents |
|---|---|
| `notebooks/main/` | The notebooks to run. `JEPA_Experiments_v2.ipynb` = all experiments on subset_v2 (E1–E8). `JEPA_Experiments_v3.ipynb` = E9 on subset_v3. `JEPA_Traffic_Colab_3.ipynb` = the base pipeline (detector + tracker, encoder cache, predictor training, probes); the other two notebooks load it from Drive in their Stage A. |
| `notebooks/runs_with_outputs/` | The same notebooks as they ran on Colab, with all printed outputs. `v2_run3_final_with_E8.ipynb` holds the final 3-seed numbers (E1–E6, complexity slices, E8); `v3_run1_E9_data_scaling.ipynb` holds E9. Runs 1 and 2 are the earlier 1-seed and 3-seed runs. |
| `notebooks/earlier_versions/` | Earlier versions of the pipeline and the first experiment notebook on our first subset (kept for history). |
| `scripts/` | `make_subset_kitti.py` (19 KITTI windows), `make_subset_idd_v2.py` (scores IDD clips with YOLOv8n and builds subset_v2 / subset_v3), `make_kitti_ego_csv.py` (KITTI ego-motion for E6), `E8_cell.py` (the E8 code as a single cell). |
| `data_lists/` | `idd_scores_v2.csv` (detector scores of all 819 IDD clips), `subset_v2_selection.csv` and `subset_v3_selection.csv` (the chosen clips), `kitti_ego.csv` (ego-motion for E6). |
| `results/` | `RESULTS_v2_final_3seeds.md` = final results of every experiment. The other two files are earlier, preliminary runs. |
| `figures/` | Figures used in the report and paper. |
| `report/` | The 2-page final report and the 5-page IEEE-style paper (PDF and Word), and `source/` with the scripts that build them and the figures. |

## Experiments

| ID | Question | Status |
|---|---|---|
| E1 + E2 | Fair baselines (same-pass copy-last, ridge, frozen-future clip) and future-only targets on the official split | done, 3 seeds |
| E3 | 9-fold cross-validation by drive over all 25 drives, drive-level bootstrap intervals (main result) | done, 3 seeds (27 runs) |
| E4 | Transfer: train on one road type, test on the other | done, 3 seeds |
| E5 | Constant-velocity tracker baseline, probe table, label-threshold sweep | done |
| E6 | Is the motion label explained by the car's own motion? (KITTI) | done |
| Slices | Results by scene complexity (terciles) | done |
| E8 | Hard cases where the tracker is wrong; tracker + latent features | done. The run 3 output shows two E8b tables: the first one (tracker shift as a single `cv` feature) is not valid, because the probe could not learn the tracker's cut-offs; use the second, fixed one (`trk`). See `results/RESULTS_v2_final_3seeds.md`. |
| E9 | Data scaling on subset_v3: 25 / 50 / 100% of training clips | done, 2 seeds |
| E7 | Pooling sensitivity (4×4 / 16×16 tokens) | not run |

## How to reproduce

**1. Get the data (not included: licences and size).**
- KITTI raw data (synced + rectified) from https://www.cvlibs.net/datasets/kitti/raw_data.php, drives 2011_09_26 0009, 0051, 0059, 0093, 0096, 0117 and 2011_09_28 0002, including the OXTS files.
- IDD Temporal from https://insaan.iiit.ac.in/ (free registration).

**2. Build the subsets on a laptop** (Python with `opencv-python`, `numpy`, `ultralytics`). The scripts have Windows paths as defaults; change `SRC`, `OUT_ROOT` or the `--src/--out` arguments to your own folders.
```
python scripts/make_subset_kitti.py
python scripts/make_subset_idd_v2.py --weights yolov8n.pt
python scripts/make_subset_idd_v2.py --weights yolov8n.pt --out <folder>/subset_v3 --n_clips 400 --max_per_drive 30 --min_vru 1.5
python scripts/make_kitti_ego_csv.py
```
Zip each output folder as `subset_v2.zip` and `subset_v3.zip`. The chosen clips should match `data_lists/subset_v2_selection.csv` and `subset_v3_selection.csv`.

**3. Run on Google Colab (T4 GPU).**
- Put `subset_v2.zip`, `subset_v3.zip`, `kitti_ego.csv` and `JEPA_Traffic_Colab_3.ipynb` in `My Drive/JEPA_Traffic_Research/`.
- Open `notebooks/main/JEPA_Experiments_v2.ipynb`, choose a T4 GPU and run the cells in order (Stage A, Stage B, E1+E2, E3, E4, E5, E6, slices, E8) with `SEEDS = (0, 1, 2)`. With 3 seeds this takes roughly 3–4 hours.
- In a new session, open `notebooks/main/JEPA_Experiments_v3.ipynb` and run its three cells (about 1.5 hours).
- Results are written to `My Drive/JEPA_Traffic_Research/runs/v2/` and `runs/v3/` (`logs/exp/summary_*.csv`). After a disconnect, use Runtime → Run all: finished runs are loaded from Drive and not repeated.

## Notes and limitations
- Motion labels are pseudo-labels from YOLOv8n (COCO, no auto-rickshaw class) + ByteTrack.
- IDD frames are taken at every second frame, assuming a 15 fps source (not verified); KITTI is resampled from 10 to 7.5 fps.
- KITTI and IDD also differ in country and camera, not only in traffic structure. 25 drives, one encoder, a 1.07 s horizon.
