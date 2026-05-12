# 🔧 TROUBLESHOOTING GUIDE

## 🚨 Common Issues & Solutions

### Issue 1: "Connection refused" or "Port already in use"

**Error:**

```
Error: listen EADDRINUSE: address already in use :::5000
```

**Solution:**

```bash
# Find what's using the port
netstat -ano | findstr :5000

# Kill the process (replace PID with the process ID)
taskkill /PID <PID> /F

# Or use different port
# Edit app.py: app.run(port=5001, debug=True)
```

---

### Issue 2: "ModuleNotFoundError: No module named 'flask'"

**Error:**

```
ModuleNotFoundError: No module named 'flask'
```

**Solution:**

```bash
cd D:\Project\GramAyu\AI-Service
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt

# If still failing:
pip install flask sklearn pandas pickle python-dotenv
```

---

### Issue 3: "AI Service is unavailable" Error

**Error:**

```json
{
  "success": false,
  "error": "AI Service is unavailable. Please try again later."
}
```

**Solution:**

```bash
# Check if Python app is running
# If not, start it:
cd D:\Project\GramAyu\AI-Service
.\venv\Scripts\Activate.ps1
python app.py

# Check if it's running on correct port
curl http://localhost:5000

# If port issue, update Backend/.env
AI_SERVICE_URL=http://localhost:5001  # Change port
```

---

### Issue 4: "Invalid API Key"

**Error:**

```json
{
  "success": false,
  "error": "Invalid API Key"
}
```

**Solution:**

```bash
# Check AI-Service/.env
cat D:\Project\GramAyu\AI-Service\.env
# Should show: AI_API_KEY=gramayu_backend_secret_2026

# Check Backend/.env
cat D:\Project\GramAyu\Backend\.env
# Should have: AI_API_KEY=gramayu_backend_secret_2026

# Make sure they match!
```

---

### Issue 5: "Unknown symptoms: ['fever', 'cough']"

**Error:**

```json
{
  "error": "Unknown symptoms: ['fever', 'cough']",
  "sample_valid_symptoms": ["chest_pain", "breathlessness", ...]
}
```

**Solution:**

```bash
# Get valid symptoms
curl http://localhost:3000/api/ai/symptoms

# Use symptoms from the list, e.g.:
curl -X POST http://localhost:3000/api/ai/predict \
  -H "Content-Type: application/json" \
  -d '{"symptoms":["chest_pain","breathlessness"]}'
```

---

### Issue 6: Model loading fails - "No such file or directory"

**Error:**

```
FileNotFoundError: [Errno 2] No such file or directory: 'model/model.pkl'
```

**Solution:**

```bash
# Check if model files exist
dir D:\Project\GramAyu\AI-Service\model\

# If missing, train the model:
cd D:\Project\GramAyu\AI-Service
python training.py

# Expected output:
# ✅ Model trained & saved
```

---

### Issue 7: "LLM_API_KEY not configured"

**Error:**

```json
{
  "success": true,
  "data": {
    "mlPrediction": { ... },
    "llmReport": null,
    "note": "LLM report unavailable"
  }
}
```

**Solution:**

```bash
# Add LLM API key to Backend/.env
echo LLM_API_KEY=your_sarvam_key >> D:\Project\GramAyu\Backend\.env

# Restart backend
npm start
```

---

### Issue 8: Request timeout (> 30 seconds)

**Error:**

```json
{
  "success": false,
  "error": "AI Service request timed out"
}
```

**Solution:**

```bash
# Increase timeout in Backend/.env
AI_TIMEOUT=60000  # 60 seconds instead of 30

# Or check if Python service is slow
# Monitor CPU/Memory usage:
Get-Process python

# Restart Python app if needed
```

---

### Issue 9: Database connection error

**Error:**

```
MongoError: connect ECONNREFUSED
```

**Solution:**

```bash
# Check if MongoDB is running
# On Windows:
net start MongoDB
# Or start MongoDB Compass GUI

# Check connection string in Backend/.env
MONGODB_URI=mongodb://localhost:27017/gramayu
```

---

### Issue 10: CORS error in frontend

**Error:**

```
Access to XMLHttpRequest blocked by CORS policy
```

**Solution:**

```bash
# CORS is enabled in server.js:
app.use(cors());

# But if you still get error, check:
# 1. Frontend URL matches backend URL
# 2. Backend is actually running
# 3. Request headers are correct

curl -X OPTIONS http://localhost:3000/api/ai/predict \
  -H "Origin: http://localhost:3000"
```

---

## 🧪 Diagnostic Commands

### Check Python Service

```bash
# Test connection
curl http://localhost:5000

# Get API status
curl -X GET http://localhost:5000/symptoms \
  -H "X-API-Key: gramayu_backend_secret_2026"

# View logs
# Check terminal running Python app
```

### Check Backend Service

```bash
# Test connection
curl http://localhost:3000/health

# Check AI integration
curl http://localhost:3000/api/ai/health

# View logs
# Check terminal running npm start
```

### Check Network

```powershell
# Test all connections
Test-NetConnection -ComputerName localhost -Port 5000
Test-NetConnection -ComputerName localhost -Port 3000

# View listening ports
netstat -ano | findstr LISTENING
```

---

## 🔍 Debug Mode

### Enable Verbose Logging

**Python (app.py):**

```python
if __name__ == "__main__":
    print("✅ AI Service starting on http://localhost:5000")
    print(f"📌 API Key: {API_SECRET_KEY}")
    print(f"📊 Debug: {app.debug}")
    app.run(port=5000, debug=True)  # debug=True enables verbose logging
```

**Node.js (server.js):**

```javascript
// Add to services/aiService.js
if (process.env.NODE_ENV === "development") {
  console.log("Request:", {
    url: AI_SERVICE_URL,
    method: "POST",
    headers: { "X-API-Key": "***" },
  });
}
```

---

## 📋 Pre-Flight Checklist

Before reporting an issue, verify:

- [ ] Python app is running on port 5000
- [ ] Backend is running on port 3000
- [ ] .env files are properly formatted (NOT PowerShell syntax)
- [ ] API keys match in both .env files
- [ ] Model files exist: `model/model.pkl`, `model/encoder.pkl`
- [ ] Datasets exist: `datasets/dataset.csv`
- [ ] MongoDB is running (if using database)
- [ ] No port conflicts with other services
- [ ] Firewall is not blocking localhost:5000 and :3000

**Run this diagnostic script:**

```powershell
# save as: diagnose.ps1

Write-Host "🔍 GramAyu Diagnostic Report" -ForegroundColor Green
Write-Host "================================" -ForegroundColor Green

# Check Python
Write-Host "`n1. Python Services:"
$py = Get-Process python -ErrorAction SilentlyContinue
if ($py) { Write-Host "   ✅ Python running" } else { Write-Host "   ❌ Python NOT running" }

# Check Node.js
Write-Host "`n2. Node.js Services:"
$node = Get-Process node -ErrorAction SilentlyContinue
if ($node) { Write-Host "   ✅ Node.js running" } else { Write-Host "   ❌ Node.js NOT running" }

# Check ports
Write-Host "`n3. Port Status:"
$port5000 = Test-NetConnection -ComputerName localhost -Port 5000 -ErrorAction SilentlyContinue
$port3000 = Test-NetConnection -ComputerName localhost -Port 3000 -ErrorAction SilentlyContinue

if ($port5000.TcpTestSucceeded) { Write-Host "   ✅ Port 5000: OPEN" } else { Write-Host "   ❌ Port 5000: CLOSED" }
if ($port3000.TcpTestSucceeded) { Write-Host "   ✅ Port 3000: OPEN" } else { Write-Host "   ❌ Port 3000: CLOSED" }

# Check files
Write-Host "`n4. Model Files:"
$modelExists = Test-Path "D:\Project\GramAyu\AI-Service\model\model.pkl"
if ($modelExists) { Write-Host "   ✅ Model file found" } else { Write-Host "   ❌ Model file NOT found" }

Write-Host "`n================================" -ForegroundColor Green
Write-Host "Diagnostic complete" -ForegroundColor Green
```

---

## 📞 Getting Help

If the troubleshooting steps above don't help:

1. **Check logs:**
   - Python terminal: Look for error messages
   - Backend terminal: Check npm output
   - Browser console: Check frontend errors

2. **Verify setup:**
   - Run diagnostic script above
   - Check all file paths are correct
   - Verify all dependencies are installed

3. **Isolate the issue:**
   - Test Python app directly: `curl http://localhost:5000`
   - Test Backend directly: `curl http://localhost:3000/health`
   - Test integration: `curl http://localhost:3000/api/ai/health`

4. **Check documentation:**
   - README_INTEGRATION.md - Complete guide
   - INTEGRATION_GUIDE.js - Code examples
   - DEPLOYMENT_CHECKLIST.js - Production setup

---

## 📊 Health Check Dashboard

**Create a simple health check endpoint:**

```javascript
// Add to server.js
app.get("/api/system/health", async (req, res) => {
  const health = {
    backend: "OK",
    aiService: "CHECKING...",
    database: "CHECKING...",
    timestamp: new Date().toISOString(),
  };

  // Check AI service
  try {
    await axios.get("http://localhost:5000/", { timeout: 2000 });
    health.aiService = "OK";
  } catch (e) {
    health.aiService = "DOWN";
  }

  // Check database
  try {
    // Implement DB check
    health.database = "OK";
  } catch (e) {
    health.database = "DOWN";
  }

  res.json(health);
});
```

**Usage:**

```bash
curl http://localhost:3000/api/system/health
```

---

## ✅ Verification Steps

After troubleshooting:

```bash
# 1. Test Python service
curl -X GET http://localhost:5000/symptoms \
  -H "X-API-Key: gramayu_backend_secret_2026"
# Should return 131 symptoms

# 2. Test Backend service
curl http://localhost:3000/health
# Should return { "success": true }

# 3. Test integration
curl http://localhost:3000/api/ai/health
# Should return { "success": true, "message": "AI Service is healthy" }

# 4. Test prediction
curl -X POST http://localhost:3000/api/ai/predict \
  -H "Content-Type: application/json" \
  -d '{"symptoms":["chest_pain","breathlessness"]}'
# Should return disease prediction
```

**If all tests pass: ✅ System is working correctly!**

---

Still stuck? Check the detailed documentation:

- See README_INTEGRATION.md for complete setup guide
- See DEPLOYMENT_CHECKLIST.js for production issues
- See INTEGRATION_GUIDE.js for code examples
