"""CivicTrace road-damage India-only evaluation — runs on Kaggle GPU.

Scores the already-trained road-damage model (YOLO11n, mAP50 0.4599 on the
full RDD2022 val split) on the India-only val split only. India's roads are
the closest proxy for Islamabad, so this is the honest local-performance
number for the semester project — the one still outstanding after both
models were delivered on 2026-11-12.

How it gets its inputs (no dataset upload needed):
  - RDD2022 dataset: attached as a normal dataset source.
  - Trained weights: attached as a KERNEL source — the output of the
    training kernel `hussnain0702/civictrace-road-damage-training`
    (its output/best.pt). See kernel-metadata.json `kernel_sources`.
    kg.py's kernels-push passes `kernel_sources` through as
    kernel_data_sources, so the weights mount under /kaggle/input.
    The script walks /kaggle/input to find best.pt, so the exact mount
    folder name does not matter.

What it writes: /kaggle/working/output/india_metrics.json with
india_map50, india_map50_95, per-class AP50 and the India val image count.
Val-only run: no training, so it should finish well inside 1 GPU hour.
Quota checked 2026-11-12 ~07:30 PKT: 3.73h of 30h used, ~26.3h left,
refreshing 2026-11-14 00:00 UTC — the eval fits easily.
"""
import json
import os
import shutil
import subprocess
import sys

DATASET_SLUG = "rdd2022-yolo-crackscan-v2"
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
    raise FileNotFoundError("RDD2022 data.yaml not found under /kaggle/input")


def find_best_pt():
    """Find the trained weights from the training kernel's attached output."""
    candidates = []
    for root, _dirs, files in os.walk("/kaggle/input"):
        if "best.pt" in files and DATASET_SLUG not in root:
            candidates.append(os.path.join(root, "best.pt"))
    if not candidates:
        raise FileNotFoundError(
            "best.pt not found under /kaggle/input — check that the "
            "kernel_sources entry in kernel-metadata.json attached the "
            "training kernel's output.")
    # Prefer a path that came from the training kernel if there are several.
    candidates.sort(key=lambda p: ("training" in p.lower()), reverse=True)
    return candidates[0]


def load_yaml(data_yaml):
    import yaml
    with open(data_yaml) as f:
        return yaml.safe_load(f)


def build_india_val_yaml(data_yaml):
    """Copy only India-prefixed val images/labels into a small dataset.

    Only the val split is copied (train/test are not needed for scoring),
    so this stays fast. Filenames carry a country prefix (India_...).
    """
    import yaml
    base = os.path.dirname(data_yaml)
    cfg = load_yaml(data_yaml)
    out = "/kaggle/working/rdd_india_val"
    src_img = os.path.join(base, "val", "images")
    src_lbl = os.path.join(base, "val", "labels")
    # Some exports name the split "valid" instead of "val".
    if not os.path.isdir(src_img):
        src_img = os.path.join(base, "valid", "images")
        src_lbl = os.path.join(base, "valid", "labels")
    dst_img = os.path.join(out, "val", "images")
    dst_lbl = os.path.join(out, "val", "labels")
    os.makedirs(dst_img, exist_ok=True)
    os.makedirs(dst_lbl, exist_ok=True)
    n = 0
    for name in os.listdir(src_img):
        if not name.lower().startswith("india"):
            continue
        shutil.copy2(os.path.join(src_img, name), os.path.join(dst_img, name))
        lbl = os.path.splitext(name)[0] + ".txt"
        src = os.path.join(src_lbl, lbl)
        if os.path.exists(src):
            shutil.copy2(src, os.path.join(dst_lbl, lbl))
        n += 1
    if n == 0:
        raise RuntimeError("No India-prefixed val images found.")
    new_yaml = os.path.join(out, "data.yaml")
    with open(new_yaml, "w") as f:
        yaml.safe_dump({
            "path": out,
            "train": dst_img,  # unused by val, but YOLO expects the key
            "val": dst_img,
            "nc": cfg["nc"],
            "names": cfg["names"],
        }, f)
    return new_yaml, n


def main():
    data_yaml = find_data_yaml()
    print(f"Dataset found: {data_yaml}", flush=True)
    best_pt = find_best_pt()
    print(f"Weights found: {best_pt} "
          f"({os.path.getsize(best_pt)} bytes)", flush=True)
    india_yaml, n_india = build_india_val_yaml(data_yaml)
    print(f"India-only val split: {n_india} images", flush=True)

    model = YOLO(best_pt)
    metrics = model.val(
        data=india_yaml, split="val",
        imgsz=IMG_SIZE, batch=BATCH, device=0,
    )
    summary = {
        "model": "yolo11n",
        "weights": "ai/models/road-damage/best.pt (commit 10aaf339)",
        "dataset": DATASET_SLUG,
        "split": "India-only val (closest proxy for Islamabad)",
        "n_india_val_images": n_india,
        "india_map50": round(float(metrics.box.map50), 4),
        "india_map50_95": round(float(metrics.box.map), 4),
        "india_precision": round(float(metrics.box.mp), 4),
        "india_recall": round(float(metrics.box.mr), 4),
        "per_class_ap50": {
            name: round(float(v), 4)
            for name, v in zip(
                ["D00", "D10", "D20", "D40"], metrics.box.ap50)
        },
        "note": "Full-val mAP50 for the same weights is 0.4599; "
                "this number is the India-only subset of that val split.",
    }
    out_dir = "/kaggle/working/output"
    os.makedirs(out_dir, exist_ok=True)
    with open(os.path.join(out_dir, "india_metrics.json"), "w") as f:
        json.dump(summary, f, indent=2)
    print("INDIA EVAL DONE", flush=True)
    print(json.dumps(summary, indent=2), flush=True)


if __name__ == "__main__":
    main()
