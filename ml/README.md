# Uzhavu crop recommendation: Kaggle guide

This folder holds the machine-learning side of Uzhavu. A farmer takes a rough photo of their land and gets the **top 3 crops** to grow there, with reasons, spoken in Tamil.

You can train **on your own PC** (recommended: it uses your NVIDIA GPU and the models land straight in `ml/models/`) or **on Kaggle** (free, in the browser). The notebooks detect where they are running and work in both places.

---

## Training on your PC (recommended)

**One-time setup** (already done on this machine):

```
cd D:\Uzhavu
python -m venv ml\.venv
ml\.venv\Scripts\python -m pip install torch torchvision --index-url https://download.pytorch.org/whl/cu130
ml\.venv\Scripts\python -m pip install scikit-learn pandas joblib pillow matplotlib onnx onnxruntime onnxscript requests jupyter ipykernel nbconvert
```

**Data layout** (`ml/data/` is not committed to git):

```
ml/data/crop/Crop_recommendation.csv          crop dataset (Atharva Ingle, Kaggle)
ml/data/tn/tamilnadu_crop_production.csv      Tamil Nadu crop production (OpenML 43461)
ml/data/soil/<one folder per dataset>/...     soil photos, one sub-folder per soil type
ml/data/soil/my-photos/<soil type>/...        your own field photos (add any time)
ml/soil_exclude.csv                           photos reviewed as junk (committed)
```

**Run** in VS Code: open a notebook, click *Select Kernel* → *Python Environments* → `ml\.venv`, then *Run All*. Or from a terminal:

```
cd D:\Uzhavu
ml\.venv\Scripts\python -m nbconvert --to notebook --execute ml\01_crop_recommender.ipynb --output-dir ml\runs
ml\.venv\Scripts\python -m nbconvert --to notebook --execute ml\02_soil_photo_model.ipynb --output-dir ml\runs
```

The trained files appear in `ml/models/`. The executed notebooks, with all the charts, are in `ml/runs/`.

**Retraining after adding photos:** drop them in `ml/data/soil/my-photos/<soil type>/` and run Notebook 2 again. Copies and excluded photos are removed automatically.

---

## Training on Kaggle (alternative)

---

## How it works

```
 land photo ──► Notebook 2: soil model ──► soil type (alluvial / black / red / ... or "unsure")
                                                     │
 GPS location ─► weather service ─► temperature,     │
                                    humidity, rain   ├─► Notebook 1: crop model + local rules ─► top 3 crops
 Soil Health Card (or default) ─► N, P, K, pH  ──────┤
 "canal / borewell / rain-fed?" ──────────────────────┘
```

**Why not photo → crop directly?** A photo shows the soil's colour, texture and wetness. It **cannot** show nutrients, pH, the season, rainfall or irrigation, and those decide which crop grows well. So the photo is one input among several. Each part is simple and can be checked on its own.

| Notebook | What it trains | Needs | Time |
|---|---|---|---|
| `01_crop_recommender.ipynb` | Soil numbers + weather → crop (Random Forest) | CPU | ~2 min |
| `02_soil_photo_model.ipynb` | Land photo → soil type (MobileNetV3, transfer learning) | **GPU**, Internet | ~15–30 min |
| `03_end_to_end_test.ipynb` | Nothing: joins 1 and 2 and tries a real photo + location | Internet | ~1 min |

---

## Step 0: Kaggle account (one time)

1. Sign up at **kaggle.com**.
2. **Verify your phone number:** profile picture → *Settings* → *Phone verification*. Without it you can't turn on the GPU or Internet in notebooks.

## Step 1: Crop recommender (Notebook 1)

1. Kaggle → **Create** → **New Notebook**.
2. **File** → **Import Notebook** → upload `01_crop_recommender.ipynb` from this folder.
3. Right panel → **Add Input** → search **`Crop Recommendation Dataset`** → pick the one by *Atharva Ingle* (file `Crop_recommendation.csv`) → **Add**.
4. **Run All** (or Shift + Enter cell by cell, reading the notes as you go).
5. Click **Save Version** (top right) → *Save & Run All (Commit)*. Your trained files (`crop_model.joblib`, `crop_meta.json`) are now stored in the notebook's **Output**.

**What good looks like:** accuracy around 0.99. As the notebook explains, that is because this dataset is very clean. Expect less in real fields.

## Step 2: Soil photo model (Notebook 2)

1. New notebook → **Import Notebook** → `02_soil_photo_model.ipynb`.
2. Right panel → **Settings**: *Accelerator* → **GPU T4 x2**, *Internet* → **On**.
3. **Add Input** → add the soil photo **datasets** (not notebooks): *Multiclass Soil Image Dataset* (colabsss), *Soil-Classification-Dataset* (thirishag) and *Soil Image Dataset* (jayaprakashpondy). To use the junk-photo list, also upload `ml/soil_exclude.csv` as a small dataset and set `EXCLUDE_FILE` to its path.
4. Run all cells. Section 2 prints how many copies and excluded photos were removed, and the photos left per soil type.
5. **Save Version**. The output is `soil_model.onnx` and `soil_meta.json`.

**What good looks like:**
- Validation accuracy above ~0.85.
- The *train* and *validation* curves stay close together. If train keeps rising while validation falls, the model is memorising (*overfitting*). The fix is more photos.
- In section 7, look at the photos it got wrong. Often a photo was simply mislabelled.

## Step 3: End-to-end test (Notebook 3)

1. New notebook → **Import Notebook** → `03_end_to_end_test.ipynb`. *Settings* → *Internet* **On**.
2. **Add Input** → **Your Work** → add the outputs of Notebook 1 **and** Notebook 2.
3. Optional: upload a few of your own field photos (**Create** → **New Dataset**) and add that too.
4. In the last cell, set `PHOTO`, `LAT, LON` and `WATER_SOURCE`, then run.

You should see the soil type, the last 30 days' weather and the top 3 crops with Tamil names.

## Step 4: Download the trained files

In each notebook's **Output** tab, download:

- `crop_model.joblib`, `crop_meta.json` (Notebook 1)
- `soil_model.onnx`, `soil_meta.json` (Notebook 2)

These four files are all the app's server needs. The next step is a small Python server (FastAPI) that loads them and gives the app a `/recommend` endpoint.

---

## Making it work on real farms (the important part)

The public datasets get you a working prototype. Real accuracy comes from **your own data**.

**1. Collect your own field photos.** This is the biggest improvement you can make.
- Aim for **150+ photos per soil type**, from many different fields, not 150 of one field.
- Take them the way farmers will: a phone held at chest height, pointing down at bare soil. Include different times of day, wet and dry soil, shade and sun.
- Label them by what the **Soil Health Card or an agriculture officer** says, not by eye.
- Upload as a Kaggle dataset with one folder per soil type (`alluvial/`, `black/`, `red/`, ...), add it to Notebook 2, and retrain.

**2. Replace the placeholder values in Notebook 1, section 6.**
- `DEFAULT_SOIL_TEST` is currently just the dataset median. Replace it with district averages from Soil Health Card data (soilhealth.dac.gov.in).
- Have `SOIL_SUITED`, `NEEDS_IRRIGATION` and `NOT_FOR_REGION` checked by TNAU guidance or a local agriculture officer.
- Have a Tamil speaker check `TAMIL_NAMES`.

**3. Know the dataset's gaps.** The public crop dataset has no **sugarcane, groundnut, millets, turmeric or vegetables**, which are major Tamil Nadu crops. To add them you need rows of real data (soil + weather + crop grown). Agricultural universities and the state agriculture department publish crop-wise guidance you can turn into rows. This is a good longer-term project.

**4. Test with people before trusting it.** Show the recommendations to a few farmers and an agriculture officer. Note when they disagree and why, then fix the rules or the data.

---

## Words you'll see

| Term | Meaning |
|---|---|
| **Feature** | One input number, like rainfall |
| **Label / class** | The answer we want, like `rice` or `alluvial` |
| **Train / validation / test split** | Learn from train, choose settings with validation, measure once on test |
| **Cross-validation** | Train 5 times on different splits and average the scores, for a more reliable score |
| **Top-3 accuracy** | How often the right answer is anywhere in the top 3 |
| **Transfer learning** | Start from a model already trained on millions of photos and retrain only what's needed |
| **Augmentation** | Randomly crop, blur and brighten training photos so the model copes with messy ones |
| **Overfitting** | The model memorises training data and does worse on new data |
| **ONNX** | A standard file format for models that runs without PyTorch |
| **Confidence / unsure** | How sure the model is. Below 0.6 we say "not sure" rather than guess |

## Shipping the models to the server

`build_engine_assets.py` converts the crop model to ONNX (checked against scikit-learn), copies the
chosen soil model and summarises the Tamil Nadu crop data into `engine1/crop_engine/assets/`:

```
ml\.venv\Scripts\python ml\build_engine_assets.py --soil-version v1
```

`--soil-version` picks a folder in `ml/models/archive/` (v1 is in use: it scored 83.8% vs v2's 78.4%
on the same test photos).
