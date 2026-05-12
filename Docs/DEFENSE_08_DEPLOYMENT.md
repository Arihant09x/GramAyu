# GramAyu Deployment Defense Documentation

## 1. Overview

Deployment strategy ensures the system runs reliably in production:

- **Development**: Local machine with npm/python
- **Staging**: Test environment before production
- **Production**: Cloud or on-premise server, high availability
- **Tools**: Docker (containerization), Kubernetes (orchestration)

---

## 2. Development Environment

### Prerequisites

```bash
# Node.js 18+
node --version

# Python 3.9+
python --version

# MongoDB Community Edition
mongod --version

# npm packages
npm --version
```

### Setup

**Frontend**:

```bash
cd frontend
npm install
npm run dev  # Vite dev server on localhost:5173
```

**Backend**:

```bash
cd Backend
npm install
npm start    # Express on localhost:5000
```

**ML Service**:

```bash
cd AI-Service
pip install -r requirements.txt
python app.py  # Flask on localhost:5001
```

**Local MongoDB**:

```bash
# Start MongoDB daemon
mongod --dbpath ./data

# In another terminal, connect
mongo  # or: mongosh (newer)
```

---

## 3. Environment Variables (.env)

**Backend** (`Backend/.env`):

```env
# Server
PORT=5000
NODE_ENV=production

# Database
MONGODB_URI=mongodb://localhost:27017/gramayu
MONGODB_USER=admin
MONGODB_PASSWORD=secure_password

# Authentication
JWT_SECRET=your-super-secret-key-min-32-chars-long
JWT_EXPIRY=1h
REFRESH_TOKEN_SECRET=refresh-secret-also-32-chars
REFRESH_TOKEN_EXPIRY=7d

# Third-party APIs
SARVAM_API_KEY=sarvam_api_key_here
JITSI_SERVER_URL=https://meet.jit.si

# Email (for notifications)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=app-password

# Frontend URL
FRONTEND_URL=https://yourdomain.com

# IoT API Keys (comma-separated)
IOT_DEVICE_KEYS=device_001_key,device_002_key

# Redis (optional caching)
REDIS_HOST=localhost
REDIS_PORT=6379
```

**ML Service** (`AI-Service/.env`):

```env
PORT=5001
MODEL_PATH=./model/model.pkl
DEBUG=false
```

**Frontend** (`.env.local`):

```env
VITE_API_URL=https://api.yourdomain.com
VITE_APP_NAME=GramAyu
```

---

## 4. Docker Deployment

### Backend Dockerfile

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --production

COPY . .

EXPOSE 5000

CMD ["npm", "start"]
```

### ML Service Dockerfile

```dockerfile
FROM python:3.9-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 5001

CMD ["python", "app.py"]
```

### Frontend Dockerfile

```dockerfile
FROM node:18-alpine as build

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

RUN npm run build

# Production stage
FROM nginx:alpine

COPY --from=build /app/dist /usr/share/nginx/html

COPY nginx.conf /etc/nginx/nginx.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

### Docker Compose (Local Development)

```yaml
version: "3.9"

services:
  mongodb:
    image: mongo:6
    ports:
      - "27017:27017"
    environment:
      MONGO_INITDB_ROOT_USERNAME: admin
      MONGO_INITDB_ROOT_PASSWORD: password
    volumes:
      - mongodb_data:/data/db

  backend:
    build: ./Backend
    ports:
      - "5000:5000"
    depends_on:
      - mongodb
    environment:
      MONGODB_URI: mongodb://admin:password@mongodb:27017/gramayu

  ml_service:
    build: ./AI-Service
    ports:
      - "5001:5001"

  frontend:
    build: ./frontend
    ports:
      - "80:80"

volumes:
  mongodb_data:
```

**Run**:

```bash
docker-compose up -d  # Start all services
docker-compose logs -f  # View logs
docker-compose down  # Stop all services
```

---

## 5. Cloud Deployment Options

### Option 1: AWS (Recommended)

**Frontend**: CloudFront + S3 (CDN + static hosting)

```bash
# Build frontend
npm run build  # Creates dist/ folder

# Upload to S3
aws s3 sync dist/ s3://gramayu-bucket/

# Configure CloudFront to serve from S3
# Enable HTTPS, caching, gzip compression
```

**Backend**: EC2 + Load Balancer + RDS

```bash
# Launch EC2 instance (Ubuntu 20.04)
# Install Node.js, npm, MongoDB
# Deploy code (git clone + npm install)
# Use PM2 to manage process:
npm install -g pm2
pm2 start Backend/server.js --name backend
pm2 save
pm2 startup  # Auto-start on reboot
```

**Database**: AWS RDS (MongoDB compatible)

```bash
# Or use AWS Document DB (MongoDB API)
# Managed backup, automatic failover
# Update MONGODB_URI in .env
```

**ML Service**: EC2 or AWS Lambda

```bash
# Option 1: EC2 instance (same as backend)
# Option 2: Lambda function (serverless)
# Triggered by backend API call
```

### Option 2: Google Cloud

**Frontend**: Cloud Storage + Cloud CDN

```bash
gsutil -m cp -r dist/* gs://gramayu-app/
```

**Backend**: Cloud Run (serverless containers)

```bash
# Deploy Docker image to Cloud Run
gcloud run deploy gramayu-backend \
  --image gramayu-backend:latest \
  --region us-central1 \
  --memory 512Mi \
  --set-env-vars MONGODB_URI=...
```

**Database**: MongoDB Atlas (managed MongoDB)

```bash
# Cloud MongoDB database
# Update MONGODB_URI to Atlas connection string
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/gramayu
```

### Option 3: On-Premise (Rural Server)

**Hardware**:

- 2 CPUs, 4GB RAM, 100GB SSD
- UPS (uninterruptible power supply) for power outages
- WiFi/broadband internet

**Installation**:

```bash
# Install Ubuntu Server 20.04
# Install Node.js, Python, MongoDB
# Deploy using Git + systemd service

# Create systemd service:
# /etc/systemd/system/gramayu-backend.service
[Unit]
Description=GramAyu Backend
After=network.target

[Service]
Type=simple
User=gramayu
ExecStart=/usr/bin/node /home/gramayu/Backend/server.js
Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target

# Enable service
sudo systemctl enable gramayu-backend
sudo systemctl start gramayu-backend
```

---

## 6. Deployment Checklist

**Pre-Deployment**:

```
□ All tests passing (unit, integration, E2E)
□ No console.log() or debug code
□ Security headers configured
□ SSL certificate installed
□ Database backups tested
□ Environment variables set
□ Third-party API keys configured
□ Error monitoring (Sentry) configured
□ CDN configured for static assets
```

**Deployment**:

```
□ Code deployed to production
□ Database migrations run (if any)
□ Services started (backend, ML, frontend)
□ Health checks passing
□ Logs checked for errors
□ Smoke tests run (critical user flows)
□ Database replicas synchronized
```

**Post-Deployment**:

```
□ Monitor error rates (should be ~0.1%)
□ Check response times (API <300ms)
□ Monitor CPU/memory usage
□ Test from different networks
□ Test from mobile devices
□ Notify users of deployment
□ Document deployment details
□ Prepare rollback plan if needed
```

---

## 7. Performance Metrics for Production

| Metric                  | Target                         | Tool to Monitor       |
| ----------------------- | ------------------------------ | --------------------- |
| **API Response Time**   | <300ms                         | New Relic             |
| **Error Rate**          | <0.1%                          | Sentry, CloudWatch    |
| **Uptime**              | 99.9% (4 hours downtime/month) | UptimeRobot           |
| **CPU Usage**           | <70%                           | Datadog, CloudWatch   |
| **Memory Usage**        | <80%                           | Datadog, CloudWatch   |
| **Database Query Time** | <50ms                          | MongoDB Cloud Ops     |
| **Frontend Load Time**  | <3 seconds                     | Lighthouse, Pagespeed |

---

## 8. Scaling Strategy

### Horizontal Scaling (Add More Servers)

```
┌──────────┐
│ Load     │
│Balancer  │
│(Nginx)   │
└──────────┘
    ↓  ↓  ↓
┌──────┐ ┌──────┐ ┌──────┐
│Back  │ │Back  │ │Back  │
│end 1 │ │end 2 │ │end 3 │
└──────┘ └──────┘ └──────┘
    ↓     ↓     ↓
  ┌──────────────┐
  │  MongoDB     │
  │  Replica Set │
  └──────────────┘
```

**When to scale**:

- CPU usage consistently >70%
- Response times exceeding 300ms
- Error rate increasing

**Implementation**:

```bash
# Deploy multiple backend instances
docker run -p 5000:5000 gramayu-backend:latest
docker run -p 5001:5000 gramayu-backend:latest  # Different port
docker run -p 5002:5000 gramayu-backend:latest

# Configure Nginx load balancer
upstream backend {
  server localhost:5000 weight=1;
  server localhost:5001 weight=1;
  server localhost:5002 weight=1;
}
```

### Vertical Scaling (Bigger Servers)

- Increase CPU from 2 to 4 cores
- Increase RAM from 4GB to 8GB
- Upgrade SSD to NVMe

**Trade-off**:

- Horizontal: More servers, higher complexity but better reliability
- Vertical: Single bigger server, simpler but single point of failure

---

## 9. Monitoring & Logging

### Application Monitoring

```bash
# Backend logs
docker logs backend-container

# ML service logs
docker logs ml-service-container

# Frontend errors
# Browser console, Sentry

# System logs
tail -f /var/log/syslog
```

### Error Tracking (Sentry)

```javascript
// Backend
const Sentry = require("@sentry/node");
Sentry.init({ dsn: process.env.SENTRY_DSN });

app.use(Sentry.Handlers.errorHandler());

// Errors automatically captured
try {
  // code
} catch (err) {
  Sentry.captureException(err);
}
```

### Performance Monitoring (New Relic / DataDog)

```javascript
// Add APM agent
require("newrelic");

// Automatically monitors:
// - API response times
// - Database query times
// - External API calls
// - Memory/CPU usage
```

### Custom Metrics

```javascript
// Track custom business metrics
app.post("/api/predict", (req, res) => {
  const start = Date.now();

  // ... prediction code ...

  const duration = Date.now() - start;
  metrics.histogram("prediction_time", duration);

  if (duration > 2000) {
    metrics.increment("slow_predictions");
  }
});
```

---

## 10. Backup & Disaster Recovery

### Database Backups

**Automated Backup (Daily)**:

```bash
# MongoDB backup script
#!/bin/bash
BACKUP_DIR="/backup/mongodb/$(date +%Y%m%d)"
mkdir -p $BACKUP_DIR

mongodump --uri="mongodb://user:pass@localhost:27017/gramayu" \
  --out=$BACKUP_DIR

# Compress
tar -czf ${BACKUP_DIR}.tar.gz $BACKUP_DIR

# Upload to cloud storage
aws s3 cp ${BACKUP_DIR}.tar.gz s3://gramayu-backups/

# Cleanup old backups (keep last 30 days)
find /backup/mongodb -mtime +30 -delete
```

**Backup Schedule**:

- Daily full backup (kept 30 days)
- Weekly backup (kept 1 year)
- Monthly backup (kept 5 years, archived)

### Restore from Backup

```bash
# Download backup
aws s3 cp s3://gramayu-backups/backup.tar.gz ./

# Extract
tar -xzf backup.tar.gz

# Restore
mongorestore --uri="mongodb://user:pass@localhost:27017" --dir=backup/

# Verify
db.patients.countDocuments()  # Should match backup count
```

### Recovery Time Objective (RTO)

- **Full database restore**: 1–2 hours
- **Application restart**: 5 minutes
- **Target uptime**: 99.9% (4 hours downtime/month max)

---

## 11. Rolling Deployment (Zero Downtime)

```
Current state:
┌──────────┐
│Load Bal  │
└──────────┘
   ↓ ↓ ↓
Instance1 Instance2 Instance3
(v1)      (v1)      (v1)

Step 1: Deploy to Instance1
┌──────────┐
│Load Bal  │ (excludes Instance1 temporarily)
└──────────┘
   ↓ ↓
Instance2 Instance3
(v1)      (v1)

→ (Instance1 updating to v2, no traffic)

Step 2: Include Instance1, update Instance2
┌──────────┐
│Load Bal  │
└──────────┘
   ↓ ↓ ↓
Instance1 Instance2 Instance3
(v2)      (v1)      (v1)

→ (Instance2 updating)

Step 3: All updated
┌──────────┐
│Load Bal  │
└──────────┘
   ↓ ↓ ↓
Instance1 Instance2 Instance3
(v2)      (v2)      (v2)

Result: Zero downtime!
```

---

## 12. Common Viva Questions

### Q1: How to deploy updates without downtime?

**A**: Rolling deployment. Deploy to one instance while others handle traffic. Once verified, deploy to next instance. Repeat until all updated. Also use database migrations (non-blocking).

### Q2: What if deployment fails?

**A**: Rollback: revert to previous version. Keep previous version running on spare instance. Can instantly switch if new version broken.

### Q3: How to handle database schema changes?

**A**: Backward-compatible migrations. Old version + new version can work with same DB. Deploy code first, then migrate data. This way, if rollback needed, data still valid.

### Q4: Why use containers (Docker)?

**A**: Consistency: code runs same on dev machine, staging, production. Isolation: services don't interfere. Easy scaling: spin up new container in seconds.

### Q5: What is blue-green deployment?

**A**: Run two identical production environments (blue + green). Route all traffic to blue. Deploy to green. Test. Switch traffic to green. If issues, switch back to blue.

### Q6: Why backup database?

**A**: Hardware failures, software bugs, malicious deletion, data corruption. Backups provide recovery point.

### Q7: How to monitor if production is down?

**A**: Monitoring tools (New Relic, Datadog) track uptime. Also use UptimeRobot: ping server every minute from multiple locations, alert if no response.

### Q8: What if ML model is slow?

**A**: Cache predictions, use model compression, or use GPU. Or offload to separate service (already done in this project).

### Q9: How to handle traffic spikes?

**A**: Auto-scaling: add more instances when CPU >70%. Once traffic decreases, remove instances. Most cloud providers support this.

### Q10: How to ensure high availability?

**A**: Redundancy. Multiple instances, database replicas, backup systems. If one fails, others take over automatically.
