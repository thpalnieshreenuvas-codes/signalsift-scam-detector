# =====================================
# SIGNALSIFT - ML PREDICTION ENGINE
# =====================================

import joblib
from pathlib import Path


# STEP 1: Load the saved model

BASE_DIR = Path(__file__).resolve().parent

MODEL_PATH = BASE_DIR / "scam_model.joblib"

model = joblib.load(MODEL_PATH)

print("\nSignalSift ML model loaded successfully!")


# STEP 2: Prepare new messages

messages = [
    "Your electricity connection will be disconnected tonight. Pay your pending bill immediately using this link: https://example.com/pay",

    "Please review the lecture slides before tomorrow's CSE lab. I uploaded them to our college portal.",

    "Congratulations! You have been selected for a work from home position. Pay a refundable onboarding fee to confirm your job.",

    "Your monthly bank statement is available in your official mobile banking app. No action is required."
]


# STEP 3: Analyze each message

for index, message in enumerate(messages, start=1):

    prediction = model.predict([message])[0]

    probabilities = model.predict_proba([message])[0]

    # Find the model's score for the scam class.
    scam_index = list(model.classes_).index("scam")

    scam_score = probabilities[scam_index] * 100

    print("\n--------------------------------")

    print(f"Message {index}:")

    print(message)

    print("\nPredicted category:", prediction.upper())

    print(f"Model scam score: {scam_score:.2f}%")

print("\n--------------------------------")

print("SignalSift analysis completed!")