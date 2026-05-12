# GramAyu Security Defense Documentation

## 1. Overview

The security architecture protects patient data through:

- **Authentication**: JWT tokens (stateless, scalable)
- **Authorization**: Role-based access control (RBAC)
- **Encryption**: HTTPS in transit, bcrypt for passwords
- **Validation**: Input sanitization, schema validation
- **Audit**: Logging sensitive operations
- **Infrastructure**: API rate limiting, CORS, firewall

---

## 2. Security Layers

### Layer 1: Frontend (Browser Level)

**HTTPS Only**:

- All communication encrypted with TLS 1.2+
- No HTTP allowed (redirected to HTTPS)
- Prevents man-in-the-middle attacks

**XSS Protection**:

- React auto-escapes values in JSX
- Prevents `<script>` tag injection
- CSP headers (Content-Security-Policy) in response

**CSRF Protection**:

- State-changing requests (POST, PUT, DELETE) include CSRF token
- Backend verifies token before processing
- Prevents cross-site request forgery

**Token Storage**:

- JWT stored in localStorage (safer than cookies for SPA)
- Sent in `Authorization: Bearer <token>` header
- Not exposed in URL (visible in browser history)

---

### Layer 2: Network (Transport Security)

**TLS/SSL Certificates**:

- Valid certificate from trusted CA (Let's Encrypt, DigiCert)
- Certificate renewal automated (every 90 days)
- HSTS header forces HTTPS

**API Gateway / Reverse Proxy** (Nginx):

- Terminates HTTPS connections
- Routes to backend instances
- Can add WAF (Web Application Firewall) rules

**Rate Limiting**:

- Max 100 requests per IP per 15 minutes
- Prevents brute force attacks (password guessing)
- Prevents DDoS

---

### Layer 3: API Layer (Express.js)

**JWT Verification**:

```javascript
// Middleware: Verify JWT token signature
const verifyToken = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ error: "No token" });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // {user_id, role}
    next();
  } catch (err) {
    res.status(401).json({ error: "Invalid token" });
  }
};
```

**Input Validation**:

- Every request body validated against schema
- Invalid data rejected with 400 Bad Request
- Prevents injection attacks (SQL injection, NoSQL injection)

**Authorization (RBAC)**:

```javascript
// Only doctors can access doctor routes
const doctorOnly = (req, res, next) => {
  if (req.user.role !== "doctor") {
    return res.status(403).json({ error: "Forbidden" });
  }
  next();
};
```

**Helmet.js Security Headers**:

```javascript
app.use(helmet()); // Sets security headers:
// - X-Content-Type-Options: nosniff (prevent MIME sniffing)
// - X-Frame-Options: DENY (prevent clickjacking)
// - X-XSS-Protection: 1; mode=block
// - Strict-Transport-Security: HTTPS only
```

---

### Layer 4: Database Layer (MongoDB)

**Password Hashing**:

```javascript
// Before saving user:
user.password = await bcrypt.hash(password, 10);
// bcrypt salt=10: password hashed ~1ms (fast for login, slow for brute force)
```

**Mongoose Schema Validation**:

```javascript
const userSchema = new Schema({
  email: { type: String, required: true, unique: true, match: /.+@.+/ },
  age: { type: Number, required: true, min: 0, max: 150 },
  phone: { type: String, required: true, match: /^\d{10}$/ },
});
// Invalid data rejected before saving to DB
```

**Data Encryption** (Optional):

```javascript
// Encrypt sensitive fields:
const encryptedPhone = crypto.encrypt(phone, KEY);
db.save(encryptedPhone); // Stored encrypted in DB
// Decrypt when needed
const phone = crypto.decrypt(encryptedPhone, KEY);
```

**Access Control**:

```javascript
// Patient can only access own data
db.patients.find({ _id: patient_id });
// Doctor can access only patients they treat
db.patients.find({ doctor_id: doctor_id });
// Admin can access aggregated stats (no individual data)
```

---

### Layer 5: IoT Security

**API Key Authentication**:

```javascript
// Each IoT device has unique 32-character API key
// Device sends: Authorization: ApiKey device_001_abc123xyz...
// Backend validates against allowed keys
```

**Signature Verification**:

```javascript
// Critical requests signed with HMAC:
signature = HMAC - SHA256(data + timestamp, SECRET_KEY);
// Backend verifies signature matches (prevents tampering)
```

---

## 3. Common Viva Questions + Answers

### Q1: What is JWT and how is it secure?

**A**: JWT (JSON Web Token) contains payload (user_id, role) + signature. Backend signs with secret key. Frontend sends in Authorization header. Backend verifies signature—if data tampered, signature doesn't match, request rejected.

### Q2: Can a hacker copy someone's JWT and use it?

**A**: Yes, which is why we use HTTPS (encrypted transmission). Hacker can't intercept over network. Also, JWT expires in 1 hour. Hacker would have 1-hour window. Refresh tokens provide long-term security (refresh token also expires, forces re-login).

### Q3: What is password hashing and why not encryption?

**A**: Encryption is reversible (can decrypt). Hashing is one-way (can't reverse). If DB breached, encrypted passwords could be decrypted by attacker. Hashed passwords useless even if DB stolen. On login, hash input password, compare hashes.

### Q4: What is bcrypt and why use it?

**A**: bcrypt is specialized password hashing function. Intentionally slow (~1ms for login, but makes brute force impractical). Uses salt (random data added before hashing), so same password hashes differently each time.

### Q5: What if frontend is hacked with malicious JavaScript?

**A**: No amount of backend security helps (malware can capture credentials). Solution: CSP (Content-Security-Policy) header restricts what scripts can run. Also, Subresource Integrity (SRI) validates JavaScript files.

### Q6: How to prevent SQL injection?

**A**: This project uses MongoDB (not SQL). Mongoose automatically sanitizes queries. Also, never concatenate user input into queries. Always use parameterized queries.

### Q7: What is NoSQL injection and how to prevent it?

**A**: Attacker sends malicious JavaScript object in JSON. Example: `{password: {$ne: ""}}` bypasses authentication. Prevent: validate input against schema before using in query. Mongoose does this automatically.

### Q8: What is CORS and is it a security issue?

**A**: CORS (Cross-Origin Resource Sharing) allows frontend on localhost:5173 to call backend on localhost:5000. Without CORS, browser blocks cross-origin requests. CORS is security feature (not issue). Backend specifies allowed origins.

### Q9: What is a DDoS attack and how to prevent?

**A**: Attacker floods server with requests, causing service downtime. Prevention: rate limiting (max 100 req/IP/15min), CloudFlare DDoS protection, load balancer to distribute traffic.

### Q10: What happens if API key is leaked?

**A**: IoT device with leaked key can't access other patients' data (patient_id checked in backend). Only sees their own data. Can rotate keys: generate new key, update device firmware, remove old key.

### Q11: Should we log passwords?

**A**: No! Never log passwords or API keys. Log only: endpoint, user_id, timestamp, status. Sensitive data must be filtered from logs.

### Q12: What is the risk of storing sensitive data in frontend?

**A**: Frontend data visible in localStorage, network requests, browser history. Store only JWT token. Never store password, API keys, full patient history in frontend.

### Q13: What is a man-in-the-middle (MITM) attack?

**A**: Attacker intercepts traffic between frontend and backend. Can steal JWT token, modify requests. Prevention: HTTPS (encrypted traffic unreadable by attacker).

### Q14: Should we validate data only on frontend?

**A**: No! Frontend validation for UX (quick feedback). Backend validation is critical for security (client can be bypassed). Hacker can send raw HTTP requests, bypassing frontend validation.

### Q15: How to handle forgotten passwords?

**A**: Don't reset password directly. Send secure link to email: `https://app.com/reset?token=xyz`. Token valid only 15 minutes, one-time use. Only then can user set new password.

### Q16: What if someone gains database access?

**A**: Passwords hashed (useless). Patient history encrypted. Most data is encrypted at rest. Audit logs show who accessed when. Implement least-privilege DB access (only app user can access, not admin).

### Q17: How to prevent doctor from accessing patient data they don't treat?

**A**: Check relationship: `db.patients.find({doctor_id: current_doctor_id})`. If patient doesn't have this doctor, return 403 Forbidden.

### Q18: What is "principle of least privilege"?

**A**: Users/services get minimum permissions needed. E.g., IoT device can only POST vitals, not read patient history. Frontend can't call admin endpoints. Limits damage if service compromised.

### Q19: Should API errors expose system details?

**A**: No! Frontend error: "Invalid email or password" (doesn't reveal which is wrong, prevents account enumeration). Backend logs detailed error for debugging.

### Q20: How to prevent brute force password cracking?

**A**: Rate limiting: max 5 login attempts per IP per 5 minutes. After limit exceeded, block for 15 minutes. Also, bcrypt slow hashing makes each attempt take ~1ms instead of 1µs.

### Q21: What if third-party API (Sarvam, Jitsi) is compromised?

**A**: Only send minimum data needed. Don't send full patient history to Sarvam. For Jitsi, don't embed patient SSN in room ID. Also, use API keys with restricted scopes.

### Q22: How to audit who accessed patient data?

**A**: Log all access: timestamp, user_id, patient_id, operation (read/write/delete). Store in separate audit_logs collection. Regularly review for suspicious access patterns.

### Q23: What is end-to-end encryption?

**A**: Data encrypted on frontend before sending. Only recipient (doctor, patient) can decrypt. Backend can't see data. Complex to implement but maximum privacy.

### Q24: Should we enable public registration or invite-only?

**A**: Depends on threat model. Invite-only (admin approves) = more secure but lower adoption. Public = more users but riskier. For healthcare, invite-only better (admin verifies identities).

### Q25: What is zero-trust security?

**A**: Assume no user/device is trusted by default. Verify everyone, always. Even if user logged in, verify they're accessing their own data. Requires continuous authentication/authorization checks.

---

## 4. Real-World Challenges

| Challenge                    | Solution                                                  |
| ---------------------------- | --------------------------------------------------------- |
| **Password fatigue**         | Use single sign-on (SSO) with Google/Microsoft            |
| **Token hijacking**          | Use device fingerprinting, detect unusual access patterns |
| **Sensitive data leaks**     | Data masking in logs, encryption at rest                  |
| **Insider threats**          | Audit logs, principle of least privilege                  |
| **Outdated libraries**       | Automated dependency scanning (npm audit)                 |
| **Zero-day vulnerabilities** | Bug bounty program, regular security audits               |
| **API abuse**                | Rate limiting, CAPTCHA for repeated failures              |

---

## 5. Security Checklist for Production

```javascript
✓ HTTPS/TLS certificate (valid, not self-signed)
✓ JWT secret key (strong, >32 chars, in .env)
✓ Password hashing (bcrypt with salt)
✓ Rate limiting (100 req/IP/15min)
✓ CORS configured (only trusted origins)
✓ Helmet.js security headers
✓ Input validation on all endpoints
✓ Authorization checks (RBAC)
✓ Audit logging for sensitive operations
✓ No secrets in code (API keys in .env)
✓ Dependency scanning (npm audit)
✓ OWASP Top 10 vulnerabilities checked
✓ Database backups (daily, tested for recovery)
✓ Secret rotation (API keys, DB passwords monthly)
✓ Incident response plan documented
```

---

## 6. Authentication Flow

### User Registration

```
User enters email + password
    ↓
Frontend validates format (email format, password >8 chars)
    ↓
POST /api/auth/register
    ↓
Backend validates input again (never trust client)
    ↓
Check if email already exists
    ↓
Hash password with bcrypt (salt=10)
    ↓
Save to User collection: {email, password_hash, role}
    ↓
Return success
    ↓
Frontend redirects to login
```

### User Login

```
User enters email + password
    ↓
POST /api/auth/login
    ↓
Query User collection by email
    ↓
If not found, return 401 (don't reveal email not found)
    ↓
Hash input password, compare with stored hash
    ↓
If no match, return 401
    ↓
If match, generate JWT:
    token = jwt.sign({user_id, role}, SECRET, {expiresIn: '1h'})
    ↓
Generate refresh token (7 days expiry)
    ↓
Return {accessToken, refreshToken} to frontend
    ↓
Frontend stores in localStorage
    ↓
Next request includes: Authorization: Bearer <accessToken>
```

### Token Refresh

```
Access token expired (1 hour)
    ↓
Frontend gets 401 from API
    ↓
Send refresh token to POST /api/auth/refresh
    ↓
Backend verifies refresh token signature
    ↓
If valid, generate new access token
    ↓
Return new access token
    ↓
Frontend retries original request with new token
    ↓
If refresh token also expired, redirect to login
```

---

## 7. Authorization Levels

| Role           | Can Access                                                                    |
| -------------- | ----------------------------------------------------------------------------- |
| **Patient**    | Own profile, own vitals, own diagnosis history, book doctor                   |
| **Doctor**     | Patient profiles (only treating), write prescriptions, schedule consultations |
| **Admin**      | All user management, system statistics (aggregated), generate reports         |
| **Operator**   | Can only upload IoT device data, no patient data access                       |
| **IoT Device** | Only `/api/iot/vitals` endpoint                                               |

---

## 8. Encryption Strategy

**In Transit** (Network):

- All APIs use HTTPS (TLS 1.2+)
- Certificate validation on both sides
- Perfect Forward Secrecy (session keys can't be recovered even if key leaked)

**At Rest** (Storage):

- Passwords: bcrypt hashing (irreversible)
- API keys: encrypted with master key
- Patient data: optional encryption (adds 5-10% CPU overhead)

**In Memory**:

- Sensitive data not logged
- Clear variables after use
- Regular memory scanning for secrets

---

## 9. Security Monitoring

**Alerts for**:

- Multiple failed login attempts (10+ per hour from IP)
- Unusual data access patterns (doctor accessing 100 patients' data)
- API abuse (1000+ requests from single IP)
- Database errors (potential attack)
- Unauthorized role access (patient trying to access /admin)

**Tools**:

- Sentry: Error/security tracking
- DataDog: Log aggregation and alerting
- New Relic: Performance anomalies

---

## 10. OWASP Top 10 Mitigations

| Vulnerability                   | Mitigation                               |
| ------------------------------- | ---------------------------------------- |
| **Broken Authentication**       | JWT + bcrypt + rate limiting             |
| **Broken Authorization**        | RBAC checks on every endpoint            |
| **Injection**                   | Input validation + parameterized queries |
| **Broken Objects**              | Proper object access validation          |
| **Security Misconfiguration**   | Security headers, HTTPS, firewall        |
| **Sensitive Data Exposure**     | Encryption in transit + at rest          |
| **XXE**                         | XML parsing disabled, JSON only          |
| **Broken Access Control**       | Authorization middleware                 |
| **CSRF**                        | CSRF token validation                    |
| **Using Known Vulnerable Deps** | npm audit, automated scanning            |

---

## 11. Compliance & Regulations

**HIPAA (US Healthcare)**:

- Encrypt patient data
- Audit logs for 6 years
- Risk assessments
- Business Associate Agreements (BAA)

**GDPR (EU)**:

- Explicit consent for data processing
- Right to access own data
- Right to deletion ("right to be forgotten")
- Data breach notification within 72 hours

**India's Data Protection Bill**:

- Consent for processing
- Data localization (keep data in India)
- No processing sensitive data without consent

**Implementation**:

- Implement consent tracking (user checked "I agree")
- Data deletion on request (remove from DB, backups)
- Encrypt all data by default
- Regular security audits

---

## 12. Incident Response Plan

**1. Detection**:

- Monitoring alerts anomalies
- Users report suspicious activity

**2. Containment**:

- Block malicious IP immediately
- Rotate compromised API keys
- Force logout potentially affected users

**3. Investigation**:

- Review audit logs
- Check which data was accessed
- Identify root cause

**4. Notification**:

- If user data compromised, notify within 72 hours (GDPR)
- Provide breach details + remediation steps

**5. Recovery**:

- Restore from clean backup if needed
- Apply security patches
- Update security policies

**6. Post-Incident**:

- Document what happened
- Implement preventive measures
- Update incident response playbook
