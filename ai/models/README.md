# models

Trained model files — the YOLO11n weights for road damage (RDD2022)
and litter (TACO), exported to ONNX for the AI service.

- `road-damage/best.pt` + `best.onnx` — 4 classes (D00/D10/D20/D40),
  mAP50 0.4599 on the full validation set (0.2664 India-only).
- `litter/best.pt` + `best.onnx` — 6 classes
  (Bottle/Can/Paper/Plastic bag-wrapper/Cup/Carton), mAP50 0.5234.

The `.pt` weights are the training output; the `.onnx` exports are
what the AI service (`ai/service/`) actually runs — onnxruntime
only, no torch at runtime. Both formats are committed in this repo
so the Render AI service can copy them at build time; the scores
above are on international datasets, never an Islamabad accuracy
claim. See `ai/service/README.md` for the deploy steps.
