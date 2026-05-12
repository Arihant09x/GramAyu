# GramAyu System Architecture Defense Documentation

## 1. Overview

The system architecture follows a **layered microservices pattern**:

```
┌─────────────────────────────────────┐
│      Frontend (React + Vite)        │
│  - Web UI, Patient Dashboard        │
└─────────────────────────────────────┘
           ↓ HTTPS ↓
┌─────────────────────────────────────┐
│   Backend (Node.js + Express)       │
│  - REST APIs, Authentication        │
│  - Business Logic, Routing          │
└─────────────────────────────────────┘
    ↓         ↓         ↓         ↓
┌────────┐ ┌────────┐ ┌────────┐ ┌─────┐
│MongoDB │ │Python  │ │Jitsi   │ │Redis│
│Database│ │ML Svc  │ │Video   │ │Cache│
└────────┘ └────────┘ └────────┘ └─────┘
     ↑
  IoT Devices (WiFi)
```

---

## 2. Architecture Patterns Used

### Microservices Pattern

- **Backend**: Node.js (REST APIs)
- **ML Service**: Python Flask (predictions)
- **Video Service**: Jitsi (consultations)
  Each service can scale independently.

### Layered Architecture

1. **Presentation Layer**: React frontend
2. **API Layer**: Express.js routes
3. **Business Logic Layer**: Services (ML calls, email)
4. **Data Access Layer**: Mongoose models
5. **Database Layer**: MongoDB

### Middleware Pattern

- Authentication middleware (JWT validation)
- Error handling middleware
- Logging middleware
- CORS middleware

---

## 3. Complete System Flow

### A. Patient Registration & Login

```
Patient enters email/password
    ↓
Frontend validates locally
    ↓
POST /api/auth/register
    ↓
Backend validates email format, password strength
    ↓
Hash password with bcrypt
    ↓
Check unique email in MongoDB
    ↓
Save to Patient collection
    ↓
Return success to frontend
    ↓
Frontend redirects to login page
```

### B. Patient Enters Symptoms & Vitals

```
Frontend displays symptom form + latest vitals (fetched every 10s)
    ↓
Patient selects symptoms (checkboxes)
    ↓
Patient selects severity (1-5 scale)
    ↓
Frontend sends: symptoms + latest vitals to /api/predict
    ↓
Backend receives request
    ↓
Middleware verifies JWT token
    ↓
Send to Python Flask ML service
    ↓
ML service loads RandomForest model
    ↓
Vectorizes symptoms + vitals
    ↓
Returns top-3 predictions with confidence
    ↓
Backend sends to Sarvam AI LLM
    ↓
LLM validates + generates medicines + risk level + advice
    ↓
Store prediction in Diagnosis collection
    ↓
Return to frontend
    ↓
Frontend displays diagnosis with animations
    ↓
If emergency (risk=high), offer "Call Doctor" button
```

### C. Real-Time Vitals Monitoring

```
IoT device (every 10 sec)
    ↓
MAX30102 reads heart rate + SpO2
    ↓
DHT11 reads temperature
    ↓
Device sends to POST /api/iot/vitals with API key
    ↓
Backend validates API key
    ↓
Store in Vitals collection
    ↓
Frontend polls GET /api/vitals/latest every 10 sec
    ↓
React Query caches, React component re-renders with new data
    ↓
Chart updates smoothly with Framer Motion
    ↓
If SpO2 < 90 or HR > 120, show alert
```

### D. Doctor Consultation Booking

```
Patient clicks "Book Doctor"
    ↓
Frontend shows available doctors + time slots
    ↓
GET /api/doctors/available returns doctors with free slots
    ↓
Patient selects doctor + time slot
    ↓
POST /api/meeting/book with doctor_id + time
    ↓
Backend checks if slot is free (DB query + lock)
    ↓
Create Meeting record in MongoDB
    ↓
Deduct fee from patient wallet (transaction)
    ↓
Generate unique Jitsi room ID
    ↓
Send meeting link to both doctor + patient (email + SMS)
    ↓
At consultation time, both click link
    ↓
Jitsi iframe loads, video call starts
    ↓
Frontend shows patient's vitals in side panel
    ↓
Doctor sees symptoms + AI diagnosis + vitals
    ↓
Doctor can prescribe or ask for tests
    ↓
After call, save notes in Meeting collection
```

### E. Doctor Views Patient History

```
Doctor clicks on patient
    ↓
GET /api/patients/{id}/history
    ↓
Backend checks if doctor is patient's doctor (authorization)
    ↓
Query Diagnosis collection for past predictions
    ↓
Query Meeting collection for past consultations
    ↓
Query Vitals collection for trend analysis
    ↓
Return aggregated history to frontend
    ↓
Frontend displays timeline: "3 months ago: Fever diagnosed", etc.
```

---

## 4. Request Flow - Deep Dive

### Example: Predict Disease

**Request Path**:

```
Frontend (http://localhost:5173)
    ↓ HTTPS POST ↓
Backend API (http://localhost:5000)
    ↓ JSON ↓
Express.js receives at /api/predict
    ↓
CORS middleware checks origin
    ↓
Auth middleware verifies JWT token (checks secret key)
    ↓
If invalid, return 401 Unauthorized
    ↓
If valid, extract patient_id from token
    ↓
Validate request body (symptoms present? vitals valid?)
    ↓
If invalid, return 400 Bad Request with error message
    ↓
Route handler called
    ↓
Fetch patient details from MongoDB (by patient_id)
    ↓
Prepare payload for ML service
    ↓
HTTP POST to http://localhost:5001/predict
    ↓
Wait for response (max 5 sec timeout)
    ↓
Parse ML response (top-3 predictions)
    ↓
Send to Sarvam AI API (async, don't wait)
    ↓
Store in Diagnosis collection
    ↓
Return to frontend
    ↓
Frontend displays result
```

**Response**:

```json
{
  "success": true,
  "diagnosis": {
    "predictions": [
      { "disease": "Common Cold", "confidence": 0.72 },
      { "disease": "Flu", "confidence": 0.18 },
      { "disease": "Pneumonia", "confidence": 0.1 }
    ],
    "validated_diagnosis": "Common Cold",
    "confidence": "High",
    "medicines": ["Paracetamol 500mg", "Cough syrup"],
    "diet": "Light food, warm water",
    "risk_level": "Low",
    "next_checkup": "48 hours"
  }
}
```

---

## 5. Data Flow Between Components

```
┌─────────────┐
│  Frontend   │ ---HTTPS---> GET /api/vitals/latest → Latest vitals
│             │ ---HTTPS---> POST /api/predict → Disease prediction
│  (React)    │ ---HTTPS---> GET /api/doctors/available → Doctor list
│             │ ---HTTPS---> POST /api/meeting/book → Book appointment
└─────────────┘

┌─────────────┐
│  Backend    │ ---Query---> MongoDB: Patient collection → User info
│             │ ---Query---> MongoDB: Vitals collection → Real-time data
│ (Express)   │ ---Query---> MongoDB: Diagnosis collection → History
│             │ ---HTTP---> Python ML Service: Predict disease
│             │ ---HTTP---> Sarvam API: Validate diagnosis
│             │ ---HTTP---> Jitsi: Create video room
└─────────────┘

┌─────────────┐
│  MongoDB    │ Stores: Patients, Doctors, Vitals, Meetings, Diagnoses
│  (Database) │ Indexes: patient_id, timestamp for fast queries
└─────────────┘

┌─────────────┐
│  ML Service │ Loads pre-trained RandomForest model
│  (Python)   │ Vectorizes symptoms + vitals
│             │ Returns top-3 predictions with confidence
└─────────────┘
```

---

## 6. Common Viva Questions + Answers

### Q1: Why layered architecture instead of monolithic?

**A**: Layered architecture separates concerns. Each layer has single responsibility. Easier to test, maintain, scale. Monolithic app with all code in one file would be unmaintainable.

### Q2: What is the advantage of microservices?

**A**: Python ML service separate from Node.js backend. Can scale independently. If ML is slow, doesn't block API responses. Can update ML without restarting backend.

### Q3: Why use REST APIs instead of GraphQL?

**A**: REST is simpler to implement and understand. GraphQL better for complex data querying. REST sufficient for this project's requirements. Could migrate to GraphQL later.

### Q4: How does JWT authentication work end-to-end?

**A**: (1) User logs in with credentials. (2) Backend hashes password, compares with DB. (3) If match, generate JWT token (contains user_id + role, signed with secret). (4) Frontend stores token. (5) Every request includes token in Authorization header. (6) Backend verifies signature using secret. (7) If valid, process request; if invalid, reject.

### Q5: What is the significance of middleware?

**A**: Middleware intercepts requests before route handlers. Example: auth middleware runs first to verify JWT. If token invalid, request stops (return 401). If valid, next middleware runs. This chain pattern makes code modular.

### Q6: How does error handling work?

**A**: Try-catch blocks in route handlers. Catch errors, log them, return user-friendly error message. Never expose stack trace to frontend (security risk). Return appropriate HTTP status (400, 401, 403, 500).

### Q7: Why cache recent vitals instead of querying DB every time?

**A**: DB queries are slower than in-memory cache. If frontend polls every 10 sec and DB has 1M vitals, query would be slow. Use Redis cache: latest vitals cached for 60 sec. Frontend still gets instant response.

### Q8: How to prevent race conditions in concurrent requests?

**A**: MongoDB transactions ensure atomicity. If two requests try to book same doctor slot, one succeeds, other gets "conflict". Also use database locks or version numbers.

### Q9: Why separate IoT authentication from user authentication?

**A**: User authentication is password-based (users can forget). IoT device authentication is API key-based (static, device-managed). Different security models.

### Q10: How does the system scale if 1000 patients use simultaneously?

**A**: Horizontal scaling: run multiple backend instances behind load balancer (Nginx). Each instance connects to same MongoDB. Load balancer distributes requests. Redis cache reduces DB load.

### Q11: What happens if ML service crashes?

**A**: Backend times out waiting for response (5 sec). Return error to frontend: "Prediction service temporarily unavailable, retry later". Frontend shows error message. ML service restarts automatically.

### Q12: Why Jitsi instead of building video from scratch?

**A**: Jitsi is proven, open-source video platform. Building from scratch would require WebRTC expertise, months of development. Jitsi provides turn-key solution.

### Q13: How are sensitive operations logged?

**A**: Log middleware records all requests: timestamp, user_id, endpoint, status. Don't log passwords or API keys. Store logs in file/ELK stack for audit trail.

### Q14: What happens if patient's JWT token expires during video call?

**A**: Token expiry 1 hour, long enough for consultations. If expires, next API call gets 401. Frontend catches error, redirects to login. Patient must login again. Refresh token used to get new access token without re-login.

### Q15: How does the system ensure data consistency across distributed components?

**A**: MongoDB transactions for multi-step operations. API versioning for backward compatibility. Logging for audit trail. Timestamp tracking. Validation at every layer.

### Q16: Why not update vitals in real-time using WebSockets?

**A**: WebSockets require persistent connection. Polling is simpler, works with intermittent WiFi. Can upgrade to WebSockets later for better efficiency.

### Q17: What if frontend sends invalid data?

**A**: Client-side validation (quick feedback). Server-side validation (security). If server validation fails, return 400 Bad Request with specific error message.

### Q18: How to handle third-party API failures (Sarvam, Jitsi)?

**A**: Wrap in try-catch. If Sarvam API down, still return ML prediction (without validation). If Jitsi down, show alternative: phone call scheduling.

### Q19: Why different collections for vitals vs. diagnoses?

**A**: Vitals are time-series (every 10 sec, 1000s of records). Diagnoses are infrequent (few per year). Different query patterns justify separate collections. Index strategies also differ.

### Q20: How to prevent unauthorized patient data access?

**A**: Check JWT token (who is making request) and authorization (is this user allowed to access this data). Example: patient can see own data, doctor can see patient data only if treating them, admin can see aggregated data only.

---

## 7. Deployment Architecture

```
┌──────────────────────────────────────────────────┐
│             Cloud / On-Premise Server            │
├──────────────────────────────────────────────────┤
│                                                  │
│  ┌─────────────────────────────────────────┐   │
│  │  Reverse Proxy / Load Balancer (Nginx)  │   │
│  │  - HTTPS termination                    │   │
│  │  - Route to backend instances           │   │
│  └─────────────────────────────────────────┘   │
│           ↓         ↓         ↓                  │
│  ┌─────────────────────────────────────────┐   │
│  │  Backend Instances (Node.js)            │   │
│  │  - Instance 1, Instance 2, Instance 3  │   │
│  │  - Share same MongoDB, Redis           │   │
│  └─────────────────────────────────────────┘   │
│           ↓                                     │
│  ┌─────────────────────────────────────────┐   │
│  │  MongoDB Database (Replication Set)     │   │
│  │  - Primary node                         │   │
│  │  - 2 secondary nodes (failover)         │   │
│  └─────────────────────────────────────────┘   │
│           ↓                                     │
│  ┌─────────────────────────────────────────┐   │
│  │  Redis Cache                            │   │
│  │  - Session store                        │   │
│  │  - Vitals cache                         │   │
│  └─────────────────────────────────────────┘   │
│           ↓                                     │
│  ┌─────────────────────────────────────────┐   │
│  │  ML Microservice (Python Flask)         │   │
│  │  - Runs on port 5001                    │   │
│  │  - Loaded model in memory               │   │
│  └─────────────────────────────────────────┘   │
│                                                  │
└──────────────────────────────────────────────────┘
```

---

## 8. Performance Optimization Strategies

| Layer        | Optimization                         | Impact                         |
| ------------ | ------------------------------------ | ------------------------------ |
| **Frontend** | Code-splitting with React.lazy       | Reduce initial load 50%        |
| **Frontend** | Tailwind CSS purging                 | Reduce CSS size 90%            |
| **API**      | JWT caching in Redis                 | Remove 100ms DB lookup         |
| **API**      | Pagination for large datasets        | Reduce memory usage            |
| **Database** | Indexes on frequently queried fields | 100x faster queries            |
| **Database** | Connection pooling                   | Reuse connections, faster      |
| **ML**       | Model compression                    | Load 10x faster                |
| **ML**       | Batch predictions                    | Process multiple at once       |
| **Network**  | HTTPS/2                              | Multiplexing, faster downloads |
| **Cache**    | Redis for vital readings             | Instant response               |

---

## 9. Security Layers

```
┌─────────────────────────────────────────────────┐
│  Frontend (HTTPS only)                          │
│  - XSS protection (React auto-escapes)          │
│  - CSRF tokens for state-changing requests      │
└─────────────────────────────────────────────────┘
        ↓
┌─────────────────────────────────────────────────┐
│  Network (TLS 1.2+)                             │
│  - Encrypted data in transit                    │
│  - Certificate validation                       │
└─────────────────────────────────────────────────┘
        ↓
┌─────────────────────────────────────────────────┐
│  API Layer (Express.js)                         │
│  - JWT verification                             │
│  - Input validation & sanitization              │
│  - Rate limiting                                │
│  - CORS configuration                           │
└─────────────────────────────────────────────────┘
        ↓
┌─────────────────────────────────────────────────┐
│  Database Layer (MongoDB)                       │
│  - Password hashing (bcrypt)                    │
│  - Unique indexes (prevent duplicates)          │
│  - Encryption at rest (optional)                │
│  - Access control lists (ACL)                   │
└─────────────────────────────────────────────────┘
```

---

## 10. Scalability Roadmap

**Current State** (1000 patients):

- Single backend instance
- MongoDB without sharding
- Basic caching

**Phase 1** (10K patients):

- Load balancer + 3 backend instances
- Redis cache for sessions + vitals
- Database indexing optimization

**Phase 2** (100K patients):

- Kubernetes orchestration (auto-scaling)
- MongoDB sharding by patient_id
- Queue system (Bull/RabbitMQ) for heavy operations
- CDN for static assets

**Phase 3** (1M+ patients):

- Microservices deployment (separate services per feature)
- Event-driven architecture (Kafka/RabbitMQ)
- Data warehouse (BigQuery) for analytics
- GraphQL layer for efficient querying

---

## 11. Disaster Recovery Plan

| Scenario               | Recovery Strategy                           | Time to Recover |
| ---------------------- | ------------------------------------------- | --------------- |
| **Single server down** | Load balancer routes to other instances     | <1 minute       |
| **Database down**      | Promote secondary replica to primary        | <5 minutes      |
| **Data corruption**    | Restore from daily backup (point-in-time)   | 1–2 hours       |
| **Network outage**     | Offline mode (frontend caches, syncs later) | Manual sync     |
| **DDoS attack**        | Rate limiting + CloudFlare DDoS protection  | Real-time       |

---

## 12. Architecture Advantages

- **Scalability**: Can grow from 1000 to 1M patients
- **Reliability**: Redundancy and failover mechanisms
- **Security**: Multiple layers of protection
- **Maintainability**: Separation of concerns, modular code
- **Performance**: Caching, indexing, async operations
- **Flexibility**: Can swap components (e.g., switch to PostgreSQL)
