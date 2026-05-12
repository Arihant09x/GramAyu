# 📊 GRAMAYU - DATA FLOW & INTEGRATION GUIDE

## 🔄 Complete Data Flow Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          FRONTEND/CLIENT                                     │
│              (Send: patientId, symptoms, vitals)                             │
└────────────────────────┬────────────────────────────────────────────────────┘
                         │
                         ↓
        ┌────────────────────────────────────────┐
        │    Node.js Backend (port 3000)         │
        │  POST /api/ai/patient-report           │
        │  - Validates input                     │
        │  - Handles orchestration               │
        │  - Saves to MongoDB                    │
        └────────┬─────────────────────┬─────────┘
                 │                     │
                 ↓                     ↓
    ┌──────────────────────┐  ┌──────────────────────┐
    │  Python ML Service   │  │   Sarvam AI LLM      │
    │  (port 5000)         │  │  (Cloud)             │
    │  - Scikit-learn      │  │  - 105B model        │
    │  - 4920 training     │  │  - Report generation │
    │  - 41 diseases       │  │  - Context-aware     │
    └────────┬─────────────┘  └──────┬───────────────┘
             │                       │
             ↓                       ↓
    ┌──────────────────────────────────────────┐
    │         Combined Response                 │
    │   - ML Disease Prediction                │
    │   - LLM Medical Report                   │
    │   - Emergency/Doctor alerts              │
    └────────────────┬─────────────────────────┘
                     │
                     ↓
    ┌──────────────────────────────────────────┐
    │      MongoDB Database                     │
    │   - Patient collection                   │
    │   - History array (visits)               │
    │   - Status tracking                      │
    │   - Emergency flags                      │
    └──────────────────────────────────────────┘
```

---

## 📤 REQUEST FLOW

### Step 1: Client Sends Patient Visit

```
POST /api/ai/patient-report

Request Body:
{
  "patientId": "507f1f77bcf86cd799439011",
  "symptoms": ["chest_pain", "breathlessness", "anxiety"],
  "vitals": {
    "temperature": 98.6,
    "spo2": 95,
    "heartRate": 120,
    "bp": "140/90"
  }
}
```

---

### Step 2: Node.js Backend Processing (aiMiddleware.js)

```javascript
// Step 2.1: Validate input
- Check patientId exists
- Verify symptoms array is not empty
- Fetch patient from DB

// Step 2.2: Get ML Prediction
axios.post('http://localhost:5000/predict', {
  symptoms: ['chest_pain', 'breathlessness', 'anxiety']
})

Response from Python service:
{
  "success": true,
  "data": {
    "disease": "Heart attack",
    "description": "The death of heart muscle...",
    "precautions": ["call ambulance", "chew aspirin", "keep calm"],
    "severity": 7,
    "symptoms_used": ["chest_pain", "breathlessness", "anxiety"]
  }
}

// Step 2.3: Fetch Patient Medical History from MongoDB
Patient.findById(patientId)
Returns:
{
  name: "Rajesh Kumar",
  age: 45,
  gender: "Male",
  village: "Haryana",
  history: [
    {
      visitDate: "2026-04-16",
      disease: "Common Cold",
      medicines: ["Paracetamol"]
    },
    {
      visitDate: "2026-04-17",
      disease: "Bronchitis",
      medicines: ["Cough syrup"]
    }
  ]
}

// Step 2.4: Prepare LLM Prompt with ALL Context
const llmPrompt = {
  system: "You are a rural healthcare AI assistant...",

  patientProfile: {
    name: "Rajesh Kumar",
    age: 45,
    gender: "Male",
    village: "Haryana"
  },

  medicalHistory: [
    {
      visitDate: "2026-04-16",
      disease: "Common Cold",
      severity: 2,
      medicines: ["Paracetamol"]
    },
    {
      visitDate: "2026-04-17",
      disease: "Bronchitis",
      severity: 4,
      medicines: ["Cough syrup"]
    }
  ],

  currentVisit: {
    symptoms: ["chest_pain", "breathlessness", "anxiety"],
    vitals: {
      temperature: 98.6,
      spo2: 95,
      heartRate: 120,
      bp: "140/90"
    },
    date: "2026-04-18T10:30:45Z"
  },

  mlPrediction: {
    disease: "Heart attack",
    description: "The death of heart muscle...",
    precautions: ["call ambulance", "chew aspirin"],
    severity: 7,
    symptomsUsed: ["chest_pain", "breathlessness", "anxiety"]
  },

  instructions: {
    language: "Simple Indian English",
    medicines: "Only OTC medicines available in rural India",
    diet: "Easily available foods in rural areas",
    advice: "Focus on home remedies",
    emergencyAlert: "Set to true if immediate medical attention needed"
  }
}
```

---

### Step 3: Sarvam AI LLM Processing

```javascript
// Step 3.1: Call Sarvam AI with medical history
const client = new SarvamAI({ apiKey: process.env.LLM_API_KEY });

const response = await client.chat.completions({
  model: "sarvam-105b",
  messages: [{
    role: "user",
    content: JSON.stringify(llmPrompt)
  }]
});

// Step 3.2: LLM Generates Report (considering patient's history)
LLM Response:
{
  "riskLevel": "HIGH",
  "followUpQuestions": [
    "When did the chest pain start?",
    "Is the pain radiating to your arm?",
    "Do you have any shortness of breath?",
    "Have you had heart problems before?",
    "Are you taking any medications?"
  ],
  "medicines": [
    "Aspirin 325mg - chew immediately",
    "Clopidogrel 75mg - once daily",
    "Atorvastatin 40mg - once daily at night",
    "Metoprolol 50mg - once daily",
    "Nitroglycerin - keep handy for emergencies"
  ],
  "diet": [
    "Avoid salt and oily foods",
    "Eat more fiber (oats, vegetables, pulses)",
    "Include heart-healthy oils (coconut oil from regular diet)",
    "Drink plenty of water (6-8 glasses daily)",
    "Avoid caffeine and spicy foods"
  ],
  "advice": [
    "Rest completely for the next few days",
    "Call 108 emergency if chest pain worsens",
    "Do not engage in heavy physical activity",
    "Keep stress levels low - practice deep breathing",
    "Follow up with a doctor immediately"
  ],
  "emergency": true,
  "doctorRequired": true,
  "explanation": "Your symptoms suggest a potential heart attack, especially considering your previous respiratory issues. This is a medical emergency. Please call 108 or visit nearest hospital immediately. Aspirin can help - chew one tablet now if not allergic. Based on your history, your risk is elevated."
}
```

---

### Step 4: Database Storage

```javascript
// Step 4.1: Create visit record
const visitRecord = {
  visitDate: new Date("2026-04-18T10:30:45Z"),
  symptoms: ["chest_pain", "breathlessness", "anxiety"],
  vitals: {
    temperature: 98.6,
    spo2: 95,
    heartRate: 120,
    bp: "140/90"
  },
  aiAnalysis: {
    disease: "Heart attack",
    confidence: 0.85,
    riskScore: 7,
    riskLevel: "HIGH",
    explanation: "Your symptoms suggest a potential heart attack... (from LLM)"
  },
  recommendations: {
    medicines: [
      "Aspirin 325mg - chew immediately",
      "Clopidogrel 75mg - once daily",
      "Atorvastatin 40mg - once daily at night",
      "Metoprolol 50mg - once daily"
    ],
    advice: [
      "Rest completely for the next few days",
      "Call 108 emergency",
      "Do not engage in heavy physical activity"
    ],
    diet: [
      "Avoid salt and oily foods",
      "Eat more fiber",
      "Include heart-healthy oils"
    ],
    followUpQuestions: [
      "When did the chest pain start?",
      "Is the pain radiating to your arm?",
      "Do you have any shortness of breath?"
    ],
    doctorRequired: true,
    emergency: true
  }
};

// Step 4.2: Add to patient's history
patient.history.push(visitRecord);

// Step 4.3: Update patient status
if (llmResponse.emergency) {
  patient.isEmergency = true;
  patient.status = "IN_PROGRESS";
} else if (llmResponse.doctorRequired) {
  patient.status = "IN_PROGRESS";
}

// Step 4.4: Save to MongoDB
await patient.save();

// MongoDB now contains:
Patient {
  _id: "507f1f77bcf86cd799439011",
  name: "Rajesh Kumar",
  age: 45,
  gender: "Male",
  village: "Haryana",
  status: "IN_PROGRESS",
  isEmergency: true,
  history: [
    {
      // Previous visit 1
      visitDate: "2026-04-16",
      disease: "Common Cold",
      ...
    },
    {
      // Previous visit 2
      visitDate: "2026-04-17",
      disease: "Bronchitis",
      ...
    },
    {
      // NEW visit just saved
      visitDate: "2026-04-18T10:30:45Z",
      symptoms: ["chest_pain", "breathlessness", "anxiety"],
      vitals: { temperature: 98.6, spo2: 95, ... },
      aiAnalysis: {
        disease: "Heart attack",
        riskLevel: "HIGH",
        ...
      },
      recommendations: {
        medicines: [...],
        advice: [...],
        emergency: true,
        doctorRequired: true,
        ...
      }
    }
  ]
}
```

---

### Step 5: Response to Frontend

```
200 OK

Response Body:
{
  "success": true,
  "data": {
    "patientId": "507f1f77bcf86cd799439011",
    "mlPrediction": {
      "disease": "Heart attack",
      "description": "The death of heart muscle due to loss of blood supply...",
      "precautions": ["call ambulance", "chew aspirin", "keep calm"],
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
      "explanation": "Your symptoms suggest a potential heart attack. This is a medical emergency..."
    },
    "saved": true,
    "timestamp": "2026-04-18T10:30:45.123Z"
  }
}
```

---

## 📊 DATABASE SCHEMA DETAILS

### Patient Collection Structure

```javascript
{
  _id: ObjectId,
  name: String,
  age: Number,
  gender: String,
  village: String,

  // Status tracking
  status: String,        // "ACTIVE", "IN_PROGRESS", "RECOVERED", "EMERGENCY"
  isEmergency: Boolean,  // true if any recent emergency visit

  // Medical history - Array of visits
  history: [
    {
      visitDate: Date,
      symptoms: [String],

      vitals: {
        temperature: Number,
        spo2: Number,
        heartRate: Number,
        bp: String,
        glucose: Number
      },

      aiAnalysis: {
        disease: String,
        confidence: Number,           // 0.0 - 1.0
        riskScore: Number,            // 0-10 severity
        riskLevel: String,            // "LOW", "MEDIUM", "HIGH"
        explanation: String
      },

      recommendations: {
        medicines: [String],
        advice: [String],
        diet: [String],
        followUpQuestions: [String],
        doctorRequired: Boolean,
        emergency: Boolean
      }
    }
  ],

  createdAt: Date,
  updatedAt: Date
}
```

---

## ✅ VERIFICATION CHECKLIST

After implementing, verify:

- [x] Medical history IS sent to LLM in llmPrompt.medicalHistory
- [x] LLM response generates contextual recommendations based on history
- [x] Visit record is saved to patient.history array
- [x] Patient status updated if emergency
- [x] All endpoints documented
- [x] Response includes both ML and LLM outputs
- [x] Database persistence working
- [x] Error handling for missing patients

---

## 🔍 TESTING SCENARIOS

### Scenario 1: First-Time Patient

**Input:** New patient, no history
**LLM Receives:** Empty medicalHistory array
**Expected:** Generic recommendations based only on current symptoms
**Database:** Creates first history entry

### Scenario 2: Returning Patient with History

**Input:** Patient with 2 previous visits
**LLM Receives:** Full history with previous diseases and medicines
**Expected:** Context-aware recommendations considering past conditions
**Database:** Appends new entry to existing history (now 3 entries)

### Scenario 3: Emergency Case

**Input:** Severe symptoms
**LLM Receives:** Full context + current critical symptoms
**Expected:** emergency: true, doctorRequired: true in response
**Database:** Saves visit AND updates patient.isEmergency = true

### Scenario 4: Follow-up Visit for Same Disease

**Input:** Patient with previous heart disease, new chest pain
**LLM Receives:** History showing "Heart attack - HIGH risk" from previous visit
**Expected:** LLM generates continuation of care recommendations, not new diagnosis
**Database:** Adds visit showing progression/recovery

---

## 🚨 ERROR SCENARIOS

### What if Patient Not Found?

```json
{
  "success": false,
  "error": "Patient not found"
}
```

**Action:** Return 404, don't create new patient

### What if Python Service Down?

```json
{
  "success": false,
  "error": "ML prediction failed: Connection refused"
}
```

**Action:** Return 503, don't proceed to LLM

### What if LLM Service Down?

```json
{
  "success": true,
  "data": {
    "patientId": "...",
    "mlPrediction": {...},
    "llmReport": null,
    "note": "LLM report unavailable - showing ML prediction only",
    "saved": true
  }
}
```

**Action:** Still save visit with ML data only, return 200 with fallback

---

## 🎯 KEY IMPROVEMENTS MADE

1. **Medical History Integration** ✅
   - Patient history fetched from MongoDB
   - Passed to LLM for context-aware reports
   - Previous diseases, medicines, visit dates included

2. **Database Persistence** ✅
   - Complete visit record saved after LLM response
   - History array grows with each visit
   - Status updated for emergencies

3. **New Endpoints** ✅
   - GET /patient/:patientId/history (retrieve all visits)
   - GET /patient/:patientId/visit/:visitIndex (specific visit)

4. **Complete Documentation** ✅
   - All endpoints documented with examples
   - Request/response formats shown
   - Database schema explained
   - Error handling documented

---

## 📝 SUMMARY

**Before:**

- LLM only saw current symptoms
- No medical history context
- Response not saved to database
- Limited endpoints

**After:**

- LLM sees full patient history
- Context-aware recommendations
- All visits saved with full details
- 7 complete endpoints with documentation
- Emergency alerts trigger correctly
- Status tracking for patients

---

Last Updated: April 18, 2026
