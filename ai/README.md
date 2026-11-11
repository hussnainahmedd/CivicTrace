# AI — Image Models

The AI work for CivicTrace: training, testing, and using the two image-detection models.

> Structure only — no code, no datasets, and no trained models here yet.

## The two models (planned)

| Model | Dataset | Detects |
|---|---|---|
| Road damage detection | RDD2022 | Potholes, longitudinal cracks, transverse cracks, alligator cracks |
| Garbage and litter detection | TACO | Plastic bottles, bags, wrappers, cans, paper, cardboard |

**No model has been trained, tested, or validated yet.** No accuracy numbers exist. Nothing here claims otherwise.

## How the folders work

| Folder | What goes there |
|---|---|
| `datasets/` | Dataset notes and download instructions — datasets themselves are **not** stored here. |
| `datasets/rdd2022/` | Road damage dataset (RDD2022). |
| `datasets/taco/` | Litter dataset (TACO). |
| `datasets/local-islamabad/` | Local Islamabad photos collected for testing the models on real local roads. |
| `training/road-damage/` | Training for the road damage model. |
| `training/litter/` | Training for the garbage and litter model. |
| `inference/` | Code that runs a trained model on a new photo. |
| `evaluation/` | Test results — how well each model works, including on local Islamabad photos. |
| `models/` | Trained model files live here on the training machine — never committed to git. |
| `notebooks/` | Exploration notebooks — data checks and quick experiments. |

## Rules

- The model must be evaluated on local Islamabad photos where possible. International dataset performance is **not** proof of local accuracy.
- AI predictions are presented as predictions, never as guaranteed conclusions.
- Model architecture, training environment, and deployment strategy are **not decided yet** — the owner decides.
- How the backend calls a model lives in `backend/src/modules/ai-analysis/`.
