# SignalSift – Scam Message Detector

**SignalSift** is a hybrid scam-message detection application that combines machine learning and rule-based analysis to identify potentially fraudulent messages.

🌐 **Live Demo:** https://thpalnieshreenuvas-codes.github.io/signalsift-scam-detector/

🔗 **Backend API:** https://signalsift-api.onrender.com/

📖 **API Documentation:** https://signalsift-api.onrender.com/docs

## Features

- **Machine Learning Detection:** Uses TF-IDF text vectorization and Logistic Regression.
- **Rule-Based Detection:** Identifies suspicious patterns using predefined detection rules.
- **Hybrid Detection:** Combines machine-learning and rule-based predictions.
- **Interactive Interface:** Allows users to submit messages and view detection results.
- **Developer Test Bench:** Compares ML, rule-based, and hybrid detection performance.
- **REST API:** Provides predictions through a FastAPI backend.

## Tech Stack

| Component | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Python, FastAPI |
| Machine Learning | Scikit-learn |
| Text Processing | TF-IDF |
| ML Algorithm | Logistic Regression |
| Dataset | Synthetic audited message dataset |
| Deployment | GitHub Pages, Render |
| Version Control | Git and GitHub |

## Project Structure

```text
signalsift-scam-detector/
│
├── index.html
├── style.css
├── script.js
├── requirements.txt
├── .gitignore
├── .python-version
│
└── ml/
    ├── api.py
    ├── scam_model.joblib
    └── data/
        └── synthetic_audited.csv
```

## How It Works

1. A user submits a message through the frontend.
2. The rule-based engine checks for suspicious patterns.
3. The machine-learning model analyzes the message using TF-IDF features.
4. The hybrid engine combines the detection results.
5. The application displays the classification results.

## Model Information

The machine-learning model uses a synthetic audited dataset containing **1,580 messages**:

- Scam messages: 797
- Safe messages: 783

The model achieved approximately **97.47% accuracy** on its earlier random train-test split.

A separate 20-message development benchmark produced **80% accuracy** for the hybrid approach. This benchmark was used during development and is not an independent evaluation.

These results should not be interpreted as guaranteed real-world detection performance.

## Run Locally

### 1. Clone the repository

```bash
git clone https://github.com/thpalnieshreenuvas-codes/signalsift-scam-detector.git
cd signalsift-scam-detector
```

### 2. Create a virtual environment

```bash
python -m venv .venv
```

### 3. Activate it

Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

### 4. Install dependencies

```bash
pip install -r requirements.txt
```

### 5. Start the backend

```bash
uvicorn ml.api:app --reload
```

Open the API documentation:

http://127.0.0.1:8000/docs

The frontend is available through `index.html` using a local development server.

## Deployment

- **Frontend:** GitHub Pages
- **Backend:** Render
- **API Framework:** FastAPI

## Limitations

- The dataset is synthetic and may not represent every real-world scam.
- Detection results are not guaranteed to be correct.
- New scam techniques may not be recognized by existing rules or the trained model.
- The application should be treated as an assistance tool, not a substitute for independent verification.

## Author

**Developed as a machine-learning and web-development project.**

## License

No license has been specified yet.