# GramAyu Backend Defense Documentation

## 1. Overview

The backend is a Node.js + Express.js server that:

- Handles user authentication (registration, login, JWT tokens)
- Manages patient, doctor, admin data (CRUD operations)
- Receives symptoms + vitals, sends to ML microservice
- Stores predictions in MongoDB
- Manages IoT device authentication and data storage
- Handles doctor-patient consultations and video call bookings
- Integrates Sarvam AI LLM for diagnosis validation
- Provides REST APIs for frontend

**Why it exists**: Central hub connecting frontend, IoT devices, ML service, and database.

---

## 2. Technology Used

### Node.js + Express.js

**Why**:

- JavaScript on backend and frontend (same language = team efficiency)
- Single-threaded event-driven architecture (handles async operations well)
- Non-blocking I/O (can handle many concurrent requests)
- Lightweight and fast for REST APIs

**Advantages**:

- npm ecosystem (500K+ packages available)
- Fast development cycle
- Scales horizontally easily
- Good for microservices architecture

**Why not Django/Flask (Python)?**

- Python is slower for I/O operations
- Django is monolithic, not lightweight
- Node.js is better for real-time applications

**Why not Java/Spring Boot?**

- Overkill for this project (too heavy)
- Slower startup time
- More configuration needed

---

### MongoDB + Mongoose

**Why**:

- Flexible schema (doctor can have extra fields, patient can have different history structure)
- JSON-like documents match JavaScript objects perfectly
- Scalable horizontally (sharding)
- Good for rapidly evolving data structures (healthcare requirements change frequently)

**Advantages**:

- No complex migrations needed
- Embedded documents (patient can have array of past diagnoses)
- Aggregation pipeline for complex queries

**Why not MySQL/PostgreSQL?**

- Relational databases require fixed schema
- In healthcare, requirements evolve frequently
- NoSQL better for IoT timeseries data
- Doctor schedule, patient symptoms vary, no fixed columns work

---

### JWT (JSON Web Tokens) for Authentication

**Why**:

- Stateless authentication (no session storage needed)
- Scalable (server doesn't need to look up sessions)
- Works across microservices
- Secure when transmitted over HTTPS

**Advantages**:

- No database query needed for token validation
- Can encode user info (ID, role) in token
- Easy logout (client just deletes token)

**Why not Sessions?**

- Sessions need server-side storage (reduces scalability)
- Microservices would need shared session store
- Not suitable for distributed systems

---

### Middleware Architecture

**Why**:

- Separation of concerns (auth, logging, validation are separate)
- Reusable across multiple routes
- Clean, maintainable code

**Example Middleware**:

- `authMiddleware`: Verify JWT token
- `iotAuthMiddleware`: Verify IoT device API key
- `errorHandling`: Catch and format errors
- `logging`: Log all requests for debugging

---

## 3. Common Viva Questions + Answers

### Q1: What is a REST API and why use it?

**A**: REST (Representational State Transfer) uses HTTP methods (GET, POST, PUT, DELETE) for CRUD operations. It's simple, scalable, and frontend-agnostic (any frontend technology can use it).

### Q2: How does JWT authentication work?

**A**: On login, backend generates JWT (encrypted token with user ID + role). Frontend sends it in every request. Backend verifies signature using secret key. If valid, request proceeds; if invalid/expired, request rejected.

### Q3: What is token refresh and why needed?

**A**: JWT has expiry time (e.g., 1 hour). To prevent re-login every hour, we issue 2 tokens: `accessToken` (short-lived, 1 hour) and `refreshToken` (long-lived, 7 days). Frontend uses refresh token to get new access token before expiry.

### Q4: How do you prevent SQL injection in this project?

**A**: We use MongoDB with Mongoose (not SQL). Mongoose sanitizes queries. We also validate all inputs on server using schemas. Never trust client data.

### Q5: What does middleware do?

**A**: Middleware intercepts requests before they reach route handlers. It can authenticate, validate, log, or modify requests. Example: `app.use(authMiddleware)` runs on every request.

### Q6: How does role-based access control (RBAC) work?

**A**: After JWT verification, we check user's role (patient/doctor/admin). If user tries to access unauthorized endpoint (e.g., patient accessing admin stats), return 403 Forbidden.

### Q7: Why is input validation important?

**A**: Prevents garbage data into database, SQL injection, XSS attacks. We validate on client (UX) and server (security). Server validation is critical.

### Q8: How does the ML prediction flow work?

**A**: Frontend sends symptoms + vitals to `/api/predict` endpoint. Backend forwards to Python Flask microservice. ML service returns predictions. Backend stores in MongoDB and returns to frontend.

### Q9: What is error handling best practice?

**A**: Catch errors with try-catch blocks. Log error details for debugging. Return user-friendly error messages (don't expose stack traces). Return appropriate HTTP status codes (400 Bad Request, 404 Not Found, 500 Server Error).

### Q10: How do you handle database connection failures?

**A**: Use connection pooling (Mongoose creates multiple DB connections). If DB is down, return 503 Service Unavailable to frontend. Log error and alert ops team.

### Q11: Why separate routes into different files?

**A**: `authRoutes.js` for login/signup, `patientRoutes.js` for patient operations, etc. Makes code organized and each file manageable (~200 lines).

### Q12: How does doctor consultation booking work?

**A**: Patient selects doctor and time slot. Backend checks if slot is free. Books meeting in `Meeting` collection. Sends Jitsi URL to both doctor and patient.

### Q13: How are IoT devices authenticated?

**A**: Each IoT device has API key stored in `.env`. When device sends data, it includes API key. Backend verifies it against configured keys. Only authorized devices can send data.

### Q14: What is CORS and why is it needed?

**A**: CORS (Cross-Origin Resource Sharing) allows frontend (hosted on `localhost:5173`) to call backend API (on `localhost:5000`). Without CORS, browser blocks cross-origin requests for security.

### Q15: How is real-time vitals data handled?

**A**: IoT device sends data every 10 seconds to `/api/iot/vitals` endpoint. Backend stores in MongoDB. Frontend polls `/api/vitals/latest` every 10 seconds. We use MongoDB index on timestamp for fast queries.

### Q16: Why not use WebSockets for real-time vitals instead of polling?

**A**: WebSockets require persistent connection. In villages with intermittent internet, polling is more reliable. We can upgrade to WebSockets later for better scalability.

### Q17: How do you prevent unauthorized patient data access?

**A**: When accessing `/api/patients/:patientId`, backend checks JWT token and verifies user is the patient or their doctor. Returns 403 Forbidden otherwise.

### Q18: What is database indexing and why use it?

**A**: Index speeds up queries. E.g., index on `patientId` makes "get all vitals for patient X" fast. Index adds disk space but improves query speed 10-100x.

### Q19: How does the Sarvam AI integration work?

**A**: After ML prediction, backend sends symptoms + predictions to Sarvam API. LLM validates and suggests corrections. Returns medicines, diet, risk level. All stored in database.

### Q20: How do you handle API rate limiting?

**A**: Can implement express-rate-limit middleware. Limit requests per IP address (e.g., 100 requests per 15 minutes). Prevents abuse and DDoS attacks.

### Q21: What is the significance of HTTP status codes?

**A**: 200 OK (success), 201 Created (resource created), 400 Bad Request (invalid input), 401 Unauthorized (need login), 403 Forbidden (no permission), 404 Not Found, 500 Server Error. Frontend uses codes to handle responses appropriately.

### Q22: How do you document APIs?

**A**: API documentation file (`API_DOCUMENTATION.md`) lists all endpoints, request parameters, response format, auth requirements, example calls. Helps frontend developers and external integrators.

### Q23: How are passwords stored securely?

**A**: Never store plaintext passwords. Use bcrypt to hash passwords before storing. When user logs in, hash input password and compare with stored hash. Even DB breach doesn't expose passwords.

### Q24: How do you test APIs?

**A**: Use Postman or REST Client extension. Test happy path (success), error cases (invalid input, unauthorized), edge cases. Automated testing with Jest for critical endpoints.

### Q25: What is the benefit of microservices architecture?

**A**: ML service (Python Flask) is separate from main backend (Node.js). Allows independent scaling, different languages/frameworks. If ML service is slow, main backend isn't affected.

---

## 4. Real-World Challenges

| Challenge                      | How Project Handles                                        |
| ------------------------------ | ---------------------------------------------------------- |
| **High API load**              | Use caching (Redis), database indexing, connection pooling |
| **Database crashes**           | MongoDB replica sets for redundancy, automatic failover    |
| **Memory leaks**               | Monitor with New Relic/DataDog, use heap snapshots         |
| **Slow ML service**            | Queue system (Bull/Kue) to defer heavy processing          |
| **IoT device disconnection**   | Queue data locally on device, retry when reconnected       |
| **Concurrent doctor requests** | Use MongoDB transactions, optimistic locking               |
| **Token expiry edge cases**    | Refresh token before expiry, handle 401 gracefully         |
| **Network latency**            | Timeout requests after 10s, return user-friendly error     |

---

## 5. Production-Level Improvements

- **Redis Caching**: Cache frequent queries (doctor list, symptom database)
- **Message Queue (RabbitMQ/Bull)**: Queue ML prediction requests, process asynchronously
- **Database Replication**: MongoDB replica set for high availability
- **Load Balancer**: Nginx/HAProxy to distribute requests across multiple backend instances
- **API Versioning**: `/api/v1/`, `/api/v2/` to support old clients during updates
- **GraphQL**: Alternative to REST for flexible querying
- **API Key Rotation**: Expire and rotate API keys every 90 days
- **Request Signing**: Sign critical requests with HMAC to prevent tampering
- **Monitoring & Alerting**: DataDog, New Relic, Prometheus for real-time monitoring

---

## 6. Architecture Explanation

### Complete Request Flow

```
Frontend Request (GET /api/patients/:id)
    ↓
Express receives request
    ↓
CORS middleware allows/denies
    ↓
Auth middleware verifies JWT
    ↓
Request logging middleware
    ↓
Route handler (patientRoutes.js)
    ↓
Validation (Mongoose schema)
    ↓
MongoDB query (with indexes)
    ↓
Response formatting
    ↓
Send to frontend (JSON)
```

### ML Prediction Flow

```
Frontend sends (symptoms + vitals)
    ↓
Backend receives at /api/predict
    ↓
Validate input
    ↓
Send to Python Flask microservice (async)
    ↓
ML model returns top-3 predictions + confidence
    ↓
Send predictions to Sarvam AI LLM
    ↓
LLM returns validated diagnosis + medicines + risk level
    ↓
Store in MongoDB
    ↓
Return to frontend
```

### IoT Data Flow

```
IoT device (every 10 sec)
    ↓
Send vitals + device_id + api_key to /api/iot/vitals
    ↓
Backend verifies API key
    ↓
Store in MongoDB vitals collection
    ↓
Store timestamp, device_id, readings
    ↓
Frontend polls every 10s to fetch latest vitals
```

---

## 7. Performance Metrics

| Metric                       | Expected Value                   |
| ---------------------------- | -------------------------------- |
| **API Response Time**        | 100–300ms                        |
| **ML Prediction Time**       | 50–150ms                         |
| **LLM Response Time**        | 2–5 seconds                      |
| **Database Query Time**      | 10–50ms (with indexes)           |
| **JWT Verification Time**    | <1ms                             |
| **Requests per second**      | 1000+ (with proper optimization) |
| **Memory Usage per request** | ~1–5MB                           |
| **Connection Pool Size**     | 10–50 connections                |

---

## 8. Important Definitions

**Route**: URL endpoint (e.g., `/api/patients` maps to `patientRoutes.js`).

**Middleware**: Function that intercepts requests before route handlers. Example: authentication, logging, validation.

**Schema**: MongoDB document structure validation. E.g., Patient schema ensures name, age, phone are present.

**Async/Await**: Write asynchronous code that looks synchronous. Used for database queries, API calls.

**Promise**: Object representing async operation result (pending, fulfilled, rejected).

**CORS**: Cross-Origin Resource Sharing. Allows frontend on port 5173 to call backend on port 5000.

**Hashing**: One-way encryption. E.g., password "123456" hashed to "abc123xyz...". Can't reverse hash to get password.

**Salting**: Add random data before hashing (makes same password hash differently). Prevents rainbow table attacks.

**Indexing**: Create fast lookup on database column. E.g., index on `patientId` makes finding patient records faster.

**Microservice**: Independent service (Python Flask) that backend calls for ML predictions.

**API Gateway**: Single entry point for all API requests. Can do rate limiting, authentication, request transformation.

**Connection Pool**: Keep multiple DB connections open for reuse. Faster than creating new connection per request.

**Transaction**: Multiple database operations treated as one unit. All succeed or all fail together. Prevents data inconsistency.

---

## 9. API Endpoints Breakdown

| Endpoint                 | Method | Purpose                  | Auth Required        |
| ------------------------ | ------ | ------------------------ | -------------------- |
| `/api/auth/register`     | POST   | Create new user          | No                   |
| `/api/auth/login`        | POST   | Login, get JWT           | No                   |
| `/api/patients`          | GET    | List all patients        | Yes (Admin/Doctor)   |
| `/api/patients/:id`      | GET    | Get specific patient     | Yes (Patient/Doctor) |
| `/api/predict`           | POST   | Get ML prediction        | Yes                  |
| `/api/iot/vitals`        | POST   | Store IoT sensor data    | Yes (IoT API Key)    |
| `/api/vitals/latest`     | GET    | Get latest vitals        | Yes                  |
| `/api/doctors/available` | GET    | Get available doctors    | Yes                  |
| `/api/meeting/book`      | POST   | Book doctor consultation | Yes                  |
| `/api/admin/stats`       | GET    | System statistics        | Yes (Admin)          |

---

## 10. Project Advantages

- **Scalable**: Node.js handles 1000s of concurrent requests with single server
- **Flexible**: MongoDB allows schema changes without migrations
- **Fast**: No-compile language, rapid development
- **Microservices-ready**: Can separate components into independent services
- **Real-time capable**: Event-driven architecture supports WebSockets, Server-Sent Events
- **Cost-effective**: Open-source, runs on commodity hardware
- **Large ecosystem**: npm has packages for everything

---

## 11. Security Best Practices Implemented

- **HTTPS only**: No HTTP (unencrypted) allowed
- **Password hashing**: bcrypt with salt
- **JWT token expiry**: Access tokens expire in 1 hour
- **Refresh token rotation**: Old refresh tokens invalidated after use
- **Input validation**: All inputs validated against schema
- **Rate limiting**: Prevent brute force attacks
- **CORS configuration**: Only allow requests from frontend domain
- **Environment variables**: API keys, DB passwords in `.env`, never in code
- **SQL injection protection**: Mongoose sanitizes queries
- **Error messages**: Don't expose sensitive details in error messages

---

## 12. Database Transactions Example

```
Book doctor consultation:
  1. Check if doctor slot is free (query Meeting collection)
  2. If free, create Meeting record
  3. Deduct consultation fee from patient wallet
  4. Add fee to doctor earnings

If any step fails, all 4 steps rolled back. Patient not charged if Meeting creation fails.
```

This ensures data consistency in multi-step operations.
