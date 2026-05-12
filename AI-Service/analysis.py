import pandas as pd
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
df = pd.read_csv(os.path.join(BASE_DIR, "../datasets/dataset.csv"))

symptom_cols = [col for col in df.columns if col.startswith("Symptom_")]
symptom_freq = {}

for col in symptom_cols:
    for symptom in df[col].dropna():
        s = symptom.strip().lower()
        symptom_freq[s] = symptom_freq.get(s, 0) + 1

sorted_symptoms = sorted(symptom_freq.items(), key=lambda x: x[1])

print("=" * 50)
print("LEAST USED SYMPTOMS (for model validation)")
print("=" * 50)
for symptom, count in sorted_symptoms[:15]:
    print(f"  {symptom}: {count} times")

print("\n" + "=" * 50)
print("DATASET STATISTICS")
print("=" * 50)
print(f"Total Training Records: {len(df)}")
print(f"Unique Diseases: {df['Disease'].nunique()}")
print(f"Total Unique Symptoms: {len(symptom_freq)}")
print(f"\nModel is trained on ALL 4920 records with 41 diseases!")
