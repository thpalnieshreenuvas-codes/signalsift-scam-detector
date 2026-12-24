# ==========================================
# SIGNALSIFT - FIRST MACHINE LEARNING MODEL
# ==========================================

import pandas as pd
import joblib

from pathlib import Path

from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline

from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    classification_report,
    confusion_matrix
)


# STEP 1: Find the dataset

BASE_DIR = Path(__file__).resolve().parent

DATA_PATH = BASE_DIR / "data" / "synthetic_audited.csv"

MODEL_PATH = BASE_DIR / "scam_model.joblib"


# STEP 2: Load the dataset

print("\nLoading SignalSift dataset...")

df = pd.read_csv(DATA_PATH)

print("Original dataset shape:", df.shape)


# STEP 3: Select useful columns

df = df[["text", "label"]].copy()

# Remove rows with missing values.
df = df.dropna(subset=["text", "label"])

# Clean text and labels.
df["text"] = df["text"].astype(str).str.strip()

df["label"] = (
    df["label"]
    .astype(str)
    .str.strip()
    .str.lower()
)

# Remove empty messages.
df = df[df["text"] != ""]

# Check that labels are valid.
valid_labels = {"safe", "scam"}

if not set(df["label"]).issubset(valid_labels):
    raise ValueError("Dataset contains unexpected labels.")


# STEP 4: Check for conflicting duplicate messages

conflicts = (
    df.groupby("text")["label"]
    .nunique()
)

conflicts = conflicts[conflicts > 1]

if not conflicts.empty:
    raise ValueError(
        "Some identical messages have conflicting labels. "
        "Inspect the dataset before training."
    )

before = len(df)

df = df.drop_duplicates(subset=["text"])

print("Duplicate messages removed:", before - len(df))


# STEP 5: Separate features and labels

X = df["text"]

y = df["label"]

print("\nFinal dataset size:", len(df))

print("\nLabel distribution:")
print(y.value_counts())


# STEP 6: Split training and testing data

X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.20,
    random_state=42,
    stratify=y
)

print("\nTraining messages:", len(X_train))

print("Testing messages:", len(X_test))


# STEP 7: Build the machine learning pipeline

model = Pipeline([

    (
        "tfidf",

        TfidfVectorizer(
            lowercase=True,
            strip_accents="unicode",
            ngram_range=(1, 2),
            sublinear_tf=True
        )
    ),

    (
        "classifier",

        LogisticRegression(
            max_iter=2000,
            random_state=42
        )
    )

])


# STEP 8: Train the model

print("\nTraining SignalSift ML model...")

model.fit(X_train, y_train)

print("Training completed!")


# STEP 9: Make predictions on unseen test messages

predictions = model.predict(X_test)


# STEP 10: Evaluate model performance

accuracy = accuracy_score(
    y_test,
    predictions
)

precision = precision_score(
    y_test,
    predictions,
    pos_label="scam",
    zero_division=0
)

recall = recall_score(
    y_test,
    predictions,
    pos_label="scam",
    zero_division=0
)


print("\n===================================")
print("       SIGNALSIFT ML RESULTS")
print("===================================")

print(f"Accuracy:  {accuracy * 100:.2f}%")

print(f"Precision: {precision * 100:.2f}%")

print(f"Recall:    {recall * 100:.2f}%")


print("\nDetailed classification report:")

print(
    classification_report(
        y_test,
        predictions,
        labels=["safe", "scam"],
        zero_division=0
    )
)


# STEP 11: Display confusion matrix

matrix = confusion_matrix(
    y_test,
    predictions,
    labels=["safe", "scam"]
)

matrix_df = pd.DataFrame(
    matrix,
    index=["Actual Safe", "Actual Scam"],
    columns=["Predicted Safe", "Predicted Scam"]
)

print("\nConfusion Matrix:")

print(matrix_df)


# STEP 12: Save the trained model

joblib.dump(model, MODEL_PATH)

print("\nModel saved successfully!")

print("Model location:", MODEL_PATH)

print("\nSignalSift ML training completed!")