"""CivicTrace litter training (TACO, YOLO11n) — runs on Kaggle GPU.

Reads the YOLO-format TACO dataset mounted at /kaggle/input. TACO ships
with 18 classes over only ~1,500 images, which is too thin per class, so
this script narrows it to the 6 most common street-litter classes, remaps
their labels, and trains a YOLO11n detector on those. It writes best.pt,
results.csv and a metrics summary to /kaggle/working/output so they come
back as kernel output.

Path fix (learned from the failed 2026-11-11 run): the dataset's data.yaml
writes train/val/test as '../train/images', '../valid/images',
'../test/images', but those folders actually sit at the dataset root, so
the old script resolved them one level too high and built an empty narrowed
dataset — training crashed 36 seconds in with
"Error loading data from /kaggle/working/taco_narrowed/train/images".
This script resolves every split with resolve_split_dir, which also tries
the path with leading '../' segments stripped, and it aborts loudly if the
narrowed dataset ends up empty instead of letting YOLO fail cryptically.

Settings (edit the constants at the top to change a run):
  KEEP_CLASSES — the classes to train on (must match names in data.yaml)
  EPOCHS       — training epochs (50 is plenty on ~1,500 images)
"""
import json
import os
import shutil
import subprocess
import sys
from collections import Counter

DATASET_SLUG = "taco-dataset-yolo-format"
KEEP_CLASSES = ["Bottle", "Can", "Paper", "Plastic bag - wrapper", "Cup", "Carton"]
EPOCHS = 50
IMG_SIZE = 640
BATCH = 16


def ensure_ultralytics():
    try:
        import ultralytics  # noqa: F401
    except ImportError:
        print("ultralytics not installed, installing...", flush=True)
        subprocess.check_call(
            [sys.executable, "-m", "pip", "install", "-q", "ultralytics"])


ensure_ultralytics()
from ultralytics import YOLO  # noqa: E402


def find_data_yaml():
    for root, _dirs, files in os.walk("/kaggle/input"):
        if "data.yaml" in files and DATASET_SLUG in root:
            return os.path.join(root, "data.yaml")
    raise FileNotFoundError("TACO data.yaml not found under /kaggle/input")


def load_yaml(path):
    import yaml
    with open(path) as f:
        return yaml.safe_load(f)


def resolve_split_dir(base, rel):
    """Resolve a split path from a data.yaml (e.g. '../train/images' or
    'train/images') against the dataset root `base`.

    Yaml-relative paths are tried first, then the same path with any leading
    '../' segments stripped (some exports write '../train/images' while the
    folders actually sit at the dataset root). Returns the first directory
    that exists.
    """
    if not rel:
        return None
    if os.path.isabs(rel) and os.path.isdir(rel):
        return rel
    cand = os.path.normpath(os.path.join(base, rel))
    if os.path.isdir(cand):
        return cand
    stripped = rel
    while stripped.startswith("../") or stripped.startswith("..\\"):
        stripped = stripped[3:]
    cand2 = os.path.normpath(os.path.join(base, stripped))
    if os.path.isdir(cand2):
        return cand2
    return cand


def count_split(split_dir):
    img_dir = os.path.join(split_dir, "images")
    lbl_dir = os.path.join(split_dir, "labels")
    n_img = len(os.listdir(img_dir)) if os.path.isdir(img_dir) else 0
    cls = Counter()
    if os.path.isdir(lbl_dir):
        for name in os.listdir(lbl_dir):
            if not name.endswith(".txt"):
                continue
            with open(os.path.join(lbl_dir, name)) as f:
                for line in f:
                    parts = line.split()
                    if parts:
                        cls[int(parts[0])] += 1
    return n_img, dict(cls)


def build_narrowed_dataset(data_yaml):
    """Copy only KEEP_CLASSES into a new dataset with remapped label ids."""
    import yaml
    cfg = load_yaml(data_yaml)
    base = os.path.dirname(data_yaml)
    keep_idx = {cfg["names"].index(name): i for i, name in enumerate(KEEP_CLASSES)}
    print(f"Original classes ({cfg['nc']}): {cfg['names']}", flush=True)
    print(f"Keeping {len(KEEP_CLASSES)}: {KEEP_CLASSES}", flush=True)
    out = "/kaggle/working/taco_narrowed"
    split_paths = {
        "train": cfg.get("train"),
        "val": cfg.get("val") or cfg.get("valid"),
        "test": cfg.get("test"),
    }
    new_paths = {}
    total_kept = 0
    for split, rel in split_paths.items():
        if not rel:
            continue
        src_img = resolve_split_dir(base, rel)
        src_lbl = src_img.replace(os.sep + "images", os.sep + "labels")
        dst_img = os.path.join(out, split, "images")
        dst_lbl = os.path.join(out, split, "labels")
        os.makedirs(dst_img, exist_ok=True)
        os.makedirs(dst_lbl, exist_ok=True)
        print(f"  {split}: source images dir = {src_img}", flush=True)
        if not os.path.isdir(src_img):
            print(f"  WARNING: {split} images dir not found, skipping", flush=True)
            continue
        for name in os.listdir(src_img):
            lbl = os.path.splitext(name)[0] + ".txt"
            src_lbl_file = os.path.join(src_lbl, lbl)
            if not os.path.exists(src_lbl_file):
                continue
            with open(src_lbl_file) as f:
                lines = [ln.split() for ln in f if ln.strip()]
            kept_lines = []
            for parts in lines:
                old = int(parts[0])
                if old in keep_idx:
                    kept_lines.append(
                        " ".join([str(keep_idx[old])] + parts[1:]))
            if not kept_lines:
                continue
            shutil.copy2(os.path.join(src_img, name), os.path.join(dst_img, name))
            with open(os.path.join(dst_lbl, lbl), "w") as f:
                f.write("\n".join(kept_lines) + "\n")
            total_kept += 1
        new_paths[split] = dst_img
        n_img, cls = count_split(os.path.join(out, split))
        print(f"  narrowed {split}: {n_img} images, label counts: {cls}", flush=True)
    if total_kept == 0:
        raise RuntimeError(
            "Narrowed dataset is empty: no images kept for "
            f"{KEEP_CLASSES}. Check that the source split dirs resolved "
            f"correctly from {data_yaml}. Aborting before training.")
    new_yaml = os.path.join(out, "data.yaml")
    with open(new_yaml, "w") as f:
        yaml.safe_dump({
            "path": out,
            "train": new_paths.get("train", ""),
            "val": new_paths.get("val", ""),
            "test": new_paths.get("test", ""),
            "nc": len(KEEP_CLASSES),
            "names": KEEP_CLASSES,
        }, f)
    return new_yaml


def main():
    orig_yaml = find_data_yaml()
    print(f"Dataset found: {orig_yaml}", flush=True)
    cfg = load_yaml(orig_yaml)
    base = os.path.dirname(orig_yaml)
    for split, rel in (("train", cfg.get("train")), ("val", cfg.get("val") or cfg.get("valid")), ("test", cfg.get("test"))):
        if not rel:
            continue
        src_img = resolve_split_dir(base, rel)
        print(f"  original {split}: resolved images dir = {src_img}", flush=True)
        n_img, cls = count_split(os.path.dirname(src_img)) if src_img else (0, {})
        print(f"  original {split}: {n_img} images, label counts per class: {cls}", flush=True)

    data_yaml = build_narrowed_dataset(orig_yaml)
    print(f"Narrowed dataset at: {data_yaml}", flush=True)

    model = YOLO("yolo11n.pt")
    results = model.train(
        data=data_yaml,
        epochs=EPOCHS,
        imgsz=IMG_SIZE,
        batch=BATCH,
        device=0,
        workers=2,
        project="/kaggle/working/runs",
        name="litter",
    )

    out_dir = "/kaggle/working/output"
    os.makedirs(out_dir, exist_ok=True)
    run_dir = results.save_dir
    best = os.path.join(run_dir, "weights", "best.pt")
    shutil.copy2(best, os.path.join(out_dir, "best.pt"))
    results_csv = os.path.join(run_dir, "results.csv")
    if os.path.exists(results_csv):
        shutil.copy2(results_csv, os.path.join(out_dir, "results.csv"))
    # Headline metrics come from the training run itself (plain scalars).
    # An earlier version read metrics.box.p / .r after model.val(), but
    # those are per-class arrays, so float() crashed and the run ended in
    # error AFTER training had finished — the weights were fine, only the
    # metrics file was lost. Per-class AP is now best-effort and guarded.
    rd = results.results_dict or {}
    summary = {
        "model": "yolo11n",
        "dataset": DATASET_SLUG,
        "epochs": EPOCHS,
        "img_size": IMG_SIZE,
        "batch": BATCH,
        "classes": KEEP_CLASSES,
        "map50": round(float(rd.get("metrics/mAP50(B)", 0)), 4),
        "map50_95": round(float(rd.get("metrics/mAP50-95(B)", 0)), 4),
        "precision": round(float(rd.get("metrics/precision(B)", 0)), 4),
        "recall": round(float(rd.get("metrics/recall(B)", 0)), 4),
        "per_class_ap50": {},
    }
    try:
        metrics = model.val(data=data_yaml, split="val")
        summary["per_class_ap50"] = {
            name: round(float(v), 4)
            for name, v in zip(KEEP_CLASSES, metrics.box.ap50)
        }
    except Exception as exc:
        print(f"WARNING: per-class validation failed ({exc}); "
              "keeping training-run metrics.", flush=True)
    with open(os.path.join(out_dir, "metrics.json"), "w") as f:
        json.dump(summary, f, indent=2)
    print("TRAINING DONE", flush=True)
    print(json.dumps(summary, indent=2), flush=True)
    print(f"Files in {out_dir}: {os.listdir(out_dir)}", flush=True)


if __name__ == "__main__":
    main()
