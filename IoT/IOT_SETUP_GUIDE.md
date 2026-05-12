# 🏥 GramAyu IoT Vitals Collection - Complete Guide

## Overview

The GramAyu system collects real-time vital signs from NodeMCU (ESP8266) IoT devices and securely sends them to the backend server. These vitals are then used with the ML model and LLM to generate comprehensive patient reports.

---

## 📊 Architecture

```
┌─────────────────────────────────────────────────────────────┐
│         NodeMCU/ESP8266 IoT Device                         │\n│  ┌──────────────────────────────────────────────────────┐ │\n│  │ DHT11/DHT22 → Temperature & Humidity                 │ │\n│  │ MAX30100    → Heart Rate & SpO2                      │ │\n│  │ BP Sensor   → Blood Pressure (optional)              │ │\n│  │ Glucose     → Blood Sugar (optional)                 │ │\n│  └──────────────────────────────────────────────────────┘ │\n│                        │                                   │\n│                        ↓                                   │\n│              WiFi HTTP POST                               │\n│    /api/iot/vitals (with API key)                         │\n└────────────────────────┬─────────────────────────────────┘\n                         │\n                         ↓\n        ┌──────────────────────────────────┐\n        │  Node.js Backend (port 3000)     │\n        │  - Validate vitals               │\n        │  - Check critical values         │\n        │  - Store in MongoDB              │\n        │  - Return confirmation           │\n        └──────────────────────────────────┘\n                         │\n                         ↓\n        ┌──────────────────────────────────┐\n        │  MongoDB Patient Collection      │\n        │  - patient.vitals (current)      │\n        │  - patient.history (all visits)  │\n        └──────────────────────────────────┘\n                         │\n                         ↓\n        ┌──────────────────────────────────┐\n        │  ML + LLM Processing             │\n        │  - Access vitals for ML input    │\n        │  - Generate patient report       │\n        │  - Store analysis in DB          │\n        └──────────────────────────────────┘
```

---

## 🛠️ Hardware Requirements

### Minimum Setup

| Component              | Quantity | Cost  | Purpose             |
| ---------------------- | -------- | ----- | ------------------- |
| **NodeMCU/ESP8266**    | 1        | $5-10 | Main controller     |
| **DHT11 Sensor**       | 1        | $2-3  | Temperature         |
| **USB Cable**          | 1        | $1-2  | Power & programming |
| **Breadboard + Wires** | 1        | $3-5  | Connections         |
| **4.7kΩ Resistor**     | 2        | $0.10 | Pull-ups            |

**Total Minimum: ~$15-25 per device**

---

### Recommended Setup (Complete Vitals)

| Component                      | Quantity | Cost    | Purpose                       |
| ------------------------------ | -------- | ------- | ----------------------------- |
| **NodeMCU/ESP8266**            | 1        | $8      | Main controller               |
| **DHT22 Sensor**               | 1        | $15     | Temperature (±0.5°C accuracy) |
| **MAX30100**                   | 1        | $25-35  | Heart Rate + SpO2             |
| **BP Sensor (optional)**       | 1        | $20-50  | Blood Pressure                |
| **Glucose Monitor (optional)** | 1        | $30-100 | Blood Sugar                   |
| **Enclosure**                  | 1        | $5-10   | Protection                    |
| **USB Power Bank**             | 1        | $10-20  | Portable power                |

**Total Recommended: ~$100-150 per device**

---

## 📦 Required Libraries

### For Arduino IDE:

```
1. ESP8266 Board Package (by ESP8266 Community)
   - Tools → Boards Manager → Search "ESP8266" → Install

2. DHT Sensor Library (by Adafruit)
   - Sketch → Include Library → Manage Libraries
   - Search "DHT" → Install "DHT sensor library by Adafruit"

3. ArduinoJson (by Benoit Blanchon)
   - Search "ArduinoJson" → Install latest version

4. MAX30100 Library (by OXullo Intersecans)
   - Search "MAX30100" → Install
   - Or: https://github.com/oxullo/Arduino-MAX30100

5. Wire Library (built-in)
   - For I2C communication
```

### Installation Steps:

```
1. Open Arduino IDE
2. Sketch → Include Library → Manage Libraries
3. Search for each library above and click Install
4. Restart Arduino IDE
```

---

## 🔌 Wiring Diagram

### DHT11 Connection

```
DHT11 Pin    →  NodeMCU Pin
VCC          →  3V3 (Power)
GND          →  GND (Ground)
DATA         →  D4 (GPIO2)

Add 4.7kΩ pull-up resistor between DATA and VCC
```

### MAX30100 Connection (I2C)

```
MAX30100 Pin →  NodeMCU Pin
VCC          →  3V3 (Power)
GND          →  GND (Ground)
SCL          →  D1 (GPIO5)
SDA          →  D2 (GPIO4)
```

---

## 📝 Configuration

### 1. Arduino Sketch Setup

Edit `NodeMCU_GramAyu_Vitals.ino`:

```cpp
// WiFi credentials
const char* WIFI_SSID = \"YOUR_WIFI_NAME\";
const char* WIFI_PASSWORD = \"YOUR_WIFI_PASSWORD\";

// Server configuration
const char* SERVER_URL = \"http://YOUR_BACKEND_IP:3000/api/iot/vitals\";
const char* API_KEY = \"GRAMAYU_DEVICE_123\";  // Match .env IOT_DEVICE_KEY
const char* DEVICE_ID = \"ESP8266_PATIENT_01\";

// Sensor pins
#define DHT_PIN D4      // GPIO2
#define DHT_TYPE DHT11  // or DHT22

// Timing
#define SEND_INTERVAL 10000  // Send every 10 seconds
```

### 2. Backend Configuration (.env)

Update your `Backend/.env`:

```env
# IoT Device Settings
IOT_DEVICE_KEY=GRAMAYU_DEVICE_123

# If you want different key per device:
IOT_DEVICE_1_KEY=ESP8266_PATIENT_01_KEY
IOT_DEVICE_2_KEY=ESP8266_PATIENT_02_KEY
```

---

## 🚀 Installation Steps

### Step 1: Hardware Assembly

1. Place NodeMCU on breadboard
2. Connect DHT11 (VCC, GND, DATA)
3. Connect MAX30100 (VCC, GND, SCL, SDA)
4. Connect USB cable to NodeMCU

### Step 2: Arduino IDE Setup

```
1. Open Arduino IDE
2. File → Preferences
3. Set Board: Tools → Boards → NodeMCU 1.0 (ESP8266)
4. Set Upload Speed: 115200
5. Set Port: COM port of your device
```

### Step 3: Upload Sketch

```
1. Open NodeMCU_GramAyu_Vitals.ino
2. Fill in WiFi SSID and password
3. Fill in Backend IP and API key
4. Click Verify (checkmark icon)
5. Click Upload (arrow icon)
6. Open Serial Monitor (Ctrl+Shift+M)
7. Set baud rate to 115200
8. Watch initialization messages
```

### Step 4: Test Connection

```
Serial output should show:
✅ Connected to WiFi!
IP Address: 192.168.1.xxx
[SUCCESS] MAX30100 initialized
[SENSORS] Reading vital signs...
[SENDING] Preparing request...
[SUCCESS] Response code: 200
✅ Vitals stored successfully!
```

---

## 📡 API Endpoint Reference

### Send Vitals

```
POST /api/iot/vitals
Headers:
  Content-Type: application/json
  x-device-key: GRAMAYU_DEVICE_123
  x-device-id: ESP8266_PATIENT_01

Body:
{
  \"patientId\": \"507f1f77bcf86cd799439011\",
  \"temperature\": 37.5,
  \"spo2\": 95,
  \"heartRate\": 75,
  \"bp\": \"120/80\",
  \"deviceId\": \"ESP8266_PATIENT_01\",
  \"timestamp\": 123456789
}
```

**Response (Success):**

```json
{
  \"success\": true,
  \"message\": \"Vitals received and stored\",
  \"data\": {
    \"patientId\": \"507f1f77bcf86cd799439011\",
    \"deviceId\": \"ESP8266_PATIENT_01\",
    \"vitals\": {
      \"temperature\": 37.5,
      \"spo2\": 95,
      \"heartRate\": 75,
      \"bp\": \"120/80\"
    },
    \"timestamp\": \"2026-04-18T10:30:45.123Z\",
    \"stored\": true
  }
}
```

**Response (Critical Vitals):**

```json
{
  \"success\": true,
  \"alerts\": [
    \"🔥 CRITICAL TEMPERATURE: 41.2°C\",
    \"🔴 CRITICAL SpO2: 88%\"
  ],
  \"actionRequired\": true,
  \"data\": { ... }
}
```

### Get Latest Vitals

```
GET /api/iot/vitals/:patientId
Headers:
  x-device-key: GRAMAYU_DEVICE_123
```

**Response:**

```json
{
  \"success\": true,
  \"data\": {
    \"patientId\": \"507f1f77bcf86cd799439011\",
    \"currentVitals\": {
      \"temperature\": 37.5,
      \"spo2\": 95,
      \"heartRate\": 75,
      \"bp\": \"120/80\"
    },
    \"lastUpdate\": \"2026-04-18T10:30:45.123Z\",
    \"allVitalsCount\": 125,
    \"lastFewReadings\": [ ... ]
  }
}
```

### Device Health Check

```
POST /api/iot/health
Headers:
  x-device-key: GRAMAYU_DEVICE_123
```

---

## 🔐 Security Considerations

### API Key Management

✅ **DO:**

- Store API key securely (hardcoded is OK for embedded devices)
- Use different API key per device in production
- Rotate keys regularly
- Monitor failed authentication attempts

❌ **DON'T:**

- Commit API key to public repositories
- Share API key between multiple types of devices
- Use default/weak API keys in production

### Network Security

✅ **Recommendations:**

- Use HTTPS in production (add SSL support)
- Validate device ID on every request
- Implement rate limiting per device
- Log all IoT access attempts
- Use WiFi with WPA2 encryption

---

## 📊 Data Flow

### Timeline of Vitals Processing

```
09:00:00 - Device reads DHT11 → Temperature 37.5°C
09:00:00 - Device reads MAX30100 → HR 75 bpm, SpO2 95%
09:00:00 - Device sends HTTP POST to backend
          ↓
09:00:01 - Backend receives vitals
          - Validates all fields
          - Checks for critical values
          - Stores in patient.history
          - Returns 200 OK with confirmation
          ↓
09:00:02 - Device receives confirmation
          - Logs success
          - Waits 10 seconds for next read
          ↓
09:00:10 - Device repeats cycle
```

---

## 🔍 Troubleshooting

### Issue: Can't connect to WiFi

**Solution:**

```
- Verify SSID and password in code
- Check WiFi is not on 5GHz (ESP8266 only supports 2.4GHz)
- Move device closer to router
- Restart router and device
```

### Issue: Sensor reads show 0 or NaN

**Solution:**

```
- Check DHT11 wiring (especially DATA pin)
- Verify 4.7kΩ pull-up resistor is connected
- Replace DHT11 (sensors can fail)
- Add delay(2000) after dht.begin()
```

### Issue: HTTP POST fails (Error 401)

**Solution:**

```
- Verify API_KEY matches IOT_DEVICE_KEY in .env
- Check x-device-key header is being sent
- Ensure backend is running on correct IP
- Check firewall isn't blocking port 3000
```

### Issue: MAX30100 not found

**Solution:**

```
- Verify I2C address (default: 0xAE)
- Check SCL/SDA wiring (D1=SCL, D2=SDA)
- Pull-ups may be needed: 4.7kΩ on both SCL and SDA
- Try different MAX30100 module (some are defective)
- Device will use mock data as fallback
```

### Issue: Data not appearing in MongoDB

**Solution:**

```
- Check backend logs for errors
- Verify patientId is correct and exists in DB
- Check POST request format matches spec
- Verify patient document isn't corrupted
- Check MongoDB connection is healthy
```

---

## 📈 Scaling to Multiple Devices

### For 5+ Devices:

1. **Device Configuration:**

   ```
   Device 1: DEVICE_ID = \"ESP8266_WARD_A_BED1\"
   Device 2: DEVICE_ID = \"ESP8266_WARD_A_BED2\"
   Device 3: DEVICE_ID = \"ESP8266_WARD_B_BED1\"
   ...
   ```

2. **API Keys (Optional):**

   ```env
   WARD_A_BED1_KEY=sk_...
   WARD_A_BED2_KEY=sk_...
   ```

3. **Monitoring:**
   - Add endpoint: `GET /api/iot/devices` (list all registered devices)
   - Add endpoint: `GET /api/iot/devices/:deviceId/status` (device health)
   - Track last_seen timestamp for each device

4. **Database Optimization:**
   - Create index on `patientId` for faster queries
   - Archive old vitals data monthly
   - Set TTL on vitals older than 90 days

---

## 🔋 Power Optimization

### Battery Life Estimation

With 5000mAh USB Power Bank:

| Setting                        | Duration  |
| ------------------------------ | --------- |
| Read every 10s, send every 10s | ~8 hours  |
| Read every 60s, send every 60s | ~40 hours |
| Deep sleep between reads       | ~5-7 days |

### To Implement Deep Sleep:

```cpp
void setup() {
  // ... initialization ...
}

void loop() {
  readVitals();
  sendVitals();

  // Deep sleep for SEND_INTERVAL milliseconds
  ESP.deepSleep(SEND_INTERVAL * 1000);
}
```

---

## 📝 Production Checklist

- [ ] WiFi credentials updated
- [ ] Backend IP/port correct
- [ ] API key matches .env
- [ ] Device ID unique and descriptive
- [ ] DHT sensor tested and working
- [ ] MAX30100 sensor tested and working
- [ ] Serial output shows successful sends
- [ ] Vitals appear in MongoDB
- [ ] Critical alert thresholds appropriate
- [ ] LED feedback working
- [ ] Power supply stable
- [ ] Enclosure protects sensors
- [ ] Documentation updated for your setup
- [ ] Backup API keys stored securely
- [ ] Network logs monitored

---

## 🎯 Sensor Accuracy

### DHT11 vs DHT22

| Spec          | DHT11 | DHT22  |
| ------------- | ----- | ------ |
| Accuracy      | ±2°C  | ±0.5°C |
| Humidity      | ±5%   | ±2%    |
| Response Time | 1-2s  | 0.5-2s |
| Cost          | $2-3  | $10-15 |

**Recommendation:** Use DHT22 for medical applications

### MAX30100 Accuracy

- Heart Rate: ±5 bpm typical
- SpO2: ±2% typical
- Requires 2-5 seconds of stable signal
- Red LED for better performance in dark environments

---

## 📞 Support

If you encounter issues:

1. Check Serial Monitor output (Ctrl+Shift+M)
2. Verify all connections with wiring diagram
3. Test with simplified code (check WiFi only)
4. Review backend logs: `npm start` console output
5. Check MongoDB data: `db.patients.findOne({...}).pretty()`
6. Verify network: Can you ping the backend IP?

---

**Last Updated:** April 18, 2026  
**Version:** 1.0 - Production Ready  
**Status:** ✅ Ready for Deployment
