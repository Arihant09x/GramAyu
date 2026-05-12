# GramAyu IoT Defense Documentation

## 1. Overview

The IoT system consists of:

- **Hardware**: ESP32/NodeMCU microcontroller with MAX30102 (heart rate + SpO2) and DHT11 (temperature) sensors
- **Communication**: WiFi-based transmission to backend API
- **Data**: Real-time vitals (heart rate, SpO2, temperature) captured every 10 seconds
- **Security**: API key-based authentication

**Why it exists**: Captures continuous vital signs which, combined with symptoms, enables accurate disease prediction. Temperature + heart rate + SpO2 are critical for healthcare diagnosis.

---

## 2. Technology Used

### ESP32/NodeMCU Microcontroller

**Why**:

- Low cost (~$5-10)
- Built-in WiFi for wireless transmission
- Sufficient processing power for sensor reading
- Large ecosystem and libraries available
- Works on 5V power (can be solar powered)

**Advantages**:

- Affordable for rural deployment at scale
- WiFi built-in (no extra module needed)
- Arduino IDE friendly (easy to program)
- GPIO pins for sensor connections

**Why not Raspberry Pi?**

- More expensive ($35+)
- Uses more power (needs active cooling)
- Overkill for just reading sensors

**Why not Arduino?**

- No built-in WiFi (need extra WiFi shield, adds cost)
- NodeMCU is ESP8266 + WiFi built-in

---

### MAX30102 Sensor

**Why**:

- Dual-mode optical sensor (detects both red and infrared light)
- Measures heart rate AND SpO2 (blood oxygen) from one sensor
- Non-invasive (just clip on finger)
- High accuracy in rural environments

**How it works**:

- LEDs shine light through finger
- Photodiode detects reflected light
- More light reflected = more oxygen in blood = higher SpO2
- Light changes (pulses) indicate heart rate

**Why both heart rate AND SpO2?**

- **Heart rate**: High HR might indicate fever, anxiety, or cardiac issues
- **SpO2**: Low SpO2 (<95%) indicates respiratory problems (pneumonia, asthma)
- Together: Highly predictive of many diseases

**Advantages**:

- No calibration needed
- Works in poor lighting
- Rechargeable battery last 8+ hours
- Compact and portable

**Why not separate sensors?**

- More hardware = more cost + complexity
- MAX30102 combines both measurements

---

### DHT11 Temperature Sensor

**Why**:

- Cheap (~$1)
- Digital output (easy to read)
- Measures temperature + humidity
- Accurate enough for medical purposes (±2°C)

**How it works**:

- Thermistor measures temperature
- Capacitive sensor measures humidity
- Sends digital signal to NodeMCU every 2 seconds

**Why temperature critical?**

- Fever is primary symptom of infection (flu, pneumonia, COVID)
- Temperature >38.5°C indicates serious infection
- Temperature combined with respiratory rate (from SpO2) = strong disease indicator

**Advantages**:

- Very affordable
- Long-range communication (20+ meters)
- Low power consumption
- Durable

**Why not medical-grade thermometer?**

- Too expensive for rural IoT device
- DHT11 sufficient accuracy for screening

---

### I2C Communication Protocol

**Why**:

- Only 2 wires needed (SDA + SCL) instead of 4-5 wires per device
- Multiple devices on same bus (daisy-chain)
- Open-drain design (robust)

**Advantages**:

- Reduces wiring complexity
- Lower cost (fewer wires)
- Supports hot-plugging
- Error detection built-in

**Why not SPI?**

- SPI needs more wires (MOSI, MISO, CLK, CS)
- Not suitable for long-distance communication
- I2C better for multiple sensors

---

### WiFi for Data Transmission

**Why**:

- Available in most villages (even basic connectivity works)
- No sim card needed (not dependent on cell signal)
- Higher bandwidth than GSM (if 4G/5G available)
- Reduces latency

**Advantages**:

- Can push data in real-time (vs. queuing for SMS)
- Multiple devices on same network
- Future-proof (WiFi improving, more coverage in rural areas)

**Challenges**:

- Intermittent connectivity (handled by local buffering)
- Power consumption (mitigated by sleep modes)

**Why not GSM (SIM800L)?**

- Monthly data plan cost
- Slower than WiFi (if available)
- Hardware more expensive

**Why not Bluetooth?**

- Limited range (~10 meters)
- Requires smartphone (not always available)
- Not suitable for data center collection

---

## 3. Common Viva Questions + Answers

### Q1: Why measure heart rate and SpO2 from same sensor?

**A**: MAX30102 uses optical method (LED + photodiode). Red light absorbed by deoxygenated blood, infrared by oxygenated blood. Ratio of absorption = heart rate + SpO2.

### Q2: What is SpO2 and why important?

**A**: SpO2 = blood oxygen saturation (%). Normal: 95-100%, <90% indicates respiratory distress. Pneumonia, asthma, COVID cause low SpO2.

### Q3: What does I2C protocol do?

**A**: I2C (Inter-Integrated Circuit) is communication protocol. Uses 2 wires (SDA=data, SCL=clock). Allows multiple devices (MAX30102, DHT11) to communicate with NodeMCU.

### Q4: Why is API key needed for IoT device?

**A**: Prevents unauthorized devices from sending fake data. Only registered IoT devices (with valid API key) can push vitals. Backend verifies API key before storing data.

### Q5: How often should vitals be captured?

**A**: Every 10 seconds is optimal. Captures enough readings (6 per minute) to detect abnormalities. Faster = more power consumption; slower = miss rapid changes.

### Q6: What happens if WiFi disconnects?

**A**: Device stores readings locally in memory. When WiFi reconnects, queued readings sent to backend (with timestamps). Backend knows when reading was taken.

### Q7: How much power does the device consume?

**A**: ~500mA continuously. With 2000mAh battery, lasts ~4 hours. Solar panel or wall charging required for continuous operation.

### Q8: Why DHT11 instead of medical thermometer?

**A**: DHT11 is digital, IoT-ready, cheap. Medical thermometer manual, not suitable for continuous monitoring. DHT11 accuracy (±2°C) sufficient for fever detection.

### Q9: What is the accuracy of MAX30102?

**A**: ±2 bpm for heart rate, ±2% for SpO2. Professional grade is ±1, but MAX30102 sufficient for rural screening.

### Q10: How is temperature+humidity used?

**A**: Temperature for fever detection. Humidity indicates environment (high humidity = less accurate readings). Both sent to backend for context.

### Q11: Why calibration not needed?

**A**: MAX30102 has built-in calibration data stored in memory. DHT11 comes factory calibrated. Both ready to use without manual calibration.

### Q12: What if sensor gives wrong reading?

**A**: Take 3 readings, average them. If reading differs >10% from previous, retry. ML model trained to handle noisy data.

### Q13: How is data transmitted securely to backend?

**A**: HTTPS connection (encrypted). API key sent in header. Backend verifies key before accepting data. Data in transit is encrypted, at rest is password-protected.

### Q14: Why not Bluetooth to phone instead of WiFi?

**A**: Bluetooth range only 10 meters. WiFi router can be far away. Plus, not all operators have smartphones.

### Q15: Can device work offline?

**A**: Yes, device stores readings locally for ~24 hours (limited storage). When WiFi available, syncs all readings with timestamps to backend.

### Q16: How to prevent hackers from tampering readings?

**A**: HTTPS encryption + API key authentication. Backend logs all data sources. If suspicious device detected, can be blacklisted. Also, readings validated against patient's normal range (outliers flagged).

### Q17: Why ESP32 and not Arduino Uno?

**A**: Arduino Uno no WiFi. ESP32 has WiFi + Bluetooth + more RAM. Better for IoT applications where wireless communication needed.

### Q18: What is firmware and how to update?

**A**: Firmware = code running on NodeMCU. Can update via USB or Over-The-Air (OTA). OTA allows remote updates without physical access to device.

### Q19: What protocols can be used besides WiFi?

**A**: LoRaWAN (long range, low power), 4G LTE (faster), Bluetooth (low range), GSM (SMS-based). WiFi chosen as best tradeoff for rural India.

### Q20: How many vitals readings stored before full storage?

**A**: NodeMCU has ~1MB free storage. Each reading ~100 bytes. Can store ~10,000 readings (24 hours at 1 reading per 8 seconds).

### Q21: What if patient moves away from device?

**A**: Distance from finger sensor increases light noise. Device detects poor signal, alerts operator. Operator reposition finger, take new reading.

### Q22: Can device simultaneously read heart rate and SpO2?

**A**: Yes, MAX30102 alternates LED colors rapidly. Each pulse measured with red and IR light. Readings interleaved so both measurements continuous.

### Q23: Why cloud-based vs. on-device prediction?

**A**: Device: limited RAM/CPU, battery drain. Backend: sufficient processing power. Device just collects, backend + ML service predict. Better architecture.

### Q24: How to ensure consistent measurement conditions?

**A**: Device should be used same time daily (circadian variation). Finger should be still for 10 sec. Environmental factors (temperature, light) noted for context.

### Q25: What is the cost breakdown?

**A**: ESP32 ($8), MAX30102 ($15), DHT11 ($1), casing ($5), battery ($10), wiring ($2) = ~$40 per device. Very affordable for rural deployment.

---

## 4. Real-World Challenges

| Challenge                      | How Project Handles                                       |
| ------------------------------ | --------------------------------------------------------- |
| **Poor WiFi signal**           | Device retries connection, buffers data locally           |
| **Sensor reading noise**       | Take multiple readings, average them                      |
| **Device out of battery**      | Scheduled charging reminder, solar backup                 |
| **Incorrect finger placement** | Device detects poor signal, ask to reposition             |
| **Extreme temperature**        | Sensors calibrated for 15-35°C range, within rural limits |
| **Device firmware bug**        | OTA update capability, rollback to previous version       |
| **Spoofed API calls**          | API key validation, rate limiting per device              |
| **Data loss on device crash**  | Write to persistent storage, recovery on restart          |

---

## 5. Production-Level Improvements

- **LoRaWAN**: Long-range, low-power communication (for very remote areas)
- **Multiple sensors**: Add BP cuff, respiration rate sensor, ECG
- **Local ML model**: Predict on device itself (reduce latency)
- **Battery optimization**: Sleep mode, interval-based readings instead of continuous
- **Firmware signing**: Cryptographically sign firmware updates to prevent tampering
- **Device management**: Dashboard to manage fleet of 1000+ devices
- **Redundant communication**: WiFi + GSM fallback
- **Sensor fusion**: Combine multiple sensor readings to validate each other

---

## 6. Architecture Explanation

### Complete IoT Data Flow

```
Patient places finger on MAX30102
    ↓
Sensor reads light absorption (red + IR)
    ↓
NodeMCU calculates heart rate + SpO2 (algorithmic)
    ↓
DHT11 reads temperature + humidity every 2 sec
    ↓
NodeMCU averages readings over 10 seconds
    ↓
Every 10 sec, WiFi connects to backend
    ↓
POST to /api/iot/vitals with:
  - heart_rate, SpO2, temperature, humidity
  - device_id, api_key, timestamp
    ↓
Backend validates API key
    ↓
Store in MongoDB vitals collection
    ↓
Frontend polls every 10 sec, gets latest vitals
    ↓
Display in real-time charts with Framer Motion
```

### Offline Buffering Flow

```
WiFi unavailable
    ↓
Device stores reading in local memory (JSON format)
    ↓
Next 10 sec: add another reading to buffer
    ↓
Buffer accumulates readings (max ~1000)
    ↓
WiFi reconnects
    ↓
Device sends buffered readings in batch
    ↓
Backend stores all with original timestamps
    ↓
Frontend shows historical vitals even during outage
```

---

## 7. Performance Metrics

| Metric                     | Value                  |
| -------------------------- | ---------------------- |
| **Sensor Read Interval**   | 10 seconds             |
| **Heart Rate Range**       | 40–200 bpm             |
| **SpO2 Range**             | 70–100%                |
| **Temperature Range**      | 35–42°C                |
| **WiFi Transmission Time** | 100–500ms              |
| **Data per reading**       | ~100 bytes             |
| **Storage per 24h**        | ~1MB                   |
| **Battery Life**           | 4–8 hours (continuous) |
| **Startup Time**           | <5 seconds             |

---

## 8. Important Definitions

**Sensor**: Device that measures physical quantity (heart rate, temperature). Analog output converted to digital by ADC.

**ADC (Analog-to-Digital Converter)**: Converts analog sensor signal to digital values (0-1023) readable by microcontroller.

**I2C**: Serial communication protocol. Two wires (SDA, SCL). Each device has unique address (0x57 for MAX30102).

**SpO2**: Oxygen saturation percentage. Calculated from ratio of red light absorption to infrared absorption.

**Heart Rate Algorithm**: Detect pulse peaks in light absorption signal. Count peaks per minute = heart rate.

**Firmware**: Low-level code running directly on hardware. Interacts with sensors, WiFi, storage.

**OTA (Over-The-Air)**: Update firmware wirelessly without USB cable. Useful for deployed devices.

**API Key**: Secret string validating device identity. Like password for IoT device.

**Timestamp**: Date + time reading was taken. Critical for tracking when patient was sick.

**Local buffering**: Store data on device when offline. Sync when online. Prevents data loss.

**HTTPS**: Encrypted HTTP. All data between device and backend encrypted, unreadable by attackers.

---

## 9. Sensor Specifications

### MAX30102

- **Measurement**: SpO2 (70–100%), Heart Rate (40–200 bpm)
- **Communication**: I2C (address 0x57)
- **Power**: 1.8–3.3V, ~10mA
- **Accuracy**: ±2% SpO2, ±2 bpm HR
- **Size**: 14mm × 14mm (smaller than fingernail)

### DHT11

- **Measurement**: Temperature (0–50°C), Humidity (20–90%)
- **Communication**: Single wire digital
- **Power**: 3–5V, ~0.5mA
- **Accuracy**: ±2°C temperature, ±5% humidity
- **Update Rate**: 1 reading per 2 seconds

### ESP32

- **Processor**: Dual-core 240MHz
- **RAM**: 520KB
- **Storage**: 4MB flash
- **WiFi**: 802.11 b/g/n
- **Pins**: 36 GPIO pins (for sensors, LEDs, buttons)
- **Power**: 5V or battery

---

## 10. Project Advantages

- **Continuous monitoring**: Real-time vitals vs. manual check (once per week)
- **Early warning**: Alert operator before disease becomes critical
- **Medical validation**: Vitals + symptoms enable accurate diagnosis
- **Low cost**: Device costs $40, affordable for rural clinics
- **Offline capability**: Buffers data during internet outages
- **Scalable**: Can deploy 1000s of devices across villages
- **Non-invasive**: Finger clip, no blood draws or injections
- **Telemedicine-ready**: Real-time vitals sent to remote doctor during consultation

---

## 11. Integration with Backend

When IoT device sends vitals:

```json
POST /api/iot/vitals
Content-Type: application/json
Authorization: Bearer <api_key>

{
  "device_id": "device_001",
  "patient_id": "patient_123",
  "heart_rate": 78,
  "spo2": 98,
  "temperature": 37.2,
  "humidity": 55,
  "timestamp": "2024-01-15T10:30:00Z"
}
```

Backend stores, frontend fetches latest every 10 seconds. Doctor can see live vitals during video consultation.

---

## 12. Security Implementation

**Device Authentication**:

- Each device has unique API key (32-character random string)
- Key stored in device memory (not transmitted)
- Key sent with every request in Authorization header

**Data Encryption**:

- All data sent over HTTPS (TLS 1.2+)
- Data encrypted in transit, decrypted only at backend
- No clear-text transmission

**Rate Limiting**:

- Device can send max 10 readings per minute
- Backend rejects requests above limit
- Prevents abuse/spam

**Validation**:

- Backend checks readings against normal ranges
- SpO2 < 70% or > 100% flagged as error
- Heart rate < 20 or > 200 bpm flagged
