import pickle
import pandas as pd
import os
import numpy as np

# Get the directory where this file is located
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Load everything once
model = pickle.load(open(os.path.join(BASE_DIR, "model/model.pkl"), "rb"))
mlb = pickle.load(open(os.path.join(BASE_DIR, "model/encoder.pkl"), "rb"))

# Load all datasets
dataset = pd.read_csv(os.path.join(BASE_DIR, "../datasets/dataset.csv"))
desc = pd.read_csv(os.path.join(BASE_DIR, "model/desc.csv"))
prec = pd.read_csv(os.path.join(BASE_DIR, "model/prec.csv"))
sev = pd.read_csv(os.path.join(BASE_DIR, "model/sev.csv"))

# Get valid symptoms from the encoder
VALID_SYMPTOMS = set(mlb.classes_)
# Get all 41 unique diseases from training data
VALID_DISEASES = sorted(list(set(dataset["Disease"])))




def predict_disease(symptoms_input):
    try:
        # Normalize input (keep your logic)
        symptoms_input = [s.strip().lower().replace(" ", "_") for s in symptoms_input]

        # Validate symptoms
        invalid_symptoms = [s for s in symptoms_input if s not in VALID_SYMPTOMS]
        if invalid_symptoms:
            return {
                "error": f"Unknown symptoms: {invalid_symptoms}",
                "invalid_symptoms": invalid_symptoms,
                "sample_valid_symptoms": sorted(list(VALID_SYMPTOMS))[:10]
            }

        valid_input = [s for s in symptoms_input if s in VALID_SYMPTOMS]

        if not valid_input:
            return {
                "error": "No valid symptoms provided",
                "sample_valid_symptoms": sorted(list(VALID_SYMPTOMS))[:10]
            }

        # Encode
        encoded = mlb.transform([valid_input])

        # 🔥 NEW: Get probabilities
        probs = model.predict_proba(encoded)[0]

        # Top 3 predictions
        top_indices = np.argsort(probs)[-3:][::-1]

        top_predictions = [
            {
                "disease": model.classes_[i],
                "confidence": round(float(probs[i]) * 100, 2)
            }
            for i in top_indices
        ]

        # Primary disease (same as before)
        disease = top_predictions[0]["disease"]

        # 🔥 SAFETY FILTER (IMPORTANT)
        if disease == "AIDS":
            if not any(x in valid_input for x in ["weight_loss", "chronic_fatigue", "immune_deficiency"]):
                # downgrade confidence
                top_predictions[0]["confidence"] *= 0.3

        # Description
        description_row = desc[desc["Disease"] == disease]
        description = (
            description_row["Description"].values[0]
            if len(description_row) > 0
            else "No description available"
        )

        # Precautions
        precaution_row = prec[prec["Disease"] == disease]
        precautions = []
        if len(precaution_row) > 0:
            precautions = [
                p for p in precaution_row.iloc[:, 1:].values.flatten().tolist()
                if pd.notna(p) and p != ""
            ]

        # Severity (keep your logic)
        severity = 0
        for symptom in valid_input:
            severity_row = sev[sev["Symptom"] == symptom]
            if len(severity_row) > 0:
                severity = max(severity, int(severity_row["weight"].values[0]))

        return {
            # ✅ existing fields (unchanged)
            "disease": disease,
            "description": description,
            "precautions": precautions,
            "severity": severity,
            "symptoms_used": valid_input,

            # 🔥 NEW FIELD (VERY IMPORTANT)
            "topPredictions": top_predictions,
        }

    except Exception as e:
        return {"error": str(e)}

def get_valid_symptoms():
    """Return all valid symptoms for reference"""
    return sorted(list(VALID_SYMPTOMS))
def get_valid_diseases():
    """Return all diseases the model can predict"""
    return sorted(list(VALID_DISEASES))


def predict_symptoms_from_vitals(vitals):
    """
    Predict symptoms based on vitals readings.
    Returns a list of predicted symptoms.
    """
    try:
        predicted_symptoms = []

        # Extract vitals
        temp = vitals.get('temperature', 37.0)
        spo2 = vitals.get('spo2', 98.0)
        hr = vitals.get('heartRate', 72.0)
        bp_systolic = vitals.get('bpSystolic', 120.0)
        bp_diastolic = vitals.get('bpDiastolic', 80.0)

        # Temperature-based symptoms
        if temp > 38.5:
            predicted_symptoms.extend(['high_fever', 'fever'])
        elif temp > 37.5:
            predicted_symptoms.append('fever')
        elif temp < 35.0:
            predicted_symptoms.append('chills')

        # SpO2-based symptoms
        if spo2 < 90:
            predicted_symptoms.extend(['shortness_of_breath', 'breathlessness'])
        elif spo2 < 95:
            predicted_symptoms.append('breathlessness')

        # Heart rate-based symptoms
        if hr > 120:
            predicted_symptoms.append('rapid_heartbeat')
        elif hr < 50:
            predicted_symptoms.extend(['fatigue', 'weakness'])
        elif hr > 100:
            predicted_symptoms.append('palpitations')

        # Blood pressure-based symptoms
        if bp_systolic > 160 or bp_diastolic > 100:
            predicted_symptoms.extend(['headache', 'dizziness'])
        elif bp_systolic > 140 or bp_diastolic > 90:
            predicted_symptoms.append('headache')
        elif bp_systolic < 90 or bp_diastolic < 60:
            predicted_symptoms.extend(['dizziness', 'fatigue'])

        # Filter to only valid symptoms
        valid_predicted = [s for s in predicted_symptoms if s in VALID_SYMPTOMS]

        # Remove duplicates
        valid_predicted = list(set(valid_predicted))

        return {
            "predicted_symptoms": valid_predicted,
            "vitals_used": vitals,
            "confidence": "medium"  # Since this is rule-based
        }

    except Exception as e:
        return {"error": str(e)}