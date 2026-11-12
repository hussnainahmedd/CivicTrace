# India-only evaluation — road damage model

Scores the delivered road-damage weights (`ai/models/road-damage/best.pt`,
commit `10aaf339`, full-val mAP50 0.4599) on the **India-only val split** —
the closest proxy for Islamabad, and the one number still outstanding
after both models were delivered on 2026-11-12 ~02:30 PKT.

## How to run (main agent / delivery)

The weights come in as a **private dataset** `hussnain0702/civictrace-road-damage-weights`
(best.pt, 5,501,914 bytes), attached via `dataset_sources` in
`kernel-metadata.json`. `eval.py` walks `/kaggle/input` to find `best.pt`, so
the exact mount folder does not matter.

```bash
~/workspace/tools/kaggle-venv/bin/python \
  ~/workspace/custom-connectors/custom.kaggle/bin/kg.py \
  kernels-push ~/workspace/projects/civictrace/ai/evaluation/india \
  --accelerator NvidiaTeslaT4
```

Then poll status (val-only, expect well under 1 GPU hour):

```bash
~/workspace/tools/kaggle-venv/bin/python \
  ~/workspace/custom-connectors/custom.kaggle/bin/kg.py \
  kernels-status hussnain0702/civictrace-road-damage-india-eval
```

When complete, download the output with
`~/workspace/tools/kaggle_kernel_output_download.py` (kg.py
`kernels-output` skips nested names — see `~/memory/2026-11-12.md`):

```bash
~/workspace/tools/kaggle-venv/bin/python \
  ~/workspace/tools/kaggle_kernel_output_download.py \
  hussnain0702/civictrace-road-damage-india-eval \
  ~/workspace/projects/civictrace/ai/evaluation/india \
  output/india_metrics.json
```

## After it lands

- Report `india_map50` (and per-class AP50) to Hussnain in the CivicTrace
  side chat, next to the full-val 0.4599 — never as a local Islamabad
  accuracy claim; it is still an India-subset proxy.
- Copy `india_metrics.json` into `ai/models/road-damage/` and update that
  folder's `metrics.json` note, then commit to `hussnainahmedd/CivicTrace`
  with a simple message (e.g. "Add India-only eval for road damage model").
- GPU quota checked 2026-11-12 ~07:30 PKT: 3.73h of 30h used, ~26.3h
  left, refreshing 2026-11-14 00:00 UTC — this eval fits easily.

## Untested assumption — resolved 2026-11-12

`kernel_sources` did NOT work: the first push (v1) was accepted but Kaggle
listed `hussnain0702/civictrace-road-damage-training` in
`invalidKernelSources`, so the kernel ran without the weights and failed
with `FileNotFoundError: best.pt not found under /kaggle/input`. The
training kernel itself exists and has output — Kaggle simply rejected it
as a kernel source (likely because it is private). The fallback was used
instead: best.pt uploaded as the private dataset
`hussnain0702/civictrace-road-damage-weights` and added to
`dataset_sources`; v2 pushed clean (no invalid sources).

Upload note: the blob-upload `createUrl` points at `www.googleapis.com`,
which this VM's egress proxy cannot reach (times out). The same resumable
session works at `storage.googleapis.com` (same upload_id), which is
reachable — the 5.5 MB PUT completed in ~3 s there.
