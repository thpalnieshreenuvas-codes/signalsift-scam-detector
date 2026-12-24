# ========================================
# SIGNALSIFT - FASTAPI BACKEND
# ========================================

import joblib

from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field


# STEP 1: Locate the trained model

BASE_DIR = Path(__file__).resolve().parent

MODEL_PATH = BASE_DIR / "scam_model.joblib"

if not MODEL_PATH.exists():
    raise FileNotFoundError(
        "Trained model not found. Run train_model.py first."
    )


# STEP 2: Load the trained model

model = joblib.load(MODEL_PATH)


# STEP 3: Create the FastAPI application

app = FastAPI(
    title="SignalSift API",
    description="Machine-learning-powered message analysis",
    version="1.0.0"
)


# STEP 4: Allow our local website to communicate with the API

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5500",
        "http://localhost:5500",
        "https://thpalnieshreenuvas-codes.github.io"
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"]
)


# STEP 5: Define the incoming message structure

class MessageRequest(BaseModel):

    message: str = Field(
        min_length=1,
        max_length=5000
    )


# STEP 6: Create a health-check endpoint

@app.get("/health")
def health_check():

    return {
        "status": "online",
        "message": "SignalSift API is running!"
    }


# STEP 7: Create the prediction endpoint

@app.post("/predict")
def predict_message(request: MessageRequest):

    message = request.message.strip()

    if not message:
        raise HTTPException(
            status_code=400,
            detail="Please enter a valid message."
        )

    try:

        prediction = model.predict([message])[0]

        probabilities = model.predict_proba([message])[0]

        scam_index = list(model.classes_).index("scam")

        scam_score = float(probabilities[scam_index]) * 100

        return {
            "prediction": str(prediction),
            "scam_score": round(scam_score, 2),
            "message": "Analysis completed successfully."
        }

    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail="Message analysis failed."
        ) from error