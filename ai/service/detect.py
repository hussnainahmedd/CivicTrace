"""ONNX detection for the CivicTrace AI service (Day 2, 2026-11-17).

Runs the two trained YOLO11n models — road damage (RDD2022, 4 classes)
and litter (TACO, 6 classes) — as exported ONNX files, with
onnxruntime only: no torch at runtime, so the service fits Render's
free tier (512 MB RAM) and cold-starts in seconds, not minutes.

The exported models take a static 640x640 RGB input and return
(1, 4 + num_classes, 8400): centre-x, centre-y, width, height plus
one score per class (no separate objectness score in YOLO11).
"""

from __future__ import annotations

import os
from dataclasses import dataclass

import numpy as np
import onnxruntime as ort
from PIL import Image

IMG_SIZE = 640
CONF_THRESHOLD = 0.30
NMS_IOU_THRESHOLD = 0.45
MAX_DETECTIONS = 20

# RDD2022 damage codes, with the plain-English name the card shows.
ROAD_CLASSES = [
    ("D00", "Longitudinal crack"),
    ("D10", "Transverse crack"),
    ("D20", "Alligator crack"),
    ("D40", "Pothole"),
]

LITTER_CLASSES = [
    ("Bottle", "Bottle"),
    ("Can", "Can"),
    ("Paper", "Paper"),
    ("Plastic bag - wrapper", "Plastic bag / wrapper"),
    ("Cup", "Cup"),
    ("Carton", "Carton"),
]


@dataclass
class Detection:
    label: str
    display: str
    confidence: float
    bbox: dict[str, int]  # x_min/y_min/x_max/y_max, original-image pixels


@dataclass
class ModelResult:
    model: str
    detections: list[Detection]

    @property
    def count(self) -> int:
        return len(self.detections)

    @property
    def top_confidence(self) -> float | None:
        if not self.detections:
            return None
        return max(d.confidence for d in self.detections)


def _letterbox(image: Image.Image) -> tuple[np.ndarray, float, int, int]:
    """Resize to 640x640 keeping aspect ratio (grey padding), return
    the CHW float tensor plus the scale and padding used, so boxes
    can be mapped back to the original image."""
    width, height = image.size
    scale = min(IMG_SIZE / width, IMG_SIZE / height)
    new_w, new_h = int(round(width * scale)), int(round(height * scale))
    resized = image.resize((new_w, new_h), Image.BILINEAR)
    canvas = Image.new("RGB", (IMG_SIZE, IMG_SIZE), (114, 114, 114))
    pad_x, pad_y = (IMG_SIZE - new_w) // 2, (IMG_SIZE - new_h) // 2
    canvas.paste(resized, (pad_x, pad_y))
    array = np.asarray(canvas, dtype=np.float32) / 255.0
    return np.transpose(array, (2, 0, 1))[None, :, :, :], scale, pad_x, pad_y


def _iou(a: np.ndarray, b: np.ndarray) -> float:
    x1 = max(a[0], b[0])
    y1 = max(a[1], b[1])
    x2 = min(a[2], b[2])
    y2 = min(a[3], b[3])
    inter = max(0.0, x2 - x1) * max(0.0, y2 - y1)
    area_a = (a[2] - a[0]) * (a[3] - a[1])
    area_b = (b[2] - b[0]) * (b[3] - b[1])
    union = area_a + area_b - inter
    return inter / union if union > 0 else 0.0


def _nms(boxes: np.ndarray, scores: np.ndarray) -> list[int]:
    """Greedy per-class non-maximum suppression; returns kept indices."""
    order = np.argsort(-scores)
    keep: list[int] = []
    while order.size > 0:
        best = int(order[0])
        keep.append(best)
        if order.size == 1:
            break
        rest = order[1:]
        kept = [
            i
            for i in rest
            if _iou(boxes[best], boxes[int(i)]) <= NMS_IOU_THRESHOLD
        ]
        order = np.array(kept, dtype=np.int64)
    return keep


class Detector:
    """One ONNX model: load once, run many times."""

    def __init__(self, name: str, model_path: str, classes: list[tuple[str, str]]):
        self.name = name
        self.model_path = model_path
        self.classes = classes
        self.session = ort.InferenceSession(
            model_path, providers=["CPUExecutionProvider"]
        )
        self.input_name = self.session.get_inputs()[0].name

    def run(self, image: Image.Image) -> ModelResult:
        tensor, scale, pad_x, pad_y = _letterbox(image)
        output = self.session.run(None, {self.input_name: tensor})[0]
        # (1, 4 + C, 8400) -> (8400, 4 + C)
        preds = np.transpose(output[0], (1, 0))
        boxes_xywh = preds[:, :4]
        class_scores = preds[:, 4:]
        class_ids = np.argmax(class_scores, axis=1)
        confidences = np.max(class_scores, axis=1)

        keep_mask = confidences >= CONF_THRESHOLD
        boxes_xywh = boxes_xywh[keep_mask]
        class_ids = class_ids[keep_mask]
        confidences = confidences[keep_mask]

        # cx, cy, w, h (640-space) -> x_min, y_min, x_max, y_max (640-space)
        boxes = np.stack(
            [
                boxes_xywh[:, 0] - boxes_xywh[:, 2] / 2,
                boxes_xywh[:, 1] - boxes_xywh[:, 3] / 2,
                boxes_xywh[:, 0] + boxes_xywh[:, 2] / 2,
                boxes_xywh[:, 1] + boxes_xywh[:, 3] / 2,
            ],
            axis=1,
        )

        detections: list[Detection] = []
        width, height = image.size
        for class_id in sorted(set(class_ids.tolist())):
            idx = np.where(class_ids == class_id)[0]
            kept = _nms(boxes[idx], confidences[idx])
            label, display = self.classes[class_id]
            for k in kept:
                i = idx[k]
                x_min = int(max(0, min(width, (boxes[i][0] - pad_x) / scale)))
                y_min = int(max(0, min(height, (boxes[i][1] - pad_y) / scale)))
                x_max = int(max(0, min(width, (boxes[i][2] - pad_x) / scale)))
                y_max = int(max(0, min(height, (boxes[i][3] - pad_y) / scale)))
                detections.append(
                    Detection(
                        label=label,
                        display=display,
                        confidence=round(float(confidences[i]), 3),
                        bbox={
                            "x_min": x_min,
                            "y_min": y_min,
                            "x_max": x_max,
                            "y_max": y_max,
                        },
                    )
                )

        detections.sort(key=lambda d: d.confidence, reverse=True)
        return ModelResult(model=self.name, detections=detections[:MAX_DETECTIONS])


def default_model_path(kind: str) -> str:
    """../models/<kind>/best.onnx next to this service, overridable
    with ROAD_MODEL_PATH / LITTER_MODEL_PATH (Render uses the default)."""
    env_var = "ROAD_MODEL_PATH" if kind == "road-damage" else "LITTER_MODEL_PATH"
    override = os.environ.get(env_var)
    if override:
        return override
    here = os.path.dirname(os.path.abspath(__file__))
    return os.path.join(here, "..", "models", kind, "best.onnx")


def load_detectors() -> dict[str, Detector]:
    """Load both models; raise if either file is missing so a broken
    deploy fails loudly at boot instead of answering empty."""
    return {
        "road_damage": Detector(
            "road_damage", default_model_path("road-damage"), ROAD_CLASSES
        ),
        "litter": Detector(
            "litter", default_model_path("litter"), LITTER_CLASSES
        ),
    }
