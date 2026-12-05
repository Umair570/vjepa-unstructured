import os, re, random, shutil
from pathlib import Path
import cv2

# ---------------- settings (already filled in for your laptop) ----------------
SRC = Path(r"D:\research_data\kitti")
OUT_ROOT = Path(r"D:\research_data\subset")      # same folder as the IDD subset -> one zip with both
DOMAIN = "structured"
SRC_FPS = 10              # KITTI is recorded at 10 Hz
TARGET_FPS = 7.5          # = IDD (15 fps source, every 2nd frame) so both datasets have the same frame rate
FRAMES_PER_SEQ = 100
MAX_PER_DRIVE = 3         # up to 3 non-overlapping windows from each drive
MAX_W = 960
SEED = 42
# -------------------------------------------------------------------------------

IMG = {".jpg", ".jpeg", ".png"}
nat = lambda s: [int(t) if t.isdigit() else t.lower() for t in re.split(r"(\d+)", str(s))]
random.seed(SEED)

# raw-frame offsets that sample the 10 Hz video at 7.5 fps (timing error is at most 1/3 of a frame = 33 ms)
offsets = [round(k * SRC_FPS / TARGET_FPS) for k in range(FRAMES_PER_SEQ)]
span = offsets[-1] + 1

def crop16x9(im):
    h, w = im.shape[:2]
    tw = int(h * 16 / 9)
    if w > tw:
        x0 = (w - tw) // 2
        im = im[:, x0:x0 + tw]
    return im

def drive_tag(name):
    m = re.search(r"(\d{4})_(\d{2})_(\d{2})_drive_(\d+)", name)
    return f"k{m.group(2)}{m.group(3)}_{m.group(4)}" if m else re.sub(r"\W+", "_", name)

windows = []
for d, _, files in os.walk(SRC):
    d = Path(d)
    if not (d.name == "data" and d.parent.name == "image_02"):      # left colour camera only
        continue
    imgs = sorted([f for f in files if Path(f).suffix.lower() in IMG], key=nat)
    tag = drive_tag(d.parent.parent.name)
    if len(imgs) < span:
        print(f"skipping {tag}: only {len(imgs)} frames (need {span})")
        continue
    starts = list(range(0, len(imgs) - span + 1, span))
    random.shuffle(starts)
    for w, s in enumerate(sorted(starts[:MAX_PER_DRIVE])):
        windows.append((tag, w, d, [imgs[s + o] for o in offsets]))

print(f"{len(windows)} windows from {len(set(t for t, *_ in windows))} drives")
assert windows, "No frames found - check SRC and that the drives contain image_02/data/*.png"

target = OUT_ROOT / DOMAIN
if target.exists():
    shutil.rmtree(target)                          # start clean so reruns never mix old and new clips

total = 0
for tag, w, d, files in windows:
    out = target / f"{tag}__w{w}"
    out.mkdir(parents=True, exist_ok=True)
    for k, f in enumerate(files):
        im = cv2.imread(str(d / f))
        if im is None:
            continue
        im = crop16x9(im)
        h, wd = im.shape[:2]
        if wd > MAX_W:
            im = cv2.resize(im, (MAX_W, int(h * MAX_W / wd)), interpolation=cv2.INTER_AREA)
        cv2.imwrite(str(out / f"{k:06d}.jpg"), im, [cv2.IMWRITE_JPEG_QUALITY, 90])
        total += 1
    print(f"{out.name}  <- {d.parent.parent.name}")

shutil.make_archive(str(OUT_ROOT), "zip", OUT_ROOT)
print(f"Done: {total} frames for '{DOMAIN}'.")
print(f"Zip: {OUT_ROOT}.zip  (contains: {sorted(p.name for p in OUT_ROOT.iterdir() if p.is_dir())})")