import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import MultiLabelBinarizer
import pickle

# Load main dataset
df = pd.read_csv("../datasets/dataset.csv")

# Combine all symptom columns and convert to list format
symptom_cols = [col for col in df.columns if col.startswith("Symptom_")]
symptoms = df[symptom_cols].apply(
    lambda row: [symptom.strip().lower() for symptom in row if pd.notna(symptom) and symptom != ""],
    axis=1
)

# Encode
mlb = MultiLabelBinarizer()
X = mlb.fit_transform(symptoms)

# Target
y = df["Disease"]

# Train model
model = RandomForestClassifier(
    n_estimators=1000,
    max_depth=20,
    random_state=42
)

model.fit(X, y)

# Save model + encoder
pickle.dump(model, open("model/model.pkl", "wb"))
pickle.dump(mlb, open("model/encoder.pkl", "wb"))

print("✅ Model trained & saved")