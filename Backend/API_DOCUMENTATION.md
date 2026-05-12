# 📚 GRAMAYU NODE.JS BACKEND - COMPLETE API DOCUMENTATION

## 🌐 Base URL

```
http://localhost:3000/api
```

---

## 📋 TABLE OF CONTENTS

1. [AI Service Endpoints](#ai-service-endpoints)
2. [Health Check](#health-check)
3. [Symptom Management](#symptom-management)
4. [Disease Management](#disease-management)
5. [Disease Prediction](#disease-prediction)
6. [Patient Report Generation](#patient-report-generation)
7. [Patient History](#patient-history)
8. [Error Responses](#error-responses)
9. [Database Schema](#database-schema)
10. [Implementation Examples](#implementation-examples)

---

## 🔌 AI SERVICE ENDPOINTS

All endpoints are prefixed with `/api/ai`

| Endpoint                                | Method | Auth | Purpose                       |
| --------------------------------------- | ------ | ---- | ----------------------------- |
| `/health`                               | GET    | No   | Check AI service status       |
| `/symptoms`                             | GET    | No   | Get all valid symptoms        |
| `/diseases`                             | GET    | No   | Get all diseases              |
| `/predict`                              | POST   | No   | Predict disease from symptoms |
| `/patient-report`                       | POST   | No   | Generate ML + LLM report      |
| `/patient/:patientId/history`           | GET    | No   | Get patient's medical history |
| `/patient/:patientId/visit/:visitIndex` | GET    | No   | Get specific visit record     |

---

## 🏥 HEALTH CHECK

### Check AI Service Health

```
GET /api/ai/health
```

**Description:** Verify if the AI service (Python microservice) is running and accessible.

**Response:**

```json
{
  "success": true,
  "message": "AI Service is healthy"
}
```

**Error Response:**

```json
{
  "success": false,
  "error": "AI Service is unavailable. Please try again later."
}
```

**Status Codes:**

- `200` - AI Service is healthy
- `503` - AI Service is unavailable

---

## 🔍 SYMPTOM MANAGEMENT

### Get All Valid Symptoms

```
GET /api/ai/symptoms
```

**Description:** Get list of all 131 valid symptoms that the ML model recognizes.

**Response:**

```json
{
  "success": true,
  "total": 131,
  "symptoms": [
    "chest_pain",
    "breathlessness",
    "anxiety",
    "headache",
    "fever",
    "cough",
    "body_ache",
    "fatigue",
    "nausea",
    "vomiting",
    ...
  ]
}
```

**Example Usage:**

```javascript
const response = await axios.get("http://localhost:3000/api/ai/symptoms");
const symptoms = response.data.symptoms;
```

---

## 🏢 DISEASE MANAGEMENT

### Get All Valid Diseases

```
GET /api/ai/diseases
```

**Description:** Get list of all 41 diseases the model can predict.

**Response:**

```json
{
  "success": true,
  "total": 41,
  "diseases": [
    "Fungal infection",
    "Allergy",
    "GERD",
    "Chronic cholestasis",
    "Drug Reaction",
    "Peptic ulcer disease",
    "AIDS",
    "Diabetes",
    "Gastroenteritis",
    "Bronchial Asthma",
    "Hypertension",
    "Migraine",
    "Cervical spondylosis",
    "Paralysis (brain hemorrhage)",
    "Jaundice",
    "Malaria",
    "Chicken pox",
    "Dengue",
    "Typhoid",
    "Hepatitis A",
    "Hepatitis B",
    "Hepatitis C",
    "Hepatitis D",
    "Hepatitis E",
    "Alcoholic hepatitis",
    "Tuberculosis",
    "Common Cold",
    "Pneumonia",
    "Dimorphic hemorrhoids(piles)",
    "Heart attack",
    "Varicose veins",
    "Hypothyroidism",
    "Hyperthyroidism",
    "Hypoglycemia",
    "Osteoarthritis",
    "Arthritis",
    "(vertigo) Paroxysmal Positional Vertigo",
    "Acne",
    "Urinary tract infection",
    "Psoriasis",
    "Impetigo"
  ]
}
```

**Example Usage:**

```javascript
const response = await axios.get("http://localhost:3000/api/ai/diseases");
console.log(`Model can predict ${response.data.total} diseases`);
```

---

## 🎯 DISEASE PREDICTION

### Predict Disease from Symptoms

```
POST /api/ai/predict
```

**Description:** Get ML disease prediction from a list of symptoms. This is a QUICK prediction without patient history.

**Request Body:**

```json
{
  "symptoms": ["chest_pain", "breathlessness", "anxiety"]
}
```

**Parameters:**

- `symptoms` (required, array): List of symptom names (must be from valid symptoms list)
  - Type: String array
  - Min length: 1
  - Max length: 17
  - Example: ["chest_pain", "breathlessness", "anxiety"]

**Response (Success):**

```json
{
  "success": true,
  "data": {
    "disease": "Heart attack",
    "description": "The death of heart muscle due to the loss of blood supply. The loss of blood supply is usually caused by a complete blockage of a coronary artery, one of the arteries that supplies blood to the heart muscle.",
    "precautions": ["call ambulance", "chew or swallow aspirin", "keep calm"],
    "severity": 7,
    "symptoms_used": ["chest_pain", "breathlessness", "anxiety"]
  }
}
```

**Response (Invalid Symptoms):**

```json
{
  "success": false,
  "error": "Unknown symptoms: ['fever', 'cough']. Valid symptoms: ...",
  "invalid_symptoms": ["fever", "cough"],
  "sample_valid_symptoms": [
    "chest_pain",
    "breathlessness",
    "anxiety",
    ...
  ]
}
```

**Example Usage:**

```javascript
try {
  const response = await axios.post("http://localhost:3000/api/ai/predict", {
    symptoms: ["chest_pain", "breathlessness"],
  });

  console.log(`Predicted: ${response.data.data.disease}`);
  console.log(`Severity: ${response.data.data.severity}/10`);
  console.log(`Precautions:`, response.data.data.precautions);
} catch (error) {
  console.error("Prediction failed:", error.response.data);
}
```

**Status Codes:**

- `200` - Prediction successful
- `400` - Invalid symptoms provided
- `503` - AI Service unavailable

---

## 📝 PATIENT REPORT GENERATION

### Generate Patient Report (ML + LLM) & Save to Database

```
POST /api/ai/patient-report
```

**Description:**

- Get ML disease prediction
- Generate comprehensive LLM-powered patient report
- Save complete visit record to patient's medical history in database

**Request Body:**

```json
{
  "patientId": "507f1f77bcf86cd799439011",
  "symptoms": ["chest_pain", "breathlessness", "anxiety"],
  "vitals": {
    "temperature": 98.6,
    "spo2": 95,
    "heartRate": 120,
    "bp": "140/90",
    "glucose": 110
  }
}
```

**Parameters:**

- `patientId` (required): MongoDB ObjectId of patient
- `symptoms` (required, array): List of symptoms
- `vitals` (optional, object):
  - `temperature`: Number (°F or °C)
  - `spo2`: Number (0-100, blood oxygen percentage)
  - `heartRate`: Number (bpm)
  - `bp`: String (format: "systolic/diastolic")
  - `glucose`: Number (mg/dL)

**Response (Success):**

```json
{
  "success": true,
  "data": {
    "patientId": "507f1f77bcf86cd799439011",
    "mlPrediction": {
      "disease": "Heart attack",
      "description": "The death of heart muscle...",
      "precautions": ["call ambulance", "chew or swallow aspirin", "keep calm"],
      "severity": 7,
      "symptoms_used": ["chest_pain", "breathlessness", "anxiety"]
    },
    "llmReport": {
      "riskLevel": "HIGH",
      "followUpQuestions": [
        "When did the chest pain start?",
        "Is the pain radiating to your arm?",
        "Do you have any shortness of breath?",
        "Have you had heart problems before?",
        "Are you taking any medications?"
      ],
      "medicines": [
        "Aspirin 325mg - chew immediately, then once daily",
        "Clopidogrel 75mg - once daily",
        "Atorvastatin 40mg - once daily at night",
        "Metoprolol 50mg - once daily"
      ],
      "diet": [
        "Avoid salt and oily foods",
        "Eat more fiber (oats, vegetables)",
        "Include heart-healthy oils (olive oil)",
        "Drink plenty of water",
        "Avoid caffeine and spicy foods"
      ],
      "advice": [
        "Rest completely for the next few days",
        "Call emergency if chest pain worsens",
        "Do not engage in heavy physical activity",
        "Keep stress levels low - practice deep breathing",
        "Follow up with a doctor immediately"
      ],
      "emergency": true,
      "doctorRequired": true,
      "explanation": "Your symptoms suggest a potential heart attack. This is a medical emergency. Please call 108 or visit nearest hospital immediately. Aspirin can help - chew one tablet now if not allergic. Do not delay seeking medical help."
    },
    "saved": true,
    "timestamp": "2026-04-18T10:30:45.123Z"
  }
}
```

**Response (Patient Not Found):**

```json
{
  "success": false,
  "error": "Patient not found"
}
```

**Response (LLM Unavailable - Fallback):**

```json
{
  "success": true,
  "data": {
    "patientId": "507f1f77bcf86cd799439011",
    "mlPrediction": { ... },
    "llmReport": null,
    "note": "LLM report unavailable - showing ML prediction only",
    "saved": true,
    "timestamp": "2026-04-18T10:30:45.123Z"
  }
}
```

**What Gets Saved to Database:**

```javascript
{
  visitDate: Date,        // Current date/time
  symptoms: Array,        // User symptoms
  vitals: Object,         // Vital signs
  aiAnalysis: {
    disease: String,
    confidence: Number,
    riskScore: Number,    // Severity (0-10)
    riskLevel: String,    // "LOW", "MEDIUM", "HIGH"
    explanation: String
  },
  recommendations: {
    medicines: Array,
    advice: Array,
    diet: Array,
    followUpQuestions: Array,
    doctorRequired: Boolean,
    emergency: Boolean
  }
}
```

**Example Usage:**

```javascript
try {
  const response = await axios.post(
    "http://localhost:3000/api/ai/patient-report",
    {
      patientId: "507f1f77bcf86cd799439011",
      symptoms: ["chest_pain", "breathlessness", "anxiety"],
      vitals: {
        temperature: 98.6,
        spo2: 95,
        heartRate: 120,
        bp: "140/90",
      },
    },
  );

  const { mlPrediction, llmReport } = response.data.data;

  console.log("Disease:", mlPrediction.disease);
  console.log("Risk Level:", llmReport.riskLevel);
  console.log("Emergency:", llmReport.emergency);

  if (llmReport.emergency) {
    await sendEmergencyAlert(patientId);
  }

  if (llmReport.doctorRequired) {
    await notifyDoctor(patientId);
  }
} catch (error) {
  console.error("Report generation failed:", error.response.data);
}
```

**Status Codes:**

- `200` - Report generated and saved
- `400` - Invalid input
- `404` - Patient not found
- `500` - Server error

---

## 📚 PATIENT HISTORY

### Get Patient's Complete Medical History

```
GET /api/ai/patient/:patientId/history
```

**Description:** Get all past visit records for a patient.

**URL Parameters:**

- `patientId` (required): MongoDB ObjectId of patient

**Response (Success):**

```json
{
  "success": true,
  "data": {
    "patient": {
      "id": "507f1f77bcf86cd799439011",
      "name": "Rajesh Kumar",
      "age": 45,
      "gender": "Male",
      "village": "Haryana"
    },
    "historyCount": 3,
    "history": [
      {
        "visitDate": "2026-04-16T10:15:30.000Z",
        "symptoms": ["headache", "fever"],
        "vitals": { "temperature": 101.5 },
        "aiAnalysis": {
          "disease": "Common Cold",
          "riskScore": 2,
          "riskLevel": "LOW"
        },
        "recommendations": {
          "medicines": ["Paracetamol 500mg"],
          "diet": ["Warm liquids", "Chicken soup"],
          "advice": ["Rest well"]
        }
      },
      {
        "visitDate": "2026-04-17T14:20:15.000Z",
        "symptoms": ["cough", "body_ache"],
        "vitals": { "temperature": 100.2 },
        "aiAnalysis": {
          "disease": "Bronchitis",
          "riskScore": 4,
          "riskLevel": "MEDIUM"
        },
        "recommendations": {
          "medicines": ["Cough syrup", "Antibiotics"],
          "diet": ["Warm milk"],
          "advice": ["Avoid smoking"]
        }
      },
      {
        "visitDate": "2026-04-18T10:30:45.000Z",
        "symptoms": ["chest_pain", "breathlessness", "anxiety"],
        "vitals": { "temperature": 98.6, "heartRate": 120 },
        "aiAnalysis": {
          "disease": "Heart attack",
          "riskScore": 7,
          "riskLevel": "HIGH",
          "explanation": "..."
        },
        "recommendations": {
          "medicines": ["Aspirin", "..."],
          "advice": ["Emergency care needed"],
          "emergency": true,
          "doctorRequired": true
        }
      }
    ]
  }
}
```

**Response (Patient Not Found):**

```json
{
  "success": false,
  "error": "Patient not found"
}
```

**Example Usage:**

```javascript
try {
  const response = await axios.get(
    "http://localhost:3000/api/ai/patient/507f1f77bcf86cd799439011/history",
  );

  const { patient, history } = response.data.data;

  console.log(`Patient: ${patient.name}`);
  console.log(`Previous visits: ${history.length}`);

  // Show last 3 visits
  history.slice(-3).forEach((visit, idx) => {
    console.log(`Visit ${idx + 1}: ${visit.aiAnalysis.disease}`);
  });
} catch (error) {
  console.error("Failed to fetch history:", error.response.data);
}
```

**Status Codes:**

- `200` - History retrieved
- `404` - Patient not found
- `500` - Server error

---

### Get Specific Visit Record

```
GET /api/ai/patient/:patientId/visit/:visitIndex
```

**Description:** Get detailed information about a specific visit.

**URL Parameters:**

- `patientId` (required): MongoDB ObjectId of patient
- `visitIndex` (required): Index of visit (0 = first visit, 1 = second visit, etc.)

**Response (Success):**

```json
{
  "success": true,
  "data": {
    "visitDate": "2026-04-18T10:30:45.000Z",
    "symptoms": ["chest_pain", "breathlessness", "anxiety"],
    "vitals": {
      "temperature": 98.6,
      "spo2": 95,
      "heartRate": 120,
      "bp": "140/90",
      "glucose": null
    },
    "aiAnalysis": {
      "disease": "Heart attack",
      "confidence": 0.85,
      "riskScore": 7,
      "riskLevel": "HIGH",
      "explanation": "Your symptoms suggest a potential heart attack..."
    },
    "recommendations": {
      "medicines": ["Aspirin 325mg", "Clopidogrel 75mg", "Atorvastatin 40mg"],
      "advice": ["Call emergency", "Do not delay seeking help"],
      "diet": ["Avoid salt and oily foods"],
      "followUpQuestions": ["When did pain start?", "Is pain radiating?"],
      "doctorRequired": true,
      "emergency": true
    }
  }
}
```

**Example Usage:**

```javascript
// Get the latest visit
const patientId = "507f1f77bcf86cd799439011";
const response1 = await axios.get(
  `http://localhost:3000/api/ai/patient/${patientId}/history`,
);
const lastVisitIndex = response1.data.data.history.length - 1;

const response2 = await axios.get(
  `http://localhost:3000/api/ai/patient/${patientId}/visit/${lastVisitIndex}`,
);

console.log("Last visit:", response2.data.data);
```

---

## ⚠️ ERROR RESPONSES

### Common Error Response Format

```json
{
  "success": false,
  "error": "Descriptive error message"
}
```

### Error Types & Solutions

| Error                                | Status | Cause                 | Solution                             |
| ------------------------------------ | ------ | --------------------- | ------------------------------------ |
| `Symptoms must be a non-empty array` | 400    | No symptoms provided  | Provide at least 1 symptom           |
| `Unknown symptoms: [...]`            | 400    | Invalid symptom names | Use symptoms from `/api/ai/symptoms` |
| `Patient ID is required`             | 400    | Missing patientId     | Include `patientId` in request       |
| `Patient not found`                  | 404    | Patient doesn't exist | Check patientId is correct           |
| `AI Service is unavailable`          | 503    | Python service down   | Start Python app: `python app.py`    |
| `Invalid API Key`                    | 403    | Wrong API key         | Check `.env` files match             |

---

## 🗄️ DATABASE SCHEMA

### Patient Model - Medical History Structure

```javascript
{
  history: [
    {
      visitDate: Date,
      symptoms: [String],
      vitals: {
        temperature: Number,
        spo2: Number,
        heartRate: Number,
        bp: String,
        glucose: Number,
      },
      aiAnalysis: {
        disease: String,
        confidence: Number,
        riskScore: Number, // 0-10 severity
        riskLevel: String, // "LOW", "MEDIUM", "HIGH"
        explanation: String,
      },
      recommendations: {
        medicines: [String],
        advice: [String],
        diet: [String],
        followUpQuestions: [String],
        doctorRequired: Boolean,
        emergency: Boolean,
      },
    },
  ];
}
```

### What Gets Stored After Each Patient Report

**When you call POST `/api/ai/patient-report`:**

1. **ML Prediction** is retrieved from Python service
2. **LLM Report** is generated using Sarvam AI
3. **Visit Record** is created with:
   - Current symptoms
   - Vital signs
   - ML analysis results
   - LLM recommendations
4. **Saved to Database** in patient's history array
5. **Patient status updated** if emergency/doctor required

---

## 💻 IMPLEMENTATION EXAMPLES

### Example 1: Simple Symptom Check

```javascript
async function checkSymptoms(symptoms) {
  try {
    const response = await axios.post("http://localhost:3000/api/ai/predict", {
      symptoms,
    });

    if (response.data.success) {
      const pred = response.data.data;
      console.log(`Disease: ${pred.disease}`);
      console.log(`Severity: ${pred.severity}/10`);
      console.log(`Precautions:`, pred.precautions);
    }
  } catch (error) {
    console.error("Error:", error.response?.data?.error);
  }
}

// Usage
checkSymptoms(["chest_pain", "breathlessness"]);
```

### Example 2: Full Patient Visit with Report

```javascript
async function recordPatientVisit(patientId, symptoms, vitals) {
  try {
    // Generate report and save to DB
    const response = await axios.post(
      "http://localhost:3000/api/ai/patient-report",
      {
        patientId,
        symptoms,
        vitals,
      },
    );

    if (response.data.success) {
      const report = response.data.data;

      // Handle emergency
      if (report.llmReport?.emergency) {
        console.log("🚨 EMERGENCY - Call 108!");
        // Send emergency alert
      }

      // Handle doctor recommendation
      if (report.llmReport?.doctorRequired) {
        console.log("👨‍⚕️ Doctor consultation needed");
        // Notify doctor
      }

      // Store recommendations
      const recommendations = report.llmReport;
      console.log("Medicines:", recommendations.medicines);
      console.log("Diet:", recommendations.diet);
      console.log("Advice:", recommendations.advice);

      return report;
    }
  } catch (error) {
    console.error("Visit failed:", error.response?.data?.error);
  }
}

// Usage
recordPatientVisit(
  "507f1f77bcf86cd799439011",
  ["chest_pain", "breathlessness", "anxiety"],
  {
    temperature: 98.6,
    spo2: 95,
    heartRate: 120,
    bp: "140/90",
  },
);
```

### Example 3: View Patient Medical History

```javascript
async function getPatientMedicalHistory(patientId) {
  try {
    const response = await axios.get(
      `http://localhost:3000/api/ai/patient/${patientId}/history`,
    );

    if (response.data.success) {
      const { patient, history } = response.data.data;

      console.log(`Patient: ${patient.name}, Age: ${patient.age}`);
      console.log(`Previous visits: ${history.length}`);

      // Get disease patterns
      const diseases = history.map((h) => h.aiAnalysis.disease);
      console.log("Disease history:", diseases);

      // Get emergency alerts
      const emergencies = history.filter((h) => h.recommendations.emergency);
      console.log(`Emergency visits: ${emergencies.length}`);

      // Get doctor recommendations
      const doctorVisits = history.filter(
        (h) => h.recommendations.doctorRequired,
      );
      console.log(`Doctor required visits: ${doctorVisits.length}`);

      return { patient, history };
    }
  } catch (error) {
    console.error("Failed to fetch history:", error.response?.data?.error);
  }
}

// Usage
getPatientMedicalHistory("507f1f77bcf86cd799439011");
```

### Example 4: Track Disease Progression

```javascript
async function analyzePatientProgress(patientId) {
  try {
    const response = await axios.get(
      `http://localhost:3000/api/ai/patient/${patientId}/history`,
    );

    const history = response.data.data.history;

    // Sort by date
    const sorted = history.sort(
      (a, b) => new Date(a.visitDate) - new Date(b.visitDate),
    );

    console.log("Disease Progression:");
    sorted.forEach((visit, idx) => {
      const date = new Date(visit.visitDate).toLocaleDateString();
      const disease = visit.aiAnalysis.disease;
      const riskLevel = visit.aiAnalysis.riskLevel;

      console.log(`${idx + 1}. ${date}: ${disease} (${riskLevel} risk)`);
    });

    // Check if improving or worsening
    const lastVisit = sorted[sorted.length - 1];
    const prevVisit = sorted[sorted.length - 2];

    if (lastVisit && prevVisit) {
      const lastRisk = lastVisit.aiAnalysis.riskScore;
      const prevRisk = prevVisit.aiAnalysis.riskScore;

      if (lastRisk < prevRisk) {
        console.log("✅ Patient improving");
      } else if (lastRisk > prevRisk) {
        console.log("⚠️ Patient condition worsening");
      } else {
        console.log("➡️ Patient status unchanged");
      }
    }
  } catch (error) {
    console.error("Analysis failed:", error.response?.data?.error);
  }
}

// Usage
analyzePatientProgress("507f1f77bcf86cd799439011");
```

---

## 🧪 TESTING ENDPOINTS

### Using cURL

```bash
# Get symptoms
curl http://localhost:3000/api/ai/symptoms

# Predict disease
curl -X POST http://localhost:3000/api/ai/predict \
  -H "Content-Type: application/json" \
  -d '{"symptoms":["chest_pain","breathlessness"]}'

# Generate report with patient history
curl -X POST http://localhost:3000/api/ai/patient-report \
  -H "Content-Type: application/json" \
  -d '{
    "patientId": "507f1f77bcf86cd799439011",
    "symptoms": ["chest_pain", "breathlessness"],
    "vitals": {"temperature": 98.6, "heartRate": 120}
  }'

# Get patient history
curl http://localhost:3000/api/ai/patient/507f1f77bcf86cd799439011/history

# Get specific visit
curl http://localhost:3000/api/ai/patient/507f1f77bcf86cd799439011/visit/0
```

### Using Postman

1. Create collection: "GramAyu API"
2. Add requests for each endpoint
3. Set BASE_URL variable: `http://localhost:3000/api`
4. Test each endpoint

---

## ✅ VALIDATION CHECKLIST

Before deploying, verify:

- [ ] All endpoints return proper JSON responses
- [ ] Error handling works for invalid inputs
- [ ] Patient history is saved correctly to DB
- [ ] LLM fallback works when service is unavailable
- [ ] Vitals are optional in requests
- [ ] Emergency alerts trigger correctly
- [ ] Doctor notifications work
- [ ] Patient status updates after emergency
- [ ] All 41 diseases are recognized
- [ ] All 131 symptoms work

---

## 🚀 QUICK START

1. **Start Python service:**

   ```bash
   cd AI-Service && python app.py
   ```

2. **Start Node.js backend:**

   ```bash
   cd Backend && npm start
   ```

3. **Test health:**

   ```bash
   curl http://localhost:3000/api/ai/health
   ```

4. **Make API calls** using examples above

---

**Documentation Generated:** April 18, 2026
**API Version:** 1.0.0
**Last Updated:** April 18, 2026
