# 🧪 Testing Guide: Hybrid AI System

**Date:** April 21, 2026

---

## ✅ Pre-Testing Checklist

Before running tests, ensure:

- [ ] Python ML backend is running on `http://localhost:5000`
- [ ] Node.js backend is running on `http://localhost:3000`
- [ ] MongoDB is connected
- [ ] Sarvam AI API key is valid in `.env`
- [ ] Patient exists with ID: `69e601ea5c3a32c4a9ffacba`

---

## 🔬 Test Case 1: Generic Symptoms (Your Example)

**Purpose:** Verify safety filter allows common diseases

### Request

```bash
POST /api/patient/add-visit/69e601ea5c3a32c4a9ffacba
Authorization: Bearer <TOKEN>
Content-Type: application/json

{
  "symptoms": ["vomiting", "high_fever", "headache"],
  "vitals": {
    "temperature": 39.9,
    "spo2": 92,
    "heartRate": 105,
    "bp": "140/90",
    "glucose": 110
  }
}
```

### What to Check

**In Console Output:**

```
✅ Look for:
- "🛡️ Safety Filter Check:" message
- "confidence: 'HIGH'" or "confidence: 'MEDIUM'"
- NOT "VALIDATION FAILED"
```

**In Response:**

```json
{
  "success": true,
  "report": {
    "quickResponse": {
      "disease": "Malaria" or "Viral Fever",
      "confidence": 80+ // Should be high
    },
    "diagnostic": {
      "validationStatus": {
        "valid": true,
        "confidence": "HIGH" // Should be HIGH
      }
    }
  }
}
```

### Expected Outcome

✅ **Disease:** Malaria or Viral Fever  
✅ **Confidence:** 80-95%  
✅ **Risk Level:** MEDIUM or LOW  
✅ **Emergency:** false

---

## 🔬 Test Case 2: Safety Filter Rejection

**Purpose:** Verify AIDS is blocked with generic symptoms

### Request (Simulated - ML predicts AIDS)

```bash
# Manually add symptoms that might trigger AIDS prediction
# Note: This depends on ML model behavior
{
  "symptoms": ["fever", "cough", "weight_loss"],
  "vitals": {...}
}
```

### What to Check

**In Console Output:**

```
Look for:
- "🛡️ Safety Filter Check:"
- "⚠️ High-risk disease: AIDS"
- "Evidence found: 0/2" or "1/2"
- "VALIDATION FAILED" (if confidence < minEvidence)
```

**In Response:**

```json
{
  "report": {
    "diagnostic": {
      "validationStatus": {
        "valid": false,
        "confidence": "LOW",
        "reason": "AIDS requires specific immune symptoms, not just fever/headache"
      }
    }
  }
}
```

### Expected Outcome

✅ **Validation:** LOW confidence  
✅ **LLM Corrects:** Suggests Tuberculosis or Viral Fever instead  
✅ **Confidence:** Reduced

---

## 🔬 Test Case 3: Valid High-Risk Disease

**Purpose:** Verify TB is accepted with proper symptoms

### Request

```bash
POST /api/patient/add-visit/69e601ea5c3a32c4a9ffacba
{
  "symptoms": [
    "persistent_cough",
    "blood_in_sputum",
    "chest_pain",
    "weight_loss",
    "night_sweats",
    "fever"
  ],
  "vitals": {
    "temperature": 38.5,
    "spo2": 91,
    "heartRate": 98,
    "bp": "130/85",
    "glucose": 105
  }
}
```

### What to Check

**In Console Output:**

```
Look for:
- "🛡️ Safety Filter Check:"
- "Evidence found: 5/2" or "4/2"
- NOT "VALIDATION FAILED"
- "confidence: 'HIGH'" in validation
```

**In Response:**

```json
{
  "report": {
    "fullReport": {
      "disease": "Tuberculosis",
      "confidence": 85+,
      "doctorRequired": true,
      "emergency": false
    },
    "diagnostic": {
      "validationStatus": {
        "valid": true,
        "confidence": "HIGH"
      }
    }
  }
}
```

### Expected Outcome

✅ **Disease:** Tuberculosis  
✅ **Validation:** HIGH confidence  
✅ **Doctor Required:** true  
✅ **Follow-up:** 1-2 days

---

## 🔬 Test Case 4: Response Structure

**Purpose:** Verify all response levels are present

### Check in Response

```json
{
  "success": true,
  "message": "Visit added and AI report generated",
  "patient": { /* full patient object */ },
  "report": {
    "quickResponse": {
      // ✅ Should have:
      "disease": "...",
      "riskLevel": "...",
      "confidence": number,
      "emergency": boolean,
      "doctorRequired": boolean,
      "explanation": "..."
    },
    "fullReport": {
      // ✅ Should have:
      "disease": "...",
      "medicines": [],
      "diet": [],
      "advice": [],
      "followUpQuestions": []
    },
    "diagnostic": {
      // ✅ Should have:
      "mlPrediction": "...",
      "mlSeverity": number,
      "validationStatus": {
        "valid": boolean,
        "confidence": "LOW|MEDIUM|HIGH"
      },
      "symptoms": [],
      "vitals": {}
    }
  },
  "llmReport": { /* full LLM output */ },
  "mlPrediction": { /* full ML output */ }
}
```

### Expected Outcome

✅ All three levels present  
✅ quickResponse ⊂ fullReport ⊂ llmReport  
✅ diagnostic has validation status

---

## 🔬 Test Case 5: Database Persistence

**Purpose:** Verify visit is saved correctly

### Check in MongoDB

```javascript
// In MongoDB compass or terminal
db.patients.findOne({ _id: ObjectId("69e601ea5c3a32c4a9ffacba") })

// Should have:
patient.vitals = { temperature: 39.9, ... }
patient.symptoms = ["vomiting", "high_fever", "headache"]
patient.aiAnalysis = {
  disease: "...",
  confidence: number,
  riskLevel: "...",
  explanation: "..."
}
patient.recommendations = {
  medicines: [],
  advice: [],
  diet: [],
  followUpQuestions: []
}

patient.history[-1] = {
  visitDate: <date>,
  symptoms: [...],
  vitals: {...},
  aiAnalysis: {...},
  recommendations: {...}
}
```

### Expected Outcome

✅ Visit added to history array  
✅ Patient vitals updated  
✅ Patient symptoms updated  
✅ AI analysis stored with confidence

---

## 🔬 Test Case 6: Emergency Flag

**Purpose:** Verify emergency status triggers

### Request (High fever + critical vitals)

```bash
{
  "symptoms": ["very_high_fever", "confusion", "severe_headache"],
  "vitals": {
    "temperature": 41.2,
    "spo2": 85,  // Critical
    "heartRate": 140,  // High
    "bp": "90/60",  // Low
    "glucose": 85
  }
}
```

### Check Response

```json
{
  "report": {
    "quickResponse": {
      "emergency": true, // ✅ Should be true
      "doctorRequired": true
    }
  },
  "patient": {
    "isEmergency": true, // ✅ Should be true
    "status": "IN_PROGRESS"
  }
}
```

### Expected Outcome

✅ **Emergency:** true  
✅ **Patient Status:** IN_PROGRESS  
✅ **LLM recommends:** Immediate hospital visit

---

## 🔬 Test Case 7: Validation Feedback in LLM

**Purpose:** Verify LLM receives and acts on validation feedback

### Manual Check

1. Run test case with symptoms that trigger LOW validation
2. Check console for LLM system prompt
3. Look for warning message in prompt

**In Console:**

```
🔄 Calling Sarvam LLM with model: sarvam-30b
  (LLM receives prompt with: ⚠️ IMPORTANT: Backend safety filter flagged...)
```

**Result:** LLM should suggest alternative diagnosis

### Expected Outcome

✅ LLM corrects invalid ML prediction  
✅ System message includes warning  
✅ LLM explains why it overrode ML

---

## 🔬 Test Case 8: Error Handling

**Purpose:** Verify graceful degradation

### Test 1: ML Service Down

```
ML Backend: STOP (port 5000)
Request: POST /api/patient/add-visit/...
```

**Expected Response:**

```json
{
  "success": false,
  "stage": "ml-prediction",
  "error": "Connection refused"
}
```

✅ **Status Code:** 400

---

### Test 2: LLM Service Down

```
Sarvam API: STOP
ML Backend: RUNNING
Request: POST /api/patient/add-visit/...
```

**Expected Response:**

```json
{
  "success": false,
  "stage": "llm-report",
  "error": "Failed to call Sarvam API"
}
```

✅ **Status Code:** 502

---

### Test 3: Invalid Symptoms

```json
{
  "symptoms": [],  // Empty array
  "vitals": {...}
}
```

**Expected Response:**

```json
{
  "success": false,
  "error": "Symptoms are required"
}
```

✅ **Status Code:** 400

---

## 📊 Logging Checklist

Run a test and verify these logs appear in console (in order):

```
[ ] "🛡️ Safety Filter Check:"
    [ ] Shows disease name
    [ ] Shows symptoms array
    [ ] Shows severity

[ ] "🔍 Validation Result:"
    [ ] Shows valid: true/false
    [ ] Shows confidence level
    [ ] Shows reason

[ ] "🔄 Calling Sarvam LLM"
[ ] "✅ Sarvam LLM Response received"
[ ] "✅ Successfully parsed LLM response as JSON"

[ ] "📊 Parsed fields:"
    [ ] Shows riskLevel
    [ ] Shows confidence
    [ ] Shows emergency flag

[ ] "📝 Visit Record being saved:"
    [ ] Shows disease
    [ ] Shows confidence
    [ ] Shows medicines/diet/advice counts

[ ] "🤖 LLM Report Details:"
[ ] "🛡️ Validation Status:"
```

---

## 🎯 Performance Benchmarks

**Expected Response Times:**

- ML Prediction: 1-2 seconds
- LLM Response: 3-5 seconds
- **Total:** 4-7 seconds

**Database Operations:**

- Visit save: < 100ms
- Patient update: < 100ms

---

## 🚨 Common Issues & Solutions

### Issue 1: Empty medicines/diet/advice

```
Problem: quickResponse has medicines:[] but should have values
Solution: Check LLM prompt format - might be missing medicines instruction
```

### Issue 2: Validation always "MEDIUM"

```
Problem: validationStatus always shows MEDIUM confidence
Solution: Check if validateMLPrediction() is being called correctly
          Verify disease name comparison (case sensitivity)
```

### Issue 3: Confidence drops after validation

```
Problem: confidence goes from 95 to 50
Solution: This is CORRECT - validation feedback lowers LLM confidence
          when symptoms don't match disease
```

### Issue 4: Emergency flag not triggering

```
Problem: emergencyFlag stays false despite critical vitals
Solution: Check if vitals are being passed to LLM correctly
          Verify LLM emergency threshold in generateEmergencyAlert
```

---

## ✅ Final Verification

After running all tests, confirm:

- [ ] Test 1: Generic symptoms work (AIDS blocked)
- [ ] Test 2: Safety filter rejects invalid predictions
- [ ] Test 3: Valid TB with symptoms accepted
- [ ] Test 4: All response levels present
- [ ] Test 5: Database stores complete record
- [ ] Test 6: Emergency flag works
- [ ] Test 7: LLM receives validation feedback
- [ ] Test 8: Error handling works
- [ ] All console logs appear in order
- [ ] Response times acceptable (< 10 sec)

---

**Status:** 🟢 READY TO TEST

Run tests and verify all checkpoints pass.
