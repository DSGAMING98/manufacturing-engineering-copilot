<div align="center">

<img src="phase5/web/mfg-copilot-logo.png" alt="MFG Copilot" width="160"/>

# MFG COPILOT

### From engineering evidence to actionable design insight.

**Manufacturing intelligence · Multimodal AI · Interactive 3D engineering**

![Python](https://img.shields.io/badge/Python-Engineering-3776AB?logo=python&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-3D%20Workspace-F7DF1E?logo=javascript&logoColor=black)
![Vercel](https://img.shields.io/badge/Vercel-Web%20Deployment-000000?logo=vercel)
![License](https://img.shields.io/badge/License-MIT-22A06B)
![Status](https://img.shields.io/badge/Status-Research%20Prototype-orange)

[**Launch 4.0 Preview**](https://manufacturing-engineering-copilot-35opwpn7a.vercel.app/copilot4) · [**Launch 3.0**](https://manufacturing-engineering-copilot.vercel.app/drawing-intelligence) · [**Original Workbench**](https://manufacturing-engineering-copilot.vercel.app/)

</div>

---

## One platform. Three generations.

MFG Copilot brings engineering calculations, observed-data machine learning, drawing interpretation and interactive geometric review into a unified research direction. Its purpose is to help engineers investigate problems, visualize candidate corrections and identify the measurements needed to validate them.

| Edition | Experience | Access |
| :--- | :--- | :--- |
| **4.0 · AI Engineering Copilot** | Conversational multimodal engineering assistant, approximate assembly visualization, exploded views and staged corrective concepts | [Open preview](https://manufacturing-engineering-copilot-35opwpn7a.vercel.app/copilot4) |
| **3.0 · Drawing Intelligence** | Dimension-confirmed parametric geometry, feature-level corrections, cutaway views and mesh exports | [Open workspace](https://manufacturing-engineering-copilot.vercel.app/drawing-intelligence) |
| **1.0 · Original Workbench** | Deterministic engineering calculators, document evidence and observed-data ML | [Open workbench](https://manufacturing-engineering-copilot.vercel.app/) |

> **Deployment note:** 4.0 is a preview, separate from the stable production workspaces. Preview access may require Vercel authentication, and AI inference is subject to provider availability and quotas.

## Engineering workflow

```mermaid
flowchart LR
    A[Engineering question or drawing] --> B[Interpret and clarify]
    B --> C[Deterministic calculations]
    B --> D[Geometric review]
    B --> E[Evidence and ML]
    C --> F[Engineering findings]
    D --> F
    E --> F
    F --> G[Human verification]
```

## Research at a glance

| Observed records | Steel classification | SECOM risk discrimination |
| :---: | :---: | :---: |
| **3,508** | **80.21% accuracy** | **79.64% ROC-AUC** |

These are separate locked-test results for distinct ML tasks, not measures of AI chat or 3D reconstruction accuracy. Detailed confidence intervals, methodology and reproducibility instructions are provided below.

## Release evolution

### 4.0 · Conversational engineering preview

- Text and image-assisted engineering discussion.
- Interactive approximate assembly geometry, selectable parts, exploded views and staged modification concepts.
- Deterministic calculation tools remain separate from language-model reasoning.
- Geometry inferred from photographs is illustrative, not a dimensionally verified CAD reconstruction. Suspected faults require inspection and measurement.

### Complex geometry expansion (3.0)

- Six supported families: adds five-section solid shafts and four-bolt flanged stepped sleeves with three internal bore sections, actual through bolt openings and separately generated feature corrections. Validated dimension constraints reject intersecting bolt holes and bore walls.
- Independent external shoulder fillets, bore lead-in chamfers and bolt-hole edge breaks, with feature-specific highlighting, open cutaway visualization, and stage STL exports. Cutaway is an uncapped view, not an exported cut solid. No arbitrary assembly or structural simulation claim.
- Local text and OCR-label workflow and optional external vision schema support new families; live LLM inference and real browser OCR remain unverified. Confirm actual drawing dimensions. Built-in complex examples include dimensioned sketches. The flange text route requires explicit four-hole confirmation.

### Upload-to-3D clarification fix (2.3)

- Uploaded drawings retain their preview while confirmed text labels generate the same staged correction studio as built-in examples. Complete descriptions replace uncertain OCR history; explicit partial dimension corrections replace corresponding earlier values. Stale OCR cannot overwrite a newer user clarification. A direct Generate 3D analysis action confirms the reviewed labels and runs the existing geometry engine. Reports identify uploaded-drawing provenance. Supported families remain limited; OCR is not a multimodal LLM, and unsupported assemblies are not fabricated.

### 3D correction studio (2.2)

- Five to seven evidence-based stages depending on geometry and whether modification is justified. Dual-shoulder shafts and sleeves have separately generated left/right intermediate meshes; single-transition parts have an intermediate and final candidate.
- Each stage includes geometric callouts, focus mode, engineering rationale, proposed dimension changes, local geometric ratios, verification requirements, and individual STL export. Original and final comparison remains available.
- This is geometric design screening, not FEA, a validated repair procedure, or a safety determination. The full vision LLM still requires a caller-owned key; arbitrary assemblies are not reconstructed.

### Demo-ready update (2.1)

- No workspace access code or mandatory visible input form. Automatic browser OCR on image upload reads available text labels; users review the transcription before creating a 3D model. OCR uses pinned Tesseract.js CDN assets, is not a vision LLM, and has not been benchmarked on handwriting.
- One-click three-section shaft demonstration, single confirmation action for supported geometry, and qualitative universal coupling screening with explicit missing data. The three-section example includes its labeled drawing. Coupling full-assembly reconstruction is not implemented.
- Optional OpenAI vision LLM uses the caller’s own API key with consent; no shared credentials, no owner-paid public endpoint. No configured LLM or external provider test is claimed.

### What was introduced in 2.0

- Drawing or text input, local image preview up to 40 MiB, explicit external-processing consent.
- Configurable vision-language model for drawing interpretation, moderately messy handwriting (not yet benchmarked), input scope classification, targeted clarification and qualitative engineering hypotheses. **External vision requires the caller’s API key. Browser OCR is separate and does not understand geometry.**
- Rule-based text fallback accepts explicitly labeled dimensions, asks for missing labels, and distinguishes supported geometry from other engineering topics. It is not an LLM.
- User-confirmed geometry generates rotatable 3D meshes for four supported component families; a four-stage correction walkthrough highlights the original transition, concept modification and required verification.
- OBJ/STL export, before/after comparison, JSON and printable engineering reports. Complex or unrelated inputs never receive invented geometry.
- Original calculators and observed-data ML remain available; their prior research metrics do not measure drawing comprehension or safety.

**Status:** Research prototype. No FEA, arbitrary CAD reconstruction, validated handwriting accuracy, or industrial safety certification. See the scope and setup guide above.


Manufacturing engineering prototype for design checks, process calculations,
production metrics, quality analysis, maintenance metrics, technical records,
document evidence, and observed-data machine learning.

[Live prototype](https://manufacturing-engineering-copilot.vercel.app/) ·
[Results dashboard](https://manufacturing-engineering-copilot.vercel.app/#model-results) ·
[Model evidence](real_models/evidence/real_model_report.json) ·
[Data sources](real_models/DATA_SOURCES.md) ·
[Research readiness](IEEE_READINESS.md)


## Current research claim

The active prototype contains two models trained on **3,508 observed public
manufacturing records**:

| Model | Dataset | Records | Locked-test result |
|---|---|---:|---|
| Steel surface-fault classifier | UCI Steel Plates Faults | 1,941 | 80.21% accuracy (95% CI 75.84–84.07%); 80.39% macro-F1 (74.72–84.78%), `n=389` |
| Semiconductor failure-risk model | UCI SECOM | 1,567 | 79.64% ROC-AUC (95% CI 70.06–87.27%); 73.60% balanced accuracy (63.09–83.10%); `n=314` |

The scores are not combined into one misleading percentage. The steel task is
seven-class classification; SECOM is a strongly imbalanced binary risk task.
Each therefore uses task-appropriate metrics and its own locked test partition.

Only the two cited observed manufacturing datasets are used by the active
model-training pipeline and reported as research evidence.

## Results figures

The figures below are generated directly from the committed locked-test report.
They are not manually entered values. Error bars in the overview are 95%
percentile-bootstrap confidence intervals based on 1,000 deterministic
resamples.

![Locked-test performance with 95% confidence intervals](real_models/figures/Fig01_real_model_performance.png)

![Steel fault precision, recall and F1 by class](real_models/figures/Fig02_steel_per_class_metrics.png)

| Steel fault classifier | SECOM failure-risk model |
|---|---|
| ![Steel locked-test confusion matrix](real_models/figures/Fig03_steel_confusion_matrix.png) | ![SECOM locked-test confusion matrix](real_models/figures/Fig04_secom_confusion_matrix.png) |

![Observed dataset train, validation and locked-test splits](real_models/figures/Fig05_dataset_splits.png)

Each figure is available as PNG for reports, SVG for publication layout, and
CSV for independent checking in [`real_models/figures`](real_models/figures/).

## What the prototype does

The system is hybrid rather than a single unrestricted language model:

```text
Engineering request
        |
        +-- deterministic router and field extraction
        |
        +-- design/process/production/quality/maintenance calculators
        |
        +-- evidence retrieval from registered documents
        |
        +-- observed-data ML classifier (steel faults)
        |
        `-- traceable response with inputs, equations, status and citation
```

This design keeps arithmetic and acceptance limits in auditable code. A local
small language model can later be added for explanation and drafting, but it
must not replace the calculation engines or invent missing measurements.

### Engineering workspaces

| Workspace | Method | Output |
|---|---|---|
| Design | Worst-case limit arithmetic | minimum/maximum clearance and fit class |
| Process | Turning equations | spindle speed, feed rate and ideal cutting time |
| Production | ISO-style OEE factors | availability, performance, quality and OEE |
| Dimensional quality | Inclusive specification-limit comparison | pass/fail/insufficient-data result |
| Observed-data model | Random forest trained on real steel measurements | one of seven surface-fault classes and probabilities |
| Maintenance | Historical reliability equations | MTBF, MTTR and observed availability |
| Documentation | Structured record builder | traceable inspection-record draft |
| Evidence | Lexical retrieval with source hashes and line ranges | exact local excerpts or explicit no-source response |

## Real datasets and licenses

### Steel Plates Faults

- Source: UCI Machine Learning Repository
- DOI: `10.24432/C5J88N`
- License: CC BY 4.0
- Contents: 1,941 observed examples, 27 measured features, seven fault labels
- Use here: deployed quality classifier

### SECOM

- Source: UCI Machine Learning Repository
- DOI: `10.24432/C54305`
- License: CC BY 4.0
- Contents: 1,567 semiconductor-process examples, 590 anonymized sensor/process
  columns, pass/fail label
- Use here: local failure-risk research model

The original archives are downloaded directly from UCI. Their SHA-256 hashes
are recorded in the evidence report. Raw files stay in `data/raw/public_real/`
and are excluded from Git to avoid silently republishing changing archives.

## Training and validation design

Both tasks use a fixed, stratified 60/20/20 division with seed 42:

1. The training partition fits candidate models.
2. The validation partition selects hyperparameters. SECOM's decision threshold
   is also selected only on this partition.
3. The test partition remains untouched until the configuration is locked.
4. Per-class metrics and confusion matrices are written to the evidence report.
5. Locked-test uncertainty is estimated with 1,000 deterministic percentile
   bootstrap resamples.
6. Source URL, DOI, license and download hash are recorded with the run.

### Algorithms

The steel model is a 300-tree random forest. Each tree learns recursive feature
thresholds from bootstrap samples; the final class probability is the mean of
tree probabilities. `class_weight="balanced_subsample"` reduces majority-class
dominance. Maximum tree depth is selected by validation macro-F1 from
`{12, 18, unlimited}`. The selected forest is exported to a compressed,
dependency-free format used by the website.

The SECOM model is an Extra Trees ensemble. Missing sensor readings are replaced
with training-partition medians. Trees use randomized thresholds, balanced class
weights and 600 estimators. The feature-subsampling setting is selected by
validation ROC-AUC; the operating threshold is selected by validation failure
F1. Accuracy is intentionally not the headline metric because only 104 of 1,567
records are failures.

The engineering calculators use `Decimal` arithmetic where exact decimal
behavior matters. Retrieval uses normalized lexical matching over registered
document chunks and returns file hashes plus source line ranges.

## Reproduce the models

Python 3.11 or 3.12 is recommended.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-research.txt
.\.venv\Scripts\python.exe -m real_models.train_real_models
.\.venv\Scripts\python.exe -m real_models.plot_real_results
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

Training writes:

- `real_models/evidence/real_model_report.json` — committed metrics and provenance;
- `real_models/figures/` — reproducible PNG, SVG and CSV result figures;
- `phase5/model/steel_fault_forest.json.gz` — deployed forest;
- `real_models/artifacts/secom_failure_model.joblib` — local-only model;
- `data/raw/public_real/` — local-only original archives and extracted files.

## Run the prototype

```powershell
.\.venv\Scripts\python.exe -m phase5.web_app
```

Open `http://127.0.0.1:8765`. The public deployment runs the same dependency-free
steel model through `/api/run`.

Example request for the observed-data endpoint:

```json
{
  "domain": "real_quality",
  "fields": {
    "measurements": "42,50,270900,270944,267,17,44,24220,76,108,1687,1,0,80,0.0498,0.2415,0.1818,0.0047,0.4706,1,1,2.4265,0.9031,1.6435,0.8182,-0.2913,0.5822"
  }
}
```

## Repository map

```text
api/                 Vercel function
phase4/              document ingestion and retrieval
phase5/              engineering tools, router and web interface
phase6/              release checks and stress tests
phase7/              private industrial-data governance pipeline
real_models/         observed-data training, inference, artifacts and evidence
tests/               offline regression and security tests
```

## Scope and limitations

- The public datasets are authentic observations, but they are not from the
  intended deployment plant.
- The random split measures within-dataset generalization, not future-lot,
  future-time, cross-machine or cross-plant transfer.
- SECOM column names are anonymized, limiting causal and physical interpretation.
- The steel model accepts a fixed 27-feature schema and is not an image model.
- The language interface is currently a conservative router, not a generally
  capable fine-tuned LLM.
- No model result authorizes machine control, product release, maintenance
  deferral or a drawing change.

The next credible research step is a site-separated or time-separated evaluation
using permission-cleared plant data and frozen preprocessing. The Phase 7 pipeline
already supports manifests, de-identification checks, group-isolated splits,
dual annotations, agreement measurement and a local SQLite research store.

## Citation

If these datasets are used in a paper, cite the original dataset records:

- M. Buscema, S. Terzi and W. Tastle, “Steel Plates Faults,” UCI Machine
  Learning Repository, 2010, doi:10.24432/C5J88N.
- M. McCann and A. Johnston, “SECOM,” UCI Machine Learning Repository, 2008,
  doi:10.24432/C54305.

## License

Project code is released under the [MIT License](LICENSE). Dataset licenses and
required attribution remain separate and are documented above.


## Drawing Intelligence research workspace

A bounded sketch-review and interactive 3D correction prototype: [open workspace](https://manufacturing-engineering-copilot.vercel.app/drawing-intelligence) after deployment. See [scope, configuration and validation](docs/DRAWING_INTELLIGENCE.md).


## 4.0 showcase workflow

The `release/mfg-copilot-4` preview includes a repair studio with procedural wheel rims, puncture sectors, chevron grousers, spoked hubs, generic gears and bearings. These are **illustrative relative-proportion models, not measured CAD or verified repairs**.

- Generate a linked 3D diagnosis and chronological text procedure from an authorized photo or engineering description.
- Select **Presentation mode**, then **Play repair sequence**. The active fault, candidate motion and corresponding written inspection, correction and acceptance stage are synchronized.
- Use **Compare issue / fix**, orbit, zoom, explode and isolate to explain the model. Green proposed geometry is not certification of a successful repair.
- **Export scene JSON** during rehearsal and **Load saved 3D scene** during the presentation if the AI provider is quota-limited. The saved scene is replayed locally, without any inference call. Export the text repair plan separately.
- The clearly labeled synthetic rover-wheel, gearbox and bearing examples are built in and do not require Groq. They cannot diagnose an uploaded component.

All three workspaces share the same navigation on this preview branch. The production branch remains unchanged until an authorized release.
