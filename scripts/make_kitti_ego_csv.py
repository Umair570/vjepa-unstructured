# Run on the LAPTOP (not in Colab). Reads the KITTI OXTS text files for exactly the frames stored in subset.zip and writes
# kitti_ego.csv (about 1,900 rows, ~150 KB). Upload that CSV to  My Drive/JEPA_Traffic_Research/  for experiment E6.
# The window selection is a copy of make_subset_kitti.py (same seed, same walk), so the rows match the subset folders.
import os, re, random, csv
from pathlib import Path

SRC = Path(r"D:\research_data\kitti")
OUT = Path(r"D:\research_data\kitti_ego.csv")
SRC_FPS, TARGET_FPS, FRAMES_PER_SEQ, MAX_PER_DRIVE, SEED = 10, 7.5, 100, 3, 42   # must equal make_subset_kitti.py
IMG = {".jpg", ".jpeg", ".png"}
nat = lambda s: [int(t) if t.isdigit() else t.lower() for t in re.split(r"(\d+)", str(s))]
random.seed(SEED)
offsets = [round(k * SRC_FPS / TARGET_FPS) for k in range(FRAMES_PER_SEQ)]
span = offsets[-1] + 1

def drive_tag(name):
    m = re.search(r"(\d{4})_(\d{2})_(\d{2})_drive_(\d+)", name)
    return f"k{m.group(2)}{m.group(3)}_{m.group(4)}"

windows = []
for d, _, files in os.walk(SRC):
    d = Path(d)
    if not (d.name == "data" and d.parent.name == "image_02"):
        continue
    imgs = sorted([f for f in files if Path(f).suffix.lower() in IMG], key=nat)
    if len(imgs) < span:
        continue
    starts = list(range(0, len(imgs) - span + 1, span))
    random.shuffle(starts)
    for w, s in enumerate(sorted(starts[:MAX_PER_DRIVE])):
        windows.append((drive_tag(d.parent.parent.name), w, d.parent.parent, [imgs[s + o] for o in offsets]))

# OXTS packet fields (0-based): 8 vf forward velocity, 9 vl left velocity, 14 af forward accel, 15 al left accel, 19 wz yaw rate
rows = 0
with open(OUT, "w", newline="") as fh:
    wr = csv.writer(fh); wr.writerow(["window", "k", "vf", "vl", "wz", "af", "al"])
    for tag, w, drive_dir, files in windows:
        for k, f in enumerate(files):
            v = [float(x) for x in (drive_dir / "oxts" / "data" / (Path(f).stem + ".txt")).read_text().split()]
            wr.writerow([f"{tag}__w{w}", k, v[8], v[9], v[19], v[14], v[15]]); rows += 1
print(f"{len(windows)} windows, {rows} rows -> {OUT}")
assert len(windows) == 19 and rows == 1900, "expected 19 windows / 1,900 rows like the subset"
