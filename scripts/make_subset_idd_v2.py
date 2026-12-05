# Builds subset_v2: IDD clips chosen for vulnerable road users (people, motorcycles, bicycles), plus the same 19 KITTI windows.
# Run on the LAPTOP:  python make_subset_idd_v2.py --weights <path to yolov8n.pt>
# Step 1 scores every IDD clip with YOLOv8n (cached in SCORES, so reruns skip it). Step 2 selects and writes the subset.
# The old subset (D:\research_data\subset and subset.zip) is NOT touched.
import os, re, shutil, argparse, collections, csv
from pathlib import Path
import cv2, numpy as np

ap = argparse.ArgumentParser()
ap.add_argument("--src", default=r"E:\research_data\idd_temporal")
ap.add_argument("--kitti", default=r"D:\research_data\subset\structured")      # reuse the 19 KITTI windows already built
ap.add_argument("--out", default=r"D:\research_data\subset_v2")
ap.add_argument("--scores", default=r"D:\research_data\idd_scores_v2.csv")
ap.add_argument("--weights", required=True)
ap.add_argument("--n_clips", type=int, default=240)        # target number of IDD clips
ap.add_argument("--max_per_drive", type=int, default=16)
ap.add_argument("--min_vru", type=float, default=3.0)      # min mean (people + motorcycles + bicycles) per scored frame
args = ap.parse_args()

STEP, CLIP_FRAMES, MAX_W = 2, 16, 960
NEED = 1 + (CLIP_FRAMES - 1) * STEP                        # 31 raw frames
SCORE_IDX = (0, 10, 20, 30)                                # raw frames scored per clip (all are kept by STEP=2)
COCO = {0: "person", 1: "bicycle", 2: "car", 3: "motorcycle", 5: "bus", 7: "truck"}
IMG = {".jpg", ".jpeg", ".png"}

def order_clip(files):                                     # same as make_subset_idd.py
    plain, keyed = [], []
    for f in files:
        stem = Path(f).stem
        if stem.isdigit(): plain.append((int(stem), f))
        elif re.fullmatch(r"\d+_leftImg8bit", stem): keyed.append((int(stem.split("_")[0]), f))
        else: return None
    plain.sort(); nums = [n for n, _ in plain]; seq = [f for _, f in plain]
    for key_num, f in keyed:
        if key_num in nums: continue
        hole = next((i for i in range(len(nums) - 1) if nums[i + 1] - nums[i] == 2), None)
        if hole is None: return None
        seq.insert(hole + 1, f); nums.insert(hole + 1, nums[hole] + 1)
    if any(b - a != 1 for a, b in zip(nums, nums[1:])): return None
    return seq, nums

def is_continuous(d, seq):                                 # same rule as make_subset_idd.py
    g = [cv2.resize(cv2.imread(str(d / f), cv2.IMREAD_REDUCED_GRAYSCALE_4), (80, 45)).astype(np.float32) for f in seq]
    diff = np.array([np.abs(g[i + 1] - g[i]).mean() for i in range(len(g) - 1)])
    return diff.max() <= 4 * np.median(diff) + 2.0

def crop16x9(im):
    h, w = im.shape[:2]; tw = int(h * 16 / 9)
    return im[:, (w - tw) // 2:(w - tw) // 2 + tw] if w > tw else im

clips = []
for d, _, files in os.walk(args.src):
    if sum(1 for f in files if Path(f).suffix.lower() in IMG) >= NEED:
        clips.append(Path(d))
clips.sort()
print(f"{len(clips)} clip folders with >= {NEED} frames")

# ---------- step 1: score (cached) ----------
done = {}
if os.path.exists(args.scores):
    with open(args.scores) as fh: done = {r["clip"]: r for r in csv.DictReader(fh)}
todo = [c for c in clips if str(c) not in done]
if todo:
    import torch; torch.set_num_threads(os.cpu_count())
    from ultralytics import YOLO
    model = YOLO(args.weights)
    new = not os.path.exists(args.scores)
    with open(args.scores, "a", newline="") as fh:
        wr = csv.writer(fh)
        if new: wr.writerow(["clip", "drive", "ok", "first", "last"] + list(COCO.values()))
        for i, d in enumerate(todo):
            r = order_clip([f for f in os.listdir(d) if Path(f).suffix.lower() in IMG])
            if r is None or len(r[0]) < NEED:
                wr.writerow([str(d), d.parent.name, 0, -1, -1] + [0] * len(COCO)); continue
            seq, nums = r[0][:NEED], r[1][:NEED]
            cnt = collections.Counter()
            for k in SCORE_IDX:
                res = model.predict(str(d / seq[k]), imgsz=640, conf=0.30, classes=list(COCO), verbose=False, device="cpu")[0]
                cnt.update(int(c) for c in res.boxes.cls.tolist())
            wr.writerow([str(d), d.parent.name, 1, nums[0], nums[-1]] + [cnt[k] / len(SCORE_IDX) for k in COCO])
            if i % 50 == 0: print(f"  scored {i + 1}/{len(todo)}", flush=True); fh.flush()
    with open(args.scores) as fh: done = {r["clip"]: r for r in csv.DictReader(fh)}

# ---------- step 2: select ----------
rows = [r for r in done.values() if r["ok"] == "1"]
for r in rows:
    r["vru"] = float(r["person"]) + float(r["motorcycle"]) + float(r["bicycle"])
rows.sort(key=lambda r: -r["vru"])
taken, per_drive, chosen, rej = collections.defaultdict(list), collections.Counter(), [], collections.Counter()
for r in rows:
    if len(chosen) >= args.n_clips: break
    if r["vru"] < args.min_vru: rej["below min_vru"] += 1; continue
    if per_drive[r["drive"]] >= args.max_per_drive: rej["drive cap"] += 1; continue
    lo, hi = int(r["first"]), int(r["last"])
    if any(lo <= h and l <= hi for l, h in taken[r["drive"]]): rej["overlaps chosen clip"] += 1; continue
    d = Path(r["clip"]); seq = order_clip([f for f in os.listdir(d) if Path(f).suffix.lower() in IMG])[0][:NEED]
    if not is_continuous(d, seq): rej["not continuous"] += 1; continue
    taken[r["drive"]].append((lo, hi)); per_drive[r["drive"]] += 1; chosen.append((r, seq))
print(f"chosen {len(chosen)} clips from {len(per_drive)} drives | skipped: {dict(rej)}")
assert len(chosen) >= 100, "too few clips - lower --min_vru or raise --max_per_drive"

# ---------- step 3: write ----------
out = Path(args.out)
if out.exists(): shutil.rmtree(out)                        # only the v2 folder
shutil.copytree(args.kitti, out / "structured")
total = 0
for r, seq in chosen:
    d = Path(r["clip"]); o = out / "unstructured" / f"d{d.parent.name}__c{d.name.split('_')[0]}"; o.mkdir(parents=True)
    for k, f in enumerate(seq[::STEP]):
        im = crop16x9(cv2.imread(str(d / f))); h, w = im.shape[:2]
        if w > MAX_W: im = cv2.resize(im, (MAX_W, int(h * MAX_W / w)), interpolation=cv2.INTER_AREA)
        cv2.imwrite(str(o / f"{k:06d}.jpg"), im, [cv2.IMWRITE_JPEG_QUALITY, 90]); total += 1
with open(out.parent / f"{out.name}_selection.csv", "w", newline="") as fh:   # subset_v2_selection.csv, subset_v3_selection.csv, ...
    wr = csv.writer(fh); wr.writerow(["folder", "drive", "vru_per_frame", "person", "motorcycle", "bicycle", "car", "bus", "truck"])
    for r, _ in chosen:
        d = Path(r["clip"])
        wr.writerow([f"d{d.parent.name}__c{d.name.split('_')[0]}", r["drive"], f"{r['vru']:.2f}"] + [r[k] for k in ("person", "motorcycle", "bicycle", "car", "bus", "truck")])
shutil.make_archive(str(out), "zip", out)
print(f"IDD: {len(chosen)} clips, {total} frames | per drive: {dict(sorted(per_drive.items()))}")
print(f"Zip: {out}.zip")
