"""CivicTrace road-damage training (RDD2022, YOLO11n) — runs on Kaggle GPU.

Reads the YOLO-format RDD2022 dataset mounted at /kaggle/input, trains a
YOLO11n detector on the 4 damage classes (D00 longitudinal, D10 transverse,
D20 alligator, D40 pothole), and writes best.pt, results.csv and a metrics
summary to /kaggle/working/output so they come back as kernel output.

Path fix (learned from the failed 2026-11-11 run): the dataset's data.yaml
uses relative train/val paths, and YOLO resolves them against the working
directory instead of the yaml's folder, so training crashed with
"images not found, missing path '/kaggle/working/val/images'". This script
therefore never trains from the dataset's own yaml: it writes a fresh
data.yaml in /kaggle/working with ABSOLUTE train/val/test paths.

Settings (edit the constants at the top to change a run):
  EPOCHS         — training epochs (10 is a solid baseline on 47k images)
  COUNTRY_FILTER — None trains on every country; set e.g. ["India"] to
                   train on one country's images only (filenames carry a
                   country prefix, e.g. India_..., Japan_..., China_...)
"""
import json
import os
import shutil
import subprocess
import sys
from collections import Counter

DATASET_SLUG = "rdd2022-yolo-crackscan-v2"
EPOCHS = 10
IMG_SIZE = 640
BATCH = 16
COUNTRY_FILTER = None  # e.g. ["India"]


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


def load_yaml(data_yaml):
    import yaml
    with open(data_yaml) as f:
        return yaml.safe_load(f)


def resolve_split_dir(base, rel):
    """Resolve a split path from a data.yaml (e.g. '../train/images' or
    'train/images') against the dataset root `base`.

    Yaml-relative paths are tried first, then the same path with any leading
    '../' segments stripped (some exports write '../train/images' while the
    folders actually sit at the dataset root). Returns the first directory
    that exists, so a wrong guess fails loudly later instead of silently
    training on nothing.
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


def write_absolute_yaml(data_yaml, out_path):
    """Write a copy of a data.yaml with absolute train/val/test image dirs."""
    import yaml
    cfg = load_yaml(data_yaml)
    base = os.path.dirname(data_yaml)
    abs_cfg = {
        "path": base,
        "train": resolve_split_dir(base, cfg.get("train")),
        "val": resolve_split_dir(base, cfg.get("val") or cfg.get("valid")),
        "test": resolve_split_dir(base, cfg.get("test")),
        "nc": cfg["nc"],
        "names": cfg["names"],
    }
    abs_cfg = {k: v for k, v in abs_cfg.items() if v is not None}
    with open(out_path, "w") as f:
        yaml.safe_dump(abs_cfg, f)
    return out_path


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


def build_filtered_dataset(data_yaml, countries):
    """Copy only the chosen countries' images/labels into a new dataset.

    Takes the ORIGINAL dataset yaml (its folder is the dataset root).
    The new yaml uses absolute paths.
    """
    import yaml
    base = os.path.dirname(data_yaml)
    cfg = load_yaml(data_yaml)
    out = "/kaggle/working/rdd_filtered"
    for split in ("train", "val", "test"):
        src_img = os.path.join(base, split, "images")
        src_lbl = os.path.join(base, split, "labels")
        dst_img = os.path.join(out, split, "images")
        dst_lbl = os.path.join(out, split, "labels")
        os.makedirs(dst_img, exist_ok=True)
        os.makedirs(dst_lbl, exist_ok=True)
        if not os.path.isdir(src_img):
            continue
        for name in os.listdir(src_img):
            if not any(name.lower().startswith(c.lower()) for c in countries):
                continue
            shutil.copy2(os.path.join(src_img, name), os.path.join(dst_img, name))
            lbl = os.path.splitext(name)[0] + ".txt"
            src = os.path.join(src_lbl, lbl)
            if os.path.exists(src):
                shutil.copy2(src, os.path.join(dst_lbl, lbl))
    new_yaml = os.path.join(out, "data.yaml")
    with open(new_yaml, "w") as f:
        yaml.safe_dump({
            "path": out,
            "train": os.path.join(out, "train", "images"),
            "val": os.path.join(out, "val", "images"),
            "test": os.path.join(out, "test", "images"),
            "nc": cfg["nc"],
            "names": cfg["names"],
        }, f)
    return new_yaml


def main():
    orig_yaml = find_data_yaml()
    print(f"Dataset found: {orig_yaml}", flush=True)
    cfg = load_yaml(orig_yaml)
    print(f"Classes ({cfg['nc']}): {cfg['names']}", flush=True)
    base = os.path.dirname(orig_yaml)
    train_dir = resolve_split_dir(base, cfg.get("train"))
    val_dir = resolve_split_dir(base, cfg.get("val") or cfg.get("valid"))
    test_dir = resolve_split_dir(base, cfg.get("test"))
    print(f"Resolved splits: train={train_dir} val={val_dir} test={test_dir}", flush=True)
    for label, img_dir in (("train", train_dir), ("val", val_dir), ("test", test_dir)):
        if img_dir is None:
            continue
        n_img, cls = count_split(os.path.dirname(img_dir))
        print(f"  {label}: {n_img} images, label counts per class: {cls}", flush=True)

    if COUNTRY_FILTER:
        print(f"Filtering to countries: {COUNTRY_FILTER}", flush=True)
        data_yaml = build_filtered_dataset(orig_yaml, COUNTRY_FILTER)
        print(f"Filtered dataset at: {data_yaml}", flush=True)
        for split in ("train", "val", "test"):
            n_img, cls = count_split(os.path.join("/kaggle/working/rdd_filtered", split))
            print(f"  filtered {split}: {n_img} images, {cls}", flush=True)
    else:
        data_yaml = write_absolute_yaml(orig_yaml, "/kaggle/working/rdd_data.yaml")
        print(f"Training from absolute-path yaml: {data_yaml}", flush=True)

    if not COUNTRY_FILTER:
        n_train = count_split(os.path.dirname(train_dir))[0] if train_dir else 0
        if n_train == 0:
            raise RuntimeError(
                f"No train images resolved from {orig_yaml} "
                f"(tried {train_dir}). Aborting before training.")
    else:
        n_filt, _ = count_split("/kaggle/working/rdd_filtered/train")
        if n_filt == 0:
            raise RuntimeError(
                f"No {COUNTRY_FILTER} train images found. Aborting.")

    model = YOLO("yolo11n.pt")
    results = model.train(
        data=data_yaml,
        epochs=EPOCHS,
        imgsz=IMG_SIZE,
        batch=BATCH,
        device=0,
        workers=2,
        project="/kaggle/working/runs",
        name="road-damage",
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
        "country_filter": COUNTRY_FILTER,
        "classes": cfg["names"],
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
            for name, v in zip(cfg["names"], metrics.box.ap50)
        }
    except Exception as exc:
        print(f"WARNING: per-class validation failed ({exc}); "
              "keeping training-run metrics.", flush=True)
    # When training on all countries, also score the India-only val split:
    # India's roads are the closest proxy for Islamabad, so this is the
    # honest number for local performance.
    if COUNTRY_FILTER is None:
        print("Evaluating on India-only val split (closest proxy for Pakistan)...", flush=True)
        try:
            india_yaml = build_filtered_dataset(orig_yaml, ["India"])
            india_metrics = model.val(data=india_yaml, split="val")
            summary["india_map50"] = round(float(india_metrics.box.map50), 4)
            summary["india_map50_95"] = round(float(india_metrics.box.map), 4)
            print(f"India-only val: mAP50={summary['india_map50']}, "
                  f"mAP50-95={summary['india_map50_95']}", flush=True)
        except Exception as exc:
            print(f"WARNING: India-only evaluation failed ({exc}).", flush=True)
    with open(os.path.join(out_dir, "metrics.json"), "w") as f:
        json.dump(summary, f, indent=2)
    print("TRAINING DONE", flush=True)
    print(json.dumps(summary, indent=2), flush=True)
    print(f"Files in {out_dir}: {os.listdir(out_dir)}", flush=True)


if __name__ == "__main__":
    main()
